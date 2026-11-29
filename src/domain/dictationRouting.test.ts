import { describe, expect, it } from "vitest";
import { routePaste } from "./dictationRouting";

describe("A Wispr Flow phrase finds the Dictation box", () => {
  it("goes to the Dictation box when it lands outside any text field", () => {
    expect(routePaste({ landedIn: "elsewhere", box: "ready" })).toEqual({ to: "dictation" });
  });

  it("is left where it landed when it lands in the Dictation box itself", () => {
    expect(routePaste({ landedIn: "dictation", box: "ready" })).toEqual({ to: "leave" });
  });

  it("is left in a dialog field or the PIN box, which are being filled in on purpose", () => {
    expect(routePaste({ landedIn: "otherField", box: "ready" })).toEqual({ to: "leave" });
  });
});

describe("A paste into a SOAP Note field", () => {
  it("goes to the Dictation box when the Clinician has not typed in that field (a Wispr Flow phrase)", () => {
    expect(routePaste({ landedIn: "soapField", msSinceTypedThere: null, box: "ready" })).toEqual({ to: "dictation" });
  });

  it("goes to the Dictation box when the last keystroke there was a while ago", () => {
    expect(routePaste({ landedIn: "soapField", msSinceTypedThere: 5_000, box: "ready" })).toEqual({ to: "dictation" });
  });

  it("stays in the field while the Clinician is typing there (their own paste mid-edit)", () => {
    expect(routePaste({ landedIn: "soapField", msSinceTypedThere: 800, box: "ready" })).toEqual({ to: "leave" });
  });
});

describe("When the Dictation box cannot take the phrase", () => {
  it("is blocked, saying the SOAP Note is Signed", () => {
    expect(routePaste({ landedIn: "elsewhere", box: "signed" })).toEqual({ to: "blocked", reason: "signed" });
  });

  it("is blocked, saying the AI is still working", () => {
    expect(routePaste({ landedIn: "soapField", msSinceTypedThere: null, box: "busy" })).toEqual({ to: "blocked", reason: "busy" });
  });

  it("does not stop a paste the Clinician makes into a dialog field", () => {
    expect(routePaste({ landedIn: "otherField", box: "signed" })).toEqual({ to: "leave" });
  });
});
