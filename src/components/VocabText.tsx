"use client";

import type { VocabItem } from "@/lib/types";
import { annotateTextWithVocab } from "@/lib/vocab-match";

interface VocabTextProps {
  text: string;
  vocab: VocabItem[];
  savedIds: Set<string>;
  onSelect: (item: VocabItem) => void;
}

/**
 * Renders a paragraph with clickable concept highlights matched against
 * the lesson's Understand vocabulary items.
 */
export function VocabText({ text, vocab, savedIds, onSelect }: VocabTextProps) {
  const segments = annotateTextWithVocab(text, vocab);

  return (
    <>
      {segments.map((seg, i) => {
        if (!seg.vocab) return <span key={i}>{seg.text}</span>;
        const item = seg.vocab;
        const saved = savedIds.has(item.concept_id);
        return (
          <button
            key={i}
            type="button"
            onClick={() => onSelect(item)}
            className={[
              "inline rounded-[3px] border-b border-dashed px-0.5 text-left transition-colors hover:bg-bg",
              saved ? "border-accent text-accent-ink" : "border-ink/55 text-ink",
            ].join(" ")}
            title={`View definition of "${item.headword}"`}
          >
            {seg.text}
          </button>
        );
      })}
    </>
  );
}
