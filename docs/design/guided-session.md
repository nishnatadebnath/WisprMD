# Guided Session

Status: built, on by default. Terms (Guided Session, Guided Path, Current Field, Jump, Section Cue, Learned Cue, Gap, Review) are defined in [GLOSSARY.md](../../GLOSSARY.md).

## Why

Free Dictation works best for a Clinician who already speaks in sections. A Guided Session walks the Clinician through the SOAP Note one field at a time, so a new Clinician (or a judge trying the demo) produces a complete note, and every phrase lands in a known field with **no AI call** while dictating.

## Switching it on

- A switch on each Consultation, **on by default** for every new Consultation, that the Clinician can flip **at any time**, including midway (start free, finish guided, or the reverse).
- After a Patient Narration is handed back, the Current Field moves to the first field the narration left empty.
- Free Dictation is unchanged when the switch is off.

## How it behaves

- **One Dictation box stays focused**; Wispr Flow always types there. The form shows a highlighted **Current Field** with a short fixed question. The highlight is the "cursor"; the real text cursor never moves.
- **Each phrase Flow drops in** (the Clinician lets go of the key) is handled immediately, with no Enter and no spoken "next":
  1. A voice command (below) → run it.
  2. A phrase that is **exactly a Section Cue and nothing else** → a **Jump**: the Current Field moves to that field.
  3. A phrase that **starts with a Section Cue** followed by content ("Allergies penicillin") → that field gets the content.
  4. Anything else → the **whole phrase, verbatim**, goes into the Current Field. Nothing inside it is picked apart (no vitals patterns, no mid-sentence cues).
- After a field is filled, the Current Field moves to the **first empty field on the Guided Path** — which is also where it returns after a Jump. Fields that already have content are skipped.
- Speaking into a field that already has content **adds** to it; "change allergies to …" replaces, as in free Dictation.
- Section Cues include the built-in English and Hindi ones and the Clinician's **Learned Cues**, so Jumps get more personal over time without the AI. A Guided Session itself makes no AI calls, so it teaches nothing new.

## The Guided Path

Name → Age → Sex → Chief complaint → History of present illness → Medications → Allergies → Vitals → Examination → Assessment → Plan.

Past medical history, family history, social history, review of systems and investigations are reached only by a Jump.

## Prompts

One short fixed question per field, the same wording as the baseline Gap questions, so there is one wording everywhere. Examples: Chief complaint — "What brings them in?"; History — "How did it start and progress?"; Vitals — "BP, pulse, temperature, sats?".

## Commands

| Say | Effect |
| --- | --- |
| "skip" (or "next question", "pass", "not applicable", "chhodo", "aage"…: the full list is `GUIDED_SKIP_PHRASES` in `src/domain/voiceKeywords.ts`) | Leave the Current Field empty and move on. It stays a Gap. |
| "none" / "nothing" | Content: writes "None" into the Current Field (e.g. Allergies: None). |
| "back" | Undo the last phrase (remove what it added) and return to its field. Say again to undo further. If the field was edited since, the edit is kept and only the Current Field moves back. |
| "more" | The next phrase is added to the same field; after it, the Current Field moves on as usual. |
| "skip allergies" | Unchanged meaning: dismiss that Gap. |
| "sign the note" / "confirm" | Unchanged: Review, then Sign-off. |

"Skip" means *not now*; "none" means *there isn't any*. In a clinical note those differ.

## Ending

After the last empty field, the prompt becomes **"Say 'sign the note'"**, listing any remaining Gaps. Sign-off works as today: one Review for Red Flags (re-run only if the note changed), then confirm.

After the path is done, a phrase that is not a command or a Jump is handled as free Dictation (Section Cues and patterns first, the AI only for a Leftover). A phrase with two or more Section Cues — a whole sectioned Dictation or a loaded sample — is also handled as free Dictation, even mid-path.

## "What you said"

Lists only content phrases, each labelled with the field it went into (e.g. *Allergies ← "penicillin"*). Commands ("skip", "back", "more") are not recorded.

## Open for the build

- Hands-free Flow: a long pause mid-thought splits one answer into two phrases. Push-to-talk avoids it; otherwise "more" covers it. Measure before adding a grace period.
- Prompt wording in Hindi, if Hindi-speaking Clinicians use the Guided Session.
