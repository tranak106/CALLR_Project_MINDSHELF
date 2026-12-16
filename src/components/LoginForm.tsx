"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { registerUsername, signInUsername } from "@/lib/learner-store";

type AuthMode = "register" | "signin";

export function LoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("register");
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res =
        mode === "register"
          ? await registerUsername(username)
          : await signInUsername(username);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      const nextParam =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("next")
          : null;
      const safeNext =
        nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/me";
      router.push(safeNext);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-8 rounded-lg border border-rule-strong bg-panel p-6 sm:p-8">
      {/* Mode switcher */}
      <div className="flex gap-2 border-b hairline pb-4" role="tablist" aria-label="Account action">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "register"}
          onClick={() => {
            setMode("register");
            setError(null);
          }}
          className={[
            "label rounded-full border px-4 py-1.5 transition-colors",
            mode === "register"
              ? "border-ink bg-ink text-bg"
              : "border-rule-strong bg-bg text-ink hover:border-ink",
          ].join(" ")}
        >
          Create username
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signin"}
          onClick={() => {
            setMode("signin");
            setError(null);
          }}
          className={[
            "label rounded-full border px-4 py-1.5 transition-colors",
            mode === "signin"
              ? "border-ink bg-ink text-bg"
              : "border-rule-strong bg-bg text-ink hover:border-ink",
          ].join(" ")}
        >
          Sign in
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
        <div>
          <label htmlFor="username-input" className="label block">
            Username (no email required)
          </label>
          <input
            id="username-input"
            name="username"
            type="text"
            autoComplete="username"
            required
            minLength={3}
            maxLength={24}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="e.g. minh_nguyen"
            className="mt-2 w-full rounded-md border border-rule-strong bg-bg px-4 py-2.5 text-base text-ink placeholder:text-muted/70"
          />
          <p className="mt-1.5 text-xs text-muted">
            {mode === "register"
              ? "3–24 characters (letters, numbers, _ or -). Must be unique."
              : "Enter the username you previously created."}
          </p>
        </div>

        {error ? (
          <p role="alert" className="rounded-md border border-accent bg-bg px-4 py-2.5 text-sm text-accent-ink">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={busy || !username.trim()}
          className="w-full rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-on-accent transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy
            ? "Checking..."
            : mode === "register"
              ? "Claim username & continue"
              : "Sign in"}
        </button>
      </form>
    </div>
  );
}
