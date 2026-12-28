import { BackofficeShell } from "@/components/backoffice-shell";
import { SuppliersDirectoryPanel } from "@/components/suppliers-directory-panel";

export default function SuppliersPage() {
  return (
    <BackofficeShell
      activeKey="suppliers"
      title="Supplier directory"
      subtitle="Browse, filter and update suppliers in Los Angeles and Zaragoza."
    >
      <SuppliersDirectoryPanel />
    </BackofficeShell>
  );
}