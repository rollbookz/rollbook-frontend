"use client";
import { useState } from "react";
import { shortAddr } from "@/lib/format";

/**
 * Copies `text` to the clipboard when clicked and says so for two seconds.
 * Falls back to showing the text selected if the clipboard is unavailable
 * (an insecure page, or a refused permission).
 */
export function CopyText({ text, children }: { text: string; children: React.ReactNode }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 2000);
  }
  return (
    <button type="button" className="copy" onClick={copy} title={state === "failed" ? `Could not copy. Select it from here: ${text}` : `${text} (click to copy)`}>
      {state === "copied" ? "copied" : state === "failed" ? "copy failed" : children}
    </button>
  );
}

/** A shortened Stellar address; hover for the full one, click to copy it. */
export function Address({ value }: { value: string }) {
  return <CopyText text={value}>{shortAddr(value)}</CopyText>;
}
