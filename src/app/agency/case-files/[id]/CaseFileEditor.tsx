"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { Spinner } from "@/components/Loading";
import { formatPrice, toFa } from "@/lib/format";
import { propertyHref } from "@/lib/property-url";

type Item = {
  id: number;
  propertyId: number;
  title: string;
  slug: string;
  cover: string | null;
  price: number | null;
  rentPrice: number | null;
  mortgagePrice: number | null;
  dailyPrice: number | null;
  area: number | null;
  rooms: number | null;
  cityName: string | null;
  agentNote: string | null;
  clientReaction: string | null;
  clientNote: string | null;
};

function CaseFileEditorInner({ caseFileId, initial }: { caseFileId: number; initial: Item[] }) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>(initial);
  const [busyId, setBusyId] = useState<number | null>(null);

  const removeItem = async (itemId: number) => {
    if (!confirm("این ملک از فایل حذف شود؟")) return;
    setBusyId(itemId);
    try {
      await fetch(`/api/case-files/${caseFileId}/items?itemId=${itemId}`, { method: "DELETE" });
      setItems(items.filter((i) => i.id !== itemId));
      router.refresh();
    } finally { setBusyId(null); }
  };

  const saveNote = async (itemId: number, agentNote: string) => {
    setBusyId(itemId);
    try {
      await fetch(`/api/case-files/${caseFileId}/items?itemId=${itemId}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentNote }),
      });
    } finally { setBusyId(null); }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <Icon name="House2" size={20} color="#059669" variant="Bold" />
          املاک این فایل ({toFa(items.length)})
        </div>
        <Link href="/properties" className="flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
          <Icon name="SearchNormal1" size={14} color="#059669" />
          افزودن ملک جدید
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center">
          <Icon name="House2" size={40} color="#cbd5e1" />
          <div className="mt-3 font-bold text-slate-800">هنوز ملکی به این فایل اضافه نکرده‌اید</div>
          <p className="mt-1 text-xs text-slate-500">به صفحه هر ملک بروید و از دکمه «افزودن به فایل مشتری» استفاده کنید</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((it) => (
            <ItemRow
              key={it.id}
              item={it}
              busy={busyId === it.id}
              onRemove={() => removeItem(it.id)}
              onSaveNote={(n) => saveNote(it.id, n)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ItemRow({ item, busy, onRemove, onSaveNote }: {
  item: Item; busy: boolean;
  onRemove: () => void; onSaveNote: (n: string) => void;
}) {
  const [note, setNote] = useState(item.agentNote ?? "");
  const [saved, setSaved] = useState(false);

  const priceString = item.dailyPrice
    ? `${formatPrice(item.dailyPrice)}/شب`
    : item.rentPrice || item.mortgagePrice
      ? `ود ${formatPrice(item.mortgagePrice)}`
      : formatPrice(item.price);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3">
      <div className="flex flex-wrap items-start gap-3">
        <div className="h-24 w-32 shrink-0 overflow-hidden rounded-xl bg-slate-100">
          {item.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.cover} alt="" className="h-full w-full object-cover" />
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <Link href={propertyHref(item.slug)} target="_blank" className="line-clamp-1 font-bold text-slate-800 hover:text-emerald-700">{item.title}</Link>
          <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-slate-500">
            {item.cityName ? <span className="inline-flex items-center gap-1"><Icon name="MapPin" size={13} /> {item.cityName}</span> : null}
            {item.area ? <span className="inline-flex items-center gap-1 font-num"><Icon name="Ruler" size={13} /> {toFa(item.area)} متر</span> : null}
            {item.rooms ? <span className="inline-flex items-center gap-1 font-num"><Icon name="BedDouble" size={13} /> {toFa(item.rooms)} خواب</span> : null}
          </div>
          <div className="mt-1 font-bold text-emerald-700 font-num">{priceString}</div>

          {/* Agent note */}
          <div className="mt-3">
            <div className="mb-1 flex items-center gap-1 text-[10px] font-bold text-slate-500"><Icon name="DocumentText" size={13} /> یادداشت شخصی کارشناس (فقط برای شما)</div>
            <div className="flex gap-2">
              <input
                value={note}
                onChange={(e) => { setNote(e.target.value); setSaved(false); }}
                placeholder="مثلاً: مالک زیر قیمت می‌فروشد، آماده مذاکره..."
                className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
              />
              <button
                onClick={() => { onSaveNote(note); setSaved(true); setTimeout(() => setSaved(false), 1500); }}
                disabled={busy}
                className="rounded-lg bg-slate-800 px-3 py-1.5 text-[11px] font-bold text-white"
              >
                {saved ? <><Icon name="TickCircle" size={14} /> ذخیره شد</> : "ذخیره"}
              </button>
            </div>
          </div>

          {/* Client feedback */}
          {item.clientReaction ? (
            <div className={`mt-3 rounded-xl border p-2 text-xs ${
              item.clientReaction === "liked" || item.clientReaction === "interested"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}>
              <div className="flex items-center gap-1 text-[11px] font-bold">
                <Icon
                  name={item.clientReaction === "liked" || item.clientReaction === "interested" ? "Like1" : "Dislike"}
                  size={14}
                  color={item.clientReaction === "liked" || item.clientReaction === "interested" ? "#059669" : "#e11d48"}
                  variant="Bold"
                />
                واکنش مشتری: {reactionLabel(item.clientReaction)}
              </div>
              {item.clientNote ? <div className="mt-1 flex items-start gap-1"><Icon name="Messages2" size={13} className="mt-1 shrink-0" /> {item.clientNote}</div> : null}
            </div>
          ) : (
            <div className="mt-3 text-[10px] text-slate-400">مشتری هنوز واکنشی ثبت نکرده</div>
          )}
        </div>

        <button onClick={onRemove} disabled={busy} className="grid h-8 w-8 place-items-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50" title="حذف از فایل">
          {busy ? <Spinner size={14} /> : <Icon name="Trash" size={16} color="#e11d48" />}
        </button>
      </div>
    </div>
  );
}

function reactionLabel(r: string) {
  const m: Record<string, string> = {
    liked: "پسندیدم", interested: "علاقه‌مندم",
    disliked: "نپسندیدم", rejected: "رد",
  };
  return m[r] ?? r;
}

function CopyLink({ shareUrl }: { shareToken: string; shareUrl: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => {
          navigator.clipboard.writeText(shareUrl);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
      >
        <Icon name="Copy" size={14} color="white" />
        {copied ? <><Icon name="TickCircle" size={14} /> کپی شد</> : <><Icon name="Copy" size={14} /> کپی لینک</>}
      </button>
      <Link href={shareUrl} target="_blank" className="rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-50">
        باز کردن
      </Link>
    </div>
  );
}

const CaseFileEditor = Object.assign(CaseFileEditorInner, { CopyLink });
export default CaseFileEditor;
