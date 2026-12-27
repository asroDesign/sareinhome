import Link from "next/link";

export const CRM_TABS = [
  { key: "dashboard", href: "/dashboard/crm", label: "داشبورد" },
  { key: "contacts", href: "/dashboard/crm/contacts", label: "مشتریان" },
  { key: "agenda", href: "/dashboard/crm/agenda", label: "برنامه و آلارم‌ها" },
  { key: "listings", href: "/dashboard/crm/listings", label: "آگهی‌ها و فایل‌ها" },
] as const;

/** Section tabs shared by every CRM page. Plain links, so it works in server components. */
export function CrmTabs({ active }: { active: (typeof CRM_TABS)[number]["key"] }) {
  return (
    <nav className="tabs tabs-box w-fit max-w-full overflow-x-auto" aria-label="بخش‌های پیگیری مشتریان">
      {CRM_TABS.map((t) => (
        <Link key={t.key} href={t.href} className={`tab ${active === t.key ? "tab-active" : ""}`} aria-current={active === t.key ? "page" : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
