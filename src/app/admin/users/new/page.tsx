import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { PageHeader } from "../../_ui";
import UserForm from "../UserForm";

export const dynamic = "force-dynamic";

export default async function NewAdminUserPage() {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") redirect("/login?next=/admin/users/new");
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="ایجاد کاربر" icon="People" subtitle="مشخصات ورود، نقش و وضعیت حساب را ثبت کنید." />
      <UserForm />
    </div>
  );
}
