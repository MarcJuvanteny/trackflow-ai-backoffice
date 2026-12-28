import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import KnowledgePage from "@/app/(protected)/knowledge/page";
import IncidentsPage from "@/app/(protected)/incidents/page";
import ProductsPage from "@/app/(protected)/inventory/products/page";
import RfpPage from "@/app/(protected)/rfp/page";

// Pantallas completas con los componentes reales y la API simulada.
const meta: Meta = { title: "Screens", parameters: { layout: "fullscreen" } };
export default meta;

export const Inventory: StoryObj = { render: () => <ProductsPage /> };
export const Incidents: StoryObj = { render: () => <IncidentsPage /> };
export const Agent: StoryObj = { name: "Customer service agent", render: () => <KnowledgePage /> };
export const Rfp: StoryObj = { name: "RFP proposals", render: () => <RfpPage /> };
