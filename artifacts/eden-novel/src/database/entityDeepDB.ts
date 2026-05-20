import { db } from './db';
import type { EntityWorldModel, EntityGoalHierarchy, EntityBehavioralFingerprint, EntityRelationshipNode } from './db';

// ─── WORLD MODEL ─────────────────────────────────────────────────────────────

export async function getEntityWorldModel(novelId: number, entityUid: string): Promise<EntityWorldModel | undefined> {
  return db.entity_world_models.where({ novel_id: novelId, entity_uid: entityUid }).first();
}

export async function upsertEntityWorldModel(novelId: number, entityUid: string, changes: Partial<EntityWorldModel>): Promise<void> {
  const existing = await getEntityWorldModel(novelId, entityUid);
  const now = Date.now();
  if (existing?.id) {
    await db.entity_world_models.update(existing.id, { ...changes, updated_at: now });
  } else {
    await db.entity_world_models.add({
      novel_id: novelId, entity_uid: entityUid,
      perceived_power_structure_json: '[]',
      safe_locations_json: '[]',
      dangerous_locations_json: '[]',
      forbidden_knowledge_json: '[]',
      world_rules_beliefs_json: '[]',
      currently_tracking_json: '[]',
      recently_learned_json: '[]',
      wants_to_know_json: '[]',
      mc_model_json: JSON.stringify({
        perceived_strength: 50, perceived_intelligence: 50,
        perceived_morality: 0, perceived_reliability: 50, perceived_dangerousness: 30,
        working_theory: 'Unknown stranger — evaluation ongoing',
        biggest_question_about_mc: 'What do they actually want here?',
        would_bet_their_life_mc_is: 'Uncertain',
      }),
      updated_at: now, ...changes,
    });
  }
}

export async function updateMCModel(novelId: number, entityUid: string, updates: Record<string, unknown>): Promise<void> {
  const wm = await getEntityWorldModel(novelId, entityUid);
  const current = wm ? JSON.parse(wm.mc_model_json) : {};
  await upsertEntityWorldModel(novelId, entityUid, {
    mc_model_json: JSON.stringify({ ...current, ...updates }),
  });
}

export async function addToTracking(novelId: number, entityUid: string, subject: string, reason: string, noticed: string): Promise<void> {
  const wm = await getEntityWorldModel(novelId, entityUid);
  const list = wm ? JSON.parse(wm.currently_tracking_json) as Array<{subject:string;reason:string;what_they_noticed:string}> : [];
  const filtered = list.filter(t => t.subject !== subject);
  const updated = [{ subject, reason, what_they_noticed: noticed }, ...filtered].slice(0, 10);
  await upsertEntityWorldModel(novelId, entityUid, { currently_tracking_json: JSON.stringify(updated) });
}

export async function addRecentlyLearned(novelId: number, entityUid: string, fact: string): Promise<void> {
  const wm = await getEntityWorldModel(novelId, entityUid);
  const list = wm ? JSON.parse(wm.recently_learned_json) as string[] : [];
  const updated = [fact, ...list.filter(f => f !== fact)].slice(0, 8);
  await upsertEntityWorldModel(novelId, entityUid, { recently_learned_json: JSON.stringify(updated) });
}

// ─── GOAL HIERARCHY ──────────────────────────────────────────────────────────

export async function getEntityGoals(novelId: number, entityUid: string): Promise<EntityGoalHierarchy | undefined> {
  return db.entity_goal_hierarchy.where({ novel_id: novelId, entity_uid: entityUid }).first();
}

export async function upsertEntityGoals(novelId: number, entityUid: string, changes: Partial<EntityGoalHierarchy>): Promise<void> {
  const existing = await getEntityGoals(novelId, entityUid);
  const now = Date.now();
  const defaultGoal = JSON.stringify({ description: 'Assess the situation', priority: 60, is_secret: false, progress: 0, obstacles: [], mc_is_obstacle: false, mc_is_asset: false });
  if (existing?.id) {
    await db.entity_goal_hierarchy.update(existing.id, { ...changes, updated_at: now });
  } else {
    await db.entity_goal_hierarchy.add({
      novel_id: novelId, entity_uid: entityUid,
      immediate_goal_json: defaultGoal,
      short_term_goal_json: defaultGoal,
      medium_term_goal_json: defaultGoal,
      life_goal_json: defaultGoal,
      internal_conflicts_json: '[]',
      external_conflicts_json: '[]',
      will_do_json: '[]',
      will_not_do_json: '[]',
      has_compromised_on_json: '[]',
      updated_at: now, ...changes,
    });
  }
}

export async function updateGoalProgress(novelId: number, entityUid: string, tier: 'immediate' | 'short_term' | 'medium_term' | 'life', progressDelta: number): Promise<void> {
  const goals = await getEntityGoals(novelId, entityUid);
  if (!goals?.id) return;
  const field = `${tier}_goal_json` as keyof EntityGoalHierarchy;
  const goal = JSON.parse(goals[field] as string) as { progress: number; [key: string]: unknown };
  goal.progress = Math.max(0, Math.min(100, (goal.progress ?? 0) + progressDelta));
  await db.entity_goal_hierarchy.update(goals.id, { [field]: JSON.stringify(goal), updated_at: Date.now() });
}

// ─── BEHAVIORAL FINGERPRINT ──────────────────────────────────────────────────

export async function getEntityFingerprint(novelId: number, entityUid: string): Promise<EntityBehavioralFingerprint | undefined> {
  return db.entity_fingerprints.where({ novel_id: novelId, entity_uid: entityUid }).first();
}

export async function upsertEntityFingerprint(novelId: number, entityUid: string, data: Partial<EntityBehavioralFingerprint>): Promise<void> {
  const existing = await getEntityFingerprint(novelId, entityUid);
  const now = Date.now();
  if (existing?.id) {
    await db.entity_fingerprints.update(existing.id, { ...data, updated_at: now });
  } else {
    await db.entity_fingerprints.add({
      novel_id: novelId, entity_uid: entityUid,
      vocabulary_level: 'common',
      speech_quirks_json: '[]',
      deflection_phrases_json: '[]',
      lying_tells_json: '[]',
      truth_signals_json: '[]',
      nervous_habits_json: '[]',
      comfort_rituals_json: '[]',
      dominance_signals_json: '[]',
      submission_signals_json: '[]',
      how_they_process_problems: 'observes-first',
      how_they_handle_uncertainty: 'wait-and-see',
      how_they_receive_criticism: 'absorbs-and-deflects',
      random_knowledge_json: '[]',
      pet_hates_json: '[]',
      small_pleasures_json: '[]',
      superstitions_json: '[]',
      updated_at: now, ...data,
    });
  }
}

// ─── RELATIONSHIP GRAPH ───────────────────────────────────────────────────────

export async function getRelationshipNode(novelId: number, entityAUid: string, entityBUid: string): Promise<EntityRelationshipNode | undefined> {
  return db.entity_rel_graph.where({ novel_id: novelId, entity_a_uid: entityAUid, entity_b_uid: entityBUid }).first();
}

export async function getAllRelationshipsForEntity(novelId: number, entityUid: string): Promise<EntityRelationshipNode[]> {
  return db.entity_rel_graph.where({ novel_id: novelId, entity_a_uid: entityUid }).toArray();
}

export async function upsertRelationshipNode(novelId: number, aUid: string, bUid: string, bName: string, changes: Partial<EntityRelationshipNode>): Promise<void> {
  const existing = await getRelationshipNode(novelId, aUid, bUid);
  const now = Date.now();
  if (existing?.id) {
    await db.entity_rel_graph.update(existing.id, { ...changes, updated_at: now });
  } else {
    await db.entity_rel_graph.add({
      novel_id: novelId, entity_a_uid: aUid, entity_b_uid: bUid, entity_b_name: bName,
      trust_score: 40, affection_score: 20, respect_score: 40, fear_score: 0,
      resentment_score: 0, debt_score: 0, power_differential: 0,
      relationship_label: 'acquaintance',
      history_summary: 'Recently met. No significant history yet.',
      unresolved_tension: '',
      what_they_want_from_b: 'Unknown',
      what_they_fear_from_b: 'Unknown',
      is_lying_to_b: false, lie_content: '',
      is_protecting_b: false, is_working_against_b: false,
      updated_at: now, ...changes,
    });
  }
}

export async function adjustRelationshipScores(
  novelId: number, aUid: string, bUid: string, bName: string,
  deltas: { trust?: number; affection?: number; respect?: number; fear?: number; resentment?: number; debt?: number }
): Promise<void> {
  const existing = await getRelationshipNode(novelId, aUid, bUid);
  const clamp = (v: number) => Math.max(0, Math.min(100, v));
  const changes: Partial<EntityRelationshipNode> = {};
  if (existing) {
    if (deltas.trust !== undefined)      changes.trust_score      = clamp(existing.trust_score      + deltas.trust);
    if (deltas.affection !== undefined)  changes.affection_score  = clamp(existing.affection_score  + deltas.affection);
    if (deltas.respect !== undefined)    changes.respect_score    = clamp(existing.respect_score    + deltas.respect);
    if (deltas.fear !== undefined)       changes.fear_score       = clamp(existing.fear_score       + deltas.fear);
    if (deltas.resentment !== undefined) changes.resentment_score = clamp(existing.resentment_score + deltas.resentment);
    if (deltas.debt !== undefined)       changes.debt_score       = Math.max(-100, Math.min(100, existing.debt_score + deltas.debt));
    await upsertRelationshipNode(novelId, aUid, bUid, bName, changes);
  } else {
    await upsertRelationshipNode(novelId, aUid, bUid, bName, changes);
  }
}
