<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/branding/dark.svg">
  <img src="assets/branding/logo.svg" width="228" alt="Agentify">
</picture>

# Agentify

**راهنمای تعاملی را به وب‌سایت خود اضافه کنید.** با یک تگ اسکریپت، دستیار گزینهٔ درست را روی صفحه نشان می‌دهد، مرحلهٔ بعد را توضیح می‌دهد و منتظر اقدام کاربر می‌ماند.

**[دموی آنلاین را امتحان کنید](https://honlightstudio.github.io/Agentify/)** — بدون نصب، ثبت‌نام یا کلید API. برای راهنمای فارسی، در **Customize** زبان را روی `fa` بگذارید و «ساخت محصول» را انتخاب کنید. دمو با راهنماهای محلی و داده‌های ساختگی اجرا می‌شود.

[![MIT](https://img.shields.io/badge/license-MIT-5146cf)](LICENSE)
[![TypeScript](https://img.shields.io/badge/SDK-TypeScript-3178c6)](packages/sdk)
[![.NET 10](https://img.shields.io/badge/server-.NET_10-512bd4)](server)
[English](README.md) · [مرجع SDK](apps/docs/sdk.md) · [تماشای دمو](assets/demos/product.gif) · [اجرای محلی](apps/playground/README.md) · [میزبانی روی سرور خودتان](apps/docs/server.md)

![ثبت یک محصول در فروشگاه آزمایشی با راهنمایی میمو](assets/demos/product.gif)

کاربر می‌پرسد «چطور محصول جدید بسازم؟» میمو بخش محصولات را نشان می‌دهد، همراه کاربر به فرم ثبت محصول می‌رود و برای وارد کردن نام و قیمت صبر می‌کند. در پایان، خود کاربر محصول را ذخیره می‌کند. شما تعیین می‌کنید کدام راهنماها فعال باشند، چه اطلاعاتی از صفحه خارج شود و چه زمانی از مدل زبانی کمک بگیرید.

## اجرای محلی

برای شروع به Node.js نسخهٔ ۲۲٫۱۴ یا جدیدتر و pnpm نسخهٔ ۱۰٫۲۴٫۰ نیاز دارید. برای اجرای سرویس اختیاری، ‎.NET 10‎ را هم نصب کنید. در پوشهٔ اصلی مخزن اجرا کنید.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

نشانی محلی را که Vite در ترمینال نشان می‌دهد باز کنید. در **Customize** زبان را روی `fa` قرار دهید و «ساخت محصول» را انتخاب کنید. در مرحلهٔ دوم وارد سفارش‌ها شوید تا بازگشت به مسیر درست را امتحان کنید. با بارگذاری دوبارهٔ صفحه می‌توانید راهنما را از همان مرحله ادامه دهید. زبان راهنما و گفت‌وگو فارسی می‌شود و رابط فروشگاه نمونه انگلیسی می‌ماند.

| فروشگاه | گفت‌وگوی محلی |
|---|---|
| ![داشبورد فروشگاه](assets/screenshots/store.png) | ![گفت‌وگو](assets/screenshots/chat.png) |

## افزودن به سایت

دستور `pnpm --filter @agentify/sdk build` را اجرا کنید. فایل `packages/sdk/dist/agentify.min.js` را در پوشهٔ فایل‌های عمومی سایت بگذارید.

```html
<script src="/agentify.min.js" data-auto data-language="fa"></script>
```

برای استفاده به‌صورت ماژول، در مخزن `npm pack ./packages/sdk` و در پروژهٔ خود `npm install /path/to/agentify-sdk-0.1.0.tgz` را اجرا کنید. سپس `{ Agentify }` را از `'@agentify/sdk'` وارد کنید. نام بسته‌ها موقت است و نام CLI در npm قبلاً ثبت شده است. فعلاً از بسته‌های ساخته‌شده روی دستگاه خود استفاده کنید.

نمونه‌های [HTML](examples/vanilla)، [React](examples/react) و [ASP.NET Core](examples/aspnet) را با [راهنمای اجرا](apps/docs/examples.md) امتحان کنید.

### راهنمای بدون کلید هوش مصنوعی

روی پیوند محصولات `data-agent="products"` و روی دکمهٔ ساخت محصول `data-agent="new-product"` بگذارید. این راهنما را در تمام صفحه‌های مربوط ثبت کنید.

```js
const assistant = Agentify.init({ language: 'fa' })
assistant.registerFlow({
  id: 'create', title: 'ساخت محصول', version: 1,
  steps: [
    { target: 'products', message: 'بخش محصولات را باز کنید.', waitFor: 'click' },
    { target: 'new-product', route: '/products', message: 'محصول جدید را انتخاب کنید.' }
  ]
})
assistant.open()
```

در حالت محلی، دستیار عنوان راهنماها را با درخواست کاربر تطبیق می‌دهد و گزینه‌های پیشنهادی را نشان می‌دهد. برای افزودن مرحلهٔ اختیاری، انشعاب یا شرط پایان، [مرجع گردش کار](apps/docs/sdk.md) را بخوانید.

### اتصال به سرور

```js
assistant.updateConfig({ endpoint: '/api/agent' })
await assistant.ask('سفارش‌ها را کجا ببینم؟')
```

در ترمینالی دیگر `dotnet run --project server/src/Agentify.Server` را اجرا کنید و گزینهٔ اتصال به سرور را در بخش تنظیمات محیط آزمایشی فعال کنید. درخواست‌های `/api` به پورت ۵۰۸۰ فرستاده می‌شوند. سرویس پیش‌فرض بر اساس قواعد ثابت پاسخ می‌دهد. برای استفاده از مدل واقعی، روی سرور مقدار `AGENTIFY_AI_PROVIDER` را `openai` یا `ollama` بگذارید. نام مدل را در `AGENTIFY_AI_MODEL` و نشانی سازگار با پسوند `/v1` را در `AGENTIFY_AI_BASE_URL` تنظیم کنید. در صورت نیاز کلید را فقط روی سرور در `AGENTIFY_AI_API_KEY` قرار دهید. [نمونهٔ تنظیمات](.env.example) و [قرارداد HTTP](apps/docs/server.md) را ببینید.

### شخصی‌سازی

![میمو، موچی، بو و اوربیت](assets/branding/gallery.png)

```js
assistant.updateConfig({
  mascot: { preset: 'mochi', name: 'موچی', size: 60, position: 'bottom-left' },
  theme: 'auto'
})
```

برای نمایش دکمهٔ ساده `mascot: false` را تنظیم کنید. می‌توانید تصویر دلخواه، تصویر جداگانه برای هر حالت یا تابع نمایش اختصاصی بدهید. [راهنمای شخصیت‌ها](apps/docs/characters.md) · [تصویر تنظیمات](assets/screenshots/customize.png)

## تهیهٔ نقشهٔ سایت

فقط محیط آزمایشی مجاز و دارای داده‌های ساختگی را اسکن کنید. پس از اجرای init، در فایل `agentify.config.mjs` نشانی پایه و مسیرهای مستثنا را تعیین کنید. برای اسکن فروشگاه نمونه، مقدار `baseUrl` را برابر نشانی نمایش‌داده‌شده در ترمینال Vite بگذارید.

```sh
pnpm --filter @agentify/cli build
pnpm exec playwright install chromium
node packages/cli/dist/cli.js init
# Edit agentify.config.mjs before scanning
node packages/cli/dist/cli.js scan
node packages/cli/dist/cli.js validate
node packages/cli/dist/cli.js inspect
node packages/cli/dist/cli.js preview
node packages/cli/dist/cli.js scan --update
```

محتوای `.agentify/manifest.json` را بررسی کنید. مسیر مطلق نسخهٔ عمومی را در `AGENTIFY_MANIFEST` بگذارید و سرویس را دوباره اجرا کنید. نتایج اسکن حساب‌های واردشده باید خصوصی بماند. [گزینه‌های اسکن و ساختار فایل](apps/docs/cli.md)

## معماری

```mermaid
flowchart RL
  A[سایت آزمایشی] --> B[اسکنر محلی]
  S[تحلیل کد] --> B
  B --> C[نقشهٔ عمومی بازبینی‌شده]
  C --> D[سرور دستیار]
  E[برنامهٔ میزبان] --> F[SDK مرورگر]
  F --> G[راهنما و گفت‌وگوی محلی]
  F <-->|HTTP| D
  D <-->|اختیاری| H[مدل زبانی]
```

در مرورگر کاربر فقط SDK اجرا می‌شود. اسکنر در زمان توسعه کار می‌کند. سرور ابتدا راهنماهای شناخته‌شده را بررسی می‌کند، در نقشهٔ مسیرها جست‌وجو می‌کند و اعتبار پاسخ مدل را می‌سنجد. می‌توانید هر سرویس سازگار با قرارداد HTTP را جایگزین کنید.

## میزبانی و حریم خصوصی

برای ساخت فروشگاه و سرویس داخلی، `docker compose up --build` را اجرا کنید و فروشگاه را روی پورت ۵۱۷۳ همان دستگاه باز کنید. اجرای عملی Docker هنوز بررسی نشده است. برای دسترسی عمومی، TLS، احراز هویت، محدودیت مصرف و مبدأهای مجاز را تنظیم کنید. برای هر پروژه از نقشهٔ عمومی جداگانه استفاده کنید.

- ارسال آمار پیش‌فرض وجود ندارد. SDK مقدار ورودی‌های فرم و HTML خام را ارسال نمی‌کند. برای بخش‌های خصوصی از `data-agent-ignore` و برای کنترل‌های حساس از `data-agent-sensitive` استفاده کنید.
- پیش از فعال کردن پردازش روی سرور، برچسب‌ها، مسیرها و پیام‌های ارسالی را بررسی کنید. کلید مدل را هرگز در جاوااسکریپت نگذارید.
- مدل نمی‌تواند به‌جای کاربر کلیک کند. ابزارها را صریح ثبت کنید و مجوز و پارامترها را در برنامهٔ خود بررسی کنید. اجرای ابزار به تأیید کاربر نیاز دارد.

[سیاست امنیتی](SECURITY.md) · [حریم خصوصی و دسترس‌پذیری](apps/docs/safety.md)

## وضعیت و محدودیت‌ها

| بخش | وضعیت |
|---|---|
| اسکریپت و ماژول SDK، راهنمای دوزبانه و چهار شخصیت | در مرورگرهای واقعی آزمایش شده‌اند |
| اسکنر، تحلیل کد و نقشهٔ مسیرها | روی نمونه‌های محلی و فروشگاه آزمایش شده‌اند |
| سرور نمایشی | بدون کلید اجرا شده است |
| اتصال سازگار با OpenAI و Ollama | با پاسخ‌های کنترل‌شدهٔ HTTP آزمایش شده است |
| Docker و CI میزبانی‌شده | پیکربندی آماده است و به آزمون عملی نیاز دارد |

مرورگرهای جدید مبتنی بر Chromium، Firefox و WebKit هدف پروژه‌اند. راهنماهای ثبت‌شده پس از جابه‌جایی بین صفحه‌ها ادامه می‌یابند. برنامه‌های پیشنهادی مدل به عناصر صفحهٔ فعلی وابسته‌اند. پس از تغییر صفحه درخواست را تکرار کنید. اسکنر از پیوندهای مجاز پیروی می‌کند، تغییرمسیر و مسیرهای دارای پارامتر جست‌وجو را کنار می‌گذارد و هنگام به‌روزرسانی دوباره به صفحه‌ها سر می‌زند. قاب‌های دامنهٔ دیگر، Shadow DOM بسته و کنترل‌های پیچیده به یکپارچه‌سازی بیشتر نیاز دارند. [گزارش آمادگی](IMPLEMENTATION_STATUS.md) · [نقشهٔ راه](ROADMAP.md)

## توسعه و مشارکت

```sh
pnpm exec playwright install chromium firefox webkit
dotnet restore server/server.slnx
dotnet build server/server.slnx
dotnet test server/server.slnx
pnpm verify
node --test tests/integration/manifest.mjs
pnpm release
pnpm docs:dev
```

دستور `pnpm verify` بسته‌ها، فروشگاه و مستندات را می‌سازد و بررسی نوع، کیفیت کد و آزمون‌های محلی و مرورگر را اجرا می‌کند. `pnpm release` سقف ۳۲ کیبی‌بایت برای نسخهٔ فشرده را بررسی می‌کند و دو بسته را محلی نصب می‌کند. این دستور چیزی منتشر نمی‌کند.

[مشارکت](CONTRIBUTING.md) · [آیین رفتار](CODE_OF_CONDUCT.md) · [تغییرات](CHANGELOG.md) · [مجوز MIT](LICENSE)
