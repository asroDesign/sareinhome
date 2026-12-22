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
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-base-content">
          <Icon name="Setting2" size={26} color="#059669" variant="Bold" />
          تنظیمات حساب
        </h1>
        <p className="mt-1 text-sm text-base-content/60">ویرایش اطلاعات پروفایل شما</p>
      </div>
      <ProfileForm
        initial={{ name: user.name, email: "", bio: "", avatarUrl: user.avatarUrl ?? "" }}
      />
    </div>
  );
}
