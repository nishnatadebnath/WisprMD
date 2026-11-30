import { describe, expect, it } from "vitest";
import { applyNarrationResult, finishNarration, newConsultation, startNarration, type NarrationResult } from "./consultation";
import { emptySoapNote } from "./soap";
import { handleGuidedPhrase } from "./guided";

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

describe("Skipping the Current Field by voice", () => {
  it.each(["Skip.", "Skip this.", "Next question.", "Pass.", "Leave it.", "Not applicable.", "NA.", "Chhodo.", "Aage.", "छोड़ो।"])(
    "“%s” moves past the Current Field and writes nothing",
    (phrase) => {
      const c = fresh();
      const result = handleGuidedPhrase(c, phrase, []);
      expect(result?.outcome).toEqual({ kind: "skipped", path: "patient.name" });
      expect(result?.consultation.note.patient.name).toBe("");
    },
  );
});

describe("a phrase that starts with a word the note keeps", () => {
  const onPlan = () => {
    const c = fresh();
    return { ...c, guided: { ...c.guided!, current: "plan.plan" as const } };
  };

  it("goes into the Current Field, not the field that word usually announces", () => {
    const r = handleGuidedPhrase(onPlan(), "CBC with platelet count and dengue NS1 today, oral fluids", [])!;
    expect(r.outcome).toEqual({ kind: "filled", path: "plan.plan" });
    expect(r.consultation.note.plan.plan).toMatch(/^CBC with platelet count/);
    expect(r.consultation.note.objective.investigations).toBe("");
  });

  it("still lets a Section Cue that only announces a field send the phrase there", () => {
    const r = handleGuidedPhrase(onPlan(), "Allergies penicillin", [])!;
    expect(r.outcome).toEqual({ kind: "filled", path: "subjective.allergies" });
  });
});
