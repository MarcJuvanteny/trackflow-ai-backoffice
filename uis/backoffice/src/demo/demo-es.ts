// Espanol de los datos y mensajes de la API simulada (solo demo).
const TEXTS: Record<string, string> = {

  // Productos
  "Aero running shoe - Black 41": "Zapatilla de running Aero - Negra 41",
  "Aero running shoe - White 42": "Zapatilla de running Aero - Blanca 42",
  "Sierra waterproof hiking boot 44": "Bota de montaña impermeable Sierra 44",
  "Basic oversize hoodie - Grey M": "Sudadera básica oversize - Gris M",
  "Organic cotton tee - White S": "Camiseta de algodón orgánico - Blanca S",
  "Pro compression tights - Black M": "Mallas de compresión Pro - Negras M",
  "Running socks 3-pack 39-42": "Pack de 3 calcetines de running 39-42",
  "Wave Pro ANC headphones": "Auriculares Wave Pro ANC",
  "GaN USB-C charger 65W": "Cargador USB-C GaN 65W",
  "Smart RGB LED bulb E27": "Bombilla LED RGB inteligente E27",
  "Indoor security camera 2K": "Cámara de seguridad interior 2K",
  "Vitamin C serum 15% 30ml": "Sérum de vitamina C 15% 30ml",
  "SPF50 fluid sunscreen 50ml": "Protector solar fluido SPF50 50ml",
  "Rosemary shampoo bar 75g": "Champú sólido de romero 75g",

  // Incidencias
  "Missed SEUR pickup in Zaragoza": "Recogida de SEUR no realizada en Zaragoza",
  "24 GlowLab Cosmetics parcels left on the dock. Pickup moved to the next shift.": "24 paquetes de GlowLab Cosmetics se quedaron en el muelle. La recogida pasa al turno siguiente.",
  "Cycle count mismatch - VTX-CAM-IND-2K": "Descuadre en el recuento - VTX-CAM-IND-2K",
  "The count is 3 units below the system. Recent outbound orders to be checked.": "El recuento da 3 unidades menos que el sistema. Hay que revisar las últimas salidas.",
  "No tracking scan for 4 days - UPS": "Sin lecturas de seguimiento en 4 días - UPS",
  "An UrbanThread customer reports no movement since the parcel was picked up.": "Un cliente de UrbanThread avisa de que el paquete no se mueve desde la recogida.",
  "Labels rejected by the FedEx API": "Etiquetas rechazadas por la API de FedEx",
  "Address validation failed on 11 labels. Printing them by hand to make the cut-off.": "La validación de la dirección falló en 11 etiquetas. Se imprimen a mano para llegar a la hora de corte.",
  "Marked as delivered but not received": "Marcado como entregado pero no recibido",
  "MRW shows delivery to a shared mailbox. Proof of delivery requested.": "MRW indica la entrega en un buzón compartido. Se ha pedido el justificante.",
  "SKU stored in the wrong location": "SKU guardado en la ubicación equivocada",
  "Pickers found it in the next slot. Moved back to its own location.": "Los preparadores lo encontraron en el hueco de al lado. Ya está en su sitio.",
  "Widespread OnTrac delays": "Retrasos generalizados de OnTrac",
  "Deliveries in the area were running 48h late. Volume moved to another carrier.": "Las entregas de la zona llevaban 48 h de retraso. El volumen pasó a otro transportista.",
  "Box missing at the DHL Express hub": "Falta una caja en el centro de DHL Express",
  "2 of 3 boxes arrived. The third was found and delivered.": "Llegaron 2 de 3 cajas. La tercera se encontró y se entregó.",
  "Duplicate lost parcel report": "Aviso duplicado de paquete perdido",
  "Another incident was already open for the same shipment.": "Ya había otra incidencia abierta por el mismo envío.",

  // Proveedores y perfil
  "West Coast": "Costa Oeste",
  "Continental US": "EE. UU. continental",
  "Los Angeles": "Los Ángeles",
  "East Coast": "Costa Este",
  "Aragon and the north": "Aragón y zona norte",
  "Iberian Peninsula": "Península Ibérica",
  "Guest": "Invitado",

  // Propuestas
  "Storage with real-time stock control, and receiving and dispatch processes designed for fast onboarding.": "Almacenaje con control de stock en tiempo real y procesos de recepción y expedición pensados para arrancar rápido.",
  "Final delivery with the right carrier for each area, and tracking available at all times.": "Entrega final con el transportista adecuado para cada zona y seguimiento disponible en todo momento.",
  "Committed on-time delivery SLA: 95%.": "SLA comprometido de entregas a tiempo: 95 %.",
  "Returned items are received, inspected and put back into stock.": "Los artículos devueltos se reciben, se revisan y vuelven al stock.",
  "Returns processed within 72 hours of arriving at the warehouse.": "Devoluciones procesadas en 72 horas desde su llegada al almacén.",
  "Volume discounts:": "Descuentos por volumen:",

  // Errores
  "Product not found.": "Producto no encontrado.",
  "Quantity must be a positive whole number.": "La cantidad debe ser un número entero positivo.",
  "A tracking number is required for dispatches.": "Los envíos necesitan un número de seguimiento.",
  "In this demo, use the \"Continue as guest\" button.": "En esta demo, usa el botón «Entrar como invitado».",
  "A product with that SKU already exists.": "Ya existe un producto con ese SKU.",
  "Incident not found.": "Incidencia no encontrada.",
  "That status change is not allowed.": "Ese cambio de estado no está permitido.",
  "Supplier not found.": "Proveedor no encontrado.",
  "Supplier deleted.": "Proveedor eliminado.",
  "The rate must be greater than zero.": "La tarifa debe ser mayor que cero.",
  "Ticket not found.": "Ticket no encontrado.",
  "A reason is required to reject or request changes.": "Hace falta un motivo para rechazar o pedir cambios.",
  "This action is not available in the demo.": "Esta acción no está disponible en la demo.",
};

// Lineas con cifras o texto escrito por el visitante.
const PATTERNS: [RegExp, string][] = [
  [/^Not enough stock: (\d+) units available\.$/, "Stock insuficiente: $1 unidades disponibles."],
  [/^Estimated monthly volume: ([\d,]+) orders\.$/, "Volumen mensual estimado: $1 pedidos."],
  [/^- (.+) units\/month: standard rate in (\w+)\.$/, "- $1 unidades/mes: tarifa estándar en $2."],
  [/^- (.+) units\/month: (\d+)% discount in (\w+)\.$/, "- $1 unidades/mes: $2 % de descuento en $3."],
  [/^Revised after feedback: (.*)$/, "Revisado tras los comentarios: $1"],
];

function translateLine(line: string): string {
  if (line in TEXTS) return TEXTS[line];
  for (const [pattern, replacement] of PATTERNS) {
    // En espanol el separador de miles es el punto.
    if (pattern.test(line)) {
      const translated = line.replace(pattern, replacement);
      return line.startsWith("Revised") ? translated : translated.replace(/(\d),(\d{3})/g, "$1.$2");
    }
  }
  return line;
}

/** Traduce los textos de una respuesta; ids, estados y nombres propios no cambian. */
export function toSpanish(data: unknown): unknown {
  if (typeof data === "string") return data.split("\n").map(translateLine).join("\n");
  if (Array.isArray(data)) return data.map(toSpanish);
  if (data !== null && typeof data === "object") {
    return Object.fromEntries(Object.entries(data).map(([key, value]) => [key, toSpanish(value)]));
  }
  return data;
}
