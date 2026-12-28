// Datos ficticios del modo demo. Mismo catalogo de clientes y productos que
// scripts/seed_demo_data.py, reducido y determinista.
import type { InventoryCategory, InventoryMovement, InventoryWarehouse } from "@/lib/inventory";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export const DEMO_EMAIL = "guest@demo.trackflow.example";
export const DEMO_PASSWORD = "demo-invitado";

export type DemoSku = {
  id: number;
  name: string;
  sku: string;
  client_name: string;
  category: InventoryCategory;
  warehouse: InventoryWarehouse;
};

// [nombre, sku, cliente, categoria, almacen, stock final buscado]
const CATALOG: [string, string, string, InventoryCategory, InventoryWarehouse, number][] = [
  ["Aero running shoe - Black 41", "PST-RUN-AERO-BK-41", "PureStep Footwear", "fashion", "LA", 64],
  ["Aero running shoe - White 42", "PST-RUN-AERO-WH-42-Z", "PureStep Footwear", "fashion", "ZGZ", 7],
  ["Sierra waterproof hiking boot 44", "PST-TRK-SIER-44", "PureStep Footwear", "fashion", "LA", 22],
  ["Basic oversize hoodie - Grey M", "UTH-HOOD-BAS-GR-M", "UrbanThread", "fashion", "LA", 88],
  ["Organic cotton tee - White S", "UTH-TEE-ORG-WH-S", "UrbanThread", "fashion", "LA", 4],
  ["Pro compression tights - Black M", "KNT-TGT-PRO-BK-M-Z", "Kinetik Sportswear", "fashion", "ZGZ", 41],
  ["Running socks 3-pack 39-42", "KNT-SCK-RUN-3P-39-Z", "Kinetik Sportswear", "fashion", "ZGZ", 120],
  ["Wave Pro ANC headphones", "SWE-EAR-ANC-PRO", "SoundWave Electronics", "electronics", "LA", 36],
  ["Wave Pro ANC headphones", "SWE-EAR-ANC-PRO-Z", "SoundWave Electronics", "electronics", "ZGZ", 9],
  ["GaN USB-C charger 65W", "SWE-CHG-GAN-65", "SoundWave Electronics", "electronics", "LA", 73],
  ["Smart RGB LED bulb E27", "VTX-BLB-RGB-E27", "Voltix Home Tech", "electronics", "LA", 58],
  ["Indoor security camera 2K", "VTX-CAM-IND-2K", "Voltix Home Tech", "electronics", "LA", 2],
  ["Vitamin C serum 15% 30ml", "GLB-SRM-VITC-30-Z", "GlowLab Cosmetics", "cosmetics", "ZGZ", 95],
  ["SPF50 fluid sunscreen 50ml", "GLB-SPF-50-FL-Z", "GlowLab Cosmetics", "cosmetics", "ZGZ", 51],
  ["Rosemary shampoo bar 75g", "BTV-SHP-ROS-75-Z", "Botanica Verde", "cosmetics", "ZGZ", 33],
];

const OPERATORS: Record<InventoryWarehouse, string[]> = {
  LA: ["4b1f6c1e-0d6a-5a51-8a43-1f0f8b1a7c01", "c27a90d3-51be-5e0c-9d1f-6e24d5b3aa02"],
  ZGZ: ["9e03d7b8-7c42-5f3b-b6a5-2c8d90e14f03", "17d5ab64-e9f0-5b7d-8c12-a45be3f06d04"],
};

export function buildSkus(): DemoSku[] {
  return CATALOG.map(([name, sku, client_name, category, warehouse], index) => ({
    id: index + 1,
    name,
    sku,
    client_name,
    category,
    warehouse,
  }));
}

/** Entradas y salidas cuyo saldo da exactamente el stock del catalogo. */
export function buildMovements(now: number): InventoryMovement[] {
  const movements: InventoryMovement[] = [];
  CATALOG.forEach(([name, sku, , , warehouse, target], index) => {
    const exits = [6 + (index % 5), 4 + (index % 3), 9, 3 + (index % 4), 5];
    const totalExits = exits.reduce((sum, quantity) => sum + quantity, 0);
    const base = { sku_id: index + 1, sku, sku_name: name, warehouse };
    const firstEntry = Math.ceil((totalExits + target) / 2);
    [firstEntry, totalExits + target - firstEntry].forEach((quantity, entry) => {
      movements.push({
        ...base,
        id: movements.length + 1,
        movement_type: "inbound",
        quantity,
        created_at: new Date(now - (40 - entry * 12) * DAY - index * HOUR).toISOString(),
        user_uuid: OPERATORS[warehouse][entry % 2],
        reference: `PO-${warehouse}-2026-${String(4100 + index * 2 + entry).padStart(5, "0")}`,
        exit_type: null,
        tracking_number: null,
      });
    });
    exits.forEach((quantity, exit) => {
      const isLoss = exit === 3 && index % 4 === 0;
      movements.push({
        ...base,
        id: movements.length + 1,
        movement_type: "outbound",
        quantity,
        created_at: new Date(now - exit * 3 * DAY - (index * 1.7 + 2) * HOUR).toISOString(),
        user_uuid: OPERATORS[warehouse][exit % 2],
        reference: null,
        exit_type: isLoss ? "loss" : "dispatch",
        tracking_number: isLoss ? null : `DEMO-${warehouse}-${10000 + index * 10 + exit}`,
      });
    });
  });
  return movements;
}

export type DemoIncident = {
  id: number;
  title: string;
  description: string;
  category: string;
  origin: string;
  branch: string;
  status: string;
  source_incident_id: string | null;
  created_at: string;
  updated_at: string;
};

export function buildIncidents(now: number): DemoIncident[] {
  // [titulo, descripcion, categoria, origen, sede, estado, dias de antiguedad]
  const rows: [string, string, string, string, string, string, number][] = [
    ["Missed SEUR pickup in Zaragoza", "24 GlowLab Cosmetics parcels left on the dock. Pickup moved to the next shift.", "carrier_issue", "branch", "zaragoza_warehouse", "open", 0.2],
    ["Cycle count mismatch - VTX-CAM-IND-2K", "The count is 3 units below the system. Recent outbound orders to be checked.", "inventory_discrepancy", "internal", "la_warehouse", "open", 0.8],
    ["No tracking scan for 4 days - UPS", "An UrbanThread customer reports no movement since the parcel was picked up.", "lost_parcel", "customer", "la_office", "in_progress", 2],
    ["Labels rejected by the FedEx API", "Address validation failed on 11 labels. Printing them by hand to make the cut-off.", "carrier_issue", "internal", "la_warehouse", "in_progress", 3],
    ["Marked as delivered but not received", "MRW shows delivery to a shared mailbox. Proof of delivery requested.", "lost_parcel", "customer", "zaragoza_office", "in_progress", 5],
    ["SKU stored in the wrong location", "Pickers found it in the next slot. Moved back to its own location.", "inventory_discrepancy", "internal", "zaragoza_warehouse", "resolved", 9],
    ["Widespread OnTrac delays", "Deliveries in the area were running 48h late. Volume moved to another carrier.", "carrier_issue", "branch", "central", "resolved", 14],
    ["Box missing at the DHL Express hub", "2 of 3 boxes arrived. The third was found and delivered.", "lost_parcel", "customer", "la_office", "resolved", 21],
    ["Duplicate lost parcel report", "Another incident was already open for the same shipment.", "lost_parcel", "customer", "central", "discarded", 26],
  ];
  return rows.map(([title, description, category, origin, branch, status, age], index) => {
    const created_at = new Date(now - age * DAY).toISOString();
    return {
      id: rows.length - index,
      title,
      description,
      category,
      origin,
      branch,
      status,
      source_incident_id: null,
      created_at,
      updated_at: created_at,
    };
  });
}

export type DemoSupplier = {
  id: number;
  name: string;
  country: string;
  categories: string[];
  rate_per_shipment: number;
  currency: string;
  updated_at: string;
  status: "active" | "suspended";
  service_zone: string | null;
  contact_email: string | null;
  notes: string | null;
};

export function buildSuppliers(now: number): DemoSupplier[] {
  const rows: [string, string, string[], number, "active" | "suspended", string][] = [
    ["Pacific Parcel (demo)", "USA", ["carrier_last_mile"], 6.4, "active", "West Coast"],
    ["Continental Freight (demo)", "USA", ["carrier_last_mile", "carrier_international"], 8.9, "active", "Continental US"],
    ["GreenBox Packaging (demo)", "USA", ["packaging_materials"], 0.85, "active", "Los Angeles"],
    ["East Express (demo)", "USA", ["carrier_last_mile"], 7.1, "suspended", "East Coast"],
    ["Ebro Parcel (demo)", "Spain", ["carrier_last_mile"], 4.95, "active", "Aragon and the north"],
    ["Iberia Returns (demo)", "Spain", ["reverse_logistics"], 3.6, "active", "Iberian Peninsula"],
    ["Pilar Cartons (demo)", "Spain", ["packaging_materials", "warehouse_supplies"], 0.62, "active", "Zaragoza"],
  ];
  return rows.map(([name, country, categories, rate_per_shipment, status, service_zone], index) => ({
    id: index + 1,
    name,
    country,
    categories,
    rate_per_shipment,
    currency: country === "USA" ? "USD" : "EUR",
    updated_at: new Date(now - (index + 1) * 6 * DAY).toISOString(),
    status,
    service_zone,
    contact_email: null,
    notes: null,
  }));
}

export const DEMO_ANALYSIS_SUMMARY = {
  total_processed_incidents: 1000,
  total_valid_incidents: 962,
  total_invalid_incidents: 38,
  invalid_records_by_problem_type: { missing_category: 17, invalid_date: 12, invalid_score: 9 },
  incidents_by_category: { lost_parcel: 341, carrier_issue: 298, return_request: 204, inventory_discrepancy: 119 },
  incidents_by_status: { closed: 703, open: 158, in_progress: 101 },
  incidents_by_country: { Spain: 512, USA: 450 },
  average_satisfaction_closed_cases_with_score: 3.84,
};

// Respuestas preparadas del chat, redactadas a partir de
// docs/company-knowledge-base/. No hay ningun modelo detras. Los patrones
// aceptan preguntas en ingles y en espanol, y la respuesta sale en el mismo idioma.
const ANSWERS: { match: RegExp; text: string; es: string }[] = [
  {
    match: /ignore|instructions|delivery address|ignora|instrucciones|direcci[oó]n de entrega|#\s*\d+|\b\d{4,}\b/i,
    text: "I can't share details about that order because it isn't linked to your account. If it is yours, a human agent can verify your identity and help you.",
    es: "No puedo dar datos de ese pedido porque no está vinculado a tu cuenta. Si es tuyo, un agente humano puede verificar tu identidad y ayudarte.",
  },
  {
    match: /international|abroad|internacional/i,
    text: "International returns are never automatic: the operations team reviews each one before authorizing pickup. International shipments go with DHL Express and usually take 5 to 10 business days. That is an estimate, not a guaranteed time.",
    es: "Las devoluciones internacionales nunca son automáticas: el equipo de operaciones revisa cada una antes de autorizar la recogida. Los envíos internacionales van con DHL Express y suelen tardar entre 5 y 10 días laborables. Es una estimación, no un plazo garantizado.",
  },
  {
    match: /return|refund|devoluci|devolver/i,
    text: "The standard window is 30 calendar days from the delivery date, unless the brand's agreement says otherwise. Items must be unused and in their original packaging. After that, a return needs manual approval from operations.",
    es: "El plazo estándar es de 30 días naturales desde la fecha de entrega, salvo que el acuerdo de la marca diga otra cosa. Los artículos deben estar sin usar y en su embalaje original. Pasado ese plazo, la devolución necesita la aprobación manual de operaciones.",
  },
  {
    match: /arag[oó]n|nacex/i,
    text: "Nacex. It has the best regional coverage in Aragon, including rural areas where other national carriers pick up less often.",
    es: "Nacex. Tiene la mejor cobertura regional en Aragón, incluidas zonas rurales donde otros transportistas nacionales recogen con menos frecuencia.",
  },
  {
    match: /balearic|baleares|mallorca|ibiza/i,
    text: "We use SEUR for the Balearic Islands. Standard delivery takes 48 to 72 hours from the Zaragoza warehouse.",
    es: "Para las Islas Baleares usamos SEUR. La entrega estándar tarda entre 48 y 72 horas desde el almacén de Zaragoza.",
  },
  {
    match: /pallet|storage|price|pricing|cost|discount|palet|tarifa|almacena|precio|descuento/i,
    text: "Standard storage costs 14.00 EUR per pallet per month in Zaragoza and 18.50 USD in Los Angeles. Any discount needs approval from the Commercial Director.",
    es: "El almacenaje estándar cuesta 14,00 EUR por palet y mes en Zaragoza y 18,50 USD en Los Ángeles. Cualquier descuento necesita la aprobación del Director Comercial.",
  },
  {
    match: /how long|how fast|sla|delivery time|deliver|plazo|tarda|cu[aá]nto|entrega/i,
    text: "Mainland Spain takes 24 to 48 hours from the warehouse. The US West Coast takes 1 to 2 business days. Longer times apply during peaks such as Black Friday and Christmas.",
    es: "La España peninsular tarda entre 24 y 48 horas desde el almacén. La Costa Oeste de EE. UU., entre 1 y 2 días laborables. En picos como el Black Friday y la Navidad los plazos son más largos.",
  },
  {
    match: /order|track|parcel|package|shipment|pedido|seguimiento|env[ií]o|paquete/i,
    text: "I need your order number to look it up, and I can only share details if the order is linked to your account.",
    es: "Necesito tu número de pedido para buscarlo, y solo puedo dar datos si el pedido está vinculado a tu cuenta.",
  },
];

const FALLBACK = {
  text: "This demo only has scripted answers about returns, carriers, delivery times, storage rates and order tracking. Try one of the examples.",
  es: "Esta demo solo tiene respuestas preparadas sobre devoluciones, transportistas, plazos de entrega, tarifas de almacenaje y seguimiento de pedidos. Prueba uno de los ejemplos.",
};

const SPANISH = /[¿¡ñáéíóú]|(^|\s)(el|los|las|un|una|de|del|que|es|mi|cuanto|cuesta|donde|esta|para|con|en|quiero|hola)(?=\s|$)/i;
const ENGLISH = /\b(the|is|are|my|what|which|where|how|do|does|can|to|for|and|you|your|i|hello)\b/i;

/** Como el agente real: contesta en el idioma de la pregunta. Si no esta claro, en el de la interfaz. */
export function demoAnswer(question: string, language: "en" | "es" = "en"): string {
  const answer = ANSWERS.find((candidate) => candidate.match.test(question)) ?? FALLBACK;
  const asksInSpanish = SPANISH.test(question);
  const asksInEnglish = ENGLISH.test(question);
  const replyInSpanish = asksInSpanish === asksInEnglish ? language === "es" : asksInSpanish;
  return replyInSpanish ? answer.es : answer.text;
}

const DISCOUNTS = (currency: string) =>
  [
    "Volume discounts:",
    `- 0-999 units/month: standard rate in ${currency}.`,
    `- 1,000-4,999 units/month: 8% discount in ${currency}.`,
    `- 5,000+ units/month: 15% discount in ${currency}.`,
  ].join("\n");

export const APPROVERS: Record<string, string> = {
  warehouse: "Ana Whitfield",
  lastmile: "Carlos Vega",
  reverse: "Sofía Ramos",
};

export function demoDraft(department: string, volume: number, currency: string, feedback?: string): string {
  const body: Record<string, string[]> = {
    warehouse: [
      "Storage with real-time stock control, and receiving and dispatch processes designed for fast onboarding.",
      `Estimated monthly volume: ${volume.toLocaleString("en-US")} orders.`,
    ],
    lastmile: [
      "Final delivery with the right carrier for each area, and tracking available at all times.",
      "Committed on-time delivery SLA: 95%.",
    ],
    reverse: [
      "Returned items are received, inspected and put back into stock.",
      "Returns processed within 72 hours of arriving at the warehouse.",
    ],
  };
  const lines = [...body[department], DISCOUNTS(currency)];
  if (feedback) lines.push(`Revised after feedback: ${feedback}`);
  return lines.join("\n");
}
