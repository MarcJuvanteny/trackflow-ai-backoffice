import { BackofficeShell } from "@/components/backoffice-shell";
import { InventoryOrdersHistoryPanel } from "@/components/inventory-orders-history-panel";

export default function InventoryOrdersPage() {
  return (
    <BackofficeShell
      activeKey="inventory-products"
      title="Inventory · Order history"
      subtitle="Review every inbound and outbound movement. Read only."
    >
      <InventoryOrdersHistoryPanel />
    </BackofficeShell>
  );
}
