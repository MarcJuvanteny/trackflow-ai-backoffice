import { BackofficeShell } from "@/components/backoffice-shell";
import { ChangePasswordPanel } from "@/components/change-password-panel";

export default function ChangePasswordPage() {
  return (
    <BackofficeShell activeKey="account" title="Change password" subtitle="Update your account password.">
      <ChangePasswordPanel />
    </BackofficeShell>
  );
}
