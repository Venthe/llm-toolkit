# Reference: Analysing Reference Scenes

Method for handling existing works the user brings up as examples, and for
keeping the antagonist repertoire honest. Applies whenever the user cites a
scene, line, performance or vignette as compelling and asks what makes it work
or wants it turned into reusable design material.

## 1. Reconstruct before interpreting

Never jump from the user's short description straight to a general character
trait. First establish the scene in context:

- the sequence of actions and the order of dialogue;
- staging and physical business;
- who has agency at each moment;
- what immediately precedes and follows the beat;
- what consequences are shown, and what the source leaves unstated.

Use reliable source material where available: scripts, subtitles, transcripts,
published excerpts, walkthroughs, scene clips, episode or scene identification.
Record the sources alongside the findings.

Sourcing notes that save time: fan wikis and game-guide wikis (fandom,
strategywiki) sit behind bot verification and will return a security-check page
to a plain browser fetch — read them through a text proxy such as
`https://r.jina.ai/<original-url>` in the browser, then pull the dialogue lines
out of the page text. Search-result snippets often already contain the key
quoted lines for a first check; cite the page you actually read, and say a scene
is only partially checked when you only have the transcript for one character's
side. When a shooting script exists but a speaker-attributed release source is
needed (film dialogue transcript, Wikiquote, subtitle listing), fetch that
rather than inferring attribution from an unlabelled transcript; those pages
also go through the text proxy when direct fetch returns a security check.

When the user names a queued reference character without naming a scene, do not
pre-analyse the character. Ask which specific moment stuck with them, and offer
a short list of three to five candidate beats drawn from that character's
material (entrance, key confrontation, relationship beat, end) so they can point
at one. Listing candidates is scoping, not a preference claim — no trait is
inferred until the user says what they responded to. Discuss queued references
one at a time; never batch-analyse the queue.

## 2. Distinguish the script from the performed scene

For film and television, a screenplay, transcript or wiki summary is not the
same as the released scene. Performances add or drop staging, delivery and small
gestures; adaptations change details.

- Treat the released scene or performance as the primary reference for what the
  user found compelling.
- Mark where script and release differ rather than silently picking one. Example
  from the recorded audit: in the *Hunger Games* screenplay Seneca Crane is
  thrown from the hovercraft, while the film confines him with the bowl of
  berries and does not show his death.
- Where the source material cannot be checked, say so plainly. Do not fill gaps
  with plausible invention.
- If a physical detail is absent from the script but the user recalls it, keep
  the user's recollection as the source for that detail and label it as such.
- Paraphrases drift. When an earlier discussion paraphrased a line or action,
  re-check it before building on it (e.g. "Two can play this game" resolved to
  "You really think you're the only one who can play this game?"; the coat
  gesture belonged to the summit chess game, not the waterfall game).
- Unlabelled transcripts cannot prove who speaks a line in the released cut.
  When the shooting script gives a line to one character but the release
  transcript drops speaker names, look for a speaker-attributed release source
  (Wikiquote, film-dialogue transcript) before concluding; if none is found,
  state the script attribution and mark the film attribution unconfirmed rather
  than choosing one.
- A shooting-script line or action assigned to a character is not proof the
  released film gives it to them: the film can transfer the action to another
  character or replace it with different staging. Check the released scene
  before describing agency or staging as film canon, and record a script/film
  divergence as such.
- When the user's description of a beat misattributes a fact — a character's
  rank or role, or which film/book the scene belongs to — verify it, state the
  correction in one line, cover both plausible referents (e.g. the captain in
  the sequel and the admiral in the first film), and record the correction in
  the brief next to the user's reference, which stays the primary evidence. Do
  not silently swap in what you think they meant, and do not let the correction
  derail the analysis.

## 3. Separate three layers

For every reference finding, keep these distinct and labelled:

1. **Observable source details** — what happens, who says or does what, in what
   order.
2. **The user's stated interpretation or response** — what they found
   compelling, disturbing, satisfying, and why they say so.
3. **Assistant hypotheses** — proposed explanations of why the scene works.

Do not present a hypothesis as a fact about the character or as a settled
preference. Do not promote the user's reading into a general principle without
their confirmation.

## 4. Interpret cautiously

- Preserve meaningful ambiguity and competing readings (e.g. whether Irons'
  paternal bond with Mitchell is grief, replacement, recruitment or ownership;
  whether Snow's account of the bombing is true).
- Do not treat one scene as proof of a stable personality trait of the
  character, and do not turn one appealing feature into a universal preference
  for all antagonists.
- Before summarising, check that the interpretation accounts for the whole
  sequence, not only its outcome. The Zorg scene only makes sense with the
  choking, the mockery, the rescue and the return to torture in their actual
  order.
- Distinguish "the source shows" from "the source is compatible with". A
  character's own claim about events is not evidence that the claim is true.
- Do not overstate a line or gesture as sincere, generous, romantic or moral
  when the source is transactional, ambiguous or a manipulation. The
  bloodstained handkerchief is a threat prop and part of a fabricated cover
  story, not merely an object of evidence.
- When a detail is a cinematic device (cross-cutting between opera and distant
  killing), translate it to tabletop use as a behavioural principle — contrast,
  calm transitions, an unhurried return to the performance — not as a literal
  staged reproduction.

## 5. Extract, then generalise carefully

After verifying the scene:

1. Identify what makes the character or moment compelling without
   overgeneralising from a single scene.
2. Distil reusable ingredients: motivations, worldviews, contradictions,
   relationships, power dynamics, behavioural patterns, performance choices.
3. Classify each ingredient as an **archetype** (broad dramatic concept), a
   **character dynamic** (tension or relationship that makes the character
   interesting) or a **portrayal technique** (concrete way to communicate
   character through speech, action or staging). Keep the categories distinct; a
   reference may contribute only one ingredient.
4. Translate it into practical guidance for original characters at the table.
5. Record the finding in the relevant ltk-craft-villain reference file
   (archetype, ingredient or reference evidence) with its evidence, its status
   label and any alternative readings; keep the storywriter design brief (
   `docs/storywriter/DESIGN_BRIEF.md` ) section 8 in sync.

First-pass entry shape (when the user gives an observation rather than a named
scene): put the user's observation first as the primary evidence, then the small
set of verified observable lines, then candidate readings clearly marked as
provisional hypotheses, then one open question to the user — do not settle which
reading is right. When the user points at a paradox (e.g. a concept-villain who
keeps a relationship his premise cannot account for), ask whether the appeal is
the gap itself or the existence of a real, possibly unrevealed reason behind it.
The answer decides the ingredient: an anomaly with nothing behind it is just a
hole, while the durable construction mode is that a basis exists for the author
even if the story never shows it. Record whichever the user confirms; if they
correct the reading, rewrite the entry and its distilled ingredient rather than
appending a second version.

## 6. Handling corrections

When new evidence changes an interpretation:

- refine the entry rather than deleting history silently;
- state the material correction explicitly (what was wrong and why it changed);
- supersede earlier paraphrases rather than leaving two conflicting versions in
  circulation;
- update the status label — provisional, checked against script, confirmed by
  user.

When the user challenges a stated fact about a scene ("X did not do that"),
re-check the released source rather than defending the script you already
cited: either correct the record in the entry and the change log, or show the
released evidence. A script-only attribution cannot survive the challenge, and
the released scene is the canon.

Reference characters are evidence, never templates. Never instruct the user to
reproduce or reskin an existing character, line or plot.
