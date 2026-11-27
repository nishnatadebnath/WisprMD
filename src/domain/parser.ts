import type { FieldPath, SoapNote } from "./soap";

/**
 * The local Dictation parser: places words into the SOAP Note with no AI call.
 * - Section Cues (built-in and Learned) at the start of a sentence or clause; abbreviations anywhere.
 * - "change/correct/update/replace <cue> to …" replaces a field (a Voice Correction); otherwise words are added.
 * - Measurement and demographic patterns found in text under no cue.
 * Whatever cannot be placed is the Leftover, which only the AI can place.
 */

export type LearnedCue = { phrase: string; field: FieldPath; learnedAt: string; example: string };

export type Placement = { path: FieldPath; text: string; mode: "append" | "replace" };

export type ParseResult = { note: SoapNote; placements: Placement[]; leftover: string };

type Cue = { phrase: string; field: FieldPath; anywhere?: boolean };

/** Fields that hold one short statement: their content ends at the end of the sentence. */
const SHORT_FIELDS = new Set<FieldPath>(["subjective.chiefComplaint", "subjective.allergies", "patient.age", "patient.sex"]);

const BUILT_IN: Record<string, string[]> = {
  "patient.age": ["age"],
  "patient.sex": ["sex", "gender"],
  "subjective.chiefComplaint": ["chief complaint", "chief complaints", "presenting complaint", "complaining of", "complains of", "c/o"],
  "subjective.historyOfPresentIllness": [
    "history of present illness",
    "history of presenting illness",
    "history of presenting complaint",
    "present illness",
    "hpi",
  ],
  "subjective.pastMedicalHistory": ["past medical history", "past history", "medical history", "pmh"],
  "subjective.medications": ["medications", "medication", "current medications", "meds", "drug history"],
  "subjective.allergies": ["allergies", "allergy", "allergic to", "drug allergies", "known allergies"],
  "subjective.familyHistory": ["family history", "fhx"],
  "subjective.socialHistory": ["social history", "shx"],
  "subjective.reviewOfSystems": ["review of systems", "systemic review", "ros"],
  "objective.vitals": ["vitals", "vital signs"],
  "objective.examination": ["on examination", "examination", "physical exam", "on exam", "exam", "o/e"],
  "objective.investigations": ["investigations", "lab results", "test results", "labs"],
  "assessment.impression": ["assessment", "impression", "provisional diagnosis", "working diagnosis", "diagnosis"],
  "plan.plan": ["plan", "management", "treatment plan", "advice", "rx"],
};

/** Abbreviations are unambiguous, so they count anywhere, not only at clause starts. */
const ANYWHERE = new Set(["c/o", "hpi", "pmh", "fhx", "shx", "ros", "o/e"]);

export function builtInCues(): Cue[] {
  return Object.entries(BUILT_IN).flatMap(([field, phrases]) =>
    phrases.map((phrase) => ({ phrase, field: field as FieldPath, anywhere: ANYWHERE.has(phrase) })),
  );
}

export function isKnownCuePhrase(phrase: string, learned: LearnedCue[]): boolean {
  const p = normalisePhrase(phrase);
  return builtInCues().some((c) => c.phrase === p) || learned.some((c) => c.phrase === p);
}

export function normalisePhrase(phrase: string): string {
  return phrase.toLowerCase().replace(/[^a-z0-9/' ]+/g, " ").replace(/\s+/g, " ").trim();
}

const FILLERS = "(?:okay|ok|so|and|um+|uh+|now|then|also|next|right)";
const CORRECTION = "(change|correct|update|replace)";
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&").replace(/ /g, "\\s+");

type Hit = { start: number; contentStart: number; field: FieldPath; replace: boolean };

function findCueHits(text: string, cues: Cue[]): Hit[] {
  const hits: Hit[] = [];
  for (const cue of cues) {
    const body = `${esc(cue.phrase)}(?![a-z0-9])`;
    const lead = cue.anywhere
      ? `(?:^|(?<![a-z0-9]))`
      : `(?:^|(?<=[.,;:!?\\n]))\\s*(?:${FILLERS}\\s*,?\\s+)*`;
    const re = new RegExp(`${lead}(?:${CORRECTION}\\s+(?:the\\s+)?)?(${body})(?:\\s*(?:to|as|with|is|are|was|were|of)(?![a-z0-9]))?\\s*[:\\-–]?\\s*`, "gi");
    for (const m of text.matchAll(re)) {
      hits.push({ start: m.index!, contentStart: m.index! + m[0].length, field: cue.field, replace: Boolean(m[1]) });
    }
  }
  // Longest/earliest wins: drop hits that start inside another hit's cue.
  hits.sort((a, b) => a.start - b.start || b.contentStart - a.contentStart);
  const kept: Hit[] = [];
  for (const h of hits) {
    const prev = kept[kept.length - 1];
    if (prev && h.start < prev.contentStart) continue;
    kept.push(h);
  }
  return kept;
}

export function cleanSpoken(s: string): string {
  const t = s
    .replace(/\b(?:um+|uh+|er+m?|hmm+)\b[,.]?/gi, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/\s+/g, " ")
    .replace(/^[\s,.;:\-–]+|[\s,;:\-–]+$/g, "")
    .replace(/\.$/, "")
    .replace(/^(?:(?:also|and|okay|ok|so|then|um+|uh+)\b[\s,.]*)+/i, "")
    .replace(/\s+hai$/i, "")
    .trim();
  return t ? t[0].toUpperCase() + t.slice(1) : "";
}

/** Splits short-field content at the end of its first sentence; the rest returns to the stream. */
function splitShort(content: string): [string, string] {
  const m = content.match(/^(.*?[.!?])(\s+|$)([\s\S]*)$/);
  return m ? [m[1], m[3]] : [content, ""];
}

// ---------- Patterns for text under no cue ----------

const VITALS: { re: RegExp; fmt: (m: RegExpMatchArray) => string }[] = [
  { re: /\b(?:bp|blood pressure)\s*(?:is|of|was)?\s*(\d{2,3})\s*(?:\/|over|by)\s*(\d{2,3})\b/gi, fmt: (m) => `BP ${m[1]}/${m[2]}` },
  { re: /\b(?:pulse|heart rate|hr|pulse rate)\s*(?:is|of|was)?\s*(\d{2,3})\b(?:\s*(?:bpm|per minute))?/gi, fmt: (m) => `HR ${m[1]}` },
  { re: /\b(?:temp|temperature)\s*(?:is|of|was)?\s*(\d{2,3}(?:\.\d)?)\s*(?:°\s*)?([cf]|degrees?(?:\s+(?:celsius|fahrenheit))?)?\b/gi, fmt: (m) => `Temp ${m[1]}${m[2] && /^c/i.test(m[2]) ? "°C" : m[2] && /^f/i.test(m[2]) ? "°F" : ""}` },
  { re: /\b(?:sats|spo2|sp o2|oxygen saturation|saturation|saturating)\s*(?:is|of|was|at)?\s*(\d{2,3})\s*(?:%|percent)?(?:\s+on\s+room\s+air)?/gi, fmt: (m) => `SpO2 ${m[1]}%` },
  { re: /\b(?:rr|respiratory rate|resp rate)\s*(?:is|of|was)?\s*(\d{1,2})\b/gi, fmt: (m) => `RR ${m[1]}` },
  { re: /\b(?:weight|weighs)\s*(?:is|of|was)?\s*(\d{2,3}(?:\.\d)?)\s*(?:kg|kilos?|kilograms?)\b/gi, fmt: (m) => `Wt ${m[1]} kg` },
];

const SEX: Record<string, string> = {
  male: "Male", man: "Male", boy: "Male", m: "Male", ladka: "Male", gentleman: "Male",
  female: "Female", woman: "Female", girl: "Female", f: "Female", ladki: "Female", lady: "Female",
};

type Extracted = { path: FieldPath; text: string };

function extractPatterns(text: string): { rest: string; found: Extracted[] } {
  const found: Extracted[] = [];
  let rest = text;
  const take = (re: RegExp, on: (m: RegExpMatchArray) => void) => {
    rest = rest.replace(re, (...args) => {
      on(args.slice(0, -2) as unknown as RegExpMatchArray);
      return " ";
    });
  };

  // Name after a spoken lead-in, as Wispr Flow capitalises names.
  take(/\b(?:[Pp]atient(?:'s)? name(?: is)?|[Tt]his is|[Pp]atient ka naam|[Nn]aam|[Nn]ame(?: is)?)\s+([A-Z][a-zA-Z'-]+(?:\s+[A-Z][a-zA-Z'-]+){0,3})(?:\s+hai\b)?/g, (m) =>
    found.push({ path: "patient.name", text: m[1] }),
  );
  // A capitalised name opening a sentence, right before the age: "Anita Desai, 40 year old woman".
  take(/(?:^|(?<=[.!?]\s))\s*([A-Z][a-zA-Z'-]+(?:\s+[A-Z][a-zA-Z'-]+){1,3}),\s*(?=\d{1,3}\s*[- ]?\s*(?:years?|yrs?|yo|y\/o|saal)\b)/g, (m) =>
    found.push({ path: "patient.name", text: m[1] }),
  );
  // "52 year old male", "28 saal ki female", "a 45-year-old woman"
  take(
    /\b(\d{1,3})\s*[- ]?\s*(?:years?|yrs?|yo|y\/o|saal)(?:\s*[- ]?\s*old)?(?:\s+(?:ka|ki|ke))?(?:\s+(male|female|man|woman|boy|girl|ladka|ladki|gentleman|lady))?\b/gi,
    (m) => {
      found.push({ path: "patient.age", text: m[1] });
      if (m[2]) found.push({ path: "patient.sex", text: SEX[m[2].toLowerCase()] });
    },
  );
  // "45F", "60 M"
  take(/\b(\d{1,3})\s?([MF])\b/g, (m) => {
    found.push({ path: "patient.age", text: m[1] });
    found.push({ path: "patient.sex", text: SEX[m[2].toLowerCase()] });
  });
  for (const v of VITALS) take(v.re, (m) => found.push({ path: "objective.vitals", text: v.fmt(m) }));

  return { rest, found };
}

const NOISE = new Set(
  "okay ok so and the a an um uh then next patient this is was on of in at to with he she they his her has had came come in now also right well yes no please".split(" "),
);

/** True when what is left still says something worth sending to the AI. */
export function isMeaningful(text: string): boolean {
  const words = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  return words.filter((w) => w.length >= 3 && !NOISE.has(w)).length >= 2;
}

// ---------- The parser ----------

export function parseDictation(text: string, note: SoapNote, learned: LearnedCue[]): ParseResult {
  const cues: Cue[] = [...builtInCues(), ...learned.map((c) => ({ phrase: c.phrase, field: c.field }))];
  const hits = findCueHits(text, cues);

  const placements: Placement[] = [];
  const loose: string[] = [];
  let cursor = 0;
  for (const [i, h] of hits.entries()) {
    loose.push(text.slice(cursor, h.start));
    const end = i + 1 < hits.length ? hits[i + 1].start : text.length;
    let content = text.slice(h.contentStart, end);
    if (SHORT_FIELDS.has(h.field)) {
      const [first, rest] = splitShort(content);
      content = first;
      loose.push(rest);
    }
    const cleaned = cleanSpoken(content);
    if (cleaned) placements.push({ path: h.field, text: cleaned, mode: h.replace ? "replace" : "append" });
    cursor = end;
  }
  loose.push(text.slice(cursor));

  const { rest, found } = extractPatterns(loose.join(" . "));
  for (const f of found) {
    const replace = f.path.startsWith("patient.");
    placements.push({ path: f.path, text: f.text, mode: replace ? "replace" : "append" });
  }

  const leftoverText = cleanSpoken(rest.replace(/(?:\s*[.,;:]\s*){2,}/g, ". ").replace(/^\s*[.,;:]\s*/, ""));
  return {
    note: applyPlacements(note, placements),
    placements,
    leftover: isMeaningful(leftoverText) ? leftoverText : "",
  };
}

export function applyPlacements(note: SoapNote, placements: Placement[]): SoapNote {
  const next: SoapNote = JSON.parse(JSON.stringify(note));
  for (const p of placements) {
    const [section, field] = p.path.split(".") as [keyof SoapNote, string];
    const fields = next[section] as Record<string, string>;
    const current = (fields[field] ?? "").trim();
    if (p.mode === "replace" || !current) fields[field] = p.text;
    else if (!current.toLowerCase().includes(p.text.toLowerCase())) {
      fields[field] = `${current.replace(/[.;,]$/, "")}${p.path === "objective.vitals" ? ", " : "; "}${p.text}`;
    }
  }
  return next;
}
