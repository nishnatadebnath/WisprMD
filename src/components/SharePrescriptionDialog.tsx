"use client";

import { useEffect, useState } from "react";
import type { Consultation, Patient } from "@/domain/consultation";
import { prescriptionText, readPhone, whatsappLink } from "@/domain/prescription";
import { markPrescriptionShared } from "@/lib/demo";
import { setPatientPhone } from "@/lib/store";

/**
 * Hands the Prescription to WhatsApp: the Clinician may type the Patient's number (optional) and then presses Send in
 * WhatsApp. The app sends nothing itself and the Consultation keeps no record of the share; only a running Demo Tour
 * notes it, to finish its step.
 * Saving the number to the Patient is opt-in, so a number typed once (e.g. a presenter's own in the demo) is not kept.
 */
export function SharePrescriptionDialog({ c, patient, onClose }: { c: Consultation; patient?: Patient; onClose: () => void }) {
  const saved = patient?.phone ?? "";
  const [typed, setTyped] = useState(saved);
  const [save, setSave] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const read = readPhone(typed);
  const changed = "phone" in read && read.phone !== null && read.phone !== (saved || null);

  return (
    <div className="no-print backdrop-in fixed inset-0 z-40 flex items-center justify-center bg-ink/30 px-6" role="dialog" aria-modal aria-label="Share Prescription">
      <form
        className="modal-in w-full max-w-[460px] rounded-2xl border border-line bg-card p-6 shadow-[0_8px_24px_rgba(0,0,0,0.12)]"
        onSubmit={(e) => {
          e.preventDefault();
          if ("error" in read) return setError(read.error);
          if (patient && changed && save) setPatientPhone(patient.id, read.phone);
          window.open(whatsappLink(prescriptionText(c), read.phone), "_blank", "noopener,noreferrer");
          markPrescriptionShared();
          onClose();
        }}
      >
        <div className="font-medium">Share the Prescription on WhatsApp</div>
        <p className="mt-1 text-sm text-ink-2">
          WhatsApp opens with the Prescription filled in, and you press Send there. Leave the number blank to pick a contact in WhatsApp.
        </p>
        <pre className="mt-4 max-h-48 overflow-y-auto whitespace-pre-wrap rounded-lg border border-line bg-canvas px-3 py-2.5 font-sans text-[13px] leading-5 text-ink-2">
          {prescriptionText(c)}
        </pre>
        <label className="mt-4 block text-sm">
          <span className="mb-1 block text-ink-2">Patient&apos;s WhatsApp number (optional)</span>
          <input
            autoFocus
            type="tel"
            value={typed}
            onChange={(e) => {
              setTyped(e.target.value);
              setError(null);
            }}
            aria-invalid={!!error}
            className="figures h-10 w-full rounded-lg border border-line-strong bg-canvas px-3 font-mono focus:border-accent/40 focus:outline-none focus:ring-2 focus:ring-accent/20"
            placeholder="98765 43210 or +44 7700 900123"
          />
        </label>
        {error && <p className="mt-2 text-sm text-danger">{error}</p>}
        {patient && changed && (
          <label className="mt-3 flex items-center gap-2 text-sm text-ink-2">
            <input type="checkbox" checked={save} onChange={(e) => setSave(e.target.checked)} className="accent-[var(--color-accent)]" />
            Save this number to {patient.name || "the Patient"}
          </label>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="press h-9 rounded-lg border border-line px-3 text-sm text-ink-2 hover:text-ink">
            Cancel
          </button>
          <button className="press h-9 rounded-lg bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover">Open WhatsApp</button>
        </div>
      </form>
    </div>
  );
}
