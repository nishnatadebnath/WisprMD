"use client";

import { useSyncExternalStore } from "react";
import { newConsultation, type Case, type Clinician, type Consultation, type Patient } from "@/domain/consultation";
import type { AnalyticsSettings } from "@/domain/analytics";
import { emptyMemory, type Memory } from "@/domain/memory";
import type { Role } from "@/domain/roles";
import { defaultUser, signerOf, type User, type UserStatus } from "@/domain/user";
import type { SoapNote } from "@/domain/soap";

/**
 * All WisprMD data lives in this browser only (synthetic data, one clinic).
 * Authentication is a demo mock: users and sessions are part of this state, not a server.
 */
export type State = {
  version: 4;
  users: User[];
  /** The signed-in User's id, or null on the login screen. */
  session: string | null;
  /** Learned Cues and Locked Terms per Doctor, so two Doctors never share a parser memory. */
  memories: Record<string, Memory>;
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
      const parsed = JSON.parse(raw) as State | V3State | V2State | V1State;
      if (parsed.version === 4) return (cache = parsed);
      if (parsed.version === 3) {
        cache = migrateV3(parsed);
      } else if (parsed.version === 1 || parsed.version === 2) {
        cache = migrateV3(migrateV2(parsed.version === 1 ? migrateV1(parsed) : parsed));
      }
      if (cache) {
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

// ---------- Demo authentication ----------

export function currentUser(state: State): User | null {
  return state.users.find((u) => u.id === state.session && u.status === "active") ?? null;
}

/** The signed-in User, or null while prerendering or on the login screen. */
export function useCurrentUser(): User | null {
  const state = useStore();
  return state ? currentUser(state) : null;
}

/** Returns an error message, or null on success. */
export function login(email: string, password: string): string | null {
  const state = load();
  const user = state.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (!user || user.password !== password) return "Email or password is incorrect.";
  if (user.status !== "active") return "This account is deactivated. Ask an Admin to reactivate it.";
  save({ ...state, session: user.id });
  return null;
}

export function logout() {
  save({ ...load(), session: null });
}

export function updateUser(userId: string, patch: Partial<Pick<User, "name" | "title" | "pin">>) {
  update((s) => ({
    ...s,
    users: s.users.map((u) => (u.id === userId ? { ...u, ...patch } : u)),
  }));
}

export type AddUserResult = { ok: true; user: User } | { ok: false; error: string };

/** Admin-only in the UI. The demo keeps Admin as a single default account. */
export function addUser(input: { name: string; email: string; password: string; role: Role; title: string }): AddUserResult {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const title = input.title.trim();
  if (!name) return { ok: false, error: "Enter a name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Enter a valid email address." };
  if (input.password.length < 6) return { ok: false, error: "Use a password of at least 6 characters." };
  if (input.role === "admin") return { ok: false, error: "The demo keeps Admin separate. Add a Doctor or Staff member." };
  const state = load();
  if (state.users.some((u) => u.email.toLowerCase() === email)) return { ok: false, error: "That email is already in use." };
  const user: User = {
    id: id(),
    name,
    email,
    password: input.password,
    role: input.role,
    title: title || (input.role === "doctor" ? "Doctor" : "Staff"),
    status: "active",
  };
  const memories = input.role === "doctor" ? { ...state.memories, [user.id]: emptyMemory() } : state.memories;
  save({ ...state, users: [...state.users, user], memories });
  return { ok: true, user };
}

function activeAdmins(state: State): number {
  return state.users.filter((u) => u.role === "admin" && u.status === "active").length;
}

/** Returns an error message, or null on success. */
export function updateUserRole(userId: string, role: Role): string | null {
  const state = load();
  const target = state.users.find((u) => u.id === userId);
  if (!target) return "User not found.";
  if (userId === state.session) return "You cannot change your own role.";
  if (role === "admin") return "The demo keeps Admin separate. Assign Doctor or Staff.";
  if (target.role === "admin" && activeAdmins(state) <= 1) return "Keep at least one active Admin.";
  const memories = role === "doctor" && !state.memories[userId] ? { ...state.memories, [userId]: emptyMemory() } : state.memories;
  save({ ...state, users: state.users.map((u) => (u.id === userId ? { ...u, role } : u)), memories });
  return null;
}

/** Returns an error message, or null on success. */
export function setUserStatus(userId: string, status: UserStatus): string | null {
  const state = load();
  const target = state.users.find((u) => u.id === userId);
  if (!target) return "User not found.";
  if (userId === state.session) return "You cannot deactivate your own account.";
  if (status === "inactive" && target.role === "admin" && activeAdmins(state) <= 1) return "Keep at least one active Admin.";
  save({ ...state, users: state.users.map((u) => (u.id === userId ? { ...u, status } : u)) });
  return null;
}

// ---------- Memory: per Doctor, only ever added to by the app ----------

export function getMemory(state: State, userId: string): Memory {
  return state.memories[userId] ?? emptyMemory();
}

export function setMemory(userId: string, memory: Memory) {
  update((s) => ({ ...s, memories: { ...s.memories, [userId]: memory } }));
}

export function removeLearnedCue(userId: string, phrase: string) {
  update((s) => {
    const memory = getMemory(s, userId);
    return { ...s, memories: { ...s.memories, [userId]: { ...memory, learnedCues: memory.learnedCues.filter((c) => c.phrase !== phrase) } } };
  });
}

export function removeLockedTerm(userId: string, term: string) {
  update((s) => {
    const memory = getMemory(s, userId);
    return { ...s, memories: { ...s.memories, [userId]: { ...memory, lockedTerms: memory.lockedTerms.filter((t) => t.term !== term) } } };
  });
}

export function setAnalyticsSettings(analytics: AnalyticsSettings) {
  update((s) => ({ ...s, analytics }));
}

// ---------- Patients and Consultations ----------

/** Registers a Patient without starting a Consultation. Staff can do only this. */
export function registerPatient(input: { name: string; age: string; sex: string }): string {
  const state = load();
  const patient: Patient = {
    id: id(),
    name: input.name.trim(),
    age: input.age.trim(),
    sex: input.sex,
    createdAt: now(),
  };
  save({ ...state, patients: [patient, ...state.patients] });
  return patient.id;
}

/** Saves or clears a Patient's optional phone number, already checked with `readPhone`. */
export function setPatientPhone(patientId: string, phone: string | null) {
  update((s) => ({
    ...s,
    patients: s.patients.map((p) => (p.id === patientId ? { ...p, phone: phone ?? undefined } : p)),
  }));
}

/** Starts a new Case and its first Consultation for a Doctor. With no Patient, a new one is created. */
export function startConsultation(patientId?: string, doctorId?: string): string {
  const s = load();
  const doctor = doctorId ? s.users.find((u) => u.id === doctorId && u.role === "doctor" && u.status === "active") : undefined;
  if (!doctor) throw new Error("Only a Doctor can start a Consultation.");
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
  const kase: Case = { id: id(), patientId: patient.id, doctorId: doctor.id, title: "", createdAt: now() };
  const consultation = newConsultation(
    { id: consultationId, caseId: kase.id, patientId: patient.id, doctorId: doctor.id },
    now(),
    { name: patient.name, age: patient.age, sex: patient.sex },
  );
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

type LegacyConsultation = Omit<Consultation, "doctorId"> & { doctorId?: string };
type LegacyCase = Omit<Case, "doctorId"> & { doctorId?: string };

type V3State = {
  version: 3;
  clinician: Clinician;
  memory: Memory;
  analytics?: AnalyticsSettings;
  patients: Patient[];
  cases: LegacyCase[];
  consultations: LegacyConsultation[];
};

type V2State = Omit<V3State, "version"> & { version: 2 };

type V1State = Omit<V2State, "version" | "memory" | "consultations"> & {
  version: 1;
  consultations: (Omit<LegacyConsultation, "fieldSources" | "keptWording" | "aiCalls" | "reviewedNote"> & Partial<LegacyConsultation>)[];
};

/** v3 renamed Social history to Personal history. */
function migrateV2(old: V2State): V3State {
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

/** v4 adds Users, a session and per-Doctor Memory; old notes belong to the default Doctor. */
function migrateV3(old: V3State): State {
  const baseDoctor = defaultUser("doctor");
  const doctor: User = {
    ...baseDoctor,
    name: old.clinician?.name?.trim() || baseDoctor.name,
    title: old.clinician?.role?.trim() || baseDoctor.title,
    pin: old.clinician?.pin || baseDoctor.pin,
  };
  return {
    version: 4,
    users: [defaultUser("admin"), doctor, defaultUser("staff")],
    session: null,
    memories: { [doctor.id]: old.memory ?? emptyMemory() },
    analytics: old.analytics,
    patients: old.patients,
    cases: old.cases.map((k) => ({ ...k, doctorId: k.doctorId ?? doctor.id })),
    consultations: old.consultations.map((c) => ({ ...c, doctorId: c.doctorId ?? doctor.id })),
  };
}

// ---------- Seed (synthetic) ----------

function seed(): State {
  const t = (daysAgo: number) => new Date(Date.now() - daysAgo * 86400000).toISOString();
  const admin = defaultUser("admin");
  const doctor = defaultUser("doctor");
  const staff = defaultUser("staff");
  const anita: Patient = { id: "p-anita", name: "Anita Rao", age: "34", sex: "Female", createdAt: t(40) };
  const vikram: Patient = { id: "p-vikram", name: "Vikram Singh", age: "61", sex: "Male", createdAt: t(12) };
  const meera: Patient = { id: "p-meera", name: "Meera Iyer", age: "45", sex: "Female", createdAt: t(3) };

  const asthmaCase: Case = { id: "k-anita-asthma", patientId: anita.id, doctorId: doctor.id, title: "Wheeze and cough at night", createdAt: t(40) };
  const asthma: Consultation = {
    ...newConsultation({ id: "c-anita-1", caseId: asthmaCase.id, patientId: anita.id, doctorId: doctor.id }, t(40)),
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
    signedBy: signerOf(doctor),
    signedAt: t(40),
  };

  const bpCase: Case = { id: "k-vikram-bp", patientId: vikram.id, doctorId: doctor.id, title: "Headaches, raised blood pressure", createdAt: t(12) };
  const bp: Consultation = {
    ...newConsultation({ id: "c-vikram-1", caseId: bpCase.id, patientId: vikram.id, doctorId: doctor.id }, t(12)),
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
    signedBy: signerOf(doctor),
    signedAt: t(12),
  };

  return {
    version: 4,
    users: [admin, doctor, staff],
    session: null,
    memories: { [doctor.id]: emptyMemory() },
    patients: [meera, vikram, anita],
    cases: [bpCase, asthmaCase],
    consultations: [bp, asthma],
  };
}
