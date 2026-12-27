import Link from "next/link";
import { getLessons, getThemes } from "@/lib/catalog";
import { JournalButton } from "@/components/JournalButton";
import { LibraryView } from "@/components/LibraryView";

export default function HomePage() {
  const themes = getThemes();
  const lessons = getLessons();

  return (
    <div className="page-wrap pt-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-2xl sm:text-3xl">Pick a volume from the shelves.</h1>
        <div className="flex flex-wrap items-center gap-2">
          <JournalButton lessons={lessons} />
          <Link
            href="/review"
            className="label rounded-full border border-rule-strong bg-panel px-4 py-1.5 text-ink transition-colors hover:border-ink"
          >
            Flashcard review →
          </Link>
        </div>
      </div>

      <LibraryView themes={themes} lessons={lessons} />
    </div>
  );
}
