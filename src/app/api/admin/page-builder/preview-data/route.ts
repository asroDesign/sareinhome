import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { ALL_HOME_NEEDS, getCachedHomeData } from "@/lib/page-builder/home-data";

export const dynamic = "force-dynamic";

/** GET live homepage data for the builder canvas preview (admin only). */
export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });
  try {
    const data = await getCachedHomeData(ALL_HOME_NEEDS);
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
}
