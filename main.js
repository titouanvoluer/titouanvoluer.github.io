/* Animations du site. Sans JS ou en « mouvement réduit », tout le contenu reste lisible. */
{
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NS = 'http://www.w3.org/2000/svg';
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });
gsap.ticker.lagSmoothing(0);

/* Menu */
const btn = $('#menu-btn'), menu = $('#menu');
const toggle = open => { menu.hidden = !open; btn.setAttribute('aria-expanded', open); btn.textContent = open ? 'Fermer' : 'Menu'; };
btn.onclick = () => toggle(menu.hidden);
menu.onclick = e => { if (e.target.closest('a')) toggle(false); };
addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { toggle(false); btn.focus(); } });

/* Texte qui se décode */
const GLYPHS = 'abcdefghjkmnoprstuvxyz0123456789';
function decode(el, delay = 0) {
  const end = el.textContent, o = { p: 0 };
  gsap.to(o, { p: 1, duration: 1.5, delay, ease: 'power1.inOut', onUpdate() {
    const n = Math.floor(o.p * end.length);
    el.textContent = [...end].map((c, i) => i < n || c === ' ' ? c : GLYPHS[Math.random() * GLYPHS.length | 0]).join('');
  }, onComplete() { el.textContent = end; } });
}
if (!calm) $$('[data-decode]').forEach((el, i) => decode(el, .2 + i * .15));

/* Portrait : trame de pixels bleus qui devient une photo */
const cv = $('#portrait'), cx = cv.getContext('2d'), img = new Image();
img.onload = () => {
  const N = 1200, small = document.createElement('canvas'), sx = small.getContext('2d', { willReadFrequently: true });
  const lum = {}, alp = {};
  const cells = 80, S = N / cells;                       // grille fine utilisée au survol
  const sample = n => {
    if (lum[n]) return lum[n];
    small.width = small.height = n; sx.drawImage(img, 0, 0, n, n);
    const d = sx.getImageData(0, 0, n, n).data, out = new Float32Array(n * n), al = alp[n] = new Float32Array(n * n);
    for (let i = 0; i < n * n; i++) { al[i] = d[i*4+3] / 255; out[i] = Math.min(1, (d[i*4] * .3 + d[i*4+1] * .59 + d[i*4+2] * .11) / 215); }
    return lum[n] = out;
  };
  const dot = (n, x, y) => {
    const s = N / n, v = sample(n)[y * n + x], a = alp[n][y * n + x], w = s * .9 * a;
    cx.clearRect(x * s, y * s, s + .5, s + .5); if (a < .15) return;
    cx.fillStyle = v > .6 ? '#f5f7ff' : v > .34 ? '#9db0ff' : '#080a14';
    cx.fillRect(x * s + (s - w) / 2, y * s + (s - w) / 2, w, w);
  };
  const grid = n => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) dot(n, x, y); };
  const photo = () => { cx.clearRect(0, 0, N, N); cx.drawImage(img, 0, 0, N, N); };
  if (calm) return photo();

  const order = Array.from({ length: cells * cells }, (_, i) => ({ i, k: Math.random() * .5 + (i / cells | 0) / cells * .5 }));
  const heat = new Float32Array(cells * cells);
  let ready = false;
  const o = { t: 0 }; let last = 0;
  gsap.to(o, { t: 1, duration: 2.8, ease: 'none', onUpdate() {
    if (o.t < .5) { const n = [10, 16, 25, 40, 80][Math.min(4, o.t * 10 | 0)]; if (n !== last) { last = n; grid(n); } }
    else { photo(); const k = (o.t - .5) * 2; for (const c of order) if (c.k > k) dot(cells, c.i % cells, c.i / cells | 0); }
  }, onComplete() { photo(); ready = true; } });

  let loop = 0;
  const cool = () => {
    photo(); let hot = false;
    for (let i = 0; i < heat.length; i++) if (heat[i] > 0) { heat[i] -= .022; hot = true; dot(cells, i % cells, i / cells | 0); }
    loop = hot ? requestAnimationFrame(cool) : (photo(), 0);
  };
  $('.hero').addEventListener('pointermove', e => {
    if (!ready) return;
    const r = cv.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width * cells, my = (e.clientY - r.top) / r.height * cells;
    for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) {
      const X = mx + x | 0, Y = my + y | 0, d = Math.hypot(x, y);
      if (d < 7 && X >= 0 && Y >= 0 && X < cells && Y < cells) heat[Y * cells + X] = Math.max(heat[Y * cells + X], 1 - d / 9 - Math.random() * .3);
    }
    if (!loop) loop = requestAnimationFrame(cool);
  });
};
img.src = window.PORTRAIT;

/* Nom : les lettres s'élargissent sous la souris, et ondulent seules sinon */
const h1 = $('h1'), full = h1.textContent; h1.setAttribute('aria-label', full);
h1.innerHTML = full.split(' ').map(w => `<span class="wd" aria-hidden="true">${[...w].map(c => `<span class="l">${c}</span>`).join('')}</span>`).join(' ');
const ls = $$('.l', h1), wds = $$('.wd', h1), cut = wds[0].children.length;
const fit = () => {
  ls.forEach(l => l.style.fontStretch = '85%'); h1.style.fontSize = '100px';
  const [a, b] = wds.map(w => w.getBoundingClientRect()), wide = b.top > a.top + 20 ? Math.max(a.width, b.width) : b.right - a.left;
  h1.style.fontSize = Math.min(100 * document.documentElement.clientWidth * .93 / wide, innerHeight * .42) + 'px';
};
document.fonts.load('900 100px Anybody').then(() => {
  fit(); addEventListener('resize', fit);
  if (calm) return;
  let aim = null, pos = 0; const amp = { v: 0 };
  gsap.to(amp, { v: 1, duration: 1.8, ease: 'power2.out' });
  $('.hero').addEventListener('pointermove', e => { aim = e.clientX / innerWidth * ls.length - .5; });
  $('.hero').addEventListener('pointerleave', () => { aim = null; });
  gsap.ticker.add(t => {
    if (scrollY > innerHeight) return;
    pos += ((aim ?? (ls.length - 1) * (.5 + .5 * Math.sin(t * .8))) - pos) * .09;
    const w = ls.map((_, i) => 58 + 92 * amp.v * Math.exp(-(((i - pos) / 2.2) ** 2))), sum = (a, b) => a + b, k1 = 85 * cut / w.slice(0, cut).reduce(sum), k2 = 85 * (ls.length - cut) / w.slice(cut).reduce(sum);
    ls.forEach((l, i) => l.style.fontStretch = Math.max(50, Math.min(150, w[i] * (i < cut ? k1 : k2))).toFixed(1) + '%');
  });
});

/* Anneau des six missions */
const add = (p, t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); p.append(e); return e; };
const names = $$('.missions h3').map(h => h.textContent), num = $('.map .num'), cap = $('.map .cap');
const arcs = names.map((_, i) => {
  const pt = d => { const r = (d - 90) * Math.PI / 180; return `${(300 + 262 * Math.cos(r)).toFixed(1)} ${(300 + 262 * Math.sin(r)).toFixed(1)}`; };
  const d = `M${pt(i * 60 + 2)}A262 262 0 0 1 ${pt(i * 60 + 58)}`;
  add($('.ring'), 'path', { d });
  return add($('.ring'), 'path', { d, pathLength: 1, class: 'fill' });
});
$$('.missions h3').forEach((h, i) => h.prepend(`${i + 1}. `));

/* Échiquier */
const board = $('.board');
for (let i = 0; i < 64; i++) { const c = document.createElement('i'); if ((i + (i >> 3)) % 2) c.className = 'd'; board.append(c); }
const SHAPES = {
  p: 'M22.5 9a6 6 0 0 1 4 10.500c3 1.500 4 4 1.500 5.500 1 5 3 7 6 9v4H11v-4c3-2 5-4 6-9-2.500-1.500-1.500-4 1.500-5.500A6 6 0 0 1 22.500 9Z',
  r: 'M11 8h5v4h4V8h5v4h4V8h5v9l-4 3v10l4 4v4H11v-4l4-4V20l-4-3Z',
  n: 'M22 10c10.500 1 16.500 8 16 28H15c0-9 10-6.500 8-21 .4 2.900-5.600 7.400-8 9-3 2-2.800 4.300-5 4-1-.9 1.400-3 0-3-1 0 .2 1.200-1 2-1 0-4 1-4-4 0-2 6-12 6-12s1.900-1.900 2-3.500c-.7-1-.5-2-.5-3 1-1 3 2.500 3 2.500h2s.8-2 2.500-3c1 0 1 3 1 3Z',
  b: 'M22.500 5a3 3 0 0 1 2 5.200c5 4 8 8 7 13-.5 2.500-2 4-4 5l2 5h5v5h-24v-5h5l2-5c-2-1-3.500-2.500-4-5-1-5 2-9 7-13a3 3 0 0 1 2-5.200ZM21 15v4h-4v3h4v5h3v-5h4v-3h-4v-4Z',
  q: 'M8 11l6 9 1.500-13 6 12L22.500 5l1 14 6-12L31 20l6-9-4 19 1 4v4H11v-4l1-4Z',
  k: 'M21 4h3v3h3v3h-3v4c2-1 11-2 13 4 1.500 5-3 9-5 12l2 4v4H11v-4l2-4c-2-3-6.500-7-5-12 2-6 11-5 13-4v-4h-3V7h3Z'
};
const bs = add(board, 'svg', { viewBox: '0 0 360 360' }), sq = s => [s.charCodeAt(0) - 97, 8 - s[1]], cell = s => { const [x, y] = sq(s); return $$('i', board)[y * 8 + x]; };
const pcs = {}, at = s => { const [x, y] = sq(s); return { x: x * 45, y: y * 45 }; };
const beam = add(bs, 'line', { x1: 112.5, y1: 202.5, x2: 247.5, y2: 67.5, class: 'beam' });
'rnbqkbnr'.split('').forEach((k, i) => { const f = 'abcdefgh'[i]; [[k, 'w', 1], ['p', 'w', 2], ['p', 'b', 7], [k, 'b', 8]].forEach(([t, c, r]) => { const g = pcs[f + r] = add(bs, 'g', {}); add(g, 'path', { d: SHAPES[t], class: 'pc ' + c, 'fill-rule': 'evenodd' }); gsap.set(g, at(f + r)); }); });
const plays = [['e2', 'e4'], ['e7', 'e5'], ['f1', 'c4'], ['b8', 'c6'], ['d1', 'h5'], ['g8', 'f6'], ['d1', 'f7']];
bs.append(pcs.d1);
/* Position finale par défaut : c'est aussi ce que voit quelqu'un qui a coupé les animations */
if (calm) { plays.forEach(([p, to]) => gsap.set(pcs[p], at(to))); pcs.f7.style.display = 'none'; cell('f7').classList.add('on'); cell('e8').classList.add('mat'); }

/* Drapeau catalan : neuf bandes, l'ondulation grandit vers le bout */
const bands = $$('.flag .or, .flag .sang');
const flag = t => {
  const W = 92, H = 58, wave = x => Math.sin(x * .075 - t * 5) * 6 * x / W, xs = Array.from({ length: 13 }, (_, i) => i * W / 12);
  bands.forEach((b, i) => {
    const top = -110 + (i ? (2 * i - 1) * H / 9 : 0), bot = i ? top + H / 9 : top + H, at = y => x => `${x.toFixed(1)} ${(y + wave(x)).toFixed(1)}`;
    b.setAttribute('d', 'M' + xs.map(at(top)).join('L') + 'L' + [...xs].reverse().map(at(bot)).join('L') + 'Z');
  });
};
flag(0);

if (!calm) {
  /* Bio : les mots s'allument puis les lettres s'envolent */
  const bio = $('#bio'), txt = bio.textContent;
  bio.setAttribute('role', 'text'); bio.setAttribute('aria-label', txt);
  bio.innerHTML = txt.split(' ').map(w => `<span class="w" aria-hidden="true">${[...w].map(c => `<span class="c">${c}</span>`).join('')}</span>`).join(' ');
  const rnd = gsap.utils.random;
  gsap.timeline({ scrollTrigger: { trigger: '.moi', start: 'center center', end: '+=170%', pin: true, scrub: .6 } })
    .fromTo('#bio .w', { opacity: .14 }, { opacity: 1, stagger: { each: .05, from: 'random' }, duration: .3 })
    .to({}, { duration: .5 })
    .to('#bio .c', { x: () => rnd(-innerWidth * .5, innerWidth * .5), y: () => rnd(-innerHeight * .8, innerHeight * .6), rotation: () => rnd(-260, 260), color: () => rnd(['#2f4bff', '#9db0ff', '#fff']), opacity: 0, duration: 1.7, ease: 'power2.in' });

  /* Parcours : le tracé avance */
  gsap.fromTo('#cut-r', { attr: { height: 0 } }, { attr: { height: 100 }, ease: 'none', scrollTrigger: { trigger: '.track', start: 'top 70%', end: 'bottom 75%', scrub: .5 } });
  $$('.step').forEach(s => gsap.from(s, { scale: .82, y: 60, duration: .8, ease: 'back.out(1.6)', scrollTrigger: { trigger: s, start: 'top 88%' } }));
  const mark15 = $('.big'), sc = { v: 0 };
  gsap.to(sc, { v: 15.38, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: mark15, start: 'top 85%' }, onUpdate() { mark15.textContent = sc.v.toFixed(2).replace('.', ','); } });

  /* Titres : chaque ligne part serrée puis s'étire. Lignes figées pour ne pas déplacer la page */
  const heads = $$('h2:not(.sr)').filter(h => !h.closest('.contact')).map(h => ({ h, txt: h.textContent }));
  let tws = [], seen = innerWidth;
  const split = () => {
    tws.forEach(t => { t.scrollTrigger.kill(); t.kill(); });
    heads.forEach(o => {
      o.h.innerHTML = o.txt.split(' ').map(w => `<span>${w}</span>`).join(' ');
      const rows = []; let y = null;
      [...o.h.children].forEach(s => { if (y === null || Math.abs(s.offsetTop - y) > 8) { rows.push([]); y = s.offsetTop; } rows.at(-1).push(s.textContent); });
      o.h.innerHTML = rows.map(r => `<span class="line">${r.join(' ')}</span>`).join(' ');
    });
    tws = heads.map(o => gsap.fromTo($$('.line', o.h), { fontStretch: '50%' }, { fontStretch: '125%', duration: 1.1, stagger: .12, ease: 'back.out(2)', scrollTrigger: { trigger: o.h, start: 'top 88%' } }));
    ScrollTrigger.refresh();
  };
  document.fonts.load('850 50px Anybody').then(split);
  addEventListener('resize', () => { if (innerWidth !== seen) { seen = innerWidth; split(); } });

  /* Esport et cube : scènes fixées sur grand écran, défilement simple sur mobile */
  gsap.matchMedia().add({ wide: '(min-width:801px) and (min-height:640px)', slim: '(max-width:800px), (max-height:639px)' }, c => {
    const wide = c.conditions.wide;
    const st = (t, len) => wide ? { trigger: t, start: 'top top', end: len, pin: true, scrub: .6 } : { trigger: t, start: 'top 75%', end: 'bottom 85%', scrub: .6 };
    const tl = gsap.timeline({ scrollTrigger: st(wide ? '.esport .stage' : '.map', '+=150%') });
    arcs.forEach((a, i) => {
      tl.fromTo(a, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1, ease: 'none' }, i)
        .fromTo($$('.missions li')[i], { opacity: .3 }, { opacity: 1, duration: .5 }, i);
    });
    tl.to({}, { duration: .8 });
    let step = -1;
    tl.eventCallback('onUpdate', () => {
      const n = Math.min(6, Math.floor(tl.time()));
      if (n === step) return;
      step = n; num.textContent = n < 6 ? n + 1 : 6; cap.textContent = n < 6 ? names[n] : 'missions';
      gsap.fromTo(num, { fontStretch: '60%' }, { fontStretch: '125%', duration: .5, ease: 'back.out(2)', overwrite: true });
    });
    gsap.fromTo('.cube', { rotationX: -22, rotationY: -34 }, { rotationX: 338, rotationY: 326, ease: 'none', scrollTrigger: st(wide ? '.competences .stage' : '.scene', '+=160%') });
  });

  /* Victoire : la photo passe de gros pixels au net, puis le compteur monte */
  const shot = $('.shot img'), mc = $('.shot canvas'), mx = mc.getContext('2d');
  const mosaic = n => { const w = shot.clientWidth, h = shot.clientHeight, iw = shot.naturalWidth, ih = shot.naturalHeight; if (!iw || !w) return; const k = Math.max(w / iw, h / ih), sw = w / k, sh = h / k; mc.width = n; mc.height = Math.max(1, Math.round(n * h / w)); mx.drawImage(shot, (iw - sw) * .28, (ih - sh) / 2, sw, sh, 0, 0, mc.width, mc.height); };
  const win = () => {
    const o = { t: 0 }; let prev = 0; mosaic(12);
    gsap.to(o, { t: 1, ease: 'none', onUpdate() { const n = [12, 18, 28, 44, 70, 120, 220][Math.min(6, o.t * 7 | 0)]; if (n !== prev) { prev = n; mosaic(n); } mc.style.opacity = o.t > .9 ? (1 - o.t) * 10 : 1; }, scrollTrigger: { trigger: '.shot', start: 'top 85%', end: 'center 50%', scrub: .4 } });
  };
  shot.complete ? win() : shot.onload = win;
  const prize = $('.prize'), pv = { v: 0 };
  gsap.to(pv, { v: 8000, duration: 1.8, ease: 'power3.out', snap: { v: 50 }, scrollTrigger: { trigger: prize, start: 'top 92%' }, onUpdate() { prize.textContent = Math.round(pv.v).toLocaleString('fr-FR') + ' €'; } });

  /* Ambition : le portrait s'ouvre par bandes */
  gsap.fromTo('.me', { clipPath: 'inset(50% 0% 50% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.out', scrollTrigger: { trigger: '.ambition', start: 'top 80%', end: 'top 15%', scrub: .5 } });
  $$('.me b').forEach((b, i) => gsap.fromTo(b, { xPercent: i % 2 ? -45 : 0 }, { xPercent: i % 2 ? 0 : -45, ease: 'none', scrollTrigger: { trigger: '.ambition', start: 'top bottom', end: 'bottom top', scrub: .5 } }));
  gsap.fromTo('.me img', { yPercent: 18 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.ambition', start: 'top bottom', end: 'top top', scrub: .5 } });

  /* Recrutement : quatre critères se rejoignent, la synergie apparaît */
  const ch = gsap.timeline({ scrollTrigger: { trigger: '.choice svg', start: 'top 90%', end: 'center 55%', scrub: .5 } });
  $$('.crit').forEach((g, i) => ch.from(g, { x: i % 2 ? 150 : -150, y: i > 1 ? 150 : -150, opacity: .3, duration: 1 }, 0));
  ch.from('.syn', { scale: 0, transformOrigin: '50% 50%', duration: .4, ease: 'back.out(2)' }, .8);

  /* Trail : le point suit la crête */
  const way = $('.way'), run = $('.runner'), len = way.getTotalLength(), r = { t: .08 };
  const place = () => { const q = way.getPointAtLength(len * r.t); run.setAttribute('cx', q.x); run.setAttribute('cy', q.y); };
  gsap.to(r, { t: .92, ease: 'none', onUpdate: place, scrollTrigger: { trigger: '.trail', start: 'top 70%', end: 'bottom 25%', scrub: .5 } });
  $$('.trail .m').forEach((m, i) => gsap.from(m, { y: 130 - i * 30, ease: 'none', scrollTrigger: { trigger: '.trail', start: 'top bottom', end: 'bottom bottom', scrub: true } }));
  let wind = false;
  ScrollTrigger.create({ trigger: '.trail', start: 'top bottom', end: 'bottom top', onToggle: s => { wind = s.isActive; } });
  gsap.ticker.add(t => { if (wind) flag(t); });

  $$('.race strong').forEach(s => { const c = { v: 0 }, to = +s.dataset.to; gsap.to(c, { v: to, ease: 'none', scrollTrigger: { trigger: '.trail', start: 'top 70%', end: 'top top', scrub: .5 }, onUpdate() { s.textContent = (to > 100 ? Math.round(c.v / 10) * 10 : Math.round(c.v)).toLocaleString('fr-FR') + ' ' + s.dataset.unit; } }); });

  /* Mat du berger : c'est le défilement qui joue les coups, dans les deux sens */
  gsap.matchMedia().add({ wide: '(min-width:801px) and (min-height:640px)', slim: '(max-width:800px), (max-height:639px)' }, c => {
    const wide = c.conditions.wide, last = plays.length;
    const ct = gsap.timeline({
      defaults: { duration: .7, ease: 'power2.inOut' },
      scrollTrigger: wide ? { trigger: '.chess', start: 'top top', end: '+=170%', pin: true, scrub: .5 } : { trigger: board, start: 'top 65%', end: 'top 12%', scrub: .5 }
    });
    plays.forEach(([p, to], i) => ct.fromTo(pcs[p], at(p === 'd1' && i === last - 1 ? 'h5' : p), { ...at(to), immediateRender: false }, i + .2));
    ct.fromTo(pcs.f7, { opacity: 1 }, { opacity: 0, duration: .15 }, last - .3)
      .fromTo(beam, { opacity: 0 }, { opacity: 1, duration: .3 }, last)
      .fromTo(pcs.e8, { rotation: 0, transformOrigin: '50% 85%' }, { rotation: -24, duration: .6, ease: 'bounce.out' }, last + .3)
      .to({}, { duration: .5 });
    let seen = -1;
    const show = () => {
      const t = ct.time(), n = Math.min(last, Math.max(0, Math.floor(t + .3))), k = t > last + .2 ? last + 1 : n;
      if (k === seen) return;
      seen = k; $$('i', board).forEach(q => q.classList.remove('on', 'mat'));
      if (n) cell(plays[n - 1][1]).classList.add('on');
      if (k > last) cell('e8').classList.add('mat');
    };
    ct.eventCallback('onUpdate', show); show();
  });
  const elo = $('.elo strong'), ev = { v: 0 };
  gsap.to(ev, { v: 1400, duration: 1.6, ease: 'power3.out', snap: { v: 10 }, scrollTrigger: { trigger: elo, start: 'top 85%' }, onUpdate() { elo.textContent = Math.round(ev.v).toLocaleString('fr-FR'); } });

  gsap.from('.projet h2', { xPercent: -14, ease: 'none', scrollTrigger: { trigger: '.projet', start: 'top bottom', end: 'top 15%', scrub: .5 } });
  ScrollTrigger.create({ trigger: '.contact', start: 'top 55%', once: true, onEnter: () => decode($('.contact h2')) });

  /* Boutons magnétiques */
  if (matchMedia('(hover:hover)').matches) $$('.mag').forEach(b => {
    b.addEventListener('pointermove', e => { const q = b.getBoundingClientRect(); gsap.to(b, { x: (e.clientX - q.left - q.width / 2) * .25, y: (e.clientY - q.top - q.height / 2) * .35, duration: .3 }); });
    b.addEventListener('pointerleave', () => gsap.to(b, { x: 0, y: 0, duration: .7, ease: 'elastic.out(1,.4)' }));
  });
  $$('.hero, .projet, .teams, .ambition').forEach(t => ScrollTrigger.create({ trigger: t, start: 'top 42px', end: 'bottom 42px', toggleClass: { targets: '.top', className: 'on-blue' } }));
  document.fonts.ready.then(() => ScrollTrigger.refresh());
}
}
