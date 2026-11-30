"use client";

import { formatDuration, handoverFigures, scorecard } from "@/domain/analytics";
import type { Consultation } from "@/domain/consultation";

/** "1m 34s", "45s": to the second, for a single Consultation. */
function clock(ms: number): string {
  const s = Math.round(Math.max(0, ms) / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-lg bg-raised px-3 py-2">
      <div className="figures font-mono text-sm font-medium text-ink">{value}</div>
      <div className="text-xs leading-4 text-ink-3">{label}</div>
    </div>
  );
}

/** The Handover Card: what the Patient Narration saved the Doctor, shown as the Patient Journey passes to the Doctor. */
export function HandoverCard({ c, wpm }: { c: Consultation; wpm: number }) {
  const h = handoverFigures(c, wpm);
  return (
    <div className="mt-4 rounded-xl border border-line p-3" data-testid="handover-card">
      <p className="text-xs font-medium text-ink-2">Before the doctor said a word</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {h.narrationMs !== null && <Figure value={clock(h.narrationMs)} label="Patient spoke" />}
        <Figure value="0s" label="of doctor time" />
        <Figure value={String(h.patientFields)} label={h.patientFields === 1 ? "field ready" : "fields ready"} />
        <Figure value={`~${formatDuration(h.typingMs)}`} label="of typing skipped" />
      </div>
      <p className="mt-2 text-[11px] leading-4 text-ink-3">
        Typing skipped: {h.patientWords} words From Patient ÷ {wpm} wpm.
      </p>
    </div>
  );
}

/** The Scorecard that ends a Journey: Time Saved first, then Active Time and how much was spoken, with the formula. */
export function Scorecard({ c, wpm }: { c: Consultation; wpm: number }) {
  const s = scorecard(c, wpm);
  if (!s.measured) return null;
  const saved = s.savedMs > 0;
  return (
    <div className="mt-4 rounded-xl border border-positive/30 bg-positive/5 p-4" data-testid="scorecard">
      {saved ? (
        <p className="figures font-mono text-2xl font-medium text-positive">~{formatDuration(s.savedMs)}</p>
      ) : (
        <p className="figures font-mono text-lg font-medium text-ink">
          Typing it: ~{formatDuration(s.typingMs)} · You: {clock(s.activeMs)}
        </p>
      )}
      {saved && <p className="text-sm text-ink-2">of typing saved</p>}
      <p className="figures mt-3 font-mono text-xs leading-5 text-ink-2">
        Note signed in {clock(s.activeMs)} · {s.spokenPct}% spoken, not typed
      </p>
      <p className="mt-2 text-[11px] leading-4 text-ink-3">
        Time saved = typing it ({s.words} words ÷ {wpm} wpm = {clock(s.typingMs)}) − your active time {clock(s.activeMs)}, with idle gaps
        over 2 min and the Patient&apos;s narration left out.
      </p>
    </div>
  );
}
