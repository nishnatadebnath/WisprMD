"use client";

import { ChevronLeft, ChevronRight, Lock, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use } from "react";
import { can } from "@/domain/roles";
import { currentUser, startConsultation, useStore } from "@/lib/store";

export function PatientView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const state = useStore();
  const router = useRouter();
  if (!state) return null;

  const user = currentUser(state);
  if (!user) return null;

  const patient = state.patients.find((p) => p.id === id);
  if (!patient) {
    return (
      <div className="mx-auto max-w-3xl px-8 py-12 text-ink-2">
        Patient not found.{" "}
        <Link className="text-accent underline underline-offset-2" href="/">
          Back to Patients
        </Link>
      </div>
    );
  }

  const clinical = can(user.role, "consultation:read_note");
  const cases = clinical ? state.cases.filter((k) => k.patientId === id && k.doctorId === user.id) : [];

  return (
    <div className="mx-auto w-full max-w-[960px] px-8 pb-24 pt-8">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-ink-3 transition-colors duration-150 hover:text-ink">
        <ChevronLeft size={16} strokeWidth={1.5} aria-hidden />
        Patients
      </Link>
      <div className="mt-2 flex items-end justify-between gap-6">
        <div>
          <h1 className="text-[32px] font-medium leading-tight">{patient.name || "Unnamed patient"}</h1>
          <p className="figures mt-1 text-ink-2">{[patient.age && `${patient.age} y`, patient.sex].filter(Boolean).join(" · ")}</p>
        </div>
        {can(user.role, "consultation:create") && (
          <button
            className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-accent px-4 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-[background-color,transform] duration-150 hover:bg-accent-hover active:scale-[0.98]"
            onClick={() => router.push(`/consultations/${startConsultation(id, user.id)}`)}
          >
            <Plus size={16} strokeWidth={1.5} aria-hidden />
            New Case
          </button>
        )}
      </div>

      {!clinical ? (
        <p className="mt-10 rounded-xl border border-dashed border-line-strong px-5 py-6 text-sm text-ink-3">
          Clinical records are hidden for your role. This Patient&apos;s notes belong to the Doctor who wrote them.
        </p>
      ) : (
        <>
          <h2 className="mb-3 mt-10 text-sm text-ink-2">Your Cases</h2>
          {cases.length === 0 && <p className="text-sm text-ink-3">No Cases yet</p>}
          <ul className="space-y-4">
            {cases.map((k) => (
              <li key={k.id} className="rounded-xl border border-line bg-card">
                <div className="flex items-baseline justify-between px-5 pb-3 pt-4">
                  <div className="font-medium">{k.title || "Untitled Case"}</div>
                  <div className="figures font-mono text-xs text-ink-3">Opened {new Date(k.createdAt).toLocaleDateString()}</div>
                </div>
                <ul className="divide-y divide-line border-t border-line">
                  {state.consultations
                    .filter((c) => c.caseId === k.id && c.doctorId === user.id)
                    .map((c) => (
                      <li key={c.id}>
                        <Link
                          href={`/consultations/${c.id}`}
                          className="group grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-4 px-5 py-3 text-sm transition-colors duration-150 hover:bg-raised"
                        >
                          <span className="min-w-0 truncate">
                            <span className="figures font-mono text-xs text-ink-3">{new Date(c.createdAt).toLocaleString()}</span>
                            {c.note.assessment.impression && <span className="ml-3 text-ink-2">{c.note.assessment.impression}</span>}
                          </span>
                          {c.status === "signed" ? (
                            <span className="flex items-center gap-1.5 text-xs text-positive">
                              <Lock size={14} strokeWidth={1.5} aria-hidden />
                              Signed
                            </span>
                          ) : (
                            <span className="flex items-center gap-1.5 text-xs text-pending">
                              <span className="h-1.5 w-1.5 rounded-full bg-pending" aria-hidden />
                              Draft
                            </span>
                          )}
                          <ChevronRight size={16} strokeWidth={1.5} className="text-ink-3 transition-colors duration-150 group-hover:text-ink" aria-hidden />
                        </Link>
                      </li>
                    ))}
                </ul>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
