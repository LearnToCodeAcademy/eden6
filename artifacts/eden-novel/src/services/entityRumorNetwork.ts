import { addKnownFact, addSuspicion, getAllEntitySouls } from '../database/entitySoulDB';
import { getRelationshipNode, addRecentlyLearned } from '../database/entityDeepDB';

export interface Rumor {
  content: string;
  about_uid: string;
  truth_level: number;
  origin_uid: string;
  reach: 'close-circle' | 'local' | 'widespread';
}

export async function propagateInformation(
  novelId: number,
  originUid: string,
  content: string,
  aboutUid: string,
  truthLevel: number,
  reach: Rumor['reach'],
): Promise<void> {
  const allSouls = await getAllEntitySouls(novelId);
  const nonOrigin = allSouls.filter(s => s.entity_uid !== originUid);

  for (const soul of nonOrigin) {
    const relationship = await getRelationshipNode(novelId, soul.entity_uid, originUid);
    const trustWithOrigin = relationship?.trust_score ?? 30;

    const propagationThreshold = reach === 'close-circle' ? 70 : reach === 'local' ? 40 : 10;
    if (trustWithOrigin < propagationThreshold) continue;

    const pAxes = JSON.parse(soul.personality_axes_json) as Record<string, number>;
    const cynicism = pAxes['cynicism'] ?? 30;

    let receivedContent = content;
    if (truthLevel < 70 && cynicism > 60) {
      receivedContent = `[DISTORTED] ${content} — possibly exaggerated`;
    }

    if (truthLevel > 60) {
      await addKnownFact(novelId, soul.entity_uid, receivedContent);
    } else {
      await addSuspicion(novelId, soul.entity_uid, receivedContent);
    }
    await addRecentlyLearned(novelId, soul.entity_uid, `Heard: ${receivedContent.slice(0, 100)}`);
  }
}

export async function witnessEvent(
  novelId: number,
  witnessUid: string,
  eventDescription: string,
): Promise<void> {
  await addKnownFact(novelId, witnessUid, `WITNESSED: ${eventDescription}`);
  await addRecentlyLearned(novelId, witnessUid, eventDescription.slice(0, 120));
}
