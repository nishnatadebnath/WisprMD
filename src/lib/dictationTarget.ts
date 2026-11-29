"use client";

import { useEffect, useRef, type RefObject } from "react";
import { routePaste, type BlockedReason, type BoxState, type PasteLanding } from "@/domain/dictationRouting";

/** Marks a SOAP Note field (`data-soap-field`), so a Wispr Flow phrase pasted there can be sent on to the Dictation box. */
const SOAP_FIELD_ATTR = "data-soap-field";

function isEditableField(el: Element | null): el is HTMLElement {
  if (!el) return false;
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) return true;
  if (el instanceof HTMLInputElement) return !["button", "submit", "reset", "checkbox", "radio", "range", "color", "file", "image"].includes(el.type);
  return el instanceof HTMLElement && el.isContentEditable;
}

/**
 * Makes the screen's Dictation box the place Wispr Flow's words go, wherever focus is:
 * - each phrase Wispr Flow pastes outside a text field (or into a SOAP field nobody is typing in) is added to the box;
 * - focus returns to the box after a click on a button or blank space, and when the window comes back to the front.
 * Dialog fields and the PIN box keep their own pastes and focus.
 */
export function useDictationTarget(
  inputRef: RefObject<HTMLTextAreaElement | null>,
  {
    box,
    onChange,
    onBlocked,
  }: {
    box: BoxState;
    /** Called with the box's new value, as a Wispr Flow insert into the box would. */
    onChange: (value: string) => void;
    /** Called with the phrase that could not be added, so a command in it can still be heard. */
    onBlocked: (reason: BlockedReason, phrase: string) => void;
  },
) {
  const latest = useRef({ box, onChange, onBlocked });
  useEffect(() => {
    latest.current = { box, onChange, onBlocked };
  });

  useEffect(() => {
    /** The last keystroke that edits text (not a ⌘/Ctrl shortcut such as Wispr Flow's ⌘V, nor an arrow or Tab) and where it was typed. */
    let typed: { el: EventTarget | null; at: number } | null = null;

    const modalOpen = () => !!document.querySelector("[aria-modal]");
    const canFocusBox = () => {
      const el = inputRef.current;
      if (!el || el.disabled || modalOpen()) return false;
      const active = document.activeElement;
      if (active === el || isEditableField(active)) return false;
      // Never wipe out text the Clinician has selected on the page to copy.
      const sel = window.getSelection();
      return !sel || sel.isCollapsed;
    };
    const focusBox = () => {
      if (canFocusBox()) inputRef.current?.focus({ preventScroll: true });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const edits = e.key.length === 1 || e.key === "Backspace" || e.key === "Delete" || e.key === "Enter";
      if (edits && !e.metaKey && !e.ctrlKey) typed = { el: e.target, at: Date.now() };
    };

    const onPaste = (e: ClipboardEvent) => {
      const el = inputRef.current;
      const phrase = e.clipboardData?.getData("text/plain").trim();
      // While a dialog is open (the PIN, Share prescription), every paste is the dialog's.
      if (!el || !phrase || modalOpen()) return;
      const active = document.activeElement;
      const landedIn: PasteLanding =
        active === el
          ? "dictation"
          : active?.closest(`[${SOAP_FIELD_ATTR}]`)
            ? "soapField"
            : isEditableField(active)
              ? "otherField"
              : "elsewhere";
      const msSinceTypedThere = typed && typed.el === active ? Date.now() - typed.at : null;
      const route = routePaste({ landedIn, msSinceTypedThere, box: latest.current.box });
      if (route.to === "leave") return;
      e.preventDefault();
      if (route.to === "blocked") {
        latest.current.onBlocked(route.reason, phrase);
        return;
      }
      const before = el.value.trimEnd();
      latest.current.onChange(before ? `${before} ${phrase}` : phrase);
      el.focus({ preventScroll: true });
    };

    // A click on a button or blank space moves focus off the box (or to nothing): bring it back once the click is done.
    // A Tab to a button is left alone, so the keyboard can still reach every control.
    const onFocusOut = (e: FocusEvent) => {
      if (!e.relatedTarget) setTimeout(focusBox, 0);
    };
    const onPointerUp = () => setTimeout(focusBox, 0);

    document.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("paste", onPaste, true);
    document.addEventListener("focusout", onFocusOut);
    document.addEventListener("pointerup", onPointerUp);
    window.addEventListener("focus", focusBox);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("paste", onPaste, true);
      document.removeEventListener("focusout", onFocusOut);
      document.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("focus", focusBox);
    };
  }, [inputRef]);
}
