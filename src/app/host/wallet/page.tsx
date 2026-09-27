import type { Metadata } from "next";
import { getSessionUser } from "@/lib/auth";
import HostWallet from "../HostWallet";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "کیف پول میزبان", robots: { index: false } };

export default async function HostWalletPage() {
  const user = (await getSessionUser())!;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
          <Icon name="Wallet2" size={26} color="#d97706" variant="Bold" />
          کیف پول میزبان
        </h1>
        <p className="mt-1 text-sm text-slate-500">درآمد رزروها، شارژ و تسویه حساب</p>
      </div>
      <div className="max-w-md">
        <HostWallet userId={user.id} />
      </div>
    </div>
  );
}
