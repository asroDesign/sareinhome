import { PageHeader } from "@/components/ui";
import type { Metadata } from "next";
import { getSessionUser } from "@/lib/auth";
import { Icon } from "@/components/Icon";
import ProfileForm from "./ProfileForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "تنظیمات حساب", robots: { index: false } };

export default async function AccountSettingsPage() {
  const user = (await getSessionUser())!;
  return (
    <div className="space-y-6">
      <PageHeader title="تنظیمات حساب" icon="Setting2" subtitle="ویرایش اطلاعات پروفایل شما" />
      <ProfileForm
        initial={{ name: user.name, email: "", bio: "", avatarUrl: user.avatarUrl ?? "" }}
      />
    </div>
  );
}
