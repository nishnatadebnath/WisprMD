/**
 * Every Voice Command phrase, as plain keyword lists: matching them needs no AI call.
 * Phrases are written as they look after `normaliseCommand` (lower case, no punctuation,
 * hyphens as spaces, apostrophes dropped: "don't" is "dont", "I'm" is "im").
 * To teach the app a new way of saying something, add one line to the right list.
 */

/*
 * A phrase may sit in more than one list ("na", "leave it", "ok"): what it means depends on the screen.
 * Precedence: confirm, cancel, sign, then the at-prompt replies (only while the confirm prompt shows);
 * in a Guided Session a phrase that is no command at all is then tried as a Guided skip.
 */

/** Words Wispr Flow users say around a command. Stripped from the start and end before matching, never down to nothing. */
export const LEADING_FILLERS = [
  "okay", "ok", "alright", "all right", "so", "and", "then", "now", "well", "right", "please", "lets",
  "go ahead and", "can you", "could you", "you can", "just", "ji", "yes", "yeah", "haan", "acha", "accha", "achha",
];
export const TRAILING_FILLERS = ["please", "now", "ji", "na", "then", "for me", "thanks", "thank you", "right now"];

/** "Sign the note": starts a Sign-off. Said again while the confirm prompt is showing, it confirms. */
export const SIGN_PHRASES = [
  "sign", "sign it", "sign this", "sign now", "sign the note", "sign note", "sign this note", "sign the notes",
  "sign the soap note", "sign soap note", "sign the soap", "sign the consultation", "sign the record",
  "sign off", "sign off the note", "sign off note", "sign off the soap note", "sign it off", "sign the note off",
  "finalize", "finalise", "finalize the note", "finalise the note", "finalize it", "finalise it",
  "finish the note", "close the note", "complete the note", "lock the note",
  "im done sign", "im done sign it", "i am done sign it", "done sign it", "done sign the note",
  // Hinglish and Hindi
  "sign kar do", "sign kardo", "sign karo", "sign kar dijiye", "note sign karo", "note sign kar do",
  "साइन करो", "साइन कर दो", "नोट साइन करो", "नोट साइन कर दो",
  // Wispr Flow mishearings
  "sine the note", "sine it", "sign of", "sign of the note", "signed off", "sign the node",
];

/** Confirms a Sign-off whenever it is said (outside the prompt it is caught, so it never lands in the note). */
export const CONFIRM_PHRASES = [
  "confirm", "confirmed", "confirm it", "confirm that", "confirmed it", "i confirm", "confirm sign off",
  "confirm signing", "confirm the sign off", "confirm and sign", "confirm karo", "confirm kar do",
  "कन्फर्म", "कन्फर्म करो", "कन्फर्म कर दो",
  // Wispr Flow mishearings
  "conform", "conformed", "confirm dat",
];

/** Short replies that confirm only while the confirm prompt is showing; otherwise they stay Dictation. */
export const CONFIRM_AT_PROMPT = [
  "yes", "yeah", "yep", "yup", "ok", "okay", "ok ok", "sure", "go ahead", "do it", "correct",
  "approve", "approved", "yes please", "yes go ahead", "yes do it", "thats right", "done",
  "haan", "haan ji", "han", "haa", "ji haan", "theek hai", "thik hai", "theek", "kar do",
  "हाँ", "हां", "हाँ जी", "जी हाँ", "ठीक है", "कर दो",
];

/** Cancels a Sign-off whenever it is said. */
export const CANCEL_PHRASES = [
  "cancel", "cancel it", "cancel sign off", "dont sign", "dont sign it", "dont sign yet", "do not sign",
  "do not sign it", "not yet", "abhi nahi", "abhi nahin", "sign mat karo", "mat karo", "cancel karo",
  "अभी नहीं", "साइन मत करो", "कैंसल",
];

/** Short replies that cancel only while the confirm prompt is showing; otherwise they stay Dictation. */
export const CANCEL_AT_PROMPT = [
  "no", "nope", "nah", "stop", "wait", "hold on", "go back", "no wait", "not now", "leave it",
  "nahi", "nahin", "na", "ruko", "ruk jao", "rehne do", "नहीं", "नही", "रुको", "रहने दो",
];

/** In a Guided Session: moves past the Current Field, leaving it a Gap. */
export const GUIDED_SKIP_PHRASES = [
  "skip", "skip this", "skip it", "skip that", "next", "next question", "next one", "pass", "leave it",
  "not applicable", "na", "n a", "chhodo", "chodo", "chhod do", "aage", "aage badho", "skip karo",
  "छोड़ो", "छोड़ दो", "आगे", "आगे बढ़ो",
];
