import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import UserForm from "../UserForm";
import UserPageHeader from "../UserPageHeader";

export const dynamic = "force-dynamic";

export default async function NewAdminUserPage() {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") redirect("/login?next=/admin/users/new");
  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <UserPageHeader title="ایجاد حساب کاربری" subtitle="اطلاعات تماس، نقش و وضعیت تایید حساب تازه را تعیین کنید." icon="AddSquare" />
      <UserForm />
    </div>
  );
}
