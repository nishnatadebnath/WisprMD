import { describe, expect, it } from "vitest";
import { applyNarrationResult, finishNarration, newConsultation, startNarration, type NarrationResult } from "./consultation";
import { emptySoapNote } from "./soap";

const fresh = () => newConsultation({ id: "c1", caseId: "k1", patientId: "p1", doctorId: "d1" }, "2026-11-29T10:00:00Z");

describe("Guided Session by default", () => {
  it("starts every new Consultation in a Guided Session, waiting for the Patient's name", () => {
    expect(fresh().guided).toMatchObject({ on: true, current: "patient.name" });
  });

  it("moves on to the first empty field once the Patient Narration is handed back", () => {
    const empty = emptySoapNote();
    const result: NarrationResult = {
      patient: { name: "Ramesh Kumar", age: "52", sex: "Male" },
      subjective: { ...empty.subjective, chiefComplaint: "Fever x 5 days", historyOfPresentIllness: "Fever with headache." },
      chiefComplaintQuote: "",
      followUpQuestions: [],
      urgent: { isUrgent: false, reason: "" },
      redFlags: [],
      possibleProblems: [],
      referrals: [],
    };
    const narrated = applyNarrationResult(startNarration(fresh()), "story", result, true);
    expect(finishNarration(narrated).guided?.current).toBe("subjective.medications");
  });
});

describe("Guided Session for a known Patient", () => {
  it("starts with the Patient's details on file and asks first for what is missing", () => {
    const c = newConsultation({ id: "c2", caseId: "k2", patientId: "p2", doctorId: "d1" }, "2026-11-29T10:00:00Z", {
      name: "Meera Iyer",
      age: "45",
      sex: "",
    });
    expect(c.note.patient).toEqual({ name: "Meera Iyer", age: "45", sex: "" });
    expect(c.guided?.current).toBe("patient.sex");
  });
});
