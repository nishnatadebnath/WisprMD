import { describe, expect, it } from "vitest";
import { newConsultation, type Consultation } from "./consultation";
import { canSharePrescription, prescriptionText, readPhone, whatsappLink } from "./prescription";

function signed(impression: string, plan: string): Consultation {
  const c = newConsultation({ id: "c1", caseId: "k1", patientId: "p1", doctorId: "d1" }, "2026-11-29T09:00:00.000Z", {
    name: "Ramesh Kumar",
    age: "52",
    sex: "Male",
  });
  return {
    ...c,
    note: { ...c.note, assessment: { impression }, plan: { plan } },
    status: "signed",
    signedBy: { name: "Dr Asha Rao", role: "Doctor" },
    signedAt: "2026-11-29T12:00:00.000Z",
  };
}

describe("prescriptionText", () => {
  it("holds the Patient, the Assessment (as Diagnosis) and the Plan as written, and who signed it", () => {
    expect(prescriptionText(signed("Dengue fever", "Paracetamol 650 mg three times a day\nReview in 3 days"))).toBe(
      [
        "Prescription",
        "Patient: Ramesh Kumar, 52, Male",
        "",
        "Diagnosis:",
        "Dengue fever",
        "",
        "Plan:",
        "Paracetamol 650 mg three times a day",
        "Review in 3 days",
        "",
        "Signed by Dr Asha Rao on 29 Nov 2026",
      ].join("\n"),
    );
  });

  it("leaves out a heading whose section is empty", () => {
    const text = prescriptionText(signed("  ", "Rest and fluids"));
    expect(text).not.toContain("Diagnosis");
    expect(text).toContain("Plan:\nRest and fluids");
  });

  it("keeps the Plan in whatever language it was written", () => {
    expect(prescriptionText(signed("Viral fever", "दिन में तीन बार पैरासिटामोल"))).toContain("Plan:\nदिन में तीन बार पैरासिटामोल");
  });
});

describe("canSharePrescription", () => {
  it("is false for a Draft", () => {
    expect(canSharePrescription({ ...signed("Dengue fever", "Rest"), status: "draft" })).toBe(false);
  });

  it("is false when both the Assessment and the Plan are empty", () => {
    expect(canSharePrescription(signed("", " "))).toBe(false);
  });

  it("is true for a Signed note with an Assessment or a Plan", () => {
    expect(canSharePrescription(signed("", "Rest"))).toBe(true);
  });
});

describe("readPhone", () => {
  it("adds +91 to a 10-digit number, ignoring spaces and dashes", () => {
    expect(readPhone("98765 43210")).toEqual({ phone: "+919876543210" });
    expect(readPhone("987-654-3210")).toEqual({ phone: "+919876543210" });
  });

  it("keeps a number typed with + as it is", () => {
    expect(readPhone("+44 7700 900123")).toEqual({ phone: "+447700900123" });
  });

  it("allows a blank number, so WhatsApp asks for the contact", () => {
    expect(readPhone("   ")).toEqual({ phone: null });
  });

  it("rejects anything else", () => {
    for (const typed of ["12345", "09876543210", "919876543210", "98765abcde", "+12"]) {
      expect(readPhone(typed)).toHaveProperty("error");
    }
  });
});

describe("whatsappLink", () => {
  it("opens a chat with the number, the text filled in", () => {
    expect(whatsappLink("Plan:\nRest & fluids", "+919876543210")).toBe(
      "https://wa.me/919876543210?text=Plan%3A%0ARest%20%26%20fluids",
    );
  });

  it("without a number, lets WhatsApp ask for the contact", () => {
    expect(whatsappLink("Rest", null)).toBe("https://wa.me/?text=Rest");
  });
});
