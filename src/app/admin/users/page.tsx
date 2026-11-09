import { db } from "@/db";
import { users } from "@/db/schema";
import { and, desc, ilike, or, eq, type SQL } from "drizzle-orm";
import Link from "next/link";
import { formatPrice, toFa } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { Badge, Card, PageHeader, TD, TH, Table } from "../_ui";
import UserActions from "./UserActions";

export const dynamic = "force-dynamic";

export default async function UsersAdminPage({ searchParams }: { searchParams: Promise<{ q?: string; role?: string; verified?: string }> }) {
  const params = await searchParams;
  const wheres: SQL[] = [];
  const q = params.q?.trim();
  if (q) wheres.push(or(ilike(users.name, `%${q}%`), ilike(users.phone, `%${q}%`), ilike(users.email, `%${q}%`))!);
  if (["user", "agency", "host", "admin"].includes(params.role ?? "")) wheres.push(eq(users.role, params.role!));
  if (params.verified === "yes") wheres.push(eq(users.isVerified, true));
  if (params.verified === "no") wheres.push(eq(users.isVerified, false));
  const list = await db.select().from(users).where(wheres.length ? and(...wheres) : undefined).orderBy(desc(users.createdAt)).limit(200);

  return (
    <div className="space-y-6">
      <PageHeader title="مدیریت کاربران" icon="People" subtitle={`نمایش ${toFa(list.length)} کاربر`} action={{ href: "/admin/users/new", label: "ایجاد کاربر" }} />
      <Card>
        <form method="get" className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl bg-base-200/55 p-3">
          <label className="input input-bordered input-sm flex min-w-52 flex-1 items-center gap-2 bg-base-100">
            <Icon name="SearchNormal1" size={15} className="text-base-content/45" />
            <input name="q" defaultValue={q ?? ""} placeholder="جستجوی نام، موبایل یا ایمیل" />
          </label>
          <select name="role" defaultValue={params.role ?? ""} className="select select-bordered select-sm bg-base-100">
            <option value="">همه نقش‌ها</option><option value="user">کاربر</option><option value="agency">آژانس</option><option value="host">میزبان</option><option value="admin">مدیر</option>
          </select>
          <select name="verified" defaultValue={params.verified ?? ""} className="select select-bordered select-sm bg-base-100">
            <option value="">همه وضعیت‌ها</option><option value="yes">تایید شده</option><option value="no">در انتظار تایید</option>
          </select>
          <button className="btn btn-primary btn-sm"><Icon name="SearchNormal1" size={14} /> اعمال فیلتر</button>
          <Link href="/admin/users" className="btn btn-ghost btn-sm">پاک‌کردن</Link>
        </form>
        {list.length ? (
          <Table tableClassName="min-w-[980px]" head={<tr><TH>#</TH><TH>کاربر</TH><TH>اطلاعات تماس</TH><TH>نقش</TH><TH>موجودی کیف پول</TH><TH>وضعیت</TH><TH>عملیات</TH></tr>}>
            {list.map((u) => (
              <tr key={u.id} className="hover:bg-base-200/60">
                <TD className="font-num text-base-content/50">{toFa(u.id)}</TD>
                <TD><div className="font-bold text-base-content">{u.name}</div><div className="mt-1 text-[10px] text-base-content/45">عضویت {new Date(u.createdAt).toLocaleDateString("fa-IR")}</div></TD>
                <TD><div dir="ltr" className="w-fit font-mono font-num text-base-content/75">{u.phone}</div><div dir="ltr" className="mt-1 max-w-56 truncate text-left text-[10px] text-base-content/45">{u.email ?? "—"}</div></TD>
                <TD>{roleBadge(u.role)}</TD>
                <TD className="font-bold text-success font-num">{formatPrice(u.walletBalance)}</TD>
                <TD>{u.isVerified ? <Badge color="green"><Icon name="TickCircle" size={12} /> تایید شده</Badge> : <Badge color="slate">در انتظار</Badge>}</TD>
                <TD><div className="flex min-w-48 flex-wrap items-center gap-2"><Link href={`/admin/users/${u.id}/edit`} className="btn btn-primary btn-xs"><Icon name="Edit2" size={13} /> ویرایش</Link><UserActions id={u.id} role={u.role} isVerified={u.isVerified} /></div></TD>
              </tr>
            ))}
          </Table>
        ) : <div className="rounded-2xl border border-dashed border-base-300 p-10 text-center text-sm text-base-content/50">کاربری با این فیلترها پیدا نشد.</div>}
      </Card>
    </div>
  );
}

function roleBadge(role: string) {
  const map: Record<string, { c: "green" | "amber" | "rose" | "slate" | "indigo" | "cyan"; t: string }> = {
    user: { c: "slate", t: "کاربر" },
    agency: { c: "indigo", t: "آژانس" },
    admin: { c: "rose", t: "مدیر" },
    host: { c: "cyan", t: "میزبان" },
  };
  const m = map[role] ?? { c: "slate" as const, t: role };
  return <Badge color={m.c}>{m.t}</Badge>;
}
