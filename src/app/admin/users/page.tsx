import { PageHeader } from "@/components/ui";
import Link from "next/link";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { formatMoney, toFa } from "@/lib/format";
import { Icon } from "@/components/Icon";
import UserActions from "./UserActions";
import { SelectInput, TextInput } from "@/components/forms";

export const dynamic = "force-dynamic";

export default async function UsersAdminPage({ searchParams }: { searchParams: Promise<{ q?: string; role?: string; verified?: string }> }) {
  const params = await searchParams;
  const wheres: SQL[] = [];
  const q = params.q?.trim();
  if (q) wheres.push(or(ilike(users.name, `%${q}%`), ilike(users.phone, `%${q}%`), ilike(users.email, `%${q}%`))!);
  if (["user", "agency", "host", "admin"].includes(params.role ?? "")) wheres.push(eq(users.role, params.role!));
  if (params.verified === "yes") wheres.push(eq(users.isVerified, true));
  if (params.verified === "no") wheres.push(eq(users.isVerified, false));

  const [list, statsRows] = await Promise.all([
    db.select({ id: users.id, name: users.name, phone: users.phone, email: users.email, role: users.role, walletBalance: users.walletBalance, isVerified: users.isVerified, createdAt: users.createdAt })
      .from(users).where(wheres.length ? and(...wheres) : undefined).orderBy(desc(users.createdAt)).limit(200),
    db.execute<{ total: number; verified: number; hosts: number; admins: number }>(sql`
      select count(*)::int as total,
        count(*) filter (where is_verified = true)::int as verified,
        count(*) filter (where role = 'host')::int as hosts,
        count(*) filter (where role = 'admin')::int as admins
      from users
    `).then((result) => result.rows),
  ]);
  const stats = statsRows[0] ?? { total: 0, verified: 0, hosts: 0, admins: 0 };

  return (
    <div className="space-y-6">
      <PageHeader title="کاربران سامانه" icon="People" subtitle="پروفایل، نقش، اطلاعات تماس و وضعیت تأیید حساب‌ها" action={{ href: "/admin/users/new", label: "ایجاد کاربر" }} />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="آمار کاربران">
        <StatCard icon="People" label="کل کاربران" value={stats.total} tone="primary" />
        <StatCard icon="BadgeCheck" label="حساب‌های تاییدشده" value={stats.verified} tone="success" />
        <StatCard icon="House2" label="میزبان‌ها" value={stats.hosts} tone="warning" />
        <StatCard icon="Lock1" label="مدیران" value={stats.admins} tone="info" />
      </section>

      <section className="overflow-hidden rounded-box shadow-md bg-base-100">
        <div className="border-b border-base-200 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-box bg-base-200 text-base-content/65"><Icon name="SearchNormal1" size={17} /></span>
            <div><h2 className="text-sm font-semibold text-base-content">پیدا کردن کاربر</h2><p className="mt-1 text-xs text-base-content/65">جستجو و فیلتر بر اساس اطلاعات حساب</p></div>
          </div>
        </div>
        <form method="get" className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-[minmax(240px,1fr)_220px_220px_auto_auto] sm:p-5">
          <div className="flex w-full min-w-0 items-center gap-2 rounded-field border border-base-300 bg-base-100 px-4 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/20">
            <Icon name="SearchNormal1" size={16} className="shrink-0 text-base-content/65" />
            <TextInput name="q" defaultValue={q ?? ""} placeholder="نام، شماره موبایل یا ایمیل" aria-label="جستجوی کاربر" className="min-w-0 flex-1 border-0 bg-transparent px-0 shadow-none focus:shadow-none" />
          </div>
          <SelectInput name="role" defaultValue={params.role ?? ""} aria-label="فیلتر نقش" className="w-full">
            <option value="">همه نقش‌ها</option><option value="user">کاربر عادی</option><option value="agency">آژانس</option><option value="host">میزبان</option><option value="admin">مدیر سامانه</option>
          </SelectInput>
          <SelectInput name="verified" defaultValue={params.verified ?? ""} aria-label="فیلتر وضعیت تایید" className="w-full">
            <option value="">همه وضعیت‌ها</option><option value="yes">تایید شده</option><option value="no">تایید نشده</option>
          </SelectInput>
          <button className="btn btn-primary"><Icon name="SearchNormal1" size={16} /> جستجو</button>
          <Link href="/admin/users" className="btn btn-ghost border border-base-300">پاک‌کردن</Link>
        </form>
      </section>

      <section className="space-y-3" aria-label="فهرست کاربران">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <h2 className="font-semibold text-base-content">فهرست کاربران</h2>
          <span className="badge badge-ghost px-3 py-3">نمایش {toFa(list.length)} از {toFa(stats.total)} حساب</span>
        </div>
        {list.length ? (
          <div className="hidden overflow-x-auto rounded-box bg-base-100 shadow-md lg:block">
            <table className="table table-sm">
              <thead>
                <tr className="text-xs text-base-content/65">
                  <th className="font-medium">کاربر</th>
                  <th className="font-medium">نقش</th>
                  <th className="font-medium">تماس</th>
                  <th className="font-medium">وضعیت تایید</th>
                  <th className="font-medium">موجودی کیف پول</th>
                  <th className="font-medium">عضویت</th>
                  <th className="font-medium text-left">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {list.map((user) => (
                  <tr key={user.id} className="hover:bg-base-200/50">
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-box bg-primary/10 font-semibold text-primary">{user.name.trim().slice(0, 1) || "؟"}</div>
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-base-content">{user.name}</div>
                          <div className="text-2xs text-base-content/60 font-num">شناسه {toFa(user.id)}</div>
                        </div>
                      </div>
                    </td>
                    <td><RoleBadge role={user.role} /></td>
                    <td>
                      <div className="text-xs"><b dir="ltr" className="font-mono font-num text-base-content/80">{user.phone}</b></div>
                      <div className="max-w-56 truncate text-2xs text-base-content/60" dir="ltr">{user.email ?? "ایمیل ثبت نشده"}</div>
                    </td>
                    <td>
                      {user.isVerified ? <span className="badge badge-success badge-outline badge-sm gap-1"><Icon name="BadgeCheck" size={13} /> تایید شده</span> : <span className="badge badge-warning badge-outline badge-sm">نیازمند تایید</span>}
                    </td>
                    <td className="text-xs font-semibold font-num whitespace-nowrap">{formatMoney(user.walletBalance)}</td>
                    <td className="text-xs whitespace-nowrap font-num">{new Date(user.createdAt).toLocaleDateString("fa-IR")}</td>
                    <td>
                      <div className="flex items-center justify-end gap-2 whitespace-nowrap">
                        <Link href={`/admin/users/${user.id}/edit`} className="btn btn-primary btn-sm"><Icon name="Edit2" size={15} /> ویرایش</Link>
                        <UserActions id={user.id} isVerified={user.isVerified} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        {list.length ? list.map((user) => (
          <article key={user.id} className="group lg:hidden rounded-box shadow-md bg-base-100 transition hover:shadow-lg">
            <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center">
              <div className="flex min-w-0 flex-1 items-start gap-4">
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-box bg-primary/10 text-xl font-semibold text-primary ring-1 ring-primary/10">{user.name.trim().slice(0, 1) || "؟"}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate font-semibold text-base-content">{user.name}</h3>
                    <span className="badge badge-ghost badge-sm font-num">شناسه {toFa(user.id)}</span>
                    <RoleBadge role={user.role} />
                    {user.isVerified ? <span className="badge badge-success badge-outline badge-sm gap-1"><Icon name="BadgeCheck" size={13} /> تایید شده</span> : <span className="badge badge-warning badge-outline badge-sm">نیازمند تایید</span>}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-base-content/60">
                    <span className="inline-flex items-center gap-1.5"><Icon name="Call" size={14} className="text-base-content/65" /><b dir="ltr" className="font-mono font-num text-base-content/80">{user.phone}</b></span>
                    <span className="inline-flex min-w-0 items-center gap-1.5"><Icon name="Sms" size={14} className="text-base-content/65" /><b dir="ltr" className="max-w-56 truncate font-normal text-base-content/75">{user.email ?? "ایمیل ثبت نشده"}</b></span>
                    <span className="inline-flex items-center gap-1.5"><Icon name="Calendar1" size={14} className="text-base-content/65" />عضویت {new Date(user.createdAt).toLocaleDateString("fa-IR")}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-base-200 pt-4 lg:min-w-[390px] lg:justify-end lg:border-r lg:border-t-0 lg:pr-5 lg:pt-0">
                <div className="min-w-32 rounded-box bg-primary/5 px-3 py-2.5">
                  <div className="text-2xs font-medium text-base-content/65">موجودی کیف پول</div>
                  <div className="mt-1 text-sm font-semibold text-base-content font-num">{formatMoney(user.walletBalance)}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/admin/users/${user.id}/edit`} className="btn btn-primary btn-sm"><Icon name="Edit2" size={15} /> ویرایش حساب</Link>
                  <UserActions id={user.id} isVerified={user.isVerified} />
                </div>
              </div>
            </div>
          </article>
        )) : (
          <div className="rounded-box border border-dashed border-base-300 bg-base-100 px-6 py-14 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-box bg-base-200 text-base-content/65"><Icon name="SearchZoomOut" size={25} /></span>
            <h3 className="mt-4 font-semibold text-base-content">کاربری پیدا نشد</h3>
            <p className="mt-1 text-xs text-base-content/65">عبارت جستجو یا فیلترها را تغییر دهید و دوباره امتحان کنید.</p>
          </div>
        )}
        {list.length === 200 ? <p className="px-2 text-center text-xs text-base-content/65">برای نمایش نتایج بیشتر، جستجو یا فیلتر دقیق‌تری انتخاب کنید.</p> : null}
      </section>
    </div>
  );
}

function StatCard({ icon, label, value, tone }: { icon: "People" | "BadgeCheck" | "House2" | "Lock1"; label: string; value: number; tone: "primary" | "success" | "warning" | "info" }) {
  const tones = {
    primary: "bg-primary/10 text-primary",
    success: "bg-primary/10 text-primary",
    warning: "bg-warning/15 text-warning",
    info: "bg-info/10 text-info",
  };
  return (
    <div className="card rounded-box shadow-md bg-base-100">
      <div className="card-body flex-row items-center gap-4 p-4 sm:p-5">
        <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-box ${tones[tone]}`}><Icon name={icon} size={21} /></span>
        <div><div className="text-xs font-semibold text-base-content/65">{label}</div><div className="mt-1 text-2xl font-semibold text-base-content font-num">{toFa(value)}</div></div>
      </div>
    </div>
  );
}

function RoleBadge({ role }: { role: string }) {
  const meta: Record<string, { label: string; className: string }> = {
    user: { label: "کاربر عادی", className: "badge-ghost" },
    agency: { label: "آژانس", className: "badge-info badge-outline" },
    host: { label: "میزبان", className: "badge-warning badge-outline" },
    admin: { label: "مدیر سامانه", className: "badge-error badge-outline" },
  };
  const item = meta[role] ?? { label: role, className: "badge-ghost" };
  return <span className={`badge badge-sm ${item.className}`}>{item.label}</span>;
}
