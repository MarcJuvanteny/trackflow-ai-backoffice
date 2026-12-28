import { addons } from "storybook/manager-api";

// El panel inferior solo aporta algo en los componentes con controles.
addons.setConfig({
  layoutCustomisations: {
    showPanel: (state: { storyId?: string }) => state.storyId?.startsWith("components--") ?? false,
  },
});
