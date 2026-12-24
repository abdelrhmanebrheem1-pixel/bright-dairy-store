# Cloudflare — برايت لمنتجات الألبان

## الروابط المنشورة
- المتجر: https://bright-dairy-store.sayed-alattar.workers.dev/
- لوحة الإدارة: https://bright-dairy-store.sayed-alattar.workers.dev/admin/

تم إنشاء الموارد الفعلية وربطها في `wrangler.toml`:
- Worker: `bright-dairy-store`
- D1: `bright-dairy-db`
- KV: `bright-dairy-media` (Binding name: `MEDIA_KV`)

## النشر من GitHub Actions
أضف `CLOUDFLARE_API_TOKEN` و`CLOUDFLARE_ACCOUNT_ID` إلى GitHub repository secrets، ثم ادفع تحديثًا إلى `main`. سيجري الاختبار ثم تطبيق migrations ونشر Worker.

## الإعداد الأول
في Cloudflare Dashboard افتح Worker `bright-dairy-store` ثم Settings → Variables and Secrets. أضف Secret باسم `ADMIN_SETUP_TOKEN` بقيمة عشوائية طويلة لا تقل عن 16 حرفًا. افتح بعدها `/admin/` وأنشئ المدير الأول؛ شاشة الإعداد تعمل مرة واحدة فقط.

## الموارد
- D1 Database ID: `42ca5216-c428-403a-840a-1b401eceebab`
- KV Namespace ID: `6ed50fb7cc464b79878770336e028433`
- Cron: `17 3 * * *` (تنظيف الجلسات وحدود الطلبات).

لا توجد بوابة دفع إلكتروني مدمجة؛ يمكن تفعيل الدفع عند الاستلام وطرق الدفع اليدوية من لوحة الإدارة.
