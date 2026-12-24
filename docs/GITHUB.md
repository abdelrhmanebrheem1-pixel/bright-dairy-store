# إعداد GitHub والنشر

المستودع يحتوي على المشروع في الجذر، مع فصل واضح بين:
- `src/`: كود Worker وواجهات API.
- `public/`: المتجر ولوحة الإدارة وملفات PWA.
- `migrations/`: ترحيلات D1.
- `tests/`: اختبارات الوحدة والتكامل والمتصفح.

## GitHub Actions
أضف السرّين التاليين من Settings → Secrets and variables → Actions:
- `CLOUDFLARE_API_TOKEN`: توكن بصلاحيات Workers Scripts:Edit وD1:Edit (وقراءة/كتابة KV عند الحاجة).
- `CLOUDFLARE_ACCOUNT_ID`: معرّف حساب Cloudflare الذي توجد فيه موارد برايت.

معرّفات D1 وKV موجودة بالفعل في `wrangler.toml` وليست أسرارًا. بعد إضافة السرّين، شغّل Workflow يدويًا من Actions → Deploy Bright Dairy Store → Run workflow. أبقيت التشغيل يدويًا حتى لا يفشل النشر قبل إعداد الأسرار.

## سر الإعداد الأول للمدير
بعد النشر، أضف `ADMIN_SETUP_TOKEN` من Cloudflare Dashboard → Workers & Pages → bright-dairy-store → Settings → Variables and Secrets → Add → Secret، ثم افتح `/admin/` واستخدم الرمز مرة واحدة لإنشاء المدير الأول. لا تضع الرمز في ملفات GitHub.
