import Link from "next/link";
import { LoginForm } from "@/components/LoginForm";

export const metadata = {
  title: "Sign in",
  description: "Choose a unique username to save your MindShelf reading progress and flashcards.",
};

export default function LoginPage() {
  return (
    <div className="page-wrap pt-12">
      <Link href="/" className="label hover:text-ink">
        ← Back to library
      </Link>
      <div className="grid gap-x-16 lg:grid-cols-2 lg:items-start">
      <div>
      <p className="label mt-6">Learner Account</p>
      <h1 className="mt-2 text-5xl">Pick a username</h1>
      <p className="mt-3 max-w-[58ch] text-sm text-muted">
        No email address is collected. Choose any available username to keep track of your lessons,
        quiz scores, and flashcards.
      </p>

      </div>

      <LoginForm />
      </div>
    </div>
  );
}
