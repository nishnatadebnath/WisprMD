import { z } from "zod";
import { guardLockedTerms, type LockedTerm } from "./memory";
import type { ParseResult } from "./parser";
import {
  changedFields,
  emptySoapNote,
  FIELD_PATHS,
  FIELD_QUESTIONS,
  fieldValue,
  type FieldPath,
  type SoapNote,
  SoapNoteSchema,
} from "./soap";
import type { GuidedState } from "./guided";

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

export type FieldSource = "parsed" | "ai" | "typed";

export type Consultation = {
  id: string;
  caseId: string;
  patientId: string;
  createdAt: string;
  /** Every Dictation, in the order spoken. The "before". */
  dictations: string[];
  /** For each Dictation, the field a Guided Session put it in (null for free Dictation). */
  dictationFields?: (FieldPath | null)[];
  /** Present once a Guided Session has been switched on for this Consultation. */
  guided?: GuidedState;
  note: SoapNote;
  /** Who last wrote each field: the parser (the Clinician's words), the AI, or typing. */
  fieldSources: Partial<Record<FieldPath, FieldSource>>;
  /** Gaps suggested by the AI for this complaint (the checklist is computed, not stored). */
  aiGaps: Gap[];
  dismissedGapKeys: string[];
  redFlags: RedFlag[];
  /** Fields changed by the latest Dictation, for highlighting. */
  lastChanged: FieldPath[];
  /** Fields where the latest AI result would have lost a Locked Term, so the old wording was kept. */
  keptWording: FieldPath[];
  aiCalls: number;
  /** The SOAP Note as it was when last Reviewed (JSON), or null if never Reviewed. */
  reviewedNote: string | null;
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
    fieldSources: {},
    aiGaps: [],
    dismissedGapKeys: [],
    redFlags: [],
    lastChanged: [],
    keptWording: [],
    aiCalls: 0,
    reviewedNote: null,
    status: "draft",
  };
}

// ---------- AI results ----------

const RedFlagsSchema = z.array(
  z.object({ key: z.string(), title: z.string(), reason: z.string(), addressedInNote: z.boolean() }),
);
const GapsSchema = z.array(z.object({ key: z.string(), question: z.string() }));

/** What the AI returns for a Leftover. */
export const LeftoverResultSchema = z.object({
  note: SoapNoteSchema,
  gaps: GapsSchema,
  redFlags: RedFlagsSchema,
  learnedCues: z.array(z.object({ phrase: z.string(), field: z.enum(FIELD_PATHS as [FieldPath, ...FieldPath[]]) })),
  lockedTerms: z.array(z.string()),
});
export type LeftoverResult = z.infer<typeof LeftoverResultSchema>;

/** What the AI returns for a Review. */
export const ReviewResultSchema = z.object({ gaps: GapsSchema, redFlags: RedFlagsSchema });
export type ReviewResult = z.infer<typeof ReviewResultSchema>;

// ---------- Applying a Dictation ----------

/** Records a Dictation and what the local parser placed. */
export function applyParsed(c: Consultation, dictation: string, parsed: ParseResult): Consultation {
  assertDraft(c);
  const fieldSources = { ...c.fieldSources };
  for (const p of parsed.placements) fieldSources[p.path] = "parsed";
  return {
    ...c,
    dictations: [...c.dictations, dictation],
    dictationFields: [...(c.dictationFields ?? c.dictations.map(() => null)), null],
    note: parsed.note,
    fieldSources,
    lastChanged: changedFields(c.note, parsed.note),
    keptWording: [],
  };
}

/**
 * Folds the AI's placement of a Leftover into the Consultation, protecting Locked Terms.
 * `beforeDictation` is the note before this Dictation, so highlighting covers parser and AI changes together.
 */
export function applyLeftoverResult(
  c: Consultation,
  beforeDictation: SoapNote,
  result: LeftoverResult,
  lockedTerms: LockedTerm[],
): Consultation {
  assertDraft(c);
  const guarded = guardLockedTerms(c.note, result.note, lockedTerms);
  const fieldSources = { ...c.fieldSources };
  for (const path of changedFields(c.note, guarded.note)) fieldSources[path] = "ai";
  return {
    ...c,
    note: guarded.note,
    fieldSources,
    aiGaps: toGaps(result.gaps),
    redFlags: mergeRedFlags(c.redFlags, result.redFlags),
    lastChanged: changedFields(beforeDictation, guarded.note),
    keptWording: guarded.kept,
    aiCalls: c.aiCalls + 1,
  };
}

/** Folds a Review into the Consultation. `reviewedNote` is the note that was sent for Review. */
export function applyReview(c: Consultation, reviewedNote: SoapNote, result: ReviewResult): Consultation {
  assertDraft(c);
  return {
    ...c,
    aiGaps: toGaps(result.gaps),
    redFlags: mergeRedFlags(c.redFlags, result.redFlags),
    reviewedNote: JSON.stringify(reviewedNote),
    aiCalls: c.aiCalls + 1,
  };
}

/** A typed edit to one field. */
export function editField(c: Consultation, path: FieldPath, value: string): Consultation {
  assertDraft(c);
  const [section, field] = path.split(".") as [keyof SoapNote, string];
  return {
    ...c,
    note: { ...c.note, [section]: { ...c.note[section], [field]: value } },
    fieldSources: { ...c.fieldSources, [path]: "typed" },
  };
}

/** True when the note has changed since its last Review (or was never Reviewed). */
export function needsReview(c: Consultation): boolean {
  return c.reviewedNote !== JSON.stringify(c.note);
}

function toGaps(gaps: { key: string; question: string }[]): Gap[] {
  return gaps.map((g) => ({ key: `ai:${g.key}`, question: g.question, source: "ai" as const }));
}

function mergeRedFlags(current: RedFlag[], incomingFlags: LeftoverResult["redFlags"]): RedFlag[] {
  const remaining = [...current];
  const redFlags: RedFlag[] = [];
  for (const incoming of incomingFlags) {
    // The AI may rename a key between calls; the same title is the same Red Flag.
    const i = remaining.findIndex((f) => f.key === incoming.key || sameTitle(f.title, incoming.title));
    const prior = i >= 0 ? remaining.splice(i, 1)[0] : undefined;
    if (redFlags.some((f) => f.key === (prior?.key ?? incoming.key))) continue;
    const status: RedFlagStatus =
      prior?.status === "dismissed" ? "dismissed" : incoming.addressedInNote ? "addressed" : "open";
    redFlags.push({ key: prior?.key ?? incoming.key, title: incoming.title, reason: incoming.reason, status });
  }
  // A Red Flag the AI no longer reports is kept: safety items are never dropped silently.
  return [...redFlags, ...remaining];
}

function sameTitle(a: string, b: string): boolean {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return norm(a) === norm(b);
}

// ---------- Gaps ----------

const CHECKLIST: { path: FieldPath; question: string }[] = (
  [
    "subjective.chiefComplaint",
    "subjective.historyOfPresentIllness",
    "subjective.pastMedicalHistory",
    "subjective.medications",
    "subjective.allergies",
    "objective.vitals",
    "objective.examination",
    "assessment.impression",
    "plan.plan",
  ] as FieldPath[]
).map((path) => ({ path, question: FIELD_QUESTIONS[path] }));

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

/** Sign-off also requires a Review of the note exactly as it stands. */
export function signOff(c: Consultation, clinician: Clinician, now: string): Consultation {
  const blocker = signOffBlocker(c) ?? (needsReview(c) ? "The SOAP Note needs its Review before Sign-off." : null);
  if (blocker) throw new Error(blocker);
  return { ...c, status: "signed", signedBy: clinician, signedAt: now, lastChanged: [] };
}

function assertDraft(c: Consultation) {
  if (c.status === "signed") throw new Error("A Signed SOAP Note cannot be changed.");
}
