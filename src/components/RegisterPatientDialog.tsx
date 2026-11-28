"use client";

import { useEffect, useState } from "react";
import { registerPatient } from "@/lib/store";

/** Registers a Patient without starting a Consultation. Any role with `patient:create` may use it. */
export function RegisterPatientDialog({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (patientId: string) => void;
}) {
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [sex, setSex] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="backdrop-in fixed inset-0 z-20 flex items-center justify-center bg-ink/30 px-6" role="dialog" aria-modal aria-label="Register patient">
      <form
        className="modal-in w-full max-w-[420px] rounded-2xl border border-line bg-card p-6 shadow-[0_8px_24px_rgba(0,0,0,0.12)]"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return setError("Enter the Patient's name.");
          const id = registerPatient({ name, age, sex });
          onCreated(id);
        }}
      >
        <div className="font-medium">Register a Patient</div>
        <p className="mt-1 text-sm text-ink-2">
          Add the basics now. A Doctor fills in the clinical note during the consultation.
        </p>
        <div className="mt-5 space-y-4 text-sm">
          <label className="block">
            <span className="mb-1 block text-ink-2">Name</span>
            <input
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
              className="h-10 w-full rounded-lg border border-line-strong bg-canvas px-3 focus:border-accent/40 focus:outline-none focus:ring-2 focus:ring-accent/20"
              placeholder="e.g. Asha Menon"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-ink-2">Age</span>
              <input
                value={age}
                onChange={(e) => setAge(e.target.value)}
                inputMode="numeric"
                className="figures h-10 w-full rounded-lg border border-line-strong bg-canvas px-3 font-mono focus:border-accent/40 focus:outline-none focus:ring-2 focus:ring-accent/20"
                placeholder="34"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-ink-2">Sex</span>
              <select
                value={sex}
                onChange={(e) => setSex(e.target.value)}
                className="h-10 w-full rounded-lg border border-line-strong bg-canvas px-3 focus:border-accent/40 focus:outline-none focus:ring-2 focus:ring-accent/20"
              >
                <option value="">Not recorded</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </label>
          </div>
        </div>
        {error && <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="press h-9 rounded-lg border border-line px-3 text-sm text-ink-2 hover:text-ink">
            Cancel
          </button>
          <button className="press h-9 rounded-lg bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-40">
            Register Patient
          </button>
        </div>
      </form>
    </div>
  );
}
