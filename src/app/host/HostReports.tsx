import { formatMoney, formatNumber, toFa } from "@/lib/format";
import { CHART_COLORS } from "@/lib/chart-colors";
import {
  getArrivals, getBookingHeatmap, getBookingReport, getBookingTrend, getHostOffers, getListingReport, getRatingReport, PERIODS, type Pair,
} from "@/lib/reports";
import { Panel, TransactionRow } from "@/components/ui";
import { StackedBarChart } from "@/components/report-charts";
import { ArrivalsCard, FigureList, Funnel, Heatmap, KpiGrid, ListingTable, pairRatio, percent, PeriodSwitch, RatingCard, ReportSection } from "@/components/reports";

const n = (value: number) => toFa(formatNumber(Math.round(value)));

/** Reports of one host's listings; `hostId` null (an admin) covers every host. */
export default async function HostReports({ days, hostId }: { days: number; hostId: number | null }) {
  const [b, trend, heat, listings, ratings, arrivals, offers] = await Promise.all([
    getBookingReport(days, hostId), getBookingTrend(hostId), getBookingHeatmap(days, hostId), getListingReport(days, hostId),
    getRatingReport(hostId), getArrivals(hostId), getHostOffers(days, hostId),
  ]);
  const period = PERIODS.find((p) => p.days === days)!.label;
  const kept: Pair = { now: b.count.now - b.cancelled.now, before: b.count.before - b.cancelled.before };
  const perNight: Pair = { now: b.nights.now ? b.hostShare.now / b.nights.now : 0, before: b.nights.before ? b.hostShare.before / b.nights.before : 0 };
  const stay: Pair = { now: kept.now ? b.nights.now / kept.now : 0, before: kept.before ? b.nights.before / kept.before : 0 };
  const shareLabel = hostId === null ? "سهم میزبان‌ها" : "سهم شما";

  return (
    <ReportSection title="گزارش عملکرد" note={`${period} گذشته در مقایسه با ${period} قبل از آن`} action={<PeriodSwitch days={days} path="/host" />}>
      <KpiGrid items={[
        { label: shareLabel, icon: "MoneyRecive", tone: "success", value: b.hostShare, unit: "money" },
        { label: "رزرو جدید", icon: "Calendar1", tone: "primary", value: b.count },
        { label: "درآمد هر شب", icon: "Moon", tone: "info", value: perNight, unit: "money" },
        { label: "نرخ لغو", icon: "CloseCircle", tone: "error", value: pairRatio(b.cancelled, b.count), unit: "percent", lowerIsBetter: true },
      ]} />
      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title="رزروها به تفکیک وضعیت" subtitle="دوازده ماه اخیر، بر اساس ماه ثبت" className="xl:col-span-2">
          <StackedBarChart data={trend.months} series={[
            { key: "completed", name: "تکمیل‌شده", color: CHART_COLORS.success },
            { key: "confirmed", name: "تأییدشده", color: CHART_COLORS.primary },
            { key: "pending", name: "در انتظار", color: CHART_COLORS.warning },
            { key: "cancelled", name: "لغوشده", color: CHART_COLORS.error },
          ]} />
        </Panel>
        <Panel title="جزئیات دوره" subtitle={`${period} گذشته`}>
          <FigureList items={[
            { label: "مبلغ کل رزروها", icon: "Wallet2", tone: "primary", value: b.total, unit: "money" },
            { label: "کمیسیون سامانه", icon: "Calculator", tone: "warning", value: b.commission, unit: "money" },
            { label: "شب‌های رزروشده", icon: "Moon", tone: "info", value: b.nights },
            { label: "تعداد مهمان", icon: "People", tone: "success", value: b.guests },
            { label: "میانگین اقامت (شب)", icon: "BedDouble", tone: "secondary", value: stay },
            { label: "فاصله رزرو تا ورود (روز)", icon: "Clock", tone: "neutral", value: b.leadDays },
          ]} />
        </Panel>
        <Panel title="از رزرو تا اقامت" subtitle="درصدها نسبت به مرحله اول">
          <Funnel steps={[
            { label: "رزرو ثبت‌شده", value: b.count, tone: "primary" },
            { label: "تأییدشده", value: b.confirmed, tone: "info" },
            { label: "پرداخت‌شده", value: b.paid, tone: "warning" },
            { label: "اقامت انجام‌شده", value: b.completed, tone: "success" },
          ]} />
        </Panel>
        <Panel title="زمان ثبت رزرو" subtitle="روز و ساعت به وقت تهران" className="xl:col-span-2"><Heatmap grid={heat} /></Panel>
        <ArrivalsCard items={arrivals} href="/host/bookings" />
        <RatingCard report={ratings} />
        <Panel title="پاسخ به استعلام" subtitle={`${period} گذشته`} link={{ href: "/host/inquiries", label: "استعلام‌ها" }}>
          <div className="space-y-5">
            <TransactionRow titleFirst icon="Send2" tone="primary" title="پیشنهاد ارسالی" subtitle="پاسخ به درخواست مهمانان" amount={n(offers.offers)} />
            <TransactionRow titleFirst icon="TickCircle" tone="success" title="پذیرفته‌شده" subtitle={`${toFa(percent(offers.accepted, offers.offers))}٪ از پیشنهادها`} amount={n(offers.accepted)} />
            <TransactionRow titleFirst icon="Dollar" tone="info" title="میانگین قیمت پیشنهادی" subtitle="در این بازه" amount={offers.offers ? formatMoney(offers.avgPrice) : "—"} />
          </div>
        </Panel>
        <Panel title="گزارش اقامتگاه‌ها" subtitle="مرتب بر اساس درآمد در این بازه" link={{ href: "/host/listings", label: "همه" }} padding={false} className="xl:col-span-3">
          <ListingTable items={listings} moneyLabel={hostId === null ? "مبلغ رزرو" : "سهم شما"} />
        </Panel>
      </div>
    </ReportSection>
  );
}
