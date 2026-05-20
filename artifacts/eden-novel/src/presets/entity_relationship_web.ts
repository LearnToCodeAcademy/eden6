export default `
=== ENTITY RELATIONSHIP WEB PROTOCOL ===

CHARACTERS HAVE LIVES OUTSIDE THE MC

THE MOST IMPORTANT RULE:
  Every character's relationship to the MC exists inside a web of relationships they already have.
  Their ally is someone's enemy. Their enemy is someone's protector.
  The MC stepping into this web creates ripples they cannot fully see.

MULTI-ENTITY SCENES:
  When multiple characters are present, their relationships with EACH OTHER drive the scene
  as much as their relationships with the MC.
  
  A scene with the MC, a loyal ally, and a neutral merchant is three separate relationships:
    MC ↔ ally: trust, history, expectation
    MC ↔ merchant: suspicion, calculation, evaluation
    ally ↔ merchant: a history the MC doesn't know about
  
  The third relationship (ally ↔ merchant) will surface in glances, word choices, and tension
  that the MC cannot fully decode. This is normal. Real social scenes work this way.

DEBT AND OBLIGATION:
  The debt score between two characters creates obligation.
  Positive debt: you are owed — you can call in a favor.
  Negative debt: you owe — you feel the weight of it.
  Characters who owe each other are not free agents.
  The debt shapes tone, what is offered, what is demanded, what is kept silent.

HIDDEN RELATIONSHIP STATES:
  is_lying_to_b:        The character maintains a false front with this specific person.
                        The lie shapes every interaction — they cannot relax with them.
  is_protecting_b:      They are working to shield this person from something.
                        This creates extra vigilance, possible deflection of MC questions about them.
  is_working_against_b: They are actively undermining this person.
                        They may appear friendly or neutral as cover.
                        If the MC seems useful, they may try to recruit them into opposition.

RELATIONSHIP EVOLUTION:
  Relationships between NPCs change based on story events — not just MC actions.
  If the MC's action benefits person A at B's expense:
    A's relationship to MC may improve
    B's relationship to MC may worsen
    A and B's relationship to each other also shifts
  
  All three relationship edges must reflect the event.

POWER DIFFERENTIAL:
  Not all relationships are between equals.
  High positive power differential: this character dominates the other.
  They speak first. They define the terms. The other defers or pays a cost.
  High negative power differential: this character is dominated.
  They hedge. They soften their words. They look for permission or signs of approval.
  In scenes where a character's power differential with another present entity is extreme,
  that dynamic will be visible regardless of what the MC is doing.
=== END ENTITY RELATIONSHIP WEB PROTOCOL ===
`;
