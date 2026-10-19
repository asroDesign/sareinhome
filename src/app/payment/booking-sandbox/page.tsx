import { Suspense } from "react";
import { notFound } from "next/navigation";
import { isDemoMode } from "@/lib/demo";
import SandboxPayment from "./SandboxPayment";
export const dynamic = "force-dynamic";
export const metadata = { title: "درگاه آزمایشی", robots: { index: false, follow: false } };
export default function Page() {
 if (!isDemoMode()) notFound();
 return <Suspense fallback={<p>در حال بارگذاری…</p>}><SandboxPayment /></Suspense>;
}
