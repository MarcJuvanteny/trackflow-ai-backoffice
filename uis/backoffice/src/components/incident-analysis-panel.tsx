"use client";

import { ChangeEvent, DragEvent, useMemo, useState } from "react";

import { useT } from "@/i18n/language";
import { useAuth } from "@/lib/auth-context";

type AnalysisSummary = {
  total_processed_incidents: number;
  total_valid_incidents: number;
  total_invalid_incidents: number;
  invalid_records_by_problem_type: Record<string, number>;
  incidents_by_category: Record<string, number>;
  incidents_by_status: Record<string, number>;
  incidents_by_country: Record<string, number>;
  average_satisfaction_closed_cases_with_score: number | null;
};

type AnalysisTask = { status: string; result: AnalysisSummary | null };

const TASK_POLL_MS = 1000;
const TASK_TIMEOUT_MS = 120_000;

function formatEntries(record: Record<string, number>) {
  return Object.entries(record).sort((left, right) => right[1] - left[1]);
}

export function IncidentAnalysisPanel() {
  const t = useT();
  const { authFetch } = useAuth();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [summary, setSummary] = useState<AnalysisSummary | null>(null);
  const [taskId, setTaskId] = useState<string | null>(null);

  const invalidEntries = useMemo(
    () => formatEntries(summary?.invalid_records_by_problem_type || {}),
    [summary]
  );
  const categoryEntries = useMemo(
    () => formatEntries(summary?.incidents_by_category || {}),
    [summary]
  );
  const statusEntries = useMemo(
    () => formatEntries(summary?.incidents_by_status || {}),
    [summary]
  );

  function assignFile(file: File | null) {
    setSelectedFile(file);
    setErrorMessage(null);
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    assignFile(event.target.files?.[0] || null);
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragActive(false);
    assignFile(event.dataTransfer.files?.[0] || null);
  }

  // El analisis corre en un worker de Celery: la API responde 202 con un
  // task_id y el resumen se recoge en GET /tasks/{task_id}.
  async function waitForSummary(id: string): Promise<AnalysisSummary> {
    const deadline = Date.now() + TASK_TIMEOUT_MS;
    while (Date.now() < deadline) {
      const response = await authFetch(`/tasks/${id}`);
      if (!response.ok) throw new Error("Could not check the analysis status.");
      const task = (await response.json()) as AnalysisTask;
      if (task.status === "success" && task.result) return task.result;
      if (task.status === "failure") throw new Error("The analysis failed. Check the CSV format.");
      await new Promise((resolve) => setTimeout(resolve, TASK_POLL_MS));
    }
    throw new Error("The analysis is taking too long. Try again later.");
  }

  async function submitFile() {
    if (!selectedFile) {
      setErrorMessage("Select a CSV before running the analysis.");
      return;
    }

    const payload = new FormData();
    payload.append("file", selectedFile);

    setIsSubmitting(true);
    setErrorMessage(null);
    setSummary(null);
    setTaskId(null);

    try {
      const response = await authFetch("/api/incidents/analyze", {
        method: "POST",
        body: payload,
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setErrorMessage(data?.detail || "Could not analyze the file.");
        return;
      }

      const { task_id } = data as { task_id: string };
      setSummary(await waitForSummary(task_id));
      setTaskId(task_id);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Could not reach the incidents API.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function downloadResults() {
    if (!taskId) return;
    setIsExporting(true);
    setErrorMessage(null);

    try {
      const response = await authFetch(`/api/incidents/results/export?task_id=${encodeURIComponent(taskId)}`);

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setErrorMessage(data?.detail || "Could not download the result.");
        return;
      }

      const blob = await response.blob();
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = "results.csv";
      link.click();
      URL.revokeObjectURL(downloadUrl);
    } catch {
      setErrorMessage("Could not reach the API to download the result.");
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="analysis-grid">
      <section className="card analysis-intro-card">
        <div className="eyebrow">{t("Incident analysis")}</div>
        <h2 className="panel-title">{t("Upload a CSV and check quality and operations in one step")}</h2>
        <p className="analysis-copy">
          {t("Drop the helpdesk export or pick a CSV. You get an operational summary, the invalid records and the satisfaction score for closed cases.")}
        </p>

        <label
          className={dragActive ? "upload-dropzone drag-active" : "upload-dropzone"}
          onDragOver={(event) => {
            event.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={onDrop}
        >
          <input type="file" accept=".csv,text/csv" onChange={onFileChange} className="sr-only" />
          <span className="upload-kicker">{t("CSV file")}</span>
          <strong>{selectedFile ? selectedFile.name : t("Drop your CSV here")}</strong>
          <span>
            {selectedFile
              ? t("{size} KB ready to upload", { size: Math.max(1, Math.round(selectedFile.size / 1024)) })
              : t("or click to choose a file")}
          </span>
        </label>

        <div className="analysis-actions">
          <button type="button" className="primary-button" onClick={submitFile} disabled={isSubmitting}>
            {isSubmitting ? t("Analyzing...") : t("Analyze incidents")}
          </button>
          <button
            type="button"
            className={summary ? "secondary-button" : "secondary-button disabled"}
            aria-disabled={!summary}
            disabled={!summary || isExporting}
            onClick={() => void downloadResults()}
          >
            {isExporting ? t("Downloading...") : t("Download results as CSV")}
          </button>
        </div>

        {errorMessage ? <p className="feedback-error">{t(errorMessage)}</p> : null}
      </section>

      <section className="cards analysis-metrics">
        <article className="card metric-card">
          <h2>{t("Processed")}</h2>
          <div className="metric">{summary?.total_processed_incidents ?? "-"}</div>
        </article>
        <article className="card metric-card">
          <h2>{t("Valid")}</h2>
          <div className="metric">{summary?.total_valid_incidents ?? "-"}</div>
        </article>
        <article className="card metric-card">
          <h2>{t("Invalid")}</h2>
          <div className="metric">{summary?.total_invalid_incidents ?? "-"}</div>
        </article>
      </section>

      <section className="card analysis-summary-card">
        <div className="section-header-row">
          <div>
            <h3 className="panel-title">{t("Results summary")}</h3>
            <p className="section-caption">{t("Breakdown by category and status, plus satisfaction score.")}</p>
          </div>
          <div className="summary-pill">
            {t("Closed-case satisfaction:")}{" "}{summary?.average_satisfaction_closed_cases_with_score ?? t("N/A")}
          </div>
        </div>

        <div className="summary-columns">
          <div>
            <h4 className="table-title">{t("By category")}</h4>
            <ul className="summary-list">
              {categoryEntries.length ? categoryEntries.map(([label, value]) => (
                <li key={label}><span>{t(label)}</span><strong>{value}</strong></li>
              )) : <li><span>{t("No data")}</span><strong>-</strong></li>}
            </ul>
          </div>
          <div>
            <h4 className="table-title">{t("By status")}</h4>
            <ul className="summary-list">
              {statusEntries.length ? statusEntries.map(([label, value]) => (
                <li key={label}><span>{t(label)}</span><strong>{value}</strong></li>
              )) : <li><span>{t("No data")}</span><strong>-</strong></li>}
            </ul>
          </div>
        </div>
      </section>

      <section className="card analysis-invalid-card">
        <div className="section-header-row">
          <div>
            <h3 className="panel-title">{t("Invalid records")}</h3>
            <p className="section-caption">{t("How many records were rejected, by reason.")}</p>
          </div>
          <div className={summary?.total_invalid_incidents ? "badge-warn" : "badge-ok"}>
            {summary ? t("{count} invalid", { count: summary.total_invalid_incidents }) : t("Waiting for analysis")}
          </div>
        </div>

        <ul className="summary-list summary-list-compact">
          {invalidEntries.length ? invalidEntries.map(([label, value]) => (
            <li key={label}><span>{t(label)}</span><strong>{value}</strong></li>
          )) : <li><span>{t("No invalid records found")}</span><strong>0</strong></li>}
        </ul>
      </section>
    </div>
  );
}
