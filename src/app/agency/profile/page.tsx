import Link from "next/link";
import { db } from "@/db";
import { agencies } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";

export default async function AgencyProfilePage() {
  const user = (await getSessionUser())!;
  const [agency] = user.role === "admin"
    ? await db.select().from(agencies).limit(1)
    : await db.select().from(agencies).where(eq(agencies.ownerId, user.id)).limit(1);

  if (!agency) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <Icon name="Buildings2" size={56} color="#cbd5e1" />
        <div className="mt-4 font-bold text-slate-800">آژانس شما ثبت نشده است</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
        <Icon name="Buildings2" size={26} color="#6366f1" variant="Bold" />
        پروفایل آژانس
      </h1>
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="نام آژانس" value={agency.name} />
          <Field label="شهر" value={agency.city ?? "—"} />
          <Field label="تلفن" value={agency.phone ?? "—"} />
          <Field label="آدرس" value={agency.address ?? "—"} />
          <Field label="ساعات کاری" value={agency.workingHours ?? "—"} />
          <Field label="Slug صفحه" value={agency.slug} mono />
        </div>
        <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4">
          <Link href={`/agencies/${agency.slug}`} target="_blank" className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white">مشاهده صفحه عمومی ↗</Link>
          <Link href="/support" className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700">ویرایش از طریق پشتیبانی</Link>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <div className="text-[10px] font-bold text-slate-500">{label}</div>
      <div className={`mt-1 rounded-lg bg-slate-50 px-3 py-2 text-sm ${mono ? "font-mono" : ""}`}>{value}</div>
    </div>
  );
}
