/* RAAT · demo de loja. Lê o catálogo de store.js (base + alterações do painel, tudo no navegador).
   Sacola guardada só no navegador (id, tamanho e quantidade). Este arquivo não faz requisições de rede
   e não guarda dado pessoal. */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const store = window.RAAT.store; const brl = window.RAAT.brl;
  const KEY = 'raat-demo-cart';
  const COUPON = 'raat-demo-coupon';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const priceHtml = (p) => (p.regular > p.price ? `<s>${brl(p.regular)}</s> ` : '') + `<b>${brl(p.price)}</b>`;
  const buyable = (p) => p && p.active && p.page && p.stock !== 0;

  /* ---------- Sacola: só {id, size, qty} ---------- */
  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.map((i) => ({ id: +i.id, size: String(i.size || ''), qty: +i.qty | 0 })).filter((i) => i.qty > 0 && buyable(store.get(i.id))).map((i) => ({ ...i, qty: Math.min(i.qty, store.get(i.id).max || 5) })) : []; } catch { return []; } };
  const write = (items) => { try { localStorage.setItem(KEY, JSON.stringify(items.map(({ id, size, qty }) => ({ id, size, qty })))); } catch { /* sem armazenamento: a sacola vale só nesta página */ } badge(); };
  const coupon = () => { try { return localStorage.getItem(COUPON) || ''; } catch { return ''; } };
  const setCoupon = (c) => { try { if (c) localStorage.setItem(COUPON, c); else localStorage.removeItem(COUPON); } catch { /* sem armazenamento */ } };
  function badge() { const n = read().reduce((t, i) => t + i.qty, 0); $$('[data-bag]').forEach((el) => { el.textContent = n; }); }
  badge();

  /* ---------- Menu ---------- */
  const menu = $('details.menu');
  if (menu) {
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; $('summary', menu).focus(); } });
    document.addEventListener('click', (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
  }

  /* ---------- Cartão de produto (mesmo desenho do HTML estático) ---------- */
  const card = (p) => `<a class="pcard" href="${p.page ? p.page : esc(p.url)}"${p.page ? '' : ' target="_blank" rel="noopener"'} data-cats="${p.cats.join(' ')}" data-price="${p.price}"><img src="${p.img || 'img/t' + p.id + '.webp'}" alt="${esc(p.name)}" loading="lazy" decoding="async" width="480" height="640"><span class="pcard-name">${esc(p.name)}</span><span class="pcard-price">${priceHtml(p)}</span>${p.stock === 0 ? '<span class="pcard-out">Esgotado</span>' : (p.page ? '' : '<span class="pcard-out">Abre em raat.com.br</span>')}</a>`;

  /* ---------- Categoria: filtro e ordenação ---------- */
  const grid = $('[data-grid]');
  if (grid) {
    // Se o painel alterou algo, a grade é refeita a partir do catálogo atual.
    if (store.changed()) { const cat = grid.dataset.cat; grid.innerHTML = store.all().filter((p) => p.active && (p.page || p.url) && (!cat || p.cats.includes(cat))).map(card).join(''); }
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
  // "Veja também": tira da vitrine o que saiu do ar
  if (store.changed()) $$('.rel .pcard').forEach((c) => { const m = (c.querySelector('img').getAttribute('src').match(/t(\d+)\.webp/) || [])[1]; const p = m && store.get(m); if (!p || !p.active) c.hidden = true; else { $('.pcard-name', c).textContent = p.name; $('.pcard-price', c).innerHTML = priceHtml(p); } });

  /* ---------- Produto ---------- */
  const gal = $('[data-gal]');
  if (gal) { let t; gal.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(() => { const n = $('[data-gal-n]'); if (n) n.textContent = Math.round(gal.scrollLeft / Math.max(1, gal.clientWidth)) + 1; }, 80); }, { passive: true }); }
  const info = $('[data-product]');
  if (info) {
    const generic = info.dataset.product === '';
    const id = generic ? +new URLSearchParams(location.search).get('id') : +info.dataset.product;
    const p = store.get(id); const msg = $('[data-add-msg]', info); const addBtn = $('[data-add]', info);
    const off = (text) => { $('.buybar', info).hidden = true; $$('.sizes,.qty-row', info).forEach((el) => { el.hidden = true; }); msg.textContent = text; };
    if (!p || !p.active) { if (generic) { $('h1', info).textContent = 'Produto não encontrado'; } off('Este produto está fora do ar na demonstração.'); return; }
    // Reflete o que foi alterado no painel (nome, preço, tamanhos)
    $('h1', info).textContent = p.name; $('.pdp-price', info).innerHTML = priceHtml(p); const bp = $('.buybar-price', info); if (bp) bp.textContent = brl(p.price);
    if (generic) document.title = p.name + ' · RAAT (demo não oficial)';
    if (p.img) { const im = $('[data-gal] img'); im.src = p.img; im.alt = p.name; }
    const row = $('.size-row', info);
    if (row && (generic || p.sizesEdited)) { row.innerHTML = p.sizes.map((s) => `<button type="button" data-size="${esc(s)}" aria-pressed="false">${esc(s)}</button>`).join(''); $('.sizes', info).hidden = p.sizes.length === 0; const h = $('.sizes .hint', info); if (h) h.hidden = true; }
    const inst = $('.pdp-inst', info); if (inst && store.changed() && (p.price !== +info.dataset.basePrice)) inst.hidden = true;
    if (p.stock === 0) { off('Esgotado.'); return; }
    const sizes = $$('[data-size]', info); let size = ''; const q = $('[data-qty]', info); const out = $('output', q); const max = Math.min(p.max || 5, p.stock == null ? 99 : p.stock); let qty = 1;
    sizes.forEach((b) => b.addEventListener('click', () => { size = b.dataset.size; sizes.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); const l = $('[data-size-label]', info); if (l) l.textContent = size; msg.textContent = ''; }));
    $$('[data-step]', q).forEach((b) => b.addEventListener('click', () => { qty = Math.max(1, Math.min(max, qty + +b.dataset.step)); out.textContent = qty; }));
    addBtn.addEventListener('click', () => {
      if (sizes.length && !size) { msg.textContent = 'Escolha um tamanho.'; const r = $('.sizes', info); if (r) r.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); return; }
      const items = read(); const hit = items.find((i) => i.id === id && i.size === size);
      if (hit) hit.qty = Math.min(max, hit.qty + qty); else items.push({ id, size, qty });
      write(items);
      msg.innerHTML = 'Adicionado à sacola. <a href="carrinho.html">Ver sacola</a>';
    });
  }

  /* ---------- Linhas de item e totais (sacola e resumo do checkout) ---------- */
  const line = (i, editable) => { const p = store.get(i.id); const img = p.img || 'img/t' + p.id + '.webp'; return `<div class="ci" data-key="${i.id}|${esc(i.size)}"><a href="${p.page}"><img src="${img}" alt="" width="480" height="640" loading="lazy"></a><div class="ci-body"><a class="ci-name" href="${p.page}">${esc(p.name)}</a>${i.size ? `<span class="ci-meta">Tamanho ${esc(i.size)}</span>` : ''}${editable ? `<div class="qty"><button type="button" data-ci="-1" aria-label="Diminuir">−</button><output>${i.qty}</output><button type="button" data-ci="1" aria-label="Aumentar">+</button></div><button type="button" class="link ci-rm" data-ci="rm">Remover</button>` : `<span class="ci-meta">Quantidade ${i.qty}</span>`}</div><span class="ci-price">${brl(p.price * i.qty)}</span></div>`; };
  const drawTotals = (items) => {
    const t = store.totals(items, coupon());
    $('[data-subtotal]').textContent = brl(t.subtotal); $('[data-total]').textContent = brl(t.total);
    const d = $('[data-discount-row]'); if (d) { d.hidden = !t.discount; if (t.discount) { $('[data-discount]').textContent = '− ' + brl(t.discount); $('[data-discount-code]').textContent = t.coupon.code; } }
    const ship = $('[data-shipping]'); if (ship) ship.textContent = t.free ? 'Grátis' : (t.shipping != null ? brl(t.shipping) : 'Calculado pelo CEP na loja');
    const rule = $('[data-ship-rule]'); if (rule && t.settings.freeShippingMin != null) rule.textContent = (t.free ? 'Frete grátis aplicado. ' : `Faltam ${brl(t.missing)} para frete grátis. `) + `Regra definida no CRM da demonstração: frete grátis acima de ${brl(t.settings.freeShippingMin)}.`;
    return t;
  };

  /* ---------- Sacola ---------- */
  const box = $('[data-cart-items]');
  if (box) {
    const empty = $('[data-cart-empty]'), sum = $('[data-cart-sum]');
    const draw = () => { const items = read(); box.innerHTML = items.map((i) => line(i, true)).join(''); empty.hidden = items.length > 0; sum.hidden = items.length === 0; document.body.classList.toggle('cart-has', items.length > 0); drawTotals(items); };
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ci]'); if (!b) return;
      const [id, size] = b.closest('.ci').dataset.key.split('|'); let items = read(); const it = items.find((i) => i.id === +id && i.size === size); if (!it) return;
      const p = store.get(it.id); const max = Math.min(p.max || 5, p.stock == null ? 99 : p.stock);
      if (b.dataset.ci === 'rm') items = items.filter((i) => i !== it); else it.qty = Math.max(1, Math.min(max, it.qty + +b.dataset.ci));
      write(items); draw();
    });
    $('[data-coupon]').addEventListener('click', () => {
      const code = $('#cupom').value.trim().toUpperCase(); const m = $('[data-coupon-msg]'); const list = store.settings().coupons;
      if (!list.length) { m.textContent = 'Demonstração: cupons são validados só na loja da RAAT. Para testar aqui, crie um cupom no CRM da demo, em Frete e cupons.'; return; }
      if (list.some((c) => c.code === code)) { setCoupon(code); m.textContent = 'Cupom aplicado (regra criada no CRM da demonstração).'; } else { setCoupon(''); m.textContent = 'Cupom não encontrado no CRM da demonstração.'; }
      draw();
    });
    draw();
  }

  /* ---------- Checkout: somente visual ---------- */
  const steps = $('[data-steps]');
  if (steps) {
    let items = read(); const sample = !items.length;
    if (sample) { const s = (window.RAAT_BASE || {}).sample; items = s && buyable(store.get(s.id)) ? [s] : []; $('[data-ck-sample]').hidden = !items.length; }
    $('[data-ck-items]').innerHTML = items.map((i) => line(i, false)).join('');
    const t = drawTotals(items);
    const inst = $('[data-inst]'); if (inst) inst.innerHTML = [1, 2, 3, 4, 5, 6].map((n) => `<option>${n}x ${brl(Math.round(t.total / n))}</option>`).join('');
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
