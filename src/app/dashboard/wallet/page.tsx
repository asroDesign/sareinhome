import type { Metadata } from "next";
import { getSessionUser } from "@/lib/auth";
import HostWallet from "@/app/host/HostWallet";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "کیف پول من", robots: { index: false } };

export default async function WalletPage() {
  const user = (await getSessionUser())!;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-base-content">
          <Icon name="Wallet2" size={26} color="#059669" variant="Bold" />
          کیف پول من
        </h1>
        <p className="mt-1 text-sm text-base-content/60">موجودی اعتبار و تاریخچه بازپرداخت‌ها</p>
      </div>
      <div className="max-w-md">
        <HostWallet userId={user.id} />
      </div>
    </div>
  );
}
