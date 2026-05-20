import { getEntitySoul, adjustMCScores, markEntityRejectedMC, logEntityDecision, pushEmotionEvent } from '../database/entitySoulDB';
import type { EntityDecision } from '../database/db';

export interface AgencyTagResult {
  entityUid: string;
  decisionType: EntityDecision['decision_type'];
  reason: string;
  trustDelta: number;
  resentmentDelta: number;
  affectionDelta: number;
  respectDelta: number;
  emotionToAdd?: { emotion: string; intensity: number };
}

export async function processEntityDecisionTag(
  novelId: number,
  entityUid: string,
  decisionType: EntityDecision['decision_type'],
  reason: string,
  sceneNumber: number,
  timelineId: string,
): Promise<AgencyTagResult> {
  const soul = await getEntitySoul(novelId, entityUid);
  const result: AgencyTagResult = {
    entityUid, decisionType, reason,
    trustDelta: 0, resentmentDelta: 0, affectionDelta: 0, respectDelta: 0,
  };

  const scoreMap: Record<EntityDecision['decision_type'], Partial<AgencyTagResult>> = {
    accept_mc:      { trustDelta: 8,  affectionDelta: 5,  emotionToAdd: { emotion: 'cautious_hope', intensity: 40 } },
    reject_mc:      { trustDelta: -15, resentmentDelta: 20, emotionToAdd: { emotion: 'rejection', intensity: 80 } },
    betray_mc:      { trustDelta: -30, resentmentDelta: 10, emotionToAdd: { emotion: 'guilt_or_resolve', intensity: 70 } },
    protect_mc:     { trustDelta: 5,  affectionDelta: 10, emotionToAdd: { emotion: 'protectiveness', intensity: 60 } },
    reveal_secret:  { trustDelta: 10, affectionDelta: 5 },
    hide_truth:     { trustDelta: -2, emotionToAdd: { emotion: 'guilt', intensity: 30 } },
    pursue_own_goal:{ respectDelta: 0 },
    test_mc:        { trustDelta: -3, emotionToAdd: { emotion: 'wariness', intensity: 50 } },
    challenge_mc:   { respectDelta: -5, emotionToAdd: { emotion: 'defiance', intensity: 60 } },
    demand_from_mc: { respectDelta: -3, resentmentDelta: 5 },
    offer_to_mc:    { trustDelta: 3, affectionDelta: 3 },
    leave_mc:       { trustDelta: -10, resentmentDelta: 15 },
    join_mc:        { trustDelta: 10, affectionDelta: 8 },
    manipulate_mc:  { trustDelta: -5, emotionToAdd: { emotion: 'calculated', intensity: 70 } },
    warn_mc:        { trustDelta: 5 },
    lie_to_mc:      { trustDelta: -8, emotionToAdd: { emotion: 'anxiety', intensity: 40 } },
    forgive_mc:     { trustDelta: 12, resentmentDelta: -20, affectionDelta: 5, emotionToAdd: { emotion: 'relief', intensity: 50 } },
  };

  Object.assign(result, scoreMap[decisionType] ?? {});

  await adjustMCScores(novelId, entityUid, {
    trust: result.trustDelta,
    affection: result.affectionDelta,
    resentment: result.resentmentDelta,
    respect: result.respectDelta,
  });

  if (decisionType === 'reject_mc') {
    await markEntityRejectedMC(novelId, entityUid, reason, sceneNumber);
  }

  if (result.emotionToAdd) {
    await pushEmotionEvent(novelId, entityUid, timelineId, result.emotionToAdd.emotion, result.emotionToAdd.intensity, reason, sceneNumber);
  }

  await logEntityDecision({
    novel_id: novelId, entity_uid: entityUid, timeline_id: timelineId,
    scene_number: sceneNumber, decision_type: decisionType,
    trigger_reason: reason,
    internal_reasoning: `Soul-driven autonomous decision based on current soul state.`,
    outcome_text: `${soul?.display_name ?? entityUid} made decision: ${decisionType}`,
    soul_score_changes_json: JSON.stringify({ trust: result.trustDelta, resentment: result.resentmentDelta }),
    was_autonomous: true,
  });

  return result;
}

export async function checkAutonomousRejectionCondition(
  novelId: number, entityUid: string
): Promise<{ shouldReject: boolean; reason: string }> {
  const soul = await getEntitySoul(novelId, entityUid);
  if (!soul) return { shouldReject: false, reason: '' };

  if (soul.acceptance_state === 'hostile' && soul.mc_resentment_score > 70) {
    return { shouldReject: true, reason: `Resentment has reached ${soul.mc_resentment_score}/100 — they actively oppose the MC` };
  }
  if (soul.mc_trust_score < soul.trust_threshold && soul.mc_resentment_score > 50) {
    return { shouldReject: true, reason: `Trust (${soul.mc_trust_score}) is below threshold (${soul.trust_threshold}) and resentment is high` };
  }
  return { shouldReject: false, reason: '' };
}

export async function inferAndApplyMCAction(
  novelId: number,
  presentEntityUids: string[],
  playerAction: string,
): Promise<void> {
  const text = playerAction.toLowerCase();
  let actionType: Parameters<typeof import('./entitySoulService').applyMCActionToSoul>[2] | null = null;
  let intensity: 'minor' | 'moderate' | 'major' = 'minor';

  if (/kill|hurt|attack|betray|abandon|lie|deceive|steal/.test(text)) { actionType = 'cruel'; intensity = 'major'; }
  else if (/threat|dismiss|ignore|mock|insult/.test(text))            { actionType = 'dismissive'; intensity = 'moderate'; }
  else if (/help|save|protect|defend|sacrifice/.test(text))           { actionType = 'protective'; intensity = 'moderate'; }
  else if (/honest|truth|confess|admit|explain/.test(text))           { actionType = 'honest'; intensity = 'minor'; }
  else if (/respect|thank|appreciate|bow/.test(text))                 { actionType = 'respectful'; intensity = 'minor'; }

  if (!actionType) return;

  const { applyMCActionToSoul } = await import('./entitySoulService');
  for (const uid of presentEntityUids) {
    await applyMCActionToSoul(novelId, uid, actionType, intensity);
  }
}
