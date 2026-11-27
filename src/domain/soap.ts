import { z } from "zod";

/**
 * The SOAP Note: the structured record of one Consultation.
 * Every field is plain text; an empty string means "not covered yet".
 */
export const SoapNoteSchema = z.object({
  patient: z.object({
    name: z.string(),
    age: z.string(),
    sex: z.string(),
  }),
  subjective: z.object({
    chiefComplaint: z.string(),
    historyOfPresentIllness: z.string(),
    pastMedicalHistory: z.string(),
    medications: z.string(),
    allergies: z.string(),
    familyHistory: z.string(),
    personalHistory: z.string(),
    reviewOfSystems: z.string(),
  }),
  objective: z.object({
    vitals: z.string(),
    examination: z.string(),
    investigations: z.string(),
  }),
  assessment: z.object({
    impression: z.string(),
  }),
  plan: z.object({
    plan: z.string(),
  }),
});

export type SoapNote = z.infer<typeof SoapNoteSchema>;

export type SectionKey = "patient" | "subjective" | "objective" | "assessment" | "plan";

/** A field address such as "subjective.allergies". */
export type FieldPath = `${SectionKey}.${string}`;

export const SECTIONS: { key: SectionKey; title: string; letter?: string }[] = [
  { key: "patient", title: "Patient" },
  { key: "subjective", title: "Subjective", letter: "S" },
  { key: "objective", title: "Objective", letter: "O" },
  { key: "assessment", title: "Assessment", letter: "A" },
  { key: "plan", title: "Plan", letter: "P" },
];

export const FIELD_LABELS: Record<string, string> = {
  "patient.name": "Name",
  "patient.age": "Age",
  "patient.sex": "Sex",
  "subjective.chiefComplaint": "Chief complaint",
  "subjective.historyOfPresentIllness": "History of present illness",
  "subjective.pastMedicalHistory": "Past medical history",
  "subjective.medications": "Medications",
  "subjective.allergies": "Allergies",
  "subjective.familyHistory": "Family history",
  "subjective.personalHistory": "Personal history",
  "subjective.reviewOfSystems": "Review of systems",
  "objective.vitals": "Vitals",
  "objective.examination": "Examination",
  "objective.investigations": "Investigations",
  "assessment.impression": "Impression",
  "plan.plan": "Plan",
};

/**
 * One short question per field: used as the Guided Session prompt and as the baseline Gap,
 * so the Clinician sees one wording everywhere.
 */
export const FIELD_QUESTIONS: Record<string, string> = {
  "patient.name": "What is the patient's name?",
  "patient.age": "How old are they?",
  "patient.sex": "Male or female?",
  "subjective.chiefComplaint": "What brings them in?",
  "subjective.historyOfPresentIllness": "How did it start and progress?",
  "subjective.pastMedicalHistory": "Any past medical history?",
  "subjective.medications": "What medications are they taking?",
  "subjective.allergies": "Any known allergies?",
  "subjective.familyHistory": "Any family history?",
  "subjective.personalHistory": "Diet, sleep, appetite, bowel and bladder, habits, work?",
  "subjective.reviewOfSystems": "Anything else on review of systems?",
  "objective.vitals": "BP, pulse, temperature, sats?",
  "objective.examination": "What did the examination show?",
  "objective.investigations": "Any investigation results?",
  "assessment.impression": "What is your assessment?",
  "plan.plan": "What is the plan?",
};

/** Every field address, in display order. */
export const FIELD_PATHS = Object.keys(FIELD_LABELS) as FieldPath[];

export function emptySoapNote(): SoapNote {
  return {
    patient: { name: "", age: "", sex: "" },
    subjective: {
      chiefComplaint: "",
      historyOfPresentIllness: "",
      pastMedicalHistory: "",
      medications: "",
      allergies: "",
      familyHistory: "",
      personalHistory: "",
      reviewOfSystems: "",
    },
    objective: { vitals: "", examination: "", investigations: "" },
    assessment: { impression: "" },
    plan: { plan: "" },
  };
}

/** Every field of a SOAP Note as [path, value] pairs, in display order. */
export function noteFields(note: SoapNote): [FieldPath, string][] {
  const out: [FieldPath, string][] = [];
  for (const { key } of SECTIONS) {
    for (const [field, value] of Object.entries(note[key])) {
      out.push([`${key}.${field}`, value]);
    }
  }
  return out;
}

export function fieldValue(note: SoapNote, path: FieldPath): string {
  const [section, field] = path.split(".") as [SectionKey, string];
  return (note[section] as Record<string, string>)[field] ?? "";
}

/** Paths whose text differs between two SOAP Notes. */
export function changedFields(before: SoapNote, after: SoapNote): FieldPath[] {
  return noteFields(after)
    .filter(([path, value]) => value.trim() !== fieldValue(before, path).trim())
    .map(([path]) => path);
}

export function soapNoteAsText(note: SoapNote): string {
  const lines: string[] = [];
  for (const { key, title } of SECTIONS) {
    lines.push(title.toUpperCase());
    for (const [field, value] of Object.entries(note[key])) {
      const label = FIELD_LABELS[`${key}.${field}`] ?? field;
      lines.push(`  ${label}: ${value.trim() || "—"}`);
    }
    lines.push("");
  }
  return lines.join("\n").trim();
}
