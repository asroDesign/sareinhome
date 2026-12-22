"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

export default function HostAccessGuard({ allowed, children }: { allowed: boolean; children: ReactNode }) {
  const pathname = usePathname(); const router = useRouter();
  const verificationPage = pathname === "/host/verification";
  useEffect(() => { if (!allowed && !verificationPage) router.replace("/host/verification"); }, [allowed, verificationPage, router]);
  if (!allowed && !verificationPage) return <div className="mx-auto max-w-xl rounded-2xl border border-warning/30 bg-warning/10 p-6 text-center text-sm text-warning">برای ادامه فعالیت در پنل میزبان، ابتدا احراز هویت و حساب تسویه را تکمیل کنید. در حال انتقال به پرونده میزبان…</div>;
  return children;
}
