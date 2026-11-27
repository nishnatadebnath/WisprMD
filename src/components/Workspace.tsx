"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  applyLeftoverResult,
  applyParsed,
  applyReview,
  dismissGap,
  dismissRedFlag,
  editField,
  needsReview,
  openGaps,
  signOff,
  signOffBlocker,
  type Consultation,
  type FieldSource,
  type Gap,
  type LeftoverResult,
  type RedFlag,
  type ReviewResult,
} from "@/domain/consultation";
import { learnFromLeftover } from "@/domain/memory";
import { parseDictation } from "@/domain/parser";
import { SAMPLE_DICTATIONS } from "@/domain/samples";
import { FIELD_LABELS, SECTIONS, soapNoteAsText, type FieldPath, type SectionKey } from "@/domain/soap";
import { bestMatch, parseVoiceCommand } from "@/domain/voiceCommands";
import { deleteConsultation, getConsultation, getState, saveConsultation, setMemory, type State } from "@/lib/store";

/** Saying (or typing) one of these at the end of a Dictation submits it. */
const SUBMIT_TRIGGER = /[\s,.]*\b(generate( the)?( soap)? note|submit( the)? note)[\s.!]*$/i;

type Toast = { kind: "info" | "error" | "success"; message: string };

export function Workspace({ state, consultation: c }: { state: State; consultation: Consultation }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [pending, setPending] = useState<null | "structuring" | "reviewing">(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [showSamples, setShowSamples] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const signed = c.status === "signed";
  const gaps = openGaps(c);
  const blocker = signOffBlocker(c);
  const patient = state.patients.find((p) => p.id === c.patientId);
  const kase = state.cases.find((k) => k.id === c.caseId);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.kind === "error" ? 9000 : 6000);
    return () => clearTimeout(t);
  }, [toast]);

  /** Always act on the stored Consultation: it may have changed while an AI call was in flight. */
  const latest = () => getConsultation(c.id) ?? c;

  function doSignOff() {
    try {
      saveConsultation(signOff(latest(), state.clinician, new Date().toISOString()));
      setConfirming(false);
      setToast({ kind: "success", message: `Signed by ${state.clinician.name}.` });
    } catch (e) {
      setConfirming(false);
      setToast({ kind: "error", message: (e as Error).message });
    }
  }

  /** "Sign the note": Review first if the note changed since the last Review, then ask for confirmation. */
  async function requestSignOff() {
    let current = latest();
    // A changed note is Reviewed first: only the Review can mark a Red Flag as addressed by the new plan.
    const early = signOffBlocker(current);
    const reviewCanHelp = needsReview(current) && current.status !== "signed" && current.dictations.length > 0;
    if (early && !reviewCanHelp) return setToast({ kind: "error", message: early });
    if (needsReview(current)) {
      setPending("reviewing");
      try {
        const sent = current.note;
        const result = (await postJson("/api/review", { note: sent, ...knownItems(current, getState()) })) as ReviewResult;
        current = applyReview(latest(), sent, result);
        saveConsultation(current);
      } catch (e) {
        return setToast({ kind: "error", message: `Review failed: ${(e as Error).message}` });
      } finally {
        setPending(null);
      }
    }
    const after = signOffBlocker(current);
    if (after) return setToast({ kind: "error", message: `Review done. ${after}` });
    if (needsReview(current)) return setToast({ kind: "info", message: "The note changed during the Review. Say “sign the note” again." });
    setConfirming(true);
  }

  async function submit(raw: string) {
    const input = raw.replace(SUBMIT_TRIGGER, "").trim();
    if (!input || pending) return;

    const command = parseVoiceCommand(input);
    if (command) {
      switch (command.type) {
        case "sign":
          setText("");
          return void requestSignOff();
        case "confirm":
          setText("");
          if (confirming) doSignOff();
          else setToast({ kind: "info", message: "Say “sign the note” first." });
          return;
        case "cancel":
          setText("");
          setConfirming(false);
          return;
        case "skipGap": {
          // No matching Gap: it was ordinary speech, so it falls through as a Dictation.
          const gap = signed ? null : bestMatch(command.target, gaps, gapText);
          if (!gap) break;
          setText("");
          saveConsultation(dismissGap(latest(), gap.key));
          return setToast({ kind: "info", message: `Skipped: ${gap.question}` });
        }
        case "dismissFlag": {
          const open = signed ? [] : c.redFlags.filter((f) => f.status === "open");
          const flag = bestMatch(command.target, open, (f) => `${f.title} ${f.key.replace(/-/g, " ")} ${f.reason}`);
          if (!flag) break;
          setText("");
          saveConsultation(dismissRedFlag(latest(), flag.key));
          return setToast({ kind: "info", message: `Red Flag dismissed: ${flag.title}` });
        }
      }
    }

    if (signed) return setToast({ kind: "error", message: "This SOAP Note is Signed and locked." });
    setConfirming(false);

    // 1. The local parser: no AI call.
    const before = latest();
    const parsed = parseDictation(input, before.note, getState().memory.learnedCues);
    const afterParse = applyParsed(before, input, parsed);
    saveConsultation(afterParse);
    setText("");
    const placedHere = new Set(parsed.placements.map((p) => p.path)).size;
    if (!parsed.leftover) {
      return setToast({ kind: "success", message: `Placed ${placedHere} ${placedHere === 1 ? "field" : "fields"} from your words · no AI call` });
    }

    // 2. Only the Leftover goes to the AI.
    setPending("structuring");
    try {
      const result = (await postJson("/api/dictate", {
        note: afterParse.note,
        leftover: parsed.leftover,
        ...knownItems(afterParse, getState()),
      })) as LeftoverResult;
      const mem = getState().memory;
      const next = applyLeftoverResult(latest(), before.note, result, mem.lockedTerms);
      saveConsultation(next);
      const { memory, learned } = learnFromLeftover(mem, parsed.leftover, result, new Date().toISOString());
      if (learned.cues.length || learned.terms.length) setMemory(memory);
      const parts = [
        placedHere ? `${placedHere} placed from your words` : "",
        "AI placed the rest",
        learned.cues.length ? `learned ${learned.cues.map((q) => `“${q.phrase}”`).join(", ")}` : "",
        learned.terms.length ? `locked ${learned.terms.length} term${learned.terms.length === 1 ? "" : "s"}` : "",
        next.keptWording.length ? "kept your wording" : "",
      ].filter(Boolean);
      setToast({ kind: "success", message: parts.join(" · ") });
    } catch (e) {
      // The parsed part is kept; put the Leftover back so the Clinician can retry it.
      setText(parsed.leftover);
      setToast({ kind: "error", message: `${placedHere ? `${placedHere} fields placed, but the` : "The"} AI couldn't place the rest: ${(e as Error).message}` });
    } finally {
      setPending(null);
      inputRef.current?.focus();
    }
  }

  function onChange(value: string) {
    const grew = value.length - text.length;
    setText(value);
    // Wispr Flow inserts a whole phrase at once; only then act on spoken triggers and commands,
    // so hand typing never submits mid-sentence (typists use ⌘/Ctrl + Enter).
    if (grew > 3 && (SUBMIT_TRIGGER.test(value) || parseVoiceCommand(value))) void submit(value);
  }

  return (
    <div className="mx-auto w-full max-w-[1500px] px-6 py-6 flex-1 flex flex-col">
      <div className="no-print flex items-center justify-between mb-4">
        <div>
          <Link href={patient?.name ? `/patients/${c.patientId}` : "/"} className="text-sm text-slate-500 hover:text-slate-800">
            ← {patient?.name || "Patients"}
          </Link>
          <h1 className="text-xl font-semibold">
            {kase?.title || "New consultation"}
            <span className="ml-3 align-middle text-xs font-normal text-slate-500">
              {new Date(c.createdAt).toLocaleString()}
            </span>
          </h1>
        </div>
        {!signed && (
          <button
            className="text-xs text-slate-400 hover:text-red-600"
            onClick={() => {
              if (confirm("Discard this Draft?")) {
                deleteConsultation(c.id);
                router.push("/");
              }
            }}
          >
            Discard draft
          </button>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)_minmax(0,3.5fr)] flex-1">
        {/* ---- Dictation: the "before" ---- */}
        <section className="no-print flex flex-col gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-semibold">Dictation</h2>
              <div className="relative">
                <button
                  className="text-xs rounded-md border border-slate-200 px-2 py-1 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  disabled={signed}
                  onClick={() => setShowSamples((s) => !s)}
                >
                  Load sample ▾
                </button>
                {showSamples && (
                  <ul className="absolute right-0 z-10 mt-1 w-56 rounded-lg border border-slate-200 bg-white shadow-lg text-sm">
                    {SAMPLE_DICTATIONS.map((s) => (
                      <li key={s.title}>
                        <button
                          className="w-full text-left px-3 py-2 hover:bg-teal-50"
                          onClick={() => {
                            setText(s.text);
                            setShowSamples(false);
                            inputRef.current?.focus();
                          }}
                        >
                          {s.title}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <textarea
              ref={inputRef}
              autoFocus
              value={text}
              disabled={!!pending || signed}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  void submit(text);
                }
              }}
              rows={9}
              placeholder={
                signed
                  ? "This SOAP Note is Signed and locked."
                  : c.dictations.length === 0
                    ? "Hold your Wispr Flow key and describe the consultation naturally…\n\nEnd with “generate note”, or press ⌘/Ctrl + Enter."
                    : "Keep talking: add details, or correct anything (“actually the onset was two weeks ago”)."
              }
              className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-3 text-[15px] leading-relaxed focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-60"
            />
            <div className="mt-3 flex items-center justify-between">
              <p className="text-xs text-slate-500">
                Say “sign the note”, “skip allergies”, or “dismiss chest pain flag”.
              </p>
              <button
                onClick={() => void submit(text)}
                disabled={!!pending || !text.trim()}
                className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-40"
              >
                {pending === "structuring" ? "Structuring…" : pending === "reviewing" ? "Reviewing…" : c.dictations.length ? "Update note" : "Generate note"}
              </button>
            </div>
          </div>

          {c.dictations.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <h3 className="text-sm font-semibold text-slate-600 mb-2">What you said</h3>
              <ol className="space-y-3 max-h-[40vh] overflow-auto">
                {c.dictations.map((d, i) => (
                  <li key={i} className="text-sm text-slate-600 border-l-2 border-slate-200 pl-3 whitespace-pre-wrap">
                    {d}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>

        {/* ---- SOAP Note: the "after" ---- */}
        <SoapNoteView
          c={c}
          pending={pending}
          onEdit={(path, value) => saveConsultation(editField(latest(), path, value))}
        />

        {/* ---- Guidance ---- */}
        <aside className="no-print flex flex-col gap-4">
          <SignOffPanel
            c={c}
            blocker={blocker}
            confirming={confirming}
            onStart={() => void requestSignOff()}
            reviewing={pending === "reviewing"}
            onCancel={() => setConfirming(false)}
            onConfirm={doSignOff}
            clinicianName={state.clinician.name}
          />
          <RedFlagsPanel flags={c.redFlags} locked={signed} onDismiss={(k) => saveConsultation(dismissRedFlag(latest(), k))} />
          <GapsPanel
            gaps={gaps}
            locked={signed}
            hasDictation={c.dictations.length > 0}
            onSkip={(k) => saveConsultation(dismissGap(latest(), k))}
          />
        </aside>
      </div>

      {toast && (
        <div
          role="status"
          className={`no-print fixed bottom-6 left-1/2 -translate-x-1/2 rounded-lg px-4 py-2.5 text-sm shadow-lg ${
            toast.kind === "error" ? "bg-red-600 text-white" : toast.kind === "success" ? "bg-slate-900 text-white" : "bg-white text-slate-800 border"
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

/** What the AI should already know, so Red Flag and Gap keys stay stable and Locked Terms are respected. */
function knownItems(c: Consultation, s: State) {
  return {
    redFlags: c.redFlags.map(({ key, title }) => ({ key, title })),
    gaps: c.aiGaps.map(({ key, question }) => ({ key: key.replace(/^ai:/, ""), question })),
    lockedTerms: s.memory.lockedTerms.map((t) => t.term),
  };
}

async function postJson(url: string, body: unknown): Promise<unknown> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
  return json;
}

function gapText(g: Gap): string {
  const field = g.key.startsWith("field:") ? FIELD_LABELS[g.key.slice(6)] ?? "" : "";
  return `${g.question} ${field} ${g.key.replace(/[:.\-]/g, " ")}`;
}

function SoapNoteView({
  c,
  pending,
  onEdit,
}: {
  c: Consultation;
  pending: null | "structuring" | "reviewing";
  onEdit: (path: FieldPath, value: string) => void;
}) {
  const signed = c.status === "signed";
  const [copied, setCopied] = useState(false);
  const empty = c.dictations.length === 0;

  return (
    <section className="print-full rounded-2xl border border-slate-200 bg-white p-5 shadow-sm relative">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-lg">
          SOAP Note{" "}
          <span className="no-print ml-1 align-middle text-xs font-normal text-slate-500" title="AI calls in this Consultation">
            · {c.aiCalls} AI {c.aiCalls === 1 ? "call" : "calls"}
          </span>
          <span
            className={`ml-2 align-middle rounded px-2 py-0.5 text-xs font-medium ${
              signed ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
            }`}
          >
            {signed ? "Signed" : "Draft"}
          </span>
        </h2>
        <div className="no-print flex gap-2">
          <button
            className="text-xs rounded-md border border-slate-200 px-2 py-1 text-slate-600 hover:bg-slate-50"
            onClick={async () => {
              const sig = signed ? `\n\nSigned by ${c.signedBy?.name}, ${c.signedBy?.role} on ${new Date(c.signedAt!).toLocaleString()}` : "\n\n(DRAFT – not signed)";
              try {
                await navigator.clipboard.writeText(soapNoteAsText(c.note) + sig);
              } catch {
                alert("Copy failed: this browser blocked clipboard access.");
                return;
              }
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? "Copied ✓" : "Copy as text"}
          </button>
          <button className="text-xs rounded-md border border-slate-200 px-2 py-1 text-slate-600 hover:bg-slate-50" onClick={() => window.print()}>
            Print / PDF
          </button>
        </div>
      </div>

      {pending && (
        <div className="no-print absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-white/70 backdrop-blur-[1px]">
          <div className="flex items-center gap-3 text-teal-700 font-medium">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
            {pending === "reviewing" ? "Reviewing the note before Sign-off…" : "AI is placing the Leftover…"}
          </div>
        </div>
      )}

      {empty ? (
        <div className="py-16 text-center text-slate-400">
          <div className="text-4xl mb-3">🎙️</div>
          Your structured SOAP Note appears here.
        </div>
      ) : (
        <div className="space-y-5">
          {SECTIONS.map((s) => (
            <SectionBlock key={s.key} section={s} c={c} locked={signed} onEdit={onEdit} />
          ))}
        </div>
      )}

      {signed && (
        <div className="mt-6 border-t pt-4 text-sm text-slate-600">
          🔒 Signed by <strong>{c.signedBy?.name}</strong>, {c.signedBy?.role} · {new Date(c.signedAt!).toLocaleString()}
          {c.redFlags.length > 0 && (
            <ul className="mt-2 text-xs text-slate-500">
              {c.redFlags.map((f) => (
                <li key={f.key}>
                  Red Flag “{f.title}”: {f.status}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

function SectionBlock({
  section,
  c,
  locked,
  onEdit,
}: {
  section: { key: SectionKey; title: string; letter?: string };
  c: Consultation;
  locked: boolean;
  onEdit: (path: FieldPath, value: string) => void;
}) {
  const fields = Object.entries(c.note[section.key]) as [string, string][];
  return (
    <div>
      <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
        {section.letter && (
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-teal-600 text-white text-xs">{section.letter}</span>
        )}
        {section.title}
      </h3>
      <dl className={section.key === "patient" ? "grid grid-cols-3 gap-2" : "space-y-1"}>
        {fields.map(([field, value]) => {
          const path = `${section.key}.${field}` as FieldPath;
          const changed = c.lastChanged.includes(path);
          const kept = c.keptWording.includes(path);
          const source = value ? c.fieldSources[path] : undefined;
          return (
            <div
              key={`${path}:${value}`}
              className={`rounded-lg px-2 py-1 ${changed ? "changed-field" : ""} ${section.key === "patient" ? "" : "grid grid-cols-[10rem_1fr] gap-2"}`}
            >
              <dt className="text-xs text-slate-500 pt-1">
                {FIELD_LABELS[path]}
                {changed && <span className="no-print ml-1 text-[10px] font-semibold text-amber-700">UPDATED</span>}
                {source && <SourceBadge source={source} />}
                {kept && (
                  <span className="no-print block text-[10px] text-teal-700" title="The AI tried to reword a Locked Term here">
                    kept your wording
                  </span>
                )}
              </dt>
              <dd>
                <EditableField
                  value={value}
                  locked={locked}
                  onSave={(v) => onEdit(path, v)}
                />
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

function SourceBadge({ source }: { source: FieldSource }) {
  const style =
    source === "parsed"
      ? "bg-teal-50 text-teal-700 border-teal-200"
      : source === "ai"
        ? "bg-violet-50 text-violet-700 border-violet-200"
        : "bg-slate-50 text-slate-500 border-slate-200";
  const label = source === "parsed" ? "your words" : source === "ai" ? "AI" : "typed";
  return <span className={`no-print ml-1 rounded border px-1 text-[9px] font-medium uppercase tracking-wide ${style}`}>{label}</span>;
}

function EditableField({ value, locked, onSave }: { value: string; locked: boolean; onSave: (v: string) => void }) {
  const [draft, setDraft] = useState(value);
  if (locked) {
    return <p className={`text-sm whitespace-pre-wrap py-1 ${value ? "" : "text-slate-300 italic"}`}>{value || "Not recorded"}</p>;
  }
  return (
    <textarea
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => draft !== value && onSave(draft)}
      rows={1}
      placeholder="Not covered yet"
      className="[field-sizing:content] w-full resize-none bg-transparent text-sm py-1 placeholder:text-slate-300 placeholder:italic focus:outline-none focus:bg-slate-50 rounded"
    />
  );
}

function SignOffPanel(props: {
  c: Consultation;
  blocker: string | null;
  confirming: boolean;
  clinicianName: string;
  onStart: () => void;
  reviewing: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { c, blocker, confirming } = props;
  if (c.status === "signed") {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
        <div className="font-semibold">🔒 Signed</div>
        <div>
          {c.signedBy?.name} · {new Date(c.signedAt!).toLocaleString()}
        </div>
        <div className="mt-1 text-xs text-emerald-700">Signed SOAP Notes are locked.</div>
      </div>
    );
  }
  if (confirming) {
    return (
      <div className="rounded-2xl border-2 border-teal-500 bg-teal-50 p-4 text-sm">
        <div className="font-semibold text-teal-900">Sign off as {props.clinicianName}?</div>
        <p className="text-teal-800 mt-1">Say “confirm”, or click below. The SOAP Note will be locked.</p>
        <div className="mt-3 flex gap-2">
          <button onClick={props.onConfirm} className="rounded-lg bg-teal-600 px-3 py-1.5 text-white font-medium hover:bg-teal-700">
            Confirm Sign-off
          </button>
          <button onClick={props.onCancel} className="rounded-lg border px-3 py-1.5 text-slate-700 hover:bg-white">
            Cancel
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <button
        onClick={props.onStart}
        disabled={!!blocker && !needsReview(c)}
        className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:bg-slate-300"
      >
        {props.reviewing ? "Reviewing…" : "Sign off"}
      </button>
      <p className="mt-2 text-xs text-slate-500">
        {blocker && needsReview(c) && c.dictations.length > 0
          ? `${blocker} Once your plan deals with it, sign again: the Review re-checks.`
          : (blocker ??
            (needsReview(c)
              ? "A quick AI Review checks for Red Flags first. Or say “sign the note”."
              : "Reviewed. Or say “sign the note”."))}
      </p>
    </div>
  );
}

function RedFlagsPanel({ flags, locked, onDismiss }: { flags: RedFlag[]; locked: boolean; onDismiss: (key: string) => void }) {
  if (flags.length === 0) return null;
  return (
    <div className="rounded-2xl border border-red-200 bg-white p-4">
      <h2 className="font-semibold text-red-700 mb-2">⚠ Red Flags</h2>
      <ul className="space-y-2">
        {flags.map((f) => (
          <li
            key={f.key}
            className={`rounded-lg p-3 text-sm ${f.status === "open" ? "bg-red-50 border border-red-200" : "bg-slate-50 text-slate-500"}`}
          >
            <div className="flex items-start justify-between gap-2">
              <span className={`font-medium ${f.status === "open" ? "text-red-800" : "line-through"}`}>{f.title}</span>
              <span
                className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                  f.status === "open" ? "bg-red-600 text-white" : f.status === "addressed" ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
                }`}
              >
                {f.status}
              </span>
            </div>
            <p className="mt-1 text-xs">{f.reason}</p>
            {f.status === "open" && !locked && (
              <div className="mt-2 flex gap-3 text-xs">
                <span className="text-red-700">Address it in the plan, or</span>
                <button className="underline text-slate-600 hover:text-slate-900" onClick={() => onDismiss(f.key)}>
                  dismiss
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function GapsPanel({
  gaps,
  locked,
  hasDictation,
  onSkip,
}: {
  gaps: Gap[];
  locked: boolean;
  hasDictation: boolean;
  onSkip: (key: string) => void;
}) {
  if (!hasDictation || locked) return null;
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <h2 className="font-semibold mb-1">Gaps</h2>
      <p className="text-xs text-slate-500 mb-3">Still to ask or record. Just keep dictating; these close on their own.</p>
      {gaps.length === 0 ? (
        <p className="text-sm text-emerald-700">✓ No open Gaps.</p>
      ) : (
        <ul className="space-y-1.5">
          {gaps.map((g) => (
            <li key={g.key} className="group flex items-start justify-between gap-2 text-sm">
              <span className="flex items-start gap-2">
                <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${g.source === "ai" ? "bg-teal-500" : "bg-slate-400"}`} />
                {g.question}
              </span>
              <button className="shrink-0 text-xs text-slate-300 group-hover:text-slate-500 hover:!text-slate-800 focus:text-slate-800" onClick={() => onSkip(g.key)}>
                skip
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
