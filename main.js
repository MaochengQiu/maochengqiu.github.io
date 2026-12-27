const $ = (s, r = document) => r.querySelector(s);
const all = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
const save = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

/* ---------- Language & theme ---------- */
let english = root.lang === 'en';
let dark = root.classList.contains('dark');
const t = (zh, en) => english ? en : zh;

const imgs = all('.media img');

function render() {
  root.lang = english ? 'en' : 'zh-CN';
  root.classList.toggle('dark', dark);
  $('meta[name=theme-color]').content = dark ? '#08090a' : '#f5f5f7';
  document.title = t('邱茂城 · Maocheng Qiu', 'Maocheng Qiu · 邱茂城');
  $('.portrait img').alt = t('邱茂城 · Maocheng Qiu', $('.portrait img').dataset.alt);
  imgs.forEach(el => {
    el.alt = t(el.dataset.zh ??= el.alt, el.dataset.alt);
    el.parentElement.setAttribute('aria-label', t('放大查看：', 'Enlarge: ') + el.alt);
  });
  const labels = {
    '#language': t('Switch to English', '切换至中文'),
    '#theme': dark ? t('浅色模式', 'Light mode') : t('深色模式', 'Dark mode'),
    '#window': t('窗外界', 'Beyond the Window'),
    '#copy': t('复制邮箱', 'Copy email'),
    '.close': t('关闭', 'Close'),
  };
  for (const [sel, label] of Object.entries(labels)) {
    const el = $(sel); el.title = label; el.setAttribute('aria-label', label);
  }
  sky();
  requestAnimationFrame(() => moveIndicator());
}

function animateTheme() {
  if (reduced) return;
  root.classList.add('theming');
  clearTimeout(animateTheme.id);
  animateTheme.id = setTimeout(() => root.classList.remove('theming'), 500);
}
$('#language').addEventListener('click', () => { english = !english; save('mq-lang', english ? 'en' : 'zh'); render(); });
$('#theme').addEventListener('click', () => { animateTheme(); dark = !dark; save('mq-theme', dark ? 'dark' : 'light'); render(); });
addEventListener('pageshow', render);

/* ---------- Sky window ---------- */
const skyWrap = $('#skyWrap');
function sky() {
  const now = new Date(), h = now.getHours() + now.getMinutes() / 60;
  const i = h < 5 || h >= 19.5 ? 3 : h < 8 ? 0 : h < 16.5 ? 1 : 2;
  const [a, b, c, d, y, zh, en] = [
    ['#96bcdf', '#ffe7c5', '#939ac1', '#55738e', 13, '晨光', 'Dawn'],
    ['#4caaff', '#ecfaff', '#659cb4', '#307765', 8, '晴昼', 'Daylight'],
    ['#9882c8', '#ffb064', '#ad6371', '#593e68', 14, '落日', 'Sunset'],
    ['#17284f', '#f49885', '#57517a', '#222d4b', 16, '暮色', 'Twilight'],
  ][i];
  Object.entries({ sky: a, horizon: b, far: c, near: d }).forEach(([k, v]) => skyWrap.style.setProperty('--' + k, v));
  $('#sun').setAttribute('cy', y);
  $('#stars').style.opacity = i === 3 ? 1 : 0;
  all('.cloud').forEach(el => el.style.opacity = i === 3 ? 0 : .84);
}
setInterval(sky, 60000);

/* ---------- Nav indicator + active section ---------- */
const links = all('.nav-links a');
const ind = $('.ind');
const sections = links.map(a => $(a.getAttribute('href')));
let active = null, hovered = null;

function moveIndicator() {
  const target = hovered || active;
  if (!target) { ind.style.opacity = 0; return; }
  ind.style.width = target.offsetWidth + 'px';
  ind.style.transform = `translateX(${target.offsetLeft}px)`;
  ind.style.opacity = 1;
  if (!ind.classList.contains('ready')) requestAnimationFrame(() => ind.classList.add('ready'));
}
links.forEach(a => {
  a.addEventListener('pointerenter', () => { hovered = a; moveIndicator(); });
  a.addEventListener('pointerleave', () => { hovered = null; moveIndicator(); });
  a.addEventListener('focus', () => { hovered = a; moveIndicator(); });
  a.addEventListener('blur', () => { hovered = null; moveIndicator(); });
});
let ticking = false;
function onScroll() {
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    const line = innerHeight * .4;
    let cur = null;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= line) cur = links[i]; });
    if (cur !== active) {
      active = cur;
      links.forEach(l => l.classList.toggle('on', l === active));
      moveIndicator();
    }
  });
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { moveIndicator(); onScroll(); });

/* ---------- Reveal + count-up ---------- */
function countUp(el) {
  const to = parseFloat(el.dataset.count), dec = +el.dataset.dec;
  if (reduced) return;
  const start = performance.now(), dur = 1400;
  const tick = now => {
    const p = Math.min((now - start) / dur, 1), e = 1 - Math.pow(2, -10 * p);
    el.textContent = (to * (p === 1 ? 1 : e)).toFixed(dec);
    if (p < 1) requestAnimationFrame(tick);
  };
  el.textContent = (0).toFixed(dec);
  requestAnimationFrame(tick);
}
const io = new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (!en.isIntersecting) return;
    en.target.classList.add('in');
    all('[data-count]', en.target).forEach(countUp);
    io.unobserve(en.target);
  });
}, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
all('.reveal').forEach(el => io.observe(el));

/* ---------- Pointer effects (mouse only) ---------- */
if (finePointer) {
  let px = 0, py = 0, raf = 0;
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    px = e.clientX; py = e.clientY;
    if (!raf) raf = requestAnimationFrame(() => {
      raf = 0;
      root.style.setProperty('--cx', px + 'px');
      root.style.setProperty('--cy', py + 'px');
    });
    const card = e.target.closest?.('.card');
    if (card) {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', e.clientX - r.left + 'px');
      card.style.setProperty('--my', e.clientY - r.top + 'px');
    }
  }, { passive: true });

  const pt = $('#portrait');
  if (!reduced) {
    pt.addEventListener('pointermove', e => {
      const r = pt.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      pt.classList.add('live');
      pt.style.transform = `rotateX(${(.5 - y) * 7}deg) rotateY(${(x - .5) * 9}deg) scale(1.015)`;
      pt.style.setProperty('--gx', x * 100 + '%');
      pt.style.setProperty('--gy', y * 100 + '%');
    });
    pt.addEventListener('pointerleave', () => { pt.classList.remove('live'); pt.style.transform = ''; });
  }
}

/* ---------- Expandable details ---------- */
const toggle = $('.toggle'), panel = $('#spec');
panel.inert = true;
toggle.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', open);
  panel.classList.toggle('open', open);
  panel.inert = !open;
});

/* ---------- Lightbox ---------- */
const dlg = $('dialog');
imgs.forEach(el => el.parentElement.addEventListener('click', () => {
  $('dialog img').src = el.currentSrc || el.src;
  $('#caption').textContent = el.alt;
  dlg.showModal();
}));
dlg.addEventListener('click', e => { if (e.target.tagName !== 'IMG') dlg.close(); });

/* ---------- Copy email ---------- */
let timer;
function toast(msg) {
  const n = $('#notice');
  $('span', n).textContent = msg;
  n.hidden = false;
  n.style.animation = 'none'; void n.offsetWidth; n.style.animation = '';
  clearTimeout(timer); timer = setTimeout(() => n.hidden = true, 1800);
}
$('#copy').addEventListener('click', async () => {
  const address = $('#mail').href.slice(7);
  try { await navigator.clipboard.writeText(address); toast(t('邮箱已复制', 'Email copied')); }
  catch { prompt(t('复制邮箱地址', 'Copy email address'), address); }
});

render();
onScroll();

/* Surface optics only. Remap the outer 10 pixels of the navigation capsule. */
(() => {
 const nav=document.querySelector('.nav');
 if(!window.ResizeObserver || !CSS.supports('backdrop-filter','url(#optics)'))return;
 const defs=document.createElementNS('http://www.w3.org/2000/svg','svg');
 defs.style.cssText='position:fixed;width:0;height:0;pointer-events:none';
 defs.setAttribute('aria-hidden','true');
 defs.innerHTML='<defs><filter id="optics" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feImage preserveAspectRatio="none" result="field"/><feDisplacementMap in="SourceGraphic" in2="field" scale="20" xChannelSelector="R" yChannelSelector="G"/></filter></defs>';
 document.body.append(defs);
 new ResizeObserver(()=>{
  const w=nav.offsetWidth,h=nav.offsetHeight,r=h/2;
  if(!w||!h)return;
  const c=document.createElement('canvas'); c.width=w;c.height=h;
  const g=c.getContext('2d'),map=g.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const a=x+.5-Math.max(r,Math.min(w-r,x+.5)),b=y+.5-r,d=Math.hypot(a,b);
   const f=115*Math.max(0,1-Math.max(0,r-d)/10)**2/Math.max(1,d);
   map.data.set([128-a*f,128-b*f,128,255],(y*w+x)*4);
  }
  g.putImageData(map,0,0);
  const field=defs.querySelector('feImage');
  field.setAttribute('width',w);field.setAttribute('height',h);field.setAttribute('href',c.toDataURL());
  nav.style.backdropFilter='url(#optics)';
 }).observe(nav);
})();
