"use client";

import { ArrowLeft, ArrowRight, AudioLines, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { backTour, JOURNEYS, nextTour, screenPath, stepOf, syncTour, tourConsultation, type TourContext, type TourState } from "@/domain/tour";
import { DEFAULT_WPM } from "@/domain/analytics";
import { clickForMe, sayForMe, setTour, startJourney, useTour } from "@/lib/demo";
import { useStore } from "@/lib/store";
import { HandoverCard, Scorecard } from "./TourCards";

const JOURNEY_NAMES = { patient: "Patient Journey", doctor: "Doctor Journey" } as const;

type Box = { top: number; left: number; width: number; height: number };

/**
 * The Demo Tour's coach: highlights the element a Tour Step is about and shows a small card beside the page,
 * with "Say it for me" for viewers without Wispr Flow. Moves on by itself when the step is done.
 */
export function DemoTour() {
  const tour = useTour();
  const state = useStore();
  const pathname = usePathname();
  const router = useRouter();
  const [box, setBox] = useState<Box | null>(null);
  const [confirming, setConfirming] = useState(false);

  const c = tour && state ? tourConsultation(tour, state.consultations) : null;
  const step = tour && state ? stepOf(tour) : null;
  const here = !!(tour && step && pathname === screenPath(tour, step.screen));

  // Follow the highlighted element as the page scrolls or changes, and read whether Sign-off awaits "confirm".
  useEffect(() => {
    if (!here || !step) return;
    let frame = 0;
    const measure = () => {
      const el = step.target ? document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`) : null;
      const r = el?.getBoundingClientRect();
      setBox((prev) => {
        if (!r || r.width === 0) return null;
        const next = { top: r.top, left: r.left, width: r.width, height: r.height };
        return prev && Object.entries(next).every(([k, v]) => Math.abs(prev[k as keyof Box] - v) < 0.5) ? prev : next;
      });
      setConfirming(!!document.querySelector("[data-confirming]"));
      frame = requestAnimationFrame(measure);
    };
    measure();
    return () => cancelAnimationFrame(frame);
  }, [here, step]);

  // Bring the highlighted element into view when a step begins.
  useEffect(() => {
    if (!here || !step?.target) return;
    const t = setTimeout(() => {
      document.querySelector(`[data-tour="${step.target}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }, 120);
    return () => clearTimeout(t);
  }, [here, step?.target, step?.id]);

  const ctx: TourContext | null = tour && state ? { path: pathname, c, confirming, shared: !!tour.shared } : null;

  // Hold on to the Consultation once the Doctor has started it, and move on once the viewer has done what the step asks.
  useEffect(() => {
    if (!tour || !ctx) return;
    const bound = c && !tour.consultationId ? { ...tour, consultationId: c.id } : tour;
    const next = syncTour(bound, ctx);
    if (next !== tour) setTour(next);
  });

  // Back and Next open the page the step they land on happens on.
  const go = (next: TourState) => {
    setTour(next);
    const path = screenPath(next, stepOf(next).screen);
    if (path !== pathname) router.push(path);
  };

  if (!tour || !step || !ctx || !state) return null;
  if (pathname === "/demo" || pathname === "/login") return null;

  if (!here) {
    return (
      <div className="no-print fixed bottom-6 right-6 z-30 flex items-center gap-3 rounded-full border border-line bg-card py-1.5 pl-4 pr-1.5 text-sm shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
        <span className="text-ink-2">Demo tour paused</span>
        <Link href={screenPath(tour, step.screen)} className="press inline-flex h-8 items-center gap-1 rounded-full bg-accent px-3 font-medium text-white">
          Resume
          <ArrowRight size={14} strokeWidth={1.75} aria-hidden />
        </Link>
        <button onClick={() => setTour(null)} className="press grid h-8 w-8 place-items-center rounded-full text-ink-3 hover:bg-raised hover:text-ink" aria-label="Exit tour">
          <X size={16} strokeWidth={1.5} aria-hidden />
        </button>
      </div>
    );
  }

  const steps = JOURNEYS[tour.journey];
  const last = tour.step === steps.length - 1;
  const phrase = step.say?.(ctx) ?? null;
  // Keep the card clear of what it points at: it sits on the side of the screen away from the highlight.
  const onLeft = !!box && box.left > window.innerWidth - (box.left + box.width);

  return (
    <>
      {box && (
        <div
          aria-hidden
          className="no-print pointer-events-none fixed z-30 rounded-xl ring-2 ring-accent ring-offset-4 ring-offset-canvas transition-[top,left,width,height] duration-200 ease-out"
          style={{ top: box.top, left: box.left, width: box.width, height: box.height }}
        />
      )}
      <div
        role="dialog"
        aria-label={`${JOURNEY_NAMES[tour.journey]}, step ${tour.step + 1} of ${steps.length}`}
        className={`no-print fixed bottom-6 z-30 w-[320px] max-w-[calc(100vw-3rem)] rounded-2xl border border-line bg-card p-5 shadow-[0_12px_32px_rgba(0,0,0,0.14)] ${onLeft ? "left-6" : "right-6"}`}
      >
        <div className="flex items-center justify-between gap-3">
          <span className="figures font-mono text-xs text-ink-3">
            {JOURNEY_NAMES[tour.journey]} · {tour.step + 1}/{steps.length}
          </span>
          <div className="-mr-1.5 flex">
            {!last && (
              <button
                onClick={() => router.push(startJourney(tour.journey))}
                className="press grid h-7 w-7 place-items-center rounded-lg text-ink-3 hover:bg-raised hover:text-ink"
                aria-label="Restart tour"
                title="Restart"
              >
                <RotateCcw size={14} strokeWidth={1.5} aria-hidden />
              </button>
            )}
            <button onClick={() => setTour(null)} className="press grid h-7 w-7 place-items-center rounded-lg text-ink-3 hover:bg-raised hover:text-ink" aria-label="Exit tour" title="Exit tour">
              <X size={16} strokeWidth={1.5} aria-hidden />
            </button>
          </div>
        </div>
        <div key={step.id} className="enter">
          <h2 className="mt-2 font-medium">{step.title(ctx)}</h2>
          <p className="mt-1.5 text-sm leading-6 text-ink-2">{step.body(ctx)}</p>
          {c && step.card === "handover" && <HandoverCard c={c} wpm={state.analytics?.wpm ?? DEFAULT_WPM} />}
          {c && step.card === "scorecard" && <Scorecard c={c} wpm={state.analytics?.wpm ?? DEFAULT_WPM} />}
          {phrase && (
            <button
              onClick={() => sayForMe(phrase)}
              className="press mt-4 flex w-full items-start gap-3 rounded-xl border border-accent/25 bg-accent-soft px-3 py-2.5 text-left hover:border-accent/50"
            >
              <AudioLines size={16} strokeWidth={1.75} className="mt-0.5 shrink-0 text-accent" aria-hidden />
              <span className="min-w-0">
                <span className="block text-sm font-medium text-accent">Say it for me</span>
                <span className="line-clamp-2 text-[13px] leading-5 text-ink-2">“{phrase}”</span>
              </span>
            </button>
          )}
        </div>
        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            onClick={() => go(backTour(tour, ctx))}
            disabled={tour.step === 0}
            className="press inline-flex h-8 items-center gap-1 rounded-lg px-2 text-sm text-ink-2 hover:bg-raised hover:text-ink disabled:opacity-0"
          >
            <ArrowLeft size={14} strokeWidth={1.75} aria-hidden />
            Back
          </button>
          {last ? (
            <div className="flex gap-2">
              <button
                onClick={() => router.push(startJourney(tour.journey))}
                className="press inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-3 text-sm text-ink-2 hover:bg-raised hover:text-ink"
              >
                <RotateCcw size={14} strokeWidth={1.75} aria-hidden />
                Restart
              </button>
              <button
                onClick={() => {
                  setTour(null);
                  router.push("/demo");
                }}
                className="press inline-flex h-8 items-center rounded-lg bg-ink px-3 text-sm font-medium text-white"
              >
                Demo home
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                // A step that asks for a click: Next does the click, and the tour moves on as if the viewer had.
                const clicked = step.done(ctx) ? null : clickForMe(step, tour);
                if (clicked) router.push(clicked);
                else go(nextTour(tour, ctx));
              }}
              className="press inline-flex h-8 items-center gap-1 rounded-lg border border-line px-3 text-sm text-ink-2 hover:bg-raised hover:text-ink"
            >
              Next
              <ArrowRight size={14} strokeWidth={1.75} aria-hidden />
            </button>
          )}
        </div>
      </div>
    </>
  );
}
