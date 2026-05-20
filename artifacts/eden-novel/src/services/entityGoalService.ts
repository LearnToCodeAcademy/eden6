import { getEntityGoals, upsertEntityGoals } from '../database/entityDeepDB';

interface Goal {
  description: string;
  priority: number;
  is_secret: boolean;
  progress: number;
  obstacles: string[];
  mc_is_obstacle: boolean;
  mc_is_asset: boolean;
}

export function generateDefaultGoals(role: string, genre: string, _characterName: string): {
  immediate: Goal; shortTerm: Goal; mediumTerm: Goal; lifeGoal: Goal;
} {
  const genreLifeGoals: Record<string, string> = {
    zombie:      'Find somewhere that is truly safe and stay there',
    cultivation: 'Surpass the heavens',
    mafia:       'Build something that cannot be taken from me',
    cyberpunk:   'Disappear from every system that has ever tracked me',
    fantasy:     'Uncover the truth behind the power that shaped this world',
    romance:     'Find the one person who sees the real me and stay',
    horror:      'Understand what is hunting me before it takes me',
    military_war:'Bring my people home. All of them. Even the ones who won\'t thank me.',
    isekai:      'Find a way home, or make this world worth staying in',
    school:      'Prove that I belong here — not just survive, but belong',
    superpower:  'Understand what I am before someone weaponizes me',
    vampire:     'Outlast the ones who made me and take what they built',
  };

  const roleImmediateGoals: Record<string, string> = {
    antagonist: 'Assess whether this newcomer is an asset, threat, or irrelevance',
    ally:       'Determine whether this person can be trusted with real information',
    neutral:    'Figure out what this stranger wants and whether it affects me',
    monster:    'Establish whether this intruder is prey, predator, or neither',
  };

  return {
    immediate: {
      description: roleImmediateGoals[role] ?? 'Understand the current situation',
      priority: 70, is_secret: false, progress: 0,
      obstacles: ['insufficient information about the MC'],
      mc_is_obstacle: false, mc_is_asset: false,
    },
    shortTerm: {
      description: 'Secure my position in the current situation',
      priority: 60, is_secret: false, progress: 0, obstacles: [], mc_is_obstacle: false, mc_is_asset: false,
    },
    mediumTerm: {
      description: 'Advance my standing within the local power structure',
      priority: 70, is_secret: true, progress: 0, obstacles: [], mc_is_obstacle: false, mc_is_asset: false,
    },
    lifeGoal: {
      description: genreLifeGoals[genre] ?? 'Leave this world having mattered',
      priority: 100, is_secret: true, progress: 0, obstacles: ['everyone and everything'], mc_is_obstacle: false, mc_is_asset: false,
    },
  };
}

export async function buildGoalBlock(novelId: number, entityUid: string, displayName: string): Promise<string> {
  const goals = await getEntityGoals(novelId, entityUid);
  if (!goals) return '';

  const immediate   = JSON.parse(goals.immediate_goal_json) as Goal;
  const shortTerm   = JSON.parse(goals.short_term_goal_json) as Goal;
  const mediumTerm  = JSON.parse(goals.medium_term_goal_json) as Goal;
  const lifeGoal    = JSON.parse(goals.life_goal_json) as Goal;
  const conflicts   = JSON.parse(goals.internal_conflicts_json) as string[];
  const willNotDo   = JSON.parse(goals.will_not_do_json) as string[];
  const compromised = JSON.parse(goals.has_compromised_on_json) as string[];

  return `
  GOAL HIERARCHY (${displayName} is always pursuing these in parallel):
    RIGHT NOW (immediate): "${immediate.description}" [priority ${immediate.priority}/100, progress ${immediate.progress}%]${immediate.mc_is_obstacle ? ' ⚠ MC IS BLOCKING THIS' : ''}${immediate.mc_is_asset ? ' ✓ MC COULD HELP THIS' : ''}${immediate.is_secret ? ' [SECRET — they will not reveal this]' : ''}
    THIS CHAPTER (short-term): "${shortTerm.description}" [priority ${shortTerm.priority}/100]${shortTerm.is_secret ? ' [SECRET]' : ''}
    THIS ARC (medium-term): "${mediumTerm.description}"${mediumTerm.is_secret ? ' [DEEPLY SECRET — would deny if asked]' : ''}
    LIFE GOAL (deepest drive): "${lifeGoal.description}" [THIS SHAPES EVERYTHING THEY DO]
    ${conflicts.length > 0 ? `Internal conflicts tearing them: ${conflicts.slice(0, 2).join(' | ')}` : ''}
    ${willNotDo.length > 0 ? `Lines they will not cross: ${willNotDo.slice(0, 3).join(' | ')}` : ''}
    ${compromised.length > 0 ? `Lines they said they'd never cross but already have: ${compromised.slice(0, 2).join(' | ')} [use this for guilt/shame behavior]` : ''}
  `.trim();
}
