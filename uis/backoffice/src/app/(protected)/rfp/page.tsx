import { BackofficeShell } from "@/components/backoffice-shell";
import { RfpIntakePanel } from "@/components/rfp-intake-panel";

export default function RfpIntakePage() {
  return (
    <BackofficeShell
      activeKey="rfp"
      title="RFP intake"
      subtitle="Upload an RFP as a PDF to open a ticket and follow its analysis live."
    >
      <RfpIntakePanel />
    </BackofficeShell>
  );
}
