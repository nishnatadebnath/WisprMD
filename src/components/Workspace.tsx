"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AudioLines, Check, CornerUpRight, ChevronDown, ChevronLeft, Copy, Lightbulb, Lock, MessageCircle, PenLine, Plus, Printer, TriangleAlert, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MarkLegend } from "@/components/MarkLegend";
import { SharePrescriptionDialog } from "@/components/SharePrescriptionDialog";
import { canSharePrescription } from "@/domain/prescription";
import {
  acceptProblem,
  acceptReferral,
  applyLeftoverResult,
  applyParsed,
  applyReview,
  dismissGap,
  dismissRedFlag,
  editField,
  hasContent,
  matchReferral,
  needsReview,
  openGaps,
  signOff,
  signOffBlocker,
  startNarration,
  visibleReferrals,
  type Consultation,
  type Patient,
  type PossibleProblem,
  type ReferralSuggestion,
  type Gap,
  type LeftoverResult,
  type RedFlag,
  type ReviewResult,
} from "@/domain/consultation";
import { DEFAULT_WPM, formatDuration, recordActivity, recordBreak, timeFigures } from "@/domain/analytics";
import { describeOutcome, handleGuidedPhrase, setGuided } from "@/domain/guided";
import { learnFromLeftover } from "@/domain/memory";
import { parseDictation } from "@/domain/parser";
import { SAMPLE_DICTATIONS } from "@/domain/samples";
import { FIELD_LABELS, FIELD_QUESTIONS, SECTIONS, soapNoteAsText, type FieldPath, type SectionKey } from "@/domain/soap";
import { bestMatch, parseVoiceCommand, splitTrailingSign } from "@/domain/voiceCommands";
import { deleteConsultation, getConsultation, getMemory, getState, saveConsultation, setMemory, type State } from "@/lib/store";
import { useSayIntoBox } from "@/lib/demo";
import { useDictationTarget } from "@/lib/dictationTarget";
import { signerOf, type User } from "@/domain/user";

/** Saying (or typing) one of these at the end of a Dictation submits it. */
const SUBMIT_TRIGGER = /[\s,.]*\b(generate( the)?( soap)? note|submit( the)? note)[\s.!]*$/i;

type Toast = { kind: "info" | "error" | "success"; message: string };

export function Workspace({ state, consultation: c, user }: { state: State; consultation: Consultation; user: User }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [pending, setPending] = useState<null | "structuring" | "reviewing">(null);
  const [toast, setToastState] = useState<(Toast & { id: number; leaving?: boolean }) | null>(null);
  const setToast = (t: Toast | null) => setToastState(t ? { ...t, id: Date.now() + Math.random() } : null);
  const [confirming, setConfirming] = useState(false);
  /** A "confirm" said while the Review before Sign-off was still running: signs once the Review comes back clean. */
  const confirmQueued = useRef(false);
  const [showSamples, setShowSamples] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const sampleMenuRef = useRef<HTMLDivElement>(null);

  // The sample menu closes on Escape or a click anywhere outside it.
  useEffect(() => {
    if (!showSamples) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setShowSamples(false);
    const onDown = (e: PointerEvent) => {
      if (!sampleMenuRef.current?.contains(e.target as Node)) setShowSamples(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [showSamples]);
  const signed = c.status === "signed";
  const gaps = openGaps(c);
  const blocker = signOffBlocker(c);
  const patient = state.patients.find((p) => p.id === c.patientId);
  const kase = state.cases.find((k) => k.id === c.caseId);
  const guidedOn = !signed && !!c.guided?.on;
  const currentField = guidedOn ? (c.guided?.current ?? null) : null;

  // Toast: fade out (120ms) before unmounting, so it leaves the way it came instead of vanishing.
  useEffect(() => {
    if (!toast || toast.leaving) return;
    const id = toast.id;
    const t = setTimeout(() => {
      setToastState((cur) => (cur?.id === id ? { ...cur, leaving: true } : cur));
      setTimeout(() => setToastState((cur) => (cur?.id === id ? null : cur)), 120);
    }, toast.kind === "error" ? 9000 : 6000);
    return () => clearTimeout(t);
  }, [toast]);

  /** Always act on the stored Consultation: it may have changed while an AI call was in flight. */
  const latest = () => getConsultation(c.id) ?? c;
  /** Saves a change the Clinician made, stamping the action for Active Time. */
  const saveC = (next: Consultation) => saveConsultation(recordActivity(next, new Date().toISOString()));
  /** Dictating or typing (in the box or a field) is Clinician time too: stamped at most every 10 seconds. */
  const stampTyping = () => {
    const last = latest().activity?.at(-1)?.replace(/^break:/, "");
    if (!signed && (!last || Date.now() - Date.parse(last) > 10_000)) saveC(latest());
  };

  function doSignOff() {
    try {
      saveC(signOff(latest(), signerOf(user), new Date().toISOString()));
      setConfirming(false);
      setToast({ kind: "success", message: `Signed by ${user.name}.` });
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
    const reviewCanHelp = needsReview(current) && current.status !== "signed" && hasContent(current);
    if (early && !reviewCanHelp) return setToast({ kind: "error", message: early });
    if (needsReview(current)) {
      saveC(current);
      setPending("reviewing");
      try {
        const sent = current.note;
        const result = (await postJson("/api/review", { note: sent, ...knownItems(current, getState(), user) })) as ReviewResult;
        current = applyReview(latest(), sent, result);
        saveC(current);
      } catch (e) {
        confirmQueued.current = false;
        return setToast({ kind: "error", message: `Review failed: ${(e as Error).message}` });
      } finally {
        setPending(null);
      }
    }
    const queued = confirmQueued.current;
    confirmQueued.current = false;
    const after = signOffBlocker(current);
    if (after) return setToast({ kind: "error", message: `Review done. ${after}` });
    if (needsReview(current)) return setToast({ kind: "info", message: "The note changed during the Review. Say “sign the note” again." });
    if (queued) return doSignOff();
    setConfirming(true);
  }

  async function submit(raw: string) {
    const input = raw.replace(SUBMIT_TRIGGER, "").trim();
    if (!input || pending) return;

    const command = parseVoiceCommand(input, { confirming });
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
          // In a Guided Session, an unmatched "skip X" must not be written into the Current Field.
          if (!gap && guidedOn) return setToast({ kind: "error", message: `No open Gap matches “${command.target}”` });
          if (!gap) break;
          setText("");
          saveC(dismissGap(latest(), gap.key));
          return setToast({ kind: "info", message: `Skipped: ${gap.question}` });
        }
        case "dismissFlag": {
          const open = signed ? [] : c.redFlags.filter((f) => f.status === "open");
          const flag = bestMatch(command.target, open, (f) => `${f.title} ${f.key.replace(/-/g, " ")} ${f.reason}`);
          if (!flag) break;
          setText("");
          saveC(dismissRedFlag(latest(), flag.key));
          return setToast({ kind: "info", message: `Red Flag dismissed: ${flag.title}` });
        }
        case "addProblem": {
          const problems = signed ? [] : (c.possibleProblems ?? []);
          const problem = bestMatch(command.target, problems, (p) => `${p.name} ${p.key.replace(/-/g, " ")}`);
          // Most of the problem's name must be said, so "add fever medicine" never accepts "Dengue fever".
          if (!problem || !saysMostOf(command.target, problem.name)) break;
          setText("");
          saveC(acceptProblem(latest(), problem.key));
          return setToast({ kind: "success", message: `Added to assessment: ${problem.name}` });
        }
        case "referTo": {
          // Only a showing Referral Suggestion is accepted; any other "refer to …" is Dictation into the note.
          const referral = matchReferral(latest(), command.target);
          if (!referral) break;
          setText("");
          saveC(acceptReferral(latest(), referral.specialty));
          return setToast({ kind: "success", message: `Added to plan: Refer to ${referral.specialty}` });
        }
      }
    }

    if (signed) return setToast({ kind: "error", message: "This SOAP Note is Signed and locked." });
    setConfirming(false);

    // "… twice daily. Sign the note.": place the Dictation first, then start the Sign-off.
    const beforeSign = splitTrailingSign(input);
    if (beforeSign) {
      if (await dictate(beforeSign)) await requestSignOff();
      return;
    }
    await dictate(input);
  }

  /** Places a Dictation in the note. Resolves to false when part of it could not be placed. */
  async function dictate(input: string): Promise<boolean> {
    // Guided Session: the phrase goes, verbatim, into the Current Field. No AI call.
    const guided = handleGuidedPhrase(latest(), input, getMemory(getState(), user.id).learnedCues);
    if (guided) {
      saveC(guided.consultation);
      setText("");
      setToast({ kind: "info", message: describeOutcome(guided.outcome) });
      return true;
    }

    // 1. The local parser: no AI call.
    const before = latest();
    const parsed = parseDictation(input, before.note, getMemory(getState(), user.id).learnedCues);
    const afterParse = applyParsed(before, input, parsed);
    saveC(afterParse);
    setText("");
    const placedHere = new Set(parsed.placements.map((p) => p.path)).size;
    if (!parsed.leftover) {
      setToast({ kind: "success", message: `Placed ${placedHere} ${placedHere === 1 ? "field" : "fields"} from your words · no AI call` });
      return true;
    }

    // 2. Only the Leftover goes to the AI.
    setPending("structuring");
    try {
      const result = (await postJson("/api/dictate", {
        note: afterParse.note,
        leftover: parsed.leftover,
        ...knownItems(afterParse, getState(), user),
      })) as LeftoverResult;
      const mem = getMemory(getState(), user.id);
      const next = applyLeftoverResult(latest(), before.note, result, mem.lockedTerms);
      saveC(next);
      const { memory, learned } = learnFromLeftover(mem, parsed.leftover, result, new Date().toISOString());
      if (learned.cues.length || learned.terms.length) setMemory(user.id, memory);
      const parts = [
        placedHere ? `${placedHere} placed from your words` : "",
        "AI placed the rest",
        learned.cues.length ? `learned ${learned.cues.map((q) => `“${q.phrase}”`).join(", ")}` : "",
        learned.terms.length ? `locked ${learned.terms.length} term${learned.terms.length === 1 ? "" : "s"}` : "",
        next.keptWording.length ? "kept your wording" : "",
      ].filter(Boolean);
      setToast({ kind: "success", message: parts.join(" · ") });
      return true;
    } catch (e) {
      // The parsed part is kept; put the Leftover back so the Clinician can retry it.
      setText(parsed.leftover);
      setToast({ kind: "error", message: `${placedHere ? `${placedHere} fields placed, but the` : "The"} AI couldn't place the rest: ${(e as Error).message}` });
      return false;
    } finally {
      setPending(null);
      inputRef.current?.focus();
    }
  }

  // Demo Tour: "Say it for me" drops a phrase into the Dictation box, as if Wispr Flow had typed it.
  useSayIntoBox(inputRef, onChange);
  // Wispr Flow's words reach the Dictation box wherever focus is, so there is no need to click into it first.
  useDictationTarget(inputRef, {
    box: signed ? "signed" : pending ? "busy" : "ready",
    onChange,
    onBlocked: (reason, phrase) => {
      // While the Review before Sign-off runs, an explicit "confirm" is remembered and "cancel" forgets it.
      // The prompt is not showing yet, so a stray "ok" or a repeated "sign the note" never queues a Sign-off.
      const command = reason === "busy" && pending === "reviewing" ? parseVoiceCommand(phrase) : null;
      if (command?.type === "confirm") {
        confirmQueued.current = true;
        return setToast({ kind: "info", message: "Confirmed: signing as soon as the Review is done" });
      }
      if (command?.type === "cancel") {
        confirmQueued.current = false;
        return setToast({ kind: "info", message: "Sign-off cancelled: the Review will still finish" });
      }
      setToast({
        kind: "info",
        message: reason === "signed" ? "This SOAP Note is Signed: Dictation not added" : "Still working on your last words: say that again in a moment",
      });
    },
  });

  function onChange(value: string) {
    const grew = value.length - text.length;
    setText(value);
    stampTyping();
    // Wispr Flow inserts a whole phrase at once; only then act on spoken triggers and commands,
    // so hand typing never submits mid-sentence (typists use ⌘/Ctrl + Enter).
    if (guidedOn) {
      // Guided Session: every phrase Flow drops in is handled at once, so the Current Field moves on.
      if (grew >= 2) void submit(value);
    } else if (grew >= 2 && (SUBMIT_TRIGGER.test(value) || parseVoiceCommand(value, { confirming }) || splitTrailingSign(value))) void submit(value);
  }

  return (
    <div className="mx-auto flex w-full max-w-[1520px] flex-1 flex-col px-8 py-6">
      <div className="no-print mb-6 flex items-end justify-between gap-6">
        <div className="min-w-0">
          <Link
            href={patient?.name ? `/patients/${c.patientId}` : "/"}
            className="inline-flex items-center gap-1 text-sm text-ink-3 transition-colors duration-150 hover:text-ink"
          >
            <ChevronLeft size={16} strokeWidth={1.5} aria-hidden />
            {patient?.name || "Patients"}
          </Link>
          <h1 className="mt-1 truncate text-[28px] font-medium leading-tight">{kase?.title || "New consultation"}</h1>
          <p className="figures mt-1 font-mono text-xs text-ink-3">
            Consultation · {new Date(c.createdAt).toLocaleString()} · {c.aiCalls} AI {c.aiCalls === 1 ? "call" : "calls"}
          </p>
          {c.narration?.urgent && (
            <p className="mt-2 inline-flex items-center gap-2 rounded-lg bg-danger-soft px-3 py-1.5 text-sm text-danger">
              <TriangleAlert size={16} strokeWidth={1.5} aria-hidden />
              Urgent: {c.narration.urgent}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-4">
        {!signed && !c.narration && c.dictations.length === 0 && (
          <button
            className="press inline-flex h-9 items-center gap-2 rounded-lg border border-line-strong bg-card px-3 text-sm hover:bg-raised"
            title="Let the Patient tell their story on this device before you start. Your PIN brings you back."
            onClick={() => {
              // The Patient's narration is never Clinician time: the gap after handing over does not count.
              const now = new Date().toISOString();
              saveConsultation(recordBreak(startNarration(latest(), now), now));
              router.push(`/narrate/${c.id}`);
            }}
          >
            <UserRound size={16} strokeWidth={1.5} aria-hidden />
            Hand to patient
          </button>
        )}
        {!signed && (
          <button
            className="press shrink-0 text-xs text-ink-3 hover:text-danger"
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
      </div>

      <div className="grid flex-1 items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)_minmax(0,3.5fr)]">
        {/* ---- Dictation: the "before". Pinned, so the prompt stays in view while the note scrolls. ---- */}
        <section className="no-print flex flex-col gap-4 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto">
          <div data-tour="dictation" className="rounded-xl border border-line bg-card p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-medium">Dictation</h2>
              <div ref={sampleMenuRef} className="relative flex items-center gap-3">
                <GuidedSwitch
                  on={guidedOn}
                  disabled={signed || !!pending}
                  onToggle={() => {
                    saveC(setGuided(latest(), !guidedOn));
                    inputRef.current?.focus();
                  }}
                />
                <button
                  className="press inline-flex h-8 items-center gap-1 rounded-lg border border-line px-2.5 text-[13px] text-ink-2 hover:bg-raised disabled:opacity-40"
                  disabled={signed}
                  aria-expanded={showSamples}
                  onClick={() => setShowSamples((s) => !s)}
                >
                  Load sample
                  <ChevronDown size={16} strokeWidth={1.5} aria-hidden />
                </button>
                {showSamples && (
                  <ul className="menu-in absolute right-0 z-10 mt-1 w-72 overflow-hidden rounded-xl border border-line bg-card p-1 text-sm shadow-[0_8px_24px_rgba(0,0,0,0.06)]">
                    {SAMPLE_DICTATIONS.map((s) => (
                      <li key={s.title}>
                        <button
                          className="w-full rounded-lg px-3 py-2 text-left transition-colors duration-150 hover:bg-raised"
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
            {guidedOn && <GuidedPrompt current={currentField} gaps={gaps.length} />}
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
                  ? "This SOAP Note is Signed and locked"
                  : guidedOn
                    ? "Hold your Wispr Flow key and answer. When you let go, it moves to the next field."
                    : !hasContent(c)
                    ? "Hold your Wispr Flow key and speak. Start sentences with section words like “chief complaint” or “allergies” and they go straight into the note.\n\nEnd with “generate note”, or press ⌘ Enter."
                    : "Keep talking: add details, or correct something (“change allergies to sulfa drugs”)"
              }
              className="w-full resize-y rounded-lg border border-line bg-canvas p-3 text-[15px] leading-relaxed placeholder:text-ink-3 focus:border-accent/40 focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:opacity-60"
            />
            <div className="mt-3 flex items-center justify-between gap-4">
              <p className="text-xs leading-5 text-ink-3">
                {guidedOn
                  ? "Say “skip”, “back”, “more”, or a field name like “allergies” to jump"
                  : "Say “sign the note”, “skip allergies” or “dismiss chest pain flag”"}
              </p>
              <button
                onClick={() => void submit(text)}
                disabled={!!pending || !text.trim()}
                className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-[background-color,transform,opacity] duration-150 ease-out hover:bg-accent-hover active:scale-[0.98] disabled:opacity-40"
              >
                {pending === "structuring" ? "Structuring" : pending === "reviewing" ? "Reviewing" : c.dictations.length ? "Update note" : "Generate note"}
                <Kbd>⌘↵</Kbd>
              </button>
            </div>
          </div>

          {!!c.narration?.transcript.length && (
            <div className="rounded-xl border border-line bg-card p-4">
              <h3 className="mb-3 text-sm font-medium text-ink-2">Patient narration</h3>
              <ol className="space-y-3 text-sm leading-6 text-ink-2">
                {c.narration.transcript.map((t, i) => (
                  <li key={i}>
                    <span className="mr-2 text-xs text-ink-3">{i === 0 ? "Story" : "Follow-up answers"}</span>
                    {i === 1 && c.narration!.followUps.length > 0 && (
                      <span className="block text-xs text-ink-3">Asked: {c.narration!.followUps.map((q) => q.en).join(" · ")}</span>
                    )}
                    <span className="whitespace-pre-wrap">{t}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {c.dictations.length > 0 && (
            <div className="rounded-xl border border-line bg-card p-4">
              <h3 className="mb-3 text-sm font-medium text-ink-2">What you said</h3>
              <ol className="max-h-[40vh] space-y-3 overflow-auto">
                {c.dictations.map((d, i) => {
                  const field = c.dictationFields?.[i];
                  return (
                    <li key={i} className="grid grid-cols-[20px_minmax(0,1fr)] gap-2 text-sm leading-6 text-ink-2">
                      <span className="figures pt-px font-mono text-xs text-ink-3">{i + 1}</span>
                      <span className="whitespace-pre-wrap">
                        {field && <span className="mr-2 text-xs text-ink-3">{FIELD_LABELS[field]} ←</span>}
                        {d}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </section>

        {/* ---- SOAP Note: the "after" ---- */}
        <SoapNoteView
          c={c}
          patient={state.patients.find((p) => p.id === c.patientId)}
          pending={pending}
          currentField={currentField}
          guidedOn={guidedOn}
          wpm={state.analytics?.wpm ?? DEFAULT_WPM}
          onTyping={stampTyping}
          onEdit={(path, value) => saveC(editField(latest(), path, value))}
        />

        {/* ---- Guidance ---- */}
        <aside className="no-print flex flex-col gap-4">
          <div data-tour="sign-off" data-confirming={confirming || undefined}>
          <SignOffPanel
            c={c}
            blocker={blocker}
            confirming={confirming}
            onStart={() => void requestSignOff()}
            reviewing={pending === "reviewing"}
            onCancel={() => setConfirming(false)}
            onConfirm={doSignOff}
            clinicianName={user.name}
          />
          </div>
          <div data-tour="red-flags">
            <RedFlagsPanel flags={c.redFlags} locked={signed} onDismiss={(k) => saveC(dismissRedFlag(latest(), k))} />
          </div>
          <ProblemsPanel
            problems={signed ? [] : (c.possibleProblems ?? [])}
            accepted={c.note.assessment.impression}
            onAccept={(key) => saveC(acceptProblem(latest(), key))}
          />
          <ReferralsPanel
            referrals={visibleReferrals(c)}
            onAccept={(specialty) => saveC(acceptReferral(latest(), specialty))}
          />
          <GapsPanel
            gaps={gaps}
            locked={signed}
            hasDictation={hasContent(c)}
            onSkip={(k) => saveC(dismissGap(latest(), k))}
          />
        </aside>
      </div>

      {toast && (
        <div
          key={toast.id}
          role="status"
          data-leaving={toast.leaving || undefined}
          className={`no-print toast fixed bottom-6 left-1/2 max-w-[640px] -translate-x-1/2 rounded-lg px-4 py-2.5 text-sm shadow-[0_8px_24px_rgba(0,0,0,0.12)] ${
            toast.kind === "error" ? "bg-danger text-white" : toast.kind === "success" ? "bg-ink text-white" : "border border-line bg-card text-ink"
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

function saysMostOf(spoken: string, name: string): boolean {
  const words = (s: string) => s.toLowerCase().match(/[\p{L}\p{M}\p{N}]{3,}/gu) ?? [];
  const said = new Set(words(spoken));
  const needed = words(name);
  const hit = needed.filter((w) => said.has(w) || [...said].some((s) => s.startsWith(w) || w.startsWith(s))).length;
  return needed.length > 0 && hit / needed.length >= 0.6 && words(spoken).length <= needed.length + 1;
}

/** What the AI should already know, so Red Flag and Gap keys stay stable and Locked Terms are respected. */
function knownItems(c: Consultation, s: State, user: User) {
  return {
    redFlags: c.redFlags.map(({ key, title }) => ({ key, title })),
    gaps: c.aiGaps.map(({ key, question }) => ({ key: key.replace(/^ai:/, ""), question })),
    lockedTerms: getMemory(s, user.id).lockedTerms.map((t) => t.term),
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

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded-[4px] border border-white/25 px-1 font-mono text-[11px] leading-4 text-white/80">{children}</kbd>
  );
}

function SoapNoteView({
  c,
  patient,
  pending,
  currentField,
  guidedOn,
  wpm,
  onTyping,
  onEdit,
}: {
  c: Consultation;
  patient?: Patient;
  pending: null | "structuring" | "reviewing";
  currentField: FieldPath | null;
  guidedOn: boolean;
  wpm: number;
  onTyping: () => void;
  onEdit: (path: FieldPath, value: string) => void;
}) {
  const signed = c.status === "signed";
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);
  // A Guided Session shows the form straight away, so the Current Field is visible.
  const empty = !hasContent(c) && !guidedOn;

  return (
    <section data-tour="soap-note" className="print-full relative rounded-xl border border-line bg-card px-6 pb-6 pt-5">
      <div className="mb-5 flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <h2 className="text-lg font-medium">SOAP Note</h2>
          <StatusText signed={signed} />
        </div>
        <div className="no-print flex gap-2">
          <IconButton
            icon={copied ? Check : Copy}
            label={copied ? "Copied" : "Copy as text"}
            onClick={async () => {
              const sig = signed
                ? `\n\nSigned by ${c.signedBy?.name}, ${c.signedBy?.role} on ${new Date(c.signedAt!).toLocaleString()}`
                : "\n\n(DRAFT – not signed)";
              try {
                await navigator.clipboard.writeText(soapNoteAsText(c.note) + sig);
              } catch {
                alert("Copy failed: this browser blocked clipboard access.");
                return;
              }
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          />
          <IconButton icon={Printer} label="Print or PDF" onClick={() => window.print()} />
          {canSharePrescription(c) && (
            <IconButton icon={MessageCircle} label="Share on WhatsApp" tour="share-prescription" onClick={() => setSharing(true)} />
          )}
        </div>
      </div>
      {sharing && <SharePrescriptionDialog c={c} patient={patient} onClose={() => setSharing(false)} />}

      {pending && (
        <div className="no-print absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-card/80">
          <div className="flex items-center gap-3 text-sm text-ink-2">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-accent border-t-transparent" aria-hidden />
            {pending === "reviewing" ? "Reviewing the note before Sign-off" : "Placing the Leftover"}
          </div>
        </div>
      )}

      {empty ? (
        <div className="flex flex-col items-center py-20 text-center">
          <AudioLines size={24} strokeWidth={1.5} className="text-ink-3" aria-hidden />
          <p className="mt-3 text-ink-2">Your SOAP Note appears here</p>
          <p className="mt-1 max-w-[22rem] text-sm text-ink-3">
            Section words are placed as you said them. Only what&apos;s left goes to the AI.
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-6">
            {SECTIONS.map((s) => (
              <SectionBlock key={s.key} section={s} c={c} locked={signed} currentField={currentField} onTyping={onTyping} onEdit={onEdit} />
            ))}
          </div>
          <MarkLegend className="no-print mt-6 border-t border-line pt-4" />
        </>
      )}

      {signed && (
        <div className="mt-6 border-t border-line pt-4 text-sm text-ink-2">
          <div className="flex items-center gap-2">
            <Lock size={16} strokeWidth={1.5} className="text-ink-3" aria-hidden />
            Signed by <span className="font-medium text-ink">{c.signedBy?.name}</span>, {c.signedBy?.role}
            <span className="figures font-mono text-xs text-ink-3">{new Date(c.signedAt!).toLocaleString()}</span>
          </div>
          <TimeStrip c={c} wpm={wpm} />
          {c.redFlags.length > 0 && (
            <ul className="mt-2 space-y-0.5 pl-6 text-xs text-ink-3">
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

function StatusText({ signed }: { signed: boolean }) {
  return signed ? (
    <span className="flex items-center gap-1.5 text-[13px] text-positive">
      <Lock size={14} strokeWidth={1.5} aria-hidden />
      Signed
    </span>
  ) : (
    <span className="flex items-center gap-1.5 text-[13px] text-pending">
      <span className="h-1.5 w-1.5 rounded-full bg-pending" aria-hidden />
      Draft
    </span>
  );
}

function IconButton({ icon: Icon, label, tour, onClick }: { icon: typeof Copy; label: string; tour?: string; onClick: () => void }) {
  return (
    <button
      data-tour={tour}
      className="press inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-[13px] text-ink-2 hover:bg-raised hover:text-ink"
      onClick={onClick}
    >
      <Icon size={16} strokeWidth={1.5} aria-hidden />
      {label}
    </button>
  );
}

function SectionBlock({
  section,
  c,
  locked,
  currentField,
  onTyping,
  onEdit,
}: {
  section: { key: SectionKey; title: string; letter?: string };
  c: Consultation;
  locked: boolean;
  currentField: FieldPath | null;
  onTyping: () => void;
  onEdit: (path: FieldPath, value: string) => void;
}) {
  const fields = Object.entries(c.note[section.key]) as [string, string][];
  return (
    <div>
      <h3 className="mb-1 flex items-center gap-3 text-sm text-ink-2">
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-line-strong font-mono text-xs text-ink">
          {section.letter ?? "Pt"}
        </span>
        {section.title}
      </h3>
      <dl className="divide-y divide-line border-y border-line">
        {fields.map(([field, value]) => {
          const path = `${section.key}.${field}` as FieldPath;
          const changed = c.lastChanged.includes(path);
          const kept = c.keptWording.includes(path);
          const source = value ? c.fieldSources[path] : undefined;
          const mark =
            source === "parsed" ? "mark-parsed" : source === "ai" ? "mark-ai" : source === "patient" ? "mark-patient" : "mark-none";
          const figures = path === "patient.age" || path === "objective.vitals";
          const isCurrent = currentField === path;
          return (
            <div
              key={`${path}:${value}`}
              ref={isCurrent ? scrollIntoViewOnce : undefined}
              aria-current={isCurrent ? "step" : undefined}
              className={`grid grid-cols-[minmax(0,11rem)_minmax(0,1fr)] items-start gap-4 py-2 transition-colors duration-200 ${
                isCurrent ? "-mx-3 rounded-lg bg-accent-soft px-3 shadow-[inset_2px_0_0_var(--color-accent)]" : changed ? "changed-field" : ""
              }`}
            >
              <dt className={`pt-1 text-[13px] leading-5 ${isCurrent ? "font-medium text-accent" : "text-ink-2"}`}>
                {FIELD_LABELS[path]}
                {isCurrent && <span className="no-print block text-xs font-normal text-accent">Speak now</span>}
                {changed && <span className="no-print block text-xs text-accent">Updated</span>}
                {kept && (
                  <span className="no-print block text-xs text-accent" title="The AI tried to reword one of your Locked Terms here">
                    Kept your wording
                  </span>
                )}
              </dt>
              <dd
                className={`${mark} pl-3`}
                title={
                  source === "parsed"
                    ? "Your words"
                    : source === "ai"
                      ? "Placed by AI"
                      : source === "patient"
                        ? "From patient, to confirm: dictate or type over it to make it yours"
                        : source === "typed"
                          ? "Typed"
                          : undefined
                }
              >
                <EditableField value={value} locked={locked} figures={figures} onTyping={onTyping} onSave={(v) => onEdit(path, v)} />
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

function EditableField({
  value,
  locked,
  figures,
  onTyping,
  onSave,
}: {
  value: string;
  locked: boolean;
  figures: boolean;
  onTyping: () => void;
  onSave: (v: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  const type = figures ? "figures font-mono text-[13px]" : "text-sm";
  if (locked) {
    return (
      <p className={`whitespace-pre-wrap py-1 leading-6 ${value ? type : "text-sm text-ink-3"}`}>{value || "Not recorded"}</p>
    );
  }
  return (
    <textarea
      data-soap-field
      value={draft}
      onChange={(e) => {
        setDraft(e.target.value);
        onTyping();
      }}
      onBlur={() => draft !== value && onSave(draft)}
      rows={1}
      placeholder="Not covered yet"
      className={`[field-sizing:content] w-full resize-none rounded-md bg-transparent py-1 leading-6 placeholder:text-ink-3/70 transition-colors duration-150 focus:bg-raised focus:outline-none ${type}`}
    />
  );
}

function Panel({
  children,
  tone = "plain",
  className = "",
}: {
  children: React.ReactNode;
  tone?: "plain" | "danger" | "positive" | "accent";
  className?: string;
}) {
  const tones = {
    plain: "border-line bg-card",
    danger: "border-danger/25 bg-card",
    positive: "border-positive/25 bg-card",
    accent: "border-accent/40 bg-accent-soft",
  };
  return <div className={`rounded-xl border p-4 ${tones[tone]} ${className}`}>{children}</div>;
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
      <Panel tone="positive">
        <div className="flex items-center gap-2 font-medium text-positive">
          <Lock size={16} strokeWidth={1.5} aria-hidden />
          Signed
        </div>
        <p className="mt-1 text-sm text-ink-2">{c.signedBy?.name}</p>
        <p className="figures font-mono text-xs text-ink-3">{new Date(c.signedAt!).toLocaleString()}</p>
        <p className="mt-2 text-xs text-ink-3">Signed SOAP Notes are locked</p>
      </Panel>
    );
  }
  if (confirming) {
    return (
      <Panel key="confirm" tone="accent" className="panel-swap">
        <div className="font-medium">Sign off as {props.clinicianName}?</div>
        <p className="mt-1 text-sm text-ink-2">Say “confirm” or “yes”, or click below. The SOAP Note will be locked.</p>
        <div className="mt-4 flex gap-2">
          <button
            onClick={props.onConfirm}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-accent px-3 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-[background-color,transform] duration-150 hover:bg-accent-hover active:scale-[0.98]"
          >
            <PenLine size={16} strokeWidth={1.5} aria-hidden />
            Confirm Sign-off
          </button>
          <button
            onClick={props.onCancel}
            className="press h-9 rounded-lg border border-line bg-card px-3 text-sm text-ink-2 hover:text-ink"
          >
            Cancel
          </button>
        </div>
      </Panel>
    );
  }
  const reviewCanHelp = needsReview(c) && hasContent(c);
  return (
    <Panel key="idle" className="panel-swap">
      <button
        onClick={props.onStart}
        disabled={!!blocker && !reviewCanHelp}
        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-line-strong bg-card text-sm font-medium transition-[background-color,transform,opacity] duration-150 hover:bg-raised active:scale-[0.98] disabled:opacity-40"
      >
        <PenLine size={16} strokeWidth={1.5} aria-hidden />
        {props.reviewing ? "Reviewing" : "Sign off"}
      </button>
      <p className="mt-3 text-xs leading-5 text-ink-3">
        {blocker && reviewCanHelp
          ? `${blocker} Once your plan deals with it, sign again and the Review re-checks.`
          : (blocker ??
            (needsReview(c)
              ? "A quick AI Review checks for Red Flags first. Or say “sign the note”."
              : "Reviewed. Say “sign the note” to finish."))}
      </p>
    </Panel>
  );
}

function RedFlagsPanel({ flags, locked, onDismiss }: { flags: RedFlag[]; locked: boolean; onDismiss: (key: string) => void }) {
  if (flags.length === 0) return null;
  const open = flags.some((f) => f.status === "open");
  return (
    <Panel tone={open ? "danger" : "plain"}>
      <h2 className={`mb-3 flex items-center gap-2 font-medium ${open ? "text-danger" : ""}`}>
        <TriangleAlert size={16} strokeWidth={1.5} aria-hidden />
        Red Flags
      </h2>
      <ul className="space-y-3">
        {flags.map((f) => (
          <li key={f.key} className={`flag-in rounded-lg p-3 text-sm ${f.status === "open" ? "bg-danger-soft" : "bg-raised"}`}>
            <div className="flex items-start justify-between gap-3">
              <span className={`font-medium ${f.status === "open" ? "text-ink" : "text-ink-2"}`}>{f.title}</span>
              <FlagStatus status={f.status} />
            </div>
            <p className="mt-1 text-[13px] leading-5 text-ink-2">{f.reason}</p>
            {f.status === "open" && !locked && (
              <p className="mt-2 text-xs text-ink-3">
                Address it in the plan, or{" "}
                <button className="press -my-1 inline-block py-1 text-ink-2 underline underline-offset-2 hover:text-ink" onClick={() => onDismiss(f.key)}>
                  dismiss
                </button>
              </p>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function FlagStatus({ status }: { status: RedFlag["status"] }) {
  const style = { open: "text-danger", addressed: "text-positive", dismissed: "text-ink-3" }[status];
  const dot = { open: "bg-danger", addressed: "bg-positive", dismissed: "bg-ink-3" }[status];
  return (
    <span className={`flex shrink-0 items-center gap-1.5 text-xs ${style}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden />
      {status[0].toUpperCase() + status.slice(1)}
    </span>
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
    <Panel>
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="font-medium">Gaps</h2>
        <span className="figures font-mono text-xs text-ink-3">{gaps.length} open</span>
      </div>
      {gaps.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-positive">
          <Check size={16} strokeWidth={1.5} aria-hidden />
          No open Gaps
        </p>
      ) : (
        <ul className="space-y-2">
          {gaps.map((g) => (
            <li key={g.key} className="group grid grid-cols-[12px_minmax(0,1fr)_auto] items-start gap-2 text-sm leading-5">
              <span className="mt-2 h-1 w-1 rounded-full bg-ink-3" aria-hidden />
              <span className="text-ink-2">{g.question}</span>
              <button
                className="press -my-1 py-1 text-xs text-ink-3 hover:text-ink focus:text-ink"
                onClick={() => onSkip(g.key)}
              >
                Skip
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-ink-3">Keep dictating and these close on their own</p>
    </Panel>
  );
}

function scrollIntoViewOnce(el: HTMLDivElement | null) {
  el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

/** The Guided Session switch: on by default, off for free Dictation. */
function GuidedSwitch({ on, disabled, onToggle }: { on: boolean; disabled: boolean; onToggle: () => void }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={onToggle}
      title="Guided Session: one field at a time. Switch off for free Dictation."
      className="inline-flex h-8 items-center gap-2 rounded-lg px-1.5 text-[13px] text-ink-2 transition-colors duration-150 hover:text-ink disabled:opacity-40"
    >
      <span className={`relative h-4 w-7 rounded-full transition-colors duration-150 ${on ? "bg-accent" : "bg-line-strong"}`}>
        <span
          className={`absolute left-0 top-0.5 h-3 w-3 rounded-full bg-white shadow-sm transition-transform duration-150 ${on ? "translate-x-3.5" : "translate-x-0.5"}`}
        />
      </span>
      Guided
    </button>
  );
}

/** What the Guided Session is waiting for: the Current Field and its question, or the end of the path. */
function GuidedPrompt({ current, gaps }: { current: FieldPath | null; gaps: number }) {
  return (
    <div className="mb-3 rounded-lg border border-accent/30 bg-accent-soft px-4 py-3" aria-live="polite">
      {current ? (
        <>
          <div className="text-xs text-accent">{FIELD_LABELS[current]}</div>
          <div className="mt-0.5 text-lg font-medium leading-snug">{FIELD_QUESTIONS[current]}</div>
        </>
      ) : (
        <>
          <div className="text-xs text-accent">Guided path done</div>
          <div className="mt-0.5 text-lg font-medium leading-snug">Say “sign the note”</div>
          {gaps > 0 && (
            <div className="mt-1 text-xs text-ink-2">
              {gaps} {gaps === 1 ? "Gap" : "Gaps"} still open, listed on the right
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** Possible Problems: suggestions for the Clinician only, never part of the note unless accepted (ADR 0004). */
function ProblemsPanel({
  problems,
  accepted,
  onAccept,
}: {
  problems: PossibleProblem[];
  accepted: string;
  onAccept: (key: string) => void;
}) {
  if (problems.length === 0) return null;
  return (
    <Panel>
      <h2 className="flex items-center gap-2 font-medium">
        <Lightbulb size={16} strokeWidth={1.5} className="text-ink-3" aria-hidden />
        Possible problems
      </h2>
      <p className="mb-3 mt-1 text-xs text-ink-3">Suggestions for you, not part of the note</p>
      <ul className="space-y-3">
        {problems.map((p) => {
          const isIn = accepted.toLowerCase().includes(p.name.toLowerCase());
          return (
            <li key={p.key} className="rounded-lg bg-raised p-3 text-sm">
              <div className="flex items-start justify-between gap-3">
                <span className="font-medium">{p.name}</span>
                {isIn ? (
                  <span className="flex shrink-0 items-center gap-1 text-xs text-positive">
                    <Check size={14} strokeWidth={1.5} aria-hidden />
                    In assessment
                  </span>
                ) : (
                  <button
                    onClick={() => onAccept(p.key)}
                    className="press inline-flex shrink-0 items-center gap-1 rounded-md border border-line-strong bg-card px-2 py-0.5 text-xs text-ink-2 hover:text-ink"
                  >
                    <Plus size={12} strokeWidth={1.5} aria-hidden />
                    Add to assessment
                  </button>
                )}
              </div>
              <p className="mt-1 text-[13px] leading-5 text-ink-2">
                <span className="text-ink-3">Because </span>
                {p.because}
              </p>
              <p className="mt-0.5 text-[13px] leading-5 text-ink-2">
                <span className="text-ink-3">To check </span>
                {p.toCheck}
              </p>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-ink-3">Or say “add” and the problem name</p>
    </Panel>
  );
}

/** Referral Suggestions: for the Clinician only, never part of the note unless accepted into the Plan (ADR 0004). */
function ReferralsPanel({
  referrals,
  onAccept,
}: {
  referrals: ReferralSuggestion[];
  onAccept: (specialty: ReferralSuggestion["specialty"]) => void;
}) {
  if (referrals.length === 0) return null;
  return (
    <Panel>
      <h2 className="flex items-center gap-2 font-medium">
        <CornerUpRight size={16} strokeWidth={1.5} className="text-ink-3" aria-hidden />
        Consider referral
      </h2>
      <p className="mb-3 mt-1 text-xs text-ink-3">Suggestions for you, not part of the note</p>
      <ul className="space-y-3">
        {referrals.map((r) => (
          <li key={r.specialty} className="rounded-lg bg-raised p-3 text-sm">
            <div className="flex items-start justify-between gap-3">
              <span className="font-medium">{r.specialty}</span>
              <button
                onClick={() => onAccept(r.specialty)}
                className="press inline-flex shrink-0 items-center gap-1 rounded-md border border-line-strong bg-card px-2 py-0.5 text-xs text-ink-2 hover:text-ink"
              >
                <Plus size={12} strokeWidth={1.5} aria-hidden />
                Add to plan
              </button>
            </div>
            {r.because && (
              <p className="mt-1 text-[13px] leading-5 text-ink-2">
                <span className="text-ink-3">Because </span>
                {r.because}
              </p>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-ink-3">Or say “refer to” and the specialty</p>
    </Panel>
  );
}

/** Time Saved for a Signed note, always with its formula one hover away. */
function TimeStrip({ c, wpm }: { c: Consultation; wpm: number }) {
  const t = timeFigures(c, wpm);
  const calls = `${c.aiCalls} AI ${c.aiCalls === 1 ? "call" : "calls"}`;
  const formula = `Typing estimate: ${t.words} words ÷ ${wpm} wpm = ${formatDuration(t.typingMs)}. Active time: your actions, gaps over 2 min and patient narration left out.`;
  return (
    <p className="figures mt-2 pl-6 font-mono text-xs text-ink-2" title={formula}>
      {t.measured ? (
        <>
          {formatDuration(t.activeMs)} active ·{" "}
          {t.savedMs >= 0 ? (
            <span className="text-positive">about {formatDuration(t.savedMs)} typing saved</span>
          ) : (
            <span>took {formatDuration(t.savedMs)} longer than typing</span>
          )}{" "}
          · {calls}
        </>
      ) : (
        <>Time not measured (signed before analytics) · {calls}</>
      )}
    </p>
  );
}
