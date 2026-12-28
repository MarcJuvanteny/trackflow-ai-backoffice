"use client";

import { useEffect } from "react";

import { setLanguage, useLanguage, useT } from "@/i18n/language";

const OPTIONS = [
  { code: "en", short: "EN", name: "English" },
  { code: "es", short: "ES", name: "Español" },
] as const;

export function LanguageSwitch() {
  const language = useLanguage();
  const t = useT();

  // Los lectores de pantalla eligen la voz con el atributo lang.
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <div className="language-switch" role="group" aria-label={t("Language")}>
      {OPTIONS.map((option) => (
        <button
          key={option.code}
          type="button"
          lang={option.code}
          title={option.name}
          aria-label={`${option.short} · ${option.name}`}
          aria-pressed={language === option.code}
          onClick={() => setLanguage(option.code)}
        >
          {option.short}
        </button>
      ))}
    </div>
  );
}

/** Primera linea de las tarjetas de acceso: marca y selector de idioma. */
export function AuthCardHeader() {
  return (
    <div className="auth-card-header">
      <div className="eyebrow">TrackFlow Backoffice</div>
      <LanguageSwitch />
    </div>
  );
}
