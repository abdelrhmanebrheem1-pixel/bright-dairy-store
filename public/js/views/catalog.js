import { h, api, icon, debounce } from '../lib.js';
import { S, state, go } from '../app.js';
import { productCard, catCard, skeletonGrid, emptyState } from './shared.js';

const TITLES = { featured: 'مختارات المتجر', deals: 'عروض اليوم', best: 'الأكثر مبيعًا', latest: 'أحدث المنتجات', highlight: 'منتجات مميزة', suggested: 'منتجات مقترحة' };

export async function render({ mode, params, query }) {
  if (mode === 'categories') return h('div', { class: 'container' }, h('div', { class: 'page-head' }, h('h1', {}, 'كل الأقسام')),
    state.categories.length ? h('div', { class: 'cats' }, state.categories.map((c) => catCard(c))) : emptyState('لا توجد أقسام بعد', 'ستظهر الأقسام هنا عند إضافتها.'));
  const cat = mode === 'category' ? state.categories.find((c) => c.slug === params[0]) : null;
  if (mode === 'category' && !cat) { const e = new Error('not found'); e.status = 404; throw Object.assign(e, { status: 404 }); }
  const section = query.get('section') || '';
  let title = cat ? cat.name : mode === 'favorites' ? 'المفضلة' : section ? TITLES[section] || 'المنتجات' : query.get('q') ? `نتائج البحث عن «${query.get('q')}»` : 'البحث';
  const st = { q: query.get('q') || '', sort: query.get('sort') || (section === 'latest' ? 'new' : 'manual'), page: 1 };
  const grid = h('div', { class: 'grid', 'aria-live': 'polite' }), moreBox = h('div', { class: 'more' }), count = h('span', { class: 'muted' });
  const base = () => {
    const sp = new URLSearchParams({ limit: '24', page: String(st.page), sort: st.sort });
    if (cat) sp.set('category', cat.slug); if (section) sp.set('section', section); if (st.q) sp.set('q', st.q);
    if (mode === 'favorites') sp.set('ids', state.favs.join(','));
    return '/api/products?' + sp;
  };
  async function load(reset) {
    if (reset) { st.page = 1; grid.replaceChildren(...skeletonGrid(6).children); }
    if (mode === 'favorites' && !state.favs.length) { grid.replaceChildren(); moreBox.replaceChildren(); count.textContent = ''; grid.append(emptyState('لا توجد على القلب في أي منتج لحفظه هنا.', h('a', { class: 'btn btn-primary', href: '/', 'data-link': '' }, 'تصفّح المنتجات'))); grid.className = ''; return; }
    const r = await api(base());
    if (reset) grid.replaceChildren(); grid.className = r.total ? 'grid' : '';
    r.items.forEach((p) => grid.append(productCard(p)));
    count.textContent = r.total ? `${r.total} منتج` : '';
    if (!r.total) grid.append(emptyState('لا توجد منتجات مطابقة', st.q ? 'جرّب كلمات أخرى أو تصفّح الأقسام.' : 'لم تتم إضافة منتجات هنا بعد.', h('a', { class: 'btn btn-primary', href: '/categories', 'data-link': '' }, 'تصفّح الأقسام')));
    moreBox.replaceChildren(r.page < r.pages ? h('button', { class: 'btn btn-ghost', onclick: async (e) => { e.currentTarget.disabled = true; st.page++; await load(false); } }, 'عرض المزيد') : '');
  }
  const sortSel = h('select', { class: 'select', 'aria-label': 'الترتيب', onchange: (e) => { st.sort = e.target.value; load(true); } },
    [['manual', 'الترتيب الافتراضي'], ['new', 'الأحدث'], ['best', 'الأكثر مبيعًا'], ['price_asc', 'السعر: الأقل أولًا'], ['price_desc', 'السعر: الأعلى أولًا']].map(([v, l]) => h('option', { value: v, selected: v === st.sort }, l)));
  const searchIn = mode === 'search' && !section ? h('input', { class: 'input', type: 'search', placeholder: 'اكتب اسم المنتج…', value: st.q, 'aria-label': 'بحث', style: { maxWidth: '360px' }, oninput: debounce((e) => { st.q = e.target.value.trim(); history.replaceState({}, '', st.q ? '/search?q=' + encodeURIComponent(st.q) : '/search'); load(true); }, 350) }) : null;
  const chips = cat || mode === 'category' ? h('div', { class: 'chips', style: { marginBottom: '14px' } }, h('a', { class: 'chip', href: '/categories', 'data-link': '' }, 'كل الأقسام'), state.categories.map((c) => h('a', { class: 'chip' + (cat && c.id === cat.id ? ' on' : ''), href: '/c/' + encodeURIComponent(c.slug), 'data-link': '' }, c.name))) : null;
  const root = h('div', { class: 'container' }, h('div', { class: 'page-head' }, h('div', {}, h('h1', {}, title), cat?.description && h('p', { class: 'muted', style: { margin: '4px 0 0' } }, cat.description), count), h('div', { class: 'toolbar' }, searchIn, sortSel)), chips, grid, moreBox);
  await load(true);
  if (cat) document.title = `${cat.name} — ${S().brand.name || ''}`;
  if (searchIn && !st.q) setTimeout(() => searchIn.focus(), 50);
  return root;
}
