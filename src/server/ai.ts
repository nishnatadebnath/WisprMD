import "server-only";
import { ApiError, GoogleGenAI, ThinkingLevel, type GenerateContentResponse } from "@google/genai";
import { z } from "zod";
import {
  LeftoverResultSchema,
  ReviewResultSchema,
  type LeftoverResult,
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

const REVIEW_SYSTEM = `You are the safety reviewer inside WisprMD, a voice-first case-taking tool for clinicians.
The Clinician is about to sign this SOAP Note. Check the whole note for Red Flags and for complaint-specific Gaps. Do not change the note.

${SHARED_RULES}`;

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
