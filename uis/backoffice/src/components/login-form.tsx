"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { DEMO_EMAIL, DEMO_PASSWORD } from "@/demo/demo-data";
import { DEMO_MODE } from "@/demo/demo-mode";
import { useAuth } from "@/lib/auth-context";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const resetSuccess = searchParams.get("resetSuccess") === "1";

  async function signIn(nextEmail: string, nextPassword: string) {
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      await login(nextEmail, nextPassword);
      router.replace("/");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Could not sign in.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void signIn(email, password);
  }

  return (
    <div className="auth-page">
      <section className="card auth-card">
        <div className="eyebrow">TrackFlow Backoffice</div>
        <h1 className="panel-title">Sign in</h1>
        <p className="section-caption">Use your work email to access inventory, incidents and suppliers.</p>

        {resetSuccess ? (
          <p className="feedback-success">Your password was updated. You can now sign in.</p>
        ) : null}

        {DEMO_MODE ? (
          <button
            type="button"
            className="primary-button"
            disabled={isSubmitting}
            onClick={() => void signIn(DEMO_EMAIL, DEMO_PASSWORD)}
          >
            Continue as guest
          </button>
        ) : null}

        <form className="auth-form" onSubmit={onSubmit}>
          <label className="field-block">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </label>

          <label className="field-block">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              minLength={8}
              required
            />
          </label>

          <p className="auth-links">
            <Link href="/forgot-password">Forgot your password?</Link>
          </p>

          {errorMessage ? <p className="feedback-error">{errorMessage}</p> : null}

          <button type="submit" className="primary-button" disabled={isSubmitting}>
            {isSubmitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="auth-links">
          No account yet? <Link href="/register">Sign up</Link>
        </p>
      </section>
    </div>
  );
}
