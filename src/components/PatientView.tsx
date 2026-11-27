"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use } from "react";
import { startConsultation, useStore } from "@/lib/store";

export function PatientView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const state = useStore();
  const router = useRouter();
  if (!state) return null;

  const patient = state.patients.find((p) => p.id === id);
  if (!patient) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-10">
        Patient not found. <Link className="text-teal-700 underline" href="/">Back to Patients</Link>
      </div>
    );
  }
  const cases = state.cases.filter((k) => k.patientId === id);

  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-10">
      <Link href="/" className="text-sm text-slate-500 hover:text-slate-800">← Patients</Link>
      <div className="mt-3 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{patient.name || "Unnamed patient"}</h1>
          <p className="text-slate-500">{[patient.age && `${patient.age} y`, patient.sex].filter(Boolean).join(" · ")}</p>
        </div>
        <button
          className="rounded-lg bg-teal-600 text-white font-medium px-4 py-2 hover:bg-teal-700"
          onClick={() => router.push(`/consultations/${startConsultation(id)}`)}
        >
          + New Case
        </button>
      </div>

      <h2 className="mt-8 mb-3 font-semibold">Cases</h2>
      {cases.length === 0 && <p className="text-slate-500 text-sm">No Cases yet.</p>}
      <ul className="space-y-4">
        {cases.map((k) => (
          <li key={k.id} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="font-medium">{k.title || "Untitled Case"}</div>
            <div className="text-xs text-slate-500">Opened {new Date(k.createdAt).toLocaleDateString()}</div>
            <ul className="mt-3 divide-y divide-slate-100">
              {state.consultations
                .filter((c) => c.caseId === k.id)
                .map((c) => (
                  <li key={c.id}>
                    <Link href={`/consultations/${c.id}`} className="flex items-center justify-between py-2 text-sm hover:text-teal-700">
                      <span>
                        Consultation · {new Date(c.createdAt).toLocaleString()}
                        {c.note.assessment.impression && (
                          <span className="text-slate-500"> — {c.note.assessment.impression}</span>
                        )}
                      </span>
                      {c.status === "signed" ? (
                        <span className="rounded bg-emerald-100 text-emerald-800 text-xs px-2 py-0.5">Signed</span>
                      ) : (
                        <span className="rounded bg-amber-100 text-amber-800 text-xs px-2 py-0.5">Draft</span>
                      )}
                    </Link>
                  </li>
                ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
