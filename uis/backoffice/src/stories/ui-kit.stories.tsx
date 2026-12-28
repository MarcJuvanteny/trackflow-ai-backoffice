import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { ReactNode } from "react";

import "./ui-kit.css";

const meta: Meta = { title: "UI Kit", parameters: { layout: "fullscreen" } };
export default meta;

const SWATCHES = [
  ["Action", "--accent"],
  ["Brand", "--brand-orange"],
  ["Ink", "--ink"],
  ["Success", "--ok"],
  ["Surface", "--background"],
];

function Section({ number, title, children }: { number: string; title: string; children: ReactNode }) {
  return (
    <section className="kit-section">
      <h2>
        {number}. {title.toUpperCase()}
      </h2>
      <div className="kit-body">{children}</div>
    </section>
  );
}

/** Isotipo de uis/website. `bare`: solo el simbolo, sin fondo ni margen. */
function Isotype({ bare = false }: { bare?: boolean }) {
  return (
    <svg viewBox={bare ? "5 8.25 38 31.5" : "0 0 48 48"} fill={bare ? "#000000" : "#000b2a"}>
      {bare ? null : <rect width="48" height="48" fill="#d7dbe1" />}
      <path d="M5 8.25H16.4V21.7H5Z" />
      <path d="M34 8.25H43V21.7H30.7V39.75H17.1V25.5Z" />
    </svg>
  );
}

function BrandMark() {
  return (
    <div className="brand">
      <span className="brand-mark" aria-hidden="true">
        <Isotype />
      </span>
      <span>
        Track<span className="brand-flow">Flow</span>
        <span className="brand-product">Backoffice</span>
      </span>
    </div>
  );
}

function UiKit() {
  return (
    <div className="kit">
      <header className="kit-header">
        <h1>
          <i aria-hidden="true">
            <Isotype bare />
          </i>
          <span>
            Track<b>Flow</b>
          </span>
        </h1>
        <p>BACKOFFICE UI KIT</p>
      </header>

      <div className="kit-grid">
        <Section number="01" title="Color palette">
          <div className="kit-swatches">
            {SWATCHES.map(([name, token]) => (
              <div key={token}>
                <i style={{ background: `var(${token})` }} />
                {name}
                {/* Se lee del CSS real para que la lamina no se desactualice. */}
                <code
                  ref={(node) => {
                    if (node) node.textContent = getComputedStyle(document.documentElement).getPropertyValue(token);
                  }}
                />
              </div>
            ))}
          </div>
        </Section>

        <Section number="02" title="Typography">
          <div className="kit-type">
            <b>Aa</b>
            <hr />
            <div>
              <p style={{ fontFamily: "var(--font-space-grotesk)", fontWeight: 700, fontSize: 20 }}>
                Space Grotesk
                <small>Headings and figures</small>
              </p>
              <p style={{ fontSize: 18 }}>
                DM Sans
                <small>Text, tables and forms</small>
              </p>
            </div>
          </div>
        </Section>

        <Section number="03" title="Buttons">
          <div className="kit-row">
            <button type="button" className="primary-button">Primary</button>
            <button type="button" className="secondary-button">Secondary</button>
            <button type="button" className="secondary-button danger-button">Danger</button>
          </div>
        </Section>

        <Section number="04" title="Form fields">
          <div className="supplier-form-grid">
            <label className="field-block">
              <span>Warehouse</span>
              <select defaultValue="ZGZ">
                <option value="ZGZ">Zaragoza</option>
                <option value="LA">Los Angeles</option>
              </select>
            </label>
            <label className="field-block">
              <span>Quantity</span>
              <input type="number" defaultValue={40} />
            </label>
          </div>
        </Section>

        <Section number="05" title="Status badges">
          <div className="kit-row">
            <span className="status-badge status-badge-open">Open</span>
            <span className="status-badge status-badge-in-progress">In progress</span>
            <span className="status-badge status-badge-resolved">Resolved</span>
            <span className="status-badge status-badge-discarded">Discarded</span>
          </div>
        </Section>

        <Section number="06" title="Notifications">
          <p className="feedback-success">Outbound order logged.</p>
          <p className="feedback-error">Not enough stock: 7 units available.</p>
        </Section>

        <Section number="07" title="Navigation">
          <div className="kit-nav">
            <BrandMark />
            <span className="sidebar-item active">Inventory</span>
            <span className="sidebar-item">Knowledge base</span>
            <span className="sidebar-item">RFP intake</span>
          </div>
        </Section>

        <Section number="08" title="Customer service agent">
          <div className="kit-chat">
            <div className="chat-message chat-message-user">Which carrier best covers rural Aragon?</div>
            <div className="chat-message chat-message-assistant">
              Nacex. It has the best regional coverage in Aragon, including rural areas.
            </div>
          </div>
        </Section>
      </div>

    </div>
  );
}

export const Sheet: StoryObj = { name: "Full sheet", render: () => <UiKit /> };
