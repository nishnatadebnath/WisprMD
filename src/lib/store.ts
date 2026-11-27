"use client";

import { useSyncExternalStore } from "react";
import { newConsultation, type Case, type Clinician, type Consultation, type Patient } from "@/domain/consultation";
import type { AnalyticsSettings } from "@/domain/analytics";
import { emptyMemory, type Memory } from "@/domain/memory";
import type { SoapNote } from "@/domain/soap";

/** All WisprMD data lives in this browser only (synthetic data, single Clinician). */
export type State = {
  version: 3;
  clinician: Clinician;
  /** The Clinician's Learned Cues and Locked Terms, shared across every Consultation. */
  memory: Memory;
  /** Typing speed and the demo-data switch for the Analytics page (defaults when absent). */
  analytics?: AnalyticsSettings;
  patients: Patient[];
  cases: Case[];
  consultations: Consultation[];
};

const KEY = "wisprmd:v1";
const listeners = new Set<() => void>();
let cache: State | null = null;

function load(): State {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as State | V2State | V1State;
      if (parsed.version === 3) return (cache = parsed);
      if (parsed.version === 1 || parsed.version === 2) {
        cache = migrateV2(parsed.version === 1 ? migrateV1(parsed) : parsed);
        localStorage.setItem(KEY, JSON.stringify(cache));
        return cache;
      }
    }
  } catch {
    // Corrupt storage: fall back to seed data.
  }
  cache = seed();
  localStorage.setItem(KEY, JSON.stringify(cache));
  return cache;
}

function save(next: State) {
  cache = next;
  localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

export function update(fn: (s: State) => State) {
  save(fn(load()));
}

export function useStore(): State | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      const onStorage = (e: StorageEvent) => {
        if (e.key === KEY) {
          cache = null;
          l();
        }
      };
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(l);
        window.removeEventListener("storage", onStorage);
      };
    },
    load,
    () => null,
  );
}

/** The current state, read outside React (e.g. after an await). */
export function getState(): State {
  return load();
}

export function getConsultation(consultationId: string): Consultation | undefined {
  return load().consultations.find((c) => c.id === consultationId);
}

export function resetDemoData() {
  save(seed());
}

const id = () => crypto.randomUUID();
const now = () => new Date().toISOString();

/** Starts a new Case and its first Consultation. With no Patient, a new one is created and filled in from the Dictation. */
export function startConsultation(patientId?: string): string {
  const s = load();
  const consultationId = id();
  const existing = patientId ? s.patients.find((p) => p.id === patientId) : undefined;
  if (patientId && !existing) throw new Error("Patient not found.");
  const patient: Patient = existing ?? {
    id: id(),
    name: "",
    age: "",
    sex: "",
    createdAt: now(),
    createdForConsultationId: consultationId,
  };
  const kase: Case = { id: id(), patientId: patient.id, title: "", createdAt: now() };
  const consultation = newConsultation({ id: consultationId, caseId: kase.id, patientId: patient.id }, now());
  save({
    ...s,
    patients: existing ? s.patients : [patient, ...s.patients],
    cases: [kase, ...s.cases],
    consultations: [consultation, ...s.consultations],
  });
  return consultation.id;
}

/** Replaces a Consultation and keeps its Patient's details and Case title in step with the SOAP Note. */
export function saveConsultation(next: Consultation) {
  update((s) => ({
    ...s,
    consultations: s.consultations.map((c) => (c.id === next.id ? next : c)),
    patients: s.patients.map((p) => (p.id === next.patientId ? withDemographics(p, next.note) : p)),
    cases: s.cases.map((k) =>
      k.id === next.caseId && next.note.subjective.chiefComplaint.trim()
        ? { ...k, title: caseTitle(next.note.subjective.chiefComplaint) }
        : k,
    ),
  }));
}

/** The chief complaint without the Patient's quoted words, which would make titles too long. */
function caseTitle(chiefComplaint: string): string {
  return chiefComplaint.replace(/\s*\(“[^”]*”\)\s*$/, "").trim();
}

function withDemographics(p: Patient, note: SoapNote): Patient {
  return {
    ...p,
    name: note.patient.name.trim() || p.name,
    age: note.patient.age.trim() || p.age,
    sex: note.patient.sex.trim() || p.sex,
  };
}

// ---------- Memory: only ever added to by the app; only the Clinician removes entries ----------

export function setMemory(memory: Memory) {
  update((s) => ({ ...s, memory }));
}

export function removeLearnedCue(phrase: string) {
  update((s) => ({ ...s, memory: { ...s.memory, learnedCues: s.memory.learnedCues.filter((c) => c.phrase !== phrase) } }));
}

export function removeLockedTerm(term: string) {
  update((s) => ({ ...s, memory: { ...s.memory, lockedTerms: s.memory.lockedTerms.filter((t) => t.term !== term) } }));
}

export function setAnalyticsSettings(analytics: AnalyticsSettings) {
  update((s) => ({ ...s, analytics }));
}

export function setClinician(clinician: Clinician) {
  update((s) => ({ ...s, clinician }));
}

export function deleteConsultation(consultationId: string) {
  update((s) => {
    const c = s.consultations.find((x) => x.id === consultationId);
    if (!c || c.status === "signed") return s;
    const consultations = s.consultations.filter((x) => x.id !== consultationId);
    const caseEmpty = !consultations.some((x) => x.caseId === c.caseId);
    const cases = caseEmpty ? s.cases.filter((k) => k.id !== c.caseId) : s.cases;
    const patientEmpty = !cases.some((k) => k.patientId === c.patientId);
    const patient = s.patients.find((p) => p.id === c.patientId);
    // A Patient created just for this Draft goes with it.
    const createdHere = patient?.createdForConsultationId === c.id;
    const patients = patientEmpty && createdHere ? s.patients.filter((p) => p.id !== c.patientId) : s.patients;
    return { ...s, consultations, cases, patients };
  });
}

// ---------- Migration ----------

type V1State = Omit<State, "version" | "memory" | "consultations"> & {
  version: 1;
  consultations: (Omit<Consultation, "fieldSources" | "keptWording" | "aiCalls" | "reviewedNote"> & Partial<Consultation>)[];
};

type V2State = Omit<State, "version"> & { version: 2 };

/** v3 renamed Social history to Personal history. */
function migrateV2(old: V2State): State {
  const rename = (note: SoapNote): SoapNote => {
    const { socialHistory, ...subjective } = note.subjective as SoapNote["subjective"] & { socialHistory?: string };
    return { ...note, subjective: { ...subjective, personalHistory: subjective.personalHistory ?? socialHistory ?? "" } };
  };
  const learnedCues = old.memory.learnedCues.map((q) =>
    (q.field as string) === "subjective.socialHistory" ? { ...q, field: "subjective.personalHistory" as const } : q,
  );
  return {
    ...old,
    version: 3,
    memory: { ...old.memory, learnedCues },
    consultations: old.consultations.map((c) => {
      const sources = { ...c.fieldSources } as Record<string, unknown>;
      if (sources["subjective.socialHistory"]) sources["subjective.personalHistory"] = sources["subjective.socialHistory"];
      delete sources["subjective.socialHistory"];
      return { ...c, note: rename(c.note), fieldSources: sources as Consultation["fieldSources"] };
    }),
  };
}

function migrateV1(old: V1State): V2State {
  return {
    ...old,
    version: 2,
    memory: emptyMemory(),
    consultations: old.consultations.map((c) => ({
      ...c,
      fieldSources: c.fieldSources ?? {},
      keptWording: c.keptWording ?? [],
      aiCalls: c.aiCalls ?? c.dictations.length,
      reviewedNote: c.reviewedNote ?? null,
    })),
  };
}

// ---------- Seed (synthetic) ----------

function seed(): State {
  const t = (daysAgo: number) => new Date(Date.now() - daysAgo * 86400000).toISOString();
  const anita: Patient = { id: "p-anita", name: "Anita Rao", age: "34", sex: "Female", createdAt: t(40) };
  const vikram: Patient = { id: "p-vikram", name: "Vikram Singh", age: "61", sex: "Male", createdAt: t(12) };
  const meera: Patient = { id: "p-meera", name: "Meera Iyer", age: "45", sex: "Female", createdAt: t(3) };
  const clinician: Clinician = { name: "Dr. Demo Clinician", role: "General Physician" };

  const asthmaCase: Case = { id: "k-anita-asthma", patientId: anita.id, title: "Wheeze and cough at night", createdAt: t(40) };
  const asthma: Consultation = {
    ...newConsultation({ id: "c-anita-1", caseId: asthmaCase.id, patientId: anita.id }, t(40)),
    dictations: [
      "Anita Rao, 34 female, two weeks of cough and wheeze, worse at night and with cold air. Uses no inhalers. No allergies to medicines, dust triggers sneezing. Chest has scattered wheeze, sats 97, peak flow 320. Likely mild persistent asthma. Start budesonide-formoterol inhaler, inhaler technique taught, review in four weeks.",
    ],
    note: {
      patient: { name: "Anita Rao", age: "34", sex: "Female" },
      subjective: {
        chiefComplaint: "Cough and wheeze at night",
        historyOfPresentIllness: "2 weeks of cough and wheeze, worse at night and with cold air.",
        pastMedicalHistory: "",
        medications: "None; no inhalers.",
        allergies: "NKDA. Dust triggers sneezing.",
        familyHistory: "",
        personalHistory: "",
        reviewOfSystems: "",
      },
      objective: { vitals: "SpO2 97%. Peak flow 320 L/min.", examination: "Scattered expiratory wheeze bilaterally.", investigations: "" },
      assessment: { impression: "Likely mild persistent asthma." },
      plan: { plan: "Start budesonide-formoterol inhaler. Inhaler technique taught. Review in 4 weeks." },
    },
    status: "signed",
    signedBy: clinician,
    signedAt: t(40),
  };

  const bpCase: Case = { id: "k-vikram-bp", patientId: vikram.id, title: "Headaches, raised blood pressure", createdAt: t(12) };
  const bp: Consultation = {
    ...newConsultation({ id: "c-vikram-1", caseId: bpCase.id, patientId: vikram.id }, t(12)),
    dictations: [
      "Vikram Singh, 61 male, morning headaches for a month. BP today 162 over 98, repeat 158 over 96. On no medicines, no allergies. Ex-smoker. Fundi normal. Impression stage 2 hypertension. Start amlodipine 5 mg, home BP diary, kidney function and lipids, review in two weeks.",
    ],
    note: {
      patient: { name: "Vikram Singh", age: "61", sex: "Male" },
      subjective: {
        chiefComplaint: "Morning headaches",
        historyOfPresentIllness: "1 month of morning headaches.",
        pastMedicalHistory: "",
        medications: "None.",
        allergies: "NKDA.",
        familyHistory: "",
        personalHistory: "Ex-smoker.",
        reviewOfSystems: "",
      },
      objective: { vitals: "BP 162/98, repeat 158/96.", examination: "Fundi normal.", investigations: "" },
      assessment: { impression: "Stage 2 hypertension." },
      plan: { plan: "Start amlodipine 5 mg OD. Home BP diary. RFT and lipid profile. Review in 2 weeks." },
    },
    status: "signed",
    signedBy: clinician,
    signedAt: t(12),
  };

  return {
    version: 3,
    clinician,
    memory: emptyMemory(),
    patients: [meera, vikram, anita],
    cases: [bpCase, asthmaCase],
    consultations: [bp, asthma],
  };
}
