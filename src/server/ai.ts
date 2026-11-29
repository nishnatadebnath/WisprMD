import "server-only";
import { ApiError, GoogleGenAI, ThinkingLevel, type GenerateContentResponse } from "@google/genai";
import { z } from "zod";
import {
  LeftoverResultSchema,
  NarrationResultSchema,
  ReviewResultSchema,
  type LeftoverResult,
  type NarrationResult,
  type ReviewResult,
} from "@/domain/consultation";
import { FIELD_LABELS, type SoapNote } from "@/domain/soap";

/**
 * The fastest and cheapest current model: in testing it answered in ~2 s while the larger models were
 * overloaded or timing out. Override with GEMINI_MODEL.
 */
const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
/** Used when the main model is overloaded (503), rate limited (429) or too slow, so a live demo keeps working. */
const FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || "gemini-4-hydrogen";
/** Per-attempt time limit before handing over to the next attempt. */
const ATTEMPT_TIMEOUT_MS = 20000;

export class MissingApiKeyError extends Error {
  constructor() {
    super("Missing GEMINI_API_KEY on the server.");
  }
}

// Reads GEMINI_API_KEY (or GOOGLE_API_KEY). Created lazily so a missing key is a clear error on first use.
let client: GoogleGenAI | null = null;
function gemini(): GoogleGenAI {
  if (!process.env.GEMINI_API_KEY && !process.env.GOOGLE_API_KEY) throw new MissingApiKeyError();
  return (client ??= new GoogleGenAI({}));
}

export type Known = {
  redFlags: { key: string; title: string }[];
  gaps: { key: string; question: string }[];
  lockedTerms: string[];
};

const FIELDS = Object.entries(FIELD_LABELS)
  .map(([path, label]) => `${path} (${label})`)
  .join(", ");

const SHARED_RULES = `Rules for gaps:
- At most 4 short follow-up questions specific to this chief complaint that a careful clinician would still ask (e.g. for chest pain: exertional? radiation to jaw?).
- Do not repeat these baseline items, which are checked separately: chief complaint, onset/progression, past medical history, medications, allergies, vitals, examination, assessment, plan.
- key: a short stable kebab-case id. Reuse the exact key from <existing_gaps> for the same question. Drop a gap once the note covers it.

Rules for redFlags:
- Only combinations of findings in the note that suggest an urgent or dangerous condition the Clinician must not miss (e.g. chest pain + radiation to arm + sweating -> possible acute coronary syndrome).
- key: a stable kebab-case id. If a Red Flag in <existing_red_flags> still applies, reuse its exact key and title. title: a few words. reason: one sentence naming the findings.
- addressedInNote: true only if the note's assessment or plan explicitly deals with it (e.g. ECG and troponin ordered).
- Return an empty list if nothing is concerning.`;

const LEFTOVER_SYSTEM = `You are the structuring engine inside WisprMD, a voice-first case-taking tool for clinicians.
A local parser has already placed the parts of the Clinician's Dictation that had section words; those fields hold the Clinician's exact words.
You receive the current SOAP Note (JSON) and the Leftover: the part of the Dictation the parser could not place (run-on speech, possibly mixed languages such as Hindi/English, possibly a correction like "actually it was two weeks ago").
Return the full updated SOAP Note, Gaps, Red Flags, and what to learn about how this Clinician speaks.

Fields: ${FIELDS}.

Rules for the SOAP Note:
- Place only what the Leftover says. Never invent findings, diagnoses or plans. If the Clinician has not stated an assessment or a plan, leave those fields as they are.
- Do not change any field the Leftover does not add to or correct. A correction replaces the old value; new information is added after the existing text.
- Keep the Clinician's own clinical words. Every phrase in <locked_terms> that appears in a field must still appear in it, exactly.
- Everything you write must be in concise clinical English. Translate any Hindi or other non-English words; never copy them into the note (e.g. "Teen din se fever hai" -> "Fever for 3 days"; "Koi regular medicine nahi leti" -> "No regular medications"). Clinical shorthand is fine (e.g. "BP 150/95, HR 104").
- Put each finding in its proper field: what the Patient reports goes in Subjective; what the Clinician observes or measures (e.g. "throat is red", "chest clear") goes in objective.examination.

Rules for learnedCues (how this Clinician introduces a field):
- For each piece of the Leftover you placed that the Clinician introduced with a lead-in phrase (e.g. "presenting with" before the complaint, "on auscultation" before an exam finding, "we'll start" before a plan), return that phrase exactly as spoken (1-4 words) and the field it introduced.
- Only phrases that would introduce the same field again in future dictations. Never pronouns, names, or ordinary words like "he has". Return an empty list if there are none.

Rules for lockedTerms (the Clinician's specific clinical words):
- Specific clinical terms the Clinician said in the Leftover, exactly as spoken: symptoms, signs, findings, diagnoses, drug names with doses (e.g. "dyspnoea", "crepitus", "metformin 500 mg"). At most 8. Not common words.

${SHARED_RULES}`;

const PROBLEM_RULES = `Rules for possibleProblems (suggestions for the Clinician only; never part of the note):
- 3 to 5 health problems a careful clinician would consider, most relevant first. Return an empty list if the information is too thin.
- name: the problem in standard clinical terms. because: the specific findings from the history that point to it. toCheck: what would confirm or rule it out (a question, an examination or a test).
- No likelihoods, percentages or certainty words. key: a stable kebab-case id.`;

const REFERRAL_RULES = `Rules for referrals (Referral Suggestions for the Clinician only; never part of the note):
- At most 2 specialties to refer the Patient to, only when specific findings give a clear reason a specialist is needed beyond what this Clinician can do. Most Consultations need none: return [] unless there is a specific reason.
- Non-urgent onward care only. Never suggest a referral for an emergency; urgent danger is a Red Flag, not a referral.
- specialty: one of the allowed values exactly. because: one short phrase naming the specific findings (e.g. "Exertional chest heaviness with BP 150/95"). No likelihoods or certainty words.`;

const REVIEW_SYSTEM = `You are the safety reviewer inside WisprMD, a voice-first case-taking tool for clinicians.
The Clinician is about to sign this SOAP Note. Check the whole note for Red Flags and complaint-specific Gaps, and suggest Possible Problems and Referral Suggestions. Do not change the note.

${SHARED_RULES}

${PROBLEM_RULES}

${REFERRAL_RULES}`;

const NARRATION_SYSTEM = `You are the history-taking engine inside WisprMD. A Patient has told their own story, in their own words and possibly in Hindi or a Hindi/English mix, before seeing the Clinician.
Turn it into a standardized, physician-readable history. You receive the current patient details and Subjective section (JSON), what the Patient has said so far, and possibly their answers to Follow-up Questions.

Rules for patient and subjective (return every field; "" when not mentioned):
- Concise clinical English, third person, whatever language was spoken. Translate everything. Normalise durations ("since Tuesday" -> "x 4 days" only if the day is clear; otherwise keep "since Tuesday").
- chiefComplaint: the main problem and its duration in clinical terms (e.g. "Chest heaviness x 4 days"). chiefComplaintQuote: the Patient's own words for the main complaint only, exactly as said, in the original language, at most 10 words (e.g. "seene mein bahut tez dard").
- historyOfPresentIllness: onset, course, character, aggravating/relieving factors, associated symptoms, as told.
- pastMedicalHistory, medications (drug, dose, frequency if said), allergies, familyHistory, personalHistory (diet, appetite, sleep, bowel and bladder, smoking/alcohol/tobacco, occupation, living situation), reviewOfSystems (other symptoms mentioned or explicitly denied).
- Record only what the Patient said. No interpretation, no diagnoses, no medical judgement in these fields. Keep anything already in the current fields unless the Patient corrects it.
- Never write that something was "not mentioned" or "not reported": leave it out, or leave the field "". Only record a denial the Patient actually said (e.g. "No vomiting").
- patient.name: the Patient's own name, only if they said it (e.g. "mera naam Sunita hai" -> "Sunita"), in Latin script, capitalised. Never guess it.
- patient.age: the number of years only (e.g. "38"). patient.sex: "Male" or "Female" when clear.

Rules for followUpQuestions:
- Only when asked for (see the request). At most 3 short, plain-language questions about important history the Patient has not mentioned (e.g. regular medicines, allergies, how long it has been going on). Each in simple English (en) and simple Hindi in Devanagari (hi). Return [] when not asked for or nothing important is missing.

Rules for urgent:
- isUrgent true only if the Patient describes, happening now or very recently, one of: chest pain or pressure, severe breathlessness, signs of stroke (face drooping, arm weakness, speech trouble), heavy bleeding, fainting or seizure, severe allergic reaction, or thoughts of self-harm or suicide. reason: a few words naming it. Otherwise false and "".

${SHARED_RULES}

${PROBLEM_RULES}

${REFERRAL_RULES}`;

function knownBlock(known: Known): string {
  return (
    `<existing_red_flags>\n${JSON.stringify(known.redFlags)}\n</existing_red_flags>\n\n` +
    `<existing_gaps>\n${JSON.stringify(known.gaps)}\n</existing_gaps>\n\n` +
    `<locked_terms>\n${JSON.stringify(known.lockedTerms)}\n</locked_terms>`
  );
}

export async function placeLeftover(note: SoapNote, leftover: string, known: Known): Promise<LeftoverResult> {
  const contents =
    `<current_soap_note>\n${JSON.stringify(note, null, 2)}\n</current_soap_note>\n\n${knownBlock(known)}\n\n` +
    `<leftover>\n${leftover}\n</leftover>`;
  return generate(LEFTOVER_SYSTEM, contents, LeftoverResultSchema);
}

export async function structureNarration(
  current: Pick<SoapNote, "patient" | "subjective">,
  transcript: string[],
  askFollowUps: boolean,
  known: Known,
): Promise<NarrationResult> {
  const said = transcript.map((t, i) => (i === 0 ? `Narration: ${t}` : `Answers to Follow-up Questions: ${t}`)).join("\n\n");
  const contents =
    `<current>\n${JSON.stringify(current, null, 2)}\n</current>\n\n${knownBlock(known)}\n\n` +
    `<patient_said>\n${said}\n</patient_said>\n\n` +
    `<request>${askFollowUps ? "Ask Follow-up Questions if important history is missing." : "Do not ask Follow-up Questions; return []."}</request>`;
  return generate(NARRATION_SYSTEM, contents, NarrationResultSchema);
}

export async function reviewNote(note: SoapNote, known: Known): Promise<ReviewResult> {
  const contents = `<soap_note>\n${JSON.stringify(note, null, 2)}\n</soap_note>\n\n${knownBlock(known)}`;
  return generate(REVIEW_SYSTEM, contents, ReviewResultSchema);
}

async function generate<T extends z.ZodType>(system: string, contents: string, schema: T): Promise<z.infer<T>> {
  // Gemini accepts a subset of JSON Schema; drop the meta "$schema" key Zod adds.
  const { $schema: _meta, ...jsonSchema } = z.toJSONSchema(schema);
  void _meta;
  const response = await generateWithFallback(system, contents, jsonSchema);
  const text = response.text;
  if (!text) throw new Error("The AI returned no result (it may have been blocked). Please try again.");
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error("The AI returned an unreadable result. Please try again.");
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) throw new Error("The AI returned an incomplete result. Please try again.");
  return parsed.data;
}

/** Tries the main model twice, then the fallback model, but only for overload (503), rate-limit (429) or time-out errors. */
async function generateWithFallback(system: string, contents: string, jsonSchema: object): Promise<GenerateContentResponse> {
  const attempts = [MODEL, MODEL, ...(FALLBACK_MODEL && FALLBACK_MODEL !== MODEL ? [FALLBACK_MODEL] : [])];
  let lastError: unknown;
  for (const [i, model] of attempts.entries()) {
    try {
      return await gemini().models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: system,
          responseMimeType: "application/json",
          responseJsonSchema: jsonSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          // The last attempt gets longer: there is nothing left to fall back to.
          httpOptions: { timeout: i === attempts.length - 1 ? ATTEMPT_TIMEOUT_MS * 2 : ATTEMPT_TIMEOUT_MS },
        },
      });
    } catch (error) {
      lastError = error;
      const busy = error instanceof ApiError && (error.status === 503 || error.status === 429);
      const timedOut = error instanceof Error && /timeout|timed out|aborted/i.test(`${error.name} ${error.message}`);
      if (!busy && !timedOut) throw error;
      console.warn(`[ai] ${model} ${timedOut ? "timed out" : "busy"}, attempt ${i + 1} of ${attempts.length}`);
      if (i === 0) await new Promise((r) => setTimeout(r, 800));
    }
  }
  throw lastError;
}

/** Maps any AI failure to a status and a message the Clinician can act on. */
export function aiErrorResponse(error: unknown): Response {
  console.error("[ai]", error instanceof Error ? error.message : error);
  const json = (message: string, status: number) => Response.json({ error: message }, { status });
  if (error instanceof MissingApiKeyError) return json(error.message, 500);
  if (error instanceof ApiError) {
    if (error.status === 401 || error.status === 403 || (error.status === 400 && /api key/i.test(error.message))) {
      return json("Invalid GEMINI_API_KEY on the server.", 500);
    }
    if (error.status === 404) return json("Gemini model not found. Check GEMINI_MODEL.", 500);
    if (error.status === 429) return json("Rate limited by Gemini. Try again in a moment.", 429);
    if (error.status === 503) return json("Gemini is overloaded right now. Try again in a moment.", 503);
    return json(`Gemini error (${error.status}).`, 502);
  }
  if (error instanceof Error && /timeout|timed out|aborted/i.test(`${error.name} ${error.message}`)) {
    return json("Gemini took too long. Try again.", 504);
  }
  return json(error instanceof Error ? error.message : "Unknown error.", 500);
}
