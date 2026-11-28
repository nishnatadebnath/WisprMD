/**
 * Voice commands are recognised from the text Wispr Flow types, with plain
 * pattern matching (no AI call). Anything that is not a command is a Dictation.
 */
export type VoiceCommand =
  | { type: "sign" }
  | { type: "confirm" }
  | { type: "cancel" }
  | { type: "skipGap"; target: string }
  | { type: "dismissFlag"; target: string }
  | { type: "addProblem"; target: string }
  | { type: "referTo"; target: string };

export function parseVoiceCommand(text: string): VoiceCommand | null {
  const t = text
    .toLowerCase()
    .replace(/[.!?,;:"']+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!t || t.split(" ").length > 8) return null;

  if (/^(please )?(sign (off )?(the )?(soap )?note|sign off|sign it)( now)?( please)?$/.test(t)) return { type: "sign" };
  if (/^(confirm|confirmed|yes confirm|confirm sign ?off|yes sign it)$/.test(t)) return { type: "confirm" };
  if (/^(cancel|don t sign|do not sign|not yet)$/.test(t)) return { type: "cancel" };

  // Targets are kept short so ordinary sentences ("ignore the BP reading from triage") stay Dictation.
  // "add allergic rhinitis": accept a Possible Problem into the Assessment (only if one matches).
  const add = t.match(/^add (.+?)( to (the )?assessment)?$/);
  if (add && add[1].split(" ").length <= 5) return { type: "addProblem", target: add[1] };

  // "refer to ENT": accept a showing Referral Suggestion into the Plan (otherwise it stays Dictation).
  const refer = t.match(/^(please )?refer (him |her |them |the patient )?to (an? |the )?(.+?)$/);
  if (refer && refer[4].split(" ").length <= 3) return { type: "referTo", target: refer[4] };

  const dismiss = t.match(/^dismiss (the )?(.+?)( red)?( flag)?$/);
  if (dismiss && dismiss[2].split(" ").length <= 4) return { type: "dismissFlag", target: dismiss[2] };

  const skip = t.match(/^(skip|ignore) (the )?(.+?)( gap| question)?$/);
  if (skip && skip[3].split(" ").length <= 3) return { type: "skipGap", target: skip[3] };

  return null;
}

const STOP = new Set(["the", "a", "an", "of", "any", "is", "are", "what", "and", "or", "to", "for", "patient", "known"]);

function words(s: string): string[] {
  return s
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !STOP.has(w));
}

/** Picks the item whose text best matches a spoken target, or null if nothing shares a word. */
export function bestMatch<T>(target: string, items: T[], text: (item: T) => string): T | null {
  const wanted = words(target);
  let best: T | null = null;
  let bestScore = 0;
  for (const item of items) {
    const have = words(text(item));
    const score = wanted.filter((w) => have.some((h) => h.startsWith(w) || w.startsWith(h))).length;
    if (score > bestScore) {
      best = item;
      bestScore = score;
    }
  }
  return best;
}
