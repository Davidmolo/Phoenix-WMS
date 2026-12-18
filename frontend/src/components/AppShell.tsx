"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Truck,
  CalendarClock,
  CalendarDays,
  Users,
  Receipt,
  Package,
  ScanBarcode,
  Warehouse,
  ArrowRightLeft,
  ClipboardCheck,
  Inbox,
  FileText,
  ClipboardList,
  Forklift,
  LogOut,
  Menu,
  X,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SkeletonShell } from "@/components/ui/Skeleton";
import { cn } from "@/lib/cn";
import { useAuth } from "@/lib/auth";
import { useAppNav } from "@/lib/appNav";
import { gatePath } from "@/lib/routeAccess";

type NavItem = { href: string; label: string; icon: LucideIcon };
type NavGroup = { label: string; items: NavItem[] };

/** Cesar audit: fold flat nav into folder groups */
const STAFF_NAV_GROUPS: NavGroup[] = [
  {
    label: "",
    items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Operations",
    items: [
      { href: "/receive", label: "Receive", icon: ArrowLeftRight },
      { href: "/store", label: "Store / Putaway", icon: ScanBarcode },
      { href: "/ship", label: "Ship", icon: Truck },
      { href: "/yard-jobs", label: "Crossdock / Rework", icon: Forklift },
      { href: "/shipments", label: "Shipments / BOLs", icon: FileText },
      { href: "/lpns", label: "LPNs", icon: ScanBarcode },
    ],
  },
  {
    label: "Scheduling",
    items: [
      { href: "/bookings", label: "Bookings", icon: CalendarDays },
      { href: "/expected", label: "Expected", icon: CalendarClock },
    ],
  },
  {
    label: "Inventory & Warehouse",
    items: [
      { href: "/inventory", label: "Inventory", icon: Package },
      { href: "/inventory-move", label: "Inventory move", icon: ArrowRightLeft },
      { href: "/inventory-control", label: "Inventory control", icon: ClipboardCheck },
      { href: "/warehouse", label: "Warehouse", icon: Warehouse },
    ],
  },
  {
    label: "Accounts",
    items: [
      { href: "/customers", label: "Customers", icon: Users },
      { href: "/fee-schedule", label: "Fee Schedule", icon: Receipt },
      { href: "/quotes", label: "Quotes", icon: ClipboardList },
      { href: "/billing", label: "Billing", icon: FileText },
    ],
  },
  {
    label: "",
    items: [{ href: "/requests", label: "Requests", icon: Inbox }],
  },
];

const PORTAL_NAV: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/inventory", label: "Pallets", icon: Package },
  { href: "/shipments", label: "BOLs / Shipments", icon: Truck },
  { href: "/bookings", label: "Book dock", icon: CalendarDays },
  { href: "/requests", label: "Requests", icon: Inbox },
  { href: "/quotes", label: "Estimates", icon: ClipboardList },
  { href: "/billing", label: "Invoices", icon: FileText },
  { href: "/profile", label: "Profile", icon: UserRound },
];

function shellVariant(pathname: string): "dashboard" | "table" | "form" | "split" {
  if (
    pathname.startsWith("/operations") ||
    pathname.startsWith("/receive") ||
    pathname.startsWith("/store") ||
    pathname.startsWith("/ship") ||
    pathname.startsWith("/lpns") ||
    pathname.startsWith("/expected")
  ) {
    return "form";
  }
  if (pathname.startsWith("/requests")) return "split";
  if (
    pathname.startsWith("/shipments") ||
    pathname.startsWith("/customers") ||
    pathname.startsWith("/inventory") ||
    pathname.startsWith("/billing") ||
    pathname.startsWith("/yard-jobs") ||
    pathname.startsWith("/fee-schedule") ||
    pathname.startsWith("/quotes") ||
    pathname.startsWith("/warehouse") ||
    pathname.startsWith("/bookings") ||
    pathname.startsWith("/profile")
  ) {
    return "table";
  }
  return "dashboard";
}

function navItemActive(path: string, href: string) {
  return path === href || (href !== "/dashboard" && path.startsWith(`${href}/`));
}

/** Stable (module-level) so the nav DOM is not remounted on every route change — preserves scroll. */
function SidebarNav({
  path,
  isPortal,
  onNavigate,
}: {
  path: string;
  isPortal: boolean;
  onNavigate?: () => void;
}) {
  const { navigate } = useAppNav();
  const navRef = useRef<HTMLElement>(null);
  const scrollHideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const root = navRef.current;
    if (!root) return;
    const active = root.querySelector<HTMLElement>("[data-nav-active='true']");
    active?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [path]);

  useEffect(() => {
    const root = navRef.current;
    if (!root) return;
    const onScroll = () => {
      root.classList.add("sidebar-nav-scrolling");
      if (scrollHideTimer.current) clearTimeout(scrollHideTimer.current);
      scrollHideTimer.current = setTimeout(() => {
        root.classList.remove("sidebar-nav-scrolling");
      }, 900);
    };
    root.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      root.removeEventListener("scroll", onScroll);
      if (scrollHideTimer.current) clearTimeout(scrollHideTimer.current);
    };
  }, []);

  function renderLink(item: NavItem) {
    const active = navItemActive(path, item.href);
    const Icon = item.icon;
    return (
      <button
        key={item.href}
        type="button"
        data-nav-active={active ? "true" : undefined}
        onClick={() => {
          onNavigate?.();
          navigate(item.href);
        }}
        className={cn(
          "sidebar-link flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left transition-all duration-200",
          active && "sidebar-link-active",
          !active && "hover:translate-x-0.5"
        )}
      >
        <Icon
          className={cn("sidebar-icon h-4 w-4 shrink-0", active && "sidebar-accent")}
          strokeWidth={2.25}
        />
        <span className="truncate">{item.label}</span>
        {active ? (
          <span
            className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ background: "var(--accent)" }}
          />
        ) : null}
      </button>
    );
  }

  if (isPortal) {
    return (
      <nav
        ref={navRef}
        className="sidebar-nav-scroll flex flex-1 flex-col gap-0.5 px-2.5 py-3 sm:px-3"
        aria-label="Main"
      >
        {PORTAL_NAV.map((item) => renderLink(item))}
      </nav>
    );
  }

  return (
    <nav
      ref={navRef}
      className="sidebar-nav-scroll flex flex-1 flex-col gap-3 px-2.5 py-3 sm:px-3"
      aria-label="Main"
    >
      {STAFF_NAV_GROUPS.map((group) => (
        <div key={group.label || group.items[0]?.href} className="flex flex-col gap-0.5">
          {group.label ? (
            <div className="sidebar-muted px-2.5 pb-0.5 pt-1 text-[9px] font-bold tracking-[0.12em] uppercase">
              {group.label}
            </div>
          ) : null}
          {group.items.map((item) => renderLink(item))}
        </div>
      ))}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, loading, logout, token } = useAuth();
  const router = useRouter();
  const { path, navigate } = useAppNav();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (user && token) return;
    // Session missing/expired (e.g. after reseed) — leave the app shell entirely
    window.location.replace("/");
  }, [loading, user, token]);

  useEffect(() => {
    setMobileOpen(false);
  }, [path]);

  useEffect(() => {
    if (!user) return;
    const allowed = gatePath(path, user.role);
    if (allowed !== path) navigate(allowed);
  }, [path, user, navigate]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  if (loading && !user) {
    return <SkeletonShell variant={shellVariant(path)} />;
  }

  if (!user || !token) {
    return (
      <div className="grid min-h-screen place-items-center bg-bg px-4 text-center">
        <div>
          <p className="m-0 font-display text-sm font-semibold tracking-wide text-navy uppercase">
            Session ended
          </p>
          <p className="mt-2 mb-0 text-sm text-muted">Redirecting to sign in…</p>
        </div>
      </div>
    );
  }

  const isPortal = user.role === "customer";

  return (
    <div className="flex min-h-screen bg-bg">
      <aside
        className="sidebar-shell sticky top-0 hidden h-dvh w-[var(--sidebar-width)] shrink-0 flex-col lg:flex"
        style={{ background: "var(--sidebar)" }}
      >
        <div className="border-b border-[rgba(255,255,255,0.14)]">
          <div className="h-1 bg-[linear-gradient(90deg,var(--accent),transparent_70%)]" />
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="flex min-w-0 items-center gap-2 px-3 py-3 text-left sm:px-3.5"
            aria-label="Phoenix Cross Dock home"
          >
            <Image
              src="/logo.png"
              alt=""
              width={36}
              height={36}
              priority
              className="h-8 w-8 shrink-0 object-contain"
            />
            <div className="min-w-0 leading-tight">
              <div className="font-display truncate text-[11px] font-semibold tracking-[0.02em] whitespace-nowrap uppercase">
                <span>Phoenix </span>
                <span className="sidebar-accent">Cross Dock</span>
              </div>
              <div className="sidebar-muted text-[9px] font-semibold tracking-[0.08em] uppercase">
                WMS
              </div>
            </div>
          </button>
        </div>
        <SidebarNav path={path} isPortal={isPortal} />
        <div className="mt-auto border-t border-[rgba(255,255,255,0.14)] p-2.5 sm:p-3">
          <div className="mb-2 px-1">
            <div className="truncate text-[12px] font-semibold">{user.name}</div>
            <div className="sidebar-muted text-[10px] capitalize">{user.role}</div>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              router.replace("/");
            }}
            className="flex w-full items-center justify-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] font-semibold transition-colors"
            style={{
              border: "1px solid rgba(255,255,255,0.22)",
              background: "rgba(255,255,255,0.1)",
            }}
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-navy-deep/55 backdrop-blur-sm"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
          />
          <aside
            className="sidebar-shell absolute top-0 left-0 flex h-dvh w-[min(300px,88vw)] flex-col shadow-[var(--shadow-card)]"
            style={{ background: "var(--sidebar)" }}
          >
            <div className="flex items-center justify-between border-b border-[rgba(255,255,255,0.14)] pr-2">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  navigate("/dashboard");
                }}
                className="flex min-w-0 items-center gap-2.5 px-3 py-4 text-left"
              >
                <Image src="/logo.png" alt="" width={44} height={44} className="h-10 w-10 object-contain" />
                <div className="min-w-0 leading-tight">
                  <div className="font-display text-[13px] font-semibold tracking-[0.05em] uppercase">
                    <span>Phoenix </span>
                    <span className="sidebar-accent">Cross Dock</span>
                  </div>
                </div>
              </button>
              <button
                type="button"
                className="mr-2 rounded-lg p-2 hover:bg-[rgba(255,255,255,0.1)]"
                onClick={() => setMobileOpen(false)}
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <SidebarNav path={path} isPortal={isPortal} onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-border bg-white/95 px-3 py-2.5 backdrop-blur-md sm:gap-3 sm:px-4 sm:py-3 lg:hidden">
          <button
            type="button"
            className="rounded-xl border border-border bg-surface-2 p-2 text-navy"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="font-display truncate text-sm font-semibold tracking-wide text-navy uppercase">
              Phoenix <span className="text-accent">WMS</span>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              logout();
              router.replace("/");
            }}
          >
            Sign out
          </Button>
        </header>

        <main className="app-canvas mx-auto w-full max-w-[1680px] flex-1 px-3 py-3 sm:px-4 sm:py-4 lg:px-5 lg:py-4">
          {children}
        </main>

        <footer className="border-t border-border px-3 py-2 text-center text-[10px] text-muted sm:px-4 sm:py-2.5">
          Phoenix Cross Dock · Suite 5 ·{" "}
          <a
            href="https://phoenixcrossdocks.com"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-navy hover:text-[var(--accent-text)]"
          >
            phoenixcrossdocks.com
          </a>
        </footer>
      </div>
    </div>
  );
}
