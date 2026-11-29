"use client";

import { AudioLines, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { can, canViewAnalytics, ROLE_LABELS } from "@/domain/roles";
import { currentUser, getMemory, logout, updateUser, useStore } from "@/lib/store";

export function AppHeader() {
  const state = useStore();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [pin, setPin] = useState("");
  const pathname = usePathname();

  // The Patient Screen and the login page show nothing else from the app.
  if (pathname.startsWith("/narrate/") || pathname === "/login" || pathname === "/demo") return null;

  const user = state ? currentUser(state) : null;
  const remembered =
    state && user && can(user.role, "memory:read_own")
      ? getMemory(state, user.id).learnedCues.length + getMemory(state, user.id).lockedTerms.length
      : 0;

  return (
    <header className="no-print border-b border-line bg-card">
      <div className="mx-auto flex h-14 max-w-[1520px] items-center justify-between px-8">
        <Link href="/" className="flex items-center gap-2 text-[17px] font-semibold tracking-tight">
          <AudioLines size={20} strokeWidth={1.75} className="text-accent" aria-hidden />
          WisprMD
        </Link>
        {state && user && (
          <div className="flex items-center gap-6 text-sm">
            {canViewAnalytics(user.role) && (
              <Link href="/analytics" className="text-ink-2 transition-colors duration-150 hover:text-ink">
                Analytics
              </Link>
            )}
            {can(user.role, "memory:read_own") && (
              <Link href="/memory" className="text-ink-2 transition-colors duration-150 hover:text-ink">
                Memory
                {remembered > 0 && <span className="figures ml-2 font-mono text-xs text-ink-3">{remembered}</span>}
              </Link>
            )}
            {can(user.role, "team:view") && (
              <Link href="/team" className="text-ink-2 transition-colors duration-150 hover:text-ink">
                Team
              </Link>
            )}
            {editing ? (
              <form
                className="flex items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (name.trim()) {
                    updateUser(user.id, {
                      name: name.trim(),
                      title: title.trim(),
                      pin: /^\d{4}$/.test(pin) ? pin : user.pin,
                    });
                  }
                  setEditing(false);
                }}
              >
                <input
                  className="h-8 w-32 rounded-lg border border-line-strong bg-card px-2 focus:outline-none focus:ring-2 focus:ring-accent/30"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Name"
                  autoFocus
                />
                <input
                  className="h-8 w-32 rounded-lg border border-line-strong bg-card px-2 focus:outline-none focus:ring-2 focus:ring-accent/30"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Job title"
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
                className="flex items-center gap-2 text-ink-2 transition-colors duration-150 hover:text-ink"
                title="Edit your profile"
                onClick={() => {
                  setName(user.name);
                  setTitle(user.title);
                  setPin("");
                  setEditing(true);
                }}
              >
                <span className="font-medium text-ink">{user.name}</span>
                <span className="rounded-full border border-line px-2 py-0.5 text-[11px] uppercase tracking-wide text-ink-3">
                  {ROLE_LABELS[user.role]}
                </span>
              </button>
            )}
            <button
              className="inline-flex items-center gap-1.5 text-xs text-ink-3 transition-colors duration-150 hover:text-ink"
              onClick={() => logout()}
            >
              <LogOut size={14} strokeWidth={1.5} aria-hidden />
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
