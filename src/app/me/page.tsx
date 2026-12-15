import Link from "next/link";
import { getLessons } from "@/lib/catalog";
import { ProfileDashboard } from "@/components/ProfileDashboard";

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

      <ProfileDashboard lessons={lessons} />
    </div>
  );
}
