import { BackofficeShell } from "@/components/backoffice-shell";
import { InventoryOutboundOrderPanel } from "@/components/inventory-outbound-order-panel";

export default function InventoryOutboundOrderPage() {
  return (
    <BackofficeShell
      activeKey="inventory-products"
      title="Inventory · Outbound order"
      subtitle="Log dispatches or stock losses."
    >
      <InventoryOutboundOrderPanel />
    </BackofficeShell>
  );
}
