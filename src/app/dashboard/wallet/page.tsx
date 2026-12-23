import { PageHeader } from "@/components/ui";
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
      <PageHeader title="کیف پول من" icon="Wallet2" subtitle="موجودی اعتبار و تاریخچه بازپرداخت‌ها" />
      <div className="max-w-md">
        <HostWallet userId={user.id} />
      </div>
    </div>
  );
}
