"use client";

import { useEffect, useState } from "react";
import type { VocabItem } from "@/lib/types";

interface VocabPopoverProps {
  item: VocabItem | null;
  isSaved: boolean;
  onSave: (item: VocabItem) => void;
  onRemove: (conceptId: string) => void;
  onClose: () => void;
}

/**
 * Editorial vocabulary popover shown when a learner taps/clicks a highlighted
 * concept in subtitles, transcript, or the lesson's concept strip.
 * English-medium by default, with an optional Vietnamese gloss toggle.
 */
export function VocabPopover({ item, isSaved, onSave, onRemove, onClose }: VocabPopoverProps) {
  const [showVi, setShowVi] = useState(false);

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, onClose]);

  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 p-4 sm:items-center"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="vocab-popover-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-lg border border-rule-strong bg-panel p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="label">{item.part_of_speech}</p>
            <h3 id="vocab-popover-title" className="mt-1 font-display text-3xl leading-tight">
              {item.headword}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close definition"
            className="label rounded-full border hairline px-2.5 py-1 hover:text-ink"
          >
            Esc
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-ink">{item.definition_en}</p>

        {item.definition_vi ? (
          <div className="mt-3">
            <button
              type="button"
              onClick={() => setShowVi((v) => !v)}
              aria-expanded={showVi}
              className="label underline underline-offset-4 hover:text-ink"
            >
              {showVi ? "Hide Vietnamese" : "Show Vietnamese"}
            </button>
            {showVi ? (
              <p className="mt-2 rounded-md border hairline bg-bg px-3.5 py-2.5 text-sm text-muted">
                {item.definition_vi}
              </p>
            ) : null}
          </div>
        ) : null}

        {item.example_en ? (
          <blockquote className="mt-4 border-l-2 border-rule-strong pl-3.5 text-sm italic text-muted">
            &ldquo;{item.example_en}&rdquo;
          </blockquote>
        ) : null}

        <div className="mt-6 flex items-center justify-between gap-3 border-t hairline pt-4">
          <button type="button" onClick={onClose} className="label rounded-full px-3 py-2 hover:text-ink">
            Close
          </button>
          {isSaved ? (
            <button
              type="button"
              onClick={() => onRemove(item.concept_id)}
              className="label rounded-full border border-rule-strong bg-bg px-4 py-2 text-ink hover:border-ink"
            >
              ✓ Saved · Remove
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSave(item)}
              className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-on-accent transition-opacity hover:opacity-90"
            >
              Save to flashcards
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
