"use client";

import { useEffect, useRef, useState } from "react";
import type { Lesson } from "@/lib/types";
import { JourneyDiary } from "./JourneyDiary";
import styles from "./JourneyDiary.module.css";

/** Opens the learner's journal over the current page. */
export function JournalButton({ lessons }: { lessons: Lesson[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    // Keep the shelves still while the journal is on top of them.
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = overflow;
      window.speechSynthesis?.cancel();
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="label cursor-pointer rounded-full border border-rule-strong bg-panel px-4 py-1.5 text-ink transition-colors hover:border-ink"
      >
        Review journal
      </button>
      {/* Closing goes through the dialog, so the browser returns focus to the button. */}
      <dialog ref={dialog} className={styles.dialog} aria-label="Your journal" onClose={() => setOpen(false)}>
        {open && <JourneyDiary lessons={lessons} onClose={() => dialog.current?.close()} />}
      </dialog>
    </>
  );
}
