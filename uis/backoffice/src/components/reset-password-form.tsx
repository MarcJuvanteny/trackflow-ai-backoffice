"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { AuthCardHeader } from "@/components/language-switch";
import { useT } from "@/i18n/language";
import { extractErrorMessage } from "@/lib/api-errors";
import { API_BASE_URL } from "@/lib/auth";
import { useApiSubmit } from "@/lib/use-api-submit";
import { timedFetch } from "@/services/telemetry";

export function ResetPasswordForm() {
  const t = useT();
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const { isSubmitting, errorMessage, setErrorMessage, submit } = useApiSubmit();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (newPassword !== confirmPassword) {
      setErrorMessage("The passwords do not match.");
      return;
    }

    if (!token) {
      setErrorMessage("The reset link is not valid.");
      return;
    }

    await submit(async () => {
      let response: Response;
      try {
        response = await timedFetch(
          "/auth/reset-password",
          () =>
            fetch(`${API_BASE_URL}/auth/reset-password`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ token, new_password: newPassword }),
            }),
          { method: "POST", service: "incidents-api" }
        );
      } catch {
        throw new Error("Could not reach the API.");
      }

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setErrorMessage(extractErrorMessage(data, "The link has expired or is not valid."));
        return;
      }

      router.replace("/login?resetSuccess=1");
    });
  }

  if (!token) {
    return (
      <div className="auth-page">
        <section className="card auth-card">
          <AuthCardHeader />
          <h1 className="panel-title">{t("Invalid link")}</h1>
          <p className="feedback-error">{t("The reset link is invalid or incomplete.")}</p>
          <p className="auth-links">
            <Link href="/forgot-password">{t("Request a new link")}</Link>
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <section className="card auth-card">
        <AuthCardHeader />
        <h1 className="panel-title">{t("Reset password")}</h1>
        <p className="section-caption">{t("Enter your new password to continue.")}</p>

        <form className="auth-form" onSubmit={(event) => void onSubmit(event)}>
          <label className="field-block">
            <span>{t("New password")}</span>
            <input
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />
          </label>

          <label className="field-block">
            <span>{t("Confirm password")}</span>
            <input
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />
          </label>

          {errorMessage ? (
            <p className="feedback-error">
              {t(errorMessage)} <Link href="/forgot-password">{t("Request a new link")}</Link>
            </p>
          ) : null}

          <button type="submit" className="primary-button" disabled={isSubmitting}>
            {isSubmitting ? t("Updating...") : t("Reset password")}
          </button>
        </form>
      </section>
    </div>
  );
}
