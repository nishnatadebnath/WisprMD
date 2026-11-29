import { describe, expect, it } from "vitest";
import { parseDictation } from "./parser";
import { emptySoapNote, fieldValue, type FieldPath, type SoapNote } from "./soap";

const parse = (text: string, note: SoapNote = emptySoapNote()) => parseDictation(text, note, []);
const field = (text: string, path: FieldPath) => fieldValue(parse(text).note, path);

describe("More Section Cues, placed with no AI call", () => {
  it.each<[string, FieldPath, string]>([
    ["Presenting with fever and cough.", "subjective.chiefComplaint", "Fever and cough"],
    ["Known case of diabetes.", "subjective.pastMedicalHistory", "Diabetes"],
    ["K/c/o hypertension.", "subjective.pastMedicalHistory", "Hypertension"],
    ["Comorbidities hypothyroidism.", "subjective.pastMedicalHistory", "Hypothyroidism"],
    ["Currently on metformin 500.", "subjective.medications", "Metformin 500"],
    ["Family hx of diabetes.", "subjective.familyHistory", "Diabetes"],
    ["Smoker for 10 years.", "subjective.personalHistory", "Smoker for 10 years"],
    ["CVS S1 S2 heard.", "objective.examination", "CVS S1 S2 heard"],
    ["Per abdomen soft, non tender.", "objective.examination", "Per abdomen soft, non tender"],
    ["CBC shows Hb 10.", "objective.investigations", "CBC shows Hb 10"],
    ["Dx viral fever.", "assessment.impression", "Viral fever"],
    ["Probably viral fever.", "assessment.impression", "Probably viral fever"],
    ["Advised rest and fluids.", "plan.plan", "Rest and fluids"],
    ["Follow up after 5 days.", "plan.plan", "Follow up after 5 days"],
    ["Follow-up after 5 days.", "plan.plan", "Follow-up after 5 days"],
    ["Dawai metformin.", "subjective.medications", "Metformin"],
    ["Purani bimari sugar.", "subjective.pastMedicalHistory", "Sugar"],
    ["सलाह आराम करें।", "plan.plan", "आराम करें"],
  ])("“%s” goes to %s", (text, path, expected) => {
    expect(field(text, path)).toBe(expected);
    expect(parse(text).leftover).toBe("");
  });

  it("leaves “history” and “since” mid-sentence alone", () => {
    expect(field("Fever since 3 days with history of travel.", "subjective.historyOfPresentIllness")).toBe("");
  });
});

describe("Prescription lines go to the Plan with no cue", () => {
  it.each([
    ["Tab paracetamol 650 TDS x 5 days.", "Tab paracetamol 650 TDS x 5 days"],
    ["Syrup ambroxol 5 ml BD for 5 days.", "Syrup ambroxol 5 ml BD for 5 days"],
    ["Cap amoxicillin 500 mg 1-0-1 for 7 days.", "Cap amoxicillin 500 mg 1-0-1 for 7 days"],
    ["Syp calpol 2.5 ml SOS.", "Syp calpol 2.5 ml SOS"],
    ["Paracetamol 650 mg twice daily for 3 days.", "Paracetamol 650 mg twice daily for 3 days"],
    ["Tab dolo 650 din mein do baar.", "Tab dolo 650 din mein do baar"],
    ["Tab pantop 40 morning-night.", "Tab pantop 40 morning-night"],
    ["गोली पैरासिटामोल 650 दिन में दो बार।", "गोली पैरासिटामोल 650 दिन में दो बार"],
  ])("“%s”", (text, expected) => {
    expect(field(text, "plan.plan")).toBe(expected);
    expect(parse(text).leftover).toBe("");
  });

  it.each(["Took a tablet of crocin yesterday.", "No tablets taken.", "Left knee cap swelling."])("leaves “%s” out of the Plan", (text) => {
    expect(field(text, "plan.plan")).toBe("");
  });
});

describe("More vitals", () => {
  it.each([
    ["RBS 140.", "RBS 140 mg/dL"],
    ["Sugar 180 mg/dl.", "RBS 180 mg/dL"],
    ["FBS 110.", "FBS 110 mg/dL"],
    ["Height 165 cm.", "Ht 165 cm"],
    ["BMI 24.5.", "BMI 24.5"],
    ["Pressure 130 by 80.", "BP 130/80"],
    ["बीपी 130/80", "BP 130/80"],
    ["Bukhar 101.", "Temp 101"],
    ["Pulse 88 per min.", "HR 88"],
  ])("“%s” is “%s”", (text, expected) => {
    expect(field(text, "objective.vitals")).toBe(expected);
  });

  it("does not read a duration as a temperature", () => {
    expect(field("Bukhar 3 din se.", "objective.vitals")).toBe("");
  });
});

describe("An unlabelled symptom becomes the Chief Complaint", () => {
  it.each([
    ["Fever and body ache for 3 days.", "Fever and body ache for 3 days"],
    ["Bukhar aur khansi 2 din se.", "Bukhar aur khansi 2 din se"],
    ["Having loose motions since morning.", "Having loose motions since morning"],
  ])("“%s”", (text, expected) => {
    const result = parse(text);
    expect(result.note.subjective.chiefComplaint).toBe(expected);
    expect(result.leftover).toBe("");
  });

  it("goes to the AI when a Chief Complaint is already there", () => {
    const note = emptySoapNote();
    note.subjective.chiefComplaint = "Cough";
    expect(parse("Fever and body ache for 3 days.", note).leftover).not.toBe("");
  });

  it("goes to the AI when it is long", () => {
    expect(parse("Fever which started after he came back from a trip to the hills with his family last week.").leftover).not.toBe("");
  });

  it("goes to the AI when the symptom is denied", () => {
    expect(parse("No fever or chills reported today.").leftover).not.toBe("");
  });
});

describe("Filler-only phrases never reach the AI", () => {
  it.each(["Okay, thank you.", "Haan ji, accha theek hai.", "Alright, good, fine.", "हाँ जी, अच्छा, चलो बस।"])("“%s”", (text) => {
    expect(parse(text).leftover).toBe("");
  });
});
