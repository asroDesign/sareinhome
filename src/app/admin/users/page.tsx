import { db } from "@/db";
import { users } from "@/db/schema";
import { desc } from "drizzle-orm";
import { formatPrice, toFa } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { Badge, Card, PageHeader, TD, TH, Table } from "../_ui";
import UserActions from "./UserActions";

export const dynamic = "force-dynamic";

export default async function UsersAdminPage() {
  const list = await db.select().from(users).orderBy(desc(users.createdAt)).limit(200);

  return (
    <div className="space-y-6">
      <PageHeader title="مدیریت کاربران" icon="People" subtitle={`${toFa(list.length)} کاربر`} />
      <Card>
        <Table
          head={<tr><TH>#</TH><TH>نام</TH><TH>موبایل</TH><TH>ایمیل</TH><TH>نقش</TH><TH>موجودی کیف پول</TH><TH>وضعیت</TH><TH>عملیات</TH></tr>}
        >
          {list.map((u) => (
            <tr key={u.id} className="hover:bg-slate-50">
              <TD className="font-num text-slate-500">{toFa(u.id)}</TD>
              <TD className="font-bold text-slate-800">{u.name}</TD>
              <TD className="font-mono font-num text-slate-600">{u.phone}</TD>
              <TD className="text-slate-500">{u.email ?? "—"}</TD>
              <TD>{roleBadge(u.role)}</TD>
              <TD className="font-bold text-emerald-700 font-num">{formatPrice(u.walletBalance)}</TD>
              <TD>{u.isVerified ? <Badge color="green"><Icon name="TickCircle" size={12} /> تایید شده</Badge> : <Badge color="slate">در انتظار</Badge>}</TD>
              <TD><UserActions id={u.id} role={u.role} isVerified={u.isVerified} /></TD>
            </tr>
          ))}
        </Table>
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
