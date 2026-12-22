"use server";

import { refresh, updateTag } from "next/cache";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { TAGS } from "@/lib/data";
import { db } from "@/lib/db";
import {
  DEFAULT_SETTINGS,
  SETTING_KEYS,
  type BookingPolicy,
  type CompanySettings,
  type PaymentSettings,
} from "@/lib/settings";
import type { ActionResult, ActionState } from "../types";
import { invalid, ok, readForm, zInt, zLines, zRequired, zText } from "../validation";

const phone = (label: string, required: boolean) =>
  z.preprocess(
    (v) => v ?? "",
    z
      .string()
      .trim()
      .max(30, "Keep phone numbers under 30 characters")
      .refine((v) => (v === "" ? !required : /^\+?[\d\s()-]{8,}$/.test(v)), `Enter a valid ${label}`),
  );

const link = z.preprocess(
  (v) => v ?? "",
  z
    .string()
    .trim()
    .max(400, "Keep links under 400 characters")
    .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "Enter a full link starting with https://"),
);

const companySchema = z.object({
  name: zRequired("Company name", 120),
  shortName: zRequired("Short name", 40),
  tagline: zText(200),
  phone: phone("phone number", true),
  altPhone: phone("phone number", false),
  whatsapp: phone("WhatsApp number", true),
  email: z.preprocess((v) => v ?? "", z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address"))),
  address: zRequired("Address", 300),
  mapUrl: link,
  hours: zText(120),
  facebook: link,
  instagram: link,
  youtube: link,
  bookingPrefix: z.preprocess(
    (v) => v ?? "",
    z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9]{2,6}$/, "Use 2 to 6 letters or numbers"),
  ),
});

const policySchema = z.object({
  airportFreeWaitingMinutes: zInt("Airport waiting time", 0, 600),
  railwayFreeWaitingMinutes: zInt("Railway waiting time", 0, 600),
  advancePercent: zInt("Advance", 0, 100),
  cancellation: zText(1000),
  notes: zLines(20, 300),
});

const paymentSchema = z.object({
  upiId: z.preprocess(
    (v) => v ?? "",
    z
      .string()
      .trim()
      .max(80)
      .refine((v) => v === "" || /^[\w.-]{2,}@[a-zA-Z][\w.-]{1,}$/.test(v), "Enter a UPI ID such as name@bank"),
  ),
  payeeName: zText(80),
  acceptedMethods: zLines(10, 40),
  note: zText(500),
});

/** Stores one settings document, layered over the defaults so no key is ever missing. */
async function upsertSetting(key: string, value: CompanySettings | BookingPolicy | PaymentSettings) {
  const json = value as unknown as Prisma.InputJsonValue;
  await db.siteSetting.upsert({ where: { key }, update: { value: json }, create: { key, value: json } });
  updateTag(TAGS.settings);
  refresh();
}

export async function saveCompanySettings(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("settings");
  const parsed = companySchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  await upsertSetting(SETTING_KEYS.company, { ...DEFAULT_SETTINGS.company, ...parsed.data });
  return ok("Company details saved.");
}

export async function saveBookingPolicy(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("settings");
  const parsed = policySchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  await upsertSetting(SETTING_KEYS.bookingPolicy, { ...DEFAULT_SETTINGS.bookingPolicy, ...parsed.data });
  return ok("Booking policies saved.");
}

export async function savePaymentSettings(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("settings");
  const parsed = paymentSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  await upsertSetting(SETTING_KEYS.payment, { ...DEFAULT_SETTINGS.payment, ...parsed.data });
  return ok("Payment settings saved.");
}
