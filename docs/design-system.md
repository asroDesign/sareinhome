# سیستم طراحی

مبنا: Tailwind CSS 4 و daisyUI 5. ظاهر پیش‌فرض daisyUI در `src/app/globals.css` بازنویسی شده است.

| بخش | مرجع |
| --- | --- |
| صفحهٔ اصلی مدیریت (`/admin`) و نمودارهای آن | Modernize (`data-theme="modernize"`) |
| پوستهٔ پنل‌ها، فرم‌ها، کارت‌ها، جدول‌ها، آمار رزرو و استعلام | Sneat (`sarein` و `sarein-dark`) |
| آیکون‌ها | مجموعهٔ Solar (به‌همراه چند آیکون Eva و MingCute) مطابق Minimals |

## قواعد

- **رنگ:** فقط توکن‌های معنایی (`primary`، `base-*`، …). `primary` برای انتخاب، لینک و دکمهٔ اصلی است؛ `success` فقط برای وضعیت موفق یا تأییدشده.
- **متن:** `ds-display`، `ds-title`، `ds-body`، `ds-small`، `ds-caption`. متن بدنه ۱۵px، عنوان ۱۸px، برچسب فرم ۱۳px.
- **کارت:** گوشهٔ ۶px، بدون خط دور، سایهٔ `shadow-md`، فاصلهٔ داخلی ۲۴px. از `Panel`، `StatCard` و `Table` در `src/components/ui.tsx` استفاده کنید.
- **فرم:** فقط کنترل‌های `src/components/forms.tsx`. ارتفاع پیش‌فرض ۳۸px است.
- **سرصفحهٔ پنل:** `PageHeader`.
- **مبلغ:** `formatPrice` برای قیمت آگهی (صفر یعنی «توافقی») و `formatMoney` برای مانده و جمع (صفر یعنی «۰ تومان»).
- **نمودار:** `src/components/charts.tsx`؛ رنگ‌ها از `src/lib/chart-colors.ts`. این ثابت‌ها را از فایل `"use client"` وارد نکنید.
- **آمار:** `BookingAnalytics` و `InquiryAnalytics` در `src/components/analytics.tsx`، با دادهٔ `src/lib/stats.ts`.
- **آیکون:** نگاشت در `scripts/build-icons.mjs`؛ پس از هر تغییر `npm run icons` را اجرا کنید. اندازه‌های معمول ۱۶، ۱۸، ۲۰، ۲۲ و ۲۴ است.

رنگ اصلی از تنظیمات مدیریت قابل تغییر است و در `src/lib/site-theme.ts` اعمال می‌شود.
