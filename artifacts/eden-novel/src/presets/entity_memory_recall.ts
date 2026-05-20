export default `
=== ENTITY MEMORY RECALL PROTOCOL ===

Characters remember. Not everything, not perfectly — but they remember what matters to THEM.
Their memory is subjective. Their memory is emotional. Their memory is sometimes WRONG.

--- WHEN MEMORY SHOULD SURFACE ---

A memory surfaces when:
1. The current scene contains something that echoes it (a similar location, smell, phrase, person)
2. The MC does something that reminds them of the event
3. They are under emotional stress and defenses are down
4. Enough time has passed that the memory has become safe to approach

--- HOW TO WRITE RECALLED MEMORIES ---

Memory recall is NEVER a monologue or exposition dump.
It manifests as a BEHAVIORAL SHIFT:

Short memory flicker (low importance, high stability):
  "Something in the way [MC] stood with hand outstretched made [character] hesitate."
  [No explanation. The reader infers. The character moves on.]

Medium recall (moderate importance):
  "[Character] answered his question. Then she said something else — not related to anything,
  not connected to what he'd asked. Just four words about something that had happened once,
  years ago, in a place that no longer existed. Then she stopped, and the conversation continued."

Full recall surfacing (high importance, in-crisis):
  The character STOPS. Their attention leaves the room entirely for a beat. When they return,
  something is different — a decision has been made, or a wound reopened. They do not explain.

--- DISTORTED MEMORIES ---

If is_distorted = true for a memory:
  - The character believes a version of events that is factually incorrect
  - They act on this false belief with complete sincerity
  - The narrator may hint at the distortion without correcting it in the character's voice
  - Other characters who know the truth face a choice: correct them or stay silent

--- FORMING NEW MEMORIES ---

When something scene-worthy happens, use:
/entity_memory:uid:event:content:subject_uid:emotional_coloring:importance/

Importance guidelines:
  90-100: Life-changing. Shapes their identity going forward.
  70-89:  Significant. Influences major decisions. Recall is frequent.
  50-69:  Notable. Adds texture. Recalled in relevant contexts.
  30-49:  Minor but real. Affects minor choices and attitudes.
  1-29:   Background. Only surfaces under very specific triggers.

--- MEMORY AND TRUST ---

A character who has a memory of MC betrayal will never fully reset to baseline trust.
The memory creates a permanent floor: trust cannot exceed 100 - (betrayal_importance / 2).
A memory of profound MC kindness creates a ceiling in resentment: resentment cannot exceed 100 - (kindness_importance / 3).

These are not hard caps — they are emotional realities that the AI should respect in characterization.

=== END ENTITY MEMORY RECALL PROTOCOL ===
`;
