import {
  CANCEL_AT_PROMPT,
  CANCEL_PHRASES,
  CONFIRM_AT_PROMPT,
  CONFIRM_PHRASES,
  GUIDED_SKIP_PHRASES,
  LEADING_FILLERS,
  SIGN_PHRASES,
  TRAILING_FILLERS,
} from "./voiceKeywords";

/**
 * Voice commands are recognised from the text Wispr Flow types, with keyword lists and plain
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

/** What the screen is doing: short replies ("yes", "no") are commands only while the confirm prompt is showing. */
export type CommandContext = { confirming?: boolean };

/** Lower case, no punctuation (any script's letters kept), hyphens as spaces, apostrophes dropped. */
export function normaliseCommand(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const phraseSet = (phrases: string[]) => new Set(phrases.map(normaliseCommand));
const SIGN = phraseSet(SIGN_PHRASES);
const CONFIRM = phraseSet(CONFIRM_PHRASES);
const CONFIRM_PROMPT = phraseSet(CONFIRM_AT_PROMPT);
const CANCEL = phraseSet(CANCEL_PHRASES);
const CANCEL_PROMPT = phraseSet(CANCEL_AT_PROMPT);
const GUIDED_SKIP = phraseSet(GUIDED_SKIP_PHRASES);

/** "skip", "next question", "chhodo"…: moves a Guided Session past its Current Field. */
export function isGuidedSkip(phrase: string): boolean {
  return GUIDED_SKIP.has(normaliseCommand(phrase));
}
const LEADING = LEADING_FILLERS.map(normaliseCommand);
const TRAILING = TRAILING_FILLERS.map(normaliseCommand);

/** The phrase, then the phrase with fillers stripped one at a time from either end (never down to nothing). */
function candidates(t: string): string[] {
  const seen = new Set([t]);
  const queue = [t];
  for (let i = 0; i < queue.length; i++) {
    const c = queue[i];
    for (const f of LEADING) if (c.startsWith(`${f} `)) add(c.slice(f.length + 1));
    for (const f of TRAILING) if (c.endsWith(` ${f}`)) add(c.slice(0, -f.length - 1));
  }
  return queue;
  function add(next: string) {
    if (next && !seen.has(next)) {
      seen.add(next);
      queue.push(next);
    }
  }
}

/** Sign, confirm or cancel, from the keyword lists alone. */
function signOffCommand(t: string, confirming: boolean): VoiceCommand | null {
  for (const c of candidates(t)) {
    if (CONFIRM.has(c)) return { type: "confirm" };
    if (CANCEL.has(c)) return { type: "cancel" };
    if (SIGN.has(c)) return { type: confirming ? "confirm" : "sign" };
    if (confirming && CONFIRM_PROMPT.has(c)) return { type: "confirm" };
    if (confirming && CANCEL_PROMPT.has(c)) return { type: "cancel" };
  }
  return null;
}

export function parseVoiceCommand(text: string, context: CommandContext = {}): VoiceCommand | null {
  const t = normaliseCommand(text);
  if (!t || t.split(" ").length > 8) return null;

  const signOff = signOffCommand(t, !!context.confirming);
  if (signOff) return signOff;

  for (const c of candidates(t)) {
    const command = targetCommand(c);
    if (command) return command;
  }
  return null;
}

const withinWords = (target: string, words: number) => target.split(" ").length <= words;

/** Commands that name something on screen. Targets are kept short so ordinary sentences stay Dictation. */
function targetCommand(t: string): VoiceCommand | null {
  // "add allergic rhinitis": accept a Possible Problem into the Assessment (only if one matches).
  const add = t.match(/^(add|accept|include) (.+?)( to (the )?assessment)?$/);
  if (add && withinWords(add[2], 5)) return { type: "addProblem", target: add[2] };

  // "refer to ENT": accept a showing Referral Suggestion into the Plan (otherwise it stays Dictation).
  const refer =
    t.match(/^(?:refer|send) (?:him |her |them |the patient )?to (?:an? |the )?(.+)$/) ??
    t.match(/^(?:an? )?referral to (?:an? |the )?(.+)$/) ??
    t.match(/^(?:an? )?(.+?) referral$/);
  if (refer && withinWords(refer[1], 3)) return { type: "referTo", target: refer[1] };

  // "dismiss the sepsis flag", "clear the chest pain red flag", "sepsis flag not relevant"
  const dismiss =
    t.match(/^dismiss (?:the )?(.+?)(?: red)?(?: flag)?$/) ??
    t.match(/^(?:remove|clear|ignore) (?:the )?(.+?)(?: red)? flag$/) ??
    t.match(/^(?:the )?(.+?)(?: red)? flag (?:is )?(?:not relevant|irrelevant)$/);
  if (dismiss && withinWords(dismiss[1], 4)) return { type: "dismissFlag", target: dismiss[1] };

  // "skip this" belongs to the Guided Session, not to a Gap called "this".
  const skip = !GUIDED_SKIP.has(t) && t.match(/^(skip|ignore) (the )?(.+?)( gap| question)?$/);
  if (skip && withinWords(skip[3], 3)) return { type: "skipGap", target: skip[3] };

  return null;
}

/**
 * A sign phrase said at the end of a Dictation ("… twice daily. Sign the note."): returns the Dictation
 * before it, so the caller can place that first and then start the Sign-off. Null when there is none.
 * The sign phrase must follow a sentence end, or name the note ("… fluids sign the note").
 */
export function splitTrailingSign(text: string): string | null {
  const body = text.replace(/[\s.!?\u0964]+$/u, "");
  const end = Math.max(...[".", "!", "?", "\n", "\u0964"].map((c) => body.lastIndexOf(c)));
  if (end >= 0) {
    const head = text.slice(0, end + 1).trim();
    const tail = normaliseCommand(body.slice(end + 1));
    if (head && tail && signOffCommand(tail, false)?.type === "sign") return head;
  }
  const tokens = body.split(/\s+/);
  for (let k = 3; k <= 6 && k < tokens.length; k++) {
    const tail = normaliseCommand(tokens.slice(-k).join(" "));
    if (SIGN.has(tail) && tail.includes("note")) return tokens.slice(0, -k).join(" ").trim() || null;
  }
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
