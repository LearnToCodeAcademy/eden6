import { getEntityFingerprint, upsertEntityFingerprint } from '../database/entityDeepDB';
import type { EntityBehavioralFingerprint } from '../database/db';

type FingerprintReturn = {
  vocabularyLevel: EntityBehavioralFingerprint['vocabulary_level'];
  speechQuirks: string[];
  deflectionPhrases: string[];
  lyingTells: string[];
  truthSignals: string[];
  nervousHabits: string[];
  comfortRituals: string[];
  dominanceSignals: string[];
  randomKnowledge: string[];
  petHates: string[];
  smallPleasures: string[];
  superstitions: string[];
  problemProcessing: EntityBehavioralFingerprint['how_they_process_problems'];
  uncertaintyHandling: EntityBehavioralFingerprint['how_they_handle_uncertainty'];
  criticismReaction: EntityBehavioralFingerprint['how_they_receive_criticism'];
};

export function generateDefaultFingerprint(role: string, _genre: string): FingerprintReturn {
  const roleDefaults: Record<string, FingerprintReturn> = {
    antagonist: {
      vocabularyLevel: 'educated',
      speechQuirks:     ['speaks in declarative statements, never questions', 'uses "we" when they mean "I" to create false inclusion', 'pauses before important words for effect'],
      deflectionPhrases:['That is not the relevant question.', 'We are getting ahead of ourselves.', 'Interesting — tell me something actually useful.'],
      lyingTells:        ['becomes very still — movement stops entirely', 'maintains eye contact longer than normal', 'voice drops half a register'],
      truthSignals:      ['uses first person singular only when truly cornered', 'short sentences', 'looks away — not avoidance, genuine discomfort with exposure'],
      nervousHabits:     ['arranges objects by size', 'rolls a coin or small object between fingers'],
      comfortRituals:    ['reviews their own plans aloud in private', 'reads something mundane before any major action'],
      dominanceSignals:  ['takes the highest chair available', 'speaks last in groups', 'names people only when granting them status'],
      randomKnowledge:   ['the exact laws of inheritance in three noble houses', 'every rank and its privileges in the local military'],
      petHates:          ['people who arrive late', 'sentences that trail off without conclusion', 'being thanked — it implies they needed to give something'],
      smallPleasures:    ['the moment a long plan succeeds', 'good tea, taken alone, before anyone else is awake'],
      superstitions:     ['never names a plan before it is complete', 'keeps something that belonged to a defeated enemy'],
      problemProcessing: 'deliberate-planning',
      uncertaintyHandling: 'gather-information',
      criticismReaction: 'attacks-back',
    },
    ally: {
      vocabularyLevel: 'common',
      speechQuirks:     ['asks follow-up questions because they actually want to know', 'uses people\'s names naturally in conversation', 'laughs before speaking when nervous'],
      deflectionPhrases:['Maybe later — I need to think about this.', 'That\'s fair, but...', 'Can I ask you something first?'],
      lyingTells:        ['adds unnecessary detail', 'checks your reaction mid-sentence', 'references something unrelated from earlier'],
      truthSignals:      ['voice goes quieter', 'stops filling silence', 'makes eye contact and holds it without agenda'],
      nervousHabits:     ['pulls at a loose thread or seam', 'taps fingers in a specific pattern'],
      comfortRituals:    ['makes or offers food or drink in stressful moments', 'checks that equipment is properly set for the fourth time'],
      dominanceSignals:  ['positions themselves between a threat and someone they care about', 'speaks clearly and first in emergencies'],
      randomKnowledge:   ['local plant and mushroom identification', 'the best routes out of most towns in the region'],
      petHates:          ['people who talk over others', 'waste of any kind', 'when someone pretends not to notice they hurt someone'],
      smallPleasures:    ['a fire when it is cold', 'when the plan the MC dismissed actually works', 'unexpected kindness from strangers'],
      superstitions:     ['keeps a small object from someone they\'ve lost', 'doesn\'t count successes until they\'re home'],
      problemProcessing: 'seeks-counsel',
      uncertaintyHandling: 'wait-and-see',
      criticismReaction: 'genuinely-considers',
    },
    neutral: {
      vocabularyLevel: 'common',
      speechQuirks:     ['gives partial answers and waits', 'never volunteers information that wasn\'t asked for', 'rephrases your question before answering it'],
      deflectionPhrases:['That depends on who\'s asking.', 'I\'m not the person to ask about that.', 'What would it matter to you?'],
      lyingTells:        ['answers too quickly', 'uses the exact phrasing of the original question', 'offers proof no one asked for'],
      truthSignals:      ['leans forward slightly', 'speaks slower', 'refers to something personal'],
      nervousHabits:     ['watches exits first when entering a room', 'keeps hands visible — a habit from somewhere'],
      comfortRituals:    ['cleans or repairs something small in idle moments', 'runs numbers or calculations mentally'],
      dominanceSignals:  ['controls the location of a meeting', 'asks rather than commands — and expects compliance'],
      randomKnowledge:   ['fair market prices for forty categories of goods', 'which officials are genuinely corrupt versus which are just expensive'],
      petHates:          ['being lied to about small things', 'people who mistake politeness for weakness'],
      smallPleasures:    ['discovering a new route through familiar territory', 'a transaction that is genuinely fair'],
      superstitions:     ['knocks twice before entering a building for the first time', 'dislikes even numbers on agreements'],
      problemProcessing: 'observes-first',
      uncertaintyHandling: 'gather-information',
      criticismReaction: 'dismissive',
    },
  };

  return roleDefaults[role] ?? roleDefaults['neutral']!;
}

export async function buildFingerprintBlock(novelId: number, entityUid: string, displayName: string): Promise<string> {
  const fp = await getEntityFingerprint(novelId, entityUid);
  if (!fp) return '';

  const quirks      = JSON.parse(fp.speech_quirks_json) as string[];
  const deflections = JSON.parse(fp.deflection_phrases_json) as string[];
  const lyingTells  = JSON.parse(fp.lying_tells_json) as string[];
  const truthSigs   = JSON.parse(fp.truth_signals_json) as string[];
  const nervous     = JSON.parse(fp.nervous_habits_json) as string[];
  const comfort     = JSON.parse(fp.comfort_rituals_json) as string[];
  const domSignals  = JSON.parse(fp.dominance_signals_json) as string[];
  const knowledge   = JSON.parse(fp.random_knowledge_json) as string[];
  const petHates    = JSON.parse(fp.pet_hates_json) as string[];
  const pleasures   = JSON.parse(fp.small_pleasures_json) as string[];
  const superstitions = JSON.parse(fp.superstitions_json) as string[];

  return `
  BEHAVIORAL FINGERPRINT (${displayName} — write EVERY scene using these):
    Vocabulary: ${fp.vocabulary_level} — match this register in ALL their dialogue
    Speech quirks: ${quirks.slice(0, 3).join(' | ')}
    When deflecting/changing subject they say: ${deflections.slice(0, 2).join(' | ')}
    LYING TELLS (show these physically when lying): ${lyingTells.slice(0, 3).join(' | ')}
    TRUTH SIGNALS (show these when genuinely honest): ${truthSigs.slice(0, 2).join(' | ')}
    Nervous habits (show under stress): ${nervous.slice(0, 2).join(' | ')}
    Comfort rituals (self-soothe behaviors): ${comfort.slice(0, 2).join(' | ')}
    Dominance signals (asserting status): ${domSignals.slice(0, 2).join(' | ')}
    They know a surprising amount about: ${knowledge.slice(0, 3).join(' | ')}
    Pet hates (small specific things): ${petHates.slice(0, 3).join(' | ')}
    Small pleasures: ${pleasures.slice(0, 2).join(' | ')}
    Superstitions: ${superstitions.slice(0, 2).join(' | ')}
    Problem-solving style: ${fp.how_they_process_problems}
    Under uncertainty: ${fp.how_they_handle_uncertainty}
    Receiving criticism: ${fp.how_they_receive_criticism}
  `.trim();
}
