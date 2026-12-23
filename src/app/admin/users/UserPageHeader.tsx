import Link from "next/link";
import { Icon, type IconName } from "@/components/Icon";
import { PageHeader } from "@/components/ui";

export default function UserPageHeader({ title, subtitle, icon = "People" }: { title: string; subtitle: string; icon?: IconName }) {
  return (
    <div>
      <Link href="/admin/users" className="mb-4 inline-flex items-center gap-1 ds-small text-base-content/70 hover:text-primary">
        <Icon name="ArrowRight2" size={16} /> بازگشت به کاربران
      </Link>
      <PageHeader title={title} subtitle={subtitle} icon={icon} />
    </div>
  );
}
