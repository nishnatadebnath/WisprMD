"use client";

import { ChevronLeft, UserPlus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ASSIGNABLE_ROLES, can, ROLE_LABELS, type Role } from "@/domain/roles";
import { addUser, currentUser, setUserStatus, updateUserRole, useStore } from "@/lib/store";

export default function TeamPage() {
  const state = useStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [title, setTitle] = useState("");
  const [role, setRole] = useState<Role>("doctor");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  if (!state) return null;

  const user = currentUser(state);
  if (!user) return null;

  if (!can(user.role, "team:view")) {
    return (
      <div className="mx-auto w-full max-w-[960px] px-8 pb-24 pt-8">
        <Link href="/" className="inline-flex items-center gap-1 text-sm text-ink-3 transition-colors duration-150 hover:text-ink">
          <ChevronLeft size={16} strokeWidth={1.5} aria-hidden />
          Patients
        </Link>
        <h1 className="mt-2 text-[32px] font-medium leading-tight">Team</h1>
        <p className="mt-3 max-w-[40rem] text-ink-2">Only an Admin manages the team.</p>
      </div>
    );
  }

  function create(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const result = addUser({ name, email, password, role, title });
    if (!result.ok) return setError(result.error);
    setNotice(`${result.user.name} can now sign in as ${ROLE_LABELS[result.user.role]}.`);
    setName("");
    setEmail("");
    setPassword("");
    setTitle("");
    setRole("doctor");
  }

  return (
    <div className="mx-auto w-full max-w-[1100px] px-8 pb-24 pt-8">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-ink-3 transition-colors duration-150 hover:text-ink">
        <ChevronLeft size={16} strokeWidth={1.5} aria-hidden />
        Patients
      </Link>
      <h1 className="mt-2 text-[32px] font-medium leading-tight">Team</h1>
      <p className="mt-2 max-w-[44rem] text-ink-2">
        Add Doctors and Staff, change a role, or deactivate an account. Admin stays separate in this demo.
      </p>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section>
          <h2 className="mb-3 text-sm text-ink-2">Clinic roster</h2>
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
            {state.users.map((member) => {
              const self = member.id === user.id;
              const admin = member.role === "admin";
              return (
                <li key={member.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div className="min-w-0">
                    <div className="truncate font-medium">
                      {member.name} {self && <span className="text-xs text-ink-3">(you)</span>}
                      {member.status === "inactive" && <span className="ml-2 text-xs text-danger">deactivated</span>}
                    </div>
                    <div className="truncate text-sm text-ink-3">
                      {member.email} · {member.title}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {admin || self ? (
                      <span className="rounded-full border border-line px-2 py-0.5 text-[11px] uppercase tracking-wide text-ink-3">
                        {ROLE_LABELS[member.role]}
                      </span>
                    ) : (
                      <>
                        <select
                          value={member.role}
                          aria-label={`Role for ${member.name}`}
                          onChange={(e) => {
                            const message = updateUserRole(member.id, e.target.value as Role);
                            if (message) setError(message);
                            else {
                              setError(null);
                              setNotice(`${member.name} is now ${ROLE_LABELS[e.target.value as Role]}.`);
                            }
                          }}
                          className="h-8 rounded-lg border border-line-strong bg-card px-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
                        >
                          {ASSIGNABLE_ROLES.map((r) => (
                            <option key={r} value={r}>
                              {ROLE_LABELS[r]}
                            </option>
                          ))}
                        </select>
                        <button
                          className="h-8 rounded-lg border border-line px-2.5 text-xs text-ink-2 transition-colors duration-150 hover:bg-raised"
                          onClick={() => {
                            const next = member.status === "active" ? "inactive" : "active";
                            const message = setUserStatus(member.id, next);
                            if (message) setError(message);
                            else {
                              setError(null);
                              setNotice(`${member.name} is now ${next}.`);
                            }
                          }}
                        >
                          {member.status === "active" ? "Deactivate" : "Reactivate"}
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="rounded-xl border border-line bg-card p-5">
          <h2 className="flex items-center gap-2 font-medium">
            <UserPlus size={16} strokeWidth={1.5} aria-hidden />
            Add a Doctor or Staff member
          </h2>
          <form onSubmit={create} className="mt-4 space-y-3 text-sm">
            <label className="block">
              <span className="mb-1 block text-ink-2">Name</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-9 w-full rounded-lg border border-line-strong bg-canvas px-3 focus:border-accent/40 focus:outline-none focus:ring-2 focus:ring-accent/20"
                placeholder="Dr. Priya Shah"
                required
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-ink-2">Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-9 w-full rounded-lg border border-line-strong bg-canvas px-3 focus:border-accent/40 focus:outline-none focus:ring-2 focus:ring-accent/20"
                placeholder="priya@wisprmd.demo"
                required
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-ink-2">Password</span>
              <input
                type="text"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-9 w-full rounded-lg border border-line-strong bg-canvas px-3 font-mono focus:border-accent/40 focus:outline-none focus:ring-2 focus:ring-accent/20"
                placeholder="at least 6 characters"
                required
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block text-ink-2">Role</span>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as Role)}
                  className="h-9 w-full rounded-lg border border-line-strong bg-canvas px-2 focus:outline-none focus:ring-2 focus:ring-accent/30"
                >
                  {ASSIGNABLE_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-ink-2">Job title</span>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-9 w-full rounded-lg border border-line-strong bg-canvas px-3 focus:border-accent/40 focus:outline-none focus:ring-2 focus:ring-accent/20"
                  placeholder={role === "doctor" ? "General Physician" : "Front desk"}
                />
              </label>
            </div>
            {error && <p className="rounded-lg bg-danger-soft px-3 py-2 text-danger">{error}</p>}
            {notice && <p className="rounded-lg bg-raised px-3 py-2 text-ink-2">{notice}</p>}
            <button className="inline-flex h-9 items-center gap-2 rounded-lg bg-accent px-4 font-medium text-white transition-colors duration-150 hover:bg-accent-hover">
              <UserPlus size={15} strokeWidth={1.75} aria-hidden />
              Add account
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
