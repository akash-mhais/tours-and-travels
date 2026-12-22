"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { TAGS } from "@/lib/data";
import { db } from "@/lib/db";
import type { ActionResult, ActionState } from "../types";
import {
  fail,
  invalid,
  isForeignKeyError,
  isNotFoundError,
  ok,
  readForm,
  zBool,
  zId,
  zInt,
  zOptionalId,
  zRequired,
  zText,
} from "../validation";

const reviewSchema = z.object({
  id: zOptionalId,
  customerName: zRequired("Customer name", 80),
  customerCity: zText(80),
  rating: zInt("Rating", 1, 5),
  text: zRequired("Review text", 1500),
  packageId: zOptionalId,
  isPublished: zBool,
});

/** Packages cache their latest published reviews, so both tags are refreshed. */
function touchReviews() {
  updateTag(TAGS.reviews);
  updateTag(TAGS.packages);
  refresh();
}

export async function saveReview(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("catalogue");
  const parsed = reviewSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id, ...data } = parsed.data;
  try {
    if (id) await db.review.update({ where: { id }, data });
    else await db.review.create({ data });
  } catch (error) {
    if (isForeignKeyError(error)) return fail("That package no longer exists.", { packageId: "Choose a package" });
    if (isNotFoundError(error)) return fail("This review no longer exists.");
    throw error;
  }
  touchReviews();
  return ok(id ? "Review saved." : "Review added.");
}

const toggleSchema = z.object({ id: zId, value: zBool });

export async function setReviewPublished(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("catalogue");
  const parsed = toggleSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  try {
    await db.review.update({ where: { id: parsed.data.id }, data: { isPublished: parsed.data.value } });
  } catch (error) {
    if (isNotFoundError(error)) return fail("This review no longer exists.");
    throw error;
  }
  touchReviews();
  return ok();
}

const deleteSchema = z.object({ id: zId });

export async function deleteReview(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("catalogue");
  const parsed = deleteSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  await db.review.deleteMany({ where: { id: parsed.data.id } });
  touchReviews();
  return ok("Review deleted.");
}
