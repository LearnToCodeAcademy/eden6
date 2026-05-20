import { getEntitySoul } from '../database/entitySoulDB';
import { getEntityGoals } from '../database/entityDeepDB';

export interface ThreatAssessment {
  threatLevel: 'none' | 'minor' | 'moderate' | 'serious' | 'existential';
  threatReason: string;
  opportunityLevel: 'none' | 'minor' | 'useful' | 'significant' | 'transformative';
  opportunityReason: string;
  recommendedStance: 'open' | 'cautious' | 'guarded' | 'defensive' | 'aggressive' | 'flee';
}

export async function assessSceneStakes(
  novelId: number,
  entityUid: string,
  displayName: string,
  playerAction: string,
  _currentLocation: string,
): Promise<string> {
  const soul  = await getEntitySoul(novelId, entityUid);
  const goals = await getEntityGoals(novelId, entityUid);
  if (!soul) return '';

  const text = playerAction.toLowerCase();
  const pAxes = JSON.parse(soul.personality_axes_json) as Record<string, number>;

  let threatLevel: ThreatAssessment['threatLevel'] = 'none';
  let threatReason = '';
  let opportunityLevel: ThreatAssessment['opportunityLevel'] = 'none';
  let opportunityReason = '';
  let stance: ThreatAssessment['recommendedStance'] = 'open';

  const dangerousToMe = soul.mc_resentment_score > 60 || soul.acceptance_state === 'hostile';
  if (/kill|murder|eliminate|hunt|capture/.test(text)) {
    threatLevel = 'existential';
    threatReason = 'MC is speaking of lethal action — this may threaten their life';
    stance = 'defensive';
  } else if (/expose|reveal|tell|warn.*about/.test(text) && soul.current_secret) {
    threatLevel = 'serious';
    threatReason = 'Risk of secret exposure';
    stance = 'guarded';
  } else if (dangerousToMe) {
    threatLevel = 'moderate';
    threatReason = 'Pre-existing hostility toward MC makes this interaction dangerous';
    stance = 'guarded';
  } else if (/follow|watch|track|find/.test(text) && soul.current_goal.includes('secret')) {
    threatLevel = 'minor';
    threatReason = 'MC may be moving toward something this entity wants kept private';
    stance = 'cautious';
  }

  if (goals) {
    const immediateGoal = JSON.parse(goals.immediate_goal_json) as { description: string; mc_is_asset: boolean };
    if (immediateGoal.mc_is_asset) {
      opportunityLevel = 'significant';
      opportunityReason = `MC action aligns with immediate goal: "${immediateGoal.description.slice(0, 60)}"`;
    }
  }
  if (/information|know|heard|learned/.test(text) && soul.mc_trust_score < 50) {
    opportunityLevel = opportunityLevel === 'none' ? 'useful' : opportunityLevel;
    opportunityReason = opportunityReason || 'MC may have information worth extracting';
  }
  if (/offer|help|give|assist|share/.test(text) && soul.mc_trust_score > 50) {
    opportunityLevel = opportunityLevel === 'none' ? 'minor' : opportunityLevel;
    opportunityReason = opportunityReason || 'MC is offering something — evaluate if genuine';
  }

  return `
  PERSONAL STAKES ASSESSMENT (${displayName}'s evaluation of this specific scene):
    Threat level: ${threatLevel.toUpperCase()}${threatReason ? ` — ${threatReason}` : ''}
    Opportunity level: ${opportunityLevel.toUpperCase()}${opportunityReason ? ` — ${opportunityReason}` : ''}
    Recommended personal stance: ${stance}
    Personal risk in this scene: ${soul.mc_resentment_score > 50 ? 'HIGH — past history makes this volatile' : soul.mc_trust_score < 40 ? 'MODERATE — trust not established' : 'LOW — stable enough for normal interaction'}
  `.trim();
}
