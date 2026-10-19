"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { OptimizedImage } from "@/components/OptimizedImage";
import { Icon } from "@/components/Icon";
import { toFa } from "@/lib/format";

/**
 * PropertyGallery
 * - Main image is a horizontal carousel with previous/next arrows, keyboard nav,
 *   swipe on mobile, and an indicator strip below.
 * - Clicking any image opens a fullscreen Lightbox with pan+zoom.
 * - Also exports a standalone Lightbox for the media tabs (photo tab).
 */
export function PropertyGallery({ images, alt }: { images: string[]; alt: string }) {
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const total = images.length;
  const touchStartX = useRef<number | null>(null);

  const go = useCallback((delta: number) => {
    if (!total) return;
    setIndex((i) => (i + delta + total) % total);
  }, [total]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (lightbox) return; // let lightbox handle it
      if (e.key === "ArrowLeft") go(1); // RTL: left arrow = next
      else if (e.key === "ArrowRight") go(-1);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [go, lightbox]);

  if (total === 0) {
    return (
      <div className="grid aspect-[16/9] w-full place-items-center rounded-[2rem] border border-slate-200 bg-slate-100 text-slate-300">
        <Icon name="House2" size={64} />
      </div>
    );
  }

  return (
    <>
      <div className="overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white p-1.5 shadow-xl shadow-slate-900/5">
        <div
          className="group relative aspect-[4/3] overflow-hidden rounded-[1.55rem] bg-slate-950 sm:aspect-[16/10] lg:aspect-[21/9]"
          onTouchStart={(e) => { touchStartX.current = e.touches[0].clientX; }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchStartX.current;
            if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); // swipe LTR-invariant
            touchStartX.current = null;
          }}
        >
          <div
            className="flex h-full w-full transition-transform duration-700 ease-out"
            style={{ transform: `translateX(${index * 100}%)` }} // RTL: shift positively
          >
            {images.map((src, i) => (

              <OptimizedImage
                width={1440} height={900} sizes="(max-width: 768px) 100vw, 1200px"
                loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : "low"}
                key={i}
                src={src}
                alt={`${alt} ${i + 1}`}
                onClick={() => setLightbox(true)}
                className="h-full w-full shrink-0 cursor-zoom-in object-cover transition duration-700 group-hover:scale-[1.015]"
              />
            ))}
          </div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-slate-950/10" />
          {/* Arrows */}
          {total > 1 ? (
            <>
              <button
                onClick={() => go(-1)}
                aria-label="قبلی"
                className="absolute right-4 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/30 bg-slate-950/35 text-white shadow-xl backdrop-blur-md transition hover:scale-105 hover:bg-white hover:text-slate-900"
              >
                <Icon name="ArrowRight2" size={20} color="currentColor" />
              </button>
              <button
                onClick={() => go(1)}
                aria-label="بعدی"
                className="absolute left-4 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/30 bg-slate-950/35 text-white shadow-xl backdrop-blur-md transition hover:scale-105 hover:bg-white hover:text-slate-900"
              >
                <Icon name="ArrowLeft2" size={20} color="currentColor" />
              </button>
            </>
          ) : null}
          {/* Zoom hint */}
          <button
            onClick={() => setLightbox(true)}
            aria-label="بزرگنمایی"
            className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full border border-white/20 bg-slate-950/55 px-3.5 py-2 text-[11px] font-bold text-white backdrop-blur-md transition hover:bg-slate-950/80"
          >
            <Icon name="SearchZoomIn" size={14} color="white" />
            بزرگنمایی
          </button>
          {/* Counter */}
          <div className="absolute bottom-4 right-4 flex items-center gap-2 rounded-full border border-white/20 bg-slate-950/55 px-3.5 py-2 text-[11px] font-bold text-white backdrop-blur-md font-num">
            <Icon name="Element3" size={14} color="white" />
            {toFa(index + 1)} / {toFa(total)}
          </div>
        </div>

        <div className="mt-2.5 flex gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {images.map((src, i) => (
            <button
              key={i}
              onClick={() => setIndex(i)}
              aria-label={`نمایش تصویر ${toFa(i + 1)}`}
              aria-current={index === i ? "true" : undefined}
              className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100 transition sm:h-20 sm:w-28 ${
                index === i ? "ring-2 ring-emerald-500 ring-offset-2" : "opacity-65 hover:opacity-100"
              }`}
            >
              { }
              <OptimizedImage width={112} height={80} sizes="112px" loading="lazy" src={src} alt={`${alt}، تصویر ${i + 1}`} className="h-full w-full object-cover" />
              {index === i ? <span className="absolute inset-x-2 bottom-1 h-0.5 rounded-full bg-white shadow" /> : null}
            </button>
          ))}
        </div>
      </div>

      {lightbox ? (
        <Lightbox images={images} initialIndex={index} onClose={() => setLightbox(false)} />
      ) : null}
    </>
  );
}

/** Fullscreen zoomable image viewer. Standalone — usable in any component. */
export function Lightbox({ images, initialIndex = 0, onClose }: { images: string[]; initialIndex?: number; onClose: () => void }) {
  const [i, setI] = useState(initialIndex);
  const [scale, setScale] = useState(1);
  const [tx, setTx] = useState(0);
  const [ty, setTy] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null);

  const total = images.length;
  const go = (d: number) => { setI((v) => (v + d + total) % total); reset(); };
  const reset = () => { setScale(1); setTx(0); setTy(0); };

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") go(1);
      else if (e.key === "ArrowRight") go(-1);
      else if (e.key === "+" || e.key === "=") setScale((s) => Math.min(4, s + 0.5));
      else if (e.key === "-") setScale((s) => Math.max(1, s - 0.5));
      else if (e.key === "0") reset();
    };
    window.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", h);
      document.body.style.overflow = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total]);

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.25 : 0.25;
    setScale((s) => Math.max(1, Math.min(5, s + delta)));
  };

  const onMouseDown = (e: React.MouseEvent) => {
    if (scale <= 1) return;
    dragStart.current = { x: e.clientX, y: e.clientY, tx, ty };
    setDragging(true);
  };
  const onMouseMove = (e: React.MouseEvent) => {
    if (!dragStart.current) return;
    setTx(dragStart.current.tx + (e.clientX - dragStart.current.x));
    setTy(dragStart.current.ty + (e.clientY - dragStart.current.y));
  };
  const onMouseUp = () => { dragStart.current = null; setDragging(false); };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 bg-black" style={{ zIndex: 100000 }}>
      {/* Top bar */}
      <div className="absolute top-0 right-0 left-0 z-10 flex items-center justify-between bg-gradient-to-b from-black/60 to-transparent p-4 text-white">
        <div className="text-sm font-bold font-num">{toFa(i + 1)} / {toFa(total)}</div>
        <div className="flex items-center gap-2">
          <button onClick={() => setScale((s) => Math.max(1, s - 0.5))} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20" title="کوچک‌تر">
            <Icon name="SearchZoomOut" size={16} color="white" />
          </button>
          <div className="rounded-full bg-white/10 px-3 py-1 text-xs font-num">{toFa(Math.round(scale * 100))}٪</div>
          <button onClick={() => setScale((s) => Math.min(5, s + 0.5))} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20" title="بزرگ‌تر">
            <Icon name="SearchZoomIn" size={16} color="white" />
          </button>
          <button onClick={reset} className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold hover:bg-white/20">اصلی</button>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20" title="بستن">
            <Icon name="CloseSquare" size={20} color="white" />
          </button>
        </div>
      </div>

      {/* Image */}
      <div
        className="grid h-full w-full place-items-center overflow-hidden"
        onWheel={onWheel}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        onDoubleClick={() => (scale > 1 ? reset() : setScale(2))}
        style={{ cursor: scale > 1 ? (dragging ? "grabbing" : "grab") : "zoom-in" }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={images[i]}
          alt=""
          draggable={false}
          className="max-h-full max-w-full select-none object-contain transition-transform duration-200"
          style={{ transform: `translate(${tx}px, ${ty}px) scale(${scale})` }}
        />
      </div>

      {/* Nav arrows */}
      {total > 1 ? (
        <>
          <button
            onClick={() => go(-1)}
            className="absolute right-4 top-1/2 z-10 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/30"
            aria-label="قبلی"
          >
            <Icon name="ArrowRight2" size={22} color="white" />
          </button>
          <button
            onClick={() => go(1)}
            className="absolute left-4 top-1/2 z-10 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/30"
            aria-label="بعدی"
          >
            <Icon name="ArrowLeft2" size={22} color="white" />
          </button>
        </>
      ) : null}

      {/* Bottom hint */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-center text-[11px] text-white/60">
        اسکرول برای بزرگنمایی • دابل‌کلیک برای زوم • درگ برای جابجایی • Esc برای بستن
      </div>
    </div>,
    document.body
  );
}
