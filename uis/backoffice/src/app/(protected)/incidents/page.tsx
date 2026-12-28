import { BackofficeShell } from "@/components/backoffice-shell";
import { IncidentsManagementPanel } from "@/components/incidents-management-panel";

export default function IncidentsManagementPage() {
  return (
    <BackofficeShell
      activeKey="incidents-management"
      title="Incident management"
      subtitle="Filter, update and log operational incidents."
    >
      <IncidentsManagementPanel />
    </BackofficeShell>
  );
}
