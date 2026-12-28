import type { Meta, StoryObj } from "@storybook/nextjs-vite";

const meta: Meta = { title: "Components" };
export default meta;

type ButtonArgs = { label: string; variant: "primary" | "secondary" | "danger"; compact: boolean; disabled: boolean };

const VARIANTS = {
  primary: "primary-button",
  secondary: "secondary-button",
  danger: "secondary-button danger-button",
};

export const Button: StoryObj<ButtonArgs> = {
  args: { label: "Upload RFP", variant: "primary", compact: false, disabled: false },
  argTypes: { variant: { control: "inline-radio", options: Object.keys(VARIANTS) } },
  render: ({ label, variant, compact, disabled }) => (
    <button
      type="button"
      className={`${VARIANTS[variant]}${compact ? " compact-button" : ""}`}
      disabled={disabled}
    >
      {label}
    </button>
  ),
};

type FieldArgs = { name: string; value: string; error: string; readOnly: boolean };

export const Field: StoryObj<FieldArgs> = {
  args: { name: "Quantity", value: "40", error: "", readOnly: false },
  render: ({ name, value, error, readOnly }) => (
    <label className="field-block" style={{ maxWidth: 320 }}>
      <span>{name}</span>
      <input key={value} type="text" defaultValue={value} readOnly={readOnly} />
      {error ? <span className="field-error">{error}</span> : null}
    </label>
  ),
};

const STATES = {
  Open: "status-badge-open",
  "In progress": "status-badge-in-progress",
  Resolved: "status-badge-resolved",
  Discarded: "status-badge-discarded",
  "Low stock": "status-badge-low-stock",
  "Healthy stock": "status-badge-healthy-stock",
};

export const StatusBadge: StoryObj<{ status: keyof typeof STATES }> = {
  args: { status: "Open" },
  argTypes: { status: { control: "select", options: Object.keys(STATES) } },
  render: ({ status }) => <span className={`status-badge ${STATES[status]}`}>{status}</span>,
};

export const MetricCard: StoryObj<{ title: string; value: string }> = {
  args: { title: "Low-stock SKUs", value: "4" },
  render: ({ title, value }) => (
    <div className="cards">
      <article className="card">
        <h2>{title}</h2>
        <div className="metric">{value}</div>
      </article>
    </div>
  ),
};

export const Notification: StoryObj<{ kind: "success" | "error"; label: string }> = {
  args: { kind: "success", label: "Outbound order logged." },
  argTypes: { kind: { control: "inline-radio", options: ["success", "error"] } },
  render: ({ kind, label }) => <p className={`feedback-${kind}`}>{label}</p>,
};
