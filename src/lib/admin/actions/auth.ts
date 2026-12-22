"use server";

import bcrypt from "bcryptjs";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSession, destroySession, hashPassword, requireAdmin, verifyLogin } from "@/lib/auth";
import { db } from "@/lib/db";
import type { ActionResult, ActionState } from "../types";
import { fail, invalid, ok, readForm } from "../validation";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Enter your email address")),
  password: z.string().min(1, "Enter your password").max(200),
});

/** Public action: the only admin action that does not require a session. */
export async function login(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);

  const result = await verifyLogin(parsed.data.email, parsed.data.password);
  if (result === "locked") return fail("Too many attempts, try again in 15 minutes.");
  if (!result) return fail("Incorrect email or password.");

  await createSession(result);
  redirect("/admin");
}

export async function logout(): Promise<void> {
  await destroySession();
  redirect("/admin/login");
}

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password").max(200),
    newPassword: z.string().min(10, "Use at least 10 characters").max(200, "Keep the password under 200 characters"),
    confirmPassword: z.string().max(200),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "The two new passwords do not match",
  });

/** Any signed-in user may change their own password. */
export async function changeOwnPassword(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  const session = await requireAdmin();
  const parsed = passwordSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);

  const admin = await db.adminUser.findUnique({ where: { id: session.id } });
  if (!admin) return fail("Your account could not be found. Please sign in again.");

  const matches = await bcrypt.compare(parsed.data.currentPassword, admin.passwordHash);
  if (!matches) {
    return fail("Your current password is not correct.", { currentPassword: "Current password is not correct" });
  }
  if (parsed.data.newPassword === parsed.data.currentPassword) {
    return fail("Choose a new password that is different from the current one.", {
      newPassword: "Must be different from the current password",
    });
  }

  await db.adminUser.update({
    where: { id: admin.id },
    data: { passwordHash: await hashPassword(parsed.data.newPassword) },
  });
  refresh();
  return ok("Password updated.");
}
