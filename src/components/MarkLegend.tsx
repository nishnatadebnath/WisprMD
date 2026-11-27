/** Explains the margin mark: solid = the Clinician's words, dotted = placed by the AI. */
export function MarkLegend({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-4 text-xs text-ink-3 ${className}`}>
      <span className="flex items-center gap-2">
        <span className="mark-parsed h-3" aria-hidden />
        Your words
      </span>
      <span className="flex items-center gap-2">
        <span className="mark-ai h-3" aria-hidden />
        Placed by AI
      </span>
      <span className="flex items-center gap-2">
        <span className="mark-patient h-3" aria-hidden />
        From patient, to confirm
      </span>
    </div>
  );
}
