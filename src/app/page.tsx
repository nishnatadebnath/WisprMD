"use client";

import { ArrowRight, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MarkLegend } from "@/components/MarkLegend";
import { RegisterPatientDialog } from "@/components/RegisterPatientDialog";
import { can } from "@/domain/roles";
import { useTour } from "@/lib/demo";
import { currentUser, resetDemoData, startConsultation, useStore } from "@/lib/store";

export default function PatientsPage() {
  const state = useStore();
  const router = useRouter();
  const [registering, setRegistering] = useState(false);
  const tour = useTour();
  if (!state) return null;

  const user = currentUser(state);
  if (!user) return null;

  const clinical = can(user.role, "consultation:read_note");
  const canStart = can(user.role, "consultation:create");
  const canRegister = can(user.role, "patient:create");

  return (
    <div className="mx-auto w-full max-w-[1200px] px-8 pb-24">
      <section className="grid items-center gap-12 py-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:py-20">
        <div className="enter">
          <p className="mb-3 text-sm text-ink-3">
            Signed in as <span className="text-ink">{user.name}</span> · {user.title || user.role}
          </p>
          <h1 className="text-[44px] font-medium leading-[1.06] tracking-[-0.02em] lg:text-[56px] lg:tracking-[-0.03em]">
            {clinical ? "Speak the consultation, sign the SOAP Note" : "Register the patient, hand over the device"}
          </h1>
          <p className="mt-5 max-w-[36rem] text-lg leading-7 text-ink-2">
            {clinical
              ? "Dictate with Wispr Flow in any mix of languages. Your section words go straight into the note as you said them, the AI only places what's left, and nothing is signed until every Red Flag is dealt with."
              : "Add the Patient's basics, then hand the device to a Doctor. Your role never opens the clinical note."}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {canStart && (
              <button
                className="inline-flex h-12 items-center gap-2 rounded-[10px] bg-accent px-5 font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-[background-color,transform] duration-150 ease-out hover:bg-accent-hover active:scale-[0.98]"
                onClick={() => router.push(`/consultations/${startConsultation(undefined, user.id)}`)}
              >
                <Plus size={18} strokeWidth={1.75} aria-hidden />
                New consultation
              </button>
            )}
            {canRegister && (
              <button
                className={`inline-flex h-12 items-center gap-2 rounded-[10px] px-5 font-medium transition-[background-color,transform] duration-150 ease-out active:scale-[0.98] ${
                  canStart
                    ? "border border-line-strong bg-card hover:bg-raised"
                    : "bg-accent text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] hover:bg-accent-hover"
                }`}
                onClick={() => setRegistering(true)}
              >
                <Plus size={18} strokeWidth={1.75} aria-hidden />
                Register patient
              </button>
            )}
          </div>
        </div>
        <CaseSheetPreview />
      </section>

      <section>
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-xl font-medium">Patients</h2>
          {can(user.role, "data:reset_demo") && (
            <button
              className="text-xs text-ink-3 transition-colors duration-150 hover:text-ink"
              onClick={() => confirm("Reset all demo data, including Memory, to the synthetic starting set?") && resetDemoData()}
            >
              Reset demo data
            </button>
          )}
        </div>
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
          {state.patients.map((p) => {
            const cases = clinical ? state.cases.filter((k) => k.patientId === p.id && k.doctorId === user.id) : [];
            const drafts = clinical
              ? state.consultations.filter((c) => c.patientId === p.id && c.doctorId === user.id && c.status === "draft").length
              : 0;
            const urgent = clinical
              ? state.consultations.some((c) => c.patientId === p.id && c.doctorId === user.id && c.status === "draft" && c.narration?.urgent)
              : false;
            const latest = cases[0]?.title;
            return (
              <li key={p.id} data-tour={tour?.patientId === p.id ? "demo-patient" : undefined}>
                <Link
                  href={`/patients/${p.id}`}
                  className="group grid grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto] items-center gap-6 px-5 py-3 transition-colors duration-150 hover:bg-raised"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium">{p.name || "Unnamed patient"}</div>
                    <div className="figures text-[13px] text-ink-3">
                      {[p.age && `${p.age} y`, p.sex].filter(Boolean).join(" · ") || "Details not yet dictated"}
                    </div>
                  </div>
                  <div className="min-w-0 truncate text-sm text-ink-2">
                    {clinical ? latest || <span className="text-ink-3">No Case yet</span> : <span className="text-ink-3">Registered {new Date(p.createdAt).toLocaleDateString()}</span>}
                  </div>
                  <div className="figures flex items-center gap-4 font-mono text-xs text-ink-3">
                    {urgent && (
                      <span className="flex items-center gap-1.5 text-danger">
                        <span className="h-1.5 w-1.5 rounded-full bg-danger" aria-hidden />
                        urgent
                      </span>
                    )}
                    {drafts > 0 && (
                      <span className="flex items-center gap-1.5 text-pending">
                        <span className="h-1.5 w-1.5 rounded-full bg-pending" aria-hidden />
                        {drafts} draft
                      </span>
                    )}
                    {clinical && (
                      <span>
                        {cases.length} {cases.length === 1 ? "case" : "cases"}
                      </span>
                    )}
                    <ArrowRight size={16} strokeWidth={1.5} className="text-ink-3 transition-colors duration-150 group-hover:text-ink" aria-hidden />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {registering && (
        <RegisterPatientDialog
          onClose={() => setRegistering(false)}
          onCreated={(patientId) => {
            setRegistering(false);
            router.push(`/patients/${patientId}`);
          }}
        />
      )}
    </div>
  );
}

/** The moment: one spoken sentence and the ruled case sheet it becomes, using the real samples' wording. */
function CaseSheetPreview() {
  const rows: { letter?: string; label: string; value: string; mark: "parsed" | "ai"; mono?: boolean }[] = [
    { letter: "S", label: "Chief complaint", value: "Chest pain since this morning", mark: "parsed" },
    { label: "History", value: "Central pressure into the left arm, sweating, 4 h", mark: "ai" },
    { label: "Allergies", value: "None known", mark: "parsed" },
    { letter: "O", label: "Vitals", value: "BP 150/95 · HR 104 · SpO2 96%", mark: "parsed", mono: true },
  ];
  return (
    <div className="enter relative [animation-delay:60ms]" aria-hidden>
      <div className="rounded-2xl border border-line bg-card p-2 shadow-[0_8px_24px_rgba(0,0,0,0.06)]">
        <div className="rounded-[10px] bg-raised px-5 py-4">
          <div className="mb-2 flex items-center gap-2 font-mono text-xs text-ink-3">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            Dictation
          </div>
          <p className="text-[15px] leading-6 text-ink-2">
            “Chief complaint chest pain since this morning. He says it goes into the left arm, sweating, about four hours.
            Allergies none known. BP 150 over 95, pulse 104, sats 96.”
          </p>
        </div>
        <div className="px-5 pb-3 pt-5">
          <div className="mb-3 flex items-baseline justify-between">
            <span className="font-medium">SOAP Note</span>
            <span className="figures font-mono text-xs text-ink-3">1 AI call</span>
          </div>
          <dl className="divide-y divide-line border-y border-line">
            {rows.map((r) => (
              <div key={r.label} className="grid grid-cols-[24px_8rem_minmax(0,1fr)] items-baseline gap-3 py-2.5">
                <span className="font-mono text-xs text-ink-3">{r.letter ?? ""}</span>
                <dt className="text-[13px] text-ink-2">{r.label}</dt>
                <dd className={`${r.mark === "parsed" ? "mark-parsed" : "mark-ai"} pl-3 text-sm ${r.mono ? "figures font-mono text-[13px]" : ""}`}>
                  {r.value}
                </dd>
              </div>
            ))}
          </dl>
          <MarkLegend className="mt-3" />
        </div>
      </div>
    </div>
  );
}
