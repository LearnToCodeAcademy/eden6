import { getAllRelationshipsForEntity, upsertRelationshipNode, getRelationshipNode } from '../database/entityDeepDB';

export async function buildRelationshipWebBlock(
  novelId: number,
  entityUid: string,
  displayName: string,
  allPresentUids: string[],
): Promise<string> {
  const allRelationships = await getAllRelationshipsForEntity(novelId, entityUid);

  const relevantRels = allRelationships.filter(r => allPresentUids.includes(r.entity_b_uid));

  if (relevantRels.length === 0) return '';

  const lines = relevantRels.map(rel => {
    const parts = [];
    parts.push(`  → ${rel.entity_b_name}: [${rel.relationship_label}]`);
    parts.push(`    Trust ${rel.trust_score}/100, Respect ${rel.respect_score}/100, Fear ${rel.fear_score}/100, Debt ${rel.debt_score > 0 ? `+${rel.debt_score}(they owe me)` : `${rel.debt_score}(I owe them)`}`);
    if (rel.history_summary)       parts.push(`    History: ${rel.history_summary}`);
    if (rel.unresolved_tension)    parts.push(`    Unresolved: ${rel.unresolved_tension} [will color every interaction]`);
    if (rel.what_they_want_from_b) parts.push(`    What ${displayName} wants from them: ${rel.what_they_want_from_b}`);
    if (rel.what_they_fear_from_b) parts.push(`    What ${displayName} fears from them: ${rel.what_they_fear_from_b}`);
    if (rel.is_lying_to_b)         parts.push(`    ⚠ ${displayName} IS CURRENTLY LYING TO ${rel.entity_b_name}: "${rel.lie_content}"`);
    if (rel.is_working_against_b)  parts.push(`    ⚠ ${displayName} IS WORKING AGAINST ${rel.entity_b_name}`);
    if (rel.is_protecting_b)       parts.push(`    ✓ ${displayName} IS SECRETLY PROTECTING ${rel.entity_b_name}`);
    return parts.join('\n');
  });

  return `
  RELATIONSHIP WEB (${displayName}'s relationships with others present):
${lines.join('\n\n')}
  NOTE: These relationships create multi-party social dynamics. ${displayName} may
  behave differently toward the MC in order to protect, test, or not expose these relationships.
  `.trim();
}

export async function initializeCrossEntityRelationships(
  novelId: number,
  entities: Array<{ uid: string; name: string; role: string }>,
): Promise<void> {
  for (let i = 0; i < entities.length; i++) {
    for (let j = 0; j < entities.length; j++) {
      if (i === j) continue;
      const a = entities[i]!;
      const b = entities[j]!;
      const existing = await getRelationshipNode(novelId, a.uid, b.uid);
      if (!existing) {
        const label = inferRelationshipLabel(a.role, b.role);
        await upsertRelationshipNode(novelId, a.uid, b.uid, b.name, {
          relationship_label: label,
          history_summary: `${a.name} and ${b.name} exist in the same world. No direct history yet.`,
          trust_score: a.role === 'antagonist' && b.role === 'ally' ? 10 : 40,
          fear_score:  b.role === 'antagonist' ? 30 : 0,
        });
      }
    }
  }
}

function inferRelationshipLabel(roleA: string, roleB: string): string {
  const map: Record<string, Record<string, string>> = {
    antagonist: { ally: 'known enemy', neutral: 'asset or obstacle depending', antagonist: 'rival', monster: 'tool or threat' },
    ally:       { antagonist: 'distrusted threat', neutral: 'uncertain quantity', ally: 'fellow traveler' },
    neutral:    { antagonist: 'powerful client or threat', ally: 'potential useful contact', neutral: 'business acquaintance' },
  };
  return map[roleA]?.[roleB] ?? 'unfamiliar person';
}
