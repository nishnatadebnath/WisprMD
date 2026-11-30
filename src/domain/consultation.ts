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
import { nextField, type GuidedState } from "./guided";

// ---------- Records ----------

/** `pin` unlocks the Patient Screen; DEFAULT_PIN applies until the Clinician sets one. */
export type Clinician = { name: string; role: string; pin?: string };

export const DEFAULT_PIN = "1234";

export type Patient = {
  id: string;
  name: string;
  age: string;
  sex: string;
  /** Optional, for sharing the Prescription on WhatsApp: "+" and country code, e.g. "+919876543210". Never required. */
  phone?: string;
  createdAt: string;
  /** Set when the Patient was created by starting a Consultation, so discarding that Draft removes them too. */
  createdForConsultationId?: string;
};

/** One illness episode for a Patient. Owned by the Doctor who opened it, so other Doctors cannot see its notes. */
export type Case = { id: string; patientId: string; doctorId: string; title: string; createdAt: string };

export type RedFlagStatus = "open" | "addressed" | "dismissed";

export type RedFlag = { key: string; title: string; reason: string; status: RedFlagStatus };

export type Gap = { key: string; question: string; source: "checklist" | "ai" };

/** "patient": from a Patient Narration, not yet confirmed by the Clinician (shown as From Patient). */
export type FieldSource = "parsed" | "ai" | "typed" | "patient";

/** A health problem the AI suggests the Clinician consider. Never part of the SOAP Note unless accepted. */
export type PossibleProblem = { key: string; name: string; because: string; toCheck: string };

/** The fixed list of specialties a Referral Suggestion may name. */
export const SPECIALTIES = [
  "Cardiology",
  "Pulmonology",
  "Gastroenterology",
  "Neurology",
  "Nephrology",
  "Endocrinology",
  "ENT",
  "Ophthalmology",
  "Dermatology",
  "Orthopaedics",
  "Obstetrics & Gynaecology",
  "Paediatrics",
  "Psychiatry",
  "General Surgery",
  "Urology",
  "Oncology",
  "Dentistry",
] as const;
export type Specialty = (typeof SPECIALTIES)[number];

/** How each specialty is written or said ("cardiologist", "ob-gyn"), to spot it in the Plan or a voice command. */
const SPECIALTY_WORDS: Record<Specialty, RegExp> = {
  Cardiology: /\bcardiolog/,
  Pulmonology: /\bpulmonolog/,
  Gastroenterology: /\bgastro(enterolog|\b)/,
  Neurology: /\bneurolog/,
  Nephrology: /\bnephrolog/,
  Endocrinology: /\bendocrinolog/,
  ENT: /\bent\b|\botolaryngolog|\botorhinolaryngolog/,
  Ophthalmology: /\bophthalmolog/,
  Dermatology: /\bdermatolog/,
  Orthopaedics: /\borthop(a)?edic/,
  "Obstetrics & Gynaecology": /\bgyn(a)?ecolog|\bobstetric|\bob ?-? ?gyn/,
  Paediatrics: /\bp(a)?ediatric/,
  Psychiatry: /\bpsychiatr/,
  "General Surgery": /\bsurg(eon|ery|ical)/,
  Urology: /\burolog/,
  Oncology: /\boncolog/,
  Dentistry: /\bdent(ist|al)/,
};

/** A specialty the AI suggests the Clinician refer the Patient to. Never part of the SOAP Note unless accepted. */
export type ReferralSuggestion = { specialty: Specialty; because: string };

export type Narration = {
  /** "patient": the Patient Screen is active; "done": handed back. */
  status: "patient" | "done";
  /** What the Patient said, verbatim: the narration, then any Follow-up answers. */
  transcript: string[];
  /** Follow-up Questions asked after the narration, in English and Hindi. */
  followUps: { en: string; hi: string }[];
  /** Set when the narration described an emergency on the fixed list. */
  urgent?: string;
  /** When the device was first handed to the Patient and when the narration finished (ISO), for Narration Time. */
  startedAt?: string;
  finishedAt?: string;
};

export type Consultation = {
  id: string;
  caseId: string;
  patientId: string;
  /** The Doctor who owns this note. Only they may open, edit and sign it. */
  doctorId: string;
  createdAt: string;
  /** Every Dictation, in the order spoken. The "before". */
  dictations: string[];
  /** For each Dictation, the field a Guided Session put it in (null for free Dictation). */
  dictationFields?: (FieldPath | null)[];
  /** Present once a Guided Session has been switched on for this Consultation. */
  guided?: GuidedState;
  /** Present once the Consultation was handed to the Patient for a Patient Narration. */
  narration?: Narration;
  /** Suggestions for the Clinician only; cleared from view at Sign-off. */
  possibleProblems?: PossibleProblem[];
  /** Referral Suggestions for the Clinician only; cleared from view at Sign-off. */
  referralSuggestions?: ReferralSuggestion[];
  /** When each Clinician action happened (ISO), for Active Time. Absent on Consultations from before analytics. */
  activity?: string[];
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

/**
 * Every new Consultation starts in a Guided Session; the Clinician can switch it off for free Dictation.
 * A known Patient's details on file start the note, so nobody is asked again for them.
 */
export function newConsultation(
  ids: { id: string; caseId: string; patientId: string; doctorId: string },
  now: string,
  patient?: SoapNote["patient"],
): Consultation {
  const note = { ...emptySoapNote(), ...(patient && { patient }) };
  return {
    ...ids,
    createdAt: now,
    dictations: [],
    guided: { on: true, current: nextField(note, []), skipped: [], history: [] },
    note,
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
const PossibleProblemsSchema = z.array(
  z.object({ key: z.string(), name: z.string(), because: z.string(), toCheck: z.string() }),
);

const ReferralsSchema = z.array(z.object({ specialty: z.enum(SPECIALTIES), because: z.string() }));

export const ReviewResultSchema = z.object({
  gaps: GapsSchema,
  redFlags: RedFlagsSchema,
  possibleProblems: PossibleProblemsSchema,
  referrals: ReferralsSchema,
});

/** What the AI returns for a Patient Narration: only the Patient details and the Subjective section. */
export const NarrationResultSchema = z.object({
  patient: SoapNoteSchema.shape.patient,
  subjective: SoapNoteSchema.shape.subjective,
  /** The Patient's own short words for the chief complaint, as said. */
  chiefComplaintQuote: z.string(),
  followUpQuestions: z.array(z.object({ en: z.string(), hi: z.string() })),
  urgent: z.object({ isUrgent: z.boolean(), reason: z.string() }),
  redFlags: RedFlagsSchema,
  possibleProblems: PossibleProblemsSchema,
  referrals: ReferralsSchema,
});
export type NarrationResult = z.infer<typeof NarrationResultSchema>;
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
    possibleProblems: result.possibleProblems.slice(0, 5),
    referralSuggestions: toReferrals(result.referrals),
    reviewedNote: JSON.stringify(reviewedNote),
    aiCalls: c.aiCalls + 1,
  };
}

// ---------- Patient Narration ----------

export function startNarration(c: Consultation, now?: string): Consultation {
  assertDraft(c);
  const n = c.narration;
  return {
    ...c,
    narration: { status: "patient", transcript: n?.transcript ?? [], followUps: n?.followUps ?? [], urgent: n?.urgent, startedAt: n?.startedAt ?? now },
  };
}

/**
 * Folds the AI's structuring of a Patient Narration into the Consultation. Only the Patient details and
 * the Subjective section are taken (the AI never touches Objective, Assessment or Plan), and every field it
 * changes is marked From Patient until the Clinician confirms it.
 */
export function applyNarrationResult(c: Consultation, said: string, result: NarrationResult, askFollowUps: boolean): Consultation {
  assertDraft(c);
  const quote = result.chiefComplaintQuote.trim().replace(/^["“]|["”]$/g, "");
  const cc = result.subjective.chiefComplaint.trim();
  const subjective = { ...result.subjective, chiefComplaint: cc && quote && !cc.includes(quote) ? `${cc} (“${quote}”)` : cc };
  const note: SoapNote = { ...c.note, patient: result.patient, subjective };
  const fieldSources = { ...c.fieldSources };
  for (const path of changedFields(c.note, note)) fieldSources[path] = "patient";
  const prior = c.narration ?? { status: "patient" as const, transcript: [], followUps: [] };
  return {
    ...c,
    note,
    fieldSources,
    redFlags: mergeRedFlags(c.redFlags, result.redFlags),
    possibleProblems: result.possibleProblems.slice(0, 5),
    referralSuggestions: toReferrals(result.referrals),
    lastChanged: changedFields(c.note, note),
    aiCalls: c.aiCalls + 1,
    narration: {
      ...prior,
      transcript: [...prior.transcript, said],
      followUps: askFollowUps ? result.followUpQuestions.slice(0, 3) : prior.followUps,
      urgent: prior.urgent ?? (result.urgent.isUrgent ? result.urgent.reason || "Urgent symptoms described" : undefined),
    },
  };
}

/** Hands the device back. A running Guided Session moves on past the fields the Patient Narration filled. */
export function finishNarration(c: Consultation, now?: string): Consultation {
  if (!c.narration) return c;
  const guided = c.guided?.on ? { ...c.guided, current: nextField(c.note, c.guided.skipped) } : c.guided;
  return { ...c, guided, narration: { ...c.narration, status: "done", finishedAt: c.narration.finishedAt ?? now } };
}

/** The Clinician accepts a Possible Problem: it is added to the Assessment as their own. */
export function acceptProblem(c: Consultation, key: string): Consultation {
  assertDraft(c);
  const problem = c.possibleProblems?.find((p) => p.key === key);
  if (!problem) return c;
  const current = c.note.assessment.impression.trim();
  if (current.toLowerCase().includes(problem.name.toLowerCase())) return c;
  const impression = current ? `${current.replace(/[.;,]\s*$/, "")}; ${problem.name}` : problem.name;
  return {
    ...c,
    note: { ...c.note, assessment: { impression } },
    fieldSources: { ...c.fieldSources, "assessment.impression": "typed" },
    lastChanged: ["assessment.impression"],
  };
}

// ---------- Referral Suggestions ----------

/** At most two, one per specialty: more turns into a list of every specialist. */
function toReferrals(referrals: ReferralSuggestion[]): ReferralSuggestion[] {
  const out: ReferralSuggestion[] = [];
  for (const r of referrals) {
    if (out.length < 2 && !out.some((o) => o.specialty === r.specialty)) out.push({ specialty: r.specialty, because: r.because.trim() });
  }
  return out;
}

/**
 * Where a word alone is too broad to mean a referral in the Plan ("dressing change after surgery"),
 * the Plan needs referral wording instead.
 */
const PLAN_REFERRAL_WORDS: Partial<Record<Specialty, RegExp>> = {
  "General Surgery": /\bgeneral surg|\bsurgeon|\bsurgical (review|opinion|referral|consult|opd|clinic)/,
};

function mentions(text: string, specialty: Specialty): boolean {
  return SPECIALTY_WORDS[specialty].test(text.toLowerCase());
}

/** True when the Plan already refers the Patient to this specialty. */
function planRefersTo(plan: string, specialty: Specialty): boolean {
  return (PLAN_REFERRAL_WORDS[specialty] ?? SPECIALTY_WORDS[specialty]).test(plan.toLowerCase());
}

/** The Referral Suggestions still worth showing: those whose specialty the Plan does not already mention. */
export function visibleReferrals(c: Consultation): ReferralSuggestion[] {
  if (c.status === "signed") return [];
  return (c.referralSuggestions ?? []).filter((r) => !planRefersTo(c.note.plan.plan, r.specialty));
}

const FILLER = new Set(["a", "an", "the", "and", "department", "dept", "clinic", "opd", "team", "specialist", "general"]);

/**
 * The showing Referral Suggestion a spoken "refer to <target>" names, or null. The target must be the
 * specialty alone ("ent", "a gynaecologist"): "ent for hearing test" is Dictation, so no words are lost.
 */
export function matchReferral(c: Consultation, target: string): ReferralSuggestion | null {
  const words = target.toLowerCase().split(/\s+/).filter(Boolean);
  for (const r of visibleReferrals(c)) {
    const said = words.filter((w) => !FILLER.has(w));
    if (said.length > 0 && said.every((w) => w === "&" || mentions(w, r.specialty))) return r;
  }
  return null;
}

/** The Clinician accepts a Referral Suggestion: one line, with its reason, is added to the Plan as their own. */
export function acceptReferral(c: Consultation, specialty: Specialty): Consultation {
  assertDraft(c);
  const referral = c.referralSuggestions?.find((r) => r.specialty === specialty);
  if (!referral || planRefersTo(c.note.plan.plan, specialty)) return c;
  const line = referral.because ? `Refer to ${specialty}: ${referral.because}` : `Refer to ${specialty}`;
  const current = c.note.plan.plan.trimEnd();
  return {
    ...c,
    note: { ...c.note, plan: { plan: current ? `${current}\n${line}` : line } },
    fieldSources: { ...c.fieldSources, "plan.plan": "typed" },
    lastChanged: ["plan.plan"],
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

/**
 * Sign-off needs a Review of the note as it stands. An edit that changes only whitespace, punctuation
 * or letter case cannot change a Red Flag, so it needs no fresh Review (and no AI call).
 */
export function needsReview(c: Consultation): boolean {
  if (!c.reviewedNote) return true;
  if (c.reviewedNote === JSON.stringify(c.note)) return false;
  return reviewKey(JSON.parse(c.reviewedNote) as SoapNote) !== reviewKey(c.note);
}

function reviewKey(note: SoapNote): string {
  const fields = Object.values(note).flatMap((section) => Object.values(section as Record<string, string>));
  // Only spacing and plain punctuation are ignored: clinical symbols (+ - < > ? / %) still count as a change.
  return JSON.stringify(fields.map((v) => (v ?? "").toLowerCase().replace(/[\s.,;:!"'“”‘’()[\]]+/g, " ").trim()));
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

/** True once anything has been said for this Consultation: a Dictation or a Patient Narration. */
export function hasContent(c: Consultation): boolean {
  return c.dictations.length > 0 || !!c.narration?.transcript.length;
}

// ---------- Sign-off ----------

export function signOffBlocker(c: Consultation): string | null {
  if (c.status === "signed") return "This SOAP Note is already Signed.";
  if (!hasContent(c)) return "Dictate the Consultation before signing off.";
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
  // Possible Problems and Referral Suggestions are dropped from view: the Signed record shows only what the Clinician decided.
  const { pin: _pin, ...signer } = clinician;
  void _pin;
  return { ...c, status: "signed", signedBy: signer, signedAt: now, lastChanged: [], possibleProblems: [], referralSuggestions: [] };
}

function assertDraft(c: Consultation) {
  if (c.status === "signed") throw new Error("A Signed SOAP Note cannot be changed.");
}
