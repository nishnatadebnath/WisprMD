import type { Consultation } from "./consultation";
import type { SoapNote } from "./soap";

/**
 * A Patient Narration cannot finish until the Patient's name and age are known; sex never blocks.
 * Returns what to ask for next, or null when nothing is missing.
 */
export function missingIdentity(note: SoapNote): "name" | "age" | null {
  if (!note.patient.name.trim()) return "name";
  if (!note.patient.age.trim()) return "age";
  return null;
}

const NAME_LEAD = /^(?:(?:my|the)\s+name\s+is|i\s+am|i'?m|this\s+is|it'?s|name\s*[:\-]?|(?:mera|meraa)\s+naam|मेरा\s+नाम|नाम)\s+/iu;
const NAME_TAIL = /\s+(?:hai|hain|है|हैं)$/iu;

/** The Patient's name from a spoken answer ("My name is…", "Mera naam … hai", or the name alone). */
export function readName(said: string): string {
  const name = said
    .trim()
    .replace(/[\s.,!?।]+$/u, "")
    .replace(NAME_LEAD, "")
    .replace(NAME_TAIL, "")
    .trim();
  return name.replace(/(^|\s)(\p{Ll})/gu, (_, space: string, letter: string) => space + letter.toUpperCase());
}

const ONES: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
};
const TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };

/** An English number said in words ("fifty two", "one hundred and five"), or null if there is none. */
function numberFromWords(text: string): number | null {
  let total = 0;
  let found = false;
  for (const word of text.toLowerCase().split(/[\s-]+/)) {
    if (word in ONES) total += ONES[word];
    else if (word in TENS) total += TENS[word];
    else if (word === "hundred" && found) total *= 100;
    else if (found && word !== "and") break;
    else continue;
    found = true;
  }
  return found ? total : null;
}

/** The Patient's age in years from a spoken answer, or null when it is not an age from 0 to 120. */
export function readAge(said: string): string | null {
  const latin = said.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966));
  const digits = latin.match(/\d+/);
  const age = digits ? Number(digits[0]) : numberFromWords(latin);
  return age !== null && age >= 0 && age <= 120 ? String(age) : null;
}

/** Records the name or age the Patient gave on the Patient Screen, marked From Patient. */
export function applyIdentity(c: Consultation, field: "name" | "age", value: string): Consultation {
  const path = `patient.${field}` as const;
  return {
    ...c,
    note: { ...c.note, patient: { ...c.note.patient, [field]: value } },
    fieldSources: { ...c.fieldSources, [path]: "patient" },
    lastChanged: [path],
  };
}
