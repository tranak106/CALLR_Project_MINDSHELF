import Link from "next/link";
import { FlashcardDeck } from "@/components/FlashcardDeck";

export const metadata = {
  title: "Flashcard Review",
  description: "Review your saved English Across Subjects concepts with a 5-box Leitner system.",
};

export default function ReviewPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 pt-10">
      <Link href="/" className="label hover:text-ink">
        ← Back to library
      </Link>
      <p className="label mt-6">Leitner Spaced Repetition</p>
      <h1 className="mt-2 text-5xl">Flashcard review</h1>
      <p className="mt-3 max-w-[58ch] text-muted">
        Cards move up a box on a correct answer (1, 2, 4, 7, and 14 days) and return to Box 1 if you
        miss them.
      </p>

      <FlashcardDeck />
    </div>
  );
}
