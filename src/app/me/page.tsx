import Link from "next/link";
import { getLessons } from "@/lib/catalog";
import { ProfileDashboard } from "@/components/ProfileDashboard";
import { JourneyDiary } from "@/components/JourneyDiary";

export const metadata = {
  title: "Your Progress",
  description: "Track your MindShelf lessons, quiz scores, and Leitner flashcards.",
};

export default function MePage() {
  const lessons = getLessons();

  return (
    <div className="mx-auto max-w-4xl px-5 pt-10">
      <Link href="/" className="label hover:text-ink">
        ← Back to library
      </Link>
      <p className="label mt-6">Learner Profile</p>
      <h1 className="mt-2 text-5xl">Your progress</h1>

      <section aria-labelledby="journey-heading" className="mt-10">
        <h2 id="journey-heading" className="mb-4 text-3xl">Your journey</h2>
        <JourneyDiary lessons={lessons} />
      </section>

      <ProfileDashboard lessons={lessons} />
    </div>
  );
}
