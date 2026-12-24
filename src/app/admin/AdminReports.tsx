import { formatMoney, formatNumber, toFa } from "@/lib/format";
import { CHART_COLORS } from "@/lib/chart-colors";
import {
  getArrivals, getBookingHeatmap, getBookingReport, getBookingTrend, getGrowthReport, getInquiryReport, getListingReport, getMoneyPosition,
  getPackageSales, getRatingReport, getRecentBookings, getSupportReport, getTopCities, getTopHosts, getUserRoles, PERIODS, type Pair,
} from "@/lib/reports";
import { formatJalali } from "@/lib/jalali";
import { EmptyState, Panel, StatusBadge, Table, TD, TH, TransactionRow } from "@/components/ui";
import { RevenueAreaChart } from "@/components/charts";
import { CompareRadar, StackedBarChart } from "@/components/report-charts";
import {
  ArrivalsCard, FigureList, Funnel, Heatmap, KpiGrid, ListingTable, pairRatio, percent, PeriodSwitch, RankedBars, RatingCard, ReportSection,
} from "@/components/reports";

const n = (value: number) => toFa(formatNumber(Math.round(value)));
const mean = (sum: Pair, count: Pair): Pair => ({ now: count.now ? sum.now / count.now : 0, before: count.before ? sum.before / count.before : 0 });
const add = (a: Pair, b: Pair): Pair => ({ now: a.now + b.now, before: a.before + b.before });
const minus = (a: Pair, b: Pair): Pair => ({ now: a.now - b.now, before: a.before - b.before });
const ROLES: Record<string, string> = { admin: "مدیر", user: "کاربر", agency: "آژانس", host: "میزبان" };

export default async function AdminReports({ days }: { days: number }) {
  const [b, inq, g, trend, heat, cities, hosts, listings, viewed, ratings, arrivals, money, support, packages, roles, recent] = await Promise.all([
    getBookingReport(days), getInquiryReport(days), getGrowthReport(days), getBookingTrend(), getBookingHeatmap(days),
    getTopCities(days), getTopHosts(days), getListingReport(days), getListingReport(days, null, 6, "views"), getRatingReport(), getArrivals(),
    getMoneyPosition(), getSupportReport(days), getPackageSales(days), getUserRoles(), getRecentBookings(),
  ]);
  const income = add(b.commission, g.orderRevenue);
  const kept = minus(b.count, b.cancelled);
  const users = roles.reduce((s, r) => s + r.count, 0);
  const period = PERIODS.find((p) => p.days === days)!.label;

  return (
    <div className="space-y-10">
      <ReportSection title="گزارش کسب‌وکار" note={`${period} گذشته در مقایسه با ${period} قبل از آن`} action={<PeriodSwitch days={days} path="/admin" />}>
        <KpiGrid items={[
          { label: "درآمد سامانه", icon: "MoneyRecive", tone: "success", value: income, unit: "money" },
          { label: "مبلغ کل رزروها", icon: "Wallet2", tone: "primary", value: b.total, unit: "money" },
          { label: "میانگین مبلغ هر رزرو", icon: "Calculator", tone: "info", value: mean(b.total, kept), unit: "money" },
          { label: "نرخ لغو رزرو", icon: "CloseCircle", tone: "error", value: pairRatio(b.cancelled, b.count), unit: "percent", lowerIsBetter: true },
          { label: "رزرو جدید", icon: "Calendar1", tone: "primary", value: b.count },
          { label: "استعلام جدید", icon: "MessageQuestion", tone: "warning", value: inq.count },
          { label: "کاربر جدید", icon: "People", tone: "info", value: g.users },
          { label: "آگهی جدید", icon: "House2", tone: "success", value: g.listings },
        ]} />
      </ReportSection>

      <ReportSection title="درآمد و رزرو">
        <div className="grid gap-6 xl:grid-cols-3">
          <Panel title="رزروها به تفکیک وضعیت" subtitle="دوازده ماه اخیر، بر اساس ماه ثبت" className="xl:col-span-2">
            <StackedBarChart data={trend.months} series={[
              { key: "completed", name: "تکمیل‌شده", color: CHART_COLORS.success },
              { key: "confirmed", name: "تأییدشده", color: CHART_COLORS.primary },
              { key: "pending", name: "در انتظار", color: CHART_COLORS.warning },
              { key: "cancelled", name: "لغوشده", color: CHART_COLORS.error },
            ]} />
          </Panel>
          <Panel title="اجزای درآمد" subtitle={`${period} گذشته`}>
            <FigureList items={[
              { label: "کمیسیون رزروها", icon: "MoneyRecive", tone: "success", value: b.commission, unit: "money" },
              { label: "فروش پکیج و سفارش", icon: "Box1", tone: "primary", value: g.orderRevenue, unit: "money" },
              { label: "سهم میزبان‌ها", icon: "People", tone: "info", value: b.hostShare, unit: "money" },
              { label: "شب‌های رزروشده", icon: "Moon", tone: "warning", value: b.nights },
              { label: "تعداد مهمان", icon: "User", tone: "secondary", value: b.guests },
              { label: "فاصله رزرو تا ورود (روز)", icon: "Clock", tone: "neutral", value: b.leadDays },
            ]} />
          </Panel>
          <Panel title="گردش مالی رزروها" subtitle="مبلغ رزروهای لغونشده در دوازده ماه اخیر" className="xl:col-span-2">
            <RevenueAreaChart yAxis height={300} name="مبلغ رزرو" data={trend.months.map((m) => ({ label: m.label, value: m.total }))} />
          </Panel>
          <Panel title="وضعیت نقدی" subtitle="مانده همین لحظه، مستقل از بازه">
            <div className="space-y-5">
              <TransactionRow titleFirst icon="Lock1" tone="primary" title="سهم میزبان نزد سامانه" subtitle="پرداخت‌شده و آزادنشده" amount={formatMoney(money.heldForHosts)} />
              <TransactionRow titleFirst icon="MoneySend" tone="warning" title="تسویه در انتظار" subtitle={`${n(money.pendingPayoutCount)} درخواست`} amount={formatMoney(money.pendingPayouts)} />
              <TransactionRow titleFirst icon="TickCircle" tone="success" title="تسویه پرداخت‌شده" subtitle="از ابتدا" amount={formatMoney(money.paidPayouts)} />
              <TransactionRow titleFirst icon="Wallet2" tone="info" title="موجودی کیف پول کاربران" subtitle="بدهی سامانه به کاربران" amount={formatMoney(money.walletBalance)} />
              <TransactionRow titleFirst icon="Clock" tone="secondary" title="رزروهای پرداخت‌نشده" subtitle="در انتظار یا تأییدشده" amount={formatMoney(money.awaitingPayment)} />
              <TransactionRow titleFirst icon="Refresh" tone="error" title="بازگشت وجه" subtitle="از ابتدا" amount={formatMoney(money.refunds)} />
            </div>
          </Panel>
        </div>
      </ReportSection>

      <ReportSection title="قیف تبدیل و رفتار مشتری">
        <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-4">
          <Panel title="از استعلام تا توافق" subtitle="درصدها نسبت به مرحله اول">
            <Funnel steps={[
              { label: "استعلام ثبت‌شده", value: inq.count, tone: "primary" },
              { label: "اطلاع به میزبان", value: inq.notified, tone: "info" },
              { label: "پاسخ دریافت‌شده", value: inq.answered, tone: "warning" },
              { label: "پیشنهاد پذیرفته‌شده", value: inq.accepted, tone: "success" },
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
          <Panel title="مقایسه دو دوره" subtitle="هر محور نسبت به دوره بهتر" className="lg:col-span-2">
            <CompareRadar height={258} data={[
              { label: "درآمد", ...income }, { label: "رزرو", ...b.count }, { label: "استعلام", ...inq.count },
              { label: "کاربر", ...g.users }, { label: "آگهی", ...g.listings }, { label: "سفارش", ...g.paidOrders },
            ]} />
          </Panel>
          <Panel title="زمان ثبت رزرو" subtitle="روز و ساعت به وقت تهران" className="lg:col-span-2">
            <Heatmap grid={heat} />
          </Panel>
          <RatingCard report={ratings} />
          <Panel title="ترکیب کاربران" subtitle={`${n(users)} حساب`}>
            <RankedBars empty="کاربری ثبت نشده است." items={roles.map((r) => ({ key: r.role, label: ROLES[r.role] ?? r.role, hint: `${toFa(percent(r.count, users))}٪ از کاربران`, value: r.count, display: n(r.count) }))} />
          </Panel>
        </div>
      </ReportSection>

      <ReportSection title="بازار، میزبان‌ها و آگهی‌ها">
        <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
          <Panel title="شهرهای پرفروش" subtitle={`${period} گذشته`}>
            <RankedBars empty="در این بازه رزروی ثبت نشده است." items={cities.map((c) => ({ key: c.name, label: c.name, hint: `${n(c.bookings)} رزرو`, value: c.total, display: formatMoney(c.total) }))} />
          </Panel>
          <Panel title="میزبان‌های برتر" subtitle={`${period} گذشته`} link={{ href: "/admin/hosts", label: "همه" }}>
            <RankedBars empty="در این بازه رزروی ثبت نشده است." items={hosts.map((h) => ({ key: h.id, label: h.name, hint: `${n(h.bookings)} رزرو در ${n(h.listings)} اقامتگاه، ${n(h.cancelled)} لغو`, value: h.total, display: formatMoney(h.total) }))} />
          </Panel>
          <Panel title="پربازدیدترین آگهی‌ها" subtitle="بازدید از ابتدا، رزرو در این بازه" className="lg:col-span-2 xl:col-span-1">
            <RankedBars empty="آگهی منتشرشده‌ای وجود ندارد." items={viewed.map((p) => ({ key: p.id, label: p.title, hint: p.bookings ? `${n(p.bookings)} رزرو` : "بدون رزرو در این بازه", value: p.views, display: `${n(p.views)} بازدید` }))} />
          </Panel>
        </div>
        <Panel title="گزارش اقامتگاه‌ها" subtitle="مرتب بر اساس مبلغ رزرو در این بازه" link={{ href: "/admin/properties", label: "همه آگهی‌ها" }} padding={false}>
          <ListingTable items={listings} moneyLabel="مبلغ رزرو" />
        </Panel>
      </ReportSection>

      <ReportSection title="عملیات و پشتیبانی">
        <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
          <Panel title="پشتیبانی و پیامک" subtitle={`${period} گذشته`} link={{ href: "/admin/tickets", label: "تیکت‌ها" }}>
            <div className="space-y-5">
              <TransactionRow titleFirst icon="Ticket" tone="primary" title="تیکت جدید" subtitle={`${n(support.closed)} مورد بسته شده`} amount={n(support.created)} />
              <TransactionRow titleFirst icon="Clock" tone="warning" title="میانگین زمان بستن" subtitle={`${n(support.open)} تیکت همچنان باز`} amount={support.closeHours === null ? "—" : `${n(support.closeHours)} ساعت`} />
              <TransactionRow titleFirst icon="Star1" tone="success" title="رضایت از پشتیبانی" subtitle="میانگین امتیاز تیکت‌ها" amount={support.rating === null ? "—" : `${toFa(support.rating.toFixed(1)).replace(".", "٫")} از ۵`} />
              <TransactionRow titleFirst icon="Sms" tone="info" title="پیامک ارسالی" subtitle={`${n(support.smsFailed)} ناموفق`} amount={n(support.sms)} />
              <TransactionRow titleFirst icon="Flag" tone="error" title="گزارش تخلف" subtitle="ثبت‌شده در این بازه" amount={n(support.reports)} />
              <TransactionRow titleFirst icon="Warning2" tone="secondary" title="آگهی رو به انقضا" subtitle="هفت روز آینده" amount={n(support.expiring)} />
            </div>
          </Panel>
          <Panel title="فروش پکیج‌ها" subtitle={`${n(g.paidOrders.now)} پرداخت از ${n(g.orders.now)} سفارش`} link={{ href: "/admin/orders", label: "سفارش‌ها" }}>
            <RankedBars empty="در این بازه فروشی ثبت نشده است." items={packages.map((p) => ({ key: p.name, label: p.name, hint: `${n(p.count)} فروش`, value: p.revenue, display: formatMoney(p.revenue) }))} />
          </Panel>
          <ArrivalsCard items={arrivals} href="/admin/bookings" className="lg:col-span-2 xl:col-span-1" />
        </div>
        <Panel title="آخرین رزروها" link={{ href: "/admin/bookings", label: "همه رزروها" }} padding={false}>
          {recent.length === 0 ? <EmptyState title="هنوز رزروی ثبت نشده است" icon="Calendar1" /> : (
            <Table head={<tr><TH>مهمان</TH><TH>اقامتگاه</TH><TH>میزبان</TH><TH>تاریخ ثبت</TH><TH>مبلغ</TH><TH>پرداخت</TH><TH>وضعیت</TH></tr>}>
              {recent.map((r) => (
                <tr key={r.id}>
                  <TD><span className="block text-base-content">{r.guest}</span><span dir="ltr" className="block text-right ds-small font-num text-base-content/70">{toFa(r.phone)}</span></TD>
                  <TD><span className="block w-52 truncate">{r.title}</span></TD>
                  <TD className="whitespace-nowrap">{r.host ?? "—"}</TD>
                  <TD className="whitespace-nowrap font-num">{formatJalali(new Date(r.createdAt))}</TD>
                  <TD className="whitespace-nowrap font-num text-base-content">{formatMoney(r.total)}</TD>
                  <TD className={`whitespace-nowrap ${r.paymentStatus === "paid" ? "text-success" : "text-warning"}`}>{r.paymentStatus === "paid" ? "پرداخت‌شده" : "پرداخت‌نشده"}</TD>
                  <TD><StatusBadge status={r.status} /></TD>
                </tr>
              ))}
            </Table>
          )}
        </Panel>
      </ReportSection>
    </div>
  );
}
