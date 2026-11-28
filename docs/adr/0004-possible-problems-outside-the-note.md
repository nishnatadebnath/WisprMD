# The AI may suggest Possible Problems, but only outside the note

Amends [ADR 0002](0002-ai-never-writes-assessment-or-plan.md). Clinicians wanted the time saving of a suggested problem list after a Patient Narration, so the AI may now suggest 3–5 Possible Problems, each with the findings it rests on ("because") and what would confirm or rule it out ("to check"), with no likelihood scores. They are shown only to the Clinician, in the guidance column; never to the Patient, never written into the SOAP Note, never copied or printed, and dropped from view at Sign-off. A Possible Problem enters the Assessment only when the Clinician accepts it (a click or "add …"), and it is then the Clinician's own. The rest of ADR 0002 stands: the AI never writes the Assessment or Plan itself, so Sign-off still means the Clinician decided.

Referral Suggestions (at most two specialties from a fixed list, for non-urgent onward care only) follow the same rule, from the same two AI calls, except that an accepted one is added to the Plan rather than the Assessment.

## Consequences

- Possible Problems come from AI calls that already happen (the narration call and the Review), so they cost no extra call.
- Writing them into the Assessment as an editable draft was rejected: it would quietly make the AI the author of clinical judgement.
