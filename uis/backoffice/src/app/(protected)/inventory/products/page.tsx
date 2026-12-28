import { BackofficeShell } from "@/components/backoffice-shell";
import { InventoryProductsPanel } from "@/components/inventory-products-panel";

export default function InventoryProductsPage() {
  return (
    <BackofficeShell
      activeKey="inventory-products"
      title="Inventory · Products"
      subtitle="Check current stock and create inbound or outbound orders."
    >
      <InventoryProductsPanel />
    </BackofficeShell>
  );
}
