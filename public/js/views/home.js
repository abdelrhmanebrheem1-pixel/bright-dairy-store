import { h, api, icon } from '../lib.js';
import { S, state, mediaSrc } from '../app.js';
import { productCard, catCard, sectionHead, skeletonGrid } from './shared.js';

function hero() {
  const slide = S().hero?.slides?.find((s) => s.image_desktop);
  if (!slide) return null;
  const image = h('img', { src: mediaSrc(slide.image_desktop), alt: '', fetchpriority: 'high', loading: 'eager', style: { objectFit: 'contain' } });
  const picture = h('picture', {}, slide.image_mobile ? h('source', { media: '(max-width:720px)', srcset: mediaSrc(slide.image_mobile) }) : null, image);
  return h('section', { class: 'hero container', 'aria-label': 'صورة واجهة المتجر' },
    h('div', { class: 'hero-box hero-image-only', style: { aspectRatio: '16 / 9', minHeight: '0', background: '#fff' } },
      h('div', { class: 'hero-slide on', style: { '--ov': 0 }, 'aria-hidden': 'false' }, picture)));
}
const HREF = { featured: '/search?section=featured', deals: '/search?section=deals', best: '/search?section=best', latest: '/search?section=latest', highlight: '/search?section=highlight', suggested: '/search?section=suggested' };

export async function render() {
  const root = h('div', {});
  if (!S().meta.setup_done && !state.preview && !S().brand.name) root.append(h('div', { class: 'container' }, h('div', { class: 'setup-note' }, h('b', {}, 'المتجر قيد الإعداد. '), 'أضف اسم المتجر والمنتجات من لوحة الإدارة /admin ثم أعد تحميل الصفحة.')));
  const heroNode = hero();\n  if (heroNode) root.append(heroNode);
  const holder = h('div', {}, h('div', { class: 'container section' }, skeletonGrid(4)));
  root.append(holder);
  const { sections } = await api('/api/home');
  holder.replaceChildren();
  if (!sections.length) holder.append(h('div', { class: 'container section' }, h('div', { class: 'empty' }, icon('image'), h('h3', {}, 'لا توجد منتجات بعد'), h('p', { class: 'muted' }, 'ستظهر المنتجات هنا بعد إضافتها من لوحة الإدارة.'))));
  for (const s of sections) {
    const body = s.id === 'categories' ? h('div', { class: 'cats ' + (s.layout === 'cards' ? '' : s.layout) }, s.items.map((c) => catCard(c, s.layout)))
      : h('div', { class: s.layout === 'carousel' ? 'carousel' : 'grid' }, s.items.map(productCard));
    holder.append(h('section', { class: 'container section', 'aria-label': s.title }, sectionHead(s.title, s.id === 'categories' ? '/categories' : HREF[s.id]), body));
  }
  document.title = S().seo.title || [S().brand.name, S().brand.tagline].filter(Boolean).join(' — ') || document.title;
  return root;
}
