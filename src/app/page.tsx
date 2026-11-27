"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { resetDemoData, startConsultation, useStore } from "@/lib/store";

export default function PatientsPage() {
  const state = useStore();
  const router = useRouter();
  if (!state) return null;

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10">
      <section className="rounded-2xl bg-gradient-to-br from-teal-600 to-teal-800 text-white p-8 mb-10">
        <h1 className="text-3xl font-semibold tracking-tight">Speak the consultation. Get the SOAP Note.</h1>
        <p className="mt-2 text-teal-50 max-w-2xl">
          Dictate naturally with Wispr Flow, in any mix of languages. WisprMD structures it, shows what you haven&apos;t
          asked yet, flags what you must not miss, and lets you correct and sign off by voice.
        </p>
        <button
          className="mt-6 rounded-lg bg-white text-teal-800 font-medium px-5 py-2.5 hover:bg-teal-50"
          onClick={() => router.push(`/consultations/${startConsultation()}`)}
        >
          + New consultation
        </button>
      </section>

      <div className="flex items-baseline justify-between mb-4">
        <h2 className="text-xl font-semibold">Patients</h2>
        <button
          className="text-xs text-slate-500 hover:text-slate-800"
          onClick={() => confirm("Reset all demo data to the synthetic starting set?") && resetDemoData()}
        >
          Reset demo data
        </button>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {state.patients.map((p) => {
          const cases = state.cases.filter((k) => k.patientId === p.id);
          const drafts = state.consultations.filter((c) => c.patientId === p.id && c.status === "draft").length;
          return (
            <li key={p.id}>
              <Link
                href={`/patients/${p.id}`}
                className="block rounded-xl border border-slate-200 bg-white p-4 hover:border-teal-400 hover:shadow-sm"
              >
                <div className="font-medium">{p.name || "Unnamed patient"}</div>
                <div className="text-sm text-slate-500">
                  {[p.age && `${p.age} y`, p.sex].filter(Boolean).join(" · ") || "Details not yet dictated"}
                </div>
                <div className="mt-2 text-xs text-slate-500">
                  {cases.length} {cases.length === 1 ? "Case" : "Cases"}
                  {drafts > 0 && <span className="ml-2 rounded bg-amber-100 text-amber-800 px-1.5 py-0.5">{drafts} Draft</span>}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
