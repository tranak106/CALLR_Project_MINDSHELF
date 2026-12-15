import Link from "next/link";
import { getLessons, getThemes } from "@/lib/catalog";
import { LibraryView } from "@/components/LibraryView";

export default function HomePage() {
  const themes = getThemes();
  const lessons = getLessons();

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl">Pick a volume from the shelves.</h1>
        </div>
        <Link
          href="/review"
          className="label rounded-full border border-rule-strong bg-panel px-4 py-1.5 text-ink transition-colors hover:border-ink"
        >
          Flashcard review →
        </Link>
      </div>

      <LibraryView themes={themes} lessons={lessons} />
    </div>
  );
}
