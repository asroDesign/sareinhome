import { getSiteSettings } from "@/lib/settings";
import { Card, PageHeader } from "../_ui";
import SettingsForm from "./SettingsForm";

export const dynamic = "force-dynamic";

export default async function SettingsAdminPage() {
  const s = await getSiteSettings();
  return (
    <div className="space-y-6">
      <PageHeader title="تنظیمات عمومی سایت" icon="Setting2" subtitle="اطلاعات پایه، تماس و شبکه‌های اجتماعی" />
      <Card>
        <SettingsForm initial={s} />
      </Card>
    </div>
  );
}
