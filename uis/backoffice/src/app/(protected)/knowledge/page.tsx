import { BackofficeShell } from "@/components/backoffice-shell";
import { KnowledgeQueryPanel } from "@/components/knowledge-query-panel";

export default function KnowledgePage() {
  return (
    <BackofficeShell
      activeKey="knowledge"
      title="Knowledge base"
      subtitle="Chat with the first-line agent about tracking, returns and common questions."
    >
      <KnowledgeQueryPanel />
    </BackofficeShell>
  );
}
