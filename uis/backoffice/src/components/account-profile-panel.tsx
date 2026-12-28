"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

import { extractErrorMessage } from "@/lib/api-errors";
import { useAuth } from "@/lib/auth-context";

type ProfileFormState = {
  name: string;
  phone: string;
  address: string;
};

export function AccountProfilePanel() {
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
        <div className="eyebrow">Account</div>
        <h2 className="panel-title">Session details</h2>
        <p className="section-caption">
          Email: <strong>{user?.email}</strong> · Role: <strong>{user?.role}</strong>
        </p>
        <p className="section-caption">
          <Link href="/account/change-password">Change password</Link>
        </p>
      </section>

      <section className="card">
        <div className="section-header-row">
          <div>
            <h3 className="panel-title">Edit profile</h3>
            <p className="section-caption">
              Update your name and contact details.
            </p>
          </div>
        </div>

        {errorMessage ? <p className="feedback-error">{errorMessage}</p> : null}
        {successMessage ? <p className="feedback-success">{successMessage}</p> : null}

        <form className="supplier-form-grid" onSubmit={(event) => void onSubmit(event)}>
          <label className="field-block">
            <span>Name</span>
            <input
              type="text"
              value={formState.name}
              onChange={(event) => setFormState((current) => ({ ...current, name: event.target.value }))}
            />
          </label>

          <label className="field-block">
            <span>Phone</span>
            <input
              type="text"
              value={formState.phone}
              onChange={(event) => setFormState((current) => ({ ...current, phone: event.target.value }))}
            />
          </label>

          <label className="field-block field-block-wide">
            <span>Address</span>
            <input
              type="text"
              value={formState.address}
              onChange={(event) => setFormState((current) => ({ ...current, address: event.target.value }))}
            />
          </label>

          <div className="supplier-form-actions field-block-wide">
            <button type="submit" className="primary-button" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
