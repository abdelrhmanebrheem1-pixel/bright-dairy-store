import { h, icon, api, toast, ctx, field, input, select, check, errMsg, guard, toMinor, fromMinor, imageField, confirmBox } from './core.js';

const FONTS = ['Readex Pro', 'IBM Plex Sans Arabic', 'Cairo', 'Tajawal', 'Almarai', 'Noto Kufi Arabic', 'Alexandria', 'Changa', 'El Messiri', 'Rubik'];
const COLORS = [['ink', 'الأسود الليلي'], ['navy', 'الكحلي العميق'], ['primary', 'البنفسجي الأساسي'], ['primary_bright', 'البنفسجي الفاتح'], ['accent', 'لون التمييز (الليموني)'], ['surface', 'خلفية الصفحة'], ['white', 'الأبيض'], ['muted', 'لون النص الثانوي']];
const SECT_NAMES = { categories: 'الأقسام', featured: 'مختارات المتجر', deals: 'عروض اليوم', best: 'الأكثر مبيعًا', latest: 'أحدث المنتجات', highlight: 'المنتجات المميزة', suggested: 'منتجات مقترحة' };

export async function customizer() {
  const draft = structuredClone(ctx.settings), dirty = new Set();
  let ready = false;
  const frame = h('iframe', { src: '/?preview=1', title: 'معاينة المتجر' });
  const push = () => { if (ready) frame.contentWindow?.postMessage({ type: 'aurora:preview', settings: draft }, location.origin); };
  const status = h('span', { class: 'hint' }, 'لا توجد تغييرات');
  const touch = (key, rerender) => { dirty.add(key); status.textContent = 'تغييرات غير محفوظة'; status.className = 'dirty'; push(); if (rerender) rerender(); };
  window.addEventListener('message', function onMsg(e) { if (e.origin === location.origin && e.data?.type === 'aurora:preview-ready') { ready = true; push(); } if (!document.body.contains(frame)) window.removeEventListener('message', onMsg); });

  const T = (key, path, label, props = {}, hint) => { const o = path.reduce((a, k) => a[k], draft[key]), last = path.at(-1); return field(label, input({ value: o ?? '', ...props, oninput: (e) => { path.slice(0, -1).reduce((a, k) => a[k], draft[key])[last] = e.target.value; touch(key); } }), hint); };
  const panel = (title, ...kids) => h('details', { class: 'card', open: title === 'هوية المتجر' }, h('summary', { style: { cursor: 'pointer', font: '600 16px var(--font-display)' } }, title), h('div', { style: { display: 'grid', gap: '14px', marginTop: '14px' } }, ...kids));

  /* الهوية */
  const brand = panel('هوية المتجر', T('brand', ['name'], 'اسم المتجر', { maxlength: 60 }), T('brand', ['tagline'], 'الشعار النصي (يظهر في الواجهة)', { maxlength: 120 }), field('وصف المتجر', h('textarea', { class: 'textarea', maxlength: 400, value: draft.brand.description, oninput: (e) => { draft.brand.description = e.target.value; touch('brand'); } })),
    imageField('الشعار', draft.brand.logo, (v) => { draft.brand.logo = v; touch('brand'); }, { hint: 'يفضّل PNG أو WebP بخلفية شفافة' }), imageField('أيقونة المتصفح (Favicon)', draft.brand.favicon, (v) => { draft.brand.favicon = v; touch('brand'); }));
  /* الألوان والخطوط */
  const theme = panel('الألوان والخطوط', h('div', { class: 'color-row' }, COLORS.map(([k, l]) => h('label', {}, h('input', { type: 'color', value: draft.theme.colors[k], oninput: (e) => { draft.theme.colors[k] = e.target.value; touch('theme'); } }), l))),
    h('div', { class: 'form-grid' }, field('خط العناوين', select(FONTS.map((f) => [f, f]), draft.theme.font_display, { onchange: (e) => { draft.theme.font_display = e.target.value; touch('theme'); } })), field('خط النص', select(FONTS.map((f) => [f, f]), draft.theme.font_body, { onchange: (e) => { draft.theme.font_body = e.target.value; touch('theme'); } }))),
    field(`استدارة الحواف: ${draft.theme.radius}px`, input({ type: 'range', min: 0, max: 28, value: draft.theme.radius, oninput: (e) => { draft.theme.radius = Number(e.target.value); e.target.closest('.field').querySelector('label').textContent = `استدارة الحواف: ${e.target.value}px`; touch('theme'); } })),
    h('button', { class: 'btn btn-ghost btn-sm', style: { justifySelf: 'start' }, onclick: () => { Object.assign(draft.theme.colors, { ink: '#18323A', navy: '#174D5B', primary: '#16869A', primary_bright: '#36AFC0', accent: '#B9DD76', surface: '#F4F9F8', white: '#FFFFFF', muted: '#657B80' }); touch('theme'); toast('أُعيدت ألوان AURORA — اضغط حفظ للتثبيت'); location.hash = '#/customize'; } }, 'استعادة ألوان برايت الافتراضية'));
  /* صورة واجهة المتجر فقط — بدون عناوين أو أزرار */
  const currentHeroImage = draft.hero.slides.find((s) => s.image_desktop)?.image_desktop || null;
  draft.hero.slides = currentHeroImage ? [{
    title: '', text: '', badge: '', cta_label: '', cta_link: '',
    image_desktop: currentHeroImage, image_mobile: null,
    text_color: '#ffffff', overlay: 0, align: 'start'
  }] : [];
  const heroImage = panel('صورة واجهة المتجر',
    h('p', { class: 'hint', style: { margin: 0 } }, 'ارفع صورة الواجهة من جهازك أو اخترها من مكتبة الصور. ستظهر الصورة وحدها بدون أي كلام أو أزرار فوقها.'),
    imageField('صورة الواجهة الرئيسية', currentHeroImage, (v) => {
      draft.hero.slides = v ? [{
        title: '', text: '', badge: '', cta_label: '', cta_link: '',
        image_desktop: v, image_mobile: null,
        text_color: '#ffffff', overlay: 0, align: 'start'
      }] : [];
      touch('hero');
    }, { hint: 'يفضّل صورة أفقية عالية الجودة بنسبة 16:9.' }));
  /* أقسام الصفحة الرئيسية */
  const secBox = h('div', { style: { display: 'grid', gap: '8px' } });
  const drawSecs = () => secBox.replaceChildren(...draft.home.sections.map((s, i) => h('div', { class: 'sect-item' },
    h('div', { class: 'row', style: { gap: '2px', flexDirection: 'column' } }, h('button', { class: 'btn-icon', style: { width: '26px', height: '22px' }, disabled: i === 0, 'aria-label': 'أعلى', onclick: () => { [draft.home.sections[i - 1], draft.home.sections[i]] = [s, draft.home.sections[i - 1]]; touch('home', drawSecs); } }, icon('up')), h('button', { class: 'btn-icon', style: { width: '26px', height: '22px' }, disabled: i === draft.home.sections.length - 1, 'aria-label': 'أسفل', onclick: () => { [draft.home.sections[i + 1], draft.home.sections[i]] = [s, draft.home.sections[i + 1]]; touch('home', drawSecs); } }, icon('down'))),
    h('div', { style: { display: 'grid', gap: '6px' } }, h('div', { class: 'row' }, check(SECT_NAMES[s.id], s.enabled, (v) => { s.enabled = v; touch('home'); })), h('div', { class: 'form-grid' }, input({ value: s.title, maxlength: 60, placeholder: 'عنوان القسم', 'aria-label': 'العنوان', oninput: (e) => { s.title = e.target.value; touch('home'); } }), select(s.id === 'categories' ? [['cards', 'بطاقات صور'], ['circles', 'دوائر'], ['wide', 'عريضة']] : [['grid', 'شبكة'], ['carousel', 'شريط أفقي']], s.layout, { 'aria-label': 'شكل العرض', onchange: (e) => { s.layout = e.target.value; touch('home'); } })), input({ type: 'number', min: 2, max: 24, value: s.limit, 'aria-label': 'عدد العناصر', title: 'عدد العناصر', style: { maxWidth: '120px' }, oninput: (e) => { s.limit = Number(e.target.value) || 8; touch('home'); } })), h('span', {}))));
  drawSecs();
  const home = panel('أقسام الصفحة الرئيسية', h('p', { class: 'hint', style: { margin: 0 } }, 'أظهر/أخفِ كل منطقة وأعد ترتيبها بالأسهم وغيّر عنوانها وشكل عرضها.'), secBox);
  /* النصوص */
  const texts = panel('النصوص والأزرار', ...[['announcement', 'شريط إعلان أعلى الموقع (اتركه فارغًا لإخفائه)'], ['hero_cta', 'زر الواجهة الافتراضية'], ['add_to_cart', 'زر إضافة للسلة'], ['checkout_button', 'زر إتمام الطلب'], ['order_success_note', 'رسالة تأكيد الطلب'], ['footer_note', 'نص أسفل الصفحة']].map(([k, l]) => T('texts', [k], l, { maxlength: 200 })));
  /* التواصل */
  const contact = panel('معلومات التواصل', h('div', { class: 'form-grid' }, T('contact', ['phone'], 'الهاتف', { dir: 'ltr' }), T('contact', ['whatsapp'], 'رقم واتساب (بصيغة دولية)', { dir: 'ltr', placeholder: '201001234567' }, 'يُستخدم لإرسال تفاصيل الطلب'), T('contact', ['email'], 'البريد', { dir: 'ltr' }), T('contact', ['hours'], 'ساعات العمل')), T('contact', ['address'], 'العنوان'),
    h('div', { class: 'form-grid' }, ...[['facebook', 'فيسبوك'], ['instagram', 'إنستغرام'], ['x', 'إكس'], ['tiktok', 'تيك توك'], ['youtube', 'يوتيوب']].map(([k, l]) => T('contact', [k], l + ' (رابط https)', { dir: 'ltr', placeholder: 'https://' }))));
  /* التجارة */
  const c = draft.commerce;
  const areasBox = h('div', { style: { display: 'grid', gap: '8px' } }), payBox = h('div', { style: { display: 'grid', gap: '8px' } });
  const drawAreas = () => areasBox.replaceChildren(...c.delivery_areas.map((a, i) => h('div', { class: 'val-row' }, input({ value: a.name, placeholder: 'اسم المنطقة', oninput: (e) => { a.name = e.target.value; touch('commerce'); } }), input({ inputmode: 'decimal', value: fromMinor(a.fee_minor), placeholder: 'الرسوم', oninput: (e) => { a.fee_minor = toMinor(e.target.value) || 0; touch('commerce'); } }), h('button', { class: 'btn-icon', 'aria-label': 'حذف', onclick: () => { c.delivery_areas.splice(i, 1); touch('commerce', drawAreas); } }, icon('close')))), h('button', { class: 'btn btn-ghost btn-sm', style: { justifySelf: 'start' }, onclick: () => { c.delivery_areas.push({ name: '', fee_minor: 0 }); touch('commerce', drawAreas); } }, icon('plus'), 'منطقة توصيل'));
  const drawPay = () => payBox.replaceChildren(...c.payment_methods.map((m, i) => h('div', { class: 'opt-box' }, h('div', { class: 'row' }, h('div', { class: 'grow' }, input({ value: m.label, placeholder: 'اسم طريقة الدفع', oninput: (e) => { m.label = e.target.value; touch('commerce'); } })), check('مفعّلة', m.enabled, (v) => { m.enabled = v; touch('commerce'); }), i > 0 || c.payment_methods.length > 1 ? h('button', { class: 'btn-icon', 'aria-label': 'حذف', onclick: () => { c.payment_methods.splice(i, 1); touch('commerce', drawPay); } }, icon('trash')) : null), input({ value: m.note, placeholder: 'تعليمات تظهر للعميل (مثل رقم المحفظة)', oninput: (e) => { m.note = e.target.value; touch('commerce'); } }))), h('button', { class: 'btn btn-ghost btn-sm', style: { justifySelf: 'start' }, onclick: () => { c.payment_methods.push({ id: 'pm' + Date.now().toString(36), label: '', enabled: true, note: '' }); touch('commerce', drawPay); } }, icon('plus'), 'طريقة دفع'));
  drawAreas(); drawPay();
  const money = (label, k, hint) => field(label, input({ inputmode: 'decimal', value: fromMinor(c[k]), oninput: (e) => { c[k] = toMinor(e.target.value) || 0; touch('commerce'); } }), hint);
  const commerce = panel('التوصيل والدفع والعملة', h('div', { class: 'form-grid' }, T('commerce', ['currency'], 'رمز العملة (يظهر للعميل)', { maxlength: 12 }), T('commerce', ['currency_code'], 'كود العملة ISO (للـ SEO)', { maxlength: 3, dir: 'ltr', placeholder: 'EGP' }), money('رسوم التوصيل الافتراضية', 'delivery_fee_minor', 'تُستخدم عند عدم تعريف مناطق'), money('توصيل مجاني فوق مبلغ', 'free_delivery_over_minor', '0 = معطّل'), money('الحد الأدنى للطلب', 'min_order_minor', '0 = بدون حد')),
    h('div', {}, h('h3', { style: { marginBottom: '8px' } }, 'مناطق التوصيل'), h('p', { class: 'hint', style: { marginTop: 0 } }, 'عند إضافة مناطق يختار العميل منطقته وتُحسب الرسوم تلقائيًا.'), areasBox), h('div', {}, h('h3', { style: { marginBottom: '8px' } }, 'طرق الدفع'), payBox),
    h('div', { class: 'checks' }, check('السماح بالشراء كضيف', c.guest_checkout, (v) => { c.guest_checkout = v; touch('commerce'); }), check('تفعيل المفضلة', c.favorites, (v) => { c.favorites = v; touch('commerce'); }), check('زر إرسال الطلب عبر واتساب', c.whatsapp_button, (v) => { c.whatsapp_button = v; touch('commerce'); })));
  const seo = panel('تحسين محركات البحث (SEO)', T('seo', ['title'], 'عنوان الصفحة الرئيسية', { maxlength: 70 }), T('seo', ['description'], 'وصف الصفحة الرئيسية', { maxlength: 200 }), imageField('صورة المشاركة (Open Graph)', draft.seo.og_image, (v) => { draft.seo.og_image = v; touch('seo'); }));

  const save = h('button', { class: 'btn btn-primary', onclick: (e) => guard(async () => {
    if (!dirty.size) return toast('لا توجد تغييرات للحفظ');
    const changes = {}; dirty.forEach((k) => { changes[k] = draft[k]; });
    if (!draft.meta.setup_done) { draft.meta.setup_done = true; changes.meta = draft.meta; }
    const r = await api('/api/admin/settings', { method: 'PUT', body: { changes } });
    ctx.settings = r.settings; dirty.clear(); status.textContent = 'تم الحفظ وظهرت التغييرات في المتجر'; status.className = 'hint'; toast('تم حفظ التخصيص', 'ok');
  }, e.currentTarget) }, 'حفظ التغييرات');
  const dev = (label, cls) => h('button', { class: 'btn btn-ghost btn-sm', onclick: () => { frame.className = cls; } }, label);
  return h('div', { class: 'content' }, h('div', { class: 'cz' },
    h('div', { class: 'cz-panel' }, brand, theme, heroImage, home, texts, contact, commerce, seo, h('div', { class: 'sticky-save' }, save, status)),
    h('div', { class: 'cz-frame' }, h('div', { class: 'devices' }, dev('كمبيوتر', ''), dev('موبايل', 'mobile'), h('a', { class: 'btn btn-ghost btn-sm', href: '/', target: '_blank', style: { marginInlineStart: 'auto' } }, 'فتح المتجر')), frame)));
}

export async function account() {
  const cp = input({ type: 'password', autocomplete: 'current-password' }), np = input({ type: 'password', autocomplete: 'new-password' });
  return h('div', { class: 'content' }, h('div', { class: 'card', style: { maxWidth: '520px', display: 'grid', gap: '14px' } }, h('h2', {}, 'حساب الإدارة'), h('div', { class: 'hint' }, `اسم المستخدم: ${ctx.admin.username}`), field('كلمة المرور الحالية', cp), field('كلمة المرور الجديدة', np, '10 أحرف على الأقل. سيتم تسجيل الخروج من كل الأجهزة.'),
    h('button', { class: 'btn btn-primary', onclick: (e) => guard(async () => { await api('/api/admin/change-password', { method: 'POST', body: { current_password: cp.value, new_password: np.value } }); toast('تم التغيير. سجّل الدخول من جديد.', 'ok'); setTimeout(() => location.reload(), 900); }, e.currentTarget) }, 'تغيير كلمة المرور')));
}
