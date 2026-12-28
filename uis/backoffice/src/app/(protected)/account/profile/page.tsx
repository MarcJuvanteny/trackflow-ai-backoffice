import { AccountProfilePanel } from "@/components/account-profile-panel";
import { BackofficeShell } from "@/components/backoffice-shell";

export default function AccountProfilePage() {
  return (
    <BackofficeShell
      activeKey="account"
      title="My account"
      subtitle="Check your email and update your contact details."
    >
      <AccountProfilePanel />
    </BackofficeShell>
  );
}
