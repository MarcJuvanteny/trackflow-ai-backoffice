"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

import { useT } from "@/i18n/language";
import { extractErrorMessage } from "@/lib/api-errors";
import { useAuth } from "@/lib/auth-context";

type ProfileFormState = {
  name: string;
  phone: string;
  address: string;
};

export function AccountProfilePanel() {
  const t = useT();
  const { user, authFetch, refreshUser } = useAuth();
  // AuthGuard only renders this panel once `status === "authenticated"`, so `user` is already populated here.
  const [formState, setFormState] = useState<ProfileFormState>(() => ({
    name: user?.profile?.name || "",
    phone: user?.profile?.phone || "",
    address: user?.profile?.address || "",
  }));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const response = await authFetch("/profiles/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formState.name || undefined,
          phone: formState.phone || undefined,
          address: formState.address || undefined,
        }),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setErrorMessage(extractErrorMessage(data, "Could not update the profile."));
        return;
      }

      await refreshUser();
      setSuccessMessage("Profile updated.");
    } catch {
      setErrorMessage("Could not reach the API to update the profile.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="analysis-grid">
      <section className="card">
        <div className="eyebrow">{t("Account")}</div>
        <h2 className="panel-title">{t("Session details")}</h2>
        <p className="section-caption">
          {t("Email:")}{" "}<strong>{user?.email}</strong>{" "}{t("· Role:")}{" "}<strong>{user?.role}</strong>
        </p>
        <p className="section-caption">
          <Link href="/account/change-password">{t("Change password")}</Link>
        </p>
      </section>

      <section className="card">
        <div className="section-header-row">
          <div>
            <h3 className="panel-title">{t("Edit profile")}</h3>
            <p className="section-caption">
              {t("Update your name and contact details.")}
            </p>
          </div>
        </div>

        {errorMessage ? <p className="feedback-error">{t(errorMessage)}</p> : null}
        {successMessage ? <p className="feedback-success">{t(successMessage)}</p> : null}

        <form className="supplier-form-grid" onSubmit={(event) => void onSubmit(event)}>
          <label className="field-block">
            <span>{t("Name")}</span>
            <input
              type="text"
              value={formState.name}
              onChange={(event) => setFormState((current) => ({ ...current, name: event.target.value }))}
            />
          </label>

          <label className="field-block">
            <span>{t("Phone")}</span>
            <input
              type="text"
              value={formState.phone}
              onChange={(event) => setFormState((current) => ({ ...current, phone: event.target.value }))}
            />
          </label>

          <label className="field-block field-block-wide">
            <span>{t("Address")}</span>
            <input
              type="text"
              value={formState.address}
              onChange={(event) => setFormState((current) => ({ ...current, address: event.target.value }))}
            />
          </label>

          <div className="supplier-form-actions field-block-wide">
            <button type="submit" className="primary-button" disabled={isSubmitting}>
              {isSubmitting ? t("Saving...") : t("Save changes")}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
