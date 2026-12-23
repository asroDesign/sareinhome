"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { Spinner } from "@/components/Loading";
import { formatPrice, toFa } from "@/lib/format";
import { propertyHref } from "@/lib/property-url";
import { TextInput } from "@/components/forms";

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
    <div className="rounded-box shadow-md bg-base-100 p-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2 text-lg font-medium text-base-content">
          <Icon name="House2" size={20} color="#059669" />
          املاک این فایل ({toFa(items.length)})
        </div>
        <Link href="/properties" className="btn btn-primary btn-soft btn-sm">
          <Icon name="SearchNormal1" size={14} color="#059669" />
          افزودن ملک جدید
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="rounded-box border border-dashed border-base-300 p-10 text-center">
          <Icon name="House2" size={40} color="#cbd5e1" />
          <div className="mt-3 font-medium text-base-content">هنوز ملکی به این فایل اضافه نکرده‌اید</div>
          <p className="mt-1 text-xs text-base-content/60">به صفحه هر ملک بروید و از دکمه «افزودن به فایل مشتری» استفاده کنید</p>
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
    <div className="rounded-box shadow-md bg-base-100 p-3">
      <div className="flex flex-wrap items-start gap-3">
        <div className="h-24 w-32 shrink-0 overflow-hidden rounded-box bg-base-200">
          {item.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.cover} alt="" className="h-full w-full object-cover" />
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <Link href={propertyHref(item.slug)} target="_blank" className="line-clamp-1 font-medium text-base-content hover:text-primary">{item.title}</Link>
          <div className="mt-1 flex flex-wrap gap-2 text-xs text-base-content/60">
            {item.cityName ? <span className="inline-flex items-center gap-1"><Icon name="MapPin" size={13} /> {item.cityName}</span> : null}
            {item.area ? <span className="inline-flex items-center gap-1 font-num"><Icon name="Ruler" size={13} /> {toFa(item.area)} متر</span> : null}
            {item.rooms ? <span className="inline-flex items-center gap-1 font-num"><Icon name="BedDouble" size={13} /> {toFa(item.rooms)} خواب</span> : null}
          </div>
          <div className="mt-1 font-medium text-primary font-num">{priceString}</div>

          {/* Agent note */}
          <div className="mt-3">
            <div className="mb-1 flex items-center gap-1 text-2xs font-medium text-base-content/60"><Icon name="DocumentText" size={13} /> یادداشت شخصی کارشناس (فقط برای شما)</div>
            <div className="flex gap-2">
              <TextInput
                value={note}
                onChange={(e) => { setNote(e.target.value); setSaved(false); }}
                placeholder="مثلاً: مالک زیر قیمت می‌فروشد، آماده مذاکره..."
                className="flex-1"
              />
              <button
                onClick={() => { onSaveNote(note); setSaved(true); setTimeout(() => setSaved(false), 1500); }}
                disabled={busy}
                className="btn btn-primary btn-sm"
              >
                {saved ? <><Icon name="TickCircle" size={14} /> ذخیره شد</> : "ذخیره"}
              </button>
            </div>
          </div>

          {/* Client feedback */}
          {item.clientReaction ? (
            <div className={`mt-3 rounded-box border p-2 text-xs ${
              item.clientReaction === "liked" || item.clientReaction === "interested"
                ? "border-primary/30 bg-primary/10 text-primary"
                : "border-error/30 bg-error/10 text-error"
            }`}>
              <div className="flex items-center gap-1 text-xs font-medium">
                <Icon
                  name={item.clientReaction === "liked" || item.clientReaction === "interested" ? "Like1" : "Dislike"}
                  size={14}
                  color={item.clientReaction === "liked" || item.clientReaction === "interested" ? "#059669" : "#e11d48"}
                 
                />
                واکنش مشتری: {reactionLabel(item.clientReaction)}
              </div>
              {item.clientNote ? <div className="mt-1 flex items-start gap-1"><Icon name="Messages2" size={13} className="mt-1 shrink-0" /> {item.clientNote}</div> : null}
            </div>
          ) : (
            <div className="mt-3 text-2xs text-base-content/65">مشتری هنوز واکنشی ثبت نکرده</div>
          )}
        </div>

        <button onClick={onRemove} disabled={busy} className="grid h-8 w-8 place-items-center rounded-field border border-error/30 text-error hover:bg-error/10" title="حذف از فایل">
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
        className="btn btn-primary btn-sm"
      >
        <Icon name="Copy" size={14} color="white" />
        {copied ? <><Icon name="TickCircle" size={14} /> کپی شد</> : <><Icon name="Copy" size={14} /> کپی لینک</>}
      </button>
      <Link href={shareUrl} target="_blank" className="btn btn-primary btn-outline btn-sm">
        باز کردن
      </Link>
    </div>
  );
}

const CaseFileEditor = Object.assign(CaseFileEditorInner, { CopyLink });
export default CaseFileEditor;
