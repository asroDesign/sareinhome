import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { hostProfiles, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { formatJalali } from "@/lib/jalali";
import { toFa } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader, TD, TH, Table } from "../_ui";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export default async function AdminHostsPage() {
  const user = await getSessionUser(); if (!user || user.role !== "admin") redirect("/login");
  const hosts = await db.select({ user: users, profile: hostProfiles }).from(users).leftJoin(hostProfiles, eq(hostProfiles.hostId, users.id)).where(eq(users.role, "host")).orderBy(desc(users.createdAt));
  return <div className="space-y-5">
    <PageHeader title="پرونده میزبانان" subtitle={`${toFa(hosts.length)} میزبان · احراز هویت، حساب تسویه و شرایط همکاری`} />
    {!hosts.length ? <EmptyState title="میزبانی ثبت نشده است" /> : <Card><Table head={<tr><TH>میزبان</TH><TH>نوع پرونده</TH><TH>وضعیت احراز</TH><TH>حساب تسویه</TH><TH>فعالیت</TH><TH>عضویت</TH><TH>جزئیات</TH></tr>}>
      {hosts.map(({ user: host, profile }) => <tr key={host.id} className="hover:bg-base-200/60"><TD><b>{host.name}</b><div dir="ltr" className="mt-1 text-[11px] text-base-content/60">{host.phone}</div></TD>
        <TD>{profile?.entityType === "legal" ? "حقوقی" : "حقیقی"}</TD>
        <TD><Badge color={profile?.identityStatus === "verified" ? "green" : profile?.identityStatus === "submitted" ? "indigo" : profile?.identityStatus === "needs_info" ? "amber" : "slate"}>{kycLabel(profile?.identityStatus ?? "incomplete")}</Badge></TD>
        <TD>{profile?.iban ? <span dir="ltr">{maskIban(profile.iban)}</span> : <span className="text-base-content/65">ثبت نشده</span>}</TD>
        <TD>{profile?.activityBlocked ? <Badge color="rose">متوقف</Badge> : <Badge color="green">فعال</Badge>}</TD>
        <TD className="text-base-content/60">{formatJalali(host.createdAt, { withTime: true })}</TD><TD><Link href={`/admin/hosts/${host.id}`} className="rounded-lg bg-neutral px-3 py-2 text-xs font-bold text-white">مشاهده پرونده</Link></TD>
      </tr>)}
    </Table></Card>}
  </div>;
}
function kycLabel(value: string) { return ({ incomplete: "تکمیل نشده", submitted: "در انتظار بررسی", verified: "تأیید شده", needs_info: "نیازمند اطلاعات" } as Record<string, string>)[value] ?? value; }
function maskIban(value: string) { return `${value.slice(0, 4)}••••••••••••••••${value.slice(-4)}`; }
