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

/** `keep`: the cue word is part of what was said ("CVS S1 S2 heard"), so it stays in the field. */
type Cue = { phrase: string; field: FieldPath; anywhere?: boolean; keep?: boolean };

/**
 * Single English words that are common loanwords in Hinglish ("exam", "plan", "age"…) only count
 * at a clause start. These, multi-word cues and Hindi cues may also follow a Hindi word directly.
 */
const SAFE_AFTER_HINDI = new Set(["allergies", "allergy", "medications", "medication", "vitals", "diagnosis", "impression", "investigations", "hpi"]);
const afterHindiAllowed = (phrase: string) => /\s/.test(phrase) || /[^\x00-\x7F]/.test(phrase) || SAFE_AFTER_HINDI.has(phrase);

/** Fields that hold one short statement: their content ends at the end of the sentence. */
const SHORT_FIELDS = new Set<FieldPath>(["subjective.chiefComplaint", "subjective.allergies", "patient.age", "patient.sex"]);

const BUILT_IN: Record<string, string[]> = {
  "patient.age": ["age"],
  "patient.sex": ["sex", "gender"],
  "subjective.chiefComplaint": [
    "chief complaint",
    "chief complaints",
    "presenting complaint",
    "complaining of",
    "complains of",
    "c/o",
    "complaints",
    "complaint of",
    "presenting with",
    "presents with",
    "came with",
    "comes with",
    "takleef",
    "pareshani",
    "मुख्य शिकायत",
    "शिकायत",
    "तकलीफ",
    "परेशानी",
  ],
  "subjective.historyOfPresentIllness": [
    "history of present illness",
    "history of presenting illness",
    "history of presenting complaint",
    "present illness",
    "hpi",
    "for the last",
    "duration",
  ],
  "subjective.pastMedicalHistory": [
    "past medical history",
    "past history",
    "medical history",
    "pmh",
    "known case of",
    "k/c/o",
    "h/o",
    "past illness",
    "comorbidities",
    "co-morbidities",
    "purani bimari",
    "pehle se",
    "पुरानी बीमारी",
  ],
  "subjective.medications": [
    "medications",
    "medication",
    "current medications",
    "meds",
    "drug history",
    "drug hx",
    "on medication",
    "currently on",
    "taking",
    "dawai",
    "dawaiyan",
    "dawa",
    "दवाइयां",
    "दवाई",
    "दवा",
  ],
  "subjective.allergies": ["allergies", "allergy", "allergy hai", "allergic to", "drug allergies", "known allergies", "एलर्जी"],
  "subjective.familyHistory": ["family history", "family hx", "fhx", "in the family", "ghar mein", "parivaar mein", "परिवार में"],
  "subjective.personalHistory": ["personal history", "social history", "shx", "habits", "smoker", "alcohol", "diet", "sleep", "bowel and bladder"],
  "subjective.reviewOfSystems": ["review of systems", "systemic review", "ros"],
  "objective.vitals": ["vitals", "vital signs"],
  "objective.examination": [
    "on examination patient",
    "on examination",
    "general examination",
    "systemic examination",
    "examination",
    "physical exam",
    "on exam",
    "exam",
    "o/e",
    "cvs",
    "rs",
    "p/a",
    "per abdomen",
    "cns",
    "jaanch mein",
    "जांच में",
  ],
  "objective.investigations": [
    "investigations",
    "lab results",
    "test results",
    "labs",
    "reports",
    "report shows",
    "report",
    "test",
    "blood test",
    "cbc",
    "x-ray",
    "x ray",
    "xray",
    "usg",
    "ecg",
    "रिपोर्ट",
  ],
  "assessment.impression": [
    "assessment",
    "impression",
    "provisional diagnosis",
    "working diagnosis",
    "diagnosis",
    "dx",
    "ddx",
    "differential",
    "differentials",
    "probably",
    "suspected",
    "case of",
  ],
  "plan.plan": [
    "plan",
    "management",
    "treatment plan",
    "advice",
    "advised",
    "advise",
    "prescribe",
    "prescribed",
    "start",
    "follow up",
    "follow-up",
    "review after",
    "come back",
    "next visit",
    "medicines",
    "rx",
    "salah",
    "ilaaj",
    "dawai likhi",
    "dobara aana",
    "सलाह",
    "इलाज",
    "फिर से आना",
  ],
};

/** Cues whose word belongs in the field ("Smoker for 10 years", "CBC shows Hb 10", "Follow up after 5 days"). */
const KEEP = new Set([
  "smoker", "alcohol", "diet", "sleep", "bowel and bladder", "cvs", "rs", "p/a", "per abdomen", "cns",
  "blood test", "cbc", "x-ray", "x ray", "xray", "usg", "ecg", "probably", "suspected", "start", "follow up",
  "follow-up", "review after", "come back", "next visit", "for the last", "dobara aana", "फिर से आना",
]);

/** Abbreviations are unambiguous, so they count anywhere, not only at clause starts. */
const ANYWHERE = new Set(["c/o", "k/c/o", "hpi", "pmh", "fhx", "shx", "ros", "o/e"]);

export function builtInCues(): Cue[] {
  return Object.entries(BUILT_IN).flatMap(([field, phrases]) =>
    phrases.map((phrase) => ({ phrase, field: field as FieldPath, anywhere: ANYWHERE.has(phrase), keep: KEEP.has(phrase) })),
  );
}

export function isKnownCuePhrase(phrase: string, learned: LearnedCue[]): boolean {
  const p = normalisePhrase(phrase);
  return builtInCues().some((c) => c.phrase === p) || learned.some((c) => c.phrase === p);
}

/** Keeps letters in any script (Devanagari vowel signs included), so Hindi phrases survive. */
export function normalisePhrase(phrase: string): string {
  return phrase.toLowerCase().replace(/[^\p{L}\p{M}\p{N}/' ]+/gu, " ").replace(/\s+/g, " ").trim();
}

/** Devanagari letters and signs. */
const DEVA = "\\u0900-\\u097F";
/** A letter of any script, for word boundaries that work in Hindi too. */
const WORD = "\\p{L}\\p{M}\\p{N}";
/** Sentence and clause ends, including the Hindi full stop (danda). */
const CLAUSE_END = ".,;:!?\\n\u0964";

const FILLERS = "(?:okay|ok|so|and|um+|uh+|now|then|also|next|right)";
const CORRECTION = "(change|correct|update|replace)";
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&").replace(/ /g, "\\s+");

/** `kept`: the cue's own word stays in the content ("CBC shows Hb 10"), so it is clinical content as much as a cue. */
type Hit = { start: number; contentStart: number; field: FieldPath; replace: boolean; kept: boolean };

function findCueHits(text: string, cues: Cue[]): Hit[] {
  const hits: Hit[] = [];
  for (const cue of cues) {
    const body = `${esc(cue.phrase)}(?![${WORD}])`;
    // A cue counts at a clause start, or right after Hindi words: switching from Hindi to a
    // section word (English or Hindi) mid-sentence is itself a strong signal.
    const lead = cue.anywhere
      ? `(?:^|(?<![${WORD}]))`
      : `(?:^|(?<=[${CLAUSE_END}])${afterHindiAllowed(cue.phrase) ? `|(?<=[${DEVA}]\\s+)` : ""})\\s*(?:${FILLERS}\\s*,?\\s+)*`;
    const re = new RegExp(
      `${lead}(?:${CORRECTION}\\s+(?:the\\s+)?)?(${body})(?:\\s*(?:to|as|with|is|are|was|were|of|में|मे)(?![${WORD}]))?\\s*[:\\-–]?\\s*`,
      "giud",
    );
    for (const m of text.matchAll(re)) {
      const kept = !!cue.keep && !m[1];
      const contentStart = kept ? m.indices![2][0] : m.index! + m[0].length;
      hits.push({ start: m.index!, contentStart, field: cue.field, replace: Boolean(m[1]), kept });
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
    // Hindi connectives at the edges: "यह है कि …", "… है और", "… hai"
    .replace(/^(?:(?:यह|ये|है|कि|का|की|के|में|मे|तो|और)(?=\s|$)[\s,]*)+/u, "")
    .replace(/(?:[\s,]+(?:है|हैं|और|तथा|hai|aur|and))+[\s।.]*$/iu, "")
    .replace(/[\s।]+$/u, "")
    .trim();
  return t ? t[0].toUpperCase() + t.slice(1) : "";
}

/** Splits short-field content at the end of its first sentence; the rest returns to the stream. */
function splitShort(content: string): [string, string] {
  const m = content.match(/^(.*?[.!?\u0964])(\s+|$)([\s\S]*)$/u);
  return m ? [m[1], m[3]] : [content, ""];
}

// ---------- Patterns for text under no cue ----------

const fmtTemp = (value: string, unit?: string) => `Temp ${value}${unit && /^c/i.test(unit) ? "°C" : unit && /^f/i.test(unit) ? "°F" : ""}`;

const VITALS: { re: RegExp; fmt: (m: RegExpMatchArray) => string }[] = [
  { re: /\b(?:bp|blood pressure|pressure)\s*(?:is|of|was)?\s*(\d{2,3})\s*(?:\/|over|by)\s*(\d{2,3})\b/gi, fmt: (m) => `BP ${m[1]}/${m[2]}` },
  { re: /बीपी\s*(\d{2,3})\s*(?:\/|बटा|by)\s*(\d{2,3})(?![\p{N}])/gu, fmt: (m) => `BP ${m[1]}/${m[2]}` },
  { re: /\b(?:pulse|heart rate|hr|pulse rate)\s*(?:is|of|was)?\s*(\d{2,3})\b(?:\s*(?:bpm|per minute|per min|\/min))?/gi, fmt: (m) => `HR ${m[1]}` },
  // "bukhar 101": only a number that can be a temperature, so "bukhar 3 din se" stays a duration.
  { re: /(?:\b(?:bukhar|bukhaar|fever of)|बुखार)\s*(?:hai|है|of)?\s*((?:9[5-9]|10[0-7]|3[5-9]|4[0-2])(?:\.\d)?)(?![\p{N}])\s*(?:°\s*)?([cf](?![\p{L}])|degrees?)?/giu, fmt: (m) => fmtTemp(m[1], m[2]) },
  { re: /\b(blood sugar|sugar|rbs|fbs|ppbs|grbs|cbg)\s*(?:is|of|was)?\s*(\d{2,3})\b(?:\s*mg\s*\/?\s*dl\b)?/gi, fmt: (m) => `${SUGAR[m[1].toLowerCase()] ?? "RBS"} ${m[2]} mg/dL` },
  { re: /\b(?:height|ht)\s*(?:is|of|was)?\s*(\d{2,3}(?:\.\d+)?)\s*(cm|cms|centimet(?:er|re)s?|ft|feet)?\b/gi, fmt: (m) => `Ht ${m[1]}${m[2] ? (/^(ft|feet)$/i.test(m[2]) ? " ft" : " cm") : ""}` },
  { re: /\bbmi\s*(?:is|of|was)?\s*(\d{1,2}(?:\.\d)?)\b/gi, fmt: (m) => `BMI ${m[1]}` },
  { re: /\b(?:temp|temperature)\s*(?:is|of|was)?\s*(\d{2,3}(?:\.\d)?)\s*(?:°\s*)?([cf]|degrees?(?:\s+(?:celsius|fahrenheit))?)?\b/gi, fmt: (m) => fmtTemp(m[1], m[2]) },
  { re: /\b(?:sats|spo2|sp o2|oxygen saturation|saturation|saturating)\s*(?:is|of|was|at)?\s*(\d{2,3})\s*(?:%|percent)?(?:\s+on\s+room\s+air)?/gi, fmt: (m) => `SpO2 ${m[1]}%` },
  { re: /\b(?:rr|respiratory rate|resp rate)\s*(?:is|of|was)?\s*(\d{1,2})\b/gi, fmt: (m) => `RR ${m[1]}` },
  { re: /\b(?:weight|weighs)\s*(?:is|of|was)?\s*(\d{2,3}(?:\.\d)?)\s*(?:kg|kilos?|kilograms?)\b/gi, fmt: (m) => `Wt ${m[1]} kg` },
];

const SUGAR: Record<string, string> = { fbs: "FBS", ppbs: "PPBS", grbs: "GRBS", cbg: "CBG" };

/** Clause text that may hold a decimal ("2.5 ml") but stops at a sentence or clause end. */
const CLAUSE = "(?:[^.;\\n\u0964]|\\.(?=\\d))";
/** Word edges that work in any script (`\\b` only knows ASCII). */
const START = "(?<![\\p{L}\\p{M}\\p{N}])";
const END = "(?![\\p{L}\\p{M}\\p{N}])";
const FORM = "(?:tab|tabs|tablet|tablets|cap|caps|capsule|capsules|syrup|syp|syr|inj|injection|(?:eye|ear|nasal) drops|ointment|oint|गोली)";
const DOSE = "\\d+(?:\\.\\d+)?\\s*(?:mg|mcg|gm?|ml|iu)";
const FREQ =
  "(?:od|bd|bid|tds|tid|qid|hs|sos|stat|once (?:a day|daily)|twice (?:a day|daily)|thrice (?:a day|daily)|\\d-\\d-\\d|morning[- ](?:and )?night|din (?:mein|me) (?:ek|do|teen) baar|subah shaam|raat ko|दिन में (?:एक|दो|तीन) बार|सुबह शाम|रात को)";
/**
 * "Tab paracetamol 650 TDS x 5 days" (a form word, a name, and a dose or frequency in the same clause),
 * and "Paracetamol 650 mg twice daily" (a dose with a unit and a frequency). "Took a tablet yesterday" stays out.
 */
const PRESCRIPTIONS = [
  new RegExp(`${START}${FORM}\\.?\\s+\\p{L}(?=${CLAUSE}*?(?:${DOSE}${END}|${START}${FREQ}${END}))${CLAUSE}*`, "giu"),
  new RegExp(`${START}\\p{L}[\\p{L}\\d-]*(?:\\s+\\p{L}[\\p{L}\\d-]*)?\\s+${DOSE}${END}${CLAUSE}*?${START}${FREQ}${END}${CLAUSE}*`, "giu"),
];

const SEX: Record<string, string> = {
  male: "Male", man: "Male", boy: "Male", m: "Male", ladka: "Male", gentleman: "Male",
  female: "Female", woman: "Female", girl: "Female", f: "Female", ladki: "Female", lady: "Female",
  पुरुष: "Male", आदमी: "Male", लड़का: "Male", महिला: "Female", औरत: "Female", लड़की: "Female",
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
  // Hindi: "बंदे का नाम राकेश है", "मरीज़ का नाम राकेश कुमार है"
  take(/नाम\s+([\u0900-\u097F]+(?:\s+(?!है)[\u0900-\u097F]+){0,2})\s+है/gu, (m) =>
    found.push({ path: "patient.name", text: m[1] }),
  );
  // A capitalised name opening a sentence, right before the age: "Anita Desai, 40 year old woman".
  take(/(?:^|(?<=[.!?\u0964]\s))\s*([A-Z][a-zA-Z'-]+(?:\s+[A-Z][a-zA-Z'-]+){1,3}),\s*(?=\d{1,3}\s*[- ]?\s*(?:years?|yrs?|yo|y\/o|saal)\b)/g, (m) =>
    found.push({ path: "patient.name", text: m[1] }),
  );
  // "52 year old male", "28 saal ki female", "a 45-year-old woman", "40 साल का आदमी"
  take(
    /\b(\d{1,3})\s*[- ]?\s*(?:years?|yrs?|yo|y\/o|saal|साल)(?:\s*[- ]?\s*old)?(?:\s+(?:ka|ki|ke|का|की|के))?(?:\s+(male|female|man|woman|boy|girl|ladka|ladki|gentleman|lady|पुरुष|आदमी|लड़का|महिला|औरत|लड़की))?(?![\p{L}\p{M}\p{N}])/giu,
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
  for (const re of PRESCRIPTIONS) take(re, (m) => found.push({ path: "plan.plan", text: cleanSpoken(m[0]) }));
  for (const v of VITALS) take(v.re, (m) => found.push({ path: "objective.vitals", text: v.fmt(m) }));

  return { rest, found };
}

const NOISE = new Set(
  (
    "okay ok so and the a an um uh then next patient this is was on of in at to with he she they his her has had came come in now also right well yes no please " +
    "thanks thank you good fine alright haan han ji accha acha achha theek thik chalo bas हाँ हां जी अच्छा ठीक चलो " +
    "बंदे बंदा बंदी का की के है हैं और यह ये कि इसका इसकी इसके इनका उसका मरीज मरीज़ पेशेंट तो भी में मे नाम थोड़ा थोड़ी अभी hai aur ka ki ke"
  ).split(" "),
);

/** True when what is left still says something worth sending to the AI. */
export function isMeaningful(text: string): boolean {
  const words = text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  return words.filter((w) => w.length >= 3 && !NOISE.has(w)).length >= 2;
}

// ---------- An unlabelled symptom ----------

/** Symptom words that open a Chief Complaint. Add a line to teach a new one. */
const SYMPTOMS = [
  "fever", "cough", "cold", "headache", "head ache", "pain", "body ache", "body pain", "vomiting", "nausea",
  "loose motions", "loose stools", "diarrhoea", "diarrhea", "breathlessness", "shortness of breath", "giddiness",
  "dizziness", "weakness", "fatigue", "sore throat", "throat pain", "chest pain", "abdominal pain", "stomach pain",
  "back pain", "joint pain", "burning micturition", "rash", "itching", "swelling", "palpitations", "runny nose",
  "bukhar", "bukhaar", "khansi", "khaasi", "zukam", "sir dard", "sar dard", "pet dard", "dard", "ulti", "chakkar",
  "kamzori", "jalan", "दर्द", "बुखार", "खांसी", "खाँसी", "जुकाम", "सिर दर्द", "पेट दर्द", "उल्टी", "चक्कर", "कमजोरी",
];
const SYMPTOM_LEAD = "(?:(?:patient|he|she|has|having|had|with|mild|severe|high|low|grade|sudden|c/o|ko|mujhe|use)\\s+)*";
const SYMPTOM_START = new RegExp(`^${SYMPTOM_LEAD}(?:${SYMPTOMS.map(esc).join("|")})(?![\\p{L}\\p{M}\\p{N}])`, "iu");
const NEGATED = /(?:^|[\s,])(?:no|not|denies|without|nil|nahi|nahin|नहीं)(?=[\s,.]|$)/iu;

/** Unplaced words that open with a symptom and are short fill an empty Chief Complaint, so they never become a Leftover. */
function symptomComplaint(leftover: string, note: SoapNote): string | null {
  if (!leftover || note.subjective.chiefComplaint.trim()) return null;
  if (leftover.split(/\s+/).length > 12 || NEGATED.test(leftover)) return null;
  return SYMPTOM_START.test(leftover) ? leftover : null;
}

// ---------- The parser ----------

function allCues(learned: LearnedCue[]): Cue[] {
  return [...builtInCues(), ...learned.map((c) => ({ phrase: c.phrase, field: c.field }))];
}

/** How many Section Cues a phrase contains: two or more means a multi-section Dictation. */
export function cueCount(phrase: string, learned: LearnedCue[]): number {
  return findCueHits(phrase, allCues(learned)).length;
}

/** The field a phrase names when it is exactly a Section Cue and nothing else ("Allergies."), else null. */
export function exactCue(phrase: string, learned: LearnedCue[]): FieldPath | null {
  const p = normalisePhrase(phrase);
  return allCues(learned).find((c) => c.phrase === p)?.field ?? null;
}

/**
 * A Section Cue at the very start of a phrase, followed by content ("Allergies penicillin",
 * "change allergies to sulfa drugs"). The rest of the phrase is the content, verbatim.
 * `kept` says the cue's word is part of the content ("CBC with platelet count").
 */
export function leadingCue(
  phrase: string,
  learned: LearnedCue[],
): { path: FieldPath; content: string; replace: boolean; kept: boolean } | null {
  const first = findCueHits(phrase, allCues(learned))[0];
  if (!first || phrase.slice(0, first.start).trim()) return null;
  const content = cleanSpoken(phrase.slice(first.contentStart));
  return content ? { path: first.field, content, replace: first.replace, kept: first.kept } : null;
}

export function parseDictation(text: string, note: SoapNote, learned: LearnedCue[]): ParseResult {
  const hits = findCueHits(text, allCues(learned));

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

  let leftoverText = cleanSpoken(rest.replace(/(?:\s*[.,;:]\s*){2,}/g, ". ").replace(/^\s*[.,;:]\s*/, ""));
  const complaint = symptomComplaint(leftoverText, applyPlacements(note, placements));
  if (complaint) {
    placements.push({ path: "subjective.chiefComplaint", text: complaint, mode: "append" });
    leftoverText = "";
  }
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
