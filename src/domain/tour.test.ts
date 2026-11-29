import { describe, expect, it } from "vitest";
import { applyNarrationResult, newConsultation, startNarration, type Consultation, type NarrationResult } from "./consultation";
import { emptySoapNote } from "./soap";
import { backTour, nextTour, startTour, stepOf, syncTour, type TourContext } from "./tour";

const fresh = () => newConsultation({ id: "c1", caseId: "k1", patientId: "p1", doctorId: "d1" }, "2026-11-29T10:00:00Z");
const ctx = (c: Consultation, confirming = false): TourContext => ({ c, confirming });

function narrated(patient: { name: string; age: string; sex: string }, followUps = 2): Consultation {
  const result: NarrationResult = {
    patient,
    subjective: { ...emptySoapNote().subjective, chiefComplaint: "Fever x 5 days" },
    chiefComplaintQuote: "",
    followUpQuestions: Array.from({ length: followUps }, (_, i) => ({ en: `Q${i}`, hi: `प्र${i}` })),
    urgent: { isUrgent: false, reason: "" },
    redFlags: [],
    possibleProblems: [],
    referrals: [],
  };
  return applyNarrationResult(startNarration(fresh()), "story", result, true);
}

describe("Patient Journey", () => {
  it("starts with the Patient telling their story", () => {
    const c = startNarration(fresh());
    expect(stepOf(startTour("patient", c.id, ctx(c))).id).toBe("narrate");
  });

  it("moves on to the name once the story is in and the name is missing", () => {
    const c = startNarration(fresh());
    const tour = startTour("patient", c.id, ctx(c));
    expect(stepOf(syncTour(tour, ctx(narrated({ name: "", age: "52", sex: "Male" })))).id).toBe("identity");
  });
});

describe("skipping and moving by hand", () => {
  it("skips the name and age step when the story gave both", () => {
    const c = startNarration(fresh());
    const tour = startTour("patient", c.id, ctx(c));
    expect(stepOf(syncTour(tour, ctx(narrated({ name: "Ramesh Kumar", age: "52", sex: "" })))).id).toBe("followup");
  });

  it("skips the Red Flag step when the Review raised none", () => {
    const reviewed = { ...fresh(), guided: undefined, reviewedNote: "{}" };
    const onReview = { journey: "doctor" as const, consultationId: "c1", step: 2, doneOnEntry: false };
    expect(stepOf(syncTour(onReview, ctx(reviewed))).id).toBe("sign");
  });

  it("stays on a step reached by Back until Next is pressed", () => {
    const c = narrated({ name: "Ramesh Kumar", age: "52", sex: "" });
    const onFollowUp = startTour("patient", c.id, ctx(c));
    const back = backTour(onFollowUp, ctx(c));
    expect(stepOf(back).id).toBe("identity");
    expect(stepOf(syncTour(back, ctx(c))).id).toBe("identity");
    expect(stepOf(nextTour(back, ctx(c))).id).toBe("followup");
  });

  it("goes no further than the last step", () => {
    const c = fresh();
    const last = { journey: "doctor" as const, consultationId: c.id, step: 5, doneOnEntry: false };
    expect(stepOf(nextTour(last, ctx(c))).id).toBe("signed");
  });
});

describe("Doctor Journey", () => {
  it("starts on the Guided Session, asking for the Patient's name", () => {
    const tour = startTour("doctor", "c1", ctx(fresh()));
    expect(stepOf(tour).id).toBe("guided");
    expect(stepOf(tour).say?.(ctx(fresh()))).toBe("Ramesh Kumar");
  });

  it("asks for a confirm once the Clinician is being asked to confirm Sign-off", () => {
    const tour = { journey: "doctor" as const, consultationId: "c1", step: 4, doneOnEntry: false };
    expect(stepOf(tour).say?.(ctx(fresh(), true))).toBe("confirm");
  });
});
