import { BackofficeShell } from "@/components/backoffice-shell";
import { InventoryInboundOrderPanel } from "@/components/inventory-inbound-order-panel";

export default function InventoryInboundOrderPage() {
  return (
    <BackofficeShell
      activeKey="inventory-products"
      title="Inventory · Inbound order"
      subtitle="Log stock received at the warehouse."
    >
      <InventoryInboundOrderPanel />
    </BackofficeShell>
  );
}
