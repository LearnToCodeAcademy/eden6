import { getEntitySoul } from '../database/entitySoulDB';
import { getEntityFingerprint } from '../database/entityDeepDB';

export interface SocialReadResult {
  powerReadText: string;
  lieDetectionText: string;
  manipulationText: string;
  opportunityText: string;
}

export async function generateSocialReadBlock(
  novelId: number,
  entityUid: string,
  displayName: string,
  playerAction: string,
): Promise<string> {
  const soul = await getEntitySoul(novelId, entityUid);
  const fp   = await getEntityFingerprint(novelId, entityUid);
  if (!soul) return '';

  const actionLower = playerAction.toLowerCase();
  const pAxes = JSON.parse(soul.personality_axes_json) as Record<string, number>;

  let powerRead = '';
  if (soul.mc_respect_score > 70)       powerRead = 'Respects the MC\'s power — chooses words carefully';
  else if (soul.mc_respect_score < 30)  powerRead = 'Does not respect MC yet — feels in control of this interaction';
  else                                   powerRead = 'Uncertain of the power balance — testing';

  const cynicism = pAxes['cynicism'] ?? 30;
  let lieRead = '';
  if (cynicism > 60 && soul.mc_trust_score < 60) {
    lieRead = 'Assumes there is an angle they aren\'t being told. Is looking for it.';
  } else if (cynicism > 30) {
    lieRead = 'Slightly skeptical. Will accept the surface but file doubts away.';
  } else {
    lieRead = 'Inclined to take this at face value — may be wrong.';
  }

  let manipulation = '';
  if (soul.mc_trust_score < 40) {
    manipulation = 'Trying to reveal as little as possible while learning what the MC wants';
  } else if (soul.mc_affection_score > 60) {
    manipulation = 'Trying to strengthen the bond — will share something small to invite reciprocation';
  } else {
    manipulation = 'Playing neutral — giving just enough to seem cooperative without committing';
  }

  let opportunity = '';
  if (/help|assist|need/.test(actionLower) && soul.mc_trust_score > 50) {
    opportunity = 'Sees an opening — the MC needs something. Could ask for something in return.';
  } else if (/information|know|where|who/.test(actionLower)) {
    opportunity = 'Has information the MC wants. Deciding how much that information is worth.';
  } else if (/fight|attack|danger/.test(actionLower)) {
    opportunity = 'Assessing: is this a threat to me, or an opportunity to observe how the MC operates?';
  }

  return `
  SOCIAL INTELLIGENCE READ (${displayName}'s real-time social processing):
    Power assessment: ${powerRead}
    Honesty detection: ${lieRead}
    What they are actually trying to achieve in this conversation: ${manipulation}
    ${opportunity ? `Opportunity they see: ${opportunity}` : ''}
    ${fp ? `If lying: they will ${(JSON.parse(fp.lying_tells_json ?? '[]') as string[]).slice(0, 1).join(', ')}` : ''}
  `.trim();
}
