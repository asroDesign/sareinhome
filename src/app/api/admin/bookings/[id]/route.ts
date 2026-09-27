import { NextResponse } from "next/server";
import { db } from "@/db";
import { bookings, properties, users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { sendTemplateSms } from "@/lib/sms";
import { notify } from "@/lib/notifications";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });
  const { id } = await params;
  const patch = await req.json();

  const [before] = await db.select().from(bookings).where(eq(bookings.id, Number(id))).limit(1);
  const [row] = await db.update(bookings).set(patch).where(eq(bookings.id, Number(id))).returning();

  // Fire cancellation events if status changed to cancelled
  if (before && before.status !== "cancelled" && patch.status === "cancelled") {
    const [prop] = await db.select().from(properties).where(eq(properties.id, row.propertyId)).limit(1);

    // SMS + push to guest
    await sendTemplateSms("booking_cancelled_for_guest", row.guestPhone, {
      guestName: row.guestName, bookingId: row.id,
    });

    // SMS + push to host
    if (row.hostId) {
      const [host] = await db.select().from(users).where(eq(users.id, row.hostId)).limit(1);
      if (host) {
        await sendTemplateSms("booking_cancelled_for_host", host.phone, {
          hostName: host.name, guestName: row.guestName, bookingId: row.id,
          propertyTitle: prop?.title ?? "-",
        });
        await notify({
          userId: host.id, kind: "booking_cancelled",
          title: "❌ رزرو لغو شد",
          body: `رزرو #${row.id} — ${prop?.title ?? ""}`,
          url: "/host/bookings", icon: "❌",
        });
      }
    }
  }

  return NextResponse.json({ ok: true, booking: row });
}
