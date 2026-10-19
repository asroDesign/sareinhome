import { blogInput } from "@/lib/blog-input";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { blogPosts } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });

  const { id } = await params;
  if (!Number.isSafeInteger(Number(id)) || Number(id) < 1) return NextResponse.json({ ok: false }, { status: 400 });
  try {
    const patch = blogInput(await req.json(), true) as Partial<typeof blogPosts.$inferInsert>;
    const [existing] = await db.select().from(blogPosts).where(eq(blogPosts.id, Number(id))).limit(1);
    if (!existing) return NextResponse.json({ ok: false }, { status: 404 });
    if (patch.isPublished && !existing.publishedAt) patch.publishedAt = new Date();
    const [row] = await db.update(blogPosts).set({ ...patch, updatedAt: new Date() }).where(eq(blogPosts.id, Number(id))).returning();
    return NextResponse.json({ ok: true, post: row });
  } catch (error) { return NextResponse.json({ ok: false, error: error instanceof Error && !("code" in error) ? error.message : "نامک تکراری یا اطلاعات نامعتبر" }, { status: 400 }); }

}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });

  const { id } = await params;
  await db.delete(blogPosts).where(eq(blogPosts.id, Number(id)));
  return NextResponse.json({ ok: true });
}
