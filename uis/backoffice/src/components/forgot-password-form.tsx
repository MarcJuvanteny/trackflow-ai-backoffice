"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

import { AuthCardHeader } from "@/components/language-switch";
import { useT } from "@/i18n/language";
import { extractErrorMessage } from "@/lib/api-errors";
import { API_BASE_URL } from "@/lib/auth";
import { useApiSubmit } from "@/lib/use-api-submit";
import { timedFetch } from "@/services/telemetry";

export function ForgotPasswordForm() {
  const t = useT();
  const [email, setEmail] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const { isSubmitting, errorMessage, setErrorMessage, submit } = useApiSubmit();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    await submit(async () => {
      let response: Response;
      try {
        response = await timedFetch(
          "/auth/forgot-password",
          () =>
            fetch(`${API_BASE_URL}/auth/forgot-password`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email }),
            }),
          { method: "POST", service: "incidents-api" }
        );
      } catch {
        throw new Error("Could not reach the API.");
      }

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setErrorMessage(extractErrorMessage(data, "Could not process the request."));
        return;
      }

      setIsSubmitted(true);
    });
  }

  return (
    <div className="auth-page">
      <section className="card auth-card">
        <AuthCardHeader />
        <h1 className="panel-title">{t("Recover password")}</h1>
        <p className="section-caption">
          {t("Enter your work email and we will send you a link to reset your password.")}
        </p>

        {isSubmitted ? (
          <p className="feedback-success">
            {t("If that address is registered, you will receive a reset link shortly.")}
          </p>
        ) : (
          <form className="auth-form" onSubmit={(event) => void onSubmit(event)}>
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

            {errorMessage ? <p className="feedback-error">{t(errorMessage)}</p> : null}

            <button type="submit" className="primary-button" disabled={isSubmitting}>
              {isSubmitting ? t("Sending...") : t("Send link")}
            </button>
          </form>
        )}

        <p className="auth-links">
          <Link href="/login">{t("Back to sign in")}</Link>
        </p>
      </section>
    </div>
  );
}
