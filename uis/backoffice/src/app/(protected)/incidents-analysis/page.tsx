import { BackofficeShell } from "@/components/backoffice-shell";
import { IncidentAnalysisPanel } from "@/components/incident-analysis-panel";

export default function IncidentsAnalysisPage() {
  return (
    <BackofficeShell
      activeKey="incidents"
      title="Incident analysis"
      subtitle="Upload a CSV, run the analysis and download the latest summary."
    >
      <IncidentAnalysisPanel />
    </BackofficeShell>
  );
}
