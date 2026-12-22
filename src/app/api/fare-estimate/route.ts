import { NextResponse } from "next/server";
import { BookingError, estimateFare, fareRequestSchema } from "@/lib/fare-server";

// POST /api/fare-estimate — server-calculated fare for the booking form.
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const parsed = fareRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Some trip details are missing or invalid." }, { status: 422 });
  }
  try {
    return NextResponse.json({ estimate: await estimateFare(parsed.data) });
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json({ error: err.message, field: err.field }, { status: 422 });
    }
    console.error("[fare-estimate]", err);
    return NextResponse.json({ error: "Could not calculate the fare right now." }, { status: 500 });
  }
}
