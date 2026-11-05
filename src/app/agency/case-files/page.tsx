import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { agencies, caseFiles } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { Icon } from "@/components/Icon";
import { toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import NewCaseFileButton from "./NewCaseFileButton";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "فایل‌های مشتری", robots: { index: false } };

export default async function CaseFilesListPage() {
  const user = (await getSessionUser())!;
  const [agency] = user.role === "admin"
    ? await db.select().from(agencies).limit(1)
    : await db.select().from(agencies).where(eq(agencies.ownerId, user.id)).limit(1);

  if (!agency) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <Icon name="Buildings2" size={56} color="#cbd5e1" />
        <div className="mt-4 font-bold text-slate-800">آژانس شما ثبت نشده است</div>
        <p className="mt-1 text-xs text-slate-500">لطفاً با پشتیبانی تماس بگیرید</p>
      </div>
    );
  }

  const rows = await db
    .select({
      id: caseFiles.id, title: caseFiles.title, clientName: caseFiles.clientName,
      clientPhone: caseFiles.clientPhone, status: caseFiles.status, shareToken: caseFiles.shareToken,
      viewsCount: caseFiles.viewsCount, createdAt: caseFiles.createdAt, theme: caseFiles.theme,
      itemsCount: sql<number>`(select count(*)::int from case_file_items where case_file_id = ${caseFiles.id})`,
    })
    .from(caseFiles)
    .where(eq(caseFiles.agencyId, agency.id))
    .orderBy(desc(caseFiles.createdAt));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
            <Icon name="Folder2" size={26} color="#059669" variant="Bold" />
            فایل‌های مشتری
          </h1>
          <p className="mt-1 text-sm text-slate-500">مجموعه املاک انتخابی برای پرزنت به هر مشتری • {toFa(rows.length)} فایل</p>
        </div>
        <NewCaseFileButton />
      </div>

      <div className="rounded-2xl border border-emerald-200 bg-gradient-to-l from-emerald-50 to-teal-50 p-4">
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white">
            <Icon name="Bookmark2" size={20} color="#059669" variant="Bold" />
          </div>
          <div className="flex-1 text-xs text-emerald-900">
            <div className="flex items-center gap-2 font-bold"><Icon name="Bookmark2" size={15} /> راهنما — فایل مشتری چیست؟</div>
            <p className="mt-1 leading-6 text-emerald-800">
              برای هر مشتری، مجموعه‌ای از املاک منتخب را در یک «فایل» جمع کنید و لینک اختصاصی آن را برای مشتری ارسال کنید.
              مشتری می‌تواند به هر ملک واکنش (پسندید / نپسندید / علاقه‌مند) و یادداشت اضافه کند —
              شما همه بازخوردها را در همین پنل می‌بینید.
            </p>
          </div>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Icon name="Folder2" size={56} color="#cbd5e1" />
          <div className="mt-4 font-bold text-slate-800">هنوز فایلی نساخته‌اید</div>
          <p className="mt-1 text-xs text-slate-500">اولین فایل مشتری خود را ایجاد کنید</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {rows.map((f) => (
            <div key={f.id} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:shadow-lg">
              <div className={`h-24 bg-gradient-to-br ${themeToGradient(f.theme)} p-4 text-white`}>
                <div className="flex items-start justify-between">
                  <Icon name="Folder2" size={28} color="white" variant="Bold" />
                  <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold backdrop-blur">{statusLabel(f.status)}</span>
                </div>
                <div className="mt-2 line-clamp-1 text-sm font-extrabold">{f.title}</div>
              </div>
              <div className="p-4">
                {f.clientName ? (
                  <div className="flex items-center gap-2 text-xs">
                    <Icon name="User" size={14} color="#64748b" />
                    <span className="font-bold text-slate-700">{f.clientName}</span>
                    {f.clientPhone ? <span className="text-slate-500 font-num">{f.clientPhone}</span> : null}
                  </div>
                ) : (
                  <div className="text-xs text-slate-400">بدون مشتری مشخص</div>
                )}
                <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px]">
                  <div className="rounded-lg bg-slate-50 p-2">
                    <div className="text-slate-500">املاک</div>
                    <div className="font-bold text-slate-800 font-num">{toFa(f.itemsCount)}</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2">
                    <div className="text-slate-500">بازدید</div>
                    <div className="font-bold text-emerald-700 font-num">{toFa(f.viewsCount)}</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2">
                    <div className="text-slate-500">تاریخ</div>
                    <div className="font-bold text-slate-700 text-[9px]">{formatJalali(f.createdAt)}</div>
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  <Link href={`/agency/case-files/${f.id}`} className="flex-1 rounded-lg bg-emerald-600 py-2 text-center text-xs font-bold text-white hover:bg-emerald-700">
                    ویرایش
                  </Link>
                  <Link href={`/f/${f.shareToken}`} target="_blank" className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50" title="مشاهده به‌عنوان مشتری">
                    <Icon name="Eye" size={14} color="#64748b" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function themeToGradient(t: string) {
  const map: Record<string, string> = {
    emerald: "from-emerald-500 to-teal-600",
    indigo: "from-indigo-500 to-purple-600",
    amber: "from-amber-500 to-orange-600",
    rose: "from-rose-500 to-pink-600",
    slate: "from-slate-700 to-slate-900",
  };
  return map[t] ?? map.emerald;
}
function statusLabel(s: string) {
  return s === "active" ? "فعال" : s === "closed" ? "بسته" : s === "draft" ? "پیش‌نویس" : s;
}
