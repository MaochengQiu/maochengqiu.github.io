const $ = (s, r = document) => r.querySelector(s);
const all = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const save = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

/* ---------- Language & theme ---------- */
let english = root.lang === 'en';
let dark = root.classList.contains('dark');
const t = (zh, en) => english ? en : zh;

const imgs = all('.media img');

function render() {
  root.lang = english ? 'en' : 'zh-CN';
  root.classList.toggle('dark', dark);
  $('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--bg').trim();
  document.title = t('邱茂城 · Maocheng Qiu', 'Maocheng Qiu · 邱茂城');
  $('.nav').setAttribute('aria-label', t('主导航', 'Primary'));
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
    '.prev': t('上一张', 'Previous image'),
    '.next': t('下一张', 'Next image'),
  };
  for (const [sel, label] of Object.entries(labels)) {
    const el = $(sel); el.title = label; el.setAttribute('aria-label', label);
  }
  updateMapLabels();
  sky();
  scheduleNavLayout();
}

function animateTheme() {
  if (reduced.matches) return;
  root.classList.add('theming');
  clearTimeout(animateTheme.id);
  animateTheme.id = setTimeout(() => root.classList.remove('theming'), 500);
}
$('#language').addEventListener('click', () => {
  // Translated descriptions can change the height of every preceding project.
  const atEnd = reachedBottom();
  const anchor = all('main section, .project').reverse().find(el => el.getBoundingClientRect().top <= 120);
  const top = anchor?.getBoundingClientRect().top;
  english = !english;
  save('mq-lang', english ? 'en' : 'zh');
  render();
  if (atEnd) scrollTo({ top: root.scrollHeight, behavior: 'instant' });
  else if (anchor) scrollBy({ top: anchor.getBoundingClientRect().top - top, behavior: 'instant' });
});
$('#theme').addEventListener('click', () => {
  animateTheme();
  dark = !dark;
  save('mq-theme', dark ? 'dark' : 'light');
  render();
});
addEventListener('pageshow', render);

/* ---------- Sky window ---------- */
const skyWrap = $('#skyWrap');
function sky() {
  const now = new Date(), h = now.getHours() + now.getMinutes() / 60;
  const i = h < 5 || h >= 19.5 ? 3 : h < 8 ? 0 : h < 16.5 ? 1 : 2;
  const [a, b, c, d, y] = [
    ['#96bcdf', '#ffe7c5', '#939ac1', '#55738e', 13],
    ['#4caaff', '#ecfaff', '#659cb4', '#307765', 8],
    ['#9882c8', '#ffb064', '#ad6371', '#593e68', 14],
    ['#17284f', '#f49885', '#57517a', '#222d4b', 16],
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
let active = null;
let ticking = false;
let layoutChanged = true;

function reachedBottom() {
  return scrollY > 0 && scrollY + innerHeight >= root.scrollHeight - 2;
}

function moveIndicator() {
  if (!active) {
    ind.style.opacity = 0;
    return;
  }
  ind.style.width = active.offsetWidth + 'px';
  ind.style.transform = `translateX(${active.offsetLeft}px)`;
  ind.style.opacity = 1;
  if (!ind.classList.contains('ready')) requestAnimationFrame(() => ind.classList.add('ready'));
}

function updateNav() {
  ticking = false;
  // A short final section may never reach the reading line.
  const line = Math.min(200, innerHeight * .35);
  let current = null;
  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= line) current = links[i];
  });
  if (reachedBottom()) current = links[links.length - 1];
  if (current === active && !layoutChanged) return;
  layoutChanged = false;
  active = current;
  links.forEach(link => {
    link.classList.toggle('on', link === active);
    if (link === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  moveIndicator();
}

function scheduleNavUpdate() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(updateNav);
}
function scheduleNavLayout() {
  layoutChanged = true;
  scheduleNavUpdate();
}
addEventListener('scroll', scheduleNavUpdate, { passive: true });
addEventListener('resize', scheduleNavLayout);
if (window.ResizeObserver) {
  const layout = new ResizeObserver(scheduleNavLayout);
  [$('.nav-links'), $('.hero'), ...sections].forEach(el => layout.observe(el));
}

/* ---------- Section entrances ---------- */
if (!reduced.matches && window.IntersectionObserver) {
  const io = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in');
      io.unobserve(entry.target);
    }
  });
  all('section .reveal').forEach(el => io.observe(el));
}

/* ---------- Light on the glass surfaces ---------- */
const light = $('.cursor-light');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
let highlighted = null;
let lightFrame = 0;
let pointerX, pointerY;

function highlight(card) {
  if (card === highlighted) return;
  highlighted?.classList.remove('lit');
  highlighted?.style.removeProperty('--mx');
  highlighted?.style.removeProperty('--my');
  highlighted = card;
  card?.classList.add('lit');
}
function resetLight() {
  cancelAnimationFrame(lightFrame);
  lightFrame = 0;
  highlight(null);
  light.removeAttribute('style');
}
function drawLight() {
  lightFrame = 0;
  const card = document.elementFromPoint(pointerX, pointerY)?.closest('.glass, .nav');
  const box = card?.getBoundingClientRect();
  highlight(card);
  light.style.setProperty('--x', pointerX + 'px');
  light.style.setProperty('--y', pointerY + 'px');
  if (card) {
    card.style.setProperty('--mx', (pointerX - box.left) + 'px');
    card.style.setProperty('--my', (pointerY - box.top) + 'px');
  }
}
document.addEventListener('pointermove', e => {
  if (!finePointer.matches || e.pointerType !== 'mouse' || reduced.matches) return;
  pointerX = e.clientX;
  pointerY = e.clientY;
  if (!lightFrame) lightFrame = requestAnimationFrame(drawLight);
}, { passive: true });
document.addEventListener('pointerleave', resetLight);
addEventListener('blur', resetLight);
addEventListener('scroll', () => { if (highlighted) highlight(null); }, { passive: true });
reduced.addEventListener('change', resetLight);

/* ---------- Portrait ---------- */
const portrait = $('.portrait');
function resetPortrait() {
  portrait.classList.remove('live');
  portrait.style.transform = '';
}
portrait.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || reduced.matches) return;
  const r = portrait.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width;
  const y = (e.clientY - r.top) / r.height;
  portrait.classList.add('live');
  portrait.style.transform = `rotateX(${(.5 - y) * 6}deg) rotateY(${(x - .5) * 8}deg) scale(1.012)`;
  portrait.style.setProperty('--gx', x * 100 + '%');
  portrait.style.setProperty('--gy', y * 100 + '%');
});
portrait.addEventListener('pointerleave', resetPortrait);
portrait.addEventListener('pointercancel', resetPortrait);
reduced.addEventListener('change', resetPortrait);

/* ---------- CampusRAG architecture ---------- */
const mapSlot = $('.map-slot');
const mapPanel = $('.architecture');
const mapDialog = $('.map-dialog');
const mapZoom = $('.map-zoom');
const routes = all('.routes button');
let selectedRoute = mapPanel.dataset.route;

function updateMapLabels() {
  mapDialog.setAttribute('aria-label', t('CampusRAG 系统架构', 'CampusRAG architecture'));
  mapZoom.title = mapDialog.open ? t('关闭', 'Close') : t('放大架构图', 'Enlarge diagram');
  mapZoom.setAttribute('aria-label', mapZoom.title);
  $('use', mapZoom).setAttribute('href', mapDialog.open ? '#close' : '#zoom');
}

function showRoute(route) {
  mapPanel.dataset.route = route;
  routes.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.route === route)));
}

routes.forEach(btn => btn.addEventListener('click', () => {
  selectedRoute = btn.dataset.route;
  showRoute(selectedRoute);
  // Start both inputs and the selected branch on the same clock.
  $('.pulses', mapPanel).getAnimations({ subtree: true }).forEach(animation => animation.currentTime = 0);
}));

// Temporarily preview a branch with a mouse. Taps and keyboard selection persist.
all('.map-node.qa, .map-node.grades', mapPanel).forEach(node => {
  node.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') showRoute(node.classList.contains('qa') ? 'qa' : 'grades');
  });
  node.addEventListener('pointerleave', () => showRoute(selectedRoute));
});

mapZoom.addEventListener('click', () => {
  if (mapDialog.open) return mapDialog.close();
  mapSlot.style.height = mapPanel.getBoundingClientRect().height + 'px';
  mapDialog.append(mapPanel);
  mapDialog.showModal();
  updateMapLabels();
  mapZoom.focus({ preventScroll: true });
});
mapDialog.addEventListener('click', event => {
  if (event.target === mapDialog) mapDialog.close();
});
mapDialog.addEventListener('close', () => {
  mapSlot.append(mapPanel);
  mapSlot.style.height = '';
  updateMapLabels();
  mapZoom.focus({ preventScroll: true });
});

/* A preview can fail before the script runs. Try one alternate URL at most. */
imgs.forEach(el => {
  const retry = () => {
    el.removeEventListener('error', retry);
    const url = new URL(el.dataset.original || el.src, document.baseURI);
    url.searchParams.set('retry', '1');
    el.loading = 'eager';
    el.src = url.href;
  };
  el.addEventListener('error', retry);
  if (el.complete && !el.naturalWidth) retry();
});

/* ---------- Lightbox ---------- */
const dlg = $('dialog');
const prev = $('.prev', dlg), next = $('.next', dlg);
let slides = [], slideIndex = 0;
function showSlide(index) {
  slideIndex = (index + slides.length) % slides.length;
  const el = slides[slideIndex];
  const image = $('img', dlg);
  const preview = el.currentSrc || el.src;
  const original = new URL(el.dataset.original || el.src, document.baseURI).href;
  image.onerror = () => {
    image.onerror = null;
    if (image.src !== original) image.src = original;
  };
  image.src = preview;
  image.alt = el.alt;
  $('.original', dlg).href = original;
  const count = slides.length > 1 ? (slideIndex + 1) + ' / ' + slides.length + ' · ' : '';
  $('#caption').textContent = count + el.alt;
  prev.hidden = next.hidden = slides.length < 2;
}
imgs.forEach(el => el.parentElement.addEventListener('click', () => {
  slides = all('.media img', el.closest('article'));
  showSlide(slides.indexOf(el));
  dlg.showModal();
}));
prev.addEventListener('click', () => showSlide(slideIndex - 1));
next.addEventListener('click', () => showSlide(slideIndex + 1));
dlg.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') showSlide(slideIndex - 1);
  if (e.key === 'ArrowRight') showSlide(slideIndex + 1);
});
dlg.addEventListener('click', e => {
  if (e.target === dlg || e.target.closest('.close')) dlg.close();
});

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

/* Bend the backdrop at the rim without distorting the controls. */
(() => {
  const nav = $('.nav');
  if (!window.ResizeObserver || !CSS.supports('backdrop-filter', 'url(#optics)')) return;

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.style.cssText = 'position:fixed;width:0;height:0;pointer-events:none';
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<defs>
    <filter id="optics" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feImage preserveAspectRatio="none" result="field"/>
      <feDisplacementMap in="SourceGraphic" in2="field" scale="34" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
  </defs>`;
  document.body.append(svg);
  const field = $('feImage', svg);
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) return;
  new ResizeObserver(() => {
    const width = nav.offsetWidth;
    const height = nav.offsetHeight;
    if (!width || !height) return;
    const radius = height / 2;
    canvas.width = width;
    canvas.height = height;
    const map = context.createImageData(width, height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        // The nearest point on the center line gives the normal at both rounded ends.
        const dx = x + .5 - Math.max(radius, Math.min(width - radius, x + .5));
        const dy = y + .5 - radius;
        const distance = Math.hypot(dx, dy);
        const rim = Math.max(0, 1 - Math.max(0, radius - distance) / 13);
        const bend = 124 * rim ** 2 / Math.max(1, distance);
        map.data.set([128 - dx * bend, 128 - dy * bend, 128, 255], (y * width + x) * 4);
      }
    }
    context.putImageData(map, 0, 0);
    field.setAttribute('width', width);
    field.setAttribute('height', height);
    field.setAttribute('href', canvas.toDataURL());
    nav.style.backdropFilter = 'blur(4.5px) saturate(175%) url(#optics)';
  }).observe(nav);
})();
