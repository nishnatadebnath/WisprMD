"use client";

import { AudioLines } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { setClinician, useStore } from "@/lib/store";

export function AppHeader() {
  const state = useStore();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [pin, setPin] = useState("");
  const pathname = usePathname();
  const remembered = state ? state.memory.learnedCues.length + state.memory.lockedTerms.length : 0;

  // The Patient Screen shows nothing else from the app.
  if (pathname.startsWith("/narrate/")) return null;

  return (
    <header className="no-print border-b border-line bg-card">
      <div className="mx-auto flex h-14 max-w-[1520px] items-center justify-between px-8">
        <Link href="/" className="flex items-center gap-2 text-[17px] font-semibold tracking-tight">
          <AudioLines size={20} strokeWidth={1.75} className="text-accent" aria-hidden />
          WisprMD
        </Link>
        {state && (
          <div className="flex items-center gap-6 text-sm">
            <Link href="/analytics" className="text-ink-2 transition-colors duration-150 hover:text-ink">
              Analytics
            </Link>
            <Link href="/memory" className="text-ink-2 transition-colors duration-150 hover:text-ink">
              Memory
              {remembered > 0 && <span className="figures ml-2 font-mono text-xs text-ink-3">{remembered}</span>}
            </Link>
            {editing ? (
              <form
                className="flex items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (name.trim()) {
                    setClinician({ name: name.trim(), role: role.trim(), pin: /^\d{4}$/.test(pin) ? pin : state.clinician.pin });
                  }
                  setEditing(false);
                }}
              >
                <input
                  className="h-8 rounded-lg border border-line-strong bg-card px-2 focus:outline-none focus:ring-2 focus:ring-accent/30"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Name"
                  autoFocus
                />
                <input
                  className="h-8 rounded-lg border border-line-strong bg-card px-2 focus:outline-none focus:ring-2 focus:ring-accent/30"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Role"
                />
                <input
                  className="figures h-8 w-24 rounded-lg border border-line-strong bg-card px-2 font-mono focus:outline-none focus:ring-2 focus:ring-accent/30"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  placeholder="New PIN"
                  inputMode="numeric"
                  title="4-digit PIN to leave the Patient Screen (default 1234)"
                />
                <button className="h-8 rounded-lg bg-ink px-3 text-white transition-colors duration-150 hover:bg-ink/85">Save</button>
              </form>
            ) : (
              <button
                className="text-ink-2 transition-colors duration-150 hover:text-ink"
                title="Edit Clinician profile"
                onClick={() => {
                  setName(state.clinician.name);
                  setRole(state.clinician.role);
                  setPin("");
                  setEditing(true);
                }}
              >
                {state.clinician.name} <span className="text-ink-3">· {state.clinician.role}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
