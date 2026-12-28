import { installDemoApi } from "./demo-api";

/** Se fija al compilar (`npm run build:demo`); la app normal nunca la activa. */
export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "1";

if (process.env.NEXT_PUBLIC_DEMO_MODE === "1") installDemoApi();
