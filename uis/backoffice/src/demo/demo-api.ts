// Backend simulado en el navegador para la demo publica y para Storybook.
//
// Sustituye `fetch`, `WebSocket` y `sendBeacon` SOLO para las URLs de
// incidents-api, knowledge-api y telemetria; el resto pasa intacto. Los datos
// viven en memoria: recargar la pagina los reinicia. No hay servidor, claves
// ni llamadas a modelos de IA.
import { getLanguage } from "@/i18n/language";
import { API_BASE_URL } from "@/lib/auth";
import type { InventoryMovement } from "@/lib/inventory";
import { KNOWLEDGE_API_URL } from "@/lib/knowledge";

import {
  APPROVERS,
  buildIncidents,
  buildMovements,
  buildSkus,
  buildSuppliers,
  DEMO_ANALYSIS_SUMMARY,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  demoAnswer,
  demoDraft,
} from "./demo-data";
import { toSpanish } from "./demo-es";

const SERVICE_BY_DEPARTMENT: Record<string, string> = {
  warehouse: "warehousing",
  lastmile: "last_mile",
  reverse: "reverse_logistics",
};

type Body = Record<string, unknown>;

type DemoTicket = {
  id: number;
  status: string;
  client: string;
  country: string;
  volume: number;
  departments: string[];
  approved: string[];
  drafts: Record<string, string>;
  iterations: Record<string, number>;
  created_at: string;
  /** Momento en que termina el paso en segundo plano simulado. */
  readyAt?: number;
};

const USER_UUID = "00000000-0000-4000-8000-00000000de30";
const INCIDENT_TRANSITIONS: Record<string, string[]> = {
  open: ["in_progress", "discarded"],
  in_progress: ["resolved", "discarded"],
};

function createState() {
  const now = Date.now();
  const ticket = (
    id: number,
    status: string,
    client: string,
    country: string,
    volume: number,
    departments: string[],
    approved: string[],
    ageHours: number
  ): DemoTicket => {
    const currency = country === "Spain" ? "EUR" : "USD";
    const hasDraft = status !== "analisis_completo";
    return {
      id,
      status,
      client,
      country,
      volume,
      departments,
      approved,
      drafts: hasDraft ? Object.fromEntries(departments.map((d) => [d, demoDraft(d, volume, currency)])) : {},
      iterations: {},
      created_at: new Date(now - ageHours * 3_600_000).toISOString(),
    };
  };
  return {
    profile: { name: "Guest", phone: null as string | null, address: null as string | null },
    skus: buildSkus(),
    movements: buildMovements(now),
    incidents: buildIncidents(now),
    suppliers: buildSuppliers(now),
    tickets: [
      ticket(3, "analisis_completo", "Nordic Glow (demo)", "Spain", 1800, ["warehouse", "reverse"], [], 1),
      ticket(2, "esperando_aprobación", "Sample Fashion (demo)", "Spain", 4500, ["warehouse", "lastmile"], ["warehouse"], 6),
      ticket(1, "terminado", "Sunset Audio (demo)", "USA", 900, ["lastmile"], ["lastmile"], 50),
    ],
    tasks: new Map<string, number>(),
    chats: new Map<string, ChatMessage[]>(),
  };
}

type ChatMessage = {
  message_id: string;
  role: "user" | "assistant";
  text: string;
  status: "complete" | "streaming" | "interrupted";
  sequence: number;
};

let state: ReturnType<typeof createState>;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(getLanguage() === "es" ? toSpanish(data) : data), { status, headers: { "Content-Type": "application/json" } });
const fail = (status: number, detail: string) => json({ detail }, status);
const nextId = (rows: { id: number }[]) => rows.reduce((max, row) => Math.max(max, row.id), 0) + 1;

// Igual que en el backend: el stock no se guarda, se calcula.
function stockOf(skuId: number): number {
  return state.movements
    .filter((movement) => movement.sku_id === skuId)
    .reduce((sum, movement) => sum + (movement.movement_type === "inbound" ? 1 : -1) * movement.quantity, 0);
}

function productView(skuId: number) {
  const sku = state.skus.find((item) => item.id === skuId);
  return sku ? { ...sku, current_stock: stockOf(sku.id) } : null;
}

function addMovement(body: Body, type: "inbound" | "outbound"): Response {
  const product = productView(Number(body.sku_id));
  const quantity = Number(body.quantity);
  if (!product) return fail(404, "Product not found.");
  if (!Number.isInteger(quantity) || quantity <= 0) return fail(422, "Quantity must be a positive whole number.");
  if (type === "outbound") {
    if (quantity > product.current_stock) {
      return fail(400, `Not enough stock: ${product.current_stock} units available.`);
    }
    if (body.exit_type === "dispatch" && !body.tracking_number) {
      return fail(400, "A tracking number is required for dispatches.");
    }
  }
  const movement: InventoryMovement = {
    movement_type: type,
    id: nextId(state.movements),
    sku_id: product.id,
    sku: product.sku,
    sku_name: product.name,
    warehouse: product.warehouse,
    quantity,
    created_at: new Date().toISOString(),
    user_uuid: USER_UUID,
    reference: type === "inbound" ? String(body.reference ?? "") : null,
    exit_type: type === "outbound" ? (body.exit_type as InventoryMovement["exit_type"]) : null,
    tracking_number: type === "outbound" ? ((body.tracking_number as string | null) ?? null) : null,
  };
  state.movements.push(movement);
  return json(movement, 201);
}

const currencyOf = (ticket: DemoTicket) => (ticket.country === "Spain" ? "EUR" : "USD");

function ticketSummary(ticket: DemoTicket) {
  // Los pasos en segundo plano "terminan" cuando vence su plazo.
  if (ticket.readyAt && Date.now() >= ticket.readyAt) {
    ticket.readyAt = undefined;
    if (ticket.status === "analizando") ticket.status = "analisis_completo";
    else if (ticket.status === "generando_borrador") {
      for (const d of ticket.departments) ticket.drafts[d] = demoDraft(d, ticket.volume, currencyOf(ticket));
      ticket.status = "en_evaluación";
    }
  }
  return {
    id: ticket.id,
    status: ticket.status,
    discard_reason: null,
    created_at: ticket.created_at,
    updated_at: ticket.created_at,
  };
}

function ticketDetail(ticket: DemoTicket) {
  const summary = ticketSummary(ticket);
  const analyzed = ticket.status !== "analizando";
  return {
    ticket: summary,
    metadata: analyzed
      ? {
          client_name: ticket.client,
          client_country: ticket.country,
          services_requested: ticket.departments.map((id) => SERVICE_BY_DEPARTMENT[id] ?? id),
          monthly_volume: ticket.volume,
          deadline: null,
          budget_range: null,
          departments_needed: ticket.departments,
        }
      : null,
    sections: analyzed
      ? ticket.departments.map((department_id) => ({
          department_id,
          key_aspects: { monthly_volume: ticket.volume, client_country: ticket.country },
          draft_content: ticket.drafts[department_id] ?? null,
          evaluation_results: ticket.drafts[department_id] ? { overall_pass: true } : null,
          approval_status: ticket.approved.includes(department_id)
            ? "approved"
            : ticket.status === "esperando_aprobación"
              ? "pending"
              : null,
          approver: ticket.drafts[department_id] ? APPROVERS[department_id] : null,
          approved_at: null,
        }))
      : [],
    final_document: finalDocument(ticket),
  };
}

function finalDocument(ticket: DemoTicket) {
  if (ticket.status !== "terminado") return null;
  return {
    ticket_id: ticket.id,
    sections: ticket.drafts,
    currency: currencyOf(ticket),
    generated_at: new Date().toISOString(),
  };
}

function approvalRound(ticket: DemoTicket) {
  return {
    ticket_id: ticket.id,
    status: ticket.status,
    pending_approvals:
      ticket.status === "esperando_aprobación"
        ? ticket.departments
            .filter((d) => !ticket.approved.includes(d))
            .map((d) => ({
              ticket_id: ticket.id,
              department_id: d,
              approver: APPROVERS[d],
              draft_content: ticket.drafts[d],
              evaluation_results: { overall_pass: true },
              iteration: ticket.iterations[d] ?? 0,
              interrupt_id: `demo-${ticket.id}-${d}-${ticket.iterations[d] ?? 0}`,
            }))
        : [],
    final_document: finalDocument(ticket),
  };
}

/** Stream SSE abierto; a los 15 s anuncia una RFP nueva, una sola vez. */
let arrivalAnnounced = false;
function rfpEvents(signal?: AbortSignal | null): Response {
  const encoder = new TextEncoder();
  let arrival: ReturnType<typeof setTimeout>;
  let keepAlive: ReturnType<typeof setInterval>;
  const cleanup = () => {
    clearTimeout(arrival);
    clearInterval(keepAlive);
  };
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const push = (text: string) => controller.enqueue(encoder.encode(text));
      push(": conectado\n\n");
      keepAlive = setInterval(() => push(": keep-alive\n\n"), 15_000);
      arrival = setTimeout(() => {
        if (arrivalAnnounced) return;
        arrivalAnnounced = true;
        const ticket: DemoTicket = {
          id: nextId(state.tickets),
          status: "analisis_completo",
          client: "Kettle & Co (demo)",
          country: "USA",
          volume: 2600,
          departments: ["warehouse", "lastmile"],
          approved: [],
          drafts: {},
          iterations: {},
          created_at: new Date().toISOString(),
        };
        state.tickets.unshift(ticket);
        const data = {
          ticket_id: ticket.id,
          rfp_id: ticket.id,
          client_name: ticket.client,
          client_country: ticket.country,
          services_requested: ticket.departments.map((id) => SERVICE_BY_DEPARTMENT[id] ?? id),
          status: ticket.status,
          created_at: ticket.created_at,
        };
        push(`id: ${ticket.id}\nevent: rfp_ticket_created\ndata: ${JSON.stringify(data)}\n\n`);
      }, 15_000);
      signal?.addEventListener("abort", () => {
        cleanup();
        controller.error(new DOMException("Aborted", "AbortError"));
      });
    },
    cancel: cleanup,
  });
  return new Response(stream, { status: 200, headers: { "Content-Type": "text/event-stream" } });
}

function countBy<T>(rows: T[], key: (row: T) => string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const row of rows) counts[key(row)] = (counts[key(row)] ?? 0) + 1;
  return counts;
}

function handle(method: string, url: URL, path: string, init?: RequestInit): Response {
  const body: Body = typeof init?.body === "string" ? (JSON.parse(init.body) as Body) : {};
  const route = `${method} ${path}`;
  const params = url.searchParams;
  let match: RegExpMatchArray | null;

  switch (route) {
    case "POST /auth/login":
      return body.email === DEMO_EMAIL && body.password === DEMO_PASSWORD
        ? json({ access_token: "demo-token", token_type: "bearer", expires_in: 3600 })
        : fail(401, 'In this demo, use the "Continue as guest" button.');
    case "GET /auth/me":
      return json({ email: DEMO_EMAIL, role: "user", profile: state.profile });
    case "PUT /profiles/me":
      Object.assign(state.profile, body);
      return json(state.profile);
    case "GET /inventory/products":
      return json(state.skus.map((sku) => productView(sku.id)));
    case "POST /inventory/products": {
      if (state.skus.some((sku) => sku.sku === body.sku)) return fail(409, "A product with that SKU already exists.");
      const sku = { ...(body as Omit<(typeof state.skus)[number], "id">), id: nextId(state.skus) };
      state.skus.push(sku);
      return json(productView(sku.id), 201);
    }
    case "GET /inventory/orders":
      return json(state.movements);
    case "POST /inventory/orders/inbound":
      return addMovement(body, "inbound");
    case "POST /inventory/orders/outbound":
      return addMovement(body, "outbound");
    case "GET /api/incidents/summary":
      return json({
        by_status: countBy(state.incidents, (row) => row.status),
        by_category: countBy(state.incidents, (row) => row.category),
        by_origin: countBy(state.incidents, (row) => row.origin),
        by_branch: countBy(state.incidents, (row) => row.branch),
      });
    case "GET /api/incidents":
      return json(
        state.incidents.filter((row) =>
          (["status", "origin", "branch"] as const).every((key) => !params.get(key) || row[key] === params.get(key))
        )
      );
    case "POST /api/incidents": {
      const now = new Date().toISOString();
      const incident = {
        id: nextId(state.incidents),
        title: String(body.title),
        description: String(body.description),
        category: String(body.category),
        origin: String(body.origin),
        branch: String(body.branch),
        status: "open",
        source_incident_id: null,
        created_at: now,
        updated_at: now,
      };
      state.incidents.unshift(incident);
      return json(incident, 201);
    }
    case "POST /api/incidents/analyze": {
      const task_id = crypto.randomUUID();
      state.tasks.set(task_id, Date.now() + 1200);
      return json({ task_id }, 202);
    }
    case "GET /api/incidents/results/export": {
      const lines = ["metric,value"];
      for (const [key, value] of Object.entries(DEMO_ANALYSIS_SUMMARY)) {
        if (value !== null && typeof value === "object") {
          for (const [name, count] of Object.entries(value)) lines.push(`${key}.${name},${count}`);
        } else lines.push(`${key},${value}`);
      }
      return new Response(lines.join("\n"), { headers: { "Content-Type": "text/csv; charset=utf-8" } });
    }
    case "GET /suppliers":
      return json(
        state.suppliers.filter(
          (row) =>
            (!params.get("country") || row.country === params.get("country")) &&
            (!params.get("category") || row.categories.includes(params.get("category")!))
        )
      );
    case "POST /suppliers": {
      const supplier = {
        service_zone: null,
        contact_email: null,
        notes: null,
        ...(body as object),
        id: nextId(state.suppliers),
        updated_at: new Date().toISOString(),
      } as (typeof state.suppliers)[number];
      state.suppliers.push(supplier);
      return json(supplier, 201);
    }
    case "GET /rfp/tickets":
      return json(state.tickets.map(ticketSummary));
    case "GET /rfp/events":
      return rfpEvents(init?.signal);
    case "POST /rfp/tickets": {
      const ticket: DemoTicket = {
        id: nextId(state.tickets),
        status: "analizando",
        client: "Sample RFP (demo)",
        country: "Spain",
        volume: 3200,
        departments: ["warehouse", "lastmile", "reverse"],
        approved: [],
        drafts: {},
        iterations: {},
        created_at: new Date().toISOString(),
        readyAt: Date.now() + 3000,
      };
      state.tickets.unshift(ticket);
      return json({ ticket_id: ticket.id, status: ticket.status }, 202);
    }
  }

  if ((match = path.match(/^\/inventory\/products\/(\d+)$/)) && method === "GET") {
    const product = productView(Number(match[1]));
    return product ? json(product) : fail(404, "Product not found.");
  }
  if ((match = path.match(/^\/tasks\/([\w-]+)$/)) && method === "GET") {
    const readyAt = state.tasks.get(match[1]);
    const done = readyAt !== undefined && Date.now() >= readyAt;
    return json({ task_id: match[1], status: done ? "success" : "started", result: done ? DEMO_ANALYSIS_SUMMARY : null });
  }
  if ((match = path.match(/^\/api\/incidents\/(\d+)\/status$/)) && method === "PATCH") {
    const incident = state.incidents.find((row) => row.id === Number(match![1]));
    if (!incident) return fail(404, "Incident not found.");
    if (!INCIDENT_TRANSITIONS[incident.status]?.includes(String(body.status))) {
      return fail(400, "That status change is not allowed.");
    }
    incident.status = String(body.status);
    incident.updated_at = new Date().toISOString();
    return json(incident);
  }
  if ((match = path.match(/^\/suppliers\/(\d+)(?:\/(rate|status))?$/))) {
    const supplier = state.suppliers.find((row) => row.id === Number(match![1]));
    if (!supplier) return fail(404, "Supplier not found.");
    if (method === "DELETE") {
      state.suppliers = state.suppliers.filter((row) => row !== supplier);
      return json({ message: "Supplier deleted." });
    }
    if (method === "PATCH" && match[2] === "rate" && !(Number(body.rate_per_shipment) > 0)) {
      return fail(422, "The rate must be greater than zero.");
    }
    if (method === "PATCH") Object.assign(supplier, body, { updated_at: new Date().toISOString() });
    return json(supplier);
  }
  if ((match = path.match(/^\/rfp\/tickets\/(\d+)(\/.*)?$/))) {
    const ticket = state.tickets.find((row) => row.id === Number(match![1]));
    if (!ticket) return fail(404, "Ticket not found.");
    const action = match[2];
    if (!action && method === "GET") return json(ticketDetail(ticket));
    if (action === "/generate" && method === "POST") {
      ticket.status = "generando_borrador";
      ticket.readyAt = Date.now() + 2500;
      return json(ticketSummary(ticket), 202);
    }
    if (action === "/approval/start" && method === "POST") {
      if (ticket.status === "en_evaluación" || ticket.status === "needs_human_review") {
        ticket.status = "esperando_aprobación";
      }
      return json(approvalRound(ticket));
    }
    const department = action?.match(/^\/approval\/(\w+)$/)?.[1];
    if (department && method === "POST" && ticket.departments.includes(department)) {
      const reason = body.reason ? String(body.reason) : "";
      if (body.decision === "approve") {
        if (!ticket.approved.includes(department)) ticket.approved.push(department);
      } else {
        if (!reason) return fail(422, "A reason is required to reject or request changes.");
        ticket.iterations[department] = (ticket.iterations[department] ?? 0) + 1;
        ticket.drafts[department] = demoDraft(department, ticket.volume, currencyOf(ticket), reason);
      }
      if (ticket.departments.every((d) => ticket.approved.includes(d))) ticket.status = "terminado";
      return json(approvalRound(ticket));
    }
  }
  return fail(403, "This action is not available in the demo.");
}

class DemoChatSocket {
  readyState: number = 0;
  onmessage: ((event: { data: string }) => void) | null = null;
  onclose: ((event: { code: number }) => void) | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private active: ChatMessage | null = null;
  private messages: ChatMessage[];
  private sessionId: string;

  constructor(url: URL) {
    this.sessionId = url.searchParams.get("session_id") ?? "demo";
    this.messages = state.chats.get(this.sessionId) ?? [];
    state.chats.set(this.sessionId, this.messages);
    setTimeout(() => {
      if (this.readyState !== 0) return;
      this.readyState = 1;
      this.emit("session_snapshot", { status: "active", messages: this.messages.map((message) => ({ ...message })) });
    }, 150);
  }

  private emit(event: string, data: Body) {
    this.onmessage?.({ data: JSON.stringify({ event, data: { session_id: this.sessionId, ...data } }) });
  }

  private interrupt() {
    clearTimeout(this.timer);
    if (!this.active) return;
    this.active.status = "interrupted";
    this.emit("generation_interrupted", { message_id: this.active.message_id, status: "interrupted" });
    this.active = null;
  }

  send(raw: string) {
    const { event, data } = JSON.parse(raw) as { event: string; data: { text?: string; new_input?: string | null } };
    this.interrupt();
    const text = event === "user_message" ? data.text : data.new_input;
    if (!text) return;
    const question: ChatMessage = {
      message_id: crypto.randomUUID(),
      role: "user",
      text,
      status: "complete",
      sequence: -1,
    };
    this.messages.push(question);
    this.emit("user_message", { message_id: question.message_id, text });

    const tokens = demoAnswer(text, getLanguage()).match(/\S+\s*/g) ?? [];
    const answer: ChatMessage = {
      message_id: crypto.randomUUID(),
      role: "assistant",
      text: "",
      status: "streaming",
      sequence: -1,
    };
    const step = () => {
      if (answer.sequence === -1) {
        this.messages.push(answer);
        this.active = answer;
      }
      const sequence = answer.sequence + 1;
      if (sequence >= tokens.length) {
        answer.status = "complete";
        this.active = null;
        this.emit("generation_completed", { message_id: answer.message_id });
        return;
      }
      answer.sequence = sequence;
      answer.text += tokens[sequence];
      this.emit("token_chunk", { message_id: answer.message_id, token: tokens[sequence], sequence });
      this.timer = setTimeout(step, 45);
    };
    this.timer = setTimeout(step, 700);
  }

  close() {
    this.interrupt();
    this.readyState = 3;
  }
}

/** Reinicia los datos; Storybook lo llama antes de cada historia. */
export function resetDemoState() {
  state = createState();
}

let installed = false;

export function installDemoApi() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  resetDemoState();

  const bases = [API_BASE_URL, KNOWLEDGE_API_URL].map((base) =>
    new URL(base, window.location.href).href.replace(/\/$/, "")
  );
  const demoPath = (url: URL): string | null => {
    const base = bases.find((candidate) => url.href.startsWith(`${candidate}/`));
    return base ? url.href.slice(base.length).split(/[?#]/)[0] : null;
  };

  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input), window.location.href);
    if (url.pathname.endsWith("/telemetry/events")) return json({ accepted: 0 }, 202);
    const path = demoPath(url);
    if (path === null) return realFetch(input, init);
    await new Promise((resolve) => setTimeout(resolve, 120));
    if (path === "/chat/sessions") return json({ session_id: crypto.randomUUID() }, 201);
    return handle((init?.method ?? "GET").toUpperCase(), url, path, init);
  };

  // `construct` y no una clase nueva: Next.js y Storybook usan WebSocket para
  // recargar en caliente y deben recibir el de verdad.
  window.WebSocket = new Proxy(window.WebSocket, {
    construct(target, args: [string | URL, (string | string[])?]) {
      const url = new URL(String(args[0]), window.location.href);
      return url.pathname.endsWith("/chat/ws") ? new DemoChatSocket(url) : new target(...args);
    },
  });

  const realBeacon = navigator.sendBeacon?.bind(navigator);
  navigator.sendBeacon = (url, data) =>
    String(url).endsWith("/telemetry/events") ? true : (realBeacon?.(url, data) ?? false);
}
