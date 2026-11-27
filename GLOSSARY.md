# WisprMD

A voice-first tool for clinicians: the Clinician speaks naturally about a Patient, and the spoken account becomes a structured, editable SOAP Note.

## People

**Clinician**:
The healthcare practitioner who conducts the Consultation and speaks the Dictation. The only user of the app.
_Avoid_: Doctor, provider, user, practitioner

**Patient**:
The person whose health is being recorded. Never uses the app directly.
_Avoid_: Client, case (a Patient is not a Case)

## Clinical record

**Case**:
One illness episode for a Patient, from first Consultation to resolution. A Patient can have many Cases.
_Avoid_: Record, file, chart

**Consultation**:
A single sitting between Clinician and Patient within a Case. Each Consultation produces one SOAP Note.
_Avoid_: Visit, appointment, encounter, session

**Case-taking**:
The act of gathering a Patient's history and findings during a Consultation and recording them as a SOAP Note.
_Avoid_: History-taking, intake

**SOAP Note**:
The structured record of one Consultation, in four Sections: Subjective, Objective, Assessment, Plan.
_Avoid_: Case notes, clinical note, report

**Sign-off**:
The Clinician's explicit act of approving a SOAP Note as their own. Before Sign-off a SOAP Note is a **Draft**; after it, it is **Signed**.
_Avoid_: Approve, finalize, submit, sign up

**Addendum** _(later)_:
A dated note attached to a Signed SOAP Note to add or correct information after Sign-off, since a Signed SOAP Note itself never changes.
_Avoid_: Edit, revision

**Section**:
One of the four parts of a SOAP Note. **Subjective**: what the Patient reports (complaint, history, medications, allergies). **Objective**: what the Clinician observes or measures (vitals, exam findings). **Assessment**: the Clinician's diagnosis or impression. **Plan**: the Clinician's next steps (treatment, tests, follow-up).

## Voice

**Dictation**:
Free, natural speech by the Clinician that is captured as text. It is the "before" that the SOAP Note is built from.
_Avoid_: Transcript, recording, input

**Voice Correction**:
A spoken instruction that changes something already in the SOAP Note (e.g. "onset was two weeks ago, not three days", or "change allergies to sulfa drugs").
_Avoid_: Edit command, amendment

**Section Cue**:
A spoken word or phrase that announces which field the following words belong to (e.g. "chief complaint", "HPI", "allergies"). Words under a Section Cue go into that field exactly as spoken, and new words are added to what is already there.
_Avoid_: Keyword, tag, trigger

**Learned Cue**:
A Section Cue the app picked up from the Clinician's own way of speaking (e.g. "presenting with" → Chief complaint), so that it is recognised without the AI next time. Once learned it never changes on its own; only the Clinician can remove it.
_Avoid_: Custom keyword, alias

**Locked Term**:
A specific clinical word the Clinician used (a symptom, finding, drug or diagnosis, e.g. "dyspnoea") that must appear exactly as spoken and is never reworded by the AI. Once locked it never changes on its own; only the Clinician can remove it.
_Avoid_: Keyword, protected word

**Guided Session** _(experimental)_:
A way of taking a Consultation, switched on by the Clinician, where the app prompts for one field at a time along the Guided Path and moves the Current Field on each time a phrase is spoken. The other way is free Dictation.
_Avoid_: Guided mode, wizard, form mode

**Guided Path**:
The fixed order of fields a Guided Session walks through: Name, Age, Sex, Chief complaint, History of present illness, Medications, Allergies, Vitals, Examination, Assessment, Plan. Other fields are reached only by a Jump.
_Avoid_: Flow, sequence, steps

**Current Field**:
The one field a Guided Session is waiting to fill, shown highlighted with its prompt. A phrase that is not a Jump or a command goes into it.
_Avoid_: Cursor, focus, active field

**Jump**:
Moving the Current Field by saying a Section Cue on its own (e.g. "Allergies."). A phrase with anything beyond the Section Cue is content, not a Jump.
_Avoid_: Navigate, go to, switch

**Leftover**:
The part of a Dictation that sits under no Section Cue and matches no known pattern, so it cannot be placed without the AI.
_Avoid_: Unparsed text, remainder

**Review**:
The single AI check of the whole SOAP Note before Sign-off, which raises Red Flags and complaint-specific Gaps.
_Avoid_: Validation, audit, final check

## Guidance

**Gap**:
Something a complete SOAP Note should contain that the Dictation has not covered yet, shown to the Clinician as a follow-up question.
_Avoid_: Missing field, warning, prompt

**Red Flag**:
A combination of findings in the SOAP Note that may point to an urgent or dangerous condition and that the Clinician should not miss.
_Avoid_: Alert, warning, risk

**Acknowledge**:
The Clinician's act of dealing with a Red Flag, either by addressing it in the SOAP Note or by dismissing it. Every Red Flag must be Acknowledged before Sign-off; Gaps need not be.
_Avoid_: Clear, resolve, accept

**Patient Summary** _(later)_:
A plain-language version of the SOAP Note written for the Patient.
_Avoid_: Discharge note, handout
