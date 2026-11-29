"use client";

import { ChevronLeft, X } from "lucide-react";
import Link from "next/link";
import { builtInCues } from "@/domain/parser";
import { can } from "@/domain/roles";
import { FIELD_LABELS } from "@/domain/soap";
import { currentUser, getMemory, removeLearnedCue, removeLockedTerm, useStore } from "@/lib/store";

export default function MemoryPage() {
  const state = useStore();
  if (!state) return null;
  const user = currentUser(state);
  if (!user) return null;
  if (!can(user.role, "memory:read_own")) {
    return (
      <div className="mx-auto w-full max-w-[960px] px-8 pb-24 pt-8">
        <Link href="/" className="inline-flex items-center gap-1 text-sm text-ink-3 transition-colors duration-150 hover:text-ink">
          <ChevronLeft size={16} strokeWidth={1.5} aria-hidden />
          Patients
        </Link>
        <h1 className="mt-2 text-[32px] font-medium leading-tight">Memory</h1>
        <p className="mt-3 max-w-[40rem] text-ink-2">
          Only a Doctor has a Memory. {user.name}, your role does not dictate notes, so there is nothing to learn.
        </p>
      </div>
    );
  }
  const { learnedCues, lockedTerms } = getMemory(state, user.id);
  const builtIn = builtInCues();

  return (
    <div className="mx-auto w-full max-w-[960px] px-8 pb-24 pt-8">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-ink-3 transition-colors duration-150 hover:text-ink">
        <ChevronLeft size={16} strokeWidth={1.5} aria-hidden />
        Patients
      </Link>
      <h1 className="mt-2 text-[32px] font-medium leading-tight">Memory</h1>
      <p className="mt-2 max-w-[40rem] text-ink-2">
        What WisprMD has learned about how {user.name} speaks. The app only ever adds to this list and never
        changes an entry on its own; only you can remove one.
      </p>

      <section className="mt-10">
        <h2 className="flex items-baseline gap-2 font-medium">Learned Cues <span className="figures font-mono text-xs font-normal text-ink-3">{learnedCues.length}</span></h2>
        <p className="mb-3 mt-1 text-sm text-ink-2">
          Your own lead-in phrases. Next time you say one, the words after it go straight into that field, with no AI call.
        </p>
        {learnedCues.length === 0 ? (
          <Empty>Nothing learned yet. Dictate naturally and the AI picks up your phrasing</Empty>
        ) : (
          <ul className="divide-y divide-line rounded-xl border border-line bg-card">
            {learnedCues.map((c) => (
              <li key={c.phrase} className="flex items-start justify-between gap-4 px-5 py-3">
                <div>
                  <div>
                    <span className="font-medium">“{c.phrase}”</span>
                    <span className="text-ink-3"> → </span>
                    <span className="text-accent">{FIELD_LABELS[c.field]}</span>
                  </div>
                  <div className="mt-1 text-xs leading-5 text-ink-3">
                    Learned {new Date(c.learnedAt).toLocaleString()} from: “{c.example}”
                  </div>
                </div>
                <RemoveButton onClick={() => removeLearnedCue(user.id, c.phrase)} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="flex items-baseline gap-2 font-medium">Locked Terms <span className="figures font-mono text-xs font-normal text-ink-3">{lockedTerms.length}</span></h2>
        <p className="mb-3 mt-1 text-sm text-ink-2">Your clinical words. The AI is never allowed to reword them in a note.</p>
        {lockedTerms.length === 0 ? (
          <Empty>No Locked Terms yet</Empty>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {lockedTerms.map((t) => (
              <li
                key={t.term}
                title={`Locked ${new Date(t.lockedAt).toLocaleString()}`}
                className="flex h-8 items-center gap-1 rounded-lg border border-line bg-card pl-3 pr-1 text-sm"
              >
                {t.term}
                <button
                  aria-label={`Remove ${t.term}`}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md text-ink-3 transition-colors duration-150 hover:bg-danger-soft hover:text-danger"
                  onClick={() => confirm(`Remove the Locked Term “${t.term}”?`) && removeLockedTerm(user.id, t.term)}
                >
                  <X size={14} strokeWidth={1.5} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <details className="mt-10 rounded-xl border border-line bg-card px-5 py-4 text-sm">
        <summary className="cursor-pointer font-medium">Built-in Section Cues <span className="figures ml-1 font-mono text-xs font-normal text-ink-3">{builtIn.length}</span></summary>
        <p className="mb-3 mt-2 text-ink-2">
          Say one at the start of a sentence and the words after it go into that field exactly as spoken. Start with
          “change” or “correct” to replace a field instead of adding to it.
        </p>
        <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-1">
          {Object.entries(FIELD_LABELS)
            .map(([path, label]) => [label, builtIn.filter((c) => c.field === path).map((c) => c.phrase)] as const)
            .filter(([, phrases]) => phrases.length > 0)
            .map(([label, phrases]) => (
              <li key={label}>
                <span className="text-ink">{label}</span> <span className="text-ink-3">{phrases.join(", ")}</span>
              </li>
            ))}
        </ul>
      </details>
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-ink-3">{children}</p>;
}

function RemoveButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      className="shrink-0 text-xs text-ink-3 transition-colors duration-150 hover:text-danger"
      onClick={() => confirm("Remove this Learned Cue?") && onClick()}
    >
      Remove
    </button>
  );
}
