import type { Consultation } from "./consultation";
import { missingIdentity } from "./narration";
import { FIELD_LABELS, type FieldPath } from "./soap";

/**
 * The Demo Tour: an interactive walkthrough that coaches a viewer through one Journey, one Tour Step at a time.
 * Not a way of taking a Consultation (that is the Guided Session).
 */
export type Journey = "patient" | "doctor";

/**
 * The screen a Tour Step happens on: the Patients list, a Patient's page, the Patient Screen, or the Doctor's workspace.
 * Only the last two have a Consultation.
 */
export type TourScreen = "list" | "patient-page" | "patient" | "doctor";

/**
 * What a Tour Step can see: the page the viewer is on, the Journey's Consultation (none before the Doctor starts
 * one), whether the Clinician is being asked to confirm Sign-off, and whether the viewer has opened the Prescription
 * in WhatsApp (only the tour remembers that, never the Consultation).
 */
export type TourContext = { path: string; c: Consultation | null; confirming: boolean; shared?: boolean };

/** What a step on the Patient Screen or the Doctor's workspace sees: the Consultation is there. */
type CaseContext = TourContext & { c: Consultation };

type Step<Ctx> = {
  id: string;
  screen: TourScreen;
  /** The `data-tour` name of the element to highlight. */
  target?: string;
  /** A card of figures the step shows under its text: the Handover Card or the Scorecard. */
  card?: "handover" | "scorecard";
  title: (ctx: Ctx) => string;
  body: (ctx: Ctx) => string;
  /** The phrase "Say it for me" drops in, as if Wispr Flow had typed it; null when there is nothing to say. */
  say?: (ctx: Ctx) => string | null;
  /** True once the viewer has done what the step asks. A step that is done when reached is skipped. */
  done: (ctx: Ctx) => boolean;
};

export type TourStep = Step<TourContext>;

/** A step that needs the Consultation: with none yet it is not done and says nothing. */
function caseStep(s: Step<CaseContext>): TourStep {
  const has = (ctx: TourContext): ctx is CaseContext => ctx.c !== null;
  return {
    ...s,
    title: (ctx) => (has(ctx) ? s.title(ctx) : ""),
    body: (ctx) => (has(ctx) ? s.body(ctx) : ""),
    say: s.say && ((ctx) => (has(ctx) ? s.say!(ctx) : null)),
    done: (ctx) => has(ctx) && s.done(ctx),
  };
}

export type TourState = {
  journey: Journey;
  /** The Journey's Consultation; null in the Doctor Journey until the Doctor starts the new Case. */
  consultationId: string | null;
  /** The Patient the Doctor opens from the Patients list. */
  patientId?: string;
  step: number;
  /** Whether the step was already done when it was reached (by Back): then only Next leaves it. */
  doneOnEntry: boolean;
  /** Set once the viewer has pressed Share on the Signed note during this tour. */
  shared?: boolean;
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
/** Whether the viewer has left the Patients list for a Patient's page or a Consultation. */
const onPatientOrConsultation = (path: string) => path.startsWith("/patients/") || path.startsWith("/consultations/");
const openFlags = (c: Consultation) => c.redFlags.filter((f) => f.status === "open");

const PATIENT_STEPS: TourStep[] = ([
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
    body: () => "The Patient is done. Press “Continue as the doctor”: the Doctor picks up from their Patients list.",
    done: ({ c }) => narrationOf(c)?.status === "done",
  },
  {
    id: "find-patient",
    screen: "list",
    target: "demo-patient",
    card: "handover",
    title: () => "Find the Patient",
    body: ({ c }) =>
      `Back on the Doctor's Patients list, ${c.note.patient.name || "the Patient"} is there with a draft waiting from the narration. Open their record.`,
    done: ({ path }) => onPatientOrConsultation(path),
  },
  {
    id: "open-draft",
    screen: "patient-page",
    target: "demo-consultation",
    title: () => "Open the draft",
    body: () => "The Patient Narration started a new Case, and its Consultation is a Draft. Open it to take over as the Clinician.",
    done: ({ path, c }) => path === `/consultations/${c.id}`,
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
] satisfies Step<CaseContext>[]).map(caseStep);

/** Before the Consultation: the Doctor picks a Patient from the list and starts a new Case for them. */
const PICK_STEPS: TourStep[] = [
  {
    id: "pick-patient",
    screen: "list",
    target: "demo-patient",
    title: () => "Open a Patient",
    body: () => "This is the Doctor's Patients list. Meera Iyer is here today for the first time with this Doctor. Open her record.",
    done: ({ path }) => onPatientOrConsultation(path),
  },
  {
    id: "new-case",
    screen: "patient-page",
    target: "new-case",
    title: () => "Start a new Case",
    body: () => "A Case is one illness episode. Start a new one, and its first Consultation opens with her name, age and sex already filled in.",
    done: ({ c }) => !!c,
  },
];

const CONSULTATION_STEPS: TourStep[] = ([
  {
    id: "guided",
    screen: "doctor",
    target: "dictation",
    title: ({ c }) => (c.guided?.current ? `Guided Session: ${FIELD_LABELS[c.guided.current]}` : "Guided Session"),
    body: () =>
      "The Guided Session asks for one field at a time, and each phrase goes straight into it with no AI call. A known Patient's details are already in, so it starts past them. Speak or type anything, or press “Say it for me”.",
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
  {
    id: "share",
    screen: "doctor",
    target: "share-prescription",
    title: ({ shared }) => (shared ? "Ready to send in WhatsApp" : "Share the Prescription"),
    body: ({ shared }) =>
      shared
        ? "WhatsApp opened with the Prescription filled in. The Clinician presses Send there; the app never sends it itself."
        : "Press Share to send the Prescription to the Patient on WhatsApp: only the Assessment (as the Diagnosis) and Plan, exactly as written. " +
          "Type your own number, or leave it blank and pick a contact in WhatsApp.",
    done: ({ shared }) => !!shared,
  },
  {
    id: "scorecard",
    screen: "doctor",
    card: "scorecard",
    title: () => "What your voice saved",
    body: () => "This Consultation, as it stood at Sign-off.",
    done: () => false,
  },
] satisfies Step<CaseContext>[]).map(caseStep);

export const JOURNEYS: Record<Journey, TourStep[]> = {
  // After the Patient Narration the doctor finishes the Guided Path, Reviews and signs; no Voice Correction.
  patient: [...PATIENT_STEPS, ...CONSULTATION_STEPS.filter((s) => s.id !== "correction")],
  doctor: [...PICK_STEPS, ...CONSULTATION_STEPS],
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

export function startTour(
  journey: Journey,
  start: { consultationId: string; patientId?: string } | { consultationId: null; patientId: string },
  ctx: TourContext,
): TourState {
  return arrive({ journey, ...start, step: 0, doneOnEntry: false }, 0, ctx);
}

/** The page a Tour Step's screen is on. */
export function screenPath(t: Pick<TourState, "consultationId" | "patientId">, screen: TourScreen): string {
  switch (screen) {
    case "list":
      return "/";
    case "patient-page":
      return `/patients/${t.patientId}`;
    case "patient":
      return `/narrate/${t.consultationId}`;
    case "doctor":
      return `/consultations/${t.consultationId}`;
  }
}

/**
 * The Doctor Journey's Consultation, once the Doctor has started the new Case: the open draft for its Patient.
 * Other Journeys know theirs from the start.
 */
export function tourConsultation(t: TourState, consultations: Consultation[]): Consultation | null {
  if (t.consultationId) return consultations.find((c) => c.id === t.consultationId) ?? null;
  return consultations.find((c) => c.patientId === t.patientId && c.status === "draft") ?? null;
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
