"use client";

import { useT } from "@/i18n/language";
import { DEMO_MODE } from "@/demo/demo-mode";

/** Aviso permanente de la demo publica: que es simulado y que no se guarda. */
export function DemoBanner() {
  const t = useT();
  if (!DEMO_MODE) return null;
  return (
    <p className="demo-banner" role="note">
      <strong>Demo</strong>{" "}{t("Fictional data and scripted AI answers, no server. Changes are cleared on reload.")}
    </p>
  );
}
