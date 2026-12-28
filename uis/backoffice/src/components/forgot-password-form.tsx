"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

import { extractErrorMessage } from "@/lib/api-errors";
import { API_BASE_URL } from "@/lib/auth";
import { useApiSubmit } from "@/lib/use-api-submit";
import { timedFetch } from "@/services/telemetry";

export function ForgotPasswordForm() {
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
        <div className="eyebrow">TrackFlow Backoffice</div>
        <h1 className="panel-title">Recover password</h1>
        <p className="section-caption">
          Enter your work email and we will send you a link to reset your password.
        </p>

        {isSubmitted ? (
          <p className="feedback-success">
            If that address is registered, you will receive a reset link shortly.
          </p>
        ) : (
          <form className="auth-form" onSubmit={(event) => void onSubmit(event)}>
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

            {errorMessage ? <p className="feedback-error">{errorMessage}</p> : null}

            <button type="submit" className="primary-button" disabled={isSubmitting}>
              {isSubmitting ? "Sending..." : "Send link"}
            </button>
          </form>
        )}

        <p className="auth-links">
          <Link href="/login">Back to sign in</Link>
        </p>
      </section>
    </div>
  );
}
