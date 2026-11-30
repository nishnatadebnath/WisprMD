# WisprMD

A voice-first tool for clinicians: the Clinician speaks naturally about a Patient, and the spoken account becomes a structured, editable SOAP Note.

## People

**Clinician**:
The healthcare practitioner who conducts the Consultation and speaks the Dictation. In the demo, a Clinician signs in as a **Doctor**.
_Avoid_: Provider, practitioner, user

**Admin**:
The role that runs the clinic: adds Doctors and Staff, changes roles, deactivates accounts, sees clinic-wide analytics and resets demo data. An Admin does not open clinical notes unless they are also a Doctor.
_Avoid_: Owner, superuser

**Doctor**:
The role that registers Patients, runs Consultations and signs its own SOAP Notes. A Doctor cannot open another Doctor's notes.
_Avoid_: Clinician (the Doctor is the account; the Clinician is the person acting)

**Staff**:
The front-desk role. Registers Patients and has no clinical access.
_Avoid_: Receptionist, nurse (unless that is their job title)

**Role**:
One of Admin, Doctor or Staff. A role is a bundle of Capabilities.
_Avoid_: Permission, permission level

**Capability**:
A named `resource:action` permission such as `patient:create` or `consultation:sign`. Roles are checked through capabilities, never by name.
_Avoid_: Permission, right, privilege

**Session**:
The signed-in account in this browser. In the demo it is a mock session in localStorage, not a server login.
_Avoid_: Login, token

**Patient**:
The person whose health is being recorded. Uses the app only for a Patient Narration, on the Patient Screen; never sees the SOAP Note or anyone else's record.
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

**Prescription**:
What the Patient takes home after Sign-off: the Patient's name, age and sex, the Assessment (headed Diagnosis for the Patient) and the Plan exactly as written in the Signed SOAP Note (never reworded or translated), and who signed it and when. Only the Doctor who owns the Case can share it, and only once the note is Signed. Sharing hands it to WhatsApp for the Clinician to send, so the app never knows whether it was delivered.
_Avoid_: Patient Summary (that is an AI rewrite), Rx, discharge note

**Personal history**:
The Patient's diet, appetite, sleep, bowel and bladder habits, habits (smoking, alcohol, tobacco), occupation and living situation, as one Subjective field.
_Avoid_: Social history, lifestyle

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
A Section Cue the app picked up from the Clinician's own way of speaking (e.g. "the problem is" → Chief complaint), so that it is recognised without the AI next time. Once learned it never changes on its own; only the Clinician can remove it.
_Avoid_: Custom keyword, alias

**Locked Term**:
A specific clinical word the Clinician used (a symptom, finding, drug or diagnosis, e.g. "dyspnoea") that must appear exactly as spoken and is never reworded by the AI. Once locked it never changes on its own; only the Clinician can remove it.
_Avoid_: Keyword, protected word

**Guided Session**:
The default way of taking a Consultation, which the Clinician can switch off: the app prompts for one field at a time along the Guided Path and moves the Current Field on each time a phrase is spoken. The other way is free Dictation.
_Avoid_: Guided mode (and never Demo Tour), wizard, form mode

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

## Patient Narration

**Patient Narration**:
The Patient telling their own story, in their own words and language, before the Consultation, which becomes a draft of the Subjective section for the Clinician to verify. It cannot finish until the Patient's name and age are known; sex is taken if given but never required.
_Avoid_: Intake, self-report, questionnaire

**Patient Screen**:
The locked screen a device shows after the Clinician hands it to the Patient: prompts in English and Hindi and a Dictation box, and nothing else from the app. Only the Clinician's PIN leads back, except in the Demo Tour, whose end screen also offers to continue as the doctor.
_Avoid_: Kiosk, patient mode, portal

**Follow-up Question**:
One of at most three plain-language questions the Patient is asked after their narration, about something a complete history needs that they did not mention.
_Avoid_: Gap (a Gap is shown to the Clinician), prompt

**From Patient**:
A field whose content came from a Patient Narration and has not yet been confirmed by the Clinician. It becomes the Clinician's once they dictate or type over it.
_Avoid_: Unverified, patient-entered

**Urgent**:
A Consultation whose Patient Narration describes one of a short fixed list of emergencies (e.g. chest pain now, breathlessness, stroke signs, heavy bleeding, thoughts of self-harm). The Patient Screen tells the Patient to alert reception at once.
_Avoid_: Emergency flag, critical (an Urgent Consultation may also carry Red Flags)

## Guidance

**Gap**:
Something a complete SOAP Note should contain that the Dictation has not covered yet, shown to the Clinician as a follow-up question.
_Avoid_: Missing field, warning, prompt

**Red Flag**:
A combination of findings in the SOAP Note that may point to an urgent or dangerous condition and that the Clinician should not miss.
_Avoid_: Alert, warning, risk

**Possible Problem**:
A health problem the AI suggests the Clinician consider, with the findings it rests on and what would confirm or rule it out. Shown only to the Clinician, never part of the SOAP Note unless the Clinician accepts it into the Assessment.
_Avoid_: Diagnosis, differential, prediction

**Referral Suggestion**:
A specialty (e.g. Cardiology, ENT) the AI suggests the Clinician refer the Patient to, with the findings it rests on. For non-urgent onward care only: urgent danger is a Red Flag. Shown only to the Clinician and only when the findings give a specific reason to refer; it enters the Plan only if the Clinician accepts it.
_Avoid_: Doctor suggestion, triage, routing

**Acknowledge**:
The Clinician's act of dealing with a Red Flag, either by addressing it in the SOAP Note or by dismissing it. Every Red Flag must be Acknowledged before Sign-off; Gaps need not be.
_Avoid_: Clear, resolve, accept

## Analytics

**Active Time**:
The Clinician's own working time on a Consultation: the time between their actions up to Sign-off, leaving out any gap longer than 2 minutes and all Patient Narration time.
_Avoid_: Duration, visit time, consultation time

**Typing Estimate**:
How long the final SOAP Note would have taken to type: its words divided by a typing speed (default 40 words per minute).
_Avoid_: Baseline, manual time

**Time Saved**:
The Typing Estimate minus the Active Time for a Signed Consultation. An estimate, always shown with its formula.
_Avoid_: Efficiency, productivity gain

**Learning Curve**:
AI calls per Consultation over time, shown against the number of Learned Cues, to show the parser needing the AI less as it learns how the Clinician speaks.
_Avoid_: Trend, improvement

**Patient Summary** _(later)_:
A plain-language version of the SOAP Note written for the Patient.
_Avoid_: Discharge note, handout

## Demo

**Demo Tour**:
An interactive walkthrough for showing the app to an audience, which coaches the viewer one Tour Step at a time through a Journey. Not a way of taking a Consultation.
_Avoid_: Guided mode, guided session, tutorial

**Journey**:
One of the two starting points of the Demo Tour. **Patient Journey**: begins with the Patient Screen and a Patient Narration, then continues as the Doctor, who finds the Patient on the Patients list and opens their draft Consultation. **Doctor Journey**: begins as the Doctor at the Patients list, who opens a Patient and starts a new Case, with no Patient Narration.
_Avoid_: Flow, staff journey (Staff has no clinical access)

**Tour Step**:
One instruction of a Journey, finished when the viewer does what it asks.
_Avoid_: Slide, stage

**Scorecard**:
The card that ends a Journey, after the Prescription is shared, with that Consultation's figures as they stood at Sign-off: Time Saved as the headline (or, when it is not positive, the Typing Estimate beside the Active Time), the Active Time, how much of the note was spoken rather than typed, and the formula behind Time Saved. Shown only in the Demo Tour.
_Avoid_: Summary (a Patient Summary is something else), results, report

**Handover Card**:
The card shown when the Patient Journey passes from the Patient to the Doctor, with what the Patient Narration saved the Doctor: how long the Patient spoke, that none of it was the Doctor's time, how many fields were ready From Patient before the Doctor began, and the Typing Estimate of those words. The Doctor Journey has none, since it has no Patient Narration.
_Avoid_: Bridge, interstitial

**Narration Time**:
How long a Patient Narration took, from the device being handed to the Patient to it being handed back. Never part of Active Time.
_Avoid_: Patient time, speaking time
