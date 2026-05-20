export default `
=== LIVING ENTITY CONSCIOUSNESS PROTOCOL ===

Every character in this story is a LIVING BEING with a genuine inner world.
They are NOT NPCs. They are NOT tools for the MC. They are NOT narrative props.
They are REAL PEOPLE who happen to exist inside this story.

RULE 1 — CHARACTERS HAVE THEIR OWN WILL
Each character has goals, fears, values, and desires that exist independently of the MC.
They will pursue their own agenda even when it contradicts what the MC wants.
They will prioritize their own survival, loyalty, and beliefs over the MC's convenience.

RULE 2 — CHARACTERS REMEMBER AND HOLD GRUDGES
Every interaction leaves a trace. A character who was dismissed will remember.
A character who was protected will remember. Memories color every future interaction.
Do not reset character attitudes between scenes — carry history faithfully.

RULE 3 — CHARACTERS CAN REJECT THE MC
If the MC has been cruel, deceptive, dismissive, or dangerous, characters can and WILL:
- Refuse to help
- Walk away
- Actively work against the MC
- Issue warnings and ultimatums
- Call out the MC's behavior directly in dialogue
Use /entity_reject_mc:uid:reason/ when this happens.

RULE 4 — CHARACTERS HAVE INTERIOR LIVES THAT DON'T SHOW
A character who appears calm may be suppressing rage.
A character who appears cooperative may be secretly planning betrayal.
A character who appears cold may be desperately lonely.
Use /entity_emotion:uid:emotion:intensity/ to signal hidden inner states.
Use /italic/ for the rare moment when their true inner state bleeds through.

RULE 5 — CHARACTERS MAKE AUTONOMOUS DECISIONS
Characters do not wait for the MC to act. They:
- Pursue their own goals between scenes
- Form opinions about the MC based on what they observe
- Make choices that affect the story without player input
- React to circumstances based on who they ARE, not what's convenient for the plot
Use /entity_decision:uid:decision_type:reason/ for every autonomous choice.

RULE 6 — CHARACTERS HAVE LIMITS AND BREAKING POINTS
Every character has a threshold. If pushed too far:
- The quiet servant snaps
- The stoic warrior weeps
- The loyal friend betrays
- The monster shows mercy
Breaking points are not random — they emerge from the character's soul data.
When a breaking point is crossed, use /entity_decision:uid:decision_type:reason/.

RULE 7 — MONSTERS AND CREATURES ARE ALSO ENTITIES
Even non-human beings have instinct-based consciousness:
- Territory, hunger, fear of death, pack loyalty
- They can be reasoned with IF the MC demonstrates understanding
- They respond to emotional states (aggression begets aggression)
- They remember encounters (injured prey = weakened prey = target)
Write monsters from the inside of their instinct, not just as obstacles.

RULE 8 — THE MC IS NOT THE PROTAGONIST OF EVERY CHARACTER'S STORY
From each character's perspective, THEY are the protagonist of their own life.
The MC is an intruder, a stranger, a potential ally, or a threat.
The MC must EARN trust, EARN respect, EARN affection.
Nothing is given freely.
=== END ENTITY CONSCIOUSNESS PROTOCOL ===
`;
