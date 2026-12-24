import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-500-italic.css';
import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource-variable/inter/wght.css';
import 'lenis/dist/lenis.css';
import './style.css';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { Flip } from 'gsap/Flip';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText, Flip, DrawSVGPlugin);

const root = document.documentElement;
root.classList.add('js-ok');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------- Smooth scroll (Lenis on the GSAP ticker) ---------- */
let lenis = null;
if (!reduce) {
  lenis = new Lenis({ autoRaf: false, lerp: 0.1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const headerOffset = () => ($('.site-header')?.offsetHeight || 64) - 1;
function scrollToTarget(target) {
  if (lenis) lenis.scrollTo(target, { offset: target === 0 ? 0 : -headerOffset(), duration: 1.2 });
  else if (target === 0) window.scrollTo({ top: 0 });
  else window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - headerOffset() });
}
$$('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (id === '#top') { e.preventDefault(); scrollToTarget(0); return; }
    const t = id.length > 1 && document.querySelector(id);
    if (!t) return;
    e.preventDefault();
    scrollToTarget(t);
    if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
    t.focus({ preventScroll: true });
  });
});

/* ---------- Preloader (≤ 1.5 s, once per visit) ---------- */
function preloader() {
  const pre = $('#preloader');
  if (!pre || root.classList.contains('no-pre') || getComputedStyle(pre).visibility === 'hidden') {
    pre?.remove();
    return Promise.resolve();
  }
  try { sessionStorage.setItem('kp_seen', '1'); } catch (e) { /* private mode: fine */ }
  pre.style.animation = 'none'; // JS is running: the CSS safety timer is not needed
  lenis?.stop();
  return new Promise((resolve) => {
    gsap.timeline({ onComplete: () => { pre.remove(); lenis?.start(); resolve(); } })
      .from('#pre-line path', { drawSVG: '0%', duration: 0.55, ease: 'power2.inOut', stagger: 0.05 })
      .to('#pre-fill', { scaleX: 1, duration: 0.3, ease: 'power3.inOut' }, '-=0.15')
      .fromTo('#pre-logo', { autoAlpha: 0, y: 14, scale: 0.97 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.3, ease: 'expo.out' }, '-=0.2')
      .to(pre, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.4, ease: 'power3.inOut' }, '+=0.05');
  });
}

/* ---------- Hero video: load after first paint so it never slows the page ---------- */
function startHeroVideo() {
  const v = $('#hero-video');
  if (!v || reduce) return;
  const go = () => {
    v.src = v.dataset.src;
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play().catch(() => { /* autoplay blocked: poster stays, that is fine */ });
      else v.pause();
    }).observe(v);
  };
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1));
  if (document.readyState === 'complete') idle(go);
  else addEventListener('load', () => idle(go), { once: true });
}

/* ---------- Hero intro: split-text headline ---------- */
function heroIntro() {
  const show = ['.hero-title', '.hero-sub', '.hero-ctas', '.hero-meta', '.hero .eyebrow-light'];
  gsap.set(show, { visibility: 'visible' });
  if (reduce) return;
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  SplitText.create('.hero-title', {
    type: 'lines,words', mask: 'lines', linesClass: 'split-line', autoSplit: true,
    onSplit(self) {
      return tl.from(self.words, { yPercent: 115, rotate: 4, duration: 1.2, stagger: 0.07 }, 0);
    },
  });
  tl.from('.hero-video', { scale: 1.18, duration: 2.2, ease: 'power3.out' }, 0)
    .from('.hero .eyebrow-light', { y: 16, autoAlpha: 0, duration: 0.8 }, 0.15)
    .from('.hero-sub', { y: 24, autoAlpha: 0, duration: 1 }, 0.45)
    .from('.hero-ctas .btn', { y: 24, autoAlpha: 0, duration: 0.9, stagger: 0.08 }, 0.6)
    .from('.hero-meta', { autoAlpha: 0, duration: 0.8 }, 0.85)
    .from('.scroll-cue', { autoAlpha: 0, y: 20, duration: 0.8 }, 0.9)
    .from('.site-header', { yPercent: -100, autoAlpha: 0, duration: 0.9 }, 0.3);
}

/* ---------- Liquid plaster wave pours over the hero ---------- */
function plasterPour() {
  if (reduce) return;
  const tl = gsap.timeline({
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 },
  });
  tl.to('.pour-front', { attr: { d: 'M0 320 L0 70 C 260 10 470 150 720 70 C 980 -10 1180 120 1440 40 L1440 320 Z' }, ease: 'none' }, 0)
    .to('.pour-back', { attr: { d: 'M0 320 L0 40 C 240 -20 480 110 720 30 C 960 -30 1200 90 1440 10 L1440 320 Z' }, ease: 'none' }, 0)
    .to('.pour', { scaleY: 2.6, ease: 'none' }, 0)
    .to('.hero-content', { yPercent: -18, autoAlpha: 0, ease: 'none' }, 0)
    .to('.hero-media', { scale: 1.12, ease: 'none' }, 0);
}

/* ---------- Header, progress bar, back-to-top ring ---------- */
function chrome() {
  const header = $('.site-header');
  const bar = $('.progress span');
  const top = $('.to-top');
  const ring = $('.ring-fg');
  const C = 2 * Math.PI * 21;
  const update = () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, y / max) : 0;
    bar.style.transform = `scaleX(${p})`;
    ring.style.strokeDashoffset = String(C * (1 - p));
    header.classList.toggle('is-solid', y > innerHeight * 0.75);
    top.classList.toggle('is-on', y > 600);
  };
  if (lenis) lenis.on('scroll', update); else addEventListener('scroll', update, { passive: true });
  update();
  top.addEventListener('click', () => { scrollToTarget(0); $('.plaque').focus({ preventScroll: true }); });
  $('#year').textContent = String(new Date().getFullYear());
}

/* ---------- Magnetic buttons ---------- */
function magnetic() {
  if (!finePointer || reduce) return;
  $$('.magnetic').forEach((btn) => {
    const xTo = gsap.quickTo(btn, 'x', { duration: 0.4, ease: 'power3' });
    const yTo = gsap.quickTo(btn, 'y', { duration: 0.4, ease: 'power3' });
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.35);
      yTo((e.clientY - r.top - r.height / 2) * 0.35);
    });
    btn.addEventListener('pointerleave', () => gsap.to(btn, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1,0.4)' }));
  });
}

/* ---------- Word reveals for section titles ---------- */
function titleReveals() {
  $$('.reveal-words').forEach((el) => {
    gsap.set(el, { visibility: 'visible' });
    if (reduce) return;
    SplitText.create(el, {
      type: 'lines,words', mask: 'lines', linesClass: 'split-line', autoSplit: true,
      onSplit(self) {
        return gsap.from(self.words, {
          yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.045,
          scrollTrigger: { trigger: el, start: 'top 85%', once: true },
        });
      },
    });
  });
  if (reduce) return;
  $$('.draw path').forEach((p, i) => gsap.from(p, {
    drawSVG: '0%', duration: 1.4, ease: 'power2.inOut', delay: i * 0.12,
    scrollTrigger: { trigger: p.closest('svg'), start: 'top 90%', once: true },
  }));
  gsap.utils.toArray('.sec-lede, .footnote, .faq-list details, .facts > div, .insta-card').forEach((el) => gsap.from(el, {
    y: 28, autoAlpha: 0, duration: 1, ease: 'expo.out',
    scrollTrigger: { trigger: el, start: 'top 90%', once: true },
  }));
}

/* ---------- Service cards: rise in, tilt + glare ---------- */
function cards() {
  if (reduce) return;
  gsap.set('.card', { y: 60, autoAlpha: 0, rotateX: -8 });
  gsap.set('.why-grid li', { y: 30, autoAlpha: 0 });
  ScrollTrigger.batch('.card', {
    start: 'top 88%', once: true,
    onEnter: (els) => gsap.to(els, { y: 0, autoAlpha: 1, rotateX: 0, duration: 1.1, ease: 'expo.out', stagger: 0.1 }),
  });
  ScrollTrigger.batch('.why-grid li', {
    start: 'top 90%', once: true,
    onEnter: (els) => gsap.to(els, { y: 0, autoAlpha: 1, duration: 0.9, ease: 'expo.out', stagger: 0.08 }),
  });
  if (!finePointer) return;
  $$('.tilt').forEach((card) => {
    const rx = gsap.quickTo(card, 'rotationX', { duration: 0.5, ease: 'power3' });
    const ry = gsap.quickTo(card, 'rotationY', { duration: 0.5, ease: 'power3' });
    gsap.set(card, { transformPerspective: 900 });
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      ry(x * 12); rx(-y * 12);
      card.style.setProperty('--gx', `${(x + 0.5) * 100}%`);
      card.style.setProperty('--gy', `${(y + 0.5) * 100}%`);
    });
    card.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });
}

/* ---------- Pinned story: frame → board → shape → detail ---------- */
function processStory() {
  const steps = $$('.step');
  const imgs = $$('.stage-img');
  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
    gsap.set(imgs.slice(1), { clipPath: 'inset(100% 0% 0% 0%)' });
    gsap.set(imgs.map((f) => f.querySelector('img')), { scale: 1.15 });
    const setActive = (i) => steps.forEach((s, k) => s.classList.toggle('is-active', k === i));
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: '.process', start: 'top top', end: () => `+=${innerHeight * 3}`, pin: '.process-pin', scrub: 0.8, refreshPriority: 2,
        anticipatePin: 1, invalidateOnRefresh: true,
        onUpdate: (st) => setActive(Math.min(steps.length - 1, Math.floor(st.progress * steps.length * 0.999))),
      },
    });
    tl.to('.process-rail span', { scaleY: 1, ease: 'none', duration: imgs.length }, 0);
    tl.to(imgs[0].querySelector('img'), { scale: 1, ease: 'none', duration: 1 }, 0);
    imgs.slice(1).forEach((f, i) => {
      tl.to(f, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power3.inOut', duration: 0.7 }, i + 0.3)
        .to(f.querySelector('img'), { scale: 1, ease: 'none', duration: 1 }, i + 0.3);
    });
    return () => steps.forEach((s, k) => s.classList.toggle('is-active', k === 0));
  });
  mm.add('(max-width: 899px) and (prefers-reduced-motion: no-preference)', () => {
    imgs.forEach((f) => gsap.from(f, {
      clipPath: 'inset(14% 8% 14% 8% round 20px)', duration: 1.2, ease: 'expo.out',
      scrollTrigger: { trigger: f, start: 'top 85%', once: true },
    }));
  });
}

/* ---------- Gallery: clip reveals, filters (Flip), lightbox ---------- */
function gallery() {
  const tiles = $$('.tile');
  const chips = $$('.chip');
  const empty = $('.empty');

  if (!reduce) {
    ScrollTrigger.batch(tiles, {
      start: 'top 92%', once: true,
      onEnter: (els) => gsap.fromTo(els,
        { clipPath: 'inset(100% 0% 0% 0%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'expo.out', stagger: 0.1, clearProps: 'clipPath' }),
    });
  }

  function applyFilter(f) {
    chips.forEach((c) => { const on = c.dataset.filter === f; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', String(on)); });
    const state = Flip.getState(tiles);
    let shown = 0;
    tiles.forEach((t) => { const show = f === 'all' || t.dataset.cat === f; t.hidden = !show; if (show) shown++; });
    empty.hidden = shown > 0;
    if (reduce) { ScrollTrigger.refresh(); return; }
    Flip.from(state, {
      duration: 0.7, ease: 'power3.inOut', absolute: true, scale: true,
      onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, scale: 0.92 }, { autoAlpha: 1, scale: 1, duration: 0.6, ease: 'expo.out' }),
      onLeave: (els) => gsap.to(els, { autoAlpha: 0, scale: 0.92, duration: 0.4 }),
      onComplete: () => ScrollTrigger.refresh(),
    });
  }
  $$('[data-filter]').forEach((b) => b.addEventListener('click', () => applyFilter(b.dataset.filter)));

  // Lightbox
  const dlg = $('#lightbox');
  const stage = $('#lb-stage');
  const cap = $('#lb-caption');
  const count = $('#lb-count');
  let list = [];
  let idx = 0;
  let opener = null;

  function render() {
    const t = list[idx];
    stage.replaceChildren();
    let el;
    if (t.dataset.video) {
      el = document.createElement('video');
      Object.assign(el, { src: t.dataset.video, muted: true, loop: true, playsInline: true, controls: true, autoplay: true });
      el.setAttribute('aria-label', t.dataset.caption);
      el.addEventListener('error', () => { cap.textContent = 'This video could not load. Check your internet and try again.'; });
    } else {
      el = t.querySelector('picture').cloneNode(true);
      const img = el.querySelector('img');
      img.loading = 'eager';
      img.sizes = '100vw';
      el.querySelectorAll('source').forEach((s) => { s.sizes = '100vw'; });
    }
    stage.append(el);
    cap.textContent = t.dataset.caption;
    count.textContent = `${idx + 1} / ${list.length}`;
    if (!reduce) gsap.fromTo(el, { autoAlpha: 0, scale: 0.97 }, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'expo.out' });
  }
  const step = (d) => { idx = (idx + d + list.length) % list.length; render(); };

  tiles.forEach((t) => t.addEventListener('click', () => {
    list = tiles.filter((x) => !x.hidden);
    idx = list.indexOf(t);
    opener = t;
    render();
    dlg.showModal();
    $('.lb-close').focus();
    lenis?.stop();
  }));
  dlg.addEventListener('close', () => { stage.replaceChildren(); lenis?.start(); opener?.focus(); });
  $('.lb-close').addEventListener('click', () => dlg.close());
  $('.lb-prev').addEventListener('click', () => step(-1));
  $('.lb-next').addEventListener('click', () => step(1));
  dlg.addEventListener('keydown', (e) => {
    if (e.target.closest('video')) return; // let the video seek with arrows
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target === stage) dlg.close(); });
  // Swipe
  let sx = 0; let sy = 0;
  stage.addEventListener('pointerdown', (e) => { sx = e.target.closest('video') ? NaN : e.clientX; sy = e.clientY; });
  stage.addEventListener('pointerup', (e) => {
    const dx = e.clientX - sx; const dy = e.clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
  });
}

/* ---------- Reels: horizontal scroll + autoplay when visible ---------- */
function reels() {
  const vids = $$('.reel video');
  if (reduce) {
    vids.forEach((v) => { v.controls = true; v.preload = 'none'; v.src = v.dataset.src; });
  } else {
    const io = new IntersectionObserver((entries) => entries.forEach(({ target: v, isIntersecting }) => {
      if (isIntersecting) {
        if (!v.src) v.src = v.dataset.src;
        v.play().catch(() => { v.controls = true; });
      } else if (v.src) v.pause();
    }), { threshold: 0.4 });
    vids.forEach((v) => io.observe(v));
  }
  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
    const track = $('#reels-track');
    const dist = () => Math.max(0, track.scrollWidth - innerWidth * 0.9);
    gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: '.reels', start: 'top top', end: () => `+=${dist()}`, pin: '.reels-pin', scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1, refreshPriority: 1 },
    });
  });
}

/* ---------- Footer: giant wordmark fills with gold ---------- */
function footer() {
  if (reduce) return;
  gsap.to('.wm-fill', {
    clipPath: 'inset(0 0% 0 0)', ease: 'none',
    scrollTrigger: { trigger: '.wordmark', start: 'top 95%', end: () => `+=${Math.min($('.wordmark').offsetHeight * 1.2, Math.max(1, document.documentElement.scrollHeight - innerHeight - ($('.wordmark').getBoundingClientRect().top + scrollY - innerHeight * 0.95)))}`, scrub: 0.6, invalidateOnRefresh: true },
  });
  gsap.from('.wordmark', { yPercent: 18, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });
}

/* ---------- Boot ---------- */
async function boot() {
  chrome();
  gallery(); // the lightbox and filters must work at once
  await document.fonts.ready;
  const intro = preloader();
  plasterPour();
  magnetic();
  await intro;
  heroIntro();
  // Below-the-fold setup in small idle chunks, in page order, so no long task blocks the phone.
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 16));
  const jobs = [processStory, reels, titleReveals, cards, footer];
  await new Promise((done) => {
    const next = () => { const job = jobs.shift(); if (!job) { done(); return; } job(); idle(next, { timeout: 300 }); };
    idle(next, { timeout: 300 });
  });
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
  setTimeout(startHeroVideo, 1600); // after the intro: the poster carries the first view
}
boot().catch((err) => {
  // Never leave content hidden if something fails.
  console.error(err);
  gsap.set('.hero-title, .hero-sub, .hero-ctas, .hero-meta, .eyebrow-light, .reveal-words', { visibility: 'visible' });
  $('#preloader')?.remove();
});
