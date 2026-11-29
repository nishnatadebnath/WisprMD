import { describe, expect, it } from "vitest";
import { needsReview, newConsultation, type Consultation } from "./consultation";
import { emptySoapNote, type SoapNote } from "./soap";

const reviewed = (plan: string): Consultation => {
  const note: SoapNote = { ...emptySoapNote(), plan: { ...emptySoapNote().plan, plan } };
  return { ...newConsultation({ id: "c1", caseId: "k1", patientId: "p1", doctorId: "d1" }, "2026-11-30T10:00:00Z"), note, reviewedNote: JSON.stringify(note) };
};
const withPlan = (c: Consultation, plan: string): Consultation => ({ ...c, note: { ...c.note, plan: { ...c.note.plan, plan } } });

describe("When Sign-off needs a fresh AI Review", () => {
  it("needs none after a whitespace, punctuation or letter-case edit", () => {
    const c = reviewed("Paracetamol 500 mg twice daily");
    expect(needsReview(withPlan(c, "paracetamol 500 mg, twice daily."))).toBe(false);
    expect(needsReview(withPlan(c, "  Paracetamol  500 mg twice daily "))).toBe(false);
  });

  it("needs one after a change in the words or numbers", () => {
    const c = reviewed("Paracetamol 500 mg twice daily");
    expect(needsReview(withPlan(c, "Paracetamol 650 mg twice daily"))).toBe(true);
    expect(needsReview(withPlan(c, "Paracetamol 500 mg twice daily. Refer to ENT"))).toBe(true);
  });

  it("needs one when a clinical symbol changes", () => {
    const c = reviewed("HBsAg + ; SpO2 <90 ; ?TB");
    expect(needsReview(withPlan(c, "HBsAg - ; SpO2 <90 ; ?TB"))).toBe(true);
    expect(needsReview(withPlan(c, "HBsAg + ; SpO2 >90 ; ?TB"))).toBe(true);
    expect(needsReview(withPlan(c, "HBsAg + ; SpO2 <90 ; TB"))).toBe(true);
  });

  it("needs one for a note never Reviewed", () => {
    expect(needsReview({ ...reviewed("Rest"), reviewedNote: null })).toBe(true);
  });
});
