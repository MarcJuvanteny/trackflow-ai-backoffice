"use client";

import { useLocale, useT } from "@/i18n/language";
import { BackofficeShell } from "@/components/backoffice-shell";
import { getHito2DashboardResult } from "@/lib/hito2";

const categoryLabels: Record<string, string> = {
  fashion: "Fashion",
  electronics: "Electronics",
  cosmetics: "Cosmetics",
  home: "Home",
  other: "Other",
};

export default function Home() {
  const t = useT();
  const locale = useLocale();
  const result = getHito2DashboardResult();

  const validations = [
    { label: "Products", ok: result.validationSummary.productsValid },
    { label: "Shipment", ok: result.validationSummary.shipmentValid },
    { label: "Carriers", ok: result.validationSummary.carriersValid },
  ];

  return (
    <BackofficeShell
      activeKey="summary"
      title="Overview"
      subtitle="The state of the operation at a glance."
    >
      <div className="cards">
        <article className="card">
          <h2>{t("Inventory value")}</h2>
          <div className="metric">${result.inventoryValueUSD.toLocaleString(locale)}</div>
        </article>

        <article className="card">
          <h2>{t("Low-stock SKUs")}</h2>
          <div className="metric">{result.lowStockSkus.length}</div>
        </article>

        <article className="card">
          <h2>{t("Recommended carrier")}</h2>
          <div className="metric">
            {result.recommendedCarrier ? result.recommendedCarrier.name : t("No match")}
          </div>
        </article>
      </div>

      <div className="home-detail-grid">
        <article className="card">
          <h3 className="panel-title">{t("Shipping recommendation")}</h3>
          <p>
            {t("Best option:")}{" "}<strong>{result.recommendedCarrier?.name || t("N/A")}</strong>{" "}{t("· Score")}{" "}
            {result.recommendedCarrier?.score ?? 0}{" "}{t("· Estimated cost")} ${result.recommendedCarrier?.costUSD ?? 0}
          </p>
          <div className="category-chip-list home-category-chips">
            {Object.entries(result.categoryCount as Record<string, number>).map(([category, count]) => (
              <span key={category} className="category-chip">
                {t(categoryLabels[category.toLowerCase()] ?? category)}: {count.toLocaleString(locale)}
              </span>
            ))}
          </div>
        </article>

        <article className="card">
          <h3 className="panel-title">{t("Data validation")}</h3>
          <div className="category-chip-list">
            {validations.map((item) => (
              <span key={item.label} className={item.ok ? "badge-ok" : "badge-warn"}>
                {t(item.label)}: {item.ok ? "OK" : t("Error")}
              </span>
            ))}
          </div>
        </article>
      </div>
    </BackofficeShell>
  );
}
