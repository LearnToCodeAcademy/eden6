import { getEntitySoul, updateEntitySoul } from '../database/entitySoulDB';

export async function evolveEntityPersonality(
  novelId: number,
  entityUid: string,
  scenesSinceLastEvolution: number,
): Promise<void> {
  if (scenesSinceLastEvolution < 5) return;

  const soul = await getEntitySoul(novelId, entityUid);
  if (!soul) return;

  const pAxes = JSON.parse(soul.personality_axes_json) as Record<string, number>;
  const changed: Record<string, number> = { ...pAxes };

  if (soul.mc_resentment_score > 70 && (pAxes['warmth'] ?? 0) > -50) {
    changed['warmth'] = Math.max(-100, (pAxes['warmth'] ?? 0) - 3);
    changed['cynicism'] = Math.min(100, (pAxes['cynicism'] ?? 0) + 2);
  }

  if (soul.mc_trust_score > 75 && (pAxes['openness'] ?? 0) < 80) {
    changed['openness'] = Math.min(100, (pAxes['openness'] ?? 0) + 2);
    changed['cynicism'] = Math.max(-100, (pAxes['cynicism'] ?? 0) - 1);
  }

  if (soul.mc_resentment_score > 80) {
    changed['aggression'] = Math.min(100, (pAxes['aggression'] ?? 0) + 3);
  }

  if (soul.acceptance_state === 'bonded' || soul.acceptance_state === 'devoted') {
    changed['warmth'] = Math.min(100, (pAxes['warmth'] ?? 0) + 1);
  }

  await updateEntitySoul(novelId, entityUid, {
    personality_axes_json: JSON.stringify(changed),
  });
}

export async function checkBreakthroughCondition(
  novelId: number,
  entityUid: string,
  fullSceneText: string,
): Promise<void> {
  const soul = await getEntitySoul(novelId, entityUid);
  if (!soul) return;

  const text = fullSceneText.toLowerCase();
  const pAxes = JSON.parse(soul.personality_axes_json) as Record<string, number>;

  if (/sacrificed|gave their life|died for|laid down/.test(text) && (pAxes['cynicism'] ?? 0) > 40) {
    const newAxes = { ...pAxes, cynicism: Math.max(0, (pAxes['cynicism'] ?? 0) - 15) };
    await updateEntitySoul(novelId, entityUid, { personality_axes_json: JSON.stringify(newAxes) });
  }

  if (/betrayed|used me|was lying|played me/.test(text) && (pAxes['cynicism'] ?? 0) < 80) {
    const newAxes = { ...pAxes, cynicism: Math.min(100, (pAxes['cynicism'] ?? 0) + 20), warmth: Math.max(-50, (pAxes['warmth'] ?? 0) - 10) };
    await updateEntitySoul(novelId, entityUid, { personality_axes_json: JSON.stringify(newAxes) });
  }
}
