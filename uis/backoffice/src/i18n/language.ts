"use client";

import { useCallback, useSyncExternalStore } from "react";

import { es } from "./es";

export type Language = "en" | "es";
export type Translate = (text: string, values?: Record<string, string | number>) => string;

const STORAGE_KEY = "trackflow-language";
const listeners = new Set<() => void>();
// Respaldo si el navegador bloquea localStorage.
let fallback: Language = "en";

/** Ingles por defecto; espanol solo si la persona lo ha elegido. */
export function getLanguage(): Language {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "es" ? "es" : "en";
  } catch {
    return fallback;
  }
}

export function setLanguage(language: Language) {
  fallback = language;
  try {
    window.localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Sin almacenamiento, la eleccion dura hasta recargar.
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("storage", notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}

export function useLanguage(): Language {
  return useSyncExternalStore(subscribe, getLanguage, () => "en");
}

/**
 * El texto en ingles es la clave: si falta la traduccion, se ve el ingles.
 * `npm run check:i18n` avisa de las que falten.
 */
export function useT(): Translate {
  const language = useLanguage();
  return useCallback(
    (text, values) => {
      const translated = language === "es" ? (es[text] ?? text) : text;
      return values ? translated.replace(/\{(\w+)\}/g, (match, name) => String(values[name] ?? match)) : translated;
    },
    [language]
  );
}

/** Formato de fechas y numeros del idioma elegido. */
export function useLocale(): string {
  return useLanguage() === "es" ? "es-ES" : "en-US";
}
