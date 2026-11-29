"use client";

import { ArrowRight, AudioLines } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ROLE_LABELS } from "@/domain/roles";
import { DEMO_ACCOUNTS } from "@/domain/user";
import { login } from "@/lib/store";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    const message = login(email, password);
    setPending(false);
    if (message) return setError(message);
    router.replace("/");
  }

  return (
    <div className="mx-auto flex w-full max-w-[960px] flex-1 flex-col justify-center px-8 py-16">
      <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div>
          <div className="flex items-center gap-2 text-[17px] font-semibold tracking-tight">
            <AudioLines size={20} strokeWidth={1.75} className="text-accent" aria-hidden />
            WisprMD
          </div>
          <h1 className="mt-8 text-[36px] font-medium leading-tight tracking-[-0.02em]">Sign in to the demo</h1>
          <p className="mt-3 max-w-[30rem] text-ink-2">
            Speak the consultation, sign the SOAP Note. Pick a demo account to see what each role can do.
          </p>
          <p className="mt-6 rounded-xl border border-line bg-card px-4 py-3 text-sm leading-6 text-ink-2">
            This is a mock sign-in for the hackathon. Accounts and passwords live in this browser only; nothing is sent
            anywhere and the data is synthetic.
          </p>
          <Link
            href="/demo"
            className="press mt-4 inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-line-strong bg-card px-4 text-sm font-medium hover:bg-raised"
          >
            Take the guided demo instead
            <ArrowRight size={16} strokeWidth={1.75} aria-hidden />
          </Link>
        </div>

        <div className="rounded-2xl border border-line bg-card p-6">
          <form onSubmit={submit} className="space-y-4">
            <label className="block text-sm">
              <span className="mb-1 block text-ink-2">Email</span>
              <input
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError(null);
                }}
                className="h-10 w-full rounded-lg border border-line-strong bg-canvas px-3 focus:border-accent/40 focus:outline-none focus:ring-2 focus:ring-accent/20"
                placeholder="doctor@wisprmd.demo"
                required
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block text-ink-2">Password</span>
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
                className="h-10 w-full rounded-lg border border-line-strong bg-canvas px-3 focus:border-accent/40 focus:outline-none focus:ring-2 focus:ring-accent/20"
                placeholder="••••••••"
                required
              />
            </label>
            {error && <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
            <button
              disabled={pending}
              className="inline-flex h-10 w-full items-center justify-center rounded-[10px] bg-accent px-4 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-[background-color,transform] duration-150 hover:bg-accent-hover active:scale-[0.98] disabled:opacity-40"
            >
              Sign in
            </button>
          </form>

          <div className="mt-6 border-t border-line pt-5">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-3">Demo accounts</p>
            <ul className="mt-3 space-y-2">
              {DEMO_ACCOUNTS.map((account) => (
                <li key={account.email} className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2 text-sm">
                  <div className="min-w-0">
                    <div className="truncate font-medium">
                      {account.name} <span className="text-ink-3">· {ROLE_LABELS[account.role]}</span>
                    </div>
                    <div className="truncate text-xs text-ink-3">
                      {account.email} · {account.password}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="shrink-0 rounded-lg border border-line-strong px-2.5 py-1 text-xs transition-colors duration-150 hover:bg-raised"
                    onClick={() => {
                      setEmail(account.email);
                      setPassword(account.password);
                      setError(null);
                    }}
                  >
                    Use
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
