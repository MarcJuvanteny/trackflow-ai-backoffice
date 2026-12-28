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
          <h2>Inventory value</h2>
          <div className="metric">${result.inventoryValueUSD.toLocaleString("en-US")}</div>
        </article>

        <article className="card">
          <h2>Low-stock SKUs</h2>
          <div className="metric">{result.lowStockSkus.length}</div>
        </article>

        <article className="card">
          <h2>Recommended carrier</h2>
          <div className="metric">
            {result.recommendedCarrier ? result.recommendedCarrier.name : "No match"}
          </div>
        </article>
      </div>

      <div className="home-detail-grid">
        <article className="card">
          <h3 className="panel-title">Shipping recommendation</h3>
          <p>
            Best option: <strong>{result.recommendedCarrier?.name || "N/A"}</strong> · Score{" "}
            {result.recommendedCarrier?.score ?? 0} · Estimated cost ${result.recommendedCarrier?.costUSD ?? 0}
          </p>
          <div className="category-chip-list home-category-chips">
            {Object.entries(result.categoryCount as Record<string, number>).map(([category, count]) => (
              <span key={category} className="category-chip">
                {categoryLabels[category.toLowerCase()] ?? category}: {count.toLocaleString("en-US")}
              </span>
            ))}
          </div>
        </article>

        <article className="card">
          <h3 className="panel-title">Data validation</h3>
          <div className="category-chip-list">
            {validations.map((item) => (
              <span key={item.label} className={item.ok ? "badge-ok" : "badge-warn"}>
                {item.label}: {item.ok ? "OK" : "Error"}
              </span>
            ))}
          </div>
        </article>
      </div>
    </BackofficeShell>
  );
}
