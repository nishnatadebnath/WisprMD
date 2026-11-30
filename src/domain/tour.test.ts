import { describe, expect, it } from "vitest";
import { applyNarrationResult, newConsultation, startNarration, type Consultation, type NarrationResult } from "./consultation";
import { emptySoapNote } from "./soap";
import { backTour, JOURNEYS, nextTour, startTour, stepOf, syncTour, tourConsultation, type TourContext } from "./tour";

const fresh = () => newConsultation({ id: "c1", caseId: "k1", patientId: "p1", doctorId: "d1" }, "2026-11-29T10:00:00Z");
const ctx = (c: Consultation | null, confirming = false, path = "/consultations/c1"): TourContext => ({ path, c, confirming });
const known = { name: "Meera Iyer", age: "45", sex: "Female" };
const forMeera = () => newConsultation({ id: "c1", caseId: "k1", patientId: "p-meera", doctorId: "d1" }, "2026-11-29T10:00:00Z", known);
const doctorStart = { consultationId: null, patientId: "p-meera" };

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
    expect(stepOf(startTour("patient", { consultationId: c.id }, ctx(c))).id).toBe("narrate");
  });

  it("moves on to the name once the story is in and the name is missing", () => {
    const c = startNarration(fresh());
    const tour = startTour("patient", { consultationId: c.id }, ctx(c));
    expect(stepOf(syncTour(tour, ctx(narrated({ name: "", age: "52", sex: "Male" })))).id).toBe("identity");
  });
});

describe("Patient Journey, as the Doctor", () => {
  const done = () => {
    const c = narrated({ name: "Ramesh Kumar", age: "52", sex: "" });
    return { ...c, narration: { ...c.narration!, status: "done" as const } };
  };
  const onHandover = { journey: "patient" as const, consultationId: "c1", patientId: "p1", step: 3, doneOnEntry: false };

  it("picks up at the Patients list once the Patient hands back", () => {
    expect(stepOf(syncTour(onHandover, ctx(done(), false, "/narrate/c1"))).id).toBe("find-patient");
  });

  it("asks to open the draft once the Patient's page is open, then shows what the Patient drafted", () => {
    const onList = syncTour(onHandover, ctx(done(), false, "/"));
    const onPage = syncTour(onList, ctx(done(), false, "/patients/p1"));
    expect(stepOf(onPage).id).toBe("open-draft");
    expect(stepOf(syncTour(onPage, ctx(done(), false, "/consultations/c1"))).id).toBe("from-patient");
  });
});

describe("skipping and moving by hand", () => {
  it("skips the name and age step when the story gave both", () => {
    const c = startNarration(fresh());
    const tour = startTour("patient", { consultationId: c.id }, ctx(c));
    expect(stepOf(syncTour(tour, ctx(narrated({ name: "Ramesh Kumar", age: "52", sex: "" })))).id).toBe("followup");
  });

  it("skips the Red Flag step when the Review raised none", () => {
    const reviewed = { ...fresh(), guided: undefined, reviewedNote: "{}" };
    const onReview = { journey: "doctor" as const, consultationId: "c1", step: 4, doneOnEntry: false };
    expect(stepOf(syncTour(onReview, ctx(reviewed))).id).toBe("sign");
  });

  it("stays on a step reached by Back until Next is pressed", () => {
    const c = narrated({ name: "Ramesh Kumar", age: "52", sex: "" });
    const onFollowUp = startTour("patient", { consultationId: c.id }, ctx(c));
    const back = backTour(onFollowUp, ctx(c));
    expect(stepOf(back).id).toBe("identity");
    expect(stepOf(syncTour(back, ctx(c))).id).toBe("identity");
    expect(stepOf(nextTour(back, ctx(c))).id).toBe("followup");
  });

  it("goes no further than the last step", () => {
    const c = fresh();
    const last = { journey: "doctor" as const, consultationId: c.id, step: JOURNEYS.doctor.length - 1, doneOnEntry: false };
    expect(stepOf(nextTour(last, ctx(c))).id).toBe("scorecard");
  });
});

describe("Doctor Journey", () => {
  it("starts at the Patients list, before there is a Consultation", () => {
    const tour = startTour("doctor", doctorStart, ctx(null, false, "/"));
    expect(stepOf(tour).id).toBe("pick-patient");
  });

  it("asks for a new Case once the Patient's page is open", () => {
    const tour = startTour("doctor", doctorStart, ctx(null, false, "/"));
    expect(stepOf(syncTour(tour, ctx(null, false, "/patients/p-meera"))).id).toBe("new-case");
  });

  it("finds the Consultation the Doctor started for the Patient", () => {
    const tour = startTour("doctor", doctorStart, ctx(null, false, "/"));
    expect(tourConsultation(tour, [fresh(), forMeera()])?.patientId).toBe("p-meera");
  });

  it("starts the Guided Session past the known Patient's details", () => {
    const tour = startTour("doctor", doctorStart, ctx(null, false, "/"));
    const onGuided = syncTour({ ...tour, consultationId: "c1" }, ctx(forMeera()));
    expect(stepOf(onGuided).id).toBe("guided");
    expect(stepOf(onGuided).say?.(ctx(forMeera()))).toBe("Fever and headache for five days");
  });

  it("asks for a confirm once the Clinician is being asked to confirm Sign-off", () => {
    const tour = { journey: "doctor" as const, consultationId: "c1", step: 6, doneOnEntry: false };
    expect(stepOf(tour).say?.(ctx(fresh(), true))).toBe("confirm");
  });
});

describe("sharing the Prescription", () => {
  const signed = (): Consultation => ({ ...fresh(), guided: undefined, reviewedNote: "{}", status: "signed" });

  it("comes right after the note is Signed, just before the Scorecard", () => {
    for (const steps of Object.values(JOURNEYS)) {
      expect(steps.slice(-3).map((s) => s.id)).toEqual(["signed", "share", "scorecard"]);
    }
  });

  it("moves on to the Scorecard once the Prescription is opened in WhatsApp", () => {
    const onShare = { journey: "doctor" as const, consultationId: "c1", step: JOURNEYS.doctor.length - 2, doneOnEntry: false };
    expect(stepOf(syncTour(onShare, { ...ctx(signed()), shared: true })).id).toBe("scorecard");
  });

  it("is done once the viewer has opened the Prescription in WhatsApp, and not before", () => {
    const share = JOURNEYS.doctor.find((s) => s.id === "share")!;
    expect(share.done(ctx(signed()))).toBe(false);
    expect(share.done({ ...ctx(signed()), shared: true })).toBe(true);
  });
});

describe("Demo Tour cards", () => {
  it("ends both Journeys with the Scorecard", () => {
    for (const steps of Object.values(JOURNEYS)) expect(steps.at(-1)?.card).toBe("scorecard");
  });

  it("shows the Handover Card when the Patient Journey passes to the Doctor, and never in the Doctor Journey", () => {
    expect(JOURNEYS.patient.filter((s) => s.card === "handover").map((s) => s.id)).toEqual(["find-patient"]);
    expect(JOURNEYS.doctor.some((s) => s.card === "handover")).toBe(false);
  });
});
