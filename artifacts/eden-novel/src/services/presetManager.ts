import { modelService } from './modelService';

class PresetManager {
  private presets: Record<string, string> = {};
  private loaded = false;

  async loadAll(): Promise<void> {
    if (this.loaded) return;
    try {
      const modules = import.meta.glob('../presets/**/*.ts', { eager: true }) as Record<string, { default: string }>;
      for (const [path, mod] of Object.entries(modules)) {
        const name = path.split('/').pop()?.replace('.ts', '') || path;
        if (mod.default && typeof mod.default === 'string') {
          this.presets[name] = mod.default;
        }
      }
    } catch (e) {
      console.warn('Preset loading error:', e);
    }
    this.loaded = true;
  }

  stackPresets(names: string[]): string {
    return names
      .map(n => this.presets[n] || `[PRESET: ${n} — content pending]`)
      .join('\n---\n');
  }

  getPreset(name: string): string {
    return this.presets[name] || `[PRESET: ${name} — content pending]`;
  }

  getGenreSystemPrompt(genre: string): string {
    const isGrok = modelService.getProvider() === 'grok';

    const basePresets = [
      'base_narrator',
      'messenger_bubble_ui',
      'npc_conversation_intelligence',
      'scene_awareness_engine',
      'world_state_persistence',
      'character_introduction_protocol',
      'character_metadata_expansion',
      'leveling_system',
      'mc_traits_system',
      `${genre}_genre`,
      'story_seed_integration',
      'story_opening_rules',
      'starting_location',
      'chapter_system',
      'entity_consciousness',
      'entity_agency',
      'entity_emotion_rules',
      'entity_memory_recall',
      'entity_deep_knowledge',
      'entity_world_model',
      'entity_social_intelligence',
      'entity_choice_explosion',
      'entity_behavioral_fingerprint',
      'entity_relationship_web',
    ];

    if (isGrok) {
      basePresets.push('grok_content_policy');
    }

    return this.stackPresets(basePresets);
  }

  getPilotDecisionPrompt(): string {
    return this.getPreset('pilot_autopilot_decision');
  }

  getAskEdenPrompt(): string {
    return this.stackPresets(['ask_eden_core', 'ask_eden_system_explainer']);
  }

  getChapterGenerationPrompt(): string {
    return this.stackPresets(['chapter_generation', 'chapter_summary']);
  }

  getSkillGenerationPrompt(genre: string): string {
    return this.stackPresets(['ai_skill_generation', `${genre}_progression`, 'leveling_system']);
  }
}

export const presetManager = new PresetManager();
