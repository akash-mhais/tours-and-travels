"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import type { ActionResult, ActionState } from "../types";
import { fail, invalid, isNotFoundError, ok, readForm, zId, zNullableText } from "../validation";

const notesSchema = z.object({ id: zId, notes: zNullableText(4000) });

export async function saveCustomerNotes(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("bookings");
  const parsed = notesSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  try {
    await db.customer.update({ where: { id: parsed.data.id }, data: { notes: parsed.data.notes } });
  } catch (error) {
    if (isNotFoundError(error)) return fail("This customer no longer exists.");
    throw error;
  }
  refresh();
  return ok("Notes saved.");
}
