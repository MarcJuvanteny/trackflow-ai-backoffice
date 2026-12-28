"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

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
        <div className="brand">
          {/* Mismo isotipo que el logo de uis/website. */}
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
              <rect x="0" y="0" width="48" height="48" fill="#d7dbe1" />
              <path d="M5 8.25H16.4V21.7H5Z" fill="#000b2a" />
              <path d="M34 8.25H43V21.7H30.7V39.75H17.1V25.5Z" fill="#000b2a" />
            </svg>
          </span>
          <span>
            Track<span className="brand-flow">Flow</span>
            <span className="brand-product">Backoffice</span>
          </span>
        </div>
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
