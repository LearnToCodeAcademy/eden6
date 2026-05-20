import { getEntitySoul } from '../database/entitySoulDB';
import { getEntityFingerprint } from '../database/entityDeepDB';

export async function buildAwarenessBlock(
  novelId: number,
  entityUid: string,
  displayName: string,
  _currentLocation: string,
  _sceneText: string,
): Promise<string> {
  const soul = await getEntitySoul(novelId, entityUid);
  const fp   = await getEntityFingerprint(novelId, entityUid);
  if (!soul) return '';

  const pAxes   = JSON.parse(soul.personality_axes_json) as Record<string, number>;
  const fears   = JSON.parse(soul.core_fears_json) as string[];
  const values  = JSON.parse(soul.core_values_json) as string[];
  const knowledge = fp ? JSON.parse(fp.random_knowledge_json) as string[] : [];

  const noticesList: string[] = [];

  if ((pAxes['aggression'] ?? 0) > 40) {
    noticesList.push('THREAT SCAN FIRST: notes exits, weapons, outnumbering, anyone behind MC');
  }

  if ((pAxes['cynicism'] ?? 0) > 50) {
    noticesList.push('INCONSISTENCY SCAN: notices what doesn\'t add up, what\'s too convenient, what\'s conspicuously absent');
  }

  if ((pAxes['warmth'] ?? 0) > 40) {
    noticesList.push('PEOPLE SCAN: notes who looks tired, afraid, hopeful, or in pain — even before they say anything');
  }

  fears.forEach(fear => {
    if (fear.includes('powerless'))   noticesList.push(`Notices power dynamics immediately — who has leverage over whom`);
    if (fear.includes('betray'))      noticesList.push(`Eyes for loyalty signals: who is watching whom, who won't meet whose eye`);
    if (fear.includes('abandon'))     noticesList.push(`Notes who is closest to the door, who looks like they're about to leave`);
  });

  if (knowledge.length > 0) {
    noticesList.push(`EXPERTISE NOTICE: They know a lot about ${knowledge[0]} — relevant details in the scene will catch their eye immediately`);
  }

  values.forEach(value => {
    if (value.includes('loyalty'))    noticesList.push('Notices when people act against their stated loyalties');
    if (value.includes('power'))      noticesList.push('Catalogues sources of power in every room — money, weapons, information, social position');
    if (value.includes('survival'))   noticesList.push('Automatically assesses: how many ways can I die here? How many can I avoid?');
  });

  if (noticesList.length === 0) return '';

  return `
  AWARENESS FILTERS (${displayName} will specifically NOTICE these things):
${noticesList.slice(0, 4).map(n => `    • ${n}`).join('\n')}
    
  The narrator should give ${displayName} a line or behavioral beat that shows them
  noticing something specific — this is what makes them feel real vs. generic.
  They should notice something the MC missed, or the same thing but interpret it differently.
  `.trim();
}
