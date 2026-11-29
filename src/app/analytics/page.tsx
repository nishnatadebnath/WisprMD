"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { LineChart } from "@/components/LineChart";
import {
  defaultAnalyticsSettings,
  demoData,
  formatDuration,
  learningCurve,
  recordOf,
  summarise,
  type AnalyticsRecord,
} from "@/domain/analytics";
import type { FieldSource } from "@/domain/consultation";
import { canViewAnalytics } from "@/domain/roles";
import { currentUser, getMemory, setAnalyticsSettings, useStore } from "@/lib/store";

const SOURCES: { key: FieldSource; label: string }[] = [
  { key: "parsed", label: "Your words" },
  { key: "patient", label: "From patient" },
  { key: "ai", label: "Placed by AI" },
  { key: "typed", label: "Typed" },
];

export default function AnalyticsPage() {
  const state = useStore();
  // Browser-only from here (the store is null while prerendering), so reading the clock is safe.
  if (!state) return null;
  const user = currentUser(state);
  if (!user) return null;
  if (!canViewAnalytics(user.role)) {
    return (
      <div className="mx-auto w-full max-w-[960px] px-8 pb-24 pt-8">
        <Link href="/" className="inline-flex items-center gap-1 text-sm text-ink-3 transition-colors duration-150 hover:text-ink">
          <ChevronLeft size={16} strokeWidth={1.5} aria-hidden />
          Patients
        </Link>
        <h1 className="mt-2 text-[32px] font-medium leading-tight">Analytics</h1>
        <p className="mt-3 max-w-[44rem] text-ink-2">
          Analytics is for Doctors and Admins. {user.name}, your role registers Patients but does not open clinical
          records.
        </p>
      </div>
    );
  }
  const clinicWide = user.role === "admin";
  const today = new Date();

  const settings = state.analytics ?? defaultAnalyticsSettings();
  const real = state.consultations
    .filter((c) => clinicWide || c.doctorId === user.id)
    .map(recordOf)
    .filter((r): r is AnalyticsRecord => r !== null);
  const demo = demoData(today);
  const records = settings.includeDemo ? [...real, ...demo.records] : real;
  const s = summarise(records, settings.wpm);
  const learnedCues = user.role === "doctor" ? getMemory(state, user.id).learnedCues : [];
  const curve = learningCurve(records, learnedCues, settings.includeDemo ? demo.days : [], today);
  const mixTotal = Object.values(s.mix).reduce((a, b) => a + b, 0);
  const pct = (n: number) => (mixTotal ? Math.round((n / mixTotal) * 100) : 0);
  const shortDay = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" });
  const update = (patch: Partial<typeof settings>) => setAnalyticsSettings({ ...settings, ...patch });

  return (
    <div className="mx-auto w-full max-w-[1200px] px-8 pb-24 pt-8">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-ink-3 transition-colors duration-150 hover:text-ink">
        <ChevronLeft size={16} strokeWidth={1.5} aria-hidden />
        Patients
      </Link>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-[32px] font-medium leading-tight">Analytics</h1>
          <p className="mt-2 max-w-[44rem] text-sm text-ink-2">
            Time saved is an estimate: the words in each Signed note ÷ your typing speed, minus your active time on it.
            Active time counts your actions only, leaving out gaps over 2 minutes and the Patient&apos;s narration.
          </p>
        </div>
        <div className="flex items-center gap-5 text-sm">
          <label className="flex items-center gap-2 text-ink-2">
            Typing speed
            <input
              type="number"
              min={10}
              max={150}
              value={settings.wpm}
              onChange={(e) => update({ wpm: Math.min(150, Math.max(10, Number(e.target.value) || 40)) })}
              className="figures h-8 w-16 rounded-lg border border-line-strong bg-card px-2 text-right font-mono focus:outline-none focus:ring-2 focus:ring-accent/30"
            />
            <span className="text-ink-3">wpm</span>
          </label>
          <button
            role="switch"
            aria-checked={settings.includeDemo}
            onClick={() => update({ includeDemo: !settings.includeDemo })}
            className="inline-flex items-center gap-2 text-ink-2 transition-colors duration-150 hover:text-ink"
          >
            <span className={`relative h-4 w-7 rounded-full transition-colors duration-150 ${settings.includeDemo ? "bg-accent" : "bg-line-strong"}`}>
              <span
                className={`absolute left-0 top-0.5 h-3 w-3 rounded-full bg-white shadow-sm transition-transform duration-150 ${settings.includeDemo ? "translate-x-3.5" : "translate-x-0.5"}`}
              />
            </span>
            Include demo data
          </button>
        </div>
      </div>

      {s.demoCount > 0 && (
        <p className="mt-4 text-xs text-pending">
          Includes {s.demoCount} synthetic demo consultations · {real.length} {clinicWide ? "in the clinic" : "yours"}
        </p>
      )}

      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile
          label="Time saved"
          value={s.measured ? (s.totalSavedMs >= 0 ? formatDuration(s.totalSavedMs) : `−${formatDuration(s.totalSavedMs)}`) : "—"}
          note={`across ${s.measured} measured ${s.measured === 1 ? "consultation" : "consultations"}`}
        />
        <Tile
          label="Saved per consultation"
          value={s.measured ? (s.avgSavedMs >= 0 ? formatDuration(s.avgSavedMs) : `−${formatDuration(s.avgSavedMs)}`) : "—"}
          note={`at ${settings.wpm} wpm typing`}
        />
        <Tile label="AI calls per consultation" value={s.consultations ? s.avgAiCalls.toFixed(1) : "—"} note={`${s.consultations} signed consultations`} />
        <Tile label="From your words" value={mixTotal ? `${pct(s.mix.parsed)}%` : "—"} note="of filled fields, no AI needed" />
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="rounded-xl border border-line bg-card p-5">
          <h2 className="font-medium">Learning curve</h2>
          <p className="mt-1 text-sm text-ink-3">Last 14 days: as the parser learns how you speak, it needs the AI less</p>
          <div className="mt-4 space-y-6">
            <LineChart
              title="AI calls per consultation"
              points={curve.map((p) => ({
                label: shortDay(p.day),
                value: p.aiCallsPerConsultation,
                detail: `${p.consultations} ${p.consultations === 1 ? "consultation" : "consultations"}`,
              }))}
              format={(v) => v.toFixed(1)}
            />
            <LineChart
              title="Learned Cues known"
              points={curve.map((p) => ({ label: shortDay(p.day), value: p.learnedCues }))}
              format={(v) => String(Math.round(v))}
              color="var(--color-ink-2)"
              height={120}
            />
          </div>
          <details className="mt-4 text-sm">
            <summary className="cursor-pointer text-ink-2">Show as table</summary>
            <table className="figures mt-3 w-full font-mono text-xs">
              <thead className="text-left text-ink-3">
                <tr>
                  <th className="py-1 font-normal">Day</th>
                  <th className="py-1 text-right font-normal">Consultations</th>
                  <th className="py-1 text-right font-normal">AI calls each</th>
                  <th className="py-1 text-right font-normal">Learned Cues</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {curve.map((p) => (
                  <tr key={p.day}>
                    <td className="py-1">{shortDay(p.day)}</td>
                    <td className="py-1 text-right">{p.consultations}</td>
                    <td className="py-1 text-right">{p.aiCallsPerConsultation === null ? "—" : p.aiCallsPerConsultation.toFixed(1)}</td>
                    <td className="py-1 text-right">{p.learnedCues}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </div>

        <div className="rounded-xl border border-line bg-card p-5">
          <h2 className="font-medium">Where the notes came from</h2>
          <p className="mt-1 text-sm text-ink-3">Share of filled fields, by who wrote them</p>
          <ul className="mt-5 space-y-4">
            {[...SOURCES]
              .sort((a, b) => s.mix[b.key] - s.mix[a.key])
              .map(({ key, label }) => (
                <li key={key} title={`${s.mix[key]} fields`}>
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="text-ink-2">{label}</span>
                    <span className="figures font-mono text-xs text-ink">{pct(s.mix[key])}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-raised">
                    <div
                      className={`h-1.5 rounded-full ${key === "parsed" ? "bg-accent" : "bg-ink-3/60"}`}
                      style={{ width: `${pct(s.mix[key])}%` }}
                    />
                  </div>
                </li>
              ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

function Tile({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-xl border border-line bg-card px-5 py-4">
      <div className="text-sm text-ink-2">{label}</div>
      <div className="figures mt-2 text-[30px] font-medium leading-none">{value}</div>
      <div className="mt-2 text-xs text-ink-3">{note}</div>
    </div>
  );
}
