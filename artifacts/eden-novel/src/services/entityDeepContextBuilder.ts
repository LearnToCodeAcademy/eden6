import { buildWorldModelBlock } from './entityWorldModelService';
import { buildGoalBlock } from './entityGoalService';
import { buildFingerprintBlock } from './entityBehaviorService';
import { buildRelationshipWebBlock, initializeCrossEntityRelationships } from './entityRelationshipGraph';
import { generateSocialReadBlock } from './entitySocialEngine';
import { assessSceneStakes } from './entityThreatAssessor';
import { buildAwarenessBlock } from './entityAwarenessEngine';
import { buildChoiceExpansionBlock } from './entityChoiceExpander';
import { getEntitySoul } from '../database/entitySoulDB';
import { getEntityWorldModel, upsertEntityWorldModel, upsertEntityGoals, upsertEntityFingerprint } from '../database/entityDeepDB';
import { generateDefaultWorldBeliefs, inferMCModelUpdate } from './entityWorldModelService';
import { generateDefaultGoals } from './entityGoalService';
import { generateDefaultFingerprint } from './entityBehaviorService';

export async function initEntityDeepData(
  novelId: number,
  entityUid: string,
  displayName: string,
  role: string,
  genre: string,
): Promise<void> {
  const beliefs = generateDefaultWorldBeliefs(role, genre);
  await upsertEntityWorldModel(novelId, entityUid, {
    world_rules_beliefs_json: JSON.stringify(beliefs),
  });

  const goals = generateDefaultGoals(role, genre, displayName);
  await upsertEntityGoals(novelId, entityUid, {
    immediate_goal_json:   JSON.stringify(goals.immediate),
    short_term_goal_json:  JSON.stringify(goals.shortTerm),
    medium_term_goal_json: JSON.stringify(goals.mediumTerm),
    life_goal_json:        JSON.stringify(goals.lifeGoal),
  });

  const fp = generateDefaultFingerprint(role, genre);
  await upsertEntityFingerprint(novelId, entityUid, {
    vocabulary_level:         fp.vocabularyLevel,
    speech_quirks_json:       JSON.stringify(fp.speechQuirks),
    deflection_phrases_json:  JSON.stringify(fp.deflectionPhrases),
    lying_tells_json:         JSON.stringify(fp.lyingTells),
    truth_signals_json:       JSON.stringify(fp.truthSignals),
    nervous_habits_json:      JSON.stringify(fp.nervousHabits),
    comfort_rituals_json:     JSON.stringify(fp.comfortRituals),
    dominance_signals_json:   JSON.stringify(fp.dominanceSignals),
    random_knowledge_json:    JSON.stringify(fp.randomKnowledge),
    pet_hates_json:           JSON.stringify(fp.petHates),
    small_pleasures_json:     JSON.stringify(fp.smallPleasures),
    superstitions_json:       JSON.stringify(fp.superstitions),
    how_they_process_problems:   fp.problemProcessing,
    how_they_handle_uncertainty: fp.uncertaintyHandling,
    how_they_receive_criticism:  fp.criticismReaction,
  });
}

export async function buildDeepSceneContext(
  novelId: number,
  presentEntities: Array<{ uid: string; name: string; role: string }>,
  _mcUid: string,
  genre: string,
  currentLocation: string,
  playerAction: string,
  currentArc: string,
  sceneCount: number,
  _timelineId: string,
): Promise<string> {
  if (presentEntities.length === 0) return '';

  for (const entity of presentEntities) {
    const hasV2 = await getEntityWorldModel(novelId, entity.uid);
    if (!hasV2) {
      await initEntityDeepData(novelId, entity.uid, entity.name, entity.role, genre);
    }
  }

  await initializeCrossEntityRelationships(novelId, presentEntities);

  const allUids = presentEntities.map(e => e.uid);
  const sections: string[] = [];

  sections.push(`\n\n╔══════════════════════════════════════════════════════════════════╗`);
  sections.push(`║         LIVING ENTITY DEEP CONTEXT v2 — READ AND FOLLOW        ║`);
  sections.push(`╚══════════════════════════════════════════════════════════════════╝`);
  sections.push(`ENTITIES IN THIS SCENE: ${presentEntities.map(e => `${e.name}(${e.role})`).join(', ')}`);
  sections.push(`Every entity below is a full person with history, goals, and will.\n`);

  for (const entity of presentEntities) {
    const soul = await getEntitySoul(novelId, entity.uid);
    if (!soul) continue;

    sections.push(`\n━━━ ${entity.name.toUpperCase()} (${entity.role}) ━━━`);

    const [worldModelBlock, goalBlock, fpBlock, relWebBlock, socialBlock, stakesBlock, awarenessBlock] = await Promise.all([
      buildWorldModelBlock(novelId, entity.uid, entity.name),
      buildGoalBlock(novelId, entity.uid, entity.name),
      buildFingerprintBlock(novelId, entity.uid, entity.name),
      buildRelationshipWebBlock(novelId, entity.uid, entity.name, allUids),
      generateSocialReadBlock(novelId, entity.uid, entity.name, playerAction),
      assessSceneStakes(novelId, entity.uid, entity.name, playerAction, currentLocation),
      buildAwarenessBlock(novelId, entity.uid, entity.name, currentLocation, playerAction),
    ]);

    if (worldModelBlock)  sections.push(worldModelBlock);
    if (goalBlock)        sections.push(goalBlock);
    if (fpBlock)          sections.push(fpBlock);
    if (relWebBlock)      sections.push(relWebBlock);
    if (socialBlock)      sections.push(socialBlock);
    if (stakesBlock)      sections.push(stakesBlock);
    if (awarenessBlock)   sections.push(awarenessBlock);
  }

  const primaryUid = presentEntities[0]?.uid;
  const choiceBlock = await buildChoiceExpansionBlock(
    novelId, primaryUid, genre, currentLocation, playerAction, currentArc, sceneCount
  );
  sections.push(`\n${choiceBlock}`);

  sections.push(`\n╔══════════════════════════════════════════════════════════════════╗`);
  sections.push(`║                END OF LIVING ENTITY DEEP CONTEXT                ║`);
  sections.push(`╚══════════════════════════════════════════════════════════════════╝\n`);

  return sections.join('\n');
}

export { inferMCModelUpdate };
