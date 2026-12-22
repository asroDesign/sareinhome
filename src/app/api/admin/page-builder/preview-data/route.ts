import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getHomeData } from "@/lib/page-builder/home-data";

export const dynamic = "force-dynamic";

/** GET live homepage data for the builder canvas preview (admin only). */
export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });
  try {
    const data = await getHomeData();
    // Serialize Dates / strip anything the client preview does not need.
    return NextResponse.json({
      ok: true,
      data: JSON.parse(JSON.stringify(data)) as unknown,
    });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
}
