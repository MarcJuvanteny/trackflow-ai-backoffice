"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

import { useLocale, useT } from "@/i18n/language";
import { extractErrorMessage } from "@/lib/api-errors";
import { useAuth } from "@/lib/auth-context";

const countryOptions = ["USA", "Spain"] as const;
const categoryOptions = [
  "carrier_last_mile",
  "carrier_international",
  "warehouse_supplies",
  "packaging_materials",
  "reverse_logistics",
  "fleet_maintenance",
  "it_and_wms_software",
  "cleaning_and_facilities",
] as const;

const categoryLabels: Record<string, string> = {
  carrier_last_mile: "Last mile",
  carrier_international: "International",
  warehouse_supplies: "Warehouse supplies",
  packaging_materials: "Packaging",
  reverse_logistics: "Reverse logistics",
  fleet_maintenance: "Fleet maintenance",
  it_and_wms_software: "IT and WMS software",
  cleaning_and_facilities: "Cleaning and facilities",
};

type SupplierStatus = "active" | "suspended";

type SupplierRecord = {
  id: number;
  name: string;
  country: (typeof countryOptions)[number];
  categories: string[];
  rate_per_shipment: number;
  currency: string;
  updated_at: string;
  status: SupplierStatus;
  service_zone: string | null;
  contact_email: string | null;
  notes: string | null;
};

type SupplierCreatePayload = {
  name: string;
  country: string;
  categories: string[];
  rate_per_shipment: number;
  currency: string;
  status: SupplierStatus;
  service_zone?: string;
  contact_email?: string;
  notes?: string;
};

type FormState = {
  name: string;
  country: string;
  categories: string[];
  rate_per_shipment: string;
  currency: string;
  status: SupplierStatus;
  service_zone: string;
  contact_email: string;
  notes: string;
};

const initialFormState: FormState = {
  name: "",
  country: "USA",
  categories: ["carrier_last_mile"],
  rate_per_shipment: "",
  currency: "USD",
  status: "active",
  service_zone: "",
  contact_email: "",
  notes: "",
};

function formatCurrency(rate: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(rate);
}

function buildQuery(country: string, category: string) {
  const params = new URLSearchParams();
  if (country) {
    params.set("country", country);
  }
  if (category) {
    params.set("category", category);
  }
  const queryString = params.toString();
  return queryString ? `?${queryString}` : "";
}

function normalizeOptionalValue(value: string) {
  const normalized = value.trim();
  return normalized ? normalized : undefined;
}

type AuthFetch = (path: string, options?: RequestInit) => Promise<Response>;

async function requestSuppliers(authFetch: AuthFetch, country: string, category: string) {
  const response = await authFetch(`/suppliers${buildQuery(country, category)}`, {
    cache: "no-store",
  });
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(extractErrorMessage(data, "Could not load the supplier directory."));
  }

  return (data ?? []) as SupplierRecord[];
}

export function SuppliersDirectoryPanel() {
  const t = useT();
  const locale = useLocale();
  const { authFetch } = useAuth();
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([]);
  const [selectedCountry, setSelectedCountry] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);
  const [formState, setFormState] = useState<FormState>(initialFormState);
  const [rateDrafts, setRateDrafts] = useState<Record<number, string>>({});
  const [updatingIds, setUpdatingIds] = useState<number[]>([]);

  async function refreshSuppliers(country = selectedCountry, category = selectedCategory) {
    setIsLoading(true);
    setListError(null);

    try {
      const nextSuppliers = await requestSuppliers(authFetch, country, category);
      setSuppliers(nextSuppliers);
      setRateDrafts(
        Object.fromEntries(nextSuppliers.map((supplier) => [supplier.id, supplier.rate_per_shipment.toFixed(2)]))
      );
    } catch (error) {
      setSuppliers([]);
      setListError(error instanceof Error ? error.message : "Could not reach the suppliers API.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      void refreshSuppliers(selectedCountry, selectedCategory);
    }, 0);

    return () => window.clearTimeout(timerId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCountry, selectedCategory, authFetch]);

  const activeCount = useMemo(
    () => suppliers.filter((supplier) => supplier.status === "active").length,
    [suppliers]
  );

  const suspendedCount = useMemo(
    () => suppliers.filter((supplier) => supplier.status === "suspended").length,
    [suppliers]
  );

  function onCategoryToggle(category: string) {
    setFormState((current) => {
      const exists = current.categories.includes(category);
      const nextCategories = exists
        ? current.categories.filter((item) => item !== category)
        : [...current.categories, category];

      return {
        ...current,
        categories: nextCategories.length ? nextCategories : current.categories,
      };
    });
  }

  function onCountryChange(country: string) {
    setFormState((current) => ({
      ...current,
      country,
      currency: country === "USA" ? "USD" : "EUR",
    }));
  }

  async function submitSupplier(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setFeedbackError(null);
    setFeedbackSuccess(null);

    const payload: SupplierCreatePayload = {
      name: formState.name.trim(),
      country: formState.country,
      categories: formState.categories,
      rate_per_shipment: Number(formState.rate_per_shipment),
      currency: formState.currency,
      status: formState.status,
      service_zone: normalizeOptionalValue(formState.service_zone),
      contact_email: normalizeOptionalValue(formState.contact_email),
      notes: normalizeOptionalValue(formState.notes),
    };

    try {
      const response = await authFetch("/suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setFeedbackError(extractErrorMessage(data, "The API rejected the new supplier."));
        return;
      }

      setFormState(initialFormState);
      setFeedbackSuccess("Supplier added.");
      await refreshSuppliers(selectedCountry, selectedCategory);
    } catch {
      setFeedbackError("Could not add the supplier.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function updateRate(supplierId: number) {
    const draftValue = Number(rateDrafts[supplierId]);
    setUpdatingIds((current) => [...current, supplierId]);
    setFeedbackError(null);
    setFeedbackSuccess(null);

    try {
      const response = await authFetch(`/suppliers/${supplierId}/rate`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rate_per_shipment: draftValue }),
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setFeedbackError(extractErrorMessage(data, "Could not update the rate."));
        return;
      }

      const updatedSupplier = data as SupplierRecord;
      setSuppliers((current) => current.map((supplier) => supplier.id === supplierId ? updatedSupplier : supplier));
      setRateDrafts((current) => ({ ...current, [supplierId]: updatedSupplier.rate_per_shipment.toFixed(2) }));
      setFeedbackSuccess(t("Rate updated for {name}.", { name: updatedSupplier.name }));
    } catch {
      setFeedbackError("Could not reach the API to update the rate.");
    } finally {
      setUpdatingIds((current) => current.filter((id) => id !== supplierId));
    }
  }

  async function toggleStatus(supplier: SupplierRecord) {
    const nextStatus: SupplierStatus = supplier.status === "active" ? "suspended" : "active";
    setUpdatingIds((current) => [...current, supplier.id]);
    setFeedbackError(null);
    setFeedbackSuccess(null);

    try {
      const response = await authFetch(`/suppliers/${supplier.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setFeedbackError(extractErrorMessage(data, "Could not change the supplier status."));
        return;
      }

      const updatedSupplier = data as SupplierRecord;
      setSuppliers((current) => current.map((item) => item.id === supplier.id ? updatedSupplier : item));
      setFeedbackSuccess(t("Status updated for {name}.", { name: updatedSupplier.name }));
    } catch {
      setFeedbackError("Could not reach the API to change the status.");
    } finally {
      setUpdatingIds((current) => current.filter((id) => id !== supplier.id));
    }
  }

  return (
    <div className="suppliers-layout">
      <section className="card suppliers-hero-card">
        <div>
          <div className="eyebrow">{t("Supplier directory")}</div>
          <h2 className="panel-title">{t("Carriers, packaging, returns and software in one place")}</h2>
          <p className="analysis-copy">
            {t("Filter by market or category, add new agreements, and update rates and status.")}
          </p>
        </div>

        <div className="suppliers-summary-strip">
          <article className="supplier-stat-card supplier-stat-card-active">
            <span>{t("Active")}</span>
            <strong>{activeCount}</strong>
          </article>
          <article className="supplier-stat-card supplier-stat-card-suspended">
            <span>{t("Suspended")}</span>
            <strong>{suspendedCount}</strong>
          </article>
          <article className="supplier-stat-card">
            <span>{t("Total shown")}</span>
            <strong>{suppliers.length}</strong>
          </article>
        </div>
      </section>

      <section className="card suppliers-toolbar-card">
        <div className="section-header-row">
          <div>
            <h3 className="panel-title">{t("Filters")}</h3>
            <p className="section-caption">{t("The list updates as you change country or category.")}</p>
          </div>
        </div>

        <div className="suppliers-filters-grid">
          <label className="field-block">
            <span>{t("Country")}</span>
            <select value={selectedCountry} onChange={(event) => setSelectedCountry(event.target.value)}>
              <option value="">{t("All")}</option>
              {countryOptions.map((country) => (
                <option key={country} value={country}>{t(country)}</option>
              ))}
            </select>
          </label>

          <label className="field-block">
            <span>{t("Category")}</span>
            <select value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)}>
              <option value="">{t("All")}</option>
              {categoryOptions.map((category) => (
                <option key={category} value={category}>{t(categoryLabels[category] ?? category)}</option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="card suppliers-table-card">
        <div className="section-header-row">
          <div>
            <h3 className="panel-title">{t("All suppliers")}</h3>
            <p className="section-caption">{t("Country, categories, rate and actions for each supplier.")}</p>
          </div>
          <div className="summary-pill">{isLoading ? t("Loading...") : t("{count} suppliers", { count: suppliers.length })}</div>
        </div>

        {listError ? (
          <p className="feedback-error">
            {t(listError)}{" "}
            <button type="button" className="secondary-button compact-button" onClick={() => void refreshSuppliers()}>
              {t("Retry")}
            </button>
          </p>
        ) : null}
        {feedbackError ? <p className="feedback-error">{t(feedbackError)}</p> : null}
        {feedbackSuccess ? <p className="feedback-success">{t(feedbackSuccess)}</p> : null}

        <div className="suppliers-table-wrap">
          <table className="suppliers-table">
            <thead>
              <tr>
                <th>{t("Supplier")}</th>
                <th>{t("Country")}</th>
                <th>{t("Categories")}</th>
                <th>{t("Rate")}</th>
                <th>{t("Status")}</th>
                <th>{t("Actions")}</th>
              </tr>
            </thead>
            <tbody>
              {suppliers.map((supplier) => {
                const isUpdating = updatingIds.includes(supplier.id);
                const statusClass = supplier.status === "active" ? "status-badge status-badge-active" : "status-badge status-badge-suspended";

                return (
                  <tr key={supplier.id} className={supplier.status === "suspended" ? "supplier-row-muted" : undefined}>
                    <td>
                      <div className="supplier-name-cell">
                        <strong>{supplier.name}</strong>
                        <span>{supplier.service_zone || supplier.contact_email || t("No further details")}</span>
                      </div>
                    </td>
                    <td>{t(supplier.country)}</td>
                    <td>
                      <div className="category-chip-list">
                        {(supplier.categories ?? []).map((category) => (
                          <span key={category} className="category-chip">{t(categoryLabels[category] ?? category)}</span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <div className="rate-editor">
                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={rateDrafts[supplier.id] || ""}
                          onChange={(event) => setRateDrafts((current) => ({ ...current, [supplier.id]: event.target.value }))}
                        />
                        <span>{formatCurrency(supplier.rate_per_shipment, supplier.currency, locale)}</span>
                      </div>
                    </td>
                    <td>
                      <span className={statusClass}>{supplier.status === "active" ? t("Active") : t("Suspended")}</span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button type="button" className="secondary-button compact-button" onClick={() => void updateRate(supplier.id)} disabled={isUpdating}>
                          {t("Save rate")}
                        </button>
                        <button type="button" className="primary-button compact-button" onClick={() => void toggleStatus(supplier)} disabled={isUpdating}>
                          {supplier.status === "active" ? t("Suspend") : t("Activate")}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {!isLoading && !listError && !suppliers.length ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty-state-inline">{t("No suppliers match these filters.")}</div>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card supplier-form-card">
        <div className="section-header-row">
          <div>
            <h3 className="panel-title">{t("Add a supplier")}</h3>
            <p className="section-caption">{t("If a value is not valid, the error appears next to the form.")}</p>
          </div>
        </div>

        <form className="supplier-form-grid" onSubmit={(event) => void submitSupplier(event)}>
          <label className="field-block">
            <span>{t("Name")}</span>
            <input
              type="text"
              value={formState.name}
              onChange={(event) => setFormState((current) => ({ ...current, name: event.target.value }))}
              required
            />
          </label>

          <label className="field-block">
            <span>{t("Country")}</span>
            <select
              value={formState.country}
              onChange={(event) => onCountryChange(event.target.value)}
            >
              {countryOptions.map((country) => (
                <option key={country} value={country}>{t(country)}</option>
              ))}
            </select>
          </label>

          <label className="field-block">
            <span>{t("Rate")}</span>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={formState.rate_per_shipment}
              onChange={(event) => setFormState((current) => ({ ...current, rate_per_shipment: event.target.value }))}
              required
            />
          </label>

          <label className="field-block">
            <span>{t("Currency")}</span>
            <input type="text" value={formState.currency} readOnly />
          </label>

          <label className="field-block">
            <span>{t("Initial status")}</span>
            <select
              value={formState.status}
              onChange={(event) => setFormState((current) => ({ ...current, status: event.target.value as SupplierStatus }))}
            >
              <option value="active">{t("Active")}</option>
              <option value="suspended">{t("Suspended")}</option>
            </select>
          </label>

          <label className="field-block">
            <span>{t("Service area")}</span>
            <input
              type="text"
              value={formState.service_zone}
              onChange={(event) => setFormState((current) => ({ ...current, service_zone: event.target.value }))}
            />
          </label>

          <label className="field-block">
            <span>{t("Contact email")}</span>
            <input
              type="email"
              value={formState.contact_email}
              onChange={(event) => setFormState((current) => ({ ...current, contact_email: event.target.value }))}
            />
          </label>

          <label className="field-block field-block-wide">
            <span>{t("Notes")}</span>
            <textarea
              rows={4}
              value={formState.notes}
              onChange={(event) => setFormState((current) => ({ ...current, notes: event.target.value }))}
            />
          </label>

          <fieldset className="field-block field-block-wide category-picker">
            <legend>{t("Categories")}</legend>
            <div className="category-picker-grid">
              {categoryOptions.map((category) => {
                const checked = formState.categories.includes(category);
                return (
                  <label key={category} className={checked ? "category-toggle checked" : "category-toggle"}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onCategoryToggle(category)}
                    />
                    <span>{t(categoryLabels[category] ?? category)}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="supplier-form-actions field-block-wide">
            <button type="submit" className="primary-button" disabled={isSubmitting}>
              {isSubmitting ? t("Saving...") : t("Add supplier")}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}