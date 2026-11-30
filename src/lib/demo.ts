"use client";

import { useEffect, useRef, useSyncExternalStore, type RefObject } from "react";
import { recordBreak } from "@/domain/analytics";
import { startNarration } from "@/domain/consultation";
import { screenPath, startTour, type Journey, type TourState, type TourStep } from "@/domain/tour";
import { DEMO_ACCOUNTS } from "@/domain/user";
import { getConsultation, getState, login, resetDemoData, saveConsultation, startConsultation, currentUser } from "@/lib/store";

/** The running Demo Tour, kept apart from the clinic data so a reset of that data leaves the tour alone. */
const KEY = "wisprmd:tour";
const listeners = new Set<() => void>();
let cache: TourState | null | undefined;

function load(): TourState | null {
  if (cache !== undefined) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? "null") as TourState | null;
  } catch {
    cache = null;
  }
  return cache;
}

export function setTour(next: TourState | null) {
  cache = next;
  if (next) localStorage.setItem(KEY, JSON.stringify(next));
  else localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}

/** Share was pressed on the Signed note: the tour remembers it (the Consultation never does). */
export function markPrescriptionShared() {
  const t = load();
  if (t && !t.shared) setTour({ ...t, shared: true });
}

export function getTour(): TourState | null {
  return load();
}

export function useTour(): TourState | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    load,
    () => null,
  );
}

/** The Patient the Doctor Journey opens: a seeded Patient with no Case yet. */
const DOCTOR_JOURNEY_PATIENT = "p-meera";

/**
 * Starts a Journey from fresh demo data in this browser, so every run looks the same, signed in as the demo Doctor.
 * The Patient Journey opens a new Consultation handed to the Patient, whose Doctor later finds it from the Patients
 * list; the Doctor Journey opens the Patients list.
 * Returns the page to open.
 */
export function startJourney(journey: Journey): string {
  resetDemoData();
  const doctor = DEMO_ACCOUNTS.find((a) => a.role === "doctor");
  if (!doctor || login(doctor.email, doctor.password)) throw new Error("The demo Doctor account is missing.");
  if (journey === "doctor") {
    const tour = startTour("doctor", { consultationId: null, patientId: DOCTOR_JOURNEY_PATIENT }, { path: "/", c: null, confirming: false });
    setTour(tour);
    return screenPath(tour, "list");
  }
  const user = currentUser(getState());
  const id = startConsultation(undefined, user?.id);
  const c = getConsultation(id)!;
  const now = new Date().toISOString();
  saveConsultation(recordBreak(startNarration(c, now), now));
  const tour = startTour(journey, { consultationId: id, patientId: c.patientId }, { path: `/narrate/${id}`, c: getConsultation(id)!, confirming: false });
  setTour(tour);
  return screenPath(tour, "patient");
}

/**
 * Next on a step that asks for a click: does the click for the viewer and returns the page it leads to, or null
 * when the step asks for nothing to be clicked.
 */
export function clickForMe(step: TourStep, t: TourState): string | null {
  if (step.id === "pick-patient" || step.id === "find-patient") return screenPath(t, "patient-page");
  if (step.id === "open-draft") return screenPath(t, "doctor");
  if (step.id === "new-case" && t.patientId) {
    const user = currentUser(getState());
    return `/consultations/${startConsultation(t.patientId, user?.id)}`;
  }
  return null;
}

/** "Say it for me": drops a phrase into the screen's Dictation box, as if Wispr Flow had typed it. */
export const SAY_EVENT = "wisprmd:say";

export function sayForMe(phrase: string) {
  window.dispatchEvent(new CustomEvent<string>(SAY_EVENT, { detail: phrase }));
}

/** Lets "Say it for me" type into this box: the phrase is added to what is there and handed to `onChange`, as a Flow insert. */
export function useSayIntoBox(inputRef: RefObject<HTMLTextAreaElement | null>, onChange: (value: string) => void) {
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });
  useEffect(() => {
    const onSay = (e: Event) => {
      const el = inputRef.current;
      if (!el || el.disabled) return;
      const phrase = (e as CustomEvent<string>).detail;
      const before = el.value.trimEnd();
      onChangeRef.current(before ? `${before} ${phrase}` : phrase);
      el.focus();
    };
    window.addEventListener(SAY_EVENT, onSay);
    return () => window.removeEventListener(SAY_EVENT, onSay);
  }, [inputRef]);
}
