import { z } from "zod";
import { changedFields, emptySoapNote, fieldValue, type FieldPath, type SoapNote, SoapNoteSchema } from "./soap";

// ---------- Records ----------

export type Clinician = { name: string; role: string };

export type Patient = {
  id: string;
  name: string;
  age: string;
  sex: string;
  createdAt: string;
  /** Set when the Patient was created by starting a Consultation, so discarding that Draft removes them too. */
  createdForConsultationId?: string;
};

/** One illness episode for a Patient. */
export type Case = { id: string; patientId: string; title: string; createdAt: string };

export type RedFlagStatus = "open" | "addressed" | "dismissed";

export type RedFlag = { key: string; title: string; reason: string; status: RedFlagStatus };

export type Gap = { key: string; question: string; source: "checklist" | "ai" };

export type Consultation = {
  id: string;
  caseId: string;
  patientId: string;
  createdAt: string;
  /** Every Dictation, in the order spoken. The "before". */
  dictations: string[];
  note: SoapNote;
  /** Gaps suggested by the AI for this complaint (the checklist is computed, not stored). */
  aiGaps: Gap[];
  dismissedGapKeys: string[];
  redFlags: RedFlag[];
  /** Fields changed by the latest Dictation, for highlighting. */
  lastChanged: FieldPath[];
  lastIntent: DictationIntent | null;
  status: "draft" | "signed";
  signedBy?: Clinician;
  signedAt?: string;
};

export function newConsultation(ids: { id: string; caseId: string; patientId: string }, now: string): Consultation {
  return {
    ...ids,
    createdAt: now,
    dictations: [],
    note: emptySoapNote(),
    aiGaps: [],
    dismissedGapKeys: [],
    redFlags: [],
    lastChanged: [],
    lastIntent: null,
    status: "draft",
  };
}

// ---------- The single AI call's result ----------

export const DictationIntentSchema = z.enum(["new_information", "correction", "mixed"]);
export type DictationIntent = z.infer<typeof DictationIntentSchema>;

export const DictationResultSchema = z.object({
  intent: DictationIntentSchema,
  note: SoapNoteSchema,
  gaps: z.array(z.object({ key: z.string(), question: z.string() })),
  redFlags: z.array(
    z.object({
      key: z.string(),
      title: z.string(),
      reason: z.string(),
      addressedInNote: z.boolean(),
    }),
  ),
});
export type DictationResult = z.infer<typeof DictationResultSchema>;

/** Folds one Dictation's AI result into a Draft Consultation. */
export function applyDictationResult(c: Consultation, dictation: string, result: DictationResult): Consultation {
  if (c.status === "signed") throw new Error("A Signed SOAP Note cannot be changed.");

  const byKey = new Map(c.redFlags.map((f) => [f.key, f]));
  const redFlags: RedFlag[] = [];
  for (const incoming of result.redFlags) {
    const prior = byKey.get(incoming.key);
    byKey.delete(incoming.key);
    const status: RedFlagStatus =
      prior?.status === "dismissed" ? "dismissed" : incoming.addressedInNote ? "addressed" : "open";
    redFlags.push({ key: incoming.key, title: incoming.title, reason: incoming.reason, status });
  }
  // A Red Flag the AI no longer reports is kept: safety items are never dropped silently.
  redFlags.push(...byKey.values());

  return {
    ...c,
    dictations: [...c.dictations, dictation],
    note: result.note,
    aiGaps: result.gaps.map((g) => ({ key: `ai:${g.key}`, question: g.question, source: "ai" as const })),
    redFlags,
    lastChanged: changedFields(c.note, result.note),
    lastIntent: result.intent,
  };
}

// ---------- Gaps ----------

const CHECKLIST: { path: FieldPath; question: string }[] = [
  { path: "subjective.chiefComplaint", question: "What is the chief complaint?" },
  { path: "subjective.historyOfPresentIllness", question: "When did it start, and how has it progressed?" },
  { path: "subjective.pastMedicalHistory", question: "Any past medical history?" },
  { path: "subjective.medications", question: "What medications is the patient taking?" },
  { path: "subjective.allergies", question: "Any known allergies?" },
  { path: "objective.vitals", question: "What are the vitals?" },
  { path: "objective.examination", question: "What did the examination show?" },
  { path: "assessment.impression", question: "What is your assessment?" },
  { path: "plan.plan", question: "What is the plan?" },
];

/** The Gaps still open on a Consultation: the baseline checklist plus the AI's, minus dismissed ones. */
export function openGaps(c: Consultation): Gap[] {
  const checklist: Gap[] = CHECKLIST.filter(({ path }) => !fieldValue(c.note, path).trim()).map(
    ({ path, question }) => ({ key: `field:${path}`, question, source: "checklist" }),
  );
  return [...checklist, ...c.aiGaps].filter((g) => !c.dismissedGapKeys.includes(g.key));
}

export function dismissGap(c: Consultation, key: string): Consultation {
  assertDraft(c);
  return c.dismissedGapKeys.includes(key) ? c : { ...c, dismissedGapKeys: [...c.dismissedGapKeys, key] };
}

// ---------- Red Flags ----------

export function dismissRedFlag(c: Consultation, key: string): Consultation {
  assertDraft(c);
  return {
    ...c,
    redFlags: c.redFlags.map((f) => (f.key === key && f.status === "open" ? { ...f, status: "dismissed" } : f)),
  };
}

// ---------- Sign-off ----------

export function signOffBlocker(c: Consultation): string | null {
  if (c.status === "signed") return "This SOAP Note is already Signed.";
  if (c.dictations.length === 0) return "Dictate the Consultation before signing off.";
  const open = c.redFlags.filter((f) => f.status === "open");
  if (open.length > 0) {
    return `Acknowledge ${open.length === 1 ? "the Red Flag" : `${open.length} Red Flags`} first: ${open
      .map((f) => f.title)
      .join(", ")}.`;
  }
  return null;
}

export function signOff(c: Consultation, clinician: Clinician, now: string): Consultation {
  const blocker = signOffBlocker(c);
  if (blocker) throw new Error(blocker);
  return { ...c, status: "signed", signedBy: clinician, signedAt: now, lastChanged: [] };
}

function assertDraft(c: Consultation) {
  if (c.status === "signed") throw new Error("A Signed SOAP Note cannot be changed.");
}
