import { isKnownCuePhrase, normalisePhrase, type LearnedCue } from "./parser";
import { fieldValue, FIELD_PATHS, noteFields, type FieldPath, type SoapNote } from "./soap";

/**
 * The Clinician's memory: Learned Cues and Locked Terms picked up from AI calls.
 * Entries are only ever added by the app; only the Clinician can remove one.
 */
export type LockedTerm = { term: string; lockedAt: string };

export type Memory = { learnedCues: LearnedCue[]; lockedTerms: LockedTerm[] };

export const emptyMemory = (): Memory => ({ learnedCues: [], lockedTerms: [] });

const CUE_STOP = new Set(
  "he she it they the a an and or is was are were has had have with of in on at to for this that patient also then so okay है हैं का की के और यह ये कि में मे तो इसका इसको इसे".split(" "),
);

/** Fields a Learned Cue may point to. Patient details are found by patterns, never by learned phrases. */
const LEARNABLE = new Set(FIELD_PATHS.filter((p) => !p.startsWith("patient.")));

export type Learned = { cues: LearnedCue[]; terms: LockedTerm[] };

/** Adds the AI's suggestions to memory, keeping only those that the Clinician really said in the Leftover. */
export function learnFromLeftover(
  memory: Memory,
  leftover: string,
  suggested: { learnedCues: { phrase: string; field: string }[]; lockedTerms: string[] },
  now: string,
): { memory: Memory; learned: Learned } {
  const spoken = ` ${normalisePhrase(leftover)} `;
  const cues: LearnedCue[] = [];
  for (const s of suggested.learnedCues) {
    const phrase = normalisePhrase(s.phrase);
    const words = phrase.split(" ").filter(Boolean);
    if (!LEARNABLE.has(s.field as FieldPath)) continue;
    if (words.length < 1 || words.length > 5 || phrase.length < 3) continue;
    if (words.every((w) => CUE_STOP.has(w))) continue;
    if (!spoken.includes(` ${phrase} `)) continue;
    if (isKnownCuePhrase(phrase, [...memory.learnedCues, ...cues])) continue;
    cues.push({ phrase, field: s.field as FieldPath, learnedAt: now, example: leftover.slice(0, 160) });
  }

  const terms: LockedTerm[] = [];
  const known = new Set(memory.lockedTerms.map((t) => t.term.toLowerCase()));
  for (const raw of suggested.lockedTerms) {
    const term = raw.trim().replace(/[.,;:]+$/, "");
    const key = term.toLowerCase();
    if (term.length < 3 || term.length > 60 || term.split(/\s+/).length > 4) continue;
    if (known.has(key) || !containsTerm(leftover, term)) continue;
    known.add(key);
    terms.push({ term, lockedAt: now });
  }

  return {
    memory: { learnedCues: [...memory.learnedCues, ...cues], lockedTerms: [...memory.lockedTerms, ...terms] },
    learned: { cues, terms },
  };
}

export function containsTerm(text: string, term: string): boolean {
  const esc = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
  return new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${esc}(?![\\p{L}\\p{M}\\p{N}])`, "iu").test(text);
}

/**
 * Locked Term guard: a field that would lose a Locked Term keeps its old wording,
 * and only the AI's genuinely new sentences are added after it.
 */
export function guardLockedTerms(before: SoapNote, after: SoapNote, terms: LockedTerm[]): { note: SoapNote; kept: FieldPath[] } {
  const note: SoapNote = JSON.parse(JSON.stringify(after));
  const kept: FieldPath[] = [];
  for (const [path, newText] of noteFields(after)) {
    const oldText = fieldValue(before, path);
    if (!oldText.trim() || newText === oldText) continue;
    const lost = terms.some((t) => containsTerm(oldText, t.term) && !containsTerm(newText, t.term));
    if (!lost) continue;
    const additions = newText
      .split(/(?<=[.;])\s+/)
      .map((s) => s.trim())
      .filter((s) => s && overlap(s, oldText) < 0.6);
    const [section, field] = path.split(".") as [keyof SoapNote, string];
    (note[section] as Record<string, string>)[field] = [oldText.replace(/[.;]?\s*$/, ""), ...additions].join("; ");
    kept.push(path);
  }
  return { note, kept };
}

function overlap(sentence: string, reference: string): number {
  const words = (s: string) => (s.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).filter((w) => w.length > 2);
  const ws = words(sentence);
  if (ws.length === 0) return 1;
  const ref = new Set(words(reference));
  return ws.filter((w) => ref.has(w)).length / ws.length;
}
