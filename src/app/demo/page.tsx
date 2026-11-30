"use client";

import { ArrowRight, AudioLines, Stethoscope, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startJourney } from "@/lib/demo";
import type { Journey } from "@/domain/tour";

const JOURNEY_CARDS: { journey: Journey; icon: typeof UserRound; title: string; body: string; steps: string[] }[] = [
  {
    journey: "patient",
    icon: UserRound,
    title: "Patient Journey",
    body: "Starts with the device in the Patient's hands. They tell their story in their own words, then the doctor takes over.",
    steps: ["Patient Narration, Hindi or English", "Name and age check", "Follow-up Questions", "Doctor finds them on the Patients list", "Doctor finishes and signs"],
  },
  {
    journey: "doctor",
    icon: Stethoscope,
    title: "Doctor Journey",
    body: "Starts at the Patients list. The Doctor opens a Patient, starts a new Case, and the Guided Session asks for one field at a time, by voice, with no AI call.",
    steps: ["Pick a Patient", "Start a new Case", "Guided Session, field by field", "Voice Correction", "AI Review and Red Flags", "Sign-off"],
  },
];

export default function DemoPage() {
  const router = useRouter();
  return (
    <div className="mx-auto w-full max-w-[1040px] px-8 py-16">
      <div className="enter">
        <div className="flex items-center gap-2 text-[17px] font-semibold tracking-tight">
          <AudioLines size={20} strokeWidth={1.75} className="text-accent" aria-hidden />
          WisprMD
        </div>
        <h1 className="mt-8 max-w-[40rem] text-[44px] font-medium leading-[1.06] tracking-[-0.02em]">
          Speak the consultation, sign the SOAP Note
        </h1>
        <p className="mt-4 max-w-[36rem] text-lg leading-7 text-ink-2">
          Pick where to start. A short tour walks you through each step, and “Say it for me” speaks for you if you don&apos;t have
          Wispr Flow.
        </p>
      </div>

      <div className="enter mt-12 grid gap-6 [animation-delay:60ms] md:grid-cols-2">
        {JOURNEY_CARDS.map(({ journey, icon: Icon, title, body, steps }) => (
          <button
            key={journey}
            onClick={() => router.push(startJourney(journey))}
            className="press group flex flex-col rounded-2xl border border-line bg-card p-6 text-left transition-[border-color,box-shadow] duration-150 hover:border-line-strong hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)]"
          >
            <Icon size={24} strokeWidth={1.5} className="text-accent" aria-hidden />
            <h2 className="mt-4 text-xl font-medium">{title}</h2>
            <p className="mt-2 text-ink-2">{body}</p>
            <ol className="mt-5 space-y-1.5 border-t border-line pt-4 text-sm text-ink-2">
              {steps.map((s, i) => (
                <li key={s} className="grid grid-cols-[20px_minmax(0,1fr)] gap-2">
                  <span className="figures font-mono text-xs leading-5 text-ink-3">{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
            <span className="mt-6 inline-flex items-center gap-1.5 font-medium text-accent">
              Start
              <ArrowRight size={16} strokeWidth={1.75} className="transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
            </span>
          </button>
        ))}
      </div>

      <p className="mt-10 text-sm text-ink-3">
        Starting a journey resets the demo data in this browser. To look around freely,{" "}
        <Link href="/login" className="text-ink-2 underline underline-offset-2 hover:text-ink">
          sign in with a demo account
        </Link>
        .
      </p>
    </div>
  );
}
