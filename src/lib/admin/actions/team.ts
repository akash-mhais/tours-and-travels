"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { hashPassword, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLES } from "../constants";
import type { ActionResult, ActionState } from "../types";
import { fail, invalid, ok, readForm, uniqueFail, zBool, zId, zRequired } from "../validation";

const password = z
  .string()
  .min(10, "Use at least 10 characters")
  .max(200, "Keep the password under 200 characters");

const createSchema = z.object({
  name: zRequired("Name", 80),
  email: z.preprocess((v) => v ?? "", z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address"))),
  role: z.enum(ROLES),
  password,
});

export async function createAdminUser(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("team");
  const parsed = createSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { name, email, role } = parsed.data;
  try {
    await db.adminUser.create({
      data: { name, email, role, passwordHash: await hashPassword(parsed.data.password) },
    });
  } catch (error) {
    const unique = uniqueFail(error, [
      { needles: ["email"], field: "email", message: "A team member with this email already exists" },
    ]);
    if (unique) return unique;
    throw error;
  }
  refresh();
  return ok(`${name} added. Share the initial password with them privately.`);
}

/** True when `excludingId` is the only active owner left. */
async function isLastActiveOwner(excludingId: string): Promise<boolean> {
  const others = await db.adminUser.count({ where: { role: "OWNER", isActive: true, id: { not: excludingId } } });
  return others === 0;
}

const roleSchema = z.object({ id: zId, role: z.enum(ROLES) });

export async function changeAdminRole(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  const session = await requireAdmin("team");
  const parsed = roleSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id, role } = parsed.data;

  const target = await db.adminUser.findUnique({ where: { id } });
  if (!target) return fail("This team member no longer exists.");
  if (target.role === role) return ok();
  if (target.id === session.id) return fail("You cannot change your own role. Ask another owner to do it.");
  if (target.role === "OWNER" && target.isActive && (await isLastActiveOwner(target.id))) {
    return fail("This is the last active owner. Make someone else an owner first.");
  }

  await db.adminUser.update({ where: { id }, data: { role } });
  refresh();
  return ok(`${target.name} is now ${role === "OWNER" ? "an owner" : role === "MANAGER" ? "a manager" : "staff"}.`);
}

const activeSchema = z.object({ id: zId, value: zBool });

export async function setAdminActive(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  const session = await requireAdmin("team");
  const parsed = activeSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id, value } = parsed.data;

  const target = await db.adminUser.findUnique({ where: { id } });
  if (!target) return fail("This team member no longer exists.");
  if (!value) {
    if (target.id === session.id) return fail("You cannot deactivate your own account.");
    if (target.role === "OWNER" && target.isActive && (await isLastActiveOwner(target.id))) {
      return fail("This is the last active owner and cannot be deactivated.");
    }
  }

  await db.adminUser.update({ where: { id }, data: { isActive: value } });
  refresh();
  return ok(value ? `${target.name} can sign in again.` : `${target.name} has been deactivated and signed out.`);
}

const resetSchema = z.object({ id: zId, password });

export async function resetAdminPassword(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("team");
  const parsed = resetSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);

  const target = await db.adminUser.findUnique({ where: { id: parsed.data.id } });
  if (!target) return fail("This team member no longer exists.");
  await db.adminUser.update({
    where: { id: target.id },
    data: { passwordHash: await hashPassword(parsed.data.password) },
  });
  refresh();
  return ok(`Password reset for ${target.name}. Share the new password with them privately.`);
}
