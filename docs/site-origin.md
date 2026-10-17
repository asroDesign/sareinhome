# دامنه عمومی سایت

آدرس‌های sitemap.xml، robots.txt، صفحه اصلی و جزئیات آگهی از `getSiteUrl()` ساخته می‌شوند.

اولویت دامنه: `SITE_URL` سپس `APP_URL` سپس `NEXT_PUBLIC_SITE_URL`. مقدار باید یک URL کامل مانند `https://example.org` باشد. مسیر و اسلش انتهایی حذف می‌شوند. در محیط اصلی بهتر است دامنه canonical را با `SITE_URL` مشخص کنید.

اگر دامنه تنظیم نشده باشد، دامنه درخواست استفاده می‌شود؛ localhost با HTTP و دامنه عمومی با HTTPS. پشت reverse proxy کنترل‌شده، با `TRUST_PROXY=true` می‌توان هدرهای `X-Forwarded-Host` و `X-Forwarded-Proto` را به کار گرفت. پراکسی باید این هدرها را بازنویسی کند.

هر دو مسیر sitemap و robots به‌صورت پویا تولید می‌شوند. صفحات خصوصی پنل‌ها و ورود در robots مسدود هستند و صفحه ورود در sitemap درج نمی‌شود.

بررسی تابع دامنه: `node --test tests/site-origin.test.cjs`
