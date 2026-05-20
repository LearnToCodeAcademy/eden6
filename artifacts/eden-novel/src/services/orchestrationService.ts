import { modelService } from './modelService';
import { presetManager } from './presetManager';
import { loadWorldState, buildContextSummary, incrementScene, incrementSceneCountAtLocation, addWorldEvent, updateWorldStateFields } from './worldStateService';
import { buildMemoryContext, recordMemory } from './memoryService';
import { buildFullGrokContext } from './grokContextBuilder';
import { parseNarrativeTags, parseBubbles, extractSpeakerNames } from '../parsers/tagParser';
import { getCharactersByNovel, createCharacter, updateCharacter, getCharacterByUid, updateRelationship, markCharacterIntroduced } from '../database/characterDB';
import { addItem, removeItem } from '../database/inventoryDB';
import { getLastScenes } from '../database/sceneDB';
import { closeChapterAndBeginNext } from './chapterService';
import { triggerLevelUp } from './progressionService';
import { loadNovel } from './novelService';
import { assignPortrait, clearPortraitCache } from './portraitService';
import type { LevelUpResult } from './progressionService';
import { buildOpeningSystemPrompt } from '../presets/novel_opening_engine';
import { buildSceneEntityContext } from './entityContextBuilder';
import { handleEntityTags } from './entityTagHandler';
import { initEntitySoul } from './entitySoulService';
import { inferAndApplyMCAction } from './entityAgencyService';
import { getEntitySoul } from '../database/entitySoulDB';
import { buildDeepSceneContext, inferMCModelUpdate } from './entityDeepContextBuilder';
import { witnessEvent } from './entityRumorNetwork';
import { evolveEntityPersonality, checkBreakthroughCondition } from './entityEvolutionService';


export interface GenerationCallbacks {
  onToken: (token: string) => void;
  onTagsParsed: (result: ReturnType<typeof parseNarrativeTags>) => void;
  onLevelUp: (result: LevelUpResult) => void;
  onChapterEnd: (chapterId: number) => void;
  onPilotPause: (reason: string) => void;
  onNewCharacter: (name: string) => void;
  onSkillUnlock: (skillName: string) => void;
  onError: (err: string) => void;
  onEntityRejection?: (events: Array<{entityUid: string; payload: Record<string, string>}>) => void;
}

const isLargeContextProvider = () => {
  const p = modelService.getProvider();
  return p === 'grok' || p === 'gemini' || p === 'openai' || p === 'claude' || p === 'nova' || p === 'bedrock';
};

// ─── HOOK TIMELINE ANALYZER ──────────────────────────────────────────────────

interface HookAnalysis {
  isRegression: boolean;
  hasFutureEvent: boolean;
  timeBefore: string | null;
  futureEvent: string;
  openingBlock: string;
}

function analyzeHook(hook: string, mcName: string): HookAnalysis {
  if (!hook || !hook.trim()) {
    return { isRegression: false, hasFutureEvent: false, timeBefore: null, futureEvent: '', openingBlock: '' };
  }

  const hookLower = hook.toLowerCase();
  const isRegression = /\b(reborn|rebirth|past life|previous life|died|perished|death|reincarn|transmigrat|regression|second chance|time travel|time-travel|woke up (?:in|as)|returned to|went back|once again)\b/.test(hookLower);
  const hasFutureEvent = /\b(before the|prior to|one month|two months|three months|a week|two weeks|\d+ (?:month|week|day|year)s? before|before it|before (?:everything|chaos|collapse|disaster|catastrophe|apocalypse|the war|the outbreak|the invasion))\b/.test(hookLower);
  const timeBeforeMatch = hookLower.match(/(\d+|one|two|three|four|five|six|seven|eight|nine|ten|a few|several)\s+(month|week|day|year)s?\s+before/);
  const timeBefore = timeBeforeMatch ? timeBeforeMatch[0] : null;

  const eventPatterns = [
    /\b(ice age|ice-age)\b/i, /\b(apocalypse|apocalyptic [a-z]+ [a-z]+)\b/i,
    /\b(zombie (?:outbreak|apocalypse|invasion))\b/i, /\b(catastroph[a-z]+)\b/i,
    /\b(collapse of [a-z ]+)\b/i, /\b(the (?:war|invasion|outbreak|disaster|calamity|crisis|event|incident))\b/i,
    /\b(meteor|comet|asteroid)\b/i, /\b(world (?:war|destruction|end))\b/i,
  ];
  let futureEvent = 'the catastrophic event';
  for (const pat of eventPatterns) {
    const m = hook.match(pat);
    if (m) { futureEvent = m[0]; break; }
  }

  let openingBlock = '';
  if (isRegression) {
    const timeStr = timeBefore ? `**${timeBefore}** — BEFORE ${futureEvent} occurs` : 'at the moment of rebirth/return to the past';
    openingBlock = `
━━━ HOOK TIMELINE ANALYSIS — YOU MUST FOLLOW THIS PRECISELY ━━━
The player's hook describes a REGRESSION / REBIRTH story.
◆ WHEN DOES THE STORY START:
  The story begins ${timeStr}.
${timeBefore ? `  → ${futureEvent.toUpperCase()} HAS NOT HAPPENED YET.\n  → The world is COMPLETELY NORMAL at story opening.` : '  → The MC has just been reborn / returned to the past.'}
◆ WHAT ${mcName.toUpperCase()} KNOWS (inner world, secret):
  → They remember their past life, their death, and everything that happened.
  → They KNOW what is coming.
◆ STRICTLY FORBIDDEN IN THE OPENING:
  ✗ DO NOT begin with ${futureEvent} already happening
  ✗ DO NOT show signs of disaster, chaos, or the event's effects
  ✗ DO NOT have other characters react to any disaster
  ✗ DO NOT skip past the rebirth moment
◆ WHAT THE OPENING MUST SHOW:
  ✓ ${mcName} waking up or becoming aware
  ✓ The shock/realization of being back
  ✓ Mundane details that contrast with what ${mcName} knows
  ✓ An NPC who appears completely normal
  ✓ ${mcName}'s urgency hidden from others
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`;
  } else if (hook.trim()) {
    openingBlock = `
━━━ HOOK CONTEXT — BEGIN HERE ━━━
The player's story hook describes this scenario:
"${hook}"
YOUR JOB: Begin the story at the VERY START. Don't summarize. BEGIN INSIDE IT.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`;
  }

  return { isRegression, hasFutureEvent, timeBefore, futureEvent, openingBlock };
}

function buildTimelineConstraint(hook: HookAnalysis, mcName: string): string {
  if (!hook.isRegression && !hook.hasFutureEvent) return '';
  const eventName = hook.futureEvent || 'the coming event';
  return `
══════════════════════════════════════════════════════════
CRITICAL TIMELINE CONSTRAINT — MUST OBEY EVERY SCENE:
══════════════════════════════════════════════════════════
The story is currently set ${hook.timeBefore ? hook.timeBefore + ' BEFORE' : 'BEFORE'} ${eventName}.
${eventName.toUpperCase()} HAS NOT HAPPENED YET. The world is still completely normal.
• Each player action = a few minutes to a few hours pass. NEVER days or months.
• NO signs of disaster, chaos, or the event's effects.
• NPCs are completely unaware of what is coming.
• ${mcName} privately knows the future — urgency is internal.
• DO NOT trigger, start, or hint at ${eventName} beginning yet.
• The story can only reach ${eventName} after many actions over many chapters.
══════════════════════════════════════════════════════════`;
}

// ─── STORY DRIFT / OFF-TOPIC TRACKING ─────────────────────────────────────────

function buildDriftRecoveryPrompt(genre: string, storySeed: string, driftCount: number): string {
  return `
⚠️ STORY DRIFT RECOVERY — PRIORITY OVERRIDE ⚠️
The narrative has drifted off-genre for ${driftCount} consecutive actions.
YOU MUST forcefully return the story to its ${genre.toUpperCase()} core focus.

Genre anchor: ${genre}
Story seed: ${storySeed || 'none'}

RECOVERY RULES:
1. IGNORE the player's off-topic action completely
2. Return to the LAST on-genre scene moment
3. Re-establish the core threat/conflict of ${genre} immediately
4. Use a narrator transition: "But the ${genre} world did not pause..."
5. Re-introduce the central genre elements within 2 bubbles
6. Make the MC feel the consequences of their distraction

END WITH /choice/ lines that are ALL grounded in the ${genre} reality.
`;
}

// ─── GENRE INTEGRITY PROMPT INJECTION ───────────────────────────────────────

function buildGenreIntegrityBlock(genre: string): string {
  return `
══════════════════════════════════════════════════════════
GENRE INTEGRITY — NON-NEGOTIABLE
══════════════════════════════════════════════════════════
Genre: ${genre.toUpperCase()}

You are writing a ${genre} story. These are the CORE ELEMENTS that must ALWAYS be present:
${getGenreCoreElements(genre)}

RULES:
• The ${genre} world continues to exist regardless of what the player does
• Even during character moments, the ${genre} threat/atmosphere is present
• Never let the story become a generic conversation — always tie back to ${genre}
• If the player does something off-genre, acknowledge it briefly, then PIVOT back to ${genre}
• The ${genre} setting is ALIVE — it changes, it reacts, it doesn't wait for the MC
══════════════════════════════════════════════════════════`;
}

function getGenreCoreElements(genre: string): string {
  const cores: Record<string, string> = {
    zombie: 'The infected roam. Every sound matters. Safe zones are fragile. Resources are scarce. Trust is dangerous.',
    cultivation: 'Spiritual energy flows through all things. Sect politics are deadly. Realms define power. Ancient secrets exist.',
    school: 'Social hierarchy is visible. Clubs have power. Teachers hide things. Rooftops hold secrets. The system is watching.',
    cyberpunk: 'Corporations own everything. Implants change humanity. The net is alive. Street level is brutal. Information is currency.',
    fantasy: 'Magic has rules and costs. Kingdoms scheme. Monsters exist. Legends are real. The world has depth.',
    mafia: 'Territory is blood. Loyalty is tested. The code exists. Violence is business. Family is everything.',
    romance: 'Emotions have weight. Connections matter. The past shapes the present. Vulnerability is strength.',
    horror: "Something is wrong. The rules don't apply here. Fear is physical. The threat is relentless.",
    detective: 'Cases have layers. Evidence lies. Everyone has secrets. The system is flawed. Truth is hard-won.',
    space_scifi: 'Space is vast and hostile. Technology has limits. Aliens exist. Resources are scarce. Distance changes everything.',
    military_war: 'Chain of command matters. Lives are on the line. Strategy versus survival. The enemy is real.',
    apocalypse: 'Civilization is gone. Hope is scarce. Groups form and fracture. The world is dangerous.',
    historical: 'Era defines behavior. Power is inherited. Tradition binds. Change is slow. Honor has weight.',
    survival: 'Nature is unforgiving. Skills matter. Resources are limited. The elements are real threats.',
    superpower: 'Power has consequences. Society reacts. Control is hard. Identity is questioned.',
    isekai: 'The world has its own rules. Adaptation is survival. The system exists. Home is distant.',
    vampire: 'Blood defines power. Night is domain. Humanity is prey. Ancient laws bind. Hunger is constant.',
    slice_of_life: 'Daily moments matter. Relationships grow slowly. Small events have weight. Time passes.',
    thriller: 'Tension is constant. The clock is ticking. Trust no one. Information is power. Stakes are high.',
    crime_noir: 'The city is corrupt. Everyone has an angle. Morality is gray. The truth costs.',
  };
  return cores[genre] ?? 'Maintain the core themes and atmosphere of the genre at all times.';
}

function parseChoicesFromText(text: string): string[] {
  const choices: string[] = [];
  for (const line of text.split('\n')) {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('/choice/')) {
      const content = trimmed.replace('/choice/', '').trim();
      if (content) {
        choices.push(content); // preserve full text including -> "roleplay" suffix
      }
    }
  }
  return choices;
}

export async function generateNextScene(
  novelId: number,
  timelineId: string,
  mcUid: string,
  mcName: string,
  genre: string,
  userAction: string,
  callbacks: GenerationCallbacks,
  maxTokens = 600,
  temperature = 0.7,
  offTopicCount = 0,
  lastChoices?: string[],
  dryRun = false
): Promise<string> {
  const useLargeContext = isLargeContextProvider();

  const novel = await loadNovel(novelId);
  const storySeed = novel?.story_seed ?? '';
  const startingLocation = novel?.starting_location ?? '';
  const hookAnalysis = analyzeHook(storySeed, mcName);
  const timelineConstraint = buildTimelineConstraint(hookAnalysis, mcName);

  const ws = await loadWorldState(novelId);
  const worldCtx = buildContextSummary(ws);
  const characters = await getCharactersByNovel(novelId);

  // ─── LES: Build entity soul context for present characters ───────────────────
  const presentNonMcUids = characters
    .filter(c => c.role !== 'protagonist' && c.status === 'alive')
    .map(c => c.internal_uid);

  for (const char of characters.filter(c => c.role !== 'protagonist' && c.status === 'alive')) {
    const hasSoul = await getEntitySoul(novelId, char.internal_uid);
    if (!hasSoul) {
      await initEntitySoul(novelId, char.internal_uid, char.display_name, char.role, genre);
    }
  }

  await inferAndApplyMCAction(novelId, presentNonMcUids, userAction);

  const entityContextBlock = await buildSceneEntityContext(
    novelId, presentNonMcUids, timelineId, ws.current_scene ?? 0
  );

  // ─── LES v2: Build deep entity context ──────────────────────────────────────
  const presentEntitiesForV2 = characters
    .filter(c => c.role !== 'protagonist' && c.status === 'alive')
    .map(c => ({ uid: c.internal_uid, name: c.display_name, role: c.role }));

  const deepEntityContext = await buildDeepSceneContext(
    novelId,
    presentEntitiesForV2,
    mcUid,
    genre,
    ws.current_location ?? '',
    userAction,
    ws.current_arc ?? 'Prologue',
    ws.current_scene ?? 0,
    timelineId,
  );

  let contextBlock: string;

  if (useLargeContext) {
    const fullCtx = await buildFullGrokContext(novelId, timelineId);
    contextBlock = `FULL STORY CONTEXT (use this to maintain perfect continuity):\n${fullCtx}`;
  } else {
    const memCtx = await buildMemoryContext(novelId, timelineId);
    const recentScenes = await getLastScenes(novelId, timelineId, 3);
    const npcChars = characters.filter(c => c.display_name !== mcName);
    const charSummary = npcChars.slice(0, 8).map(c => `${c.display_name} (${c.role}, ${c.status})`).join(', ');
    const recentSummary = recentScenes.map(s => s.raw_output.slice(0, 200)).join('\n---\n');
    contextBlock = [
      `WORLD CONTEXT:\n${worldCtx}`,
      `ACTIVE NPCs: ${charSummary || 'none yet'}`,
      `RECENT MEMORIES:\n${memCtx}`,
      `RECENT EVENTS:\n${recentSummary}`,
    ].join('\n\n');
  }

  const unintroPcs = characters
    .filter(c => c.role !== 'protagonist' && !c.has_introduced_self && c.status === 'alive')
    .slice(0, 2);

  const introNudge = unintroPcs.length > 0
    ? `\nCHARACTER INTRO NEEDED: ${unintroPcs.map(c => c.display_name).join(' and ')} hasn't introduced themselves yet. Have them state their name and show personality through dialogue.`
    : '';

  const mcKnowledgeState = (genre === 'isekai' || ws.mcIsReborn)
    ? 'stranger-to-world'
    : 'familiar-world';

  const sceneAwarenessContext = [
    `=== SCENE AWARENESS CONTEXT ===`,
    `Current location: ${ws.current_location || 'unknown'}`,
    `Current time: ${ws.time_of_day || 'unknown'}`,
    `Scene count at this location: ${ws.sceneCountAtLocation || 0}`,
    `Characters physically present: ${characters.filter(c => c.status === 'alive' && c.role !== 'protagonist').slice(0, 6).map(c => c.display_name).join(', ') || 'none'}`,
    `MC knowledge state: ${mcKnowledgeState}`,
    `Unintroduced characters present: ${unintroPcs.map(c => c.display_name).join(', ') || 'none'}`,
    `Active tension level: ${ws.tensionLevel || 'low'}`,
    `=== END SCENE AWARENESS CONTEXT ===`,
  ].join('\n');

  const locationBlock = startingLocation
    ? `\nSTORY STARTING LOCATION: "${startingLocation}"\nHonor it unless a location_change tag fired.`
    : '';

  // Story drift recovery: if off-topic count >= 5, inject recovery prompt
  const driftBlock = offTopicCount >= 5
    ? buildDriftRecoveryPrompt(genre, storySeed, offTopicCount)
    : '';

  const genreIntegrity = buildGenreIntegrityBlock(genre);

  const systemPrompt = presetManager.getGenreSystemPrompt(genre);

  const choiceFormatReminder = `
CRITICAL REMINDER — CHOICE FORMAT FOR THIS SCENE:
Every /choice/ line MUST use this exact format:
  /choice/ [description] -> "[ACTUAL WORDS spoken or action taken]"

The text after -> is shown VERBATIM as the player's speech bubble on screen.
It must sound like a real person speaking or acting — NOT a description of what they do.

CORRECT:  /choice/ Ask about first week -> "What happened in the first week? All of it."
WRONG:    /choice/ Ask about first week -> "Ask what happened in the first week."

CORRECT:  /choice/ Challenge his claim -> "You don't know what I've seen."
WRONG:    /choice/ Challenge his claim -> "Challenge what he just said about you."

Generate MINIMUM 8 choices (target 10-12). Each roleplay text is 2-12 words. Each is different in tone.
NO choice roleplay text starts with "Ask", "Tell", "Demand", "Say", "Offer", or "Try".
`.trim();

  const userPrompt = [
    timelineConstraint,
    locationBlock,
    genreIntegrity,
    driftBlock,
    `PLAYER CHARACTER (MC): ${mcName} — NEVER write [${mcName}]: dialogue. Player controls them.`,
    ``,
    contextBlock + introNudge,
    ``,
    sceneAwarenessContext,
    ``,
    entityContextBlock,
    deepEntityContext,
    choiceFormatReminder,
    `PLAYER ACTION: "${userAction}"`,
    ``,
    `Write the next scene. Small moment — minutes pass, not hours or days.`,
    `Show realistic consequences on the people immediately present.`,
    `Use [NPC Name]: "..." for NPC dialogue. Never generate ${mcName}'s spoken words.`,
    ``,
    `CHOICE FORMAT (always last lines):`,
    `/choice/ [specific action the player can take, grounded in this scene] -> "MC's in-character spoken words if they choose this"`,
    `/choice/ [a different approach] -> "MC's in-character response"`,
    `/choice/ [a quieter or more careful option] -> "MC's in-character response"`,
    ``,
    `REMEMBER: The player CANNOT proceed without choices. Always end with /choice/ lines.`,
    `The MC's spoken text (after ->) will be displayed when the player clicks that choice.`,
  ].filter(Boolean).join('\n');

  let fullText = '';
  try {
    const stream = modelService.generateStream(systemPrompt, userPrompt, {
      maxTokens: useLargeContext ? 2000 : maxTokens,
      temperature,
    });
    for await (const token of stream) {
      fullText += token;
      callbacks.onToken(token);
    }
  } catch (e) {
    callbacks.onError((e as Error).message);
    return fullText;
  }

  const parsed = parseNarrativeTags(fullText);

  // Smart choice validation: re-call AI if choices are missing or identical to previous set
  const previousChoices = lastChoices ?? [];
  const hasChoices = parsed.choices.length >= 2;
  const allSame = parsed.choices.length > 0 && previousChoices.length > 0 &&
    parsed.choices.every((c, i) => c === previousChoices[i]);

  if (!hasChoices || allSame) {
    // Strip any existing (invalid/duplicate) /choice/ lines from fullText before replacing
    const strippedText = fullText.split('\n').filter(l => !l.trimStart().startsWith('/choice/')).join('\n');

    const presentCharacters = characters
      .filter(c => c.status === 'alive' && c.role !== 'protagonist')
      .slice(0, 6)
      .map(c => c.display_name)
      .join(', ');
    const mcTraitsStr = novel?.mc_traits_json && novel.mc_traits_json !== '{}' ? novel.mc_traits_json : 'not specified';
    const choiceOnlyPrompt = `The following scene just happened in a ${genre} story:\n${strippedText.slice(-800)}\n\nCurrent location: ${ws.current_location ?? 'unknown'}\nScene count at this location: ${ws.sceneCountAtLocation ?? 0}\nCharacters present: ${presentCharacters || 'none'}\nMC traits: ${mcTraitsStr}\n\nGenerate ONLY 4 choices for what the player can do right now.\nFormat EXACTLY: /choice/ [player action label] -> "MC's in-character spoken words"\nOutput ONLY /choice/ lines, nothing else.`;

    try {
      const choiceText = await modelService.generateText('', choiceOnlyPrompt, { maxTokens: 200, temperature: 0.8 });
      const regenerated = parseChoicesFromText(choiceText);
      if (regenerated.length >= 2) {
        const choiceStr = '\n' + regenerated.map(c => `/choice/ ${c}`).join('\n');
        fullText = strippedText + choiceStr;
        callbacks.onToken(choiceStr);
        parsed.choices.length = 0;
        parsed.choices.push(...regenerated);
      } else {
        throw new Error('insufficient regenerated choices');
      }
    } catch {
      // Silent failure — story continues, user can tap the scene area to re-generate
      console.warn('[Eden] Choice re-generation failed silently.');
      return fullText;
    }
  }

  // dryRun=true (predictive pre-generation): skip all state mutations so we
  // don't corrupt progression/memory/inventory/world state before the player chooses.
  if (dryRun) return fullText;

  // Delegate all tag-driven DB mutations to the shared effect pipeline.
  await applyParsedEffects(novelId, timelineId, mcUid, mcName, genre, fullText, callbacks);

  // ─── LES v2: Post-generation updates ─────────────────────────────────────────
  try {
    for (const uid of presentNonMcUids) {
      await inferMCModelUpdate(novelId, uid, userAction, fullText);
    }

    const eventSummary = fullText.slice(0, 200).replace(/\/[^/]+\//g, '').trim();
    for (const uid of presentNonMcUids) {
      await witnessEvent(novelId, uid, eventSummary);
    }

    const sceneNum = ws.current_scene ?? 0;
    if (sceneNum % 5 === 0) {
      for (const uid of presentNonMcUids) {
        await evolveEntityPersonality(novelId, uid, 5);
      }
    }

    for (const uid of presentNonMcUids) {
      await checkBreakthroughCondition(novelId, uid, fullText);
    }
  } catch (err) {
    console.warn('[LES v2] Post-generation update error:', err);
  }

  return fullText;
}

/**
 * Applies all tag-driven side effects for a completed scene (DB writes, callbacks).
 * Called by both the normal generation path and the predictive cache-hit path so
 * progression/memory/inventory/world-state mutations are identical regardless of
 * whether the scene text came from a live stream or a pre-generated cache entry.
 */
export async function applyParsedEffects(
  novelId: number,
  timelineId: string,
  mcUid: string,
  mcName: string,
  genre: string,
  fullText: string,
  callbacks: GenerationCallbacks
): Promise<void> {
  const ws = await loadWorldState(novelId);
  const characters = await getCharactersByNovel(novelId);
  const novel = await loadNovel(novelId);

  const parsed = parseNarrativeTags(fullText);
  callbacks.onTagsParsed(parsed);

  // ─── LES: Process all entity tags from AI output ─────────────────────────────
  try {
    const entityTagEvents = await handleEntityTags(
      novelId, timelineId, ws.current_scene ?? 0, fullText
    );
    const rejectionEvents = entityTagEvents
      .filter(e => e.type === 'reject_mc')
      .map(e => ({ entityUid: e.entityUid, payload: e.payload }));
    if (rejectionEvents.length > 0 && callbacks.onEntityRejection) {
      callbacks.onEntityRejection(rejectionEvents);
    }
  } catch (err) {
    console.warn('[LES] Entity tag processing error:', err);
  }

  await incrementScene(novelId);
  await incrementSceneCountAtLocation(novelId, parsed.locationChange || ws.current_location);
  await recordMemory(novelId, timelineId, parsed.cleanText.slice(0, 300), 5, [genre, ws.current_arc]);

  if (parsed.locationChange) {
    await updateWorldStateFields(novelId, { current_location: parsed.locationChange });
  }
  for (const ev of parsed.worldEvents) {
    await addWorldEvent(novelId, ev);
  }

  const speakerMatches = fullText.match(/\[([^\]]+)\]:/g) ?? [];
  for (const match of speakerMatches) {
    const name = match.replace(/[\[\]:]/g, '').trim();
    if (isMCSpeaker(name, mcName)) continue;
    const char = characters.find(c => c.display_name.toLowerCase() === name.toLowerCase());
    if (char && !char.has_introduced_self) {
      await markCharacterIntroduced(char.internal_uid, novelId);
    }
  }

  for (const nc of parsed.newCharacters) {
    callbacks.onNewCharacter(nc.name);
    const existing = await getCharacterByUid(nc.name, novelId) || characters.find(c => c.display_name.toLowerCase() === nc.name.toLowerCase());
    if (existing) {
      if (nc.description) {
        try {
          let meta: Record<string, unknown> = {};
          try { meta = JSON.parse(existing.metadata_json); } catch {}
          meta.description = nc.description;
          await updateCharacter(existing.id!, { metadata_json: JSON.stringify(meta) });
        } catch {}
      }
      continue;
    }
    const portrait = await assignPortrait(novelId, '', nc.name, nc.gender, nc.role, genre);
    const newChar = await createCharacter({
      novel_id: novelId,
      display_name: nc.name,
      portrait_path: portrait.type === 'image' && portrait.src ? portrait.src : '',
      status: 'alive',
      gender: nc.gender,
      role: nc.role,
      metadata_json: nc.description ? JSON.stringify({ description: nc.description }) : '{}',
      first_appeared_chapter: ws.current_chapter,
      current_location: ws.current_location ?? '',
      has_introduced_self: false,
    });
    // LES soul init for newly discovered character
    try {
      await initEntitySoul(novelId, newChar.internal_uid, newChar.display_name, newChar.role, genre);
    } catch (err) {
      console.warn('[LES] Failed to init soul for new char:', err);
    }
  }

  const rawBubbles = parseBubbles(fullText);
  const speakerNames = extractSpeakerNames(rawBubbles, mcName);
  for (const speakerName of speakerNames) {
    const existing = characters.find(c => c.display_name.toLowerCase() === speakerName.toLowerCase());
    if (!existing) {
      const portrait = await assignPortrait(novelId, '', speakerName, 'unknown', 'npc', genre);
      await createCharacter({
        novel_id: novelId,
        display_name: speakerName,
        portrait_path: portrait.type === 'image' && portrait.src ? portrait.src : '',
        status: 'alive',
        gender: 'unknown',
        role: 'npc',
        metadata_json: '{}',
        first_appeared_chapter: ws.current_chapter,
        current_location: ws.current_location ?? '',
        has_introduced_self: true,
      });
    } else if (!existing.has_introduced_self) {
      await markCharacterIntroduced(existing.internal_uid, novelId);
    }
  }

  for (const ia of parsed.inventoryAdds) {
    await addItem(novelId, mcUid, ia.item, ia.qty);
  }
  for (const ir of parsed.inventoryRemoves) {
    await removeItem(novelId, mcUid, ir.item, ir.qty);
  }
  for (const cd of parsed.characterDeaths) {
    const char = await getCharacterByUid(cd, novelId);
    if (char?.id) await updateCharacter(char.id, { status: 'dead' });
  }
  for (const ru of parsed.relationshipUpdates) {
    await updateRelationship(novelId, mcUid, ru.uid, ru.type, ru.val);
  }
  if (parsed.levelUp) {
    try {
      const lvlResult = await triggerLevelUp(novelId, mcUid, genre);
      callbacks.onLevelUp(lvlResult);
    } catch {}
  }
  for (const su of parsed.skillUnlocks) {
    callbacks.onSkillUnlock(su);
  }
  if (parsed.chapterEnd) {
    try {
      const { newChapterId } = await closeChapterAndBeginNext(novelId, timelineId);
      callbacks.onChapterEnd(newChapterId);
      await updateWorldStateFields(novelId, {
        current_chapter: ws.current_chapter + 1,
        scene_count_since_chapter: 0,
      });
    } catch {}
  }
  if (parsed.pilotPause) {
    callbacks.onPilotPause(parsed.pilotPause);
  }
}

// ─── STORY FANTASY ANALYZER (FIX 22) ─────────────────────────────────────────

interface FantasyAnalysis {
  genreFantasy: string;
  openingEnergy: 'urgent' | 'tense' | 'slow_burn' | 'atmospheric' | 'kinetic' | 'mysterious';
  mcPsychology: string;
  urgencyLevel: 'critical' | 'high' | 'medium' | 'low';
  emotionalDirection: string;
  narrativePacing: 'explosive' | 'escalating' | 'slow_burn' | 'steady';
  playerExpectation: string;
  futureKnowledge: boolean;
  revengeMotivation: boolean;
  romanticTension: boolean;
  survivalPressure: boolean;
  fearIntensity: 'none' | 'mild' | 'moderate' | 'extreme';
  powerFantasy: boolean;
  investigationFocus: boolean;
  isRegression: boolean;
  hasFutureEvent: boolean;
  timeBefore: string;
  futureEvent: string;
  openingBlock: string;
}

export function storyFantasyAnalyzer(storySeed: string, genre: string, mcName: string): FantasyAnalysis {
  const seed = storySeed.toLowerCase();

  const isRegression = ['reborn','rebirth','past life','previous life','died and','reincarnated','transmigrated','regression','second chance','returned to','went back','woke up in'].some(k => seed.includes(k)) || genre === 'isekai';
  const revengeMotivation = ['revenge','avenge','kill them','take them down','make them pay','destroy','punish'].some(k => seed.includes(k));
  const powerFantasy = ['become strong','get stronger','power','invincible','strongest','unbeatable','surpass'].some(k => seed.includes(k));
  const romanticTension = genre === 'romance' || ['love','crush','feelings','relationship','romance','heart','attraction'].some(k => seed.includes(k));
  const survivalPressure = ['zombie','survival','apocalypse','military_war','horror'].includes(genre) || ['survive','apocalypse','escape','danger','threat','attack','outbreak'].some(k => seed.includes(k));
  const fearIntensity: FantasyAnalysis['fearIntensity'] = genre === 'horror' ? 'extreme' : genre === 'thriller' ? 'moderate' : survivalPressure ? 'mild' : 'none';

  let openingEnergy: FantasyAnalysis['openingEnergy'] = 'atmospheric';
  if (isRegression || revengeMotivation || survivalPressure) openingEnergy = 'urgent';
  else if (genre === 'horror' || genre === 'thriller') openingEnergy = 'tense';
  else if (genre === 'romance' || genre === 'slice_of_life') openingEnergy = 'slow_burn';
  else if (genre === 'detective') openingEnergy = 'mysterious';
  else if (['zombie','military_war','superpower'].includes(genre)) openingEnergy = 'kinetic';

  let urgencyLevel: FantasyAnalysis['urgencyLevel'] = 'medium';
  if (isRegression || (survivalPressure && revengeMotivation)) urgencyLevel = 'critical';
  else if (survivalPressure || revengeMotivation) urgencyLevel = 'high';
  else if (genre === 'romance' || genre === 'slice_of_life') urgencyLevel = 'low';

  let playerExpectation = `Experience a compelling ${genre} story`;
  if (isRegression && revengeMotivation) playerExpectation = `Use future knowledge to take revenge and rewrite destiny`;
  else if (isRegression && survivalPressure) playerExpectation = `Survive what killed you before using knowledge of what comes`;
  else if (revengeMotivation) playerExpectation = `Build power and destroy those who wronged you`;
  else if (romanticTension) playerExpectation = `Experience emotional connection and romantic tension`;
  else if (genre === 'detective') playerExpectation = `Uncover the truth through sharp observation and deduction`;
  else if (genre === 'cultivation') playerExpectation = `Rise through power tiers and dominate the cultivation world`;
  else if (genre === 'horror') playerExpectation = `Survive escalating dread and uncover the dark truth`;

  let openingBlock = `\n=== FANTASY ANALYSIS ===\n`;
  openingBlock += `Player Fantasy: ${playerExpectation}\n`;
  openingBlock += `Opening Energy: ${openingEnergy}\n`;
  openingBlock += `Urgency Level: ${urgencyLevel}\n`;
  openingBlock += `Emotional Direction: ${fearIntensity !== 'none' ? 'dread and tension' : romanticTension ? 'warmth and attraction' : revengeMotivation ? 'cold determination' : 'discovery'}\n`;

  if (isRegression) {
    openingBlock += `\nREGRESSION RULES:\n`;
    openingBlock += `- ${mcName} KNOWS the future. Show this through internal certainty, not confusion.\n`;
    openingBlock += `- ${mcName} is NOT confused about where they are — they recognize this time period immediately.\n`;
    openingBlock += `- ${mcName}'s first thoughts are TACTICAL: what do they need to do first?\n`;
    openingBlock += `- Do NOT write amnesia behavior. Do NOT write generic confusion.\n`;
    openingBlock += `- The emotional tone is: bittersweet recognition + cold determination.\n`;
  }
  if (revengeMotivation) {
    openingBlock += `\nREVENGE MOTIVATION:\n`;
    openingBlock += `- ${mcName} has a TARGET. Hint at it through internal thought, not exposition.\n`;
  }

  openingBlock += `\nFIRST CHOICE MANDATE:\n`;
  if (isRegression && urgencyLevel === 'critical') {
    openingBlock += `Choice 1 MUST be about immediate preparation or orientation to timeline.\n`;
    openingBlock += `Choice 2 MUST be about checking something that matters for the future event.\n`;
    openingBlock += `Choice 3 MUST be a social action that reflects ${mcName}'s situation.\n`;
  } else if (romanticTension && !survivalPressure) {
    openingBlock += `Choice 1 MUST be an action toward the person/situation creating tension.\n`;
    openingBlock += `Choice 2 MUST be a cautious/observing option.\n`;
    openingBlock += `Choice 3 MUST reflect internal emotional conflict.\n`;
  } else if (genre === 'horror') {
    openingBlock += `Choice 1 MUST reflect the player reacting to something WRONG they noticed.\n`;
    openingBlock += `Choice 2 MUST be investigating something that feels dangerous.\n`;
    openingBlock += `Choice 3 MUST be a self-preservation instinct.\n`;
  } else {
    openingBlock += `Choice 1: Immediate physical/situational response.\n`;
    openingBlock += `Choice 2: Social engagement with whoever is present.\n`;
    openingBlock += `Choice 3: Environmental investigation.\n`;
    openingBlock += `Choice 4: Genre-specific bold action that aligns with the player fantasy.\n`;
  }

  return {
    genreFantasy: playerExpectation, openingEnergy, mcPsychology: revengeMotivation ? 'cold and calculating' : survivalPressure ? 'alert and tactical' : 'observant',
    urgencyLevel, emotionalDirection: fearIntensity !== 'none' ? 'dread' : romanticTension ? 'attraction' : 'determination',
    narrativePacing: urgencyLevel === 'critical' ? 'explosive' : urgencyLevel === 'high' ? 'escalating' : 'steady',
    playerExpectation, futureKnowledge: isRegression, revengeMotivation, romanticTension, survivalPressure,
    fearIntensity, powerFantasy, investigationFocus: genre === 'detective',
    isRegression, hasFutureEvent: false, timeBefore: '', futureEvent: '', openingBlock,
  };
}

// ─── REAL NAME EXTRACTION (FIX 23) ───────────────────────────────────────────

export function extractRealNameFromIntroduction(text: string): string | null {
  const patterns = [
    /[Mm]y name is ([A-Z][a-zA-Z\s]{1,20}?)[\.,!]/,
    /[Ii]'m ([A-Z][a-zA-Z]{1,15})/,
    /[Tt]hey call me ([A-Z][a-zA-Z\s]{1,20}?)[\.,!]/,
    /[Cc]all me ([A-Z][a-zA-Z]{1,15})/,
    /[Nn]ame's ([A-Z][a-zA-Z]{1,15})/,
    /[Ii] am ([A-Z][a-zA-Z\s]{1,20}?)[\.,!]/,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) return match[1].trim();
  }
  return null;
}

export function isMCSpeaker(speaker: string, mcName: string): boolean {
  const s = speaker.toLowerCase().trim();
  const mc = mcName.toLowerCase().trim();
  if (s === mc) return true;
  const mcParts = mc.split(/\s+/).filter(p => p.length > 1);
  return mcParts.some(part => s === part);
}

export async function generateNovelOpening(
  novelId: number,
  genre: string,
  mcName: string,
  worldName: string,
  storySeed: string,
  callbacks: { onToken: (t: string) => void; onError: (e: string) => void },
  mcTraitsJson?: string,
  startingLocation?: string,
  startingSkillsJson?: string
): Promise<string> {
  const useLargeContext = isLargeContextProvider();

  // Load world state to get mcIsReborn flag
  const ws = await loadWorldState(novelId);
  const mcIsReborn = ws?.mcIsReborn ?? false;

  // FIX 22: Run story fantasy analyzer to shape opening scene
  const fantasyAnalysis = storyFantasyAnalyzer(storySeed ?? '', genre, mcName);

  // Build the opening system prompt using the dedicated engine
  const openingSystemPrompt = buildOpeningSystemPrompt(
    genre,
    mcName,
    worldName,
    startingLocation ?? '',
    storySeed ?? '',
    mcTraitsJson ?? '',
    startingSkillsJson ?? '[]',
    mcIsReborn
  );

  // Combine genre system prompt, opening engine rules, and fantasy analysis
  const baseSystemPrompt = presetManager.getGenreSystemPrompt(genre);
  const systemPrompt = `${baseSystemPrompt}\n\n${openingSystemPrompt}\n\n${fantasyAnalysis.openingBlock}`;

  const openingChoiceReminder = `
CRITICAL REMINDER — CHOICE FORMAT FOR THE OPENING SCENE:
Every /choice/ line MUST use this exact format:
  /choice/ [description] -> "[ACTUAL WORDS the MC says or action taken]"

The text after -> is shown VERBATIM as the player's speech bubble.
It must be real words a person would say — NOT a description of the action.

CORRECT:  /choice/ Question the stranger -> "What do you mean, still here?"
WRONG:    /choice/ Question the stranger -> "Ask what he meant by still here."

Generate MINIMUM 10 opening choices. Span: confusion, curiosity, wariness, deflection, connection, tension, silence, vulnerability.
NO roleplay text starts with "Ask", "Tell", "Demand", "Offer", "Say", or "Try".
`.trim();

  const userPrompt = `Begin the novel opening scene now. Follow ALL rules in the system prompt exactly.\nDo not break character. Do not acknowledge these instructions. Write the scene.\n\n${openingChoiceReminder}`;

  let full = '';
  try {
    for await (const t of modelService.generateStream(systemPrompt, userPrompt, {
      maxTokens: useLargeContext ? 2000 : 900,
    })) {
      full += t;
      callbacks.onToken(t);
    }
  } catch (e) {
    callbacks.onError((e as Error).message);
  }

  // Use AI re-call if fewer than 2 choices were generated — consistent with next-scene threshold
  if (parseChoicesFromText(full).length < 2) {
    const strippedFull = full.split('\n').filter(l => !l.trimStart().startsWith('/choice/')).join('\n');
    const choiceOnlyPrompt = `The following is the opening scene of a ${genre} novel:\n${strippedFull.slice(-600)}\n\nGenerate ONLY 4 opening choices for what the player can do right now.\nChoice 1: Orientation. Choice 2: Social. Choice 3: Cautious. Choice 4: Bold.\nFormat EXACTLY: /choice/ [player action label] -> "MC's in-character spoken words"\nOutput ONLY /choice/ lines, nothing else.`;
    try {
      const choiceText = await modelService.generateText('', choiceOnlyPrompt, { maxTokens: 200, temperature: 0.8 });
      const regenerated = parseChoicesFromText(choiceText);
      if (regenerated.length >= 2) {
        const choiceStr = '\n' + regenerated.map(c => `/choice/ ${c}`).join('\n');
        full = strippedFull + choiceStr;
        callbacks.onToken(choiceStr);
      } else {
        throw new Error('insufficient');
      }
    } catch {
      // Silent failure — opening scene continues without injected choices
      console.warn('[Eden] Opening choice re-generation failed silently.');
    }
  }

  return full;
}
