import { h, api, icon, toast, fmtDate } from '../lib.js';
import { S, state, go, fm, loadUser, renderChrome, replaceCart, canInstall, installApp } from '../app.js';
import { emptyState } from './shared.js';
import { orderDetails } from './cart.js';

const field = (id, label, props = {}, tag = 'input') => h('div', { class: 'field' }, h('label', { for: id }, label), h(tag, { id, class: tag === 'textarea' ? 'textarea' : 'input', ...props }));

function authView(mode) {
  const next = new URLSearchParams(location.search).get('next');
  const safeNext = next && /^\/(?!\/)/.test(next) ? next : '/account';
  if (state.user) { go(safeNext, { replace: true }); return h('div'); }
  let tab = mode;
  const box = h('div', { class: 'panel', style: { maxWidth: '460px', margin: '24px auto' } });
  const draw = () => {
    const err = h('div', { class: 'issue', hidden: true, role: 'alert' });
    const isReg = tab === 'register';
    const form = h('form', { class: 'form', novalidate: true, onsubmit: async (e) => {
      e.preventDefault(); err.hidden = true; const btn = form.querySelector('button[type=submit]'); btn.disabled = true;
      const v = (id) => form.querySelector('#' + id)?.value || '';
      try {
        await api(isReg ? '/api/account/register' : '/api/account/login', { method: 'POST', body: isReg ? { name: v('a-name'), phone: v('a-phone'), password: v('a-pass') } : { phone: v('a-phone'), password: v('a-pass') } });
        await loadUser(); renderChrome(); toast(isReg ? 'تم إنشاء حسابك' : 'مرحبًا بعودتك', 'ok'); go(safeNext, { replace: true });
      } catch (x) { err.textContent = x.message; err.hidden = false; btn.disabled = false; }
    } },
      isReg ? field('a-name', 'الاسم', { autocomplete: 'name' }) : null, field('a-phone', 'رقم الهاتف', { type: 'tel', dir: 'ltr', autocomplete: 'tel', inputmode: 'tel' }),
      field('a-pass', 'كلمة المرور', { type: 'password', autocomplete: isReg ? 'new-password' : 'current-password' }), isReg ? h('small', { class: 'muted' }, '8 أحرف على الأقل') : null, err,
      h('button', { class: 'btn btn-primary btn-block', type: 'submit' }, isReg ? 'إنشاء الحساب' : 'تسجيل الدخول'));
    box.replaceChildren(h('div', { class: 'tabs', role: 'tablist' }, h('button', { role: 'tab', class: tab === 'login' ? 'on' : '', onclick: () => { tab = 'login'; draw(); } }, 'دخول'), h('button', { role: 'tab', class: isReg ? 'on' : '', onclick: () => { tab = 'register'; draw(); } }, 'حساب جديد')), form,
      S().commerce.guest_checkout ? h('p', { class: 'muted', style: { textAlign: 'center', fontSize: '14px', marginBottom: 0 } }, 'يمكنك أيضًا الطلب بدون حساب من صفحة السلة.') : null);
  };
  draw(); return h('div', { class: 'container' }, box);
}

async function accountView(section = 'orders', params) {
  if (!state.user) { go('/login?next=' + encodeURIComponent(location.pathname), { replace: true }); return h('div'); }
  const nav = h('nav', { 'aria-label': 'حسابي' },
    [['orders', 'طلباتي', 'orders'], ['addresses', 'عناويني', 'pin'], ['profile', 'بياناتي', 'user']].map(([k, l, ic]) => h('a', { href: '/account/' + k, 'data-link': '', class: section === k ? 'on' : '' }, icon(ic), l)),
    h('button', { onclick: async () => { await api('/api/account/logout', { method: 'POST' }); state.user = null; renderChrome(); toast('تم تسجيل الخروج'); go('/'); } }, icon('out'), 'تسجيل الخروج'));
  const main = h('div', {});
  if (section === 'orders') {
    const { orders } = await api('/api/account/orders');
    main.append(h('div', { class: 'panel' }, h('h2', {}, 'سجل الطلبات'), orders.length ? h('div', { class: 'olist' }, orders.map((o) => h('a', { href: '/account/order/' + o.order_no, 'data-link': '' }, h('div', {}, h('b', { dir: 'ltr' }, o.order_no), h('small', { class: 'muted', style: { display: 'block' } }, `${fmtDate(o.created_at)} — ${o.items_count} منتج`)), h('div', { style: { textAlign: 'end' } }, h('b', {}, fm(o.total_minor)), h('br'), h('span', { class: 'status ' + o.status }, { new: 'جديد', reviewing: 'قيد المراجعة', preparing: 'جاري التجهيز', out_for_delivery: 'خرج للتوصيل', delivered: 'تم التسليم', cancelled: 'ملغي' }[o.status]))))) : emptyState('لا توجد طلبات بعد', 'ستظهر طلباتك هنا بعد أول عملية شراء.', h('a', { class: 'btn btn-primary', href: '/', 'data-link': '' }, 'ابدأ التسوق'))));
  } else if (section === 'order') {
    const no = params; const { order } = await api('/api/account/orders/' + encodeURIComponent(no));
    const acts = h('div', { class: 'buy-row', style: { marginTop: '14px' } },
      h('button', { class: 'btn btn-primary', onclick: async () => { const r = await api(`/api/account/orders/${no}/reorder`, { method: 'POST' }); if (!r.items.length) return toast('لا توجد منتجات متاحة لإعادة الطلب', 'err'); replaceCart(r.items); toast(r.skipped.length ? `أُضيفت المنتجات المتاحة، وتعذر: ${r.skipped.join('، ')}` : 'أُضيفت المنتجات إلى السلة', 'ok'); go('/cart'); } }, 'إعادة الطلب'),
      order.can_cancel ? h('button', { class: 'btn btn-danger', onclick: async () => { if (!confirm('هل تريد إلغاء هذا الطلب؟')) return; try { await api(`/api/account/orders/${no}/cancel`, { method: 'POST' }); toast('تم إلغاء الطلب'); go('/account/order/' + no, { replace: true }); } catch (e) { toast(e.message, 'err'); } } }, 'إلغاء الطلب') : null);
    main.append(h('a', { class: 'link', href: '/account/orders', 'data-link': '' }, '← كل الطلبات'), h('h2', { style: { margin: '8px 0 12px' }, dir: 'ltr' }, order.order_no), orderDetails(order), acts);
  } else if (section === 'addresses') {
    const list = h('div', {}), msg = h('div', {});
    const draw = (items) => list.replaceChildren(...(items.length ? items.map((a) => h('div', { class: 'addr' + (a.is_default ? ' def' : '') }, h('div', {}, h('b', {}, a.label || 'عنوان', a.is_default ? ' (الافتراضي)' : ''), h('div', {}, a.address), a.area && h('small', { class: 'muted' }, a.area)), h('div', { style: { display: 'flex', gap: '8px', alignItems: 'start' } }, !a.is_default && h('button', { class: 'btn btn-ghost btn-sm', onclick: async () => draw((await api('/api/account/addresses/' + a.id, { method: 'PUT', body: { ...a, is_default: 1 } })).addresses) }, 'اجعله افتراضيًا'), h('button', { class: 'btn btn-danger btn-sm', 'aria-label': 'حذف', onclick: async () => draw((await api('/api/account/addresses/' + a.id, { method: 'DELETE' })).addresses) }, icon('trash'))))) : [h('p', { class: 'muted' }, 'لا توجد عناوين محفوظة.')]));
    draw((await api('/api/account/addresses')).addresses);
    const f = h('form', { class: 'form', onsubmit: async (e) => { e.preventDefault(); try { draw((await api('/api/account/addresses', { method: 'POST', body: { label: f.l.value, address: f.a.value, area: f.r.value } })).addresses); f.reset(); toast('تمت إضافة العنوان', 'ok'); } catch (x) { toast(x.message, 'err'); } } },
      h('div', { class: 'two' }, h('div', { class: 'field' }, h('label', {}, 'الاسم (المنزل، العمل…)'), h('input', { class: 'input', name: 'l', maxlength: 40 })), h('div', { class: 'field' }, h('label', {}, 'المنطقة'), h('input', { class: 'input', name: 'r', maxlength: 60 }))),
      h('div', { class: 'field' }, h('label', {}, 'العنوان'), h('textarea', { class: 'textarea', name: 'a', required: true, minlength: 5 })), h('button', { class: 'btn btn-primary', type: 'submit' }, 'حفظ العنوان'));
    main.append(h('div', { class: 'panel' }, h('h2', {}, 'عناويني'), list), h('div', { class: 'panel', style: { marginTop: '16px' } }, h('h3', {}, 'إضافة عنوان'), f));
  } else {
    const u = state.user;
    const f = h('form', { class: 'form', onsubmit: async (e) => { e.preventDefault(); try { const body = { name: f.n.value, alt_phone: f.ap.value }; if (f.np.value) { body.new_password = f.np.value; body.current_password = f.pp.value; } await api('/api/account/me', { method: 'PATCH', body }); await loadUser(); renderChrome(); f.np.value = f.cp.value = ''; toast('تم حفظ التغييرات', 'ok'); } catch (x) { toast(x.message, 'err'); } } },
      h('div', { class: 'field' }, h('label', {}, 'الاسم'), h('input', { class: 'input', name: 'n', value: u.name, required: true })), h('div', { class: 'field' }, h('label', {}, 'رقم الهاتف'), h('input', { class: 'input', value: u.phone, disabled: true, dir: 'ltr' })),
      h('div', { class: 'field' }, h('label', {}, 'هاتف بديل'), h('input', { class: 'input', name: 'ap', value: u.alt_phone, dir: 'ltr' })),
      h('h3', {}, 'تغيير كلمة المرور'), h('div', { class: 'two' }, h('div', { class: 'field' }, h('label', {}, 'الحالية'), h('input', { class: 'input', type: 'password', name: 'cp', autocomplete: 'current-password' })), h('div', { class: 'field' }, h('label', {}, 'الجديدة'), h('input', { class: 'input', type: 'password', name: 'np', autocomplete: 'new-password' }))),
      h('button', { class: 'btn btn-primary', type: 'submit' }, 'حفظ'));
    main.append(h('div', { class: 'panel' }, h('h2', {}, 'بياناتي'), f), canInstall() ? h('div', { class: 'panel', style: { marginTop: '16px' } }, h('h3', {}, 'ثبّت التطبيق'), h('p', { class: 'muted' }, 'أضف المتجر إلى شاشتك الرئيسية لتجربة أسرع.'), h('button', { class: 'btn btn-line', onclick: installApp }, 'تثبيت')) : null);
  }
  return h('div', { class: 'container' }, h('div', { class: 'acct' }, nav, main));
}

export async function render({ mode, params }) {
  if (mode === 'auth') return authView(params[0]);
  const sub = params[0] || 'orders';
  return accountView(sub, params[1]);
}
