import type { Consultation } from "./consultation";

/**
 * The Prescription: what the Patient takes home after Sign-off.
 * The Assessment (headed "Diagnosis" for the Patient) and Plan go exactly as written, never reworded or translated;
 * only the headings are fixed English.
 */
export function prescriptionText(c: Consultation): string {
  const { name, age, sex } = c.note.patient;
  const lines = ["Prescription", `Patient: ${[name, age, sex].map((s) => s.trim()).filter(Boolean).join(", ")}`];
  const sections: [string, string][] = [
    ["Diagnosis", c.note.assessment.impression],
    ["Plan", c.note.plan.plan],
  ];
  for (const [heading, text] of sections) {
    if (text.trim()) lines.push("", `${heading}:`, text.trim());
  }
  const date = new Date(c.signedAt!).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  lines.push("", `Signed by ${c.signedBy?.name} on ${date}`);
  return lines.join("\n");
}

/** Only a Signed note with an Assessment or a Plan has a Prescription to share. */
export function canSharePrescription(c: Consultation): boolean {
  return c.status === "signed" && !!(c.note.assessment.impression.trim() || c.note.plan.plan.trim());
}

/**
 * A phone number as typed, made ready for WhatsApp: a 10-digit number is taken as Indian (+91).
 * Spaces, dashes, dots and brackets are ignored.
 */
export function readPhone(typed: string): { phone: string | null } | { error: string } {
  const cleaned = typed.replace(/[\s\-().]/g, "");
  if (!cleaned) return { phone: null };
  if (/^\d{10}$/.test(cleaned)) return { phone: `+91${cleaned}` };
  if (/^\+\d{8,15}$/.test(cleaned)) return { phone: cleaned };
  return { error: "Enter a 10-digit number, or start with + and the country code." };
}

/**
 * A WhatsApp click-to-chat link with the text filled in: WhatsApp Web on a computer, the app on a phone.
 * The Clinician still presses Send in WhatsApp; the app never sends anything itself.
 */
export function whatsappLink(text: string, phone: string | null): string {
  return `https://wa.me/${phone ? phone.replace(/^\+/, "") : ""}?text=${encodeURIComponent(text)}`;
}
