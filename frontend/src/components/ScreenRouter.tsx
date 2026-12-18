"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useAppNav } from "@/lib/appNav";
import { ScreenActiveProvider } from "@/lib/screenActive";
import DashboardScreen from "@/screens/DashboardScreen";
import OperationsScreen from "@/screens/OperationsScreen";
import ShipmentsScreen from "@/screens/ShipmentsScreen";
import ShipmentDetailScreen from "@/screens/ShipmentDetailScreen";
import ExpectedScreen from "@/screens/ExpectedScreen";
import CustomersScreen from "@/screens/CustomersScreen";
import CustomerDetailScreen from "@/screens/CustomerDetailScreen";
import FeeScheduleScreen from "@/screens/FeeScheduleScreen";
import InventoryScreen from "@/screens/InventoryScreen";
import LpnsScreen from "@/screens/LpnsScreen";
import WarehouseScreen from "@/screens/WarehouseScreen";
import InventoryMoveScreen from "@/screens/InventoryMoveScreen";
import InventoryControlScreen from "@/screens/InventoryControlScreen";
import RequestsScreen from "@/screens/RequestsScreen";
import BillingScreen from "@/screens/BillingScreen";
import QuotesScreen from "@/screens/QuotesScreen";
import PortalQuotesScreen from "@/screens/PortalQuotesScreen";
import YardJobsScreen from "@/screens/YardJobsScreen";
import BookingsScreen from "@/screens/BookingsScreen";
import PortalBookingsScreen from "@/screens/PortalBookingsScreen";
import PortalProfileScreen from "@/screens/PortalProfileScreen";
import { useAuth } from "@/lib/auth";
import { gatePath } from "@/lib/routeAccess";

function screenKey(path: string) {
  if (path.startsWith("/customers/") && path !== "/customers") return "customer-detail";
  if (path.startsWith("/shipments/") && path !== "/shipments") return "shipment-detail";
  if (path === "/" || path === "/dashboard") return "dashboard";
  return path.replace(/^\//, "") || "dashboard";
}

function ScreenPane({
  active,
  children,
}: {
  active: boolean;
  children: ReactNode;
}) {
  return (
    <div hidden={!active} aria-hidden={!active} style={{ display: active ? "block" : "none" }}>
      <ScreenActiveProvider active={active}>{children}</ScreenActiveProvider>
    </div>
  );
}

/**
 * Keep-alive screen host: first visit mounts a screen; later visits just toggle visibility.
 * Navigation feels instant; API loaders only appear on first fetch / refresh.
 */
export function ScreenRouter() {
  const { path, navigate } = useAppNav();
  const { user } = useAuth();
  const isPortal = user?.role === "customer";
  const gatedPath = useMemo(() => gatePath(path, user?.role), [path, user?.role]);
  const active = screenKey(gatedPath);

  useEffect(() => {
    if (gatedPath !== path) navigate(gatedPath);
  }, [gatedPath, path, navigate]);
  const [mounted, setMounted] = useState<Set<string>>(() => new Set([active]));
  const [detailIds, setDetailIds] = useState<Set<string>>(() => new Set());
  const [shipmentDetailIds, setShipmentDetailIds] = useState<Set<string>>(() => new Set());

  const customerId = useMemo(() => {
    if (!path.startsWith("/customers/") || path === "/customers") return null;
    return path.split("/")[2] || null;
  }, [path]);

  const shipmentId = useMemo(() => {
    if (!path.startsWith("/shipments/") || path === "/shipments") return null;
    return path.split("/")[2] || null;
  }, [path]);

  useEffect(() => {
    setMounted((prev) => {
      if (prev.has(active)) return prev;
      const next = new Set(prev);
      next.add(active);
      return next;
    });
  }, [active]);

  useEffect(() => {
    if (!customerId) return;
    setDetailIds((prev) => {
      if (prev.has(customerId)) return prev;
      const next = new Set(prev);
      next.add(customerId);
      return next;
    });
  }, [customerId]);

  useEffect(() => {
    if (!shipmentId) return;
    setShipmentDetailIds((prev) => {
      if (prev.has(shipmentId)) return prev;
      const next = new Set(prev);
      next.add(shipmentId);
      return next;
    });
  }, [shipmentId]);

  return (
    <>
      {mounted.has("dashboard") ? (
        <ScreenPane active={active === "dashboard"}>
          <DashboardScreen />
        </ScreenPane>
      ) : null}
      {mounted.has("operations") && !isPortal ? (
        <ScreenPane active={active === "operations"}>
          <OperationsScreen mode="all" />
        </ScreenPane>
      ) : null}
      {mounted.has("receive") && !isPortal ? (
        <ScreenPane active={active === "receive"}>
          <OperationsScreen mode="receive" />
        </ScreenPane>
      ) : null}
      {mounted.has("store") && !isPortal ? (
        <ScreenPane active={active === "store"}>
          <OperationsScreen mode="store" />
        </ScreenPane>
      ) : null}
      {mounted.has("ship") && !isPortal ? (
        <ScreenPane active={active === "ship"}>
          <OperationsScreen mode="ship" />
        </ScreenPane>
      ) : null}
      {mounted.has("shipments") ? (
        <ScreenPane active={active === "shipments"}>
          <ShipmentsScreen />
        </ScreenPane>
      ) : null}
      {[...shipmentDetailIds].map((id) => (
        <ScreenPane key={id} active={active === "shipment-detail" && shipmentId === id}>
          <ShipmentDetailScreen shipmentId={id} />
        </ScreenPane>
      ))}
      {mounted.has("expected") && !isPortal ? (
        <ScreenPane active={active === "expected"}>
          <ExpectedScreen />
        </ScreenPane>
      ) : null}
      {mounted.has("customers") && !isPortal ? (
        <ScreenPane active={active === "customers"}>
          <CustomersScreen />
        </ScreenPane>
      ) : null}
      {!isPortal
        ? [...detailIds].map((id) => (
            <ScreenPane key={id} active={active === "customer-detail" && customerId === id}>
              <CustomerDetailScreen customerId={id} />
            </ScreenPane>
          ))
        : null}
      {mounted.has("fee-schedule") && !isPortal ? (
        <ScreenPane active={active === "fee-schedule"}>
          <FeeScheduleScreen />
        </ScreenPane>
      ) : null}
      {mounted.has("inventory") ? (
        <ScreenPane active={active === "inventory"}>
          <InventoryScreen />
        </ScreenPane>
      ) : null}
      {mounted.has("lpns") && !isPortal ? (
        <ScreenPane active={active === "lpns"}>
          <LpnsScreen />
        </ScreenPane>
      ) : null}
      {mounted.has("inventory-move") && !isPortal ? (
        <ScreenPane active={active === "inventory-move"}>
          <InventoryMoveScreen />
        </ScreenPane>
      ) : null}
      {mounted.has("inventory-control") && !isPortal ? (
        <ScreenPane active={active === "inventory-control"}>
          <InventoryControlScreen />
        </ScreenPane>
      ) : null}
      {mounted.has("warehouse") && !isPortal ? (
        <ScreenPane active={active === "warehouse"}>
          <WarehouseScreen />
        </ScreenPane>
      ) : null}
      {mounted.has("requests") ? (
        <ScreenPane active={active === "requests"}>
          <RequestsScreen />
        </ScreenPane>
      ) : null}
      {mounted.has("bookings") ? (
        <ScreenPane active={active === "bookings"}>
          {isPortal ? <PortalBookingsScreen /> : <BookingsScreen />}
        </ScreenPane>
      ) : null}
      {mounted.has("profile") && isPortal ? (
        <ScreenPane active={active === "profile"}>
          <PortalProfileScreen />
        </ScreenPane>
      ) : null}
      {mounted.has("yard-jobs") && !isPortal ? (
        <ScreenPane active={active === "yard-jobs"}>
          <YardJobsScreen />
        </ScreenPane>
      ) : null}
      {mounted.has("quotes") ? (
        <ScreenPane active={active === "quotes"}>
          {isPortal ? <PortalQuotesScreen /> : <QuotesScreen />}
        </ScreenPane>
      ) : null}
      {mounted.has("billing") ? (
        <ScreenPane active={active === "billing"}>
          <BillingScreen />
        </ScreenPane>
      ) : null}
    </>
  );
}
