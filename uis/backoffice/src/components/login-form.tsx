"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { AuthCardHeader } from "@/components/language-switch";
import { useT } from "@/i18n/language";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/demo/demo-data";
import { DEMO_MODE } from "@/demo/demo-mode";
import { useAuth } from "@/lib/auth-context";

export function LoginForm() {
  const t = useT();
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
        <AuthCardHeader />
        <h1 className="panel-title">{t("Sign in")}</h1>
        <p className="section-caption">{t("Use your work email to access inventory, incidents and suppliers.")}</p>

        {resetSuccess ? (
          <p className="feedback-success">{t("Your password was updated. You can now sign in.")}</p>
        ) : null}

        {DEMO_MODE ? (
          <button
            type="button"
            className="primary-button"
            disabled={isSubmitting}
            onClick={() => void signIn(DEMO_EMAIL, DEMO_PASSWORD)}
          >
            {t("Continue as guest")}
          </button>
        ) : null}

        <form className="auth-form" onSubmit={onSubmit}>
          <label className="field-block">
            <span>{t("Email")}</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </label>

          <label className="field-block">
            <span>{t("Password")}</span>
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
            <Link href="/forgot-password">{t("Forgot your password?")}</Link>
          </p>

          {errorMessage ? <p className="feedback-error">{t(errorMessage)}</p> : null}

          <button type="submit" className="primary-button" disabled={isSubmitting}>
            {isSubmitting ? t("Signing in...") : t("Sign in")}
          </button>
        </form>

        <p className="auth-links">
          {t("No account yet?")}{" "}<Link href="/register">{t("Sign up")}</Link>
        </p>
      </section>
    </div>
  );
}
