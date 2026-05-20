import { getEntitySoul, getEntityEmotion, getEntityMemories, getEntityKnowledge, getRecentEntityDecisions } from '../database/entitySoulDB';

export interface EntityContextBlock {
  uid: string;
  displayName: string;
  soulBlock: string;
}

export async function buildEntitySoulBlock(
  novelId: number,
  entityUid: string,
  timelineId: string,
  currentScene: number,
): Promise<EntityContextBlock | null> {
  const soul     = await getEntitySoul(novelId, entityUid);
  const emotion  = await getEntityEmotion(novelId, entityUid, timelineId);
  const memories = await getEntityMemories(novelId, entityUid, 5);
  const knowledge= await getEntityKnowledge(novelId, entityUid);
  const decisions= await getRecentEntityDecisions(novelId, entityUid, 3);

  if (!soul) return null;

  const emotionStack = emotion ? JSON.parse(emotion.emotion_stack_json) as Array<{emotion:string;intensity:number;trigger:string}> : [];
  const dominantEmotions = emotionStack.slice(0, 3).map(e => `${e.emotion}(${e.intensity}%)`).join(', ') || 'neutral';

  const coreValues    = JSON.parse(soul.core_values_json) as string[];
  const coreFears     = JSON.parse(soul.core_fears_json) as string[];
  const desires       = JSON.parse(soul.desires_json) as string[];
  const trauma        = JSON.parse(soul.trauma_markers_json) as string[];
  const pAxes         = JSON.parse(soul.personality_axes_json) as Record<string,number>;

  const personalityDesc = Object.entries(pAxes)
    .filter(([, v]) => Math.abs(v) > 20)
    .map(([k, v]) => `${v > 0 ? 'high' : 'low'} ${k}`)
    .join(', ');

  const knownFacts       = knowledge ? (JSON.parse(knowledge.known_facts_json) as string[]).slice(0, 5) : [];
  const suspicions       = knowledge ? (JSON.parse(knowledge.suspicions_json) as string[]).slice(0, 3) : [];
  const mcKnowledge      = knowledge ? (JSON.parse(knowledge.mc_knowledge_json) as string[]).slice(0, 4) : [];
  const mcMisconceptions = knowledge ? (JSON.parse(knowledge.mc_misconceptions_json) as string[]).slice(0, 2) : [];
  const neverShare       = knowledge ? (JSON.parse(knowledge.would_never_share_json) as string[]).slice(0, 3) : [];

  const recentDecisions = decisions.map(d => `- ${d.decision_type}: ${d.trigger_reason}`).join('\n');

  const block = `
=== ENTITY SOUL: ${soul.display_name} (${soul.entity_uid}) ===

INNER IDENTITY:
  Primary motivation: ${soul.primary_motivation}
  Decision style: ${soul.decision_style}
  Conflict style: ${soul.conflict_style}
  Core values: ${coreValues.join(', ')}
  Core fears: ${coreFears.join(', ')}
  Active desires: ${desires.join(', ')}
  Personality: ${personalityDesc || 'balanced'}
  ${trauma.length > 0 ? `Trauma markers: ${trauma.join(', ')}` : ''}

CURRENT EMOTIONAL STATE:
  Dominant emotions: ${dominantEmotions}
  Overall valence: ${emotion?.overall_valence ?? 0} (negative = suffering, positive = content)
  Emotional stability: ${emotion?.emotional_stability ?? 80}/100
  ${emotion?.is_suppressing ? `⚠ SUPPRESSING: They are hiding "${emotion.suppressed_emotion}" behind a composed exterior` : ''}
  ${emotion?.is_in_crisis ? `⚠ IN CRISIS: Emotional stability dangerously low — behavior is unpredictable` : ''}

RELATIONSHIP TO MC:
  Trust score: ${soul.mc_trust_score}/100 (threshold to trust: ${soul.trust_threshold})
  Respect score: ${soul.mc_respect_score}/100
  Affection: ${soul.mc_affection_score}/100
  Resentment: ${soul.mc_resentment_score}/100
  Acceptance state: ${soul.acceptance_state}
  ${soul.has_rejected_mc ? `⚠ HAS REJECTED MC: "${soul.rejection_reason}" — restoration requires significant action` : ''}
  ${soul.will_betray_mc_if ? `Betrayal condition: ${soul.will_betray_mc_if}` : ''}
  ${soul.will_protect_mc_if ? `Protection condition: ${soul.will_protect_mc_if}` : ''}

CURRENT AGENDA:
  Goal: ${soul.current_goal}
  Secret (hidden from all): ${soul.current_secret || 'none recorded yet'}
  Suspicion: ${soul.current_suspicion || 'none recorded yet'}
  Loyalty target: ${soul.loyalty_target_uid || 'none'}

WHAT THEY KNOW:
  Known facts: ${knownFacts.length > 0 ? knownFacts.join(' | ') : 'little established yet'}
  Current suspicions: ${suspicions.length > 0 ? suspicions.join(' | ') : 'none recorded'}
  About the MC they know: ${mcKnowledge.length > 0 ? mcKnowledge.join(' | ') : 'almost nothing yet'}
  ${mcMisconceptions.length > 0 ? `MC misconceptions (they believe these wrongly): ${mcMisconceptions.join(' | ')}` : ''}
  Guards these secrets absolutely: ${neverShare.length > 0 ? neverShare.join(' | ') : 'none established'}

KEY MEMORIES (most formative first):
${memories.length > 0 ? memories.map(m => `  - [${m.memory_type}] "${m.content}" (feeling: ${m.emotional_coloring})`).join('\n') : '  No strong memories formed yet'}

RECENT AUTONOMOUS DECISIONS:
${recentDecisions || '  No autonomous decisions made yet'}

=== ENTITY SOUL INSTRUCTION FOR AI ===
When writing ${soul.display_name}'s dialogue, actions, and reactions in this scene:
1. Their SOUL above is their true inner reality — write from it.
2. Their acceptance_state (${soul.acceptance_state}) determines how they treat the MC RIGHT NOW.
3. If acceptance_state is hostile/suspicious/cautious, they can REFUSE, REJECT, or RESIST the MC.
4. Their emotional_stability (${emotion?.emotional_stability ?? 80}/100) affects their composure.
5. They do NOT exist to serve the MC — they have their own agenda (${soul.current_goal}).
6. If they are suppressing, their visible behavior contradicts their inner state.
7. Use /entity_emotion:${soul.entity_uid}:emotion:intensity/ to signal emotional shifts.
8. Use /entity_decision:${soul.entity_uid}:decision_type:reason/ for autonomous choices.
9. Use /entity_reject_mc:${soul.entity_uid}:reason/ if their trust+resentment thresholds are crossed.
=== END ENTITY SOUL: ${soul.display_name} ===
`.trim();

  return { uid: entityUid, displayName: soul.display_name, soulBlock: block };
}

export async function buildSceneEntityContext(
  novelId: number,
  presentEntityUids: string[],
  timelineId: string,
  currentScene: number,
): Promise<string> {
  if (presentEntityUids.length === 0) return '';

  const blocks = await Promise.all(
    presentEntityUids.map(uid => buildEntitySoulBlock(novelId, uid, timelineId, currentScene))
  );

  const validBlocks = blocks.filter((b): b is EntityContextBlock => b !== null);
  if (validBlocks.length === 0) return '';

  return `\n\n=== LIVING ENTITY SOUL DATA (${validBlocks.length} entities present) ===\n` +
    `CRITICAL: Each entity below has a living inner world. Write them from the inside out.\n` +
    `They can refuse the MC. They can lie. They can pursue their own goals. They are REAL.\n\n` +
    validBlocks.map(b => b.soulBlock).join('\n\n') +
    `\n=== END LIVING ENTITY SOUL DATA ===\n`;
}
