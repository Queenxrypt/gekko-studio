"use client";

import { useId, useRef } from "react";
import { GLOSSARY } from "@/lib/glossary";

/**
 * "Key terms" link that opens the glossary: a side panel on desktop, a bottom
 * sheet below lg. A native modal dialog, so Escape, the focus trap and
 * returning focus to the link come from the browser.
 * Never place it inside a <p>: a dialog there is invalid HTML and breaks hydration.
 */
export function KeyTerms({ className }: { className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
        className={`-my-0.5 cursor-pointer py-0.5 text-sm font-semibold underline decoration-2 underline-offset-4 ${className ?? "text-cherry hover:text-cherry-deep"}`}
      >
        Key terms
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={headingId}
        // The content fills the dialog, so a click on the dialog itself is a click on the backdrop.
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[85dvh] w-full max-w-none flex-col overflow-hidden rounded-t-[var(--radius-card)] bg-ivory text-ink backdrop:bg-ink/50 open:flex lg:inset-y-0 lg:right-0 lg:left-auto lg:h-dvh lg:max-h-none lg:w-[28rem] lg:rounded-none lg:rounded-l-[var(--radius-card)]"
      >
        <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
          <h2 id={headingId} className="font-display text-2xl font-bold tracking-tight">
            Key terms
          </h2>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="cursor-pointer rounded-full border-2 border-ink px-4 py-1.5 text-sm font-semibold hover:bg-butter"
          >
            Close
          </button>
        </div>
        <div
          role="region"
          aria-label="Key terms list"
          tabIndex={0}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pt-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] focus-visible:-outline-offset-4"
        >
          <dl className="space-y-5 leading-relaxed">
            {Object.entries(GLOSSARY).map(([id, { term, definition }]) => (
              <div key={id}>
                <dt className="font-semibold">{term}</dt>
                <dd className="mt-0.5 text-sm text-ink-muted">{definition}</dd>
              </div>
            ))}
          </dl>
        </div>
      </dialog>
    </>
  );
}
