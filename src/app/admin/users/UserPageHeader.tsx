import Link from "next/link";
import { Icon, type IconName } from "@/components/Icon";

export default function UserPageHeader({ title, subtitle, icon = "People" }: { title: string; subtitle: string; icon?: IconName }) {
  return (
    <header className="space-y-3">
      <Link href="/admin/users" className="btn btn-ghost btn-xs -mr-2 text-base-content/55 hover:text-primary">
        <Icon name="ArrowLeft2" size={15} /> بازگشت به کاربران
      </Link>
      <div className="flex items-center gap-4 rounded-3xl border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary"><Icon name={icon} size={25} /></span>
        <div className="min-w-0">
          <div className="text-[11px] font-bold text-primary">مدیریت کاربران</div>
          <h1 className="mt-1 text-xl font-black text-base-content sm:text-2xl">{title}</h1>
          <p className="mt-1 text-xs leading-6 text-base-content/55">{subtitle}</p>
        </div>
      </div>
    </header>
  );
}
