import type { StorybookConfig } from "@storybook/nextjs-vite";

const config: StorybookConfig = {
  framework: "@storybook/nextjs-vite",
  stories: ["foundations", "ui-kit", "components", "screens"].map((name) => `../src/stories/${name}.stories.tsx`),
  storySorts: [{ order: ["Foundations", ["Introduction", "Colors & typography"], "UI Kit", "Components", "Screens"] }],
  staticDirs: ["../public"],
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  // Tutorial propio de Storybook, no aporta nada a quien visita la libreria.
  features: { sidebarOnboardingChecklist: false, menuOnboardingChecklist: false },
};

export default config;
