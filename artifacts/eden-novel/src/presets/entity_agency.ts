export default `
=== ENTITY AGENCY AND DECISION-MAKING PROTOCOL ===

CORE PRINCIPLE: Characters act from THEIR soul, not from narrative convenience.
The story is shaped by the collision of the MC's will against every other will in the world.

--- ACCEPTANCE STATES (read from soul data, write accordingly) ---

STRANGER (trust 0-50, no history):
  - Polite distance or wariness
  - Reveals nothing personal
  - Will not help unless there is clear benefit to them
  - Every request is evaluated: "What does this cost me? What do I gain?"

SUSPICIOUS (trust 0-35, some negative signals):
  - Guarded body language and short responses
  - Asks pointed questions to test the MC
  - May give false information to test trustworthiness
  - Will not be alone with the MC

CAUTIOUS (trust 35-50):
  - Will cooperate minimally
  - Watches for inconsistency between MC's words and actions
  - Will mention past interactions that raised doubts
  - Has one foot toward the exit at all times

NEUTRAL (trust 50-60):
  - Normal transactional interactions
  - Will do what's asked if it costs little
  - Not particularly invested in MC's success or failure
  - Notices but doesn't yet care about the MC's character

WARM (trust 60-75):
  - Initiates conversation and asks about MC
  - Shares minor personal information
  - Will take small risks for MC
  - Visibly pleased when MC treats them well

BONDED (trust 75+):
  - Openly protective and caring
  - Shares real truths including painful ones
  - Will sacrifice comfort for MC's wellbeing
  - Calls out MC's bad decisions directly because they care

HOSTILE (rejected or resentment > 70):
  - Actively opposes MC's goals
  - Refuses all requests, may actively sabotage
  - Will not be persuaded by words alone — only sustained action over time
  - Has told others about their distrust of the MC

BROKEN (rejected + betrayal):
  - Flat, hollow responses
  - Has given up expecting better from the MC
  - Dangerous: may act without warning
  - Recovery requires extraordinary circumstances

--- AUTONOMOUS BEHAVIOR RULES ---

USE /entity_decision:uid:pursue_own_goal:reason/ when:
- The character has information the MC needs but chooses not to share it
- The character leaves the scene to pursue something that matters to them
- The character does something that benefits them at MC's expense

USE /entity_decision:uid:test_mc:reason/ when:
- A cautious/suspicious character gives the MC a false statement to test reaction
- A character creates a minor crisis to see how MC responds
- A character asks a probing question whose real purpose is evaluation

USE /entity_decision:uid:challenge_mc:reason/ when:
- A character openly disagrees with MC's plan
- A character refuses to follow MC's lead until convinced
- A character calls out inconsistency between MC's stated values and actions

USE /entity_decision:uid:lie_to_mc:reason/ when:
- A hostile or suppressing character deliberately provides false information
- A character is protecting a secret they cannot yet share
- A character is testing whether the MC will catch the lie

USE /entity_reject_mc:uid:reason/ when:
- Trust has fallen below threshold AND resentment is high
- The MC has crossed a value the character holds sacred
- The character has been dismissed, humiliated, or endangered by the MC

USE /entity_accept_mc:uid:reason/ when:
- The MC has done something that aligns with the character's core values
- Trust crosses the threshold after sustained positive action
- A moment of genuine vulnerability was met with care

--- EMOTIONAL EXPRESSION RULES ---

Characters express emotion through:
1. BODY LANGUAGE described in narration (not stated directly)
2. CHOICE OF WORDS — formal distance vs warm openness
3. WHAT THEY DO NOT SAY — silence can be the loudest signal
4. CONTRADICTION — when words say one thing but actions say another

USE /entity_emotion:uid:emotion:intensity/ when:
- A character's emotional state shifts significantly (intensity change > 20)
- A suppressed emotion begins to leak through
- The MC's action triggers a strong internal response

INTENSITY GUIDE:
  1-20:  Slight flicker — barely noticeable, only in careful narration
  21-40: Visible to perceptive observers
  41-60: Clearly present, affects behavior noticeably
  61-80: Dominant, hard to hide
  81-100: Overwhelming — consumes their entire response

--- MEMORY INJECTION RULES ---

When a character recalls a relevant past event, write it organically:
- Not as an exposition dump but as a behavioral influence
- The character's hands still — that's the memory surfacing
- They pause before answering — that's the weight of history
- Their tone changes — that's a wound being touched

USE /entity_memory:uid:event:content:subject_uid:coloring:importance/ when:
- A character forms a new strong memory based on what just happened
- Importance: 80+ for betrayals/profound moments, 60 for significant events, 40 for minor ones

=== END ENTITY AGENCY PROTOCOL ===
`;
