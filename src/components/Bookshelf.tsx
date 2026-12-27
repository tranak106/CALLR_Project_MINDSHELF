"use client";

import type { ReactNode } from "react";
import type { CoverStyle, ProgressStatus } from "@/lib/types";
import { Bookshelf3D, type BookshelfStageRow } from "./Bookshelf3D";

/**
 * Pure-data book descriptor for <Bookshelf />.
 * Renderer-agnostic props contract shared by 2D or Three.js 3D shelf views.
 */
export interface BookshelfItem {
  id: string;
  slug: string;
  code: string;
  /** Theme slug; decides which stamp set the book uses. */
  theme: string;
  title: string;
  shortTitle: string;
  sceneCount: number;
  wordCount: number;
  status: ProgressStatus;
  quizScore: number | null;
  missedCount?: number;
  cover: CoverStyle;
  /** Optional locked placeholder volume ("TO BE UPDATED"). */
  locked?: boolean;
  /** Optional horizontal stack orientation for visual rhythm on the shelf. */
  orientation?: "vertical" | "horizontal";
}

export interface BookshelfGroup {
  slug: string;
  label: string;
  /** Count of live lessons shown in the floating shelf plate. */
  liveCount?: number;
  books: BookshelfItem[];
  vaseColor?: "terracotta" | "ochre" | "slate" | null;
}

export interface BookshelfProps {
  shelfLabel: string;
  books: BookshelfItem[];
  /** Optional multi-row / multi-group layout for full bookcase walls. */
  rows?: BookshelfStageRow[];
  selectedId?: string | null;
  onSelect: (book: BookshelfItem, themeLabel?: string) => void;
  /** Optional Info Card rendered inside the 3D stage container (Priority Delta B). */
  infoCard?: ReactNode;
}

/**
 * Pure-data <Bookshelf /> backed by the Three.js WebGL Bookshelf3D renderer.
 */
export function Bookshelf({
  shelfLabel,
  books,
  rows,
  selectedId = null,
  onSelect,
  infoCard,
}: BookshelfProps) {
  const stageRows: BookshelfStageRow[] = rows ?? [
    {
      groups: [{ slug: "", label: shelfLabel, books }],
    },
  ];

  return (
    <Bookshelf3D
      ariaLabel={`${shelfLabel} bookshelf`}
      rows={stageRows}
      selectedId={selectedId}
      onSelect={(book, themeLabel) => onSelect(book, themeLabel)}
      infoCard={infoCard}
    />
  );
}
