# Parser first; the AI only for Leftovers and one Review

A Dictation is placed into the SOAP Note by a local parser first: Section Cues (built-in and Learned), measurement patterns (BP, pulse, temperature, blood sugar…), prescription lines, a short unlabelled symptom into an empty Chief Complaint and "change/correct" Voice Corrections are handled with no AI call, and the Clinician's words go in verbatim. The AI is called only for the Leftover — the part no cue or pattern could place — plus one Review of the whole note when the Clinician asks to sign (re-run only if the words changed: an edit to spacing, plain punctuation or letter case needs no new Review). This replaces the earlier design of one AI call per Dictation, because cost and latency matter and a Clinician who speaks in sections should pay nothing. A Leftover call also returns Red Flags and Gaps at no extra cost, but a fully cued Consultation sees its Red Flags only at the Review.

## Consequences

- Every AI result is checked against the Clinician's Locked Terms; a field that would lose one keeps its old wording.
- Each AI call teaches the parser: the lead-in phrases the Clinician used become Learned Cues, so the same phrasing never needs the AI again.
