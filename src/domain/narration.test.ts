import { describe, expect, it } from "vitest";
import { newConsultation } from "./consultation";
import { applyIdentity, missingIdentity, readAge, readName } from "./narration";
import { emptySoapNote } from "./soap";

const withPatient = (name: string, age: string, sex = "") => ({ ...emptySoapNote(), patient: { name, age, sex } });

describe("missingIdentity", () => {
  it("asks for the name first when neither name nor age is known", () => {
    expect(missingIdentity(withPatient("", ""))).toBe("name");
  });

  it("asks for the age once the name is known", () => {
    expect(missingIdentity(withPatient("Ramesh Kumar", " "))).toBe("age");
  });

  it("never blocks on a missing sex", () => {
    expect(missingIdentity(withPatient("Ramesh Kumar", "52", ""))).toBeNull();
  });
});

describe("readName", () => {
  it("takes the name out of an English sentence", () => {
    expect(readName("My name is Ramesh Kumar.")).toBe("Ramesh Kumar");
  });

  it("takes the name out of a Hindi sentence, in Latin or Devanagari script", () => {
    expect(readName("Mera naam Sunita Devi hai")).toBe("Sunita Devi");
    expect(readName("मेरा नाम सुनीता देवी है।")).toBe("सुनीता देवी");
  });

  it("takes a bare name as it is, capitalised", () => {
    expect(readName("ramesh kumar")).toBe("Ramesh Kumar");
  });

  it("gives nothing for an empty answer", () => {
    expect(readName("  . ")).toBe("");
  });
});

describe("readAge", () => {
  it("reads digits in an English or Hindi sentence", () => {
    expect(readAge("I am 52 years old")).toBe("52");
    expect(readAge("52 saal")).toBe("52");
    expect(readAge("मेरी उम्र ५२ साल है")).toBe("52");
  });

  it("reads English number words", () => {
    expect(readAge("fifty two")).toBe("52");
    expect(readAge("I'm seventeen")).toBe("17");
    expect(readAge("one hundred and five")).toBe("105");
  });

  it("refuses an answer that is not an age from 0 to 120", () => {
    expect(readAge("I don't know")).toBeNull();
    expect(readAge("150")).toBeNull();
  });
});

describe("applyIdentity", () => {
  it("records the answer as the Patient's own, From Patient until the Clinician confirms it", () => {
    const c = newConsultation({ id: "c1", caseId: "k1", patientId: "p1", doctorId: "d1" }, "2026-11-29T10:00:00Z");
    const next = applyIdentity(c, "age", "52");
    expect(next.note.patient.age).toBe("52");
    expect(next.fieldSources["patient.age"]).toBe("patient");
  });
});
