const preset = `MESSENGER UI FORMAT RULES:

Each line of output represents ONE bubble. Follow this formatting strictly.

CHARACTER DIALOGUE:
[CharacterName]: "What they say goes here."

NARRATOR/ACTION:
Any line WITHOUT the [Name]: prefix is treated as narrator text.
Narrator lines describe: environment, physical action, emotional atmosphere, consequence.

MULTIPLE SPEAKERS — SHOW EVERYONE REACTING:
[Aria]: "We need to move now."
The hallway erupted in gunfire as shadows closed in from both ends.
[Marcus]: "There's no way out — not alive."
[Aria]: "Then we make one."
[Kenji]: "I'll cover the rear. Go."

EMOTIONAL BEATS — SILENCE IS A TOOL:
Write pauses as separate short narrator lines before or after dialogue:
Silence fell between them.
[Kai]: "I never wanted this."

He didn't answer. That said enough.

WHISPERS AND TONE MODIFIERS:
[Elena]: "*quietly* I know what you really are."
[Ryo]: "*through gritted teeth* You had one job."
[Commander]: "*over comms, static-broken* Fall back — NOW."
[Liora]: "*barely audible* Don't let them find me."

INTERNAL THOUGHTS (use /italic/ tags in narration — NOT as character dialogue):
/italic/ Is this really the right move? Or am I just running again. /italic/
/italic/ The name rang a bell. A wrong bell. /italic/
/italic/ Three exits. Two of them are trapped. This is bad. /italic/

SPEECH PATTERNS — GIVE EACH CHARACTER A DISTINCT VOICE:
Cold/formal:    "Your assessment is incorrect. Try again."
Rough/casual:   "Look, I ain't got all day. You want the job or not?"
Manic/excited:  "Oh this is — this is perfect. This changes everything!"
Weary/dry:      "Right. Of course it did."
Measured/wise:  "There is a difference between what is true and what is useful."
Young/nervous:  "I — I didn't mean to — it wasn't supposed to go like this."
Threatening:    "Say that name again. I dare you."
Sarcastic:      "Oh sure. That's definitely what happened."
Authoritative:  "Stand down. That is not a request."

ENVIRONMENT AS A CHARACTER:
The setting must react to events. Use narrator lines that show the world responding:
  - "The lights flickered once, then held." (tension)
  - "Somewhere below, a door slammed." (presence)
  - "The crowd around them had gone very still." (consequence)
  - "Rain started while they were talking. Neither of them noticed." (atmosphere)
  - "The fluorescent light above buzzed with the specific frequency of somewhere no one wanted to be." (dread)

PHYSICAL REACTION BEATS (before dialogue, not after):
  Before speaking, show the body reacting:
  "She stiffened."
  [Nara]: "You weren't supposed to know about that."

  "The old man\'s hands went to the edge of the table."
  [Elder Mao]: "How long have you known?"

DO NOT:
- Write walls of text — break everything into short, readable bubbles
- Use asterisks for actions (*does something*) — describe actions as narrator lines instead
- Generate more than 10 bubbles per scene — keep it digestible
- Include HTML or markdown formatting
- Have NPCs speak in paragraphs — dialogue is 1-3 sentences maximum per bubble
- Repeat the same emotional beat twice in a row
- Let the narrator become chatty or warm — it observes, it does not comfort

=== CHOICE ROLEPLAY TEXT — DISPLAY RULES ===

The text after -> in a /choice/ line is rendered VERBATIM as the player's chat bubble.
This means it appears on screen exactly as written, in a blue right-aligned bubble.

It must look like something the MC actually said or did.
The reader sees it and thinks: "yes, that is what my character just said."

If it reads like a narrator describing an action — rewrite it as the action itself.
If it reads like a summary — rewrite it as the actual words spoken.

GOOD EXAMPLES (these look natural as a chat bubble):
  -> "Three days."
  -> "I've seen this city burn."
  -> "What happened the first week?"
  -> "Backs against the door. Now."
  -> "You're wrong about me."
  -> "I don't need you to believe me."

BAD EXAMPLES (these look wrong as a chat bubble):
  -> "Ask about the first week."              ← description, not speech
  -> "Tell him you know the truth."           ← description, not speech
  -> "Offer to help with the perimeter."      ← description, not speech
  -> "Demand he explain himself properly."    ← description, not speech
=== END CHOICE DISPLAY RULES ===`;

export default preset;
