import { describe, expect, it } from "vitest";
import { handoverFigures, scorecard } from "./analytics";
import { applyNarrationResult, finishNarration, newConsultation, startNarration, type Consultation, type NarrationResult } from "./consultation";
import { emptySoapNote } from "./soap";

const fresh = () => newConsultation({ id: "c1", caseId: "k1", patientId: "p1", doctorId: "d1" }, "2026-11-29T10:00:00Z");

describe("Narration Time", () => {
  it("runs from the Patient Screen opening to the narration finishing", () => {
    const c = finishNarration(startNarration(fresh(), "2026-11-29T10:00:00Z"), "2026-11-29T10:01:10Z");
    expect(handoverFigures(c, 40).narrationMs).toBe(70_000);
  });
});

/** A narration that filled name, age, sex and the chief complaint: 2 + 1 + 1 + 4 = 8 words. */
function narrated() {
  const result: NarrationResult = {
    patient: { name: "Ramesh Kumar", age: "52", sex: "Male" },
    subjective: { ...emptySoapNote().subjective, chiefComplaint: "Fever for five days" },
    chiefComplaintQuote: "",
    followUpQuestions: [],
    urgent: { isUrgent: false, reason: "" },
    redFlags: [],
    possibleProblems: [],
    referrals: [],
  };
  return finishNarration(applyNarrationResult(startNarration(fresh()), "story", result, false));
}

describe("Handover Card", () => {
  it("counts the fields ready From Patient and how long the Doctor would have taken to type them", () => {
    const h = handoverFigures(narrated(), 40);
    expect(h.patientFields).toBe(4);
    expect(h.patientWords).toBe(8);
    expect(h.typingMs).toBe(12_000); // 8 words at 40 wpm
  });
});

/**
 * A Signed note of 17 words: the Patient's details from their file (4, neither spoken nor typed), then 9 spoken
 * (4 by the parser, 5 placed by the AI from speech) and 4 typed, after one minute of the Clinician's actions.
 */
function signed(): Consultation {
  const c = newConsultation({ id: "c1", caseId: "k1", patientId: "p1", doctorId: "d1" }, "2026-11-29T10:00:00Z", { name: "Meera Iyer", age: "45", sex: "Female" });
  return {
    ...c,
    note: {
      ...c.note,
      subjective: { ...c.note.subjective, chiefComplaint: "Fever for five days", historyOfPresentIllness: "High fever with body ache" },
      plan: { ...c.note.plan, plan: "Review in two days" },
    },
    fieldSources: { "subjective.chiefComplaint": "parsed", "subjective.historyOfPresentIllness": "ai", "plan.plan": "typed" },
    activity: ["2026-11-29T10:00:00Z", "2026-11-29T10:00:30Z", "2026-11-29T10:01:00Z"],
    status: "signed",
    signedAt: "2026-11-29T10:01:00Z",
  };
}

describe("Scorecard", () => {
  it("leads with Time Saved: the Typing Estimate less the Active Time", () => {
    const s = scorecard(signed(), 10);
    expect(s.activeMs).toBe(60_000);
    expect(s.typingMs).toBe(102_000); // 17 words at 10 wpm
    expect(s.savedMs).toBe(42_000);
  });

  it("says how much of the note was spoken rather than typed, leaving out details from the Patient's file", () => {
    expect(scorecard(signed(), 40).spokenPct).toBe(69); // 9 of 13
  });

  it("keeps the figures as they stood at Sign-off, whatever happens to the Consultation after", () => {
    const later = { ...signed(), activity: [...signed().activity!, "2026-11-29T10:02:00Z"] };
    expect(scorecard(later, 10).activeMs).toBe(60_000);
  });
});
