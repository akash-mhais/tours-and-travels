import "server-only";
import type { AdminRole } from "@prisma/client";
import { can, type Permission } from "@/lib/auth";

export type NavIcon =
  | "overview"
  | "bookings"
  | "packages"
  | "destinations"
  | "fleet"
  | "drivers"
  | "routes"
  | "pricing"
  | "customers"
  | "reviews"
  | "settings";

export type NavItem = { href: string; label: string; icon: NavIcon; section: string };

// Catalogue pages are visible to every role (read-only for staff), so they
// carry no permission here; mutations are still checked in each server action.
const ITEMS: (NavItem & { permission?: Permission })[] = [
  { href: "/admin", label: "Overview", icon: "overview", section: "" },
  { href: "/admin/bookings", label: "Bookings", icon: "bookings", section: "Operations", permission: "bookings" },
  { href: "/admin/packages", label: "Packages", icon: "packages", section: "Catalogue" },
  { href: "/admin/destinations", label: "Destinations", icon: "destinations", section: "Catalogue" },
  { href: "/admin/fleet", label: "Fleet", icon: "fleet", section: "Catalogue" },
  { href: "/admin/drivers", label: "Drivers", icon: "drivers", section: "Catalogue" },
  { href: "/admin/routes", label: "Routes", icon: "routes", section: "Catalogue" },
  { href: "/admin/pricing", label: "Pricing", icon: "pricing", section: "Catalogue", permission: "pricing" },
  { href: "/admin/customers", label: "Customers", icon: "customers", section: "People", permission: "bookings" },
  { href: "/admin/reviews", label: "Reviews", icon: "reviews", section: "People" },
  { href: "/admin/settings", label: "Settings", icon: "settings", section: "Admin", permission: "settings" },
];

/** Navigation entries the given role is allowed to open. */
export function navFor(role: AdminRole): NavItem[] {
  return ITEMS.filter((item) => !item.permission || can(role, item.permission)).map((item) => ({
    href: item.href,
    label: item.label,
    icon: item.icon,
    section: item.section,
  }));
}
