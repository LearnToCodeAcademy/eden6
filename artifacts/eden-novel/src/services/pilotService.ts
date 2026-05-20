import { modelService } from './modelService';
import { presetManager } from './presetManager';

export const PILOT_PAUSE_REASONS: Record<string, string> = {
  major_death: 'A character has died. Resume Pilot Mode?',
  moral_dilemma: 'Major moral decision ahead. Take control?',
  relationship_turn: 'Relationship turning point. Resume Pilot?',
  branch_event: 'Story branch detected. Take control?',
};

export async function makePilotDecision(
  choices: string[],
  storyContext: {
    genre: string;
    currentArc: string;
    emotionalState: string;
    recentScenes: string;
    mcTraits: string;
  }
): Promise<number> {
  const systemPrompt = presetManager.getPilotDecisionPrompt();
  const userPrompt = `Genre: ${storyContext.genre}
Current arc: ${storyContext.currentArc}
MC emotional state: ${storyContext.emotionalState}
Recent events: ${storyContext.recentScenes}
Character motivations: ${storyContext.mcTraits}
Choices:
${choices.map((c, i) => `${i + 1}. ${c}`).join('\n')}

Output ONLY a single digit (1 through ${choices.length}). Nothing else.`;

  try {
    const response = await modelService.generateText(systemPrompt, userPrompt, { maxTokens: 5, temperature: 0.4 });
    const digit = response.trim().match(/[1-9]/)?.[0];
    const index = digit ? parseInt(digit) - 1 : 0;
    return Math.min(index, choices.length - 1);
  } catch {
    return 0;
  }
}
