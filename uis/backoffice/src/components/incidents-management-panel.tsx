"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

import { useLocale, useT } from "@/i18n/language";
import { useAuth } from "@/lib/auth-context";

// Only 3 of the 9 Hito 10 incident categories are confirmed (memory-bank/progress.md).
// Extend this list once the remaining 6 are defined in the real Hito 10 CONTEXT.
const categoryOptions = ["lost_parcel", "carrier_issue", "inventory_discrepancy"] as const;
const categoryLabels: Record<string, string> = {
  lost_parcel: "Lost parcel",
  carrier_issue: "Carrier issue",
  inventory_discrepancy: "Inventory discrepancy",
};

const originOptions = ["customer", "branch", "internal"] as const;
const originLabels: Record<string, string> = {
  customer: "Client",
  branch: "Site",
  internal: "Internal",
};

const branchOptions = ["la_warehouse", "la_office", "zaragoza_warehouse", "zaragoza_office", "central"] as const;
const branchLabels: Record<string, string> = {
  la_warehouse: "LA warehouse",
  la_office: "LA office",
  zaragoza_warehouse: "Zaragoza warehouse",
  zaragoza_office: "Zaragoza office",
  central: "Central",
};

const statusOptions = ["open", "in_progress", "resolved", "discarded"] as const;
const statusLabels: Record<string, string> = {
  open: "Open",
  in_progress: "In progress",
  resolved: "Resolved",
  discarded: "Discarded",
};

const statusBadgeClass: Record<string, string> = {
  open: "status-badge status-badge-open",
  in_progress: "status-badge status-badge-in-progress",
  resolved: "status-badge status-badge-resolved",
  discarded: "status-badge status-badge-discarded",
};

const nextStatusOptions: Record<string, string[]> = {
  open: ["in_progress", "discarded"],
  in_progress: ["resolved", "discarded"],
  resolved: [],
  discarded: [],
};

type IncidentStatus = (typeof statusOptions)[number];

type IncidentRecord = {
  id: number;
  title: string;
  description: string;
  category: string;
  origin: (typeof originOptions)[number];
  branch: string;
  status: IncidentStatus;
  source_incident_id: string | null;
  created_at: string;
  updated_at: string;
};

type IncidentSummary = {
  by_status: Record<string, number>;
  by_category: Record<string, number>;
  by_origin: Record<string, number>;
  by_branch: Record<string, number>;
};

type FormState = {
  title: string;
  description: string;
  category: string;
  origin: (typeof originOptions)[number];
  branch: string;
};

const initialFormState: FormState = {
  title: "",
  description: "",
  category: categoryOptions[0],
  origin: "customer",
  branch: "central",
};

type ApiErrorPayload = { detail?: string; field?: string };

function getGeneralErrorMessage(data: unknown, fallback: string): string {
  if (data && typeof data === "object") {
    const payload = data as ApiErrorPayload;
    if (payload.field) {
      return "Check the highlighted field in the form.";
    }
    if (typeof payload.detail === "string") {
      return payload.detail;
    }
  }
  return fallback;
}

function getFieldErrorMessage(data: unknown, field: string): string | undefined {
  if (data && typeof data === "object") {
    const payload = data as ApiErrorPayload;
    if (payload.field === field && typeof payload.detail === "string") {
      return payload.detail;
    }
  }
  return undefined;
}

function buildIncidentsQuery(status: string, origin: string, branch: string) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (origin) params.set("origin", origin);
  if (branch) params.set("branch", branch);
  const queryString = params.toString();
  return queryString ? `?${queryString}` : "";
}

type AuthFetch = (path: string, options?: RequestInit) => Promise<Response>;

async function requestIncidents(authFetch: AuthFetch, status: string, origin: string, branch: string) {
  const response = await authFetch(`/api/incidents${buildIncidentsQuery(status, origin, branch)}`, {
    cache: "no-store",
  });
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(getGeneralErrorMessage(data, "Could not load the incident list."));
  }

  return (data ?? []) as IncidentRecord[];
}

async function requestSummary(authFetch: AuthFetch) {
  const response = await authFetch("/api/incidents/summary", { cache: "no-store" });
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(getGeneralErrorMessage(data, "Could not load the incident metrics."));
  }

  return data as IncidentSummary;
}

export function IncidentsManagementPanel() {
  const t = useT();
  const locale = useLocale();
  const { authFetch } = useAuth();

  const [formState, setFormState] = useState<FormState>(initialFormState);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedOrigin, setSelectedOrigin] = useState("");
  const [selectedBranch, setSelectedBranch] = useState("");
  const [isListLoading, setIsListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [updatingIds, setUpdatingIds] = useState<number[]>([]);

  const [summary, setSummary] = useState<IncidentSummary | null>(null);
  const [isSummaryLoading, setIsSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  async function refreshIncidents(status = selectedStatus, origin = selectedOrigin, branch = selectedBranch) {
    setIsListLoading(true);
    setListError(null);

    try {
      const nextIncidents = await requestIncidents(authFetch, status, origin, branch);
      setIncidents(nextIncidents);
    } catch (error) {
      setIncidents([]);
      setListError(error instanceof Error ? error.message : "Could not reach the incidents API.");
    } finally {
      setIsListLoading(false);
    }
  }

  async function refreshSummary() {
    setIsSummaryLoading(true);
    setSummaryError(null);

    try {
      const nextSummary = await requestSummary(authFetch);
      setSummary(nextSummary);
    } catch (error) {
      setSummary(null);
      setSummaryError(error instanceof Error ? error.message : "Could not reach the incidents API.");
    } finally {
      setIsSummaryLoading(false);
    }
  }

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      void refreshIncidents(selectedStatus, selectedOrigin, selectedBranch);
    }, 0);

    return () => window.clearTimeout(timerId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedStatus, selectedOrigin, selectedBranch, authFetch]);

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      void refreshSummary();
    }, 0);

    return () => window.clearTimeout(timerId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authFetch]);

  const totalVisible = incidents.length;

  const dateTimeFormatter = useMemo(
    () => new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }),
    [locale]
  );

  const summaryRows = useMemo(() => {
    if (!summary) return null;
    return {
      status: statusOptions.map((status) => ({ key: status, label: statusLabels[status], count: summary.by_status?.[status] ?? 0 })),
      category: categoryOptions.map((category) => ({ key: category, label: categoryLabels[category], count: summary.by_category?.[category] ?? 0 })),
      origin: originOptions.map((origin) => ({ key: origin, label: originLabels[origin], count: summary.by_origin?.[origin] ?? 0 })),
      branch: branchOptions.map((branch) => ({ key: branch, label: branchLabels[branch], count: summary.by_branch?.[branch] ?? 0 })),
    };
  }, [summary]);

  const incidentRows = useMemo(() => {
    const updatingIdsSet = new Set(updatingIds);

    return incidents.map((incident) => ({
      incident,
      isUpdating: updatingIdsSet.has(incident.id),
      nextOptions: nextStatusOptions[incident.status] ?? [],
      formattedUpdatedAt: dateTimeFormatter.format(new Date(incident.updated_at)),
    }));
  }, [incidents, updatingIds, dateTimeFormatter]);

  async function submitIncident(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(null);
    setFieldErrors({});

    const payload = {
      title: formState.title.trim(),
      description: formState.description.trim(),
      category: formState.category,
      origin: formState.origin,
      branch: formState.branch,
    };

    try {
      const response = await authFetch("/api/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const field = data && typeof data === "object" ? (data as ApiErrorPayload).field : undefined;
        if (field) {
          setFieldErrors({ [field]: getFieldErrorMessage(data, field) || "Invalid value." });
        } else {
          setSubmitError(getGeneralErrorMessage(data, "The API rejected the incident."));
        }
        return;
      }

      setFormState(initialFormState);
      setSubmitSuccess("Incident logged.");
      await refreshIncidents();
      await refreshSummary();
    } catch {
      setSubmitError("Could not log the incident.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function updateIncidentStatus(incident: IncidentRecord, nextStatus: string) {
    const previousStatus = incident.status;
    setUpdatingIds((current) => [...current, incident.id]);
    setIncidents((current) => current.map((item) => (item.id === incident.id ? { ...item, status: nextStatus as IncidentStatus } : item)));
    setListError(null);

    try {
      const response = await authFetch(`/api/incidents/${incident.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setIncidents((current) => current.map((item) => (item.id === incident.id ? { ...item, status: previousStatus } : item)));
        setListError(getGeneralErrorMessage(data, "Could not update the incident status."));
        return;
      }

      const updatedIncident = data as IncidentRecord;
      setIncidents((current) => current.map((item) => (item.id === incident.id ? updatedIncident : item)));
      await refreshSummary();
    } catch {
      setIncidents((current) => current.map((item) => (item.id === incident.id ? { ...item, status: previousStatus } : item)));
      setListError("Could not reach the API to update the status.");
    } finally {
      setUpdatingIds((current) => current.filter((id) => id !== incident.id));
    }
  }

  const countByStatus = (key: string) => summaryRows?.status.find((row) => row.key === key)?.count ?? 0;

  return (
    <div className="suppliers-layout">
      <section className="card suppliers-toolbar-card">
        <div className="section-header-row">
          <div>
            <h3 className="panel-title">{t("Filters")}</h3>
            <p className="section-caption">{t("The list updates as you change status, source or site.")}</p>
          </div>
        </div>

        <div className="suppliers-filters-grid filters-grid-3">
          <label className="field-block">
            <span>{t("Status")}</span>
            <select value={selectedStatus} onChange={(event) => setSelectedStatus(event.target.value)}>
              <option value="">{t("All")}</option>
              {statusOptions.map((status) => (
                <option key={status} value={status}>{t(statusLabels[status])}</option>
              ))}
            </select>
          </label>

          <label className="field-block">
            <span>{t("Source")}</span>
            <select value={selectedOrigin} onChange={(event) => setSelectedOrigin(event.target.value)}>
              <option value="">{t("All")}</option>
              {originOptions.map((origin) => (
                <option key={origin} value={origin}>{t(originLabels[origin])}</option>
              ))}
            </select>
          </label>

          <label className="field-block">
            <span>{t("Site")}</span>
            <select value={selectedBranch} onChange={(event) => setSelectedBranch(event.target.value)}>
              <option value="">{t("All")}</option>
              {branchOptions.map((branch) => (
                <option key={branch} value={branch}>{t(branchLabels[branch])}</option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {/* Metricas plegadas por defecto: el titular resume lo urgente y el
          detalle se abre solo cuando hace falta. */}
      <details className="card collapsible-card">
        <summary>
          <span className="collapsible-heading">
            <span className="panel-title">{t("Incident summary")}</span>
            {summaryRows ? (
              <span className="collapsible-headline">
                <span className="status-badge status-badge-open">{countByStatus("open")}{" "}{t("open")}</span>
                <span className="status-badge status-badge-in-progress">{countByStatus("in_progress")}{" "}{t("in progress")}</span>
              </span>
            ) : null}
          </span>
        </summary>

        {isSummaryLoading ? <p className="empty-state-inline">{t("Loading metrics...")}</p> : null}
        {!isSummaryLoading && summaryError ? (
          <p className="feedback-error">
            {t(summaryError)}{" "}
            <button type="button" className="secondary-button compact-button" onClick={() => void refreshSummary()}>
              {t("Retry")}
            </button>
          </p>
        ) : null}

        {!isSummaryLoading && summaryRows ? (
          <div className="suppliers-summary-strip summary-grid-4">
            <article className="supplier-stat-card">
              <span>{t("By status")}</span>
              <div className="category-chip-list">
                {summaryRows.status.map((row) => (
                  <span key={row.key} className="category-chip">{t(row.label)}: {row.count}</span>
                ))}
              </div>
            </article>
            <article className="supplier-stat-card">
              <span>{t("By category")}</span>
              <div className="category-chip-list">
                {summaryRows.category.map((row) => (
                  <span key={row.key} className="category-chip">{t(row.label)}: {row.count}</span>
                ))}
              </div>
            </article>
            <article className="supplier-stat-card">
              <span>{t("By source")}</span>
              <div className="category-chip-list">
                {summaryRows.origin.map((row) => (
                  <span key={row.key} className="category-chip">{t(row.label)}: {row.count}</span>
                ))}
              </div>
            </article>
            <article className="supplier-stat-card">
              <span>{t("By site")}</span>
              <div className="category-chip-list">
                {summaryRows.branch.map((row) => (
                  <span key={row.key} className="category-chip">{t(row.label)}: {row.count}</span>
                ))}
              </div>
            </article>
          </div>
        ) : null}
      </details>

      <section className="card suppliers-table-card">
        <div className="section-header-row">
          <div>
            <h3 className="panel-title">{t("Incidents")}</h3>
            <p className="section-caption">{t("Update the status directly from each row.")}</p>
          </div>
          <div className="summary-pill">{isListLoading ? t("Loading...") : t("{count} incidents", { count: totalVisible })}</div>
        </div>

        {listError ? (
          <p className="feedback-error">
            {t(listError)}{" "}
            <button type="button" className="secondary-button compact-button" onClick={() => void refreshIncidents()}>
              {t("Retry")}
            </button>
          </p>
        ) : null}

        <div className="suppliers-table-wrap">
          <table className="suppliers-table">
            <thead>
              <tr>
                <th>{t("Title")}</th>
                <th>{t("Category")}</th>
                <th>{t("Source")}</th>
                <th>{t("Site")}</th>
                <th>{t("Status")}</th>
                <th>{t("Updated")}</th>
                <th>{t("Actions")}</th>
              </tr>
            </thead>
            <tbody>
              {incidentRows.map(({ incident, isUpdating, nextOptions, formattedUpdatedAt }) => {

                return (
                  <tr key={incident.id}>
                    <td>
                      <div className="supplier-name-cell">
                        <strong>{incident.title}</strong>
                        <span>{incident.description}</span>
                      </div>
                    </td>
                    <td>{t(categoryLabels[incident.category] ?? incident.category)}</td>
                    <td>{t(originLabels[incident.origin] ?? incident.origin)}</td>
                    <td>{t(branchLabels[incident.branch] ?? incident.branch)}</td>
                    <td>
                      <span className={statusBadgeClass[incident.status]}>{t(statusLabels[incident.status])}</span>
                    </td>
                    <td>{formattedUpdatedAt}</td>
                    <td>
                      {nextOptions.length ? (
                        <select
                          value=""
                          disabled={isUpdating}
                          onChange={(event) => {
                            if (event.target.value) {
                              void updateIncidentStatus(incident, event.target.value);
                            }
                          }}
                        >
                          <option value="">{t("Change status...")}</option>
                          {nextOptions.map((option) => (
                            <option key={option} value={option}>{t(statusLabels[option])}</option>
                          ))}
                        </select>
                      ) : (
                        <span className="section-caption">{t("Final status")}</span>
                      )}
                    </td>
                  </tr>
                );
              })}

              {!isListLoading && !listError && !incidents.length ? (
                <tr>
                  <td colSpan={7}>
                    <div className="empty-state-inline">{t("No incidents match these filters.")}</div>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      <details className="card collapsible-card supplier-form-card">
        <summary>
          <span className="collapsible-heading">
            <span className="panel-title">{t("Log incident")}</span>
            <span className="section-caption">{t("New client, site or internal incident")}</span>
          </span>
        </summary>

        {submitError ? <p className="feedback-error">{t(submitError)}</p> : null}
        {submitSuccess ? <p className="feedback-success">{t(submitSuccess)}</p> : null}

        <form className="supplier-form-grid" onSubmit={(event) => void submitIncident(event)}>
          <label className="field-block field-block-wide">
            <span>{t("Title")}</span>
            <input
              type="text"
              value={formState.title}
              onChange={(event) => setFormState((current) => ({ ...current, title: event.target.value }))}
              required
            />
            {fieldErrors.title ? <span className="feedback-error">{t(fieldErrors.title)}</span> : null}
          </label>

          <label className="field-block field-block-wide">
            <span>{t("Description")}</span>
            <textarea
              rows={4}
              value={formState.description}
              onChange={(event) => setFormState((current) => ({ ...current, description: event.target.value }))}
              required
            />
            {fieldErrors.description ? <span className="feedback-error">{t(fieldErrors.description)}</span> : null}
          </label>

          <label className="field-block">
            <span>{t("Category")}</span>
            <select
              value={formState.category}
              onChange={(event) => setFormState((current) => ({ ...current, category: event.target.value }))}
            >
              {categoryOptions.map((category) => (
                <option key={category} value={category}>{t(categoryLabels[category])}</option>
              ))}
            </select>
            {fieldErrors.category ? <span className="feedback-error">{t(fieldErrors.category)}</span> : null}
          </label>

          <label className="field-block">
            <span>{t("Source")}</span>
            <select
              value={formState.origin}
              onChange={(event) => setFormState((current) => ({ ...current, origin: event.target.value as FormState["origin"] }))}
            >
              {originOptions.map((origin) => (
                <option key={origin} value={origin}>{t(originLabels[origin])}</option>
              ))}
            </select>
            {fieldErrors.origin ? <span className="feedback-error">{t(fieldErrors.origin)}</span> : null}
          </label>

          <label className={formState.origin === "branch" ? "field-block field-block-wide field-block-highlight" : "field-block field-block-wide"}>
            <span>{t("Site")}{" "}{formState.origin === "branch" ? t("(reported from a specific site)") : ""}</span>
            <select
              value={formState.branch}
              onChange={(event) => setFormState((current) => ({ ...current, branch: event.target.value }))}
              required
            >
              {branchOptions.map((branch) => (
                <option key={branch} value={branch}>{t(branchLabels[branch])}</option>
              ))}
            </select>
            {fieldErrors.branch ? <span className="feedback-error">{t(fieldErrors.branch)}</span> : null}
          </label>

          <div className="supplier-form-actions field-block-wide">
            <button type="submit" className="primary-button" disabled={isSubmitting}>
              {isSubmitting ? t("Saving...") : t("Log incident")}
            </button>
          </div>
        </form>
      </details>
    </div>
  );
}
