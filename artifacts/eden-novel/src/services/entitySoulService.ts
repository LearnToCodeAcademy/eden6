import {
  createEntitySoul, getEntitySoul, updateEntitySoul, adjustMCScores,
  upsertEntityEmotion, upsertEntityKnowledge, logEntityDecision,
} from '../database/entitySoulDB';
import type { EntitySoul, EntityDecision } from '../database/db';

// ─── DEFAULT SOUL FACTORY ────────────────────────────────────────────────────

export async function initEntitySoul(
  novelId: number,
  entityUid: string,
  displayName: string,
  role: string,
  genre: string,
  entityType: EntitySoul['entity_type'] = 'character',
): Promise<void> {
  const existing = await getEntitySoul(novelId, entityUid);
  if (existing) return;

  const defaults = getSoulDefaults(role, genre);

  await createEntitySoul({
    novel_id: novelId,
    entity_uid: entityUid,
    display_name: displayName,
    entity_type: entityType,
    core_values_json:     JSON.stringify(defaults.coreValues),
    core_fears_json:      JSON.stringify(defaults.coreFears),
    desires_json:         JSON.stringify(defaults.desires),
    trauma_markers_json:  JSON.stringify([]),
    personality_axes_json: JSON.stringify(defaults.personalityAxes),
    trust_threshold:      defaults.trustThreshold,
    respect_threshold:    defaults.respectThreshold,
    breaking_point:       defaults.breakingPoint,
    mc_trust_score:       50,
    mc_respect_score:     50,
    mc_affection_score:   20,
    mc_resentment_score:  0,
    has_rejected_mc:      false,
    rejection_reason:     '',
    acceptance_state:     'stranger',
    current_goal:         defaults.currentGoal,
    current_secret:       '',
    current_suspicion:    '',
    loyalty_target_uid:   '',
    primary_motivation:   defaults.primaryMotivation,
    decision_style:       defaults.decisionStyle,
    conflict_style:       defaults.conflictStyle,
    will_betray_mc_if:    '',
    will_protect_mc_if:   '',
  });

  await upsertEntityEmotion(novelId, entityUid, 'main', {});
  await upsertEntityKnowledge(novelId, entityUid, {});
}

function getSoulDefaults(role: string, genre: string): {
  coreValues: string[]; coreFears: string[]; desires: string[];
  personalityAxes: Record<string,number>;
  trustThreshold: number; respectThreshold: number; breakingPoint: number;
  currentGoal: string; primaryMotivation: string;
  decisionStyle: EntitySoul['decision_style'];
  conflictStyle: EntitySoul['conflict_style'];
} {
  const base = {
    personalityAxes: { openness: 0, aggression: 0, cynicism: 20, warmth: 20, pride: 30 },
    trustThreshold: 60,
    respectThreshold: 50,
    breakingPoint: 80,
    currentGoal: 'Survive and protect what matters to me',
    primaryMotivation: 'To endure',
    decisionStyle: 'pragmatic' as EntitySoul['decision_style'],
    conflictStyle: 'assertive' as EntitySoul['conflict_style'],
    coreValues: ['self-preservation', 'loyalty'],
    coreFears: ['powerlessness', 'betrayal'],
    desires: ['safety', 'recognition'],
  };

  const roleOverrides: Record<string, Partial<typeof base>> = {
    antagonist: {
      coreValues: ['power', 'control'],
      coreFears:  ['defeat', 'irrelevance'],
      desires:    ['dominance', 'obedience from others'],
      personalityAxes: { openness: -30, aggression: 70, cynicism: 80, warmth: -40, pride: 90 },
      trustThreshold:  80,
      breakingPoint:   90,
      decisionStyle:   'calculated',
      conflictStyle:   'aggressive',
      primaryMotivation: 'To never be weak again',
    },
    ally: {
      coreValues: ['friendship', 'duty'],
      coreFears:  ['isolation', 'failing those I care about'],
      desires:    ['belonging', 'purpose'],
      personalityAxes: { openness: 50, aggression: -10, cynicism: -20, warmth: 70, pride: 30 },
      trustThreshold:  40,
      breakingPoint:   60,
      decisionStyle:   'emotional',
      conflictStyle:   'assertive',
      primaryMotivation: 'To protect the people I have chosen',
    },
    neutral: {
      coreValues: ['self-interest', 'pragmatism'],
      personalityAxes: { openness: 20, aggression: 0, cynicism: 60, warmth: 0, pride: 40 },
      trustThreshold:  70,
      breakingPoint:   75,
      decisionStyle:   'calculated',
      conflictStyle:   'diplomatic',
      primaryMotivation: 'To profit and stay uninvolved',
    },
    monster: {
      coreValues: ['hunger', 'territory'],
      coreFears:  ['extinction', 'the alpha predator'],
      desires:    ['feeding', 'domination of territory'],
      personalityAxes: { openness: -80, aggression: 90, cynicism: 0, warmth: -90, pride: 50 },
      trustThreshold:  100,
      breakingPoint:   95,
      decisionStyle:   'impulsive',
      conflictStyle:   'aggressive',
      primaryMotivation: 'Instinct: kill, feed, survive',
    },
  };

  return { ...base, ...(roleOverrides[role] ?? {}) };
}

// ─── SCORE APPLICATION ────────────────────────────────────────────────────────

export async function applyMCActionToSoul(
  novelId: number,
  entityUid: string,
  actionType: 'kind' | 'cruel' | 'honest' | 'deceptive' | 'powerful' | 'weak' | 'protective' | 'abandoning' | 'respectful' | 'dismissive',
  intensity: 'minor' | 'moderate' | 'major',
): Promise<void> {
  const multiplier = intensity === 'minor' ? 1 : intensity === 'moderate' ? 3 : 7;
  const deltas: Record<string, { trust?: number; respect?: number; affection?: number; resentment?: number }> = {
    kind:        { trust: 2*multiplier, affection: 2*multiplier },
    cruel:       { trust: -3*multiplier, resentment: 3*multiplier },
    honest:      { trust: 3*multiplier },
    deceptive:   { trust: -4*multiplier, resentment: 2*multiplier },
    powerful:    { respect: 3*multiplier },
    weak:        { respect: -1*multiplier },
    protective:  { trust: 2*multiplier, affection: 3*multiplier, resentment: -1*multiplier },
    abandoning:  { trust: -3*multiplier, affection: -2*multiplier, resentment: 2*multiplier },
    respectful:  { trust: 1*multiplier, respect: 2*multiplier },
    dismissive:  { trust: -1*multiplier, respect: -2*multiplier, resentment: 1*multiplier },
  };
  await adjustMCScores(novelId, entityUid, deltas[actionType] ?? {});
}

// ─── REJECTION / ACCEPTANCE ───────────────────────────────────────────────────

export async function markEntityAcceptedMC(novelId: number, entityUid: string, reason: string, sceneNumber: number): Promise<void> {
  const soul = await getEntitySoul(novelId, entityUid);
  if (!soul) return;
  await updateEntitySoul(novelId, entityUid, {
    acceptance_state: soul.mc_trust_score >= 75 ? 'bonded' : 'warm',
    mc_trust_score: Math.min(100, soul.mc_trust_score + 10),
    mc_resentment_score: Math.max(0, soul.mc_resentment_score - 10),
  });
  await logEntityDecision({
    novel_id: novelId, entity_uid: entityUid, timeline_id: 'main', scene_number: sceneNumber,
    decision_type: 'accept_mc',
    trigger_reason: reason,
    internal_reasoning: `I have decided to accept this person. ${reason}`,
    outcome_text: `${entityUid} accepted the MC.`,
    soul_score_changes_json: JSON.stringify({ mc_trust_score: '+10', mc_resentment_score: '-10' }),
    was_autonomous: true,
  });
}
