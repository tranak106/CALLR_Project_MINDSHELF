import Link from "next/link";
import { LoginForm } from "@/components/LoginForm";

export const metadata = {
  title: "Sign in",
  description: "Choose a unique username to save your MindShelf reading progress and flashcards.",
};

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-md px-5 pt-12">
      <Link href="/" className="label hover:text-ink">
        ← Back to library
      </Link>
      <p className="label mt-6">Learner Account</p>
      <h1 className="mt-2 text-5xl">Pick a username</h1>
      <p className="mt-3 text-sm text-muted">
        No email address is collected. Choose any available username to keep track of your lessons,
        quiz scores, and flashcards.
      </p>

      <LoginForm />
    </div>
  );
}
