import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { financeAccounts, financeEntries, financeLines } from "@/db/schema";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export const ACCOUNT = {
  bank: "1101",
  hostHeld: "2101",
  hostAvailable: "2102",
  hostLocked: "2103",
  guestWallet: "2104",
  bookingCommission: "4101",
} as const;

export type JournalLineInput = {
  code: string;
  debit?: number;
  credit?: number;
  counterpartyUserId?: number | null;
  description?: string;
};

/** Writes a balanced, idempotent journal entry inside the caller's transaction. */
export async function postJournal(
  tx: Tx,
  description: string,
  lines: JournalLineInput[],
  ref: { type: string; id: number },
  createdBy?: number | null,
) {
  const clean = lines.filter((line) => (line.debit ?? 0) > 0 || (line.credit ?? 0) > 0);
  const debit = clean.reduce((sum, line) => sum + (line.debit ?? 0), 0);
  const credit = clean.reduce((sum, line) => sum + (line.credit ?? 0), 0);
  if (!Number.isSafeInteger(debit) || !Number.isSafeInteger(credit) || debit <= 0 || debit !== credit) throw new Error(`سند مالی نامتوازن است (${debit} / ${credit})`);
  if (clean.some((line) => !Number.isSafeInteger(line.debit ?? 0) || !Number.isSafeInteger(line.credit ?? 0) || (line.debit ?? 0) < 0 || (line.credit ?? 0) < 0 || ((line.debit ?? 0) > 0 && (line.credit ?? 0) > 0))) {
    throw new Error("مبلغ آرتیکل مالی معتبر نیست.");
  }

  const [existing] = await tx.select({ id: financeEntries.id }).from(financeEntries)
    .where(and(eq(financeEntries.refType, ref.type), eq(financeEntries.refId, ref.id))).limit(1);
  if (existing) return existing;

  await tx.execute(sql`select pg_advisory_xact_lock(77112001)`);
  const [lockedExisting] = await tx.select({ id: financeEntries.id }).from(financeEntries)
    .where(and(eq(financeEntries.refType, ref.type), eq(financeEntries.refId, ref.id))).limit(1);
  if (lockedExisting) return lockedExisting;

  const accountRows = await tx.select({ id: financeAccounts.id, code: financeAccounts.code }).from(financeAccounts);
  const accountIds = new Map(accountRows.map((account) => [account.code, account.id]));
  for (const line of clean) if (!accountIds.has(line.code)) throw new Error(`حساب ${line.code} در کدینگ مالی وجود ندارد.`);

  const [numberRow] = await tx.select({ next: sql<number>`coalesce(max(${financeEntries.number}), 1000) + 1` }).from(financeEntries);
  const [entry] = await tx.insert(financeEntries).values({
    number: Number(numberRow.next), description, refType: ref.type, refId: ref.id, createdBy: createdBy ?? null,
  }).returning({ id: financeEntries.id, number: financeEntries.number });

  await tx.insert(financeLines).values(clean.map((line) => ({
    entryId: entry.id,
    accountId: accountIds.get(line.code)!,
    debit: line.debit ?? 0,
    credit: line.credit ?? 0,
    counterpartyUserId: line.counterpartyUserId ?? null,
    description: line.description ?? null,
  })));
  return entry;
}

export async function postBookingPayment(
  tx: Tx,
  booking: { id: number; hostId: number | null; commission: number },
  amount: number,
  createdBy?: number | null,
) {
  if (!Number.isSafeInteger(amount) || amount <= 0 || booking.commission < 0 || booking.commission > amount) {
    throw new Error("مبلغ پرداخت رزرو با سهم کمیسیون همخوانی ندارد.");
  }
  const heldForHost = amount - booking.commission;
  const lines: JournalLineInput[] = [
    { code: ACCOUNT.bank, debit: amount, description: "وصول پرداخت از درگاه" },
    { code: ACCOUNT.bookingCommission, credit: booking.commission, counterpartyUserId: booking.hostId, description: "درآمد کمیسیون رزرو" },
  ];
  if (heldForHost > 0) lines.push({ code: ACCOUNT.hostHeld, credit: heldForHost, counterpartyUserId: booking.hostId, description: "سهم میزبان تا پذیرش مهمان" });
  return postJournal(tx, `پرداخت رزرو #${booking.id}`, lines, { type: "booking_payment", id: booking.id }, createdBy);
}

export async function postHostRelease(
  tx: Tx,
  bookingId: number,
  hostId: number,
  amount: number,
  createdBy?: number | null,
) {
  if (amount <= 0) return null;
  return postJournal(tx, `آزادسازی سهم میزبان رزرو #${bookingId}`, [
    { code: ACCOUNT.hostHeld, debit: amount, counterpartyUserId: hostId },
    { code: ACCOUNT.hostAvailable, credit: amount, counterpartyUserId: hostId },
  ], { type: "booking_release", id: bookingId }, createdBy);
}

export async function postBookingRefund(
  tx: Tx,
  booking: { id: number; hostId: number | null; commission: number },
  guestId: number,
  amount: number,
  createdBy?: number | null,
) {
  const heldForHost = amount - booking.commission;
  if (amount <= 0 || heldForHost < 0) throw new Error("مبلغ بازپرداخت رزرو معتبر نیست.");
  const lines: JournalLineInput[] = [
    { code: ACCOUNT.bookingCommission, debit: booking.commission, counterpartyUserId: booking.hostId, description: "برگشت کمیسیون رزرو لغوشده" },
    { code: ACCOUNT.guestWallet, credit: amount, counterpartyUserId: guestId, description: "اعتبار بازپرداخت‌شده به کیف پول مهمان" },
  ];
  if (heldForHost > 0) lines.push({ code: ACCOUNT.hostHeld, debit: heldForHost, counterpartyUserId: booking.hostId, description: "برگشت سهم رزرو میزبان" });
  return postJournal(tx, `بازپرداخت رزرو #${booking.id}`, lines, { type: "booking_refund", id: booking.id }, createdBy);
}

export async function postPayoutRequest(tx: Tx, requestId: number, hostId: number, amount: number, createdBy?: number | null) {
  return postJournal(tx, `قفل مبلغ درخواست تسویه #${requestId}`, [
    { code: ACCOUNT.hostAvailable, debit: amount, counterpartyUserId: hostId },
    { code: ACCOUNT.hostLocked, credit: amount, counterpartyUserId: hostId },
  ], { type: "payout_request", id: requestId }, createdBy);
}

export async function postPayoutPaid(tx: Tx, requestId: number, hostId: number, amount: number, createdBy?: number | null) {
  return postJournal(tx, `پرداخت تسویه میزبان #${requestId}`, [
    { code: ACCOUNT.hostLocked, debit: amount, counterpartyUserId: hostId },
    { code: ACCOUNT.bank, credit: amount, counterpartyUserId: hostId },
  ], { type: "payout_paid", id: requestId }, createdBy);
}

export async function postPayoutUnlock(tx: Tx, requestId: number, hostId: number, amount: number, createdBy?: number | null) {
  return postJournal(tx, `آزادسازی مبلغ درخواست تسویه #${requestId}`, [
    { code: ACCOUNT.hostLocked, debit: amount, counterpartyUserId: hostId },
    { code: ACCOUNT.hostAvailable, credit: amount, counterpartyUserId: hostId },
  ], { type: "payout_unlock", id: requestId }, createdBy);
}
