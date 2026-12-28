import type { Preview } from "@storybook/nextjs-vite";
import { DM_Sans, Space_Grotesk } from "next/font/google";

import { installDemoApi, resetDemoState } from "../src/demo/demo-api";
import { setStoredToken } from "../src/lib/auth";
import { AuthProvider } from "../src/lib/auth-context";
import "../src/app/globals.css";

const dmSans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"] });
const spaceGrotesk = Space_Grotesk({ variable: "--font-space-grotesk", subsets: ["latin"] });

document.documentElement.classList.add(dmSans.variable, spaceGrotesk.variable);
document.documentElement.lang = "en";
// Siempre en claro, aunque el sistema del visitante este en oscuro.
document.documentElement.dataset.theme = "light";

// Las pantallas usan los componentes reales contra la API simulada de la demo.
installDemoApi();

const preview: Preview = {
  parameters: {
    layout: "padded",
    nextjs: { appDirectory: true },
  },
  beforeEach: () => {
    resetDemoState();
    window.localStorage.clear();
    setStoredToken("demo-token");
  },
  decorators: [
    (Story) => (
      <AuthProvider>
        <Story />
      </AuthProvider>
    ),
  ],
};

export default preview;
