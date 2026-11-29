"use client";

import Link from "next/link";
import { use } from "react";
import { Workspace } from "@/components/Workspace";
import { canOpenConsultation } from "@/domain/roles";
import { currentUser, useStore } from "@/lib/store";

export function ConsultationView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const state = useStore();
  if (!state) return null;

  const user = currentUser(state);
  if (!user) return null;

  const consultation = state.consultations.find((c) => c.id === id);
  if (!consultation) {
    return (
      <div className="mx-auto max-w-3xl px-8 py-12 text-ink-2">
        Consultation not found. <Link className="text-accent underline underline-offset-2" href="/">Back to Patients</Link>
      </div>
    );
  }

  if (!canOpenConsultation(user.role, user.id, consultation.doctorId)) {
    return (
      <div className="mx-auto max-w-3xl px-8 py-12">
        <h1 className="text-xl font-medium">This note belongs to another Doctor</h1>
        <p className="mt-2 text-ink-2">
          {user.role === "doctor"
            ? "Doctors can open only the notes they wrote. Ask the Doctor who signed this note if you need it."
            : "Your role does not open clinical notes. Ask a Doctor if you need this record."}
        </p>
        <Link className="mt-4 inline-block text-accent underline underline-offset-2" href="/">
          Back to Patients
        </Link>
      </div>
    );
  }

  return <Workspace state={state} consultation={consultation} user={user} />;
}
