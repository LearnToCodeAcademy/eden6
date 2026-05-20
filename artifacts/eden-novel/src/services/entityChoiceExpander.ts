import { getEntitySoul } from '../database/entitySoulDB';
import { getEntityGoals, getEntityFingerprint } from '../database/entityDeepDB';
import type { EntitySoul, EntityBehavioralFingerprint } from '../database/db';

export interface ExpandedChoice {
  text: string;
  category: 'action' | 'dialogue' | 'observation' | 'retreat' | 'emotional' | 'strategic' | 'probe' | 'offer' | 'demand' | 'escape';
  entityReaction: string;
  riskLevel: 'safe' | 'low' | 'medium' | 'high' | 'extreme';
  potentialOutcome: string;
}

export async function buildChoiceExpansionBlock(
  novelId: number,
  primaryEntityUid: string | undefined,
  genre: string,
  currentLocation: string,
  playerAction: string,
  currentArc: string,
  sceneCount: number,
): Promise<string> {
  const soul  = primaryEntityUid ? await getEntitySoul(novelId, primaryEntityUid) : null;
  const goals = primaryEntityUid ? await getEntityGoals(novelId, primaryEntityUid) : null;
  const fp    = primaryEntityUid ? await getEntityFingerprint(novelId, primaryEntityUid) : null;

  const probeCandidates = soul ? buildProbeChoices(soul) : [];
  const offerCandidates = soul && goals ? buildOfferChoices(soul, goals) : [];
  const entitySpecific = soul ? buildEntitySpecificChoices(soul, fp ?? undefined) : [];

  return `
=== CHOICE EXPLOSION MANDATE ===

MINIMUM CHOICES THIS SCENE: 8
TARGET CHOICES THIS SCENE: 10-12
MAXIMUM CHOICES: 15

REQUIRED CHOICE CATEGORIES (must include at least one from each):

1. DIRECT ACTION choices (2-3):
   Physical or verbal actions that directly advance the immediate situation.
   Examples for this genre/location: ${getGenreActionExamples(genre, currentLocation).join(' | ')}

2. INVESTIGATION/OBSERVATION choices (1-2):
   The MC can look more carefully, listen, smell, or analyze something in the scene.
   Always include one "read the environment" option and one "read this specific person" option.
   Examples: Notice something odd about their hands | Study the room's exits | Listen to what they aren't saying

3. DIALOGUE choices — DIRECT (1-2):
   The MC speaks plainly and commits to a position.
   Range from firm to confrontational. NEVER use generic phrasing.
   These should feel like something THIS MC in THIS genre would actually say.

4. DIALOGUE choices — STRATEGIC (1-2):
   The MC speaks, but with a hidden purpose. Half-truths, deflections, tests.
   These reveal information asymmetry — the MC knows something, or is pretending they do.

5. EMOTIONAL/RELATIONAL choices (1-2):
   The MC expresses something real — vulnerability, anger, care, grief.
   These are risk: they open the MC up. But they move relationships faster than anything else.
   Examples: Admit you're afraid | Tell them what you're actually looking for | Show the wound they don't know about

${soul ? `6. ENTITY-SPECIFIC probe choices (1-2):
   These are choices that ONLY make sense given what we know about ${soul.display_name}.
   They test, appeal to, or challenge their specific soul data.
${probeCandidates.slice(0, 4).map(c => `   • ${c}`).join('\n')}` : ''}

${soul && goals ? `7. OFFER/DEMAND choices (0-2):
   Based on ${soul.display_name}'s known goals, the MC could offer something they want
   or demand something they have.
${offerCandidates.slice(0, 3).map(c => `   • ${c}`).join('\n')}` : ''}

8. WITHDRAWAL/REFRAME choices (1):
   The MC can step back, change topic, leave, buy time, or explicitly refuse.
   These are not "nothing" choices — they carry information and signal something.
   Examples: Leave without another word | Change the subject completely | Ask for time before deciding

9. UNEXPECTED/LATERAL choices (1-2):
   Choices that break the expected pattern of this interaction.
   Something that catches everyone off guard, including the entity.
   ${getGenreLateralExamples(genre).join(' | ')}

ENTITY-SPECIFIC BEHAVIOR NOTES (${soul ? soul.display_name : 'current NPC'}):
${entitySpecific.join('\n')}

ANTI-PATTERNS — NEVER generate these:
${buildAntiPatterns(genre, soul ?? null).map(p => `  ✗ ${p}`).join('\n')}

CHOICE FORMATTING RULES:
  • Each choice is 6-16 words in first person
  • Specific not generic: "Tell them you saw the body" not "Say something"
  • Every choice must be physically/socially possible given the current scene
  • Vary the energy: some choices lean forward, some hold ground, some step back
  • At least 2 choices should feel slightly risky to attempt
  • At least 1 choice should feel genuinely kind or generous
  • At least 1 choice should feel cold or calculating
  • At least 1 choice should be impossible to predict

=== END CHOICE EXPLOSION MANDATE ===
  `.trim();
}

function buildAntiPatterns(genre: string, soul: EntitySoul | null): string[] {
  return [
    'Generic triads: "Attack / Talk / Wait" — these are placeholders, not choices',
    'Passive choices that defer agency: "Wait and see what happens"',
    'Choices that repeat what the MC already did',
    'Choices requiring knowledge the MC doesn\'t have yet',
    `Genre-inappropriate options for ${genre}`,
    soul ? `Choices inconsistent with ${soul.display_name}'s established character` : '',
    'Any choice worded with "maybe" or "perhaps" — choices are decisions, not maybes',
    'More than one "explain yourself" variant',
    'Any choice framed as a question unless it is genuinely a pivotal question',
  ].filter(Boolean) as string[];
}

function buildProbeChoices(soul: EntitySoul): string[] {
  const choices: string[] = [];
  const fears    = JSON.parse(soul.core_fears_json) as string[];
  const values   = JSON.parse(soul.core_values_json) as string[];
  const desires  = JSON.parse(soul.desires_json) as string[];

  if (fears[0])   choices.push(`Mention something that touches on ${fears[0]} — see how they react`);
  if (values[0])  choices.push(`Appeal to their stated value of ${values[0]} — test if it holds`);
  if (desires[0]) choices.push(`Offer something related to ${desires[0]} — it might change the dynamic`);
  if (soul.current_secret) choices.push(`Ask a question that circles close to what they're hiding`);
  if (soul.current_goal)   choices.push(`Say something that would advance or threaten: "${soul.current_goal.slice(0, 40)}"`);

  return choices;
}

function buildOfferChoices(soul: EntitySoul, goals: { immediate_goal_json: string }): string[] {
  const immediate = JSON.parse(goals.immediate_goal_json) as { description: string; mc_is_obstacle: boolean };
  const choices: string[] = [];
  if (immediate.mc_is_obstacle) choices.push(`Offer to stop being in the way of: "${immediate.description.slice(0, 50)}"`);
  else choices.push(`Offer to actively help with: "${immediate.description.slice(0, 50)}"`);
  choices.push('Make a conditional offer: help them with something in exchange for information');
  return choices;
}

function buildEntitySpecificChoices(soul: EntitySoul, fp: EntityBehavioralFingerprint | undefined): string[] {
  const lines: string[] = [];
  if (soul.acceptance_state === 'hostile')    lines.push(`• ${soul.display_name} is HOSTILE — choices that try to apologize or reconcile face a wall; choices that show understanding of WHY they're hostile have a slim chance`);
  if (soul.acceptance_state === 'bonded')     lines.push(`• ${soul.display_name} is BONDED — they can be trusted with real information; choices can be more direct and vulnerable`);
  if (soul.acceptance_state === 'suspicious') lines.push(`• ${soul.display_name} is SUSPICIOUS — every choice the MC makes is being evaluated for ulterior motive; appearing too helpful will increase suspicion`);
  if (soul.has_rejected_mc)                   lines.push(`• ${soul.display_name} has FORMALLY REJECTED the MC — words alone cannot fix this; only actions over multiple scenes can`);
  if (soul.current_secret)                    lines.push(`• They are hiding: "${soul.current_secret.slice(0, 60)}" — choices that inadvertently get close will make them shut down or deflect`);
  if (soul.mc_resentment_score > 70)          lines.push(`• Resentment is at ${soul.mc_resentment_score}/100 — warmth from the MC will be read as manipulation`);
  return lines;
}

function getGenreActionExamples(genre: string, _location: string): string[] {
  const examples: Record<string, string[]> = {
    zombie:      ['Use them as a distraction', 'Check if the perimeter is still secure', 'Take the supplies before explaining yourself'],
    cultivation: ['Demonstrate your cultivation level — or hide it', 'Challenge them to a brief exchange of techniques', 'Show respect in the formal manner of this sect'],
    mafia:       ['Make the offer directly — no theater', 'Place your weapon on the table', 'Name someone you both know'],
    cyberpunk:   ['Run a surface scan of their hardware', 'Drop a data chip — let them decide whether to pick it up', 'Invoke the contract you know exists'],
    fantasy:     ['Draw on a small amount of power — just enough to be noticed', 'Name the faction you serve', 'Invoke the debt they owe'],
    horror:      ['Don\'t move. Don\'t speak. Wait.', 'Put yourself between them and the door', 'Check what they\'re holding behind their back'],
    romance:     ['Step closer', 'Say their name — just their name, nothing else', 'Do the thing they mentioned they needed done without being asked'],
    military_war:['Identify yourself and your unit', 'Give the challenge code', 'Ask for their orders not their opinion'],
  };
  return examples[genre] ?? ['Act directly', 'Hold your position', 'Change the physical dynamic'];
}

function getGenreLateralExamples(genre: string): string[] {
  const examples: Record<string, string[]> = {
    zombie:      ['Ask what they were doing before all this', 'Give them the last of your clean water'],
    cultivation: ['Bow — deeply, sincerely, surprising everyone including yourself', 'Ask about their master\'s master'],
    mafia:       ['Laugh — genuinely', 'Tell a truth no one asked for'],
    cyberpunk:   ['Go completely offline — pull the connection', 'Ask what they dream about'],
    fantasy:     ['Sing — even badly', 'Name the thing everyone is pretending isn\'t there'],
    horror:      ['Turn on every light', 'Ask it why'],
    romance:     ['Do nothing — just stay present', 'Say the thing you rehearsed NOT saying'],
    military_war:['Stand down unilaterally', 'Ask about their family'],
  };
  return examples[genre] ?? ['Do something no one expects', 'Break the pattern entirely'];
}
