/* RAAT · demo de loja. Sacola guardada só no navegador (ids, tamanho e quantidade).
   Nada é enviado: este arquivo não faz requisições de rede e não guarda dado pessoal. */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const DATA = (window.RAAT_DEMO || { products: {} });
  const KEY = 'raat-demo-cart';
  const brl = (c) => 'R$ ' + (c / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Sacola: só {id, size, qty} ---------- */
  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.filter((i) => DATA.products[i.id] && i.qty > 0).map((i) => ({ id: +i.id, size: String(i.size || ''), qty: Math.min(+i.qty | 0, DATA.products[i.id].max) })) : []; } catch { return []; } };
  const write = (items) => { try { localStorage.setItem(KEY, JSON.stringify(items.map(({ id, size, qty }) => ({ id, size, qty })))); } catch { /* sem armazenamento: a sacola vale só nesta página */ } badge(); };
  const count = (items) => items.reduce((n, i) => n + i.qty, 0);
  const subtotal = (items) => items.reduce((n, i) => n + i.qty * DATA.products[i.id].price, 0);
  function badge() { const n = count(read()); $$('[data-bag]').forEach((el) => { el.textContent = n; }); }
  badge();

  /* ---------- Menu ---------- */
  const menu = $('details.menu');
  if (menu) {
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; $('summary', menu).focus(); } });
    document.addEventListener('click', (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
  }

  /* ---------- Categoria: filtro e ordenação ---------- */
  const grid = $('[data-grid]');
  if (grid) {
    const cards = $$('.pcard', grid); const original = cards.slice();
    const btns = $$('[data-f]'); const sort = $('[data-sort]'); const countEl = $('[data-count]');
    let f = new URLSearchParams(location.search).get('f') || '';
    if (!btns.some((b) => b.dataset.f === f)) f = '';
    const apply = () => {
      let n = 0;
      cards.forEach((c) => { const show = !f || c.dataset.cats.split(' ').includes(f); c.hidden = !show; if (show) n++; });
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === f)));
      if (countEl) countEl.textContent = n;
      const order = sort && sort.value ? cards.slice().sort((a, b) => (sort.value === 'asc' ? 1 : -1) * (a.dataset.price - b.dataset.price)) : original;
      order.forEach((c) => grid.appendChild(c));
    };
    btns.forEach((b) => b.addEventListener('click', () => { f = b.dataset.f; history.replaceState(null, '', f ? '?f=' + f : location.pathname); apply(); }));
    if (sort) sort.addEventListener('change', apply);
    apply();
  }

  /* ---------- Produto ---------- */
  const gal = $('[data-gal]');
  if (gal) { let t; gal.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(() => { const n = $('[data-gal-n]'); if (n) n.textContent = Math.round(gal.scrollLeft / Math.max(1, gal.clientWidth)) + 1; }, 80); }, { passive: true }); }
  const info = $('[data-product]');
  if (info) {
    const id = +info.dataset.product; const sizes = $$('[data-size]', info); const msg = $('[data-add-msg]', info);
    let size = ''; const q = $('[data-qty]', info); const out = $('output', q); const max = +q.dataset.max; let qty = 1;
    sizes.forEach((b) => b.addEventListener('click', () => { size = b.dataset.size; sizes.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); const l = $('[data-size-label]', info); if (l) l.textContent = size; msg.textContent = ''; }));
    $$('[data-step]', q).forEach((b) => b.addEventListener('click', () => { qty = Math.max(1, Math.min(max, qty + +b.dataset.step)); out.textContent = qty; }));
    $('[data-add]', info).addEventListener('click', () => {
      if (sizes.length && !size) { msg.textContent = 'Escolha um tamanho.'; const row = $('.sizes', info); if (row) row.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); return; }
      const items = read(); const hit = items.find((i) => i.id === id && i.size === size);
      if (hit) hit.qty = Math.min(max, hit.qty + qty); else items.push({ id, size, qty });
      write(items);
      msg.innerHTML = 'Adicionado à sacola. <a href="carrinho.html">Ver sacola</a>';
    });
  }

  /* ---------- Linhas de item (sacola e resumo do checkout) ---------- */
  const line = (i, editable) => { const p = DATA.products[i.id]; return `<div class="ci" data-key="${i.id}|${i.size}"><a href="${p.page}"><img src="${p.img}" alt="" width="480" height="640" loading="lazy"></a><div class="ci-body"><a class="ci-name" href="${p.page}">${p.name}</a>${i.size ? `<span class="ci-meta">Tamanho ${i.size}</span>` : ''}${editable ? `<div class="qty"><button type="button" data-ci="-1" aria-label="Diminuir">−</button><output>${i.qty}</output><button type="button" data-ci="1" aria-label="Aumentar">+</button></div><button type="button" class="link ci-rm" data-ci="rm">Remover</button>` : `<span class="ci-meta">Quantidade ${i.qty}</span>`}</div><span class="ci-price">${brl(p.price * i.qty)}</span></div>`; };

  /* ---------- Sacola ---------- */
  const box = $('[data-cart-items]');
  if (box) {
    const empty = $('[data-cart-empty]'), sum = $('[data-cart-sum]');
    const draw = () => { const items = read(); box.innerHTML = items.map((i) => line(i, true)).join(''); empty.hidden = items.length > 0; sum.hidden = items.length === 0; document.body.classList.toggle('cart-has', items.length > 0); const s = subtotal(items); $('[data-subtotal]').textContent = brl(s); $('[data-total]').textContent = brl(s); };
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ci]'); if (!b) return;
      const [id, size] = b.closest('.ci').dataset.key.split('|'); let items = read(); const it = items.find((i) => i.id === +id && i.size === size); if (!it) return;
      if (b.dataset.ci === 'rm') items = items.filter((i) => i !== it); else it.qty = Math.max(1, Math.min(DATA.products[it.id].max, it.qty + +b.dataset.ci));
      write(items); draw();
    });
    $('[data-coupon]').addEventListener('click', () => { $('[data-coupon-msg]').textContent = 'Demonstração: cupons são validados só na loja da RAAT.'; });
    draw();
  }

  /* ---------- Checkout: somente visual ---------- */
  const steps = $('[data-steps]');
  if (steps) {
    let items = read(); const sample = !items.length;
    if (sample) { items = [DATA.sample]; $('[data-ck-sample]').hidden = false; }
    $('[data-ck-items]').innerHTML = items.map((i) => line(i, false)).join('');
    const total = subtotal(items); $('[data-subtotal]').textContent = brl(total); $('[data-total]').textContent = brl(total);
    const inst = $('[data-inst]'); if (inst) inst.innerHTML = [1, 2, 3, 4, 5, 6].map((n) => `<option>${n}x ${brl(Math.round(total / n))}</option>`).join('');
    const panes = $$('[data-step]'); const marks = $$('li', steps); let cur = 0;
    const go = (n) => { cur = Math.max(0, Math.min(panes.length - 1, n)); panes.forEach((p, i) => { p.hidden = i !== cur; }); marks.forEach((m, i) => { if (i === cur) m.setAttribute('aria-current', 'step'); else m.removeAttribute('aria-current'); m.classList.toggle('done', i < cur); }); steps.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' }); };
    $$('[data-next]').forEach((b) => b.addEventListener('click', () => go(cur + 1)));
    $$('[data-prev]').forEach((b) => b.addEventListener('click', () => go(cur - 1)));
    const pays = $$('[data-pay]');
    pays.forEach((b) => b.addEventListener('click', () => { pays.forEach((x) => x.setAttribute('aria-checked', String(x === b))); $('[data-pay-label]').textContent = b.dataset.pay; $('[data-card]').hidden = b.dataset.pay !== 'Cartão de crédito'; }));
    const dlg = $('[data-dialog]');
    $('[data-finish]').addEventListener('click', () => { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); });
    $('[data-close]').addEventListener('click', () => { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); });
  }
})();
