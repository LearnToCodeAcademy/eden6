import Dexie, { Table } from 'dexie';

export interface Novel {
  id?: number;
  title: string;
  genre: string;
  created_at: number;
  last_played_at: number;
  active_timeline_id: string;
  mc_portrait_path: string;
  total_chapters: number;
  story_seed: string;
  mc_name: string;
  world_name: string;
  mc_traits_json: string;
  starting_skills_json: string;
  action_count: number;
  starting_location?: string;
}

export interface Chapter {
  id?: number;
  novel_id: number;
  timeline_id: string;
  chapter_number: number;
  title: string;
  summary: string;
  created_at: number;
  character_snapshot_json: string;
  world_snapshot_json: string;
}

export interface Scene {
  id?: number;
  chapter_id: number;
  novel_id: number;
  timeline_id: string;
  scene_number: number;
  raw_output: string;
  parsed_bubbles_json: string;
  interaction_mode: string;
  metadata_json: string;
  created_at: number;
}

export interface Character {
  id?: number;
  novel_id: number;
  internal_uid: string;
  display_name: string;
  portrait_path: string;
  bubble_color: string;
  status: string;
  gender: string;
  role: string;
  metadata_json: string;
  first_appeared_chapter: number;
  current_location: string;
  has_introduced_self: boolean;
  created_at: number;
}

export interface CharacterRelationship {
  id?: number;
  novel_id: number;
  character_a_uid: string;
  character_b_uid: string;
  relationship_type: string;
  value: number;
  description: string;
  updated_at: number;
}

export interface WorldState {
  id?: number;
  novel_id: number;
  state_json: string;
  updated_at: number;
}

export interface ProgressionData {
  id?: number;
  novel_id: number;
  character_uid: string;
  level: number;
  rank: string;
  stats_json: string;
  unspent_points: number;
  active_path: string;
  paths_json: string;
  updated_at: number;
}

export interface SkillRegistry {
  id?: number;
  novel_id: number;
  character_uid: string;
  skill_name: string;
  skill_description: string;
  skill_effects_json: string;
  rarity: string;
  evolution_hint: string;
  is_active: boolean;
  unlocked_at: number;
}

export interface SkillTreeNode {
  id?: number;
  novel_id: number;
  character_uid: string;
  node_name: string;
  parent_node_id: number | null;
  path_name: string;
  is_unlocked: boolean;
  is_hidden: boolean;
  required_level: number;
  genre: string;
}

export interface Timeline {
  id?: number;
  novel_id: number;
  parent_timeline_id: string | null;
  branch_point_chapter: number;
  branch_label: string;
  created_at: number;
  is_active: boolean;
}

export interface Memory {
  id?: number;
  novel_id: number;
  timeline_id: string;
  content: string;
  relevance_tags: string;
  importance_score: number;
  archived_at: number | null;
}

export interface Inventory {
  id?: number;
  novel_id: number;
  character_uid: string;
  items_json: string;
  currency: number;
  currency_label: string;
  updated_at: number;
}

export interface PresetRegistry {
  id?: number;
  preset_name: string;
  preset_path: string;
  category: string;
  version: string;
  is_loaded: boolean;
  loaded_at: number;
}

// ─── ENTITY SOUL ────────────────────────────────────────────────────────────
export interface EntitySoul {
  id?: number;
  novel_id: number;
  entity_uid: string;
  display_name: string;
  entity_type: 'character' | 'monster' | 'creature' | 'spirit';
  core_values_json: string;
  core_fears_json: string;
  desires_json: string;
  trauma_markers_json: string;
  personality_axes_json: string;
  trust_threshold: number;
  respect_threshold: number;
  breaking_point: number;
  mc_trust_score: number;
  mc_respect_score: number;
  mc_affection_score: number;
  mc_resentment_score: number;
  has_rejected_mc: boolean;
  rejection_reason: string;
  acceptance_state: 'stranger' | 'suspicious' | 'cautious' | 'neutral' | 'warm' | 'bonded' | 'devoted' | 'hostile' | 'broken';
  current_goal: string;
  current_secret: string;
  current_suspicion: string;
  loyalty_target_uid: string;
  primary_motivation: string;
  decision_style: 'impulsive' | 'calculated' | 'emotional' | 'pragmatic' | 'idealistic' | 'survivalist';
  conflict_style: 'aggressive' | 'passive' | 'manipulative' | 'diplomatic' | 'avoidant' | 'assertive';
  will_betray_mc_if: string;
  will_protect_mc_if: string;
  created_at: number;
  updated_at: number;
}

// ─── ENTITY EMOTION STATE ────────────────────────────────────────────────────
export interface EntityEmotion {
  id?: number;
  novel_id: number;
  entity_uid: string;
  timeline_id: string;
  emotion_stack_json: string;
  overall_valence: number;
  emotional_stability: number;
  trust_toward_mc: number;
  arousal_level: number;
  current_scene: number;
  last_trigger: string;
  last_trigger_scene: number;
  is_suppressing: boolean;
  suppressed_emotion: string;
  is_in_crisis: boolean;
  updated_at: number;
}

// ─── ENTITY MEMORY WEB ───────────────────────────────────────────────────────
export interface EntityMemoryEntry {
  id?: number;
  novel_id: number;
  entity_uid: string;
  timeline_id: string;
  memory_type: 'event' | 'person' | 'place' | 'secret' | 'promise' | 'betrayal' | 'kindness' | 'threat' | 'observation';
  content: string;
  subject_uid: string;
  emotional_coloring: string;
  importance: number;
  is_distorted: boolean;
  distortion_note: string;
  created_at_scene: number;
  last_recalled_scene: number;
  recall_count: number;
}

// ─── ENTITY KNOWLEDGE BASE ───────────────────────────────────────────────────
export interface EntityKnowledge {
  id?: number;
  novel_id: number;
  entity_uid: string;
  known_facts_json: string;
  beliefs_json: string;
  suspicions_json: string;
  deliberate_ignorance_json: string;
  false_beliefs_json: string;
  mc_knowledge_json: string;
  mc_misconceptions_json: string;
  would_share_freely_json: string;
  would_share_if_trusted_json: string;
  would_never_share_json: string;
  updated_at: number;
}

// ─── ENTITY WORLD MODEL ───────────────────────────────────────────────────────
export interface EntityWorldModel {
  id?: number;
  novel_id: number;
  entity_uid: string;
  perceived_power_structure_json: string;
  safe_locations_json: string;
  dangerous_locations_json: string;
  forbidden_knowledge_json: string;
  world_rules_beliefs_json: string;
  currently_tracking_json: string;
  recently_learned_json: string;
  wants_to_know_json: string;
  mc_model_json: string;
  updated_at: number;
}

// ─── ENTITY GOAL HIERARCHY ────────────────────────────────────────────────────
export interface EntityGoalHierarchy {
  id?: number;
  novel_id: number;
  entity_uid: string;
  immediate_goal_json: string;
  short_term_goal_json: string;
  medium_term_goal_json: string;
  life_goal_json: string;
  internal_conflicts_json: string;
  external_conflicts_json: string;
  will_do_json: string;
  will_not_do_json: string;
  has_compromised_on_json: string;
  updated_at: number;
}

// ─── ENTITY BEHAVIORAL FINGERPRINT ───────────────────────────────────────────
export interface EntityBehavioralFingerprint {
  id?: number;
  novel_id: number;
  entity_uid: string;
  vocabulary_level: 'rough' | 'common' | 'educated' | 'scholarly' | 'archaic' | 'technical' | 'slang-heavy';
  speech_quirks_json: string;
  deflection_phrases_json: string;
  lying_tells_json: string;
  truth_signals_json: string;
  nervous_habits_json: string;
  comfort_rituals_json: string;
  dominance_signals_json: string;
  submission_signals_json: string;
  how_they_process_problems: 'immediate-action' | 'deliberate-planning' | 'seeks-counsel' | 'observes-first' | 'emotional-impulse';
  how_they_handle_uncertainty: 'paralysis' | 'aggressive-action' | 'wait-and-see' | 'gather-information' | 'delegate';
  how_they_receive_criticism: 'defensive' | 'dismissive' | 'absorbs-and-deflects' | 'genuinely-considers' | 'attacks-back';
  random_knowledge_json: string;
  pet_hates_json: string;
  small_pleasures_json: string;
  superstitions_json: string;
  updated_at: number;
}

// ─── ENTITY RELATIONSHIP GRAPH ────────────────────────────────────────────────
export interface EntityRelationshipNode {
  id?: number;
  novel_id: number;
  entity_a_uid: string;
  entity_b_uid: string;
  entity_b_name: string;
  trust_score: number;
  affection_score: number;
  respect_score: number;
  fear_score: number;
  resentment_score: number;
  debt_score: number;
  power_differential: number;
  relationship_label: string;
  history_summary: string;
  unresolved_tension: string;
  what_they_want_from_b: string;
  what_they_fear_from_b: string;
  is_lying_to_b: boolean;
  lie_content: string;
  is_protecting_b: boolean;
  is_working_against_b: boolean;
  updated_at: number;
}

// ─── ENTITY DECISIONS ────────────────────────────────────────────────────────
export interface EntityDecision {
  id?: number;
  novel_id: number;
  entity_uid: string;
  timeline_id: string;
  scene_number: number;
  decision_type: 'accept_mc' | 'reject_mc' | 'betray_mc' | 'protect_mc' | 'reveal_secret'
               | 'hide_truth' | 'pursue_own_goal' | 'test_mc' | 'challenge_mc'
               | 'demand_from_mc' | 'offer_to_mc' | 'leave_mc' | 'join_mc'
               | 'manipulate_mc' | 'warn_mc' | 'lie_to_mc' | 'forgive_mc';
  trigger_reason: string;
  internal_reasoning: string;
  outcome_text: string;
  soul_score_changes_json: string;
  was_autonomous: boolean;
  created_at: number;
}

class EdenNovelDB extends Dexie {
  novels!: Table<Novel>;
  chapters!: Table<Chapter>;
  scenes!: Table<Scene>;
  characters!: Table<Character>;
  character_relationships!: Table<CharacterRelationship>;
  world_state!: Table<WorldState>;
  progression_data!: Table<ProgressionData>;
  skill_registry!: Table<SkillRegistry>;
  skill_tree_nodes!: Table<SkillTreeNode>;
  timelines!: Table<Timeline>;
  memories!: Table<Memory>;
  inventory!: Table<Inventory>;
  presets_registry!: Table<PresetRegistry>;
  entity_souls!: Dexie.Table<EntitySoul, number>;
  entity_emotions!: Dexie.Table<EntityEmotion, number>;
  entity_memories!: Dexie.Table<EntityMemoryEntry, number>;
  entity_knowledge!: Dexie.Table<EntityKnowledge, number>;
  entity_decisions!: Dexie.Table<EntityDecision, number>;
  entity_world_models!:   Dexie.Table<EntityWorldModel, number>;
  entity_goal_hierarchy!: Dexie.Table<EntityGoalHierarchy, number>;
  entity_fingerprints!:   Dexie.Table<EntityBehavioralFingerprint, number>;
  entity_rel_graph!:      Dexie.Table<EntityRelationshipNode, number>;

  constructor() {
    super('EdenNovelDB');
    this.version(1).stores({
      novels: '++id, title, genre, created_at, last_played_at, active_timeline_id',
      chapters: '++id, novel_id, timeline_id, chapter_number, created_at',
      scenes: '++id, chapter_id, novel_id, timeline_id, scene_number, created_at',
      characters: '++id, novel_id, internal_uid, display_name, status, role, created_at',
      character_relationships: '++id, novel_id, character_a_uid, character_b_uid, updated_at',
      world_state: '++id, &novel_id, updated_at',
      progression_data: '++id, novel_id, character_uid, updated_at',
      skill_registry: '++id, novel_id, character_uid, skill_name, rarity',
      skill_tree_nodes: '++id, novel_id, character_uid, node_name, path_name',
      timelines: '++id, novel_id, parent_timeline_id, created_at',
      memories: '++id, novel_id, timeline_id, importance_score',
      inventory: '++id, novel_id, character_uid, updated_at',
      presets_registry: '++id, preset_name, category, is_loaded',
    });
    this.version(2).stores({
      novels: '++id, title, genre, created_at, last_played_at, active_timeline_id',
      characters: '++id, novel_id, internal_uid, display_name, status, role, created_at',
    }).upgrade(tx => {
      return tx.table('novels').toCollection().modify((novel: Novel) => {
        if (!novel.mc_traits_json) novel.mc_traits_json = '{}';
        if (!novel.starting_skills_json) novel.starting_skills_json = '[]';
        if (!novel.action_count) novel.action_count = 0;
      });
    });
    this.version(3).stores({
      characters: '++id, novel_id, internal_uid, display_name, status, role, created_at',
    }).upgrade(tx => {
      return tx.table('characters').toCollection().modify((char: Character) => {
        if (!char.current_location) char.current_location = '';
        if (char.has_introduced_self === undefined) char.has_introduced_self = false;
      });
    });
    this.version(4).upgrade(tx => {
      return tx.table('novels').toCollection().modify((novel: Novel) => {
        if (!novel.starting_location) novel.starting_location = '';
      });
    });
    this.version(5).stores({
      entity_souls:     '++id, novel_id, entity_uid, entity_type, acceptance_state',
      entity_emotions:  '++id, novel_id, entity_uid, timeline_id, current_scene',
      entity_memories:  '++id, novel_id, entity_uid, timeline_id, memory_type, importance, created_at_scene',
      entity_knowledge: '++id, novel_id, entity_uid',
      entity_decisions: '++id, novel_id, entity_uid, timeline_id, scene_number, decision_type',
    });
    this.version(6).stores({
      entity_world_models:   '++id, novel_id, entity_uid',
      entity_goal_hierarchy: '++id, novel_id, entity_uid',
      entity_fingerprints:   '++id, novel_id, entity_uid',
      entity_rel_graph:      '++id, novel_id, entity_a_uid, entity_b_uid',
    });
  }
}

export const db = new EdenNovelDB();
export default db;
