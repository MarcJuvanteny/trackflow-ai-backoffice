"use client";

import { useEffect, useMemo, useState } from "react";

import { useAuth } from "@/lib/auth-context";
import { createInventoryApi, InventoryApiError, InventoryMovement } from "@/lib/inventory";

function getListErrorMessage(error: unknown): string {
  if (error instanceof InventoryApiError) {
    if (error.status >= 500) {
      return `Error ${error.status}: ${error.message}`;
    }
    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Could not reach the inventory API.";
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function getMovementBadgeClass(movementType: string): string {
  return movementType === "inbound"
    ? "status-badge movement-badge-inbound"
    : "status-badge movement-badge-outbound";
}

function getMovementLabel(movementType: string): string {
  return movementType === "inbound" ? "Inbound" : "Outbound";
}

// Con meses de historico hay miles de movimientos: se pintan por paginas.
const PAGE_SIZE = 100;

export function InventoryOrdersHistoryPanel() {
  const { authFetch } = useAuth();
  const inventoryApi = useMemo(() => createInventoryApi(authFetch), [authFetch]);

  const [orders, setOrders] = useState<InventoryMovement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // La API devuelve primero todas las entradas y luego todas las salidas;
  // aqui se mezclan en una sola linea temporal (mas reciente primero).
  const sortedOrders = useMemo(
    () => [...orders].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)),
    [orders],
  );
  const visibleOrders = sortedOrders.slice(0, visibleCount);

  async function refreshOrders() {
    setIsLoading(true);
    setListError(null);

    try {
      const rows = await inventoryApi.listOrders();
      setOrders(rows);
      setVisibleCount(PAGE_SIZE);
    } catch (error) {
      setOrders([]);
      setListError(getListErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      void refreshOrders();
    }, 0);

    return () => window.clearTimeout(timerId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inventoryApi]);

  return (
    <div className="suppliers-layout">
      <section className="card suppliers-hero-card">
        <div>
          <div className="eyebrow">Order history</div>
          <h2 className="panel-title">Inbound and outbound log</h2>
          <p className="analysis-copy">Every stock movement, newest first.</p>
        </div>
      </section>

      <section className="card suppliers-table-card">
        <div className="section-header-row">
          <div>
            <h3 className="panel-title">Stock movements</h3>
            <p className="section-caption">Product, quantity, type, date and operator.</p>
          </div>
          <div className="summary-pill">{isLoading ? "Loading..." : `${orders.length} orders`}</div>
        </div>

        {listError ? (
          <p className="feedback-error">
            {listError}{" "}
            <button type="button" className="secondary-button compact-button" onClick={() => void refreshOrders()}>
              Retry
            </button>
          </p>
        ) : null}

        <div className="suppliers-table-wrap">
          <table className="suppliers-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Quantity</th>
                <th>Type</th>
                <th>Created</th>
                <th>Operator</th>
              </tr>
            </thead>
            <tbody>
              {visibleOrders.map((order) => (
                <tr key={`${order.movement_type}-${order.id}`}>
                  <td>
                    <div className="supplier-name-cell">
                      <strong>{order.sku_name}</strong>
                      <span>{order.sku}</span>
                    </div>
                  </td>
                  <td>{order.quantity}</td>
                  <td>
                    <span className={getMovementBadgeClass(order.movement_type)}>{getMovementLabel(order.movement_type)}</span>
                  </td>
                  <td>{formatDateTime(order.created_at)}</td>
                  <td title={order.user_uuid}>{`OP-${order.user_uuid.slice(0, 6).toUpperCase()}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {sortedOrders.length > visibleCount ? (
          <div className="analysis-actions">
            <span className="section-caption">
              Showing {visibleCount.toLocaleString("en-US")} of {sortedOrders.length.toLocaleString("en-US")} movements
            </span>
            <button
              type="button"
              className="secondary-button compact-button"
              onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
            >
              Show {PAGE_SIZE} more
            </button>
          </div>
        ) : null}

        {!isLoading && !listError && orders.length === 0 ? (
          <p className="empty-state-inline">No orders to show.</p>
        ) : null}
      </section>
    </div>
  );
}
