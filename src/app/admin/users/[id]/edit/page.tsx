import { notFound, redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { PageHeader } from "../../../_ui";
import UserForm from "../../UserForm";

export const dynamic = "force-dynamic";

export default async function EditAdminUserPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") redirect("/login?next=/admin/users");
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id < 1) notFound();
  const [user] = await db.select({ id: users.id, name: users.name, phone: users.phone, email: users.email, role: users.role, isVerified: users.isVerified }).from(users).where(eq(users.id, id)).limit(1);
  if (!user) notFound();
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title={`ویرایش کاربر: ${user.name}`} icon="People" subtitle={`شناسه ${user.id} · ${user.phone}`} />
      <UserForm user={user} />
    </div>
  );
}
