/** Where a paste landed on the screen. */
export type PasteLanding = "dictation" | "soapField" | "otherField" | "elsewhere";

/** Whether the Dictation box can take text right now. */
export type BoxState = "ready" | "signed" | "busy";

/** Why the Dictation box cannot take a phrase right now. */
export type BlockedReason = Exclude<BoxState, "ready">;

export type PasteRoute = { to: "dictation" } | { to: "leave" } | { to: "blocked"; reason: BlockedReason };

/** A paste this soon after a keystroke in the same SOAP field is the Clinician's own, mid-edit. */
export const TYPING_WINDOW_MS = 2_000;

/**
 * Wispr Flow delivers each phrase as a paste into whatever has focus. This decides where that phrase belongs:
 * in the Dictation box, unless it landed in the box already, in a field being filled in on purpose
 * (a dialog or the PIN box), or in a SOAP field the Clinician is typing in.
 */
export function routePaste(paste: { landedIn: PasteLanding; msSinceTypedThere?: number | null; box: BoxState }): PasteRoute {
  if (paste.landedIn === "dictation" || paste.landedIn === "otherField") return { to: "leave" };
  if (paste.landedIn === "soapField" && paste.msSinceTypedThere != null && paste.msSinceTypedThere < TYPING_WINDOW_MS) {
    return { to: "leave" };
  }
  if (paste.box !== "ready") return { to: "blocked", reason: paste.box };
  return { to: "dictation" };
}
