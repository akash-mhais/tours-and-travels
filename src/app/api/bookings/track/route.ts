import { NextResponse } from "next/server";
import { z } from "zod";
import { trackBooking } from "@/lib/booking";
import { clientKey, rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  reference: z.string().trim().min(6).max(24),
  phone: z.string().trim().min(10).max(16),
});

// POST /api/bookings/track — status lookup. Needs the reference AND the phone
// number used for the booking, and always answers the same way on a miss.
export async function POST(request: Request) {
  if (!rateLimit(`track:${clientKey(request)}`, 12, 10 * 60_000)) {
    return NextResponse.json({ error: "Too many attempts. Please try again in a few minutes." }, { status: 429 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter your booking reference and mobile number." }, { status: 422 });
  }
  const booking = await trackBooking(parsed.data.reference, parsed.data.phone);
  if (!booking) {
    return NextResponse.json(
      { error: "No booking matches that reference and mobile number." },
      { status: 404 },
    );
  }
  return NextResponse.json({ booking });
}
