"use client";

import Link from "next/link";
import { use } from "react";
import { Workspace } from "@/components/Workspace";
import { useStore } from "@/lib/store";

export function ConsultationView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const state = useStore();
  if (!state) return null;

  const consultation = state.consultations.find((c) => c.id === id);
  if (!consultation) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-10">
        Consultation not found. <Link className="text-teal-700 underline" href="/">Back to Patients</Link>
      </div>
    );
  }
  return <Workspace state={state} consultation={consultation} />;
}
