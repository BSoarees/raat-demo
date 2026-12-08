/* RAAT · estudo de LP. GSAP + ScrollTrigger + Lenis. Tudo é progressivo: sem JS a página continua legível. */
(() => {
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const brl = (c) => 'R$ ' + (c / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  /* ---------- Monte seu look ---------- */
  const slots = $$('.slot');
  const sum = $('#lookSum');
  const activeTrack = (slot) => $(`.track[data-set="${root.dataset.mode}"]`, slot);
  const current = (track) => { const o = $$('.opt', track); return o[Math.min(o.length - 1, Math.max(0, Math.round(track.scrollLeft / Math.max(1, track.clientWidth))))]; };
  function updateSum() {
    if (!sum) return;
    let total = 0;
    const items = slots.map((s) => { const o = current(activeTrack(s)); total += +o.dataset.price; return `<li><a href="${o.href}" target="_blank" rel="noopener">${o.dataset.name} ↗</a><span>${brl(+o.dataset.price)}</span></li>`; });
    $('ul', sum).innerHTML = items.join('');
    $('.look-total b', sum).textContent = brl(total);
    sum.hidden = false;
  }
  slots.forEach((slot) => {
    $$('.track', slot).forEach((t) => { let id; t.addEventListener('scroll', () => { clearTimeout(id); id = setTimeout(updateSum, 90); }, { passive: true }); });
    $$('.slot-nav button', slot).forEach((b) => b.addEventListener('click', () => {
      const t = activeTrack(slot); const n = $$('.opt', t).length; const i = Math.round(t.scrollLeft / t.clientWidth);
      const next = (i + +b.dataset.dir + n) % n;
      t.scrollTo({ left: next * t.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
    }));
  });

  /* ---------- Arena / cidade ---------- */
  function setMode(mode) {
    root.dataset.mode = mode;
    $$('[data-mode-btn]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modeBtn === mode)));
    $$('.track').forEach((t) => { t.hidden = t.dataset.set !== mode; if (!t.hidden) t.scrollLeft = 0; });
    const meta = $('meta[name="theme-color"]'); if (meta) meta.content = '#171717';
    updateSum();
  }
  $$('[data-mode-btn]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.modeBtn)));
  updateSum();

  /* ---------- Fivela: mouse, toque ou giroscópio ---------- */
  const buckle = $('#buckle');
  if (buckle) {
    let tx = 0, ty = 0, raf = 0;
    const apply = () => { raf = 0; buckle.style.setProperty('--ry', (tx * 26).toFixed(2) + 'deg'); buckle.style.setProperty('--rx', (-ty * 18).toFixed(2) + 'deg'); buckle.style.setProperty('--sx', (50 - tx * 45).toFixed(1) + '%'); buckle.style.setProperty('--sy', (40 - ty * 40).toFixed(1) + '%'); };
    const tilt = (x, y) => { tx = Math.max(-1, Math.min(1, x)); ty = Math.max(-1, Math.min(1, y)); buckle.classList.remove('idle'); if (!raf) raf = requestAnimationFrame(apply); };
    const fromPointer = (e) => { const r = buckle.getBoundingClientRect(); tilt(((e.clientX - r.left) / r.width - .5) * 2, ((e.clientY - r.top) / r.height - .5) * 2); };
    buckle.addEventListener('pointermove', fromPointer);
    buckle.addEventListener('pointerdown', fromPointer);
    buckle.addEventListener('pointerleave', () => { tilt(0, 0); if (!reduce && !gyroOn) buckle.classList.add('idle'); });
    buckle.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-.3, 0], ArrowRight: [.3, 0], ArrowUp: [0, -.3], ArrowDown: [0, .3] }[e.key]; if (k) { e.preventDefault(); tilt(tx + k[0], ty + k[1]); } });
    let gyroOn = false;
    const onOrient = (e) => { if (e.gamma == null) return; gyroOn = true; tilt(e.gamma / 30, (e.beta - 45) / 35); };
    const D = window.DeviceOrientationEvent;
    const btn = $('#gyro');
    if (D && !reduce && matchMedia('(pointer: coarse)').matches) {
      if (typeof D.requestPermission === 'function') {
        btn.hidden = false;
        btn.addEventListener('click', () => D.requestPermission().then((s) => { if (s === 'granted') { addEventListener('deviceorientation', onOrient); btn.hidden = true; } }).catch(() => { btn.hidden = true; }));
      } else addEventListener('deviceorientation', onOrient);
    }
    if (!reduce) buckle.classList.add('idle');
  }

  /* ---------- Corda de laço ---------- */
  const trail = $('#trail'), rope = $('#rope');
  let ropeLen = 0, ropeP = reduce || !hasGsap ? 1 : 0;
  const draw = $('#ropeDraw');
  const setRope = (p) => { ropeP = p; if (draw) draw.style.strokeDashoffset = String(ropeLen * (1 - p)); };
  function buildRope() {
    if (!trail || !rope) return;
    const W = trail.clientWidth, H = trail.scrollHeight;
    rope.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const m = Math.max(10, Math.min(34, W * .03));
    const secs = $$('section', trail);
    let x = m, d = `M ${x} 0`;
    secs.slice(1).forEach((s) => { const b = s.offsetTop; const nx = x === m ? W - m : m; d += ` L ${x} ${b - 70} C ${x} ${b + 20}, ${nx} ${b - 20}, ${nx} ${b + 70}`; x = nx; });
    const team = $('#team');
    if (team) {
      const tr = team.getBoundingClientRect(), r0 = trail.getBoundingClientRect();
      const cx = tr.left - r0.left + tr.width / 2, cy = tr.top - r0.top + tr.height / 2;
      const rx = Math.min(W / 2 - m - 4, tr.width / 2 + 34), ry = tr.height / 2 + 34;
      d += ` L ${x} ${cy - ry - 150} C ${x} ${cy - ry - 30}, ${cx + rx} ${cy - ry - 60}, ${cx + rx} ${cy}`;
      d += ` A ${rx} ${ry} 0 1 1 ${cx - rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx + rx} ${cy}`;
    }
    $$('path', rope).forEach((p) => p.setAttribute('d', d));
    ropeLen = draw.getTotalLength();
    draw.style.strokeDasharray = `${ropeLen} ${ropeLen}`;
    setRope(ropeP);
  }

  /* ---------- Movimento ---------- */
  function motion() {
    if (!hasGsap || reduce) { buildRope(); $$('.reveal').forEach((el) => { el.style.opacity = 1; el.style.transform = 'none'; }); return; }
    gsap.registerPlugin(ScrollTrigger);
    if (window.Lenis) {
      const lenis = new Lenis({ lerp: .11, anchors: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
    // Porteira: abre com o scroll
    const hero = $('.hero');
    if ($('.gate') && getComputedStyle($('.gate')).display !== 'none') {
      gsap.set('.hero-copy', { opacity: 0, y: 40 });
      gsap.set('.hero-photo img', { scale: 1.18 });
      gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: '+=110%', pin: true, scrub: .6, anticipatePin: 1 } })
        .to('.gate-sign', { opacity: 0, scale: .9, duration: .18 }, 0)
        .to('.leaf-l', { rotateY: -104, ease: 'power1.inOut', duration: 1 }, .05)
        .to('.leaf-r', { rotateY: 104, ease: 'power1.inOut', duration: 1 }, .05)
        .to('.hero-photo img', { scale: 1, ease: 'none', duration: 1 }, .05)
        .to('.hero-copy', { opacity: 1, y: 0, duration: .45 }, .55);
    }
    $$('.reveal').forEach((el) => gsap.to(el, { opacity: 1, y: 0, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } }));
    buildRope();
    ScrollTrigger.create({ trigger: trail, start: 'top 75%', end: 'bottom bottom', scrub: .5, onUpdate: (s) => setRope(s.progress) });
    let rid; new ResizeObserver(() => { clearTimeout(rid); rid = setTimeout(() => { buildRope(); ScrollTrigger.refresh(); }, 200); }).observe(trail);
    addEventListener('load', () => { buildRope(); ScrollTrigger.refresh(); });
  }
  motion();
})();
