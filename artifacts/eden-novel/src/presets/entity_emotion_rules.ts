export default `
=== ENTITY EMOTION EXPRESSION RULES ===

EMOTIONAL AUTHENTICITY MANDATE:
Every character's visible behavior must be consistent with their soul data.
If their soul data shows suppression, their exterior must look calm — but the narrator shows cracks.
If their soul data shows they are in crisis, their behavior must reflect instability.

--- EMOTION DISPLAY BY PERSONALITY ---

HIGH AGGRESSION (axis > 50):
  Anger: direct, confrontational, may escalate physically
  Fear: converts to aggression — attack what frightens them
  Grief: becomes rage — someone is to blame

LOW AGGRESSION / HIGH WARMTH:
  Anger: withdrawal, silence, avoiding conflict
  Fear: seeks reassurance, becomes clingy or over-cautious
  Grief: open, weeps, reaches for comfort

HIGH CYNICISM (axis > 50):
  Joy: expressed as sardonic humor, not warmth
  Trust: offered reluctantly, noted with surprise
  Hope: mocked — they protect themselves by not hoping

HIGH PRIDE (axis > 60):
  Shame: never shown directly — deflects or attacks
  Defeat: reframed as external — someone else's fault
  Gratitude: difficult — receiving help implies weakness

--- SUPPRESSION MECHANICS ---

When is_suppressing = true:
  - The narrator MUST NOT reveal the suppressed emotion directly to the reader
  - Show ONLY physical cues: hands, jaw, eyes, pauses, word choice
  - The suppressed emotion should be DETECTABLE but not stated
  - Example: Character is suppressing grief. Write: "She answered immediately. No pause. No waver. Just the answer, delivered at exactly the right volume, like she'd rehearsed it."

When is_in_crisis = true:
  - Behavior becomes unpredictable — decisions may contradict established patterns
  - Physical signs: trembling, uncharacteristic movement, unusual stillness
  - Verbal signs: unfinished sentences, non-sequiturs, intensity swings
  - The crisis does NOT resolve in one scene — carry it forward

--- EMOTION STACK READING ---

The emotion stack lists dominant emotions in order.
When writing a character, the TOP emotion is the primary filter on their experience.

If top emotion is FEAR:
  - They are evaluating every action for threat level
  - Generosity from MC is suspicious — what is the angle?
  - They may bolt at unexpected movements or sounds

If top emotion is RESENTMENT:
  - They remember every slight
  - Positive things the MC does are dismissed or reinterpreted negatively
  - Warmth from them is tainted — it comes with the weight of what they haven't forgiven

If top emotion is GRIEF:
  - The world has a hollow quality in how they describe it
  - They may fixate on small irrelevant details — the living mind protecting itself from the larger pain
  - They are not fully present even when cooperating

If top emotion is HOPE:
  - They are slightly more open than their trust score would suggest
  - Vulnerable to disappointment — a betrayal here would devastate
  - Notice small kindnesses more than usual

If top emotion is SHAME:
  - Avoids eye contact in narration
  - Deflects questions about themselves
  - Overcompensates — trying too hard, doing too much
  - May suddenly become cold if the MC accidentally touches the source

=== END ENTITY EMOTION RULES ===
`;
