# تعليمات GitHub

1. أنشئ مستودعًا **خاصًا** جديدًا على GitHub (بدون README).
2. من مجلد المشروع:
```bash
git init
git add .
git commit -m "Bright Dairy Store"
git branch -M main
git remote add origin https://github.com/<حسابك>/<المستودع>.git
git push -u origin main
```
3. تأكد أن `.gitignore` يمنع رفع: `.dev.vars` و`node_modules` و`.wrangler`. **لا ترفع أي سر.**
4. `database_id` و`id` (KV) في `wrangler.toml` معرّفات وليست أسرارًا، لكن يفضّل إبقاء المستودع خاصًا.

## النشر التلقائي من GitHub (اختياري)
Cloudflare Dashboard → Workers & Pages → Create → Import a repository → اختر المستودع.
- Build command: اتركه فارغًا (لا يوجد Build).
- Deploy command: `npx wrangler deploy`
ثم اربط الـ Bindings والأسرار كما في `docs/CLOUDFLARE.md`. (الاتصال بـ GitHub يتم من حسابك مباشرة؛ لا نحتاج أي توكن في الكود.)


## النشر التلقائي من GitHub Actions (مجهّز في هذا المشروع)
ضع **محتويات مجلد المشروع نفسه** في جذر المستودع (بحيث يظهر `wrangler.toml` بجانب `package.json`)، ثم أضف القيم التالية من Settings → Secrets and variables → Actions → New repository secret:

- `CLOUDFLARE_API_TOKEN`: توكن Cloudflare بصلاحية Workers Scripts:Edit وD1:Edit وWorkers KV Storage:Edit للحساب المقصود.
- `CLOUDFLARE_ACCOUNT_ID`: معرّف حساب Cloudflare.
- `D1_DATABASE_ID`: معرّف قاعدة `bright-dairy-db` بعد إنشائها.
- `MEDIA_KV_NAMESPACE_ID`: معرّف مساحة KV باسم `MEDIA_KV` بعد إنشائها.
- `ADMIN_SETUP_TOKEN`: سر عشوائي طويل لا يقل عن 16 حرفًا.

أنشئ قاعدة D1 ومساحة KV مرة واحدة من Cloudflare Dashboard أو Wrangler، ثم أضف معرّفَيهما إلى GitHub Secrets. بعد ذلك كل Push إلى `main` يشغّل النشر تلقائيًا عبر `.github/workflows/deploy.yml` ويطبّق migrations ثم ينشر Worker ويضبط سر الإعداد الأول. راجع سجل Actions للتأكد من نجاح كل خطوة.
