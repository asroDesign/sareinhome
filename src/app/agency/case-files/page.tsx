import { PageHeader } from "@/components/ui";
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
      <div className="rounded-box border border-dashed border-base-300 bg-base-100 p-12 text-center">
        <Icon name="Buildings2" size={56} color="#cbd5e1" />
        <div className="mt-4 font-medium text-base-content">آژانس شما ثبت نشده است</div>
        <p className="mt-1 text-xs text-base-content/60">لطفاً با پشتیبانی تماس بگیرید</p>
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
        <PageHeader title="فایل‌های مشتری" icon="Folder2" subtitle={`مجموعه املاک انتخابی برای پرزنت به هر مشتری • ${toFa(rows.length)} فایل`} />
        <NewCaseFileButton />
      </div>

      <div className="rounded-field border border-base-300 bg-base-100 p-4">
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-box bg-base-100">
            <Icon name="Bookmark2" size={20} color="#059669" />
          </div>
          <div className="flex-1 text-xs text-primary">
            <div className="flex items-center gap-2 font-medium"><Icon name="Bookmark2" size={15} /> راهنما — فایل مشتری چیست؟</div>
            <p className="mt-1 leading-6 text-primary">
              برای هر مشتری، مجموعه‌ای از املاک منتخب را در یک «فایل» جمع کنید و لینک اختصاصی آن را برای مشتری ارسال کنید.
              مشتری می‌تواند به هر ملک واکنش (پسندید / نپسندید / علاقه‌مند) و یادداشت اضافه کند —
              شما همه بازخوردها را در همین پنل می‌بینید.
            </p>
          </div>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-box border border-dashed border-base-300 bg-base-100 p-12 text-center">
          <Icon name="Folder2" size={56} color="#cbd5e1" />
          <div className="mt-4 font-medium text-base-content">هنوز فایلی نساخته‌اید</div>
          <p className="mt-1 text-xs text-base-content/60">اولین فایل مشتری خود را ایجاد کنید</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {rows.map((f) => (
            <div key={f.id} className="group overflow-hidden rounded-box shadow-md bg-base-100 transition ">
              <div className={`h-24 bg-gradient-to-br ${themeToGradient(f.theme)} p-4 text-white`}>
                <div className="flex items-start justify-between">
                  <Icon name="Folder2" size={28} color="white" />
                  <span className="rounded-full bg-white/20 px-2 py-0.5 text-2xs font-medium backdrop-blur">{statusLabel(f.status)}</span>
                </div>
                <div className="mt-2 line-clamp-1 text-sm font-semibold">{f.title}</div>
              </div>
              <div className="p-4">
                {f.clientName ? (
                  <div className="flex items-center gap-2 text-xs">
                    <Icon name="User" size={14} color="#64748b" />
                    <span className="font-medium text-base-content">{f.clientName}</span>
                    {f.clientPhone ? <span className="text-base-content/60 font-num">{f.clientPhone}</span> : null}
                  </div>
                ) : (
                  <div className="text-xs text-base-content/65">بدون مشتری مشخص</div>
                )}
                <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-field bg-base-200/60 p-2">
                    <div className="text-base-content/60">املاک</div>
                    <div className="font-medium text-base-content font-num">{toFa(f.itemsCount)}</div>
                  </div>
                  <div className="rounded-field bg-base-200/60 p-2">
                    <div className="text-base-content/60">بازدید</div>
                    <div className="font-medium text-primary font-num">{toFa(f.viewsCount)}</div>
                  </div>
                  <div className="rounded-field bg-base-200/60 p-2">
                    <div className="text-base-content/60">تاریخ</div>
                    <div className="font-medium text-base-content text-2xs">{formatJalali(f.createdAt)}</div>
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  <Link href={`/agency/case-files/${f.id}`} className="btn btn-primary btn-sm flex-1">
                    ویرایش
                  </Link>
                  <Link href={`/f/${f.shareToken}`} target="_blank" className="btn btn-secondary btn-outline btn-sm" title="مشاهده به‌عنوان مشتری">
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
    emerald: "from-success to-secondary",
    indigo: "from-info to-primary",
    amber: "from-warning to-accent",
    rose: "from-error to-warning",
    slate: "bg-neutral bg-neutral",
  };
  return map[t] ?? map.emerald;
}
function statusLabel(s: string) {
  return s === "active" ? "فعال" : s === "closed" ? "بسته" : s === "draft" ? "پیش‌نویس" : s;
}
