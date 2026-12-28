import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import "./foundations.css";

const meta: Meta = { title: "Foundations", parameters: { layout: "fullscreen" } };
export default meta;

const FEATURES = [
  ["One inventory", "Stock from the Los Angeles and Zaragoza warehouses on a single screen."],
  ["Incidents in one place", "Every ticket has an owner site, a category and a status, from open to resolved."],
  ["Answers from company documents", "The assistant replies to questions about carriers, returns and policies."],
  ["Proposals a person approves", "AI drafts the reply to each RFP. Nothing goes out without human approval."],
];

export const Introduction: StoryObj = {
  render: () => (
    <main className="doc">
      <header className="doc-hero">
        <p>TrackFlow Backoffice</p>
        <h1>Two warehouses. One place to run them.</h1>
        <p>
          The internal app of TrackFlow, a fictional logistics company that stores, packs and ships orders for online
          brands in the United States and Spain.
        </p>
      </header>

      <div className="doc-columns">
        <section>
          <h2>The problem</h2>
          <p>
            Each warehouse works with its own system, so nobody sees all the stock. Shipments, returns and customer
            questions are handled by hand, one at a time.
          </p>
        </section>
        <section>
          <h2>Who it is for</h2>
          <p>
            Warehouse staff, logistics coordinators and customer service: people who need a quick, clear answer in the
            middle of a shift.
          </p>
        </section>
      </div>

      <h2>What it does</h2>
      <ul className="doc-features">
        {FEATURES.map(([title, text]) => (
          <li key={title}>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ul>
    </main>
  ),
};

const COLORS = [
  ["Ink", "--ink", "Text and headings"],
  ["Secondary text", "--muted", "Captions and hints"],
  ["Action", "--accent", "Main buttons and links"],
  ["Brand", "--brand-orange", "Logo and small accents, never text"],
  ["Background", "--background", "Behind every page"],
  ["Surface", "--surface", "Cards, tables and fields"],
  ["Success", "--ok", "Resolved, healthy stock"],
  ["Warning", "--warn", "Low stock, needs attention"],
];

const TYPE = [
  ["Page title", "Unified inventory", { fontFamily: "var(--font-space-grotesk)", fontWeight: 700, fontSize: "1.6rem" }, "Space Grotesk · Bold"],
  ["Figure", "1,248", { fontFamily: "var(--font-space-grotesk)", fontWeight: 700, fontSize: "1.55rem" }, "Space Grotesk · Bold"],
  ["Body", "Stock is counted separately for each warehouse.", { fontSize: "1rem" }, "DM Sans · Regular"],
  ["Label", "Tracking number", { fontWeight: 600, fontSize: "0.86rem" }, "DM Sans · Semibold"],
] as const;

export const ColorsAndTypography: StoryObj = {
  name: "Colors & typography",
  render: () => {
    // Se leen del CSS real de la app: esta pagina no copia ningun valor.
    const css = getComputedStyle(document.documentElement);
    return (
      <main className="doc">
        <h1>Colors &amp; typography</h1>

        <h2>Colors</h2>
        <ul className="doc-colors">
          {COLORS.map(([name, token, use]) => (
            <li key={token}>
              <i style={{ background: `var(${token})` }} />
              <div>
                <h3>{name}</h3>
                <code>{css.getPropertyValue(token).trim().toUpperCase()}</code>
                <p>{use}</p>
              </div>
            </li>
          ))}
        </ul>

        <h2>Typography</h2>
        <div className="doc-columns doc-fonts">
          <section className="doc-font" style={{ fontFamily: "var(--font-space-grotesk)" }}>
            <b>Aa</b>
            <div>
              <h3>Space Grotesk</h3>
              <p>Headings and figures</p>
            </div>
          </section>
          <section className="doc-font">
            <b>Aa</b>
            <div>
              <h3>DM Sans</h3>
              <p>Text, tables and forms</p>
            </div>
          </section>
        </div>
        <dl className="doc-type">
          {TYPE.map(([role, sample, style, font]) => (
            <div key={role}>
              <dt>{role}</dt>
              <dd style={style}>{sample}</dd>
              <dd>{font}</dd>
            </div>
          ))}
        </dl>
      </main>
    );
  },
};
