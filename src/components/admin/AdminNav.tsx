"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";
import {
  CalendarCheck,
  CarFront,
  IdCard,
  IndianRupee,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Package,
  Route,
  Settings,
  Star,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { logout } from "@/lib/admin/actions/auth";
import type { NavIcon, NavItem } from "@/lib/admin/nav";

const ICONS: Record<NavIcon, LucideIcon> = {
  overview: LayoutDashboard,
  bookings: CalendarCheck,
  packages: Package,
  destinations: MapPin,
  fleet: CarFront,
  drivers: IdCard,
  routes: Route,
  pricing: IndianRupee,
  customers: Users,
  reviews: Star,
  settings: Settings,
};

type Props = {
  agency: string;
  user: { name: string; email: string; roleLabel: string };
  items: NavItem[];
};

function isActive(pathname: string, href: string): boolean {
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
}

function NavList({ items, pathname, onNavigate }: { items: NavItem[]; pathname: string; onNavigate?: () => void }) {
  const sections: { name: string; items: NavItem[] }[] = [];
  for (const item of items) {
    const last = sections[sections.length - 1];
    if (last && last.name === item.section) last.items.push(item);
    else sections.push({ name: item.section, items: [item] });
  }
  return (
    <nav aria-label="Admin sections" className="flex-1 overflow-y-auto px-3 py-4">
      {sections.map((section) => (
        <div key={section.name || "top"} className="mb-4">
          {section.name ? (
            <p className="mb-1 px-3 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-white/45">
              {section.name}
            </p>
          ) : null}
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const Icon = ICONS[item.icon];
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      active ? "bg-white/12 text-white" : "text-white/70 hover:bg-white/8 hover:text-white"
                    }`}
                  >
                    <Icon size={17} className={active ? "text-amber" : ""} aria-hidden />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function UserBlock({ user, pathname, onNavigate }: { user: Props["user"]; pathname: string; onNavigate?: () => void }) {
  const accountActive = pathname === "/admin/account";
  return (
    <div className="border-t border-white/10 p-3">
      <div className="px-3 pb-2">
        <p className="truncate text-sm font-semibold text-white">{user.name}</p>
        <p className="truncate text-xs text-white/55">
          {user.roleLabel} · {user.email}
        </p>
      </div>
      <Link
        href="/admin/account"
        onClick={onNavigate}
        aria-current={accountActive ? "page" : undefined}
        className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
          accountActive ? "bg-white/12 text-white" : "text-white/70 hover:bg-white/8 hover:text-white"
        }`}
      >
        <KeyRound size={16} aria-hidden />
        My account
      </Link>
      <form action={logout}>
        <button
          type="submit"
          className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium text-white/70 hover:bg-white/8 hover:text-white"
        >
          <LogOut size={16} aria-hidden />
          Sign out
        </button>
      </form>
    </div>
  );
}

function Brand({ agency }: { agency: string }) {
  return (
    <Link href="/admin" className="block min-w-0 rounded">
      <span className="block truncate font-display text-lg font-bold leading-tight text-white">{agency}</span>
      <span className="block text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-amber">Admin dashboard</span>
    </Link>
  );
}

/** Sidebar on desktop; a top bar that opens a drawer on small screens. */
export function AdminNav({ agency, user, items }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const drawerId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-ink lg:flex">
        <div className="border-b border-white/10 px-6 py-5">
          <Brand agency={agency} />
        </div>
        <NavList items={items} pathname={pathname} />
        <UserBlock user={user} pathname={pathname} />
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 bg-ink px-4 py-3 lg:hidden">
        <Brand agency={agency} />
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-controls={drawerId}
          className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-white hover:bg-white/10"
        >
          <Menu size={22} aria-hidden />
          <span className="sr-only">Open menu</span>
        </button>
      </header>

      {/* Mobile drawer */}
      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            tabIndex={-1}
            onClick={close}
            className="absolute inset-0 h-full w-full cursor-default bg-ink/60"
          />
          <div
            id={drawerId}
            role="dialog"
            aria-modal="true"
            aria-label="Admin menu"
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-ink shadow-card"
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
              <Brand agency={agency} />
              <button
                type="button"
                onClick={close}
                autoFocus
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-white hover:bg-white/10"
              >
                <X size={20} aria-hidden />
                <span className="sr-only">Close menu</span>
              </button>
            </div>
            <NavList items={items} pathname={pathname} onNavigate={close} />
            <UserBlock user={user} pathname={pathname} onNavigate={close} />
          </div>
        </div>
      ) : null}
    </>
  );
}
