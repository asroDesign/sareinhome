import { redirect } from "next/navigation";

export default function HostPayoutsPage() {
  redirect("/admin/accounting?tab=payouts");
}
