import {
  getEntityWorldModel, upsertEntityWorldModel, updateMCModel,
  addToTracking, addRecentlyLearned
} from '../database/entityDeepDB';

export function generateDefaultWorldBeliefs(role: string, genre: string): string[] {
  const roleBeliefs: Record<string, string[]> = {
    antagonist: [
      'Power is the only true language',
      'Everyone has a price — find it and they are yours',
      'Sentiment is a weapon that will be turned against you',
      'Loyalty is a transaction, not a virtue',
      'Mercy is remembered as weakness',
    ],
    ally: [
      'People are worth more than they think they are',
      'Shared hardship creates bonds that cannot be bought',
      'A debt of genuine help is the only currency that matters',
      'Most cruelty comes from fear, not evil',
    ],
    neutral: [
      'Everyone is selling something',
      'Staying uninvolved is itself a choice with consequences',
      'Information is worth more than gold',
      'The person who seems least dangerous usually isn\'t',
    ],
    monster: [
      'Territory is survival',
      'The still prey is already dead',
      'Weakness invites destruction',
    ],
  };
  const genreBeliefs: Record<string, string[]> = {
    zombie:      ['The world before was a lie', 'Numbers are safety until they aren\'t', 'The living are often more dangerous than the dead'],
    cultivation: ['Heaven has a will and it is not benevolent', 'Talent means nothing without ruthlessness', 'Every shortcut has a price paid later'],
    mafia:       ['Family is real until it costs something', 'Respect shown in public is a mask', 'The man who smiles widest in a negotiation is lying'],
    cyberpunk:   ['The corps own the law', 'Data is a body and someone is always reading it', 'Every upgrade is also a leash'],
    fantasy:     ['The old magic remembers even when people forget', 'Power corrupts fastest in the righteous', 'Prophecy shapes what it predicts'],
    horror:      ['Something watches and it is patient', 'The ones who disappear knew something', 'Sanity is a social agreement that breaks under enough pressure'],
    romance:     ['Love is the only thing that can\'t be fully controlled', 'People show you who they are — believe them', 'The heart keeps its own ledger'],
    military_war:['Orders exist because individual judgment gets people killed', 'The enemy is also afraid', 'Heroism is often indistinguishable from foolishness until later'],
  };

  return [
    ...(roleBeliefs[role] ?? roleBeliefs['neutral']!),
    ...(genreBeliefs[genre] ?? []),
  ];
}

export async function inferMCModelUpdate(
  novelId: number,
  entityUid: string,
  playerAction: string,
  sceneOutput: string,
): Promise<void> {
  const text = (playerAction + ' ' + sceneOutput).toLowerCase();
  const updates: Record<string, unknown> = {};

  if (/threaten|attack|kill|destroy|crush/.test(text))    updates['perceived_dangerousness'] = 70;
  if (/help|save|protect|heal|share/.test(text))          updates['perceived_morality'] = 60;
  if (/lie|deceive|manipulate|trick|betray/.test(text))   updates['perceived_morality'] = -60;
  if (/clever|outwit|plan|strategy|noticed/.test(text))   updates['perceived_intelligence'] = 70;
  if (/confused|mistake|wrong|failed/.test(text))         updates['perceived_intelligence'] = 30;
  if (/alone|without help/.test(text))                    updates['perceived_reliability'] = 40;

  if (Object.keys(updates).length > 0) {
    await updateMCModel(novelId, entityUid, updates);
  }
}

export async function buildWorldModelBlock(novelId: number, entityUid: string, displayName: string): Promise<string> {
  const wm = await getEntityWorldModel(novelId, entityUid);
  if (!wm) return '';

  const powerStructure  = JSON.parse(wm.perceived_power_structure_json) as Array<{faction:string;power:number;attitude_toward_entity:string}>;
  const tracking        = JSON.parse(wm.currently_tracking_json) as Array<{subject:string;reason:string;what_they_noticed:string}>;
  const recentlyLearned = JSON.parse(wm.recently_learned_json) as string[];
  const wantsToKnow     = JSON.parse(wm.wants_to_know_json) as string[];
  const worldRules      = JSON.parse(wm.world_rules_beliefs_json) as string[];
  const safePlaces      = JSON.parse(wm.safe_locations_json) as string[];
  const dangerPlaces    = JSON.parse(wm.dangerous_locations_json) as string[];
  const forbidden       = JSON.parse(wm.forbidden_knowledge_json) as string[];
  const mcModel         = JSON.parse(wm.mc_model_json) as Record<string, unknown>;

  return `
  WORLD MODEL (${displayName}'s subjective understanding of reality):
    Core beliefs about how the world works: ${worldRules.slice(0, 4).join(' | ') || 'not yet established'}
    Power they respect/fear: ${powerStructure.slice(0, 3).map(p => `${p.faction}(${p.power}% power, ${p.attitude_toward_entity} to me)`).join(', ') || 'still mapping'}
    Places they feel safe: ${safePlaces.slice(0, 3).join(', ') || 'none yet'}
    Places they avoid: ${dangerPlaces.slice(0, 3).join(', ') || 'none yet'}
    ${forbidden.length > 0 ? `Topics they cannot face: ${forbidden.slice(0, 2).join(', ')} [DO NOT force confrontation unless dramatically essential]` : ''}
    Currently watching/tracking: ${tracking.slice(0, 3).map(t => `${t.subject} (${t.reason})`).join(', ') || 'nothing specific'}
    Just learned (last 3 scenes): ${recentlyLearned.slice(0, 3).join(' | ') || 'nothing notable'}
    Burning questions they seek: ${wantsToKnow.slice(0, 3).join(' | ') || 'none active'}
    
  HOW THEY SEE THE MC RIGHT NOW:
    Strength assessment: ${mcModel['perceived_strength']}/100
    Intelligence assessment: ${mcModel['perceived_intelligence']}/100
    Moral assessment: ${mcModel['perceived_morality']} (-100=evil, +100=good, their opinion only)
    Dangerousness: ${mcModel['perceived_dangerousness']}/100
    Working theory about MC: "${mcModel['working_theory']}"
    Biggest unanswered question about MC: "${mcModel['biggest_question_about_mc']}"
    If betting their life on MC's true nature: "${mcModel['would_bet_their_life_mc_is']}"
  `.trim();
}
