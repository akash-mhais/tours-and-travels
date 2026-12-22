import "server-only";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { AdminRole } from "@prisma/client";
import { db } from "./db";

const COOKIE = "st_admin";
const MAX_AGE = 60 * 60 * 12; // 12 hours

export type AdminSession = { id: string; name: string; email: string; role: AdminRole };

function secret(): Uint8Array {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) {
    throw new Error("AUTH_SECRET is missing or too short. Run `npm run setup`.");
  }
  return new TextEncoder().encode(value);
}

// ── Permissions ──────────────────────────────────────────────────────────────
// OWNER   – everything, including team and settings
// MANAGER – day-to-day operations and catalogue (packages, fleet, pricing)
// STAFF   – bookings and customers only; catalogue is read-only
export type Permission = "bookings" | "catalogue" | "pricing" | "settings" | "team";

const GRANTS: Record<AdminRole, Permission[]> = {
  OWNER: ["bookings", "catalogue", "pricing", "settings", "team"],
  MANAGER: ["bookings", "catalogue", "pricing"],
  STAFF: ["bookings"],
};

export function can(role: AdminRole, permission: Permission): boolean {
  return GRANTS[role].includes(permission);
}

// ── Sign-in throttling (per email, in memory) ────────────────────────────────
const attempts = new Map<string, { count: number; resetAt: number }>();
const WINDOW = 15 * 60_000;
const LIMIT = 6;

export async function verifyLogin(email: string, password: string): Promise<AdminSession | "locked" | null> {
  const key = email.trim().toLowerCase();
  const now = Date.now();
  const entry = attempts.get(key);
  if (entry && entry.resetAt > now && entry.count >= LIMIT) return "locked";

  const admin = await db.adminUser.findUnique({ where: { email: key } });
  // Always run a hash comparison so response time does not reveal whether the email exists.
  const hash = admin?.passwordHash ?? "$2b$12$C6UzMDM.H6dfI/f/IKcEeO5KQkWQ1cWqfN3lYvQ1Gf3G0pZxk3z1e";
  const ok = await bcrypt.compare(password, hash);

  if (!admin || !admin.isActive || !ok) {
    const fresh = !entry || entry.resetAt <= now;
    attempts.set(key, { count: fresh ? 1 : entry.count + 1, resetAt: fresh ? now + WINDOW : entry.resetAt });
    return null;
  }
  attempts.delete(key);
  await db.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
  return { id: admin.id, name: admin.name, email: admin.email, role: admin.role };
}

export async function createSession(session: AdminSession): Promise<void> {
  const token = await new SignJWT({ name: session.name, email: session.email, role: session.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(session.id)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

/** Returns the signed-in admin, re-checked against the database, or null. */
export async function getSession(): Promise<AdminSession | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (!payload.sub) return null;
    const admin = await db.adminUser.findUnique({ where: { id: payload.sub } });
    if (!admin || !admin.isActive) return null;
    return { id: admin.id, name: admin.name, email: admin.email, role: admin.role };
  } catch {
    return null;
  }
}

/** Use at the top of every admin page and server action. */
export async function requireAdmin(permission?: Permission): Promise<AdminSession> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  if (permission && !can(session.role, permission)) redirect("/admin?denied=1");
  return session;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}
