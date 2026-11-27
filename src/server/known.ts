import { z } from "zod";

/** What the client tells the AI it already knows, so keys and the Clinician's words stay stable. */
export const KnownSchema = z.object({
  redFlags: z.array(z.object({ key: z.string(), title: z.string() })).max(50).default([]),
  gaps: z.array(z.object({ key: z.string(), question: z.string() })).max(50).default([]),
  lockedTerms: z.array(z.string().max(80)).max(500).default([]),
});
