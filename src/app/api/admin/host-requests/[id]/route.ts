import { NextResponse } from "next/server";
import { db } from "@/db";
import { hostProfiles, hostRequests, users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { sendTemplateSms } from "@/lib/sms";
import { notify } from "@/lib/notifications";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });

  const { id } = await params;
  const patch = (await req.json().catch(() => null)) as { status?: string; adminNote?: string } | null;
  if (!patch?.status) return NextResponse.json({ ok: false, error: "status لازم است" }, { status: 400 });

  const [row] = await db.update(hostRequests).set({
    status: patch.status,
    adminNote: patch.adminNote ?? null,
    reviewedAt: new Date(),
  }).where(eq(hostRequests.id, Number(id))).returning();

  if (!row) return NextResponse.json({ ok: false, error: "درخواست پیدا نشد" }, { status: 404 });

  // If approved, upgrade the user to host role
  if (patch.status === "approved") {
    await db.update(users).set({ role: "host" }).where(eq(users.id, row.userId));
    await db.insert(hostProfiles).values({ hostId: row.userId }).onConflictDoNothing();
    await sendTemplateSms("host_approved", row.phone, { hostName: row.fullName });
    await notify({
      userId: row.userId, kind: "booking_new",
      title: "پنل میزبان فعال شد",
      body: "درخواست شما تایید شد. اکنون می‌توانید اقامتگاه ثبت کنید.",
      url: "/host", icon: "/icon-192.png",
    });
  } else if (patch.status === "rejected") {
    await sendTemplateSms("host_rejected", row.phone, { hostName: row.fullName });
  }

  return NextResponse.json({ ok: true, request: row });
}
