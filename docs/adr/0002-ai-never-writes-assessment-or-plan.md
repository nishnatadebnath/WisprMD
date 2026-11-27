# The AI never writes the Assessment or Plan

Amended by [ADR 0004](0004-possible-problems-outside-the-note.md): the AI may suggest Possible Problems outside the note.

The AI only records what the Clinician said: it never suggests diagnoses or plans of its own. An Assessment or Plan the Clinician has not dictated stays empty and shows up as a Gap. Red Flags are the only thing the AI raises unprompted, and the Clinician must Acknowledge each one before Sign-off. We chose this so the Clinician stays the sole author of clinical judgement, which keeps Sign-off meaningful and keeps the demo honest about being a documentation tool, not a diagnostic one. Do not "improve" the app by adding AI-generated diagnoses without revisiting this decision.
