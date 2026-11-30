import type { Consultation, FieldSource } from "./consultation";
import { isGuidedSkip } from "./voiceCommands";
import { cleanSpoken, cueCount, exactCue, leadingCue, type LearnedCue } from "./parser";
import { FIELD_LABELS, fieldValue, type FieldPath, type SoapNote } from "./soap";

/**
 * Guided Session (on by default): the app prompts for one field at a time along the Guided Path,
 * and every phrase goes, verbatim, into the Current Field. No AI call while dictating.
 * See docs/design/guided-session.md.
 */

export const GUIDED_PATH: FieldPath[] = [
  "patient.name",
  "patient.age",
  "patient.sex",
  "subjective.chiefComplaint",
  "subjective.historyOfPresentIllness",
  "subjective.medications",
  "subjective.allergies",
  "objective.vitals",
  "objective.examination",
  "assessment.impression",
  "plan.plan",
];

/** One undoable step: "back" reverses the latest. */
type Step =
  | { kind: "fill"; path: FieldPath; before: string; after: string; beforeSource?: FieldSource; dictationIndex: number }
  | { kind: "skip"; path: FieldPath };

export type GuidedState = {
  on: boolean;
  /** The Current Field, or null when the Guided Path is done (time to sign). */
  current: FieldPath | null;
  /** Fields the Clinician said "skip" to: still Gaps, but the Guided Path moves past them. */
  skipped: FieldPath[];
  history: Step[];
};

export type GuidedOutcome =
  | { kind: "filled"; path: FieldPath }
  | { kind: "jumped"; path: FieldPath }
  | { kind: "skipped"; path: FieldPath }
  | { kind: "more"; path: FieldPath }
  | { kind: "undone"; path: FieldPath }
  | { kind: "changed-since"; path: FieldPath }
  | { kind: "nothing-to-skip" }
  | { kind: "nothing-to-undo" }
  | { kind: "nothing-to-continue" };

/** The first field on the Guided Path that is empty and not skipped, or null when the path is done. */
export function nextField(note: SoapNote, skipped: FieldPath[]): FieldPath | null {
  return GUIDED_PATH.find((p) => !fieldValue(note, p).trim() && !skipped.includes(p)) ?? null;
}

export function setGuided(c: Consultation, on: boolean): Consultation {
  const prior = c.guided ?? { on: false, current: null, skipped: [], history: [] };
  return { ...c, guided: { ...prior, on, current: on ? nextField(c.note, prior.skipped) : prior.current } };
}

const COMMAND = (phrase: string) => phrase.toLowerCase().replace(/[^\p{L}\p{M}\s]+/gu, " ").trim().replace(/\s+/g, " ");

/**
 * Handles one phrase in a Guided Session, in this order:
 * a command ("skip", "back", "more"), a Jump (a Section Cue alone), a Section Cue followed by
 * content, then anything else, verbatim, into the Current Field.
 * Returns null when the phrase is not the Guided Session's to handle (the path is done and it is content),
 * so the caller can treat it as free Dictation.
 */
export function handleGuidedPhrase(
  c: Consultation,
  phrase: string,
  learned: LearnedCue[],
): { consultation: Consultation; outcome: GuidedOutcome } | null {
  const g = c.guided;
  if (!g?.on) return null;
  const word = COMMAND(phrase);

  if (isGuidedSkip(phrase)) {
    if (!g.current) return { consultation: c, outcome: { kind: "nothing-to-skip" } };
    const skipped = [...g.skipped, g.current];
    return done(c, { ...g, skipped, current: nextField(c.note, skipped), history: [...g.history, { kind: "skip", path: g.current }] }, {
      kind: "skipped",
      path: g.current,
    });
  }

  if (word === "back") {
    const last = g.history[g.history.length - 1];
    if (!last) return { consultation: c, outcome: { kind: "nothing-to-undo" } };
    const history = g.history.slice(0, -1);
    if (last.kind === "skip") {
      return done(c, { ...g, history, skipped: g.skipped.filter((p) => p !== last.path), current: last.path }, {
        kind: "undone",
        path: last.path,
      });
    }
    // The field was edited (typed, or by the AI) after this phrase: keep that edit, just go back to the field.
    if (fieldValue(c.note, last.path) !== last.after) {
      return done(c, { ...g, history, current: last.path }, { kind: "changed-since", path: last.path });
    }
    const note = withValue(c.note, last.path, last.before);
    const fieldSources: Consultation["fieldSources"] = { ...c.fieldSources };
    if (last.beforeSource) fieldSources[last.path] = last.beforeSource;
    else delete fieldSources[last.path];
    const keep = (_: unknown, i: number) => i !== last.dictationIndex;
    return {
      consultation: {
        ...c,
        note,
        fieldSources,
        dictations: c.dictations.filter(keep),
        dictationFields: (c.dictationFields ?? c.dictations.map(() => null)).filter(keep),
        lastChanged: [last.path],
        guided: { ...g, history, current: last.path },
      },
      outcome: { kind: "undone", path: last.path },
    };
  }

  if (word === "more") {
    const lastFill = [...g.history].reverse().find((s) => s.kind === "fill");
    if (!lastFill) return { consultation: c, outcome: { kind: "nothing-to-continue" } };
    return done(c, { ...g, current: lastFill.path }, { kind: "more", path: lastFill.path });
  }

  // Several Section Cues in one phrase (a whole sectioned Dictation, or a loaded sample): free Dictation places it.
  if (cueCount(phrase, learned) >= 2) return null;

  const jump = exactCue(phrase, learned);
  if (jump) return done(c, { ...g, current: jump }, { kind: "jumped", path: jump });

  // A cue whose word is clinical content ("CBC with platelet count…" while the Plan is asked for) is an answer to
  // the Current Field, not a move away from it. A cue that only announces a field ("Allergies penicillin") still moves.
  const lead = leadingCue(phrase, learned);
  if (lead && !(lead.kept && g.current)) return fill(c, g, phrase, lead.path, lead.content, lead.replace);

  if (!g.current) return null;
  const text = /^(none|nothing|nil|no)$/.test(word) ? "None" : cleanSpoken(phrase);
  if (!text) return null;
  return fill(c, g, phrase, g.current, text, false);
}

function fill(c: Consultation, g: GuidedState, phrase: string, path: FieldPath, text: string, replace: boolean) {
  const before = fieldValue(c.note, path);
  const value = replace || !before.trim() ? text : `${before.replace(/[.;,]\s*$/, "")}; ${text}`;
  const note = withValue(c.note, path, value);
  const skipped = g.skipped.filter((p) => p !== path);
  const step: Step = { kind: "fill", path, before, after: value, beforeSource: c.fieldSources[path], dictationIndex: c.dictations.length };
  return {
    consultation: {
      ...c,
      note,
      fieldSources: { ...c.fieldSources, [path]: "parsed" as const },
      dictations: [...c.dictations, phrase.trim()],
      dictationFields: [...(c.dictationFields ?? c.dictations.map(() => null)), path],
      lastChanged: [path],
      keptWording: [],
      guided: { ...g, skipped, history: [...g.history, step], current: nextField(note, skipped) },
    },
    outcome: { kind: "filled" as const, path },
  };
}

function done(c: Consultation, guided: GuidedState, outcome: GuidedOutcome) {
  return { consultation: { ...c, guided }, outcome };
}

function withValue(note: SoapNote, path: FieldPath, value: string): SoapNote {
  const [section, field] = path.split(".") as [keyof SoapNote, string];
  return { ...note, [section]: { ...note[section], [field]: value } };
}

/** Short feedback for the Clinician after a Guided Session phrase. */
export function describeOutcome(o: GuidedOutcome): string {
  const label = (p: FieldPath) => FIELD_LABELS[p] ?? p;
  switch (o.kind) {
    case "filled":
      return `${label(o.path)} filled`;
    case "jumped":
      return `Now on ${label(o.path)}`;
    case "skipped":
      return `Skipped ${label(o.path)} for now`;
    case "more":
      return `Adding more to ${label(o.path)}`;
    case "undone":
      return `Undid ${label(o.path)}, say it again`;
    case "changed-since":
      return `${label(o.path)} was edited since, change it directly`;
    case "nothing-to-skip":
      return "Nothing left to skip, say “sign the note”";
    case "nothing-to-undo":
      return "Nothing to undo";
    case "nothing-to-continue":
      return "Nothing to add more to yet";
  }
}
