import type { Consultation, FieldSource } from "./consultation";
import type { LearnedCue } from "./parser";
import { noteFields, type SoapNote } from "./soap";

/**
 * Time-saved analytics. Every figure is an estimate shown with its formula:
 *   Time Saved = Typing Estimate (words ÷ typing speed) − Active Time (Clinician actions, gaps over 2 min left out).
 */

export const DEFAULT_WPM = 40;

/** A calendar day in the Clinician's own time zone (YYYY-MM-DD), so a note signed after midnight lands on the right day. */
export function localDay(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
/** Gaps between Clinician actions longer than this are idle time, not work. */
export const IDLE_GAP_MS = 2 * 60_000;

export type AnalyticsSettings = { wpm: number; includeDemo: boolean };
export const defaultAnalyticsSettings = (): AnalyticsSettings => ({ wpm: DEFAULT_WPM, includeDemo: true });

/** Appends a Clinician action timestamp to a Consultation. Patient Narration never calls this. */
export function recordActivity(c: Consultation, now: string): Consultation {
  return { ...c, activity: [...(c.activity ?? []), now] };
}

/**
 * Appends an action after which the Clinician is not working (handing the device to the Patient):
 * the gap that follows it never counts, however short.
 */
export function recordBreak(c: Consultation, now: string): Consultation {
  return { ...c, activity: [...(c.activity ?? []), `break:${now}`] };
}

/** Active Time: the sum of gaps between consecutive Clinician actions, leaving out gaps over 2 minutes and gaps after a break. */
export function activeMs(activity: string[]): number {
  const entries = activity
    .map((a) => ({ t: Date.parse(a.replace(/^break:/, "")), brk: a.startsWith("break:") }))
    .filter((e) => Number.isFinite(e.t))
    .sort((a, b) => a.t - b.t);
  let total = 0;
  for (let i = 1; i < entries.length; i++) {
    const gap = entries[i].t - entries[i - 1].t;
    if (!entries[i - 1].brk && gap <= IDLE_GAP_MS) total += gap;
  }
  return total;
}

const wordCount = (text: string) => text.match(/[\p{L}\p{M}\p{N}]+/gu)?.length ?? 0;

export function noteWords(note: SoapNote): number {
  return noteFields(note).reduce((n, [, v]) => n + wordCount(v), 0);
}

export const typingMs = (words: number, wpm: number) => (words / Math.max(1, wpm)) * 60_000;

export type SourceMix = Record<FieldSource, number>;
const emptyMix = (): SourceMix => ({ parsed: 0, ai: 0, patient: 0, typed: 0 });

/** How many filled fields each source wrote. Fields with no recorded source are not counted. */
export function sourceMix(c: Consultation): SourceMix {
  const mix = emptyMix();
  for (const [path, value] of noteFields(c.note)) {
    const source = c.fieldSources[path];
    if (value.trim() && source) mix[source] += 1;
  }
  return mix;
}

export type TimeFigures = {
  /** False for Consultations signed before action timestamps existed. */
  measured: boolean;
  activeMs: number;
  typingMs: number;
  savedMs: number;
  words: number;
};

export function timeFigures(c: Consultation, wpm: number): TimeFigures {
  const words = noteWords(c.note);
  const typing = typingMs(words, wpm);
  const activity = c.activity ?? [];
  const measured = activity.length >= 2;
  const active = measured ? activeMs(activity) : 0;
  return { measured, activeMs: active, typingMs: typing, savedMs: measured ? typing - active : 0, words };
}

// ---------- Records the Analytics page works on ----------

/** One Signed Consultation, real or demo, reduced to what the Analytics page needs. */
export type AnalyticsRecord = {
  day: string; // YYYY-MM-DD
  demo: boolean;
  measured: boolean;
  activeMs: number;
  words: number;
  aiCalls: number;
  mix: SourceMix;
};

export function recordOf(c: Consultation): AnalyticsRecord | null {
  if (c.status !== "signed" || !c.signedAt) return null;
  const activity = c.activity ?? [];
  const measured = activity.length >= 2;
  return {
    day: localDay(new Date(c.signedAt)),
    demo: false,
    measured,
    activeMs: measured ? activeMs(activity) : 0,
    words: noteWords(c.note),
    aiCalls: c.aiCalls,
    mix: sourceMix(c),
  };
}

/** Learned Cues known at the end of each demo day, so the demo Learning Curve has its own cue history. */
export type DemoDay = { day: string; learnedCues: number };

/**
 * About two weeks of synthetic summary records, labelled demo data. Deterministic for a given
 * end date (a seeded generator), so the page does not change on every render.
 */
export function demoData(today: Date): { records: AnalyticsRecord[]; days: DemoDay[] } {
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const records: AnalyticsRecord[] = [];
  const days: DemoDay[] = [];
  let cues = 0;
  for (let d = 14; d >= 1; d--) {
    const date = new Date(today);
    date.setDate(date.getDate() - d);
    const day = localDay(date);
    const progress = (14 - d) / 13; // 0 → 1 over the fortnight
    cues += rand() < 0.75 ? 1 + Math.floor(rand() * 2) : 0;
    days.push({ day, learnedCues: cues });
    const count = 3 + Math.floor(rand() * 4);
    for (let i = 0; i < count; i++) {
      const words = 140 + Math.floor(rand() * 160);
      const aiCalls = Math.max(1, Math.round(3.2 - 1.8 * progress + (rand() - 0.5)));
      const activeMin = 2.2 + rand() * 2.5 - progress * 0.6;
      const parsed = 4 + Math.round(progress * 4 + rand() * 2);
      const ai = Math.max(1, 6 - Math.round(progress * 3 + rand() * 2));
      records.push({
        day,
        demo: true,
        measured: true,
        activeMs: Math.round(activeMin * 60_000),
        words,
        aiCalls,
        mix: { parsed, ai, patient: rand() < 0.3 ? 4 + Math.floor(rand() * 3) : 0, typed: Math.floor(rand() * 2) },
      });
    }
  }
  return { records, days };
}

export type Summary = {
  consultations: number;
  measured: number;
  totalSavedMs: number;
  avgSavedMs: number;
  avgAiCalls: number;
  mix: SourceMix;
  demoCount: number;
};

export function summarise(records: AnalyticsRecord[], wpm: number): Summary {
  const measured = records.filter((r) => r.measured);
  const saved = measured.map((r) => typingMs(r.words, wpm) - r.activeMs);
  const mix = emptyMix();
  for (const r of records) for (const k of Object.keys(mix) as FieldSource[]) mix[k] += r.mix[k];
  const total = saved.reduce((a, b) => a + b, 0);
  return {
    consultations: records.length,
    measured: measured.length,
    totalSavedMs: total,
    avgSavedMs: measured.length ? total / measured.length : 0,
    avgAiCalls: records.length ? records.reduce((a, r) => a + r.aiCalls, 0) / records.length : 0,
    mix,
    demoCount: records.filter((r) => r.demo).length,
  };
}

export type CurvePoint = { day: string; aiCallsPerConsultation: number | null; consultations: number; learnedCues: number };

/**
 * The Learning Curve for the last `days` days: AI calls per Consultation each day, and the Learned Cues
 * known by the end of that day (real cues by their learnedAt date, plus demo cue history when included).
 */
export function learningCurve(
  records: AnalyticsRecord[],
  realCues: LearnedCue[],
  demoDays: DemoDay[],
  today: Date,
  days = 14,
): CurvePoint[] {
  const points: CurvePoint[] = [];
  for (let d = days - 1; d >= 0; d--) {
    const date = new Date(today);
    date.setDate(date.getDate() - d);
    const day = localDay(date);
    const todays = records.filter((r) => r.day === day);
    const real = realCues.filter((c) => localDay(new Date(c.learnedAt)) <= day).length;
    const demo = [...demoDays].reverse().find((x) => x.day <= day)?.learnedCues ?? 0;
    points.push({
      day,
      consultations: todays.length,
      aiCallsPerConsultation: todays.length ? todays.reduce((a, r) => a + r.aiCalls, 0) / todays.length : null,
      learnedCues: real + demo,
    });
  }
  return points;
}

/** "11 min", "45 s", "1 h 5 min". */
export function formatDuration(ms: number): string {
  const s = Math.round(Math.abs(ms) / 1000);
  if (s < 60) return `${s} s`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${m % 60} min`;
}

// ---------- Demo Tour cards ----------

/** The Handover Card's figures: what the Patient Narration saved the Doctor. */
export type HandoverFigures = {
  /** Narration Time, or null when the narration was not timed. */
  narrationMs: number | null;
  /** Filled fields still From Patient. */
  patientFields: number;
  patientWords: number;
  /** The Typing Estimate of those words: typing the Doctor skips. */
  typingMs: number;
};

/** What the Patient Narration saved the Doctor, for the Handover Card. */
export function handoverFigures(c: Consultation, wpm: number): HandoverFigures {
  const start = Date.parse(c.narration?.startedAt ?? "");
  const end = Date.parse(c.narration?.finishedAt ?? "");
  const fromPatient = noteFields(c.note).filter(([path, value]) => value.trim() && c.fieldSources[path] === "patient");
  const patientWords = fromPatient.reduce((n, [, v]) => n + wordCount(v), 0);
  return {
    narrationMs: Number.isFinite(start) && Number.isFinite(end) ? Math.max(0, end - start) : null,
    patientFields: fromPatient.length,
    patientWords,
    typingMs: typingMs(patientWords, wpm),
  };
}

/** Fields written by voice: the parser and the AI place the Clinician's speech, and From Patient fields are the Patient's. */
const SPOKEN: FieldSource[] = ["parsed", "ai", "patient"];

/** The Scorecard's figures for a Signed Consultation, as they stood at Sign-off. */
export type ScorecardFigures = TimeFigures & {
  /** Words spoken as a whole-number share of the words spoken or typed; fields from neither are left out. */
  spokenPct: number;
};

/** The Scorecard's figures. Actions after Sign-off are left out, so the figures stay as they were when it was signed. */
export function scorecard(c: Consultation, wpm: number): ScorecardFigures {
  const signedAt = Date.parse(c.signedAt ?? "");
  const activity = Number.isFinite(signedAt)
    ? (c.activity ?? []).filter((a) => Date.parse(a.replace(/^break:/, "")) <= signedAt)
    : c.activity;
  let spoken = 0;
  let typed = 0;
  for (const [path, value] of noteFields(c.note)) {
    const source = c.fieldSources[path];
    if (!source) continue;
    if (SPOKEN.includes(source)) spoken += wordCount(value);
    else typed += wordCount(value);
  }
  return { ...timeFigures({ ...c, activity }, wpm), spokenPct: spoken + typed ? Math.round((spoken / (spoken + typed)) * 100) : 0 };
}
