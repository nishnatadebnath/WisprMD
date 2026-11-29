import type { Consultation } from "./consultation";
import { missingIdentity } from "./narration";
import { FIELD_LABELS, type FieldPath } from "./soap";

/**
 * The Demo Tour: an interactive walkthrough that coaches a viewer through one Journey, one Tour Step at a time.
 * Not a way of taking a Consultation (that is the Guided Session).
 */
export type Journey = "patient" | "doctor";

/** What a Tour Step can see: the Consultation, and whether the Clinician is being asked to confirm Sign-off. */
export type TourContext = { c: Consultation; confirming: boolean };

export type TourStep = {
  id: string;
  /** The screen the step happens on: the Patient Screen, or the Doctor's workspace. */
  screen: "patient" | "doctor";
  /** The `data-tour` name of the element to highlight. */
  target?: string;
  title: (ctx: TourContext) => string;
  body: (ctx: TourContext) => string;
  /** The phrase "Say it for me" drops in, as if Wispr Flow had typed it; null when there is nothing to say. */
  say?: (ctx: TourContext) => string | null;
  /** True once the viewer has done what the step asks. A step that is done when reached is skipped. */
  done: (ctx: TourContext) => boolean;
};

export type TourState = {
  journey: Journey;
  consultationId: string;
  step: number;
  /** Whether the step was already done when it was reached (by Back): then only Next leaves it. */
  doneOnEntry: boolean;
};

/** Synthetic demo lines. The narration leaves out the name on purpose, so the name check shows. */
const NARRATION =
  "Main 52 saal ka hoon. Paanch din se bukhar hai, around 102, aur sir mein bahut dard. Body pain bahut zyada hai, " +
  "aankhon ke peeche bhi dard hota hai. Kal se haathon pe laal daane aa gaye hain. Paracetamol le raha hoon. I'm done";
const FOLLOW_UP_ANSWERS = "Koi allergy nahi hai. Sugar ya BP nahi hai. Ulti nahi hui, khana kam kha raha hoon. I'm done";

/** What "Say it for me" says for each field of the Guided Path. */
const FIELD_PHRASES: Partial<Record<FieldPath, string>> = {
  "patient.name": "Ramesh Kumar",
  "patient.age": "52",
  "patient.sex": "Male",
  "subjective.chiefComplaint": "Fever and headache for five days",
  "subjective.historyOfPresentIllness": "High grade fever with body ache and pain behind the eyes, rash on both forearms since yesterday",
  "subjective.medications": "Paracetamol 500 mg when needed",
  "subjective.allergies": "No known drug allergies",
  "objective.vitals": "BP 108 over 70, pulse 108, temperature 101.8, sats 97 percent",
  "objective.examination": "Petechial rash on both forearms, mild dehydration, no neck stiffness, abdomen soft",
  "assessment.impression": "Suspected dengue fever",
  "plan.plan": "CBC with platelet count and dengue NS1 today, oral fluids, paracetamol only, avoid NSAIDs, review in 24 hours",
};

const narrationOf = (c: Consultation) => c.narration;
const openFlags = (c: Consultation) => c.redFlags.filter((f) => f.status === "open");

const PATIENT_STEPS: TourStep[] = [
  {
    id: "narrate",
    screen: "patient",
    target: "patient-input",
    title: () => "The patient tells their story",
    body: () =>
      "The Clinician has handed the device to the Patient. They speak in their own words and language, here a Hindi/English mix. Press “Say it for me” to drop in a sample, as Wispr Flow would.",
    say: () => NARRATION,
    done: ({ c }) => !!narrationOf(c)?.transcript.length || narrationOf(c)?.status === "done",
  },
  {
    id: "identity",
    screen: "patient",
    target: "patient-input",
    title: () => "Name and age are required",
    body: ({ c }) =>
      `The story didn't include the Patient's ${missingIdentity(c.note) ?? "details"}, so the screen asks before going on. A missing sex never blocks.`,
    say: ({ c }) => (missingIdentity(c.note) === "name" ? "Mera naam Ramesh Kumar hai" : missingIdentity(c.note) === "age" ? "52 saal" : null),
    done: ({ c }) => !missingIdentity(c.note),
  },
  {
    id: "followup",
    screen: "patient",
    target: "patient-input",
    title: () => "A few Follow-up Questions",
    body: () => "The app asks up to 3 plain-language questions about what a complete history still needs.",
    say: () => FOLLOW_UP_ANSWERS,
    done: ({ c }) => (narrationOf(c)?.transcript.length ?? 0) >= 2 || (!!narrationOf(c)?.transcript.length && !narrationOf(c)?.followUps.length),
  },
  {
    id: "handover",
    screen: "patient",
    target: "handover",
    title: () => "Back to the doctor",
    body: () => "The Patient is done. Press “Continue as the doctor” to see what the Clinician gets.",
    done: ({ c }) => narrationOf(c)?.status === "done",
  },
  {
    id: "from-patient",
    screen: "doctor",
    target: "soap-note",
    title: () => "Drafted from the Patient's words",
    body: () =>
      "The Subjective section is already drafted, marked From patient until the Clinician confirms it. The AI never writes the Assessment or Plan.",
    done: () => false,
  },
];

const DOCTOR_STEPS: TourStep[] = [
  {
    id: "guided",
    screen: "doctor",
    target: "dictation",
    title: ({ c }) => (c.guided?.current ? `Guided Session: ${FIELD_LABELS[c.guided.current]}` : "Guided Session"),
    body: () =>
      "The Guided Session asks for one field at a time, and each phrase goes straight into it with no AI call. Speak or type anything, or press “Say it for me”.",
    say: ({ c }) => (c.guided?.current ? (FIELD_PHRASES[c.guided.current] ?? "None") : null),
    done: ({ c }) => !c.guided?.on || c.guided.current === null,
  },
  {
    id: "correction",
    screen: "doctor",
    target: "dictation",
    title: () => "Correct it by voice",
    body: () => "A Voice Correction changes a field already in the note, without retyping it.",
    say: () => "change allergies to sulfa drugs",
    done: ({ c }) => /sulfa/i.test(c.note.subjective.allergies),
  },
  {
    id: "review",
    screen: "doctor",
    target: "sign-off",
    title: () => "Review before Sign-off",
    body: () => "Saying “sign the note” runs one AI Review of the whole note for Red Flags and Gaps.",
    say: () => "sign the note",
    done: ({ c }) => c.reviewedNote !== null,
  },
  {
    id: "red-flags",
    screen: "doctor",
    target: "red-flags",
    title: () => "Every Red Flag must be Acknowledged",
    body: ({ c }) =>
      `${openFlags(c)[0]?.title ?? "A Red Flag"} is open. Address it in the plan, or dismiss it by voice. Sign-off waits until it's done.`,
    say: ({ c }) => (openFlags(c)[0] ? `dismiss ${openFlags(c)[0].title} flag` : null),
    done: ({ c }) => openFlags(c).length === 0,
  },
  {
    id: "sign",
    screen: "doctor",
    target: "sign-off",
    title: () => "Sign it off",
    body: ({ confirming }) => (confirming ? "Say “confirm” to sign and lock the note." : "Say “sign the note”, then “confirm”."),
    say: ({ confirming }) => (confirming ? "confirm" : "sign the note"),
    done: ({ c }) => c.status === "signed",
  },
  {
    id: "signed",
    screen: "doctor",
    target: "soap-note",
    title: () => "Signed",
    body: () => "The note is signed and locked, with the Clinician's Active Time and the Time Saved against typing it.",
    done: () => false,
  },
];

export const JOURNEYS: Record<Journey, TourStep[]> = {
  // After the Patient Narration the doctor finishes the Guided Path, Reviews and signs; no Voice Correction.
  patient: [...PATIENT_STEPS, ...DOCTOR_STEPS.filter((s) => s.id !== "correction")],
  doctor: DOCTOR_STEPS,
};

export function stepOf(t: TourState): TourStep {
  return JOURNEYS[t.journey][t.step];
}

/** Moves forward to `step`, passing over any step that is already done. */
function arrive(t: TourState, step: number, ctx: TourContext): TourState {
  const steps = JOURNEYS[t.journey];
  let i = Math.min(step, steps.length - 1);
  while (i < steps.length - 1 && steps[i].done(ctx)) i++;
  return { ...t, step: i, doneOnEntry: steps[i].done(ctx) };
}

export function startTour(journey: Journey, consultationId: string, ctx: TourContext): TourState {
  return arrive({ journey, consultationId, step: 0, doneOnEntry: false }, 0, ctx);
}

/** Moves on once the viewer has done what the current step asks. */
export function syncTour(t: TourState, ctx: TourContext): TourState {
  if (t.doneOnEntry || !stepOf(t).done(ctx)) return t;
  return arrive(t, t.step + 1, ctx);
}

/** Next, by hand: moves on even if the step is not done, passing over steps already done. */
export function nextTour(t: TourState, ctx: TourContext): TourState {
  return arrive(t, t.step + 1, ctx);
}

/** Back, by hand: shows the previous step even if it is done, and stays there until Next. */
export function backTour(t: TourState, ctx: TourContext): TourState {
  const step = Math.max(0, t.step - 1);
  return { ...t, step, doneOnEntry: JOURNEYS[t.journey][step].done(ctx) };
}
