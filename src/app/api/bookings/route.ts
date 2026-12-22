import { NextResponse } from "next/server";
import { bookingRequestSchema, createBooking } from "@/lib/booking";
import { BookingError } from "@/lib/fare-server";
import { clientKey, rateLimit } from "@/lib/rate-limit";

// POST /api/bookings — creates a booking REQUEST (status PENDING).
// The agency confirms availability and the final fare from the admin dashboard.
export async function POST(request: Request) {
  if (!rateLimit(`booking:${clientKey(request)}`, 8, 10 * 60_000)) {
    return NextResponse.json(
      { error: "Too many requests from this device. Please call us to complete your booking." },
      { status: 429 },
    );
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const parsed = bookingRequestSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return NextResponse.json({ error: "Please check the highlighted fields.", fieldErrors }, { status: 422 });
  }
  try {
    const booking = await createBooking(parsed.data);
    return NextResponse.json({ booking }, { status: 201 });
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json(
        { error: err.message, fieldErrors: err.field ? { [err.field]: err.message } : {} },
        { status: 422 },
      );
    }
    console.error("[bookings]", err);
    return NextResponse.json({ error: "We could not save your booking. Please try again or call us." }, { status: 500 });
  }
}
