"use client";

import Link from "next/link";
import { builtInCues } from "@/domain/parser";
import { FIELD_LABELS } from "@/domain/soap";
import { removeLearnedCue, removeLockedTerm, useStore } from "@/lib/store";

export default function MemoryPage() {
  const state = useStore();
  if (!state) return null;
  const { learnedCues, lockedTerms } = state.memory;
  const builtIn = builtInCues();

  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-10">
      <Link href="/" className="text-sm text-slate-500 hover:text-slate-800">← Patients</Link>
      <h1 className="mt-3 text-2xl font-semibold">Memory</h1>
      <p className="mt-1 text-slate-600 max-w-2xl">
        What WisprMD has learned about how {state.clinician.name} speaks. The app only ever adds to this list and never
        changes an entry on its own; only you can remove one.
      </p>

      <section className="mt-8">
        <h2 className="font-semibold">Learned Cues <span className="text-slate-400 font-normal">({learnedCues.length})</span></h2>
        <p className="text-sm text-slate-500 mb-3">
          Your own lead-in phrases. Next time you say one, the words after it go straight into that field, with no AI call.
        </p>
        {learnedCues.length === 0 ? (
          <Empty>Nothing learned yet. Dictate naturally and the AI will pick up your phrasing.</Empty>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {learnedCues.map((c) => (
              <li key={c.phrase} className="flex items-start justify-between gap-4 px-4 py-3">
                <div>
                  <div>
                    <span className="font-medium">“{c.phrase}”</span>
                    <span className="text-slate-400"> → </span>
                    <span className="text-teal-700">{FIELD_LABELS[c.field]}</span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Learned {new Date(c.learnedAt).toLocaleString()} from: “{c.example}”
                  </div>
                </div>
                <RemoveButton onClick={() => removeLearnedCue(c.phrase)} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8">
        <h2 className="font-semibold">Locked Terms <span className="text-slate-400 font-normal">({lockedTerms.length})</span></h2>
        <p className="text-sm text-slate-500 mb-3">Your clinical words. The AI is never allowed to reword them in a note.</p>
        {lockedTerms.length === 0 ? (
          <Empty>No Locked Terms yet.</Empty>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {lockedTerms.map((t) => (
              <li
                key={t.term}
                title={`Locked ${new Date(t.lockedAt).toLocaleString()}`}
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-white pl-3 pr-1 py-1 text-sm"
              >
                {t.term}
                <button
                  aria-label={`Remove ${t.term}`}
                  className="h-5 w-5 rounded-full text-slate-400 hover:bg-red-50 hover:text-red-600"
                  onClick={() => confirm(`Remove the Locked Term “${t.term}”?`) && removeLockedTerm(t.term)}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <details className="mt-10 text-sm">
        <summary className="cursor-pointer font-semibold">Built-in Section Cues ({builtIn.length})</summary>
        <p className="text-slate-500 mt-2 mb-3">
          Say one at the start of a sentence and the words after it go into that field exactly as spoken. Start with
          “change” or “correct” to replace a field instead of adding to it.
        </p>
        <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-1">
          {Object.entries(FIELD_LABELS)
            .map(([path, label]) => [label, builtIn.filter((c) => c.field === path).map((c) => c.phrase)] as const)
            .filter(([, phrases]) => phrases.length > 0)
            .map(([label, phrases]) => (
              <li key={label}>
                <span className="text-teal-700">{label}</span>: <span className="text-slate-600">{phrases.join(", ")}</span>
              </li>
            ))}
        </ul>
      </details>
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">{children}</p>;
}

function RemoveButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      className="shrink-0 text-xs text-slate-400 hover:text-red-600"
      onClick={() => confirm("Remove this Learned Cue?") && onClick()}
    >
      Remove
    </button>
  );
}
