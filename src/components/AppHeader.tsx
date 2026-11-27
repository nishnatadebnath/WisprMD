"use client";

import Link from "next/link";
import { useState } from "react";
import { setClinician, useStore } from "@/lib/store";

export function AppHeader() {
  const state = useStore();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");

  return (
    <header className="no-print border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-[1500px] px-6 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-semibold text-lg tracking-tight">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-white text-sm">W</span>
          <span>
            Wispr<span className="text-teal-600">MD</span>
          </span>
        </Link>
        {state && (
          <div className="flex items-center gap-5">
            <Link href="/memory" className="text-sm text-slate-600 hover:text-slate-900">
              Memory
              {state.memory.learnedCues.length + state.memory.lockedTerms.length > 0 && (
                <span className="ml-1 rounded-full bg-teal-100 px-1.5 text-xs text-teal-800">
                  {state.memory.learnedCues.length + state.memory.lockedTerms.length}
                </span>
              )}
            </Link>
            {editing ? (
            <form
              className="flex items-center gap-2 text-sm"
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim()) setClinician({ name: name.trim(), role: role.trim() });
                setEditing(false);
              }}
            >
              <input className="border rounded px-2 py-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" autoFocus />
              <input className="border rounded px-2 py-1" value={role} onChange={(e) => setRole(e.target.value)} placeholder="Role" />
              <button className="rounded bg-teal-600 text-white px-3 py-1">Save</button>
            </form>
          ) : (
            <button
              className="text-sm text-slate-600 hover:text-slate-900"
              title="Edit Clinician profile"
              onClick={() => {
                setName(state.clinician.name);
                setRole(state.clinician.role);
                setEditing(true);
              }}
            >
              {state.clinician.name} · <span className="text-slate-400">{state.clinician.role}</span>
            </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
