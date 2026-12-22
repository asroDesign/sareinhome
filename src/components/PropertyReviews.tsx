"use client";

import { useEffect, useState } from "react";
import { formatJalali } from "@/lib/jalali";
import { toFa } from "@/lib/format";
import { Spinner } from "@/components/Loading";
import { Icon } from "@/components/Icon";
import { TextareaInput } from "@/components/forms";

type Review = {
  id: number; authorName: string; rating: number; comment: string;
  isVerified: boolean; createdAt: string;
};

export function PropertyReviews({ propertyId, canReview, currentUserName }: {
  propertyId: number;
  canReview: boolean; // true only if user logged-in AND had a past booking
  currentUserName?: string;
}) {
  const [list, setList] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const r = await fetch(`/api/reviews?propertyId=${propertyId}`);
        const d = await r.json();
        if (d.ok) setList(d.reviews);
      } finally { setLoading(false); }
    })();
  }, [propertyId]);

  const submit = async () => {
    if (comment.trim().length < 10) { setError("متن نظر باید حداقل ۱۰ کاراکتر باشد"); return; }
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/reviews", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ propertyId, rating, comment }),
      });
      const d = await r.json();
      if (!d.ok) setError(d.error ?? "خطا");
      else {
        setDone(true);
        setShowForm(false);
        setComment("");
        setRating(5);
        // Refresh list
        const r2 = await fetch(`/api/reviews?propertyId=${propertyId}`);
        const d2 = await r2.json();
        if (d2.ok) setList(d2.reviews);
      }
    } finally { setBusy(false); }
  };

  const avgRating = list.length > 0 ? list.reduce((s, r) => s + r.rating, 0) / list.length : 0;

  return (
    <div className="rounded-2xl border border-base-300 bg-base-100 p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-base-content">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-warning/10 text-warning"><Icon name="Star1" size={16} /></span>
          نظرات مسافران ({toFa(list.length)})
        </h2>
        {list.length > 0 ? (
          <div className="flex items-center gap-2 text-sm">
            <span aria-label={`میانگین امتیاز ${toFa(avgRating.toFixed(1))} از ۵`} className="flex text-warning">{Array.from({ length: 5 }, (_, i) => <Icon key={i} name="Star1" size={14} variant={i < Math.round(avgRating) ? "Bold" : "Linear"} />)}</span>
            <span className="font-num font-bold text-base-content">{toFa(avgRating.toFixed(1))}</span>
            <span className="text-xs text-base-content/60">از ۵</span>
          </div>
        ) : null}
      </div>

      {/* Add review section */}
      {canReview && !done ? (
        !showForm ? (
          <div className="mb-4 flex items-center justify-between rounded-2xl border border-success/30 bg-success/10 p-4">
            <div>
              <div className="text-sm font-bold text-success">شما در این اقامتگاه رزرو داشته‌اید</div>
              <div className="mt-1 text-xs text-success">تجربه خود را با دیگر مسافران به اشتراک بگذارید</div>
            </div>
            <button onClick={() => setShowForm(true)} className="rounded-lg bg-success px-4 py-2 text-xs font-bold text-white hover:bg-success">
              ثبت نظر
            </button>
          </div>
        ) : (
          <div className="mb-4 rounded-2xl border border-success/30 bg-base-100 p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-sm font-bold text-base-content">ثبت نظر جدید</div>
              <button onClick={() => setShowForm(false)} aria-label="بستن فرم نظر" className="btn btn-ghost btn-square btn-xs text-base-content/50 hover:text-base-content/70"><Icon name="CloseSquare" size={15} /></button>
            </div>
            <div className="mb-3">
              <div className="mb-2 text-xs font-bold text-base-content">امتیاز شما</div>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    aria-label={`${toFa(n)} از ۵`}
                    className={`transition ${n <= rating ? "text-warning" : "text-base-content/60"}`}
                  >
                    <Icon name="Star1" size={27} variant={n <= rating ? "Bold" : "Linear"} />
                  </button>
                ))}
                <span className="mr-2 text-xs font-bold text-base-content/60 font-num">{toFa(rating)}/۵</span>
              </div>
            </div>
            <TextareaInput
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              placeholder="از تجربه اقامتتان بگویید — پاکیزگی، رفتار میزبان، امکانات و ..."
              className="w-full outline-none"
            />
            {error ? <div className="mt-2 rounded-lg bg-error/10 p-2 text-xs text-error">{error}</div> : null}
            <div className="mt-3 flex justify-end gap-2">
              <button onClick={() => setShowForm(false)} className="rounded-lg border border-base-300 px-4 py-2 text-xs font-semibold text-base-content/70">لغو</button>
              <button onClick={submit} disabled={busy || comment.trim().length < 10} className="flex items-center gap-2 rounded-lg bg-success px-4 py-2 text-xs font-bold text-white disabled:opacity-40">
                {busy ? <Spinner size={12} /> : null}
                ثبت نظر
              </button>
            </div>
          </div>
        )
      ) : null}

      {done ? (
        <div className="mb-4 rounded-2xl bg-success/10 p-3 text-center text-sm text-success">
          نظر شما با موفقیت ثبت شد. متشکریم!
        </div>
      ) : null}

      {/* List */}
      {loading ? (
        <div className="grid place-items-center py-8"><Spinner /></div>
      ) : list.length === 0 ? (
        <div className="rounded-xl border border-dashed border-base-300 p-6 text-center text-sm text-base-content/60">
          {canReview
            ? "هنوز نظری ثبت نشده — اولین نفر باشید!"
            : "هنوز نظری ثبت نشده. فقط مسافرانی که در این اقامتگاه رزرو داشته‌اند می‌توانند نظر ثبت کنند."}
        </div>
      ) : (
        <div className="space-y-3">
          {list.map((r) => (
            <div key={r.id} className="rounded-2xl border border-base-300 bg-base-200/60 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-success to-secondary text-xs font-bold text-white">
                    {r.authorName[0]}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 font-bold text-base-content">
                      {r.authorName}
                      {r.isVerified ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[9px] font-bold text-success"><Icon name="TickCircle" size={11} /> مسافر تایید شده</span>
                      ) : null}
                    </div>
                    <div className="text-[10px] text-base-content/50">{formatJalali(r.createdAt)}</div>
                  </div>
                </div>
                <div aria-label={`امتیاز ${toFa(r.rating)} از ۵`} className="flex text-warning">{Array.from({ length: 5 }, (_, i) => <Icon key={i} name="Star1" size={13} variant={i < r.rating ? "Bold" : "Linear"} />)}</div>
              </div>
              <p className="mt-3 text-sm leading-7 text-base-content">{r.comment}</p>
            </div>
          ))}
        </div>
      )}

      {!canReview && !loading ? (
        <div className="mt-4 rounded-lg bg-warning/10 p-3 text-center text-[11px] text-warning">
          برای ثبت نظر، ابتدا باید در این اقامتگاه رزرو داشته و اقامت شما به پایان رسیده باشد.
          {currentUserName ? "" : " (ابتدا وارد حساب کاربری شوید)"}
        </div>
      ) : null}
    </div>
  );
}
