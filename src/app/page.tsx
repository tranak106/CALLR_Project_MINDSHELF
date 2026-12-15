import Link from "next/link";
import { getLessons, getThemes } from "@/lib/catalog";
import { LibraryView } from "@/components/LibraryView";

export default function HomePage() {
  const themes = getThemes();
  const lessons = getLessons();

  return (
    <div className="mx-auto max-w-6xl px-5 pt-12">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="label">English Across Subjects · Private Library</p>
          <h1 className="mt-3 text-5xl sm:text-6xl">
            Pick a volume from the shelves.
          </h1>
          <p className="mt-4 max-w-[62ch] text-muted">
            Visual, scene-by-scene English lessons across six subjects. Select any spine to inspect a
            lesson, or review your saved vocabulary cards.
          </p>
        </div>

        <Link
          href="/review"
          className="label rounded-full border border-rule-strong bg-panel px-4 py-2 text-ink transition-colors hover:border-ink"
        >
          Flashcard review →
        </Link>
      </div>

      <LibraryView themes={themes} lessons={lessons} />
    </div>
  );
}
