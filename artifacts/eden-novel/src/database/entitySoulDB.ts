import { db } from './db';
import type { EntitySoul, EntityEmotion, EntityMemoryEntry, EntityKnowledge, EntityDecision } from './db';

// ─── SOUL RECORD ─────────────────────────────────────────────────────────────

export async function createEntitySoul(data: Omit<EntitySoul, 'id' | 'created_at' | 'updated_at'>): Promise<EntitySoul> {
  const now = Date.now();
  const id = await db.entity_souls.add({ ...data, created_at: now, updated_at: now });
  return (await db.entity_souls.get(id))!;
}

export async function getEntitySoul(novelId: number, entityUid: string): Promise<EntitySoul | undefined> {
  return db.entity_souls.where({ novel_id: novelId, entity_uid: entityUid }).first();
}

export async function getAllEntitySouls(novelId: number): Promise<EntitySoul[]> {
  return db.entity_souls.where('novel_id').equals(novelId).toArray();
}

export async function updateEntitySoul(novelId: number, entityUid: string, changes: Partial<EntitySoul>): Promise<void> {
  const soul = await getEntitySoul(novelId, entityUid);
  if (!soul?.id) return;
  await db.entity_souls.update(soul.id, { ...changes, updated_at: Date.now() });
}

export async function adjustMCScores(
  novelId: number,
  entityUid: string,
  deltas: { trust?: number; respect?: number; affection?: number; resentment?: number }
): Promise<void> {
  const soul = await getEntitySoul(novelId, entityUid);
  if (!soul?.id) return;
  const clamp = (v: number) => Math.max(0, Math.min(100, v));
  const changes: Partial<EntitySoul> = {};
  if (deltas.trust !== undefined)      changes.mc_trust_score      = clamp(soul.mc_trust_score      + deltas.trust);
  if (deltas.respect !== undefined)    changes.mc_respect_score    = clamp(soul.mc_respect_score    + deltas.respect);
  if (deltas.affection !== undefined)  changes.mc_affection_score  = clamp(soul.mc_affection_score  + deltas.affection);
  if (deltas.resentment !== undefined) changes.mc_resentment_score = clamp(soul.mc_resentment_score + deltas.resentment);
  const trust    = changes.mc_trust_score      ?? soul.mc_trust_score;
  const affection= changes.mc_affection_score  ?? soul.mc_affection_score;
  const resent   = changes.mc_resentment_score ?? soul.mc_resentment_score;
  changes.acceptance_state = computeAcceptanceState(trust, affection, resent, soul.has_rejected_mc);
  await db.entity_souls.update(soul.id, { ...changes, updated_at: Date.now() });
}

export function computeAcceptanceState(
  trust: number, affection: number, resentment: number, hasRejected: boolean
): EntitySoul['acceptance_state'] {
  if (hasRejected && resentment > 60) return 'hostile';
  if (hasRejected && resentment > 40) return 'broken';
  if (trust < 20 && resentment > 50)  return 'hostile';
  if (trust < 20)                      return 'suspicious';
  if (trust < 35)                      return 'cautious';
  if (trust < 50)                      return 'stranger';
  if (trust < 60)                      return 'neutral';
  if (trust < 75)                      return 'warm';
  if (affection > 70 && trust > 75)    return 'devoted';
  if (trust >= 75)                     return 'bonded';
  return 'neutral';
}

// ─── EMOTION ENGINE ──────────────────────────────────────────────────────────

export async function getEntityEmotion(novelId: number, entityUid: string, timelineId: string): Promise<EntityEmotion | undefined> {
  return db.entity_emotions.where({ novel_id: novelId, entity_uid: entityUid, timeline_id: timelineId }).first();
}

export async function upsertEntityEmotion(novelId: number, entityUid: string, timelineId: string, changes: Partial<EntityEmotion>): Promise<void> {
  const existing = await getEntityEmotion(novelId, entityUid, timelineId);
  if (existing?.id) {
    await db.entity_emotions.update(existing.id, { ...changes, updated_at: Date.now() });
  } else {
    await db.entity_emotions.add({
      novel_id: novelId, entity_uid: entityUid, timeline_id: timelineId,
      emotion_stack_json: '[]', overall_valence: 0, emotional_stability: 80,
      trust_toward_mc: 0, arousal_level: 30, current_scene: 0,
      last_trigger: '', last_trigger_scene: 0,
      is_suppressing: false, suppressed_emotion: '', is_in_crisis: false,
      updated_at: Date.now(), ...changes
    });
  }
}

export async function pushEmotionEvent(
  novelId: number, entityUid: string, timelineId: string,
  emotion: string, intensity: number, trigger: string, sceneNumber: number
): Promise<void> {
  const existing = await getEntityEmotion(novelId, entityUid, timelineId);
  const stack = existing ? JSON.parse(existing.emotion_stack_json) as Array<{emotion:string;intensity:number;trigger:string;since_scene:number}> : [];
  const filtered = stack.filter(e => e.emotion !== emotion);
  const newEntry = { emotion, intensity, trigger, since_scene: sceneNumber };
  const newStack = [newEntry, ...filtered].slice(0, 8);
  const valence = computeValenceFromStack(newStack);
  const stability = Math.max(0, (existing?.emotional_stability ?? 80) - Math.floor(intensity / 20));
  await upsertEntityEmotion(novelId, entityUid, timelineId, {
    emotion_stack_json: JSON.stringify(newStack),
    overall_valence: valence,
    emotional_stability: stability,
    last_trigger: trigger,
    last_trigger_scene: sceneNumber,
    current_scene: sceneNumber,
    is_in_crisis: stability < 20,
  });
}

function computeValenceFromStack(stack: Array<{emotion:string;intensity:number}>): number {
  const negativeEmotions = new Set(['fear','rage','grief','despair','resentment','shame','betrayal','hatred','jealousy','disgust']);
  let total = 0;
  let weight = 0;
  stack.forEach((e, i) => {
    const w = 1 / (i + 1);
    const sign = negativeEmotions.has(e.emotion) ? -1 : 1;
    total += sign * e.intensity * w;
    weight += w;
  });
  return weight > 0 ? Math.round(total / weight) : 0;
}

// ─── MEMORY WEB ──────────────────────────────────────────────────────────────

export async function addEntityMemory(data: Omit<EntityMemoryEntry, 'id' | 'last_recalled_scene' | 'recall_count'>): Promise<void> {
  await db.entity_memories.add({ ...data, last_recalled_scene: data.created_at_scene, recall_count: 0 });
  const all = await db.entity_memories.where({ novel_id: data.novel_id, entity_uid: data.entity_uid }).toArray();
  if (all.length > 50) {
    const sorted = all.sort((a, b) => b.importance - a.importance);
    const toDelete = sorted.slice(50).map(m => m.id!).filter(Boolean);
    await db.entity_memories.bulkDelete(toDelete);
  }
}

export async function getEntityMemories(novelId: number, entityUid: string, topN = 10): Promise<EntityMemoryEntry[]> {
  const all = await db.entity_memories.where({ novel_id: novelId, entity_uid: entityUid }).toArray();
  return all.sort((a, b) => b.importance - a.importance).slice(0, topN);
}

export async function getEntityMemoriesAboutSubject(novelId: number, entityUid: string, subjectUid: string): Promise<EntityMemoryEntry[]> {
  return db.entity_memories.where({ novel_id: novelId, entity_uid: entityUid, subject_uid: subjectUid }).toArray();
}

export async function markMemoryRecalled(memoryId: number, sceneNumber: number): Promise<void> {
  const m = await db.entity_memories.get(memoryId);
  if (!m?.id) return;
  await db.entity_memories.update(memoryId, { last_recalled_scene: sceneNumber, recall_count: (m.recall_count ?? 0) + 1 });
}

// ─── KNOWLEDGE BASE ──────────────────────────────────────────────────────────

export async function getEntityKnowledge(novelId: number, entityUid: string): Promise<EntityKnowledge | undefined> {
  return db.entity_knowledge.where({ novel_id: novelId, entity_uid: entityUid }).first();
}

export async function upsertEntityKnowledge(novelId: number, entityUid: string, changes: Partial<EntityKnowledge>): Promise<void> {
  const existing = await getEntityKnowledge(novelId, entityUid);
  if (existing?.id) {
    await db.entity_knowledge.update(existing.id, { ...changes, updated_at: Date.now() });
  } else {
    await db.entity_knowledge.add({
      novel_id: novelId, entity_uid: entityUid,
      known_facts_json: '[]', beliefs_json: '[]', suspicions_json: '[]',
      deliberate_ignorance_json: '[]', false_beliefs_json: '[]',
      mc_knowledge_json: '[]', mc_misconceptions_json: '[]',
      would_share_freely_json: '[]', would_share_if_trusted_json: '[]', would_never_share_json: '[]',
      updated_at: Date.now(), ...changes
    });
  }
}

export async function addKnownFact(novelId: number, entityUid: string, fact: string): Promise<void> {
  const k = await getEntityKnowledge(novelId, entityUid);
  const facts: string[] = k ? JSON.parse(k.known_facts_json) : [];
  if (!facts.includes(fact)) {
    facts.unshift(fact);
    await upsertEntityKnowledge(novelId, entityUid, { known_facts_json: JSON.stringify(facts.slice(0, 40)) });
  }
}

export async function addSuspicion(novelId: number, entityUid: string, suspicion: string): Promise<void> {
  const k = await getEntityKnowledge(novelId, entityUid);
  const list: string[] = k ? JSON.parse(k.suspicions_json) : [];
  if (!list.includes(suspicion)) {
    list.unshift(suspicion);
    await upsertEntityKnowledge(novelId, entityUid, { suspicions_json: JSON.stringify(list.slice(0, 20)) });
  }
}

// ─── AGENCY DECISIONS ────────────────────────────────────────────────────────

export async function logEntityDecision(data: Omit<EntityDecision, 'id' | 'created_at'>): Promise<void> {
  await db.entity_decisions.add({ ...data, created_at: Date.now() });
}

export async function getRecentEntityDecisions(novelId: number, entityUid: string, limit = 5): Promise<EntityDecision[]> {
  const all = await db.entity_decisions.where({ novel_id: novelId, entity_uid: entityUid }).toArray();
  return all.sort((a, b) => b.created_at - a.created_at).slice(0, limit);
}

export async function markEntityRejectedMC(novelId: number, entityUid: string, reason: string, sceneNumber: number): Promise<void> {
  await updateEntitySoul(novelId, entityUid, {
    has_rejected_mc: true,
    rejection_reason: reason,
    acceptance_state: 'hostile',
    mc_trust_score: Math.max(0, ((await getEntitySoul(novelId, entityUid))?.mc_trust_score ?? 30) - 20),
    mc_resentment_score: Math.min(100, ((await getEntitySoul(novelId, entityUid))?.mc_resentment_score ?? 40) + 30),
  });
  await logEntityDecision({
    novel_id: novelId, entity_uid: entityUid, timeline_id: 'main', scene_number: sceneNumber,
    decision_type: 'reject_mc',
    trigger_reason: reason,
    internal_reasoning: `I have decided I cannot accept this person. ${reason}`,
    outcome_text: `${entityUid} rejected the MC.`,
    soul_score_changes_json: JSON.stringify({ mc_resentment_score: '+30', acceptance_state: 'hostile' }),
    was_autonomous: true,
  });
}
