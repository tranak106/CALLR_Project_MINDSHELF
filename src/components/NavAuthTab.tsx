"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { readLearnerState, subscribeLearnerState } from "@/lib/learner-store";

const SERVER_SNAPSHOT = { profile: null, progress: {}, savedWords: {} };

export function NavAuthTab() {
  const learner = useSyncExternalStore(
    subscribeLearnerState,
    readLearnerState,
    () => SERVER_SNAPSHOT,
  );

  if (learner.profile) {
    return (
      <Link
        href="/me"
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-rule-strong bg-panel px-3.5 text-xs font-medium text-ink transition-colors hover:border-ink"
        aria-label={`Signed in as @${learner.profile.username}`}
        title="Your account and progress"
      >
        <span className="h-2 w-2 rounded-full bg-emerald-600" aria-hidden="true" />
        <span className="max-w-[110px] truncate">@{learner.profile.username}</span>
      </Link>
    );
  }

  return (
    <Link
      href="/login"
      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-accent bg-accent px-3.5 text-xs font-medium text-on-accent transition-opacity hover:opacity-90"
      aria-label="Log in or create an account"
    >
      Login
    </Link>
  );
}
