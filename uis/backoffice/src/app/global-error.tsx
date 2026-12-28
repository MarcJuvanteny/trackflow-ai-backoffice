"use client";

import { useEffect } from "react";

import { hashStack, parseBrowserInfo, track, truncateSafe } from "@/services/telemetry";
import "./globals.css";

export default function GlobalError({ error }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    const stack = error.stack ?? `${error.name}: ${error.message}`;
    track("frontend_error_captured", {
      error_name: truncateSafe(error.name, 128),
      error_message_safe: truncateSafe(error.message, 256),
      stack_hash: hashStack(stack),
      route: window.location.pathname,
      severity: "critical",
      handled: false,
      ...parseBrowserInfo(),
    });
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-full flex flex-col">
        <div className="auth-guard-loading">
          <p>A critical error occurred. Reload the page to continue.</p>
        </div>
      </body>
    </html>
  );
}
