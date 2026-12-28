"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { SidebarBrand } from "@/components/brand-logo";
import { LanguageSwitch } from "@/components/language-switch";
import { DEMO_MODE } from "@/demo/demo-mode";
import { useLanguage, useT } from "@/i18n/language";
import { useAuth } from "@/lib/auth-context";

const navItems = [
  { href: "/", label: "Overview", key: "summary" },
  { href: "/inventory/products", label: "Inventory", key: "inventory-products" },
  { href: "/incidents-analysis", label: "Incident analysis", key: "incidents" },
  { href: "/incidents", label: "Incident management", key: "incidents-management" },
  { href: "/suppliers", label: "Suppliers", key: "suppliers" },
  { href: "/knowledge", label: "Knowledge base", key: "knowledge" },
  { href: "/rfp", label: "RFP intake", key: "rfp" },
  { href: "/account/profile", label: "My account", key: "account" },
];

type BackofficeShellProps = {
  activeKey: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
};

export function BackofficeShell({ activeKey, title, subtitle, children }: BackofficeShellProps) {
  const t = useT();
  const language = useLanguage();
  const { user, logout } = useAuth();
  const router = useRouter();

  function onLogout() {
    logout();
    router.replace("/login");
  }

  return (
    <div className="backoffice-shell">
      <aside className="sidebar" aria-label={t("Backoffice navigation")}>
        <SidebarBrand />
        <nav>
          {navItems.map((item) => {
            const isActive = item.key === activeKey;
            const className = isActive ? "sidebar-item active" : "sidebar-item";

            return (
              <Link key={item.key} href={item.href} className={className} aria-current={isActive ? "page" : undefined}>
                {t(item.label)}
              </Link>
            );
          })}
        </nav>
      </aside>

      <section className="content">
        <header className="topbar">
          <div className="topbar-row">
            <div>
              <h1>{t(title)}</h1>
              <p>{t(subtitle)}</p>
            </div>

            <div className="topbar-session">
              <LanguageSwitch />
              {user ? <span className="topbar-email">{user.email}</span> : null}
              <button type="button" className="secondary-button compact-button" onClick={onLogout}>
                {t("Sign out")}
              </button>
            </div>
          </div>
        </header>

        {/* En la demo, cambiar de idioma vuelve a pedir los datos ya traducidos. */}
        <main key={DEMO_MODE ? language : undefined} className="dashboard">{children}</main>
      </section>
    </div>
  );
}
