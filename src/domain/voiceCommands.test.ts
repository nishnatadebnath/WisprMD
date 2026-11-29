import { describe, expect, it } from "vitest";
import { parseVoiceCommand, splitTrailingSign } from "./voiceCommands";

const kind = (text: string, confirming = false) => parseVoiceCommand(text, { confirming })?.type ?? null;

describe("Sign-off by voice: what Wispr Flow types", () => {
  it.each([
    "Sign the note.",
    "sign the note",
    "Sign it.",
    "Sign off.",
    "Sign-off.",
    "Sign the SOAP note.",
    "Okay, sign the note.",
    "Alright, let's sign off.",
    "Please sign it now.",
    "Go ahead and sign the note.",
    "Finalize the note.",
    "Finalise the note.",
    "Close the note.",
    "I'm done, sign it.",
    "Sign kar do.",
    "Note sign karo.",
    "साइन कर दो।",
    "Sine the note.",
    "Sign of the note.",
    "Signed off.",
    "Yes, sign the note.",
  ])("“%s” asks to sign", (text) => {
    expect(kind(text)).toBe("sign");
  });

  it.each(["He signed the consent form.", "Sign of dehydration present.", "Patient wants to sign up for the program.", "Sign up the note."])(
    "“%s” stays Dictation",
    (text) => {
      expect(kind(text)).toBeNull();
    },
  );
});

describe("Confirming a Sign-off by voice", () => {
  it.each(["Confirm.", "Confirmed.", "Yes, confirm.", "Confirm it.", "Confirm that.", "Conform.", "Confirmed it.", "Confirm kar do."])(
    "“%s” confirms, whether or not the prompt is showing",
    (text) => {
      expect(kind(text)).toBe("confirm");
      expect(kind(text, true)).toBe("confirm");
    },
  );

  it.each(["Yes.", "Yeah.", "Yep.", "OK.", "Okay.", "Sure.", "Go ahead.", "Do it.", "Correct.", "Yes please.", "Haan.", "Haan ji.", "Theek hai.", "ठीक है।", "हाँ।"])(
    "“%s” confirms only while the prompt is showing",
    (text) => {
      expect(kind(text, true)).toBe("confirm");
      expect(kind(text)).toBeNull();
    },
  );

  it("takes a sign phrase said again at the prompt as a confirm", () => {
    expect(kind("Sign it.", true)).toBe("confirm");
  });

  it.each(["Ji.", "Right.", "Fine."])("“%s” is a filler, never a confirm", (text) => {
    expect(kind(text, true)).toBeNull();
  });

  it("keeps a sentence that starts with “yes” as Dictation", () => {
    expect(kind("Yes, he has fever.", true)).toBeNull();
  });
});

describe("Cancelling a Sign-off by voice", () => {
  it.each(["Cancel.", "Don't sign.", "Do not sign it.", "Not yet.", "Abhi nahi.", "अभी नहीं।"])("“%s” cancels at any time", (text) => {
    expect(kind(text)).toBe("cancel");
    expect(kind(text, true)).toBe("cancel");
  });

  it.each(["No.", "Nope.", "Wait.", "Hold on.", "Stop.", "Go back.", "Nahi.", "Ruko.", "नहीं।"])("“%s” cancels only while the prompt is showing", (text) => {
    expect(kind(text, true)).toBe("cancel");
    expect(kind(text)).toBeNull();
  });
});

describe("Other Voice Commands, in more phrasings", () => {
  it.each([
    ["Dismiss the sepsis flag.", "dismissFlag", "sepsis"],
    ["Remove the sepsis flag.", "dismissFlag", "sepsis"],
    ["Clear the chest pain red flag.", "dismissFlag", "chest pain"],
    ["Ignore the sepsis flag.", "dismissFlag", "sepsis"],
    ["Sepsis flag not relevant.", "dismissFlag", "sepsis"],
    ["Add allergic rhinitis.", "addProblem", "allergic rhinitis"],
    ["Accept allergic rhinitis.", "addProblem", "allergic rhinitis"],
    ["Include allergic rhinitis.", "addProblem", "allergic rhinitis"],
    ["Yes, add allergic rhinitis.", "addProblem", "allergic rhinitis"],
    ["Refer to ENT.", "referTo", "ent"],
    ["Referral to cardiology.", "referTo", "cardiology"],
    ["Send him to ENT.", "referTo", "ent"],
    ["ENT referral.", "referTo", "ent"],
    ["Skip the smoking question.", "skipGap", "smoking"],
  ])("“%s” is %s for “%s”", (text, type, target) => {
    expect(parseVoiceCommand(text)).toEqual({ type, target });
  });

  it.each(["Skip this.", "Skip it.", "Skip that.", "Skip karo."])("leaves “%s” to the Guided Session", (text) => {
    expect(parseVoiceCommand(text)).toBeNull();
  });

  it("keeps a long sentence starting with “ignore” as Dictation", () => {
    expect(parseVoiceCommand("Ignore the BP reading from triage this morning.")).toBeNull();
  });
});

describe("A sign phrase at the end of a longer phrase", () => {
  it("splits the Dictation from the sign phrase after a sentence end", () => {
    expect(splitTrailingSign("Plan paracetamol 500 twice daily. Sign the note.")).toBe("Plan paracetamol 500 twice daily.");
    expect(splitTrailingSign("Plan rest and fluids. Okay, sign it.")).toBe("Plan rest and fluids.");
    expect(splitTrailingSign("बुखार है। साइन कर दो।")).toBe("बुखार है।");
  });

  it("splits a three-word sign phrase even without a sentence end", () => {
    expect(splitTrailingSign("plan rest and fluids sign the note")).toBe("plan rest and fluids");
  });

  it("leaves ordinary sentences that end in a sign word alone", () => {
    expect(splitTrailingSign("The patient refused to sign.")).toBeNull();
    expect(splitTrailingSign("Signs of dehydration. Sign of meningism absent.")).toBeNull();
    expect(splitTrailingSign("Sign the note.")).toBeNull();
    expect(splitTrailingSign("Nurse will sign the record")).toBeNull();
    expect(splitTrailingSign("Patient to sign it off")).toBeNull();
  });
});
