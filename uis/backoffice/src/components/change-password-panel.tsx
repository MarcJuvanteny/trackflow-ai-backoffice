"use client";

import { FormEvent, useState } from "react";

import { useT } from "@/i18n/language";
import { extractErrorMessage } from "@/lib/api-errors";
import { useAuth } from "@/lib/auth-context";

export function ChangePasswordPanel() {
  const t = useT();
  const { authFetch } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (newPassword !== confirmPassword) {
      setErrorMessage("The new passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await authFetch("/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setErrorMessage(extractErrorMessage(data, "Could not update the password."));
        return;
      }

      setSuccessMessage("Password updated.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      setErrorMessage("Could not reach the API.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="card">
      <div className="section-header-row">
        <div>
          <h3 className="panel-title">{t("Change password")}</h3>
          <p className="section-caption">{t("Confirm your current password before setting a new one.")}</p>
        </div>
      </div>

      {errorMessage ? <p className="feedback-error">{t(errorMessage)}</p> : null}
      {successMessage ? <p className="feedback-success">{t(successMessage)}</p> : null}

      <form className="supplier-form-grid" onSubmit={(event) => void onSubmit(event)}>
        <label className="field-block">
          <span>{t("Current password")}</span>
          <input
            type="password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            autoComplete="current-password"
            minLength={8}
            required
          />
        </label>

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
          <span>{t("Confirm new password")}</span>
          <input
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            autoComplete="new-password"
            minLength={8}
            required
          />
        </label>

        <div className="supplier-form-actions field-block-wide">
          <button type="submit" className="primary-button" disabled={isSubmitting}>
            {isSubmitting ? t("Updating...") : t("Update password")}
          </button>
        </div>
      </form>
    </section>
  );
}
