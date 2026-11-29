"use client";

import { useEffect, useRef, useSyncExternalStore, type RefObject } from "react";
import { recordBreak } from "@/domain/analytics";
import { startNarration } from "@/domain/consultation";
import { startTour, type Journey, type TourState } from "@/domain/tour";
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

/** The page a Tour Step's screen is on: the Patient Screen or the Doctor's workspace. */
export function journeyPath(t: Pick<TourState, "consultationId">, screen: "patient" | "doctor"): string {
  return screen === "patient" ? `/narrate/${t.consultationId}` : `/consultations/${t.consultationId}`;
}

/**
 * Starts a Journey from fresh demo data in this browser, so every run looks the same: signs in as the demo Doctor
 * and opens a new Consultation, handed to the Patient for the Patient Journey. Returns the page to open.
 */
export function startJourney(journey: Journey): string {
  resetDemoData();
  const doctor = DEMO_ACCOUNTS.find((a) => a.role === "doctor");
  if (!doctor || login(doctor.email, doctor.password)) throw new Error("The demo Doctor account is missing.");
  const user = currentUser(getState());
  const id = startConsultation(undefined, user?.id);
  if (journey === "patient") saveConsultation(recordBreak(startNarration(getConsultation(id)!), new Date().toISOString()));
  const tour = startTour(journey, id, { c: getConsultation(id)!, confirming: false });
  setTour(tour);
  return journeyPath(tour, journey === "patient" ? "patient" : "doctor");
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
