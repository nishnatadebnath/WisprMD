"use client";

import { ArrowLeft, ArrowRight, AudioLines, Lock, TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { use, useEffect, useRef, useState } from "react";
import { applyNarrationResult, DEFAULT_PIN, finishNarration, type NarrationResult } from "@/domain/consultation";
import { applyIdentity, missingIdentity, readAge, readName } from "@/domain/narration";
import { setTour, useSayIntoBox, useTour } from "@/lib/demo";
import { useDictationTarget } from "@/lib/dictationTarget";
import { currentUser, getConsultation, getMemory, getState, saveConsultation, useStore } from "@/lib/store";

/**
 * Saying one of these at the end tells the app the Patient has finished. Only explicit phrases: everyday
 * endings like "हो गया" ("बुखार हो गया") or "done" must not cut a story short.
 */
const FINISHED = /[\s,.]*\b(i'?m done|i am done|that'?s all|that is all)[\s.!]*$|[\s,.]*(बस,?\s*हो\s*गया|bas,?\s*ho\s*gaya)[\s.!।]*$/iu;

/** What the screen asks when the narration left out the Patient's name or age. */
const IDENTITY_PROMPTS = {
  name: { en: "Please tell us your name", hi: "कृपया अपना नाम बताइए" },
  age: { en: "Please tell us your age", hi: "कृपया अपनी उम्र बताइए" },
} as const;

/** Non-uniform stagger for the Follow-up Questions, so they read as a sequence, not a block. */
const FOLLOW_UP_STAGGER = [0, 50, 90];

const MENTION: [string, string][] = [
  ["When it started", "कब से है"],
  ["Medicines you take", "कौन सी दवाइयाँ लेते हैं"],
  ["Allergies", "कोई एलर्जी"],
  ["Illnesses in the family", "परिवार में कोई बीमारी"],
  ["Sleep, appetite, habits", "नींद, भूख, आदतें"],
];

/**
 * The locked Patient Screen for a Patient Narration. Shows prompts in English and Hindi and a Dictation box,
 * nothing else from the app. Only the Clinician's PIN leads back to the Consultation, except in the Demo Tour.
 */
export function PatientScreen({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const state = useStore();
  const router = useRouter();
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const [askPin, setAskPin] = useState(false);
  const [badAnswer, setBadAnswer] = useState(false);
  const [stillSending, setStillSending] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const tour = useTour();

  // Demo Tour: "Say it for me" drops a phrase into the box, as if Wispr Flow had typed it.
  useSayIntoBox(inputRef, (value) => onChange(value));
  // Wispr Flow's words reach the box wherever the Patient taps, so they never have to click into it first.
  useDictationTarget(inputRef, {
    box: pending ? "busy" : "ready",
    onChange,
    onBlocked: () => setStillSending(true),
  });
  // The "say that again" line goes away on its own, like a toast.
  useEffect(() => {
    if (!stillSending) return;
    const t = setTimeout(() => setStillSending(false), 5000);
    return () => clearTimeout(t);
  }, [stillSending]);

  // Keep the Patient on this screen: the browser's back button does nothing here.
  useEffect(() => {
    history.pushState(null, "", location.href);
    const stay = () => history.pushState(null, "", location.href);
    window.addEventListener("popstate", stay);
    return () => window.removeEventListener("popstate", stay);
  }, []);

  if (!state) return null;
  const c = state.consultations.find((x) => x.id === id);
  const n = c?.narration;
  const active = c && c.status === "draft" && n?.status === "patient";

  // The name and age are asked for after the story and before any Follow-up Questions; sex never blocks.
  const missing = c ? missingIdentity(c.note) : null;
  const phase: "narrate" | "identity" | "followup" | "done" | "urgent" = !n
    ? "done"
    : n.urgent
      ? "urgent"
      : n.transcript.length === 0
        ? "narrate"
        : missing
          ? "identity"
          : n.transcript.length === 1 && n.followUps.length > 0
            ? "followup"
            : "done";

  /** What the screen shows right now; changing it re-runs the phase entrance. */
  const shown = !active && phase !== "urgent" ? "done" : phase === "identity" ? `identity-${missing}` : phase;
  /** In the Demo Tour the end of the narration offers to carry on as the doctor, without the PIN. */
  const demo = tour?.consultationId === id;

  function submitIdentity(raw: string) {
    const current = getConsultation(id);
    const field = current && missingIdentity(current.note);
    if (!current || !field) return;
    const said = raw.replace(FINISHED, "").trim();
    const value = field === "name" ? readName(said) : readAge(said);
    if (!value) return setBadAnswer(true);
    setBadAnswer(false);
    saveConsultation(applyIdentity(current, field, value));
    setText("");
  }

  function continueAsDoctor() {
    const current = getConsultation(id);
    if (current) saveConsultation(finishNarration(current, new Date().toISOString()));
    // The Demo Tour picks up at the Doctor's Patients list, where the Doctor finds this Patient.
    router.push("/");
  }

  /** Demo Tour: leave the Journey and go back to the demo's start. */
  function backToDemo() {
    setTour(null);
    router.push("/demo");
  }

  async function finish(raw: string) {
    const said = raw.replace(FINISHED, "").trim();
    const current = getConsultation(id);
    if (!said || pending || !current?.narration) return;
    const askFollowUps = current.narration.transcript.length === 0;
    setPending(true);
    setError(false);
    try {
      const res = await fetch("/api/narrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          current: { patient: current.note.patient, subjective: current.note.subjective },
          transcript: [...current.narration.transcript, said],
          askFollowUps,
          redFlags: current.redFlags.map(({ key, title }) => ({ key, title })),
          gaps: [],
          lockedTerms: getMemory(getState(), current.doctorId).lockedTerms.map((t) => t.term),
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Something went wrong");
      saveConsultation(applyNarrationResult(getConsultation(id) ?? current, said, body as NarrationResult, askFollowUps));
      setText("");
    } catch {
      setError(true);
    } finally {
      setPending(false);
      inputRef.current?.focus();
    }
  }

  function onChange(value: string) {
    const grew = value.length - text.length;
    setText(value);
    setBadAnswer(false);
    setStillSending(false);
    // A name or age is one short phrase: handle it as soon as Wispr Flow drops it in (3+ characters at once),
    // never letter by letter as someone types.
    if (phase === "identity") {
      if (grew >= 3) submitIdentity(value);
      return;
    }
    // Wispr Flow inserts a whole phrase at once; "I'm done" / "बस हो गया" at the end finishes.
    if (grew > 3 && FINISHED.test(value)) void finish(value);
  }

  function unlock(pin: string) {
    const expected = currentUser(getState())?.pin || DEFAULT_PIN;
    if (pin !== expected) return false;
    const current = getConsultation(id);
    if (current) saveConsultation(finishNarration(current, new Date().toISOString()));
    router.push(`/consultations/${id}`);
    return true;
  }

  return (
    <div className="relative flex flex-1 flex-col items-center px-8 py-12">
      <button
        onClick={() => setAskPin(true)}
        className="press absolute right-6 top-4 inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs text-ink-3 hover:bg-raised hover:text-ink"
      >
        <Lock size={14} strokeWidth={1.5} aria-hidden />
        Clinician
      </button>

      <div className="w-full max-w-[720px]">
        <div className="mb-10 flex items-center gap-2 text-ink-2">
          <AudioLines size={20} strokeWidth={1.75} className="text-accent" aria-hidden />
          <span className="font-medium">Before you see the doctor</span>
          <span className="text-ink-3">· डॉक्टर से मिलने से पहले</span>
        </div>

        <div key={shown} className={shown === "urgent" ? "phase-urgent" : "phase-enter"}>
        {(!active && phase !== "urgent") || phase === "done" ? (
          <>
            <Message en="Thank you, the doctor will see this" hi="धन्यवाद, डॉक्टर इसे देखेंगे" />
            {demo && <DemoHandover onContinue={continueAsDoctor} onBack={backToDemo} />}
          </>
        ) : phase === "urgent" ? (
          <>
            <div className="rounded-xl border border-danger/30 bg-danger-soft px-8 py-10 text-center">
              <TriangleAlert size={32} strokeWidth={1.5} className="mx-auto text-danger" aria-hidden />
              <p className="mt-4 text-[32px] font-medium leading-tight text-danger">Please tell the reception staff now</p>
              <p className="mt-2 text-2xl text-ink">कृपया अभी रिसेप्शन पर बताइए</p>
            </div>
            {demo && <DemoHandover onContinue={continueAsDoctor} onBack={backToDemo} />}
          </>
        ) : (
          <>
            {phase === "identity" && missing ? (
              <>
                <h1 className="text-[36px] font-medium leading-tight tracking-[-0.02em]">{IDENTITY_PROMPTS[missing].en}</h1>
                <p className="mt-2 text-2xl text-ink-2">{IDENTITY_PROMPTS[missing].hi}</p>
              </>
            ) : phase === "narrate" ? (
              <>
                <h1 className="text-[36px] font-medium leading-tight tracking-[-0.02em]">Tell us what&apos;s bothering you, in your own words</h1>
                <p className="mt-2 text-2xl text-ink-2">अपनी परेशानी अपने शब्दों में बताइए</p>
                <div className="mt-6 rounded-xl border border-line bg-card px-5 py-4">
                  <p className="text-sm text-ink-2">You can also mention · आप यह भी बता सकते हैं</p>
                  <ul className="mt-2 grid gap-x-6 gap-y-1 text-[15px] sm:grid-cols-2">
                    {MENTION.map(([en, hi]) => (
                      <li key={en}>
                        {en} <span className="text-ink-3">· {hi}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            ) : (
              <>
                <h1 className="text-[32px] font-medium leading-tight tracking-[-0.02em]">A few more questions</h1>
                <p className="mt-1 text-xl text-ink-2">कुछ और सवाल</p>
                <ol className="mt-6 space-y-3">
                  {n!.followUps.map((q, i) => (
                    <li
                      key={i}
                      className="rise-in rounded-xl border border-line bg-card px-5 py-3"
                      style={{ transitionDelay: `${FOLLOW_UP_STAGGER[i] ?? 0}ms` }}
                    >
                      <div className="text-lg">{q.en}</div>
                      <div className="text-ink-2">{q.hi}</div>
                    </li>
                  ))}
                </ol>
              </>
            )}

            <textarea
              ref={inputRef}
              autoFocus
              data-tour="patient-input"
              value={text}
              disabled={pending}
              onChange={(e) => onChange(e.target.value)}
              rows={phase === "identity" ? 2 : 6}
              placeholder={
                phase === "identity"
                  ? "Hold the Wispr Flow key and speak, or type · बोलने के लिए Wispr Flow की बटन दबाकर रखें, या लिखें"
                  : "Hold the Wispr Flow key and speak · बोलने के लिए Wispr Flow की बटन दबाकर रखें\n\nSay “I'm done” when finished · खत्म होने पर “बस, हो गया” कहें"
              }
              className="mt-6 w-full resize-none rounded-xl border border-line bg-card p-4 text-lg leading-relaxed placeholder:text-ink-3 focus:border-accent/40 focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:opacity-60"
            />
            {badAnswer && (
              <p className="mt-3 text-danger">
                {missing === "age"
                  ? "Please say your age in years, for example 45 · कृपया अपनी उम्र सालों में बताइए, जैसे 45"
                  : "Please say your name · कृपया अपना नाम बताइए"}
              </p>
            )}
            {stillSending && (
              <p className="mt-3 text-ink-2">
                Still sending your last answer, please say that again · पिछला जवाब भेजा जा रहा है, कृपया फिर से बोलिए
              </p>
            )}
            {error && (
              <p className="mt-3 text-danger">
                Something went wrong, please tell the reception staff · कुछ गड़बड़ हुई, कृपया रिसेप्शन पर बताइए
              </p>
            )}
            <div className="mt-4 flex justify-end">
              <button
                onClick={() => (phase === "identity" ? submitIdentity(text) : void finish(text))}
                disabled={pending || !text.trim()}
                className="inline-flex h-12 items-center rounded-[10px] bg-accent px-6 text-lg font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-[background-color,transform,opacity] duration-150 hover:bg-accent-hover active:scale-[0.98] disabled:opacity-40"
              >
                {pending ? "Please wait · कृपया रुकिए" : phase === "identity" ? "Next · आगे" : "I'm done · बस, हो गया"}
              </button>
            </div>
          </>
        )}
        </div>
      </div>

      {askPin && <PinDialog onCancel={() => setAskPin(false)} onSubmit={unlock} />}
    </div>
  );
}

/** Demo Tour only: carry on as the doctor (no PIN), or go back to the demo's start. */
function DemoHandover({ onContinue, onBack }: { onContinue: () => void; onBack: () => void }) {
  return (
    <div data-tour="handover" className="mx-auto flex w-fit flex-wrap justify-center gap-3">
      <button onClick={onBack} className="press inline-flex h-12 items-center gap-2 rounded-[10px] border border-line-strong bg-card px-5 font-medium hover:bg-raised">
        <ArrowLeft size={18} strokeWidth={1.75} aria-hidden />
        Go back
      </button>
      <button
        onClick={onContinue}
        className="press inline-flex h-12 items-center gap-2 rounded-[10px] bg-accent px-5 font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] hover:bg-accent-hover"
      >
        Continue as the doctor
        <ArrowRight size={18} strokeWidth={1.75} aria-hidden />
      </button>
    </div>
  );
}

function Message({ en, hi }: { en: string; hi: string }) {
  return (
    <div className="py-16 text-center">
      <p className="text-[36px] font-medium leading-tight">{en}</p>
      <p className="mt-2 text-2xl text-ink-2">{hi}</p>
    </div>
  );
}

const MAX_TRIES = 5;
const LOCK_MS = 60_000;

function PinDialog({ onCancel, onSubmit }: { onCancel: () => void; onSubmit: (pin: string) => boolean }) {
  const [pin, setPin] = useState("");
  const [wrong, setWrong] = useState(false);
  const tries = useRef(0);
  const [locked, setLocked] = useState(false);
  // Escape cancels, like every dialog.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);
  return (
    <div className="backdrop-in fixed inset-0 z-20 flex items-center justify-center bg-ink/30 px-6" role="dialog" aria-modal aria-label="Clinician PIN">
      <form
        className="modal-in w-full max-w-[320px] rounded-2xl border border-line bg-card p-6 shadow-[0_8px_24px_rgba(0,0,0,0.12)]"
        onSubmit={(e) => {
          e.preventDefault();
          if (locked) return;
          if (!onSubmit(pin)) {
            tries.current += 1;
            if (tries.current >= MAX_TRIES) {
              tries.current = 0;
              setLocked(true);
              setTimeout(() => setLocked(false), LOCK_MS);
            }
            setWrong(true);
            setPin("");
          }
        }}
      >
        <div className="font-medium">Clinician PIN</div>
        <p className="mt-1 text-sm text-ink-2">Enter your 4-digit PIN to open the Consultation</p>
        <input
          autoFocus
          inputMode="numeric"
          type="password"
          maxLength={4}
          value={pin}
          onChange={(e) => {
            setPin(e.target.value.replace(/\D/g, ""));
            setWrong(false);
          }}
          className="figures mt-4 h-12 w-full rounded-lg border border-line-strong bg-canvas px-3 text-center font-mono text-2xl tracking-[0.4em] focus:outline-none focus:ring-2 focus:ring-accent/30"
          aria-label="PIN"
        />
        {locked ? (
          <p className="mt-2 text-sm text-danger">Too many wrong tries. Try again in a minute</p>
        ) : (
          wrong && <p className="mt-2 text-sm text-danger">Wrong PIN</p>
        )}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="press h-9 rounded-lg border border-line px-3 text-sm text-ink-2 hover:text-ink">
            Cancel
          </button>
          <button
            disabled={pin.length !== 4 || locked}
            className="press h-9 rounded-lg bg-ink px-4 text-sm font-medium text-white disabled:opacity-40"
          >
            Open
          </button>
        </div>
      </form>
    </div>
  );
}

