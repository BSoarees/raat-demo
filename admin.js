/* RAAT · demo. Painel por clique: produtos (edição rápida e em lote), frete, cupons e clientes/pedidos de exemplo.
   Tudo acontece no navegador (store.js). Este arquivo não faz requisições de rede e não guarda dado pessoal. */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const { store, brl, sections } = window.RAAT;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const plain = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const imgOf = (p) => p.img || 'img/t' + p.id + '.webp';
  const cents = (s) => { s = String(s).replace(/[^\d.,]/g, ''); if (!s) return null; if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); const n = Math.round(parseFloat(s) * 100); return Number.isFinite(n) && n >= 0 ? n : null; };
  const num = (c) => (c / 100).toFixed(2).replace('.', ',');
  const catList = () => sections.flatMap((s) => [[s.cat, s.label, s.cat]].concat(s.subs.map(([k, l]) => [s.cat + ' ' + k, s.label + ' › ' + l, k])));
  const catLabel = (p) => { const hit = catList().filter(([v]) => v.split(' ').every((c) => p.cats.includes(c))).sort((a, b) => b[0].length - a[0].length)[0]; return hit ? hit[1] : 'Sem categoria'; };

  /* ---------- Abas ---------- */
  const TITLES = { produtos: ['Produtos', 'Preço, estoque e o que está no ar'], frete: ['Frete e cupons', 'Regras que valem na sacola da demo'], crm: ['Clientes e pedidos', 'Dados de exemplo'], config: ['Ajustes', 'Dados da demonstração'] };
  const tabs = $$('[data-tab]'); const panes = $$('[data-pane]');
  const openTab = (name) => { tabs.forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.tab === name))); panes.forEach((p) => { p.hidden = p.dataset.pane !== name; }); $('[data-title]').textContent = TITLES[name][0]; $('[data-desc]').textContent = TITLES[name][1]; if (name === 'produtos') drawProducts(); if (name === 'frete') drawShipping(); if (name === 'crm') drawCrm(); $('.body').scrollTop = 0; window.scrollTo(0, 0); };
  tabs.forEach((t) => t.addEventListener('click', () => { openTab(t.dataset.tab); history.replaceState(null, '', '#' + t.dataset.tab); }));

  /* ---------- Produtos ---------- */
  const plist = $('[data-plist]'); const search = $('[data-psearch]'); const pcat = $('[data-pcat]'); const pall = $('[data-pall]');
  let pfilter = ''; const selected = new Set();
  pcat.innerHTML = '<option value="">Todas as categorias</option>' + catList().map(([, l, k]) => `<option value="${k}">${esc(l)}</option>`).join('');
  const visible = () => { const q = plain(search.value.trim()).split(' ').filter(Boolean); const c = pcat.value; return store.all().filter((p) => (!q.length || q.every((w) => plain(p.name).includes(w))) && (!c || p.cats.includes(c)) && (pfilter === '' || (pfilter === 'on' && p.active) || (pfilter === 'off' && !p.active) || (pfilter === 'promo' && p.regular > p.price) || (pfilter === 'out' && p.stock === 0))); };
  const row = (p) => `<div class="trow${p.active ? '' : ' is-off'}" data-id="${p.id}">
<label class="ck"><input type="checkbox" class="check" data-sel="${p.id}"${selected.has(p.id) ? ' checked' : ''} aria-label="Selecionar ${esc(p.name)}"></label>
<img src="${imgOf(p)}" alt="" width="96" height="128" loading="lazy">
<div class="t-name"><b>${esc(p.name)}</b><span>${esc(catLabel(p))}${p.added ? ' · criado no painel' : ''}</span><span class="t-tags">${p.regular > p.price ? `<i class="tag tag-promo">Promoção · de ${brl(p.regular)}</i>` : ''}${p.stock === 0 ? '<i class="tag tag-warn">Esgotado</i>' : ''}${p.active ? '' : '<i class="tag">Fora do ar</i>'}</span></div>
<label class="t-cell"><span class="t-l">Preço</span><span class="money"><em>R$</em><input type="text" inputmode="decimal" data-qprice="${p.id}" value="${num(p.price)}" aria-label="Preço de ${esc(p.name)}"></span></label>
<label class="t-cell"><span class="t-l">Estoque</span><input type="text" inputmode="numeric" class="t-stock" data-qstock="${p.id}" value="${p.stock == null ? '' : p.stock}" placeholder="—" aria-label="Estoque de ${esc(p.name)}"></label>
<label class="t-cell t-sw"><span class="t-l">No ar</span><input type="checkbox" class="switch" data-toggle="${p.id}"${p.active ? ' checked' : ''} aria-label="${esc(p.name)} no ar"></label>
<button type="button" class="b b-line t-edit" data-edit-id="${p.id}">Editar</button>
</div>`;
  function drawBatch() { const n = selected.size; $('[data-batch]').hidden = n === 0; $('[data-bcount]').textContent = n; const vis = visible(); pall.checked = vis.length > 0 && vis.every((p) => selected.has(p.id)); pall.indeterminate = !pall.checked && vis.some((p) => selected.has(p.id)); }
  function drawProducts() { const list = visible(); $('[data-pcount]').textContent = list.length; plist.innerHTML = list.map(row).join('') || '<p class="empty">Nenhum produto com esses filtros.</p>'; drawBatch(); }
  const flash = (el, ok) => { el.classList.remove('saved', 'bad'); void el.offsetWidth; el.classList.add(ok ? 'saved' : 'bad'); };
  search.addEventListener('input', drawProducts); pcat.addEventListener('change', drawProducts);
  $$('[data-pfilter]').forEach((b) => b.addEventListener('click', () => { pfilter = b.dataset.pfilter; $$('[data-pfilter]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); drawProducts(); }));
  pall.addEventListener('change', () => { visible().forEach((p) => { if (pall.checked) selected.add(p.id); else selected.delete(p.id); }); drawProducts(); });
  plist.addEventListener('click', (e) => { const b = e.target.closest('[data-edit-id]'); if (b) openEdit(+b.dataset.editId); });
  // Edição rápida: preço, estoque e no ar direto na linha
  plist.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.sel) { const id = +el.dataset.sel; if (el.checked) selected.add(id); else selected.delete(id); drawBatch(); return; }
    if (el.dataset.toggle) { store.update(+el.dataset.toggle, { active: el.checked }); drawProducts(); return; }
    if (el.dataset.qprice) { const p = store.get(+el.dataset.qprice); const v = cents(el.value); if (v == null || v === 0) { el.value = num(p.price); flash(el.parentNode, false); return; } store.update(p.id, p.regular > p.price && v < p.regular ? { price: v } : { price: v, regular: v }); const wrap = el.parentNode; el.value = num(v); flash(wrap, true); refreshRow(p.id); return; }
    if (el.dataset.qstock) { const raw = el.value.trim(); const v = raw === '' ? null : parseInt(raw, 10); if (raw !== '' && !(v >= 0)) { const p = store.get(+el.dataset.qstock); el.value = p.stock == null ? '' : p.stock; flash(el, false); return; } store.update(+el.dataset.qstock, { stock: v }); flash(el, true); refreshRow(+el.dataset.qstock); }
  });
  plist.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input[type=text]')) e.target.blur(); });
  // Atualiza só as etiquetas da linha, para não tirar o foco de quem está digitando na lista
  function refreshRow(id) { const p = store.get(id); const r = $(`.trow[data-id="${id}"]`, plist); if (!p || !r) return; $('.t-tags', r).innerHTML = (p.regular > p.price ? `<i class="tag tag-promo">Promoção · de ${brl(p.regular)}</i>` : '') + (p.stock === 0 ? '<i class="tag tag-warn">Esgotado</i>' : '') + (p.active ? '' : '<i class="tag">Fora do ar</i>'); }
  // Ações em lote
  $('[data-batch]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-bact]'); if (!b) return; const act = b.dataset.bact; const msg = $('[data-bmsg]'); const ids = [...selected].filter((id) => store.get(id));
    if (act === 'clear') { selected.clear(); msg.textContent = ''; drawProducts(); return; }
    if (act === 'on' || act === 'off') { ids.forEach((id) => store.update(id, { active: act === 'on' })); msg.textContent = `${ids.length} ${act === 'on' ? 'no ar' : 'fora do ar'}.`; }
    if (act === 'disc') { const pct = parseFloat($('[data-bpct]').value.replace(',', '.')); if (!(pct > 0 && pct < 100)) { msg.textContent = 'Informe um desconto entre 1 e 99%.'; return; } ids.forEach((id) => { const p = store.get(id); store.update(id, { price: Math.round(p.regular * (1 - pct / 100)) }); }); msg.textContent = `Desconto de ${String(pct).replace('.', ',')}% sobre o preço cheio aplicado em ${ids.length}.`; }
    if (act === 'nopromo') { let n = 0; ids.forEach((id) => { const p = store.get(id); if (p.regular > p.price) { store.update(id, { price: p.regular }); n++; } }); msg.textContent = n ? `Promoção retirada de ${n}.` : 'Nenhum dos selecionados estava em promoção.'; }
    drawProducts();
  });

  /* Gaveta de edição */
  const dlg = $('[data-edit]'); const E = (k) => $(`[data-e="${k}"]`, dlg); let editing = null; let newImg = null;
  function openEdit(id) {
    editing = id; newImg = null; const p = id ? store.get(id) : { name: '', price: 0, regular: 0, sizes: [], stock: null, active: true, cats: [], img: 'img/logo-escuro.png' };
    $('[data-edit-title]').textContent = id ? 'Editar produto' : 'Adicionar produto'; $('[data-edit-msg]').textContent = ''; $('[data-edit-rm]').hidden = !id;
    E('name').value = p.name; E('regular').value = p.regular ? num(p.regular) : ''; E('promo').value = p.regular > p.price ? num(p.price) : '';
    const opts = [['', 'Sem categoria']].concat(catList()); const cur = opts.filter(([v]) => v && v.split(' ').every((c) => p.cats.includes(c))).sort((a, b) => b[0].length - a[0].length)[0];
    E('cat').innerHTML = opts.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join(''); E('cat').value = cur ? cur[0] : ''; E('cat').dataset.was = E('cat').value;
    E('sizes').value = p.sizes.join(', '); E('sizes').dataset.was = E('sizes').value; E('stock').value = p.stock == null ? '' : p.stock; E('active').checked = p.active; E('photo').value = '';
    $('[data-e-img]', dlg).src = imgOf(p);
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  const closeEdit = () => { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); };
  $('[data-padd]').addEventListener('click', () => openEdit(null));
  $('[data-edit-close]').addEventListener('click', closeEdit); $('[data-edit-cancel]').addEventListener('click', closeEdit);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) closeEdit(); });
  E('photo').addEventListener('change', async () => {
    const file = E('photo').files[0]; if (!file) return;
    try { const bmp = await createImageBitmap(file); const w = Math.min(480, bmp.width); const h = Math.round(bmp.height * w / bmp.width); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(bmp, 0, 0, w, h); newImg = c.toDataURL('image/webp', 0.8); $('[data-e-img]', dlg).src = newImg; } catch { $('[data-edit-msg]').textContent = 'Não consegui ler essa imagem.'; }
  });
  $('[data-edit-save]').addEventListener('click', () => {
    const msg = $('[data-edit-msg]'); const name = E('name').value.trim(); const regular = cents(E('regular').value); const promo = cents(E('promo').value);
    if (!name) { msg.textContent = 'Informe o nome.'; return; } if (regular == null) { msg.textContent = 'Informe o preço.'; return; }
    if (promo != null && promo >= regular) { msg.textContent = 'O preço promocional precisa ser menor que o preço.'; return; }
    const st = E('stock').value.trim(); const stock = st === '' ? null : Math.max(0, parseInt(st, 10) || 0);
    const patch = { name, regular, price: promo != null ? promo : regular, stock, active: E('active').checked };
    if (E('cat').value !== E('cat').dataset.was || !editing) patch.cats = E('cat').value ? E('cat').value.split(' ') : [];
    if (E('sizes').value !== E('sizes').dataset.was || !editing) { patch.sizes = E('sizes').value.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 12); patch.sizesEdited = true; }
    if (newImg) patch.img = newImg;
    if (editing) store.update(editing, patch); else store.add(patch);
    closeEdit(); drawProducts();
  });
  $('[data-edit-rm]').addEventListener('click', () => { const msg = $('[data-edit-msg]'); const b = $('[data-edit-rm]'); if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Confirmar remoção'; msg.textContent = 'Clique de novo para remover. Dá para desfazer em Ajustes, restaurando os dados da demo.'; return; } selected.delete(editing); store.remove(editing); closeEdit(); drawProducts(); });
  dlg.addEventListener('close', () => { const b = $('[data-edit-rm]'); b.dataset.sure = ''; b.textContent = 'Remover'; });

  /* ---------- Frete e cupons ---------- */
  const couponText = (c) => (c.type === 'pct' ? String(c.value).replace('.', ',') + '% de desconto' : brl(c.value) + ' de desconto');
  function drawShipping() {
    const s = store.settings(); $('[data-ship-min]').value = s.freeShippingMin == null ? '' : num(s.freeShippingMin); $('[data-ship-val]').value = s.shippingValue == null ? '' : num(s.shippingValue);
    $('[data-coupons]').innerHTML = s.coupons.map((c) => `<div class="crow"><span class="code">${esc(c.code)}</span><span>${couponText(c)}</span><button type="button" class="b b-ghost" data-cp-rm="${esc(c.code)}">Remover</button></div>`).join('') || '<p class="empty">Nenhum cupom criado.</p>';
  }
  $('[data-ship-save]').addEventListener('click', () => { store.setSettings({ freeShippingMin: cents($('[data-ship-min]').value), shippingValue: cents($('[data-ship-val]').value) }); drawShipping(); $('[data-ship-msg]').innerHTML = 'Frete salvo. <a href="carrinho.html">Ver na sacola</a>'; });
  $('[data-cp-add]').addEventListener('click', () => {
    const code = $('[data-cp-code]').value.trim().toUpperCase().replace(/[^A-Z0-9-]/g, ''); const type = $('[data-cp-type]').value; const raw = $('[data-cp-val]').value; const msg = $('[data-cp-msg]');
    const value = type === 'pct' ? parseFloat(raw.replace(',', '.')) : cents(raw);
    if (code.length < 3) { msg.textContent = 'O código precisa de pelo menos 3 letras ou números.'; return; } if (!(value > 0) || (type === 'pct' && value > 100)) { msg.textContent = 'Informe um valor de desconto válido.'; return; }
    const list = store.settings().coupons.filter((x) => x.code !== code); list.push({ code, type, value }); store.setSettings({ coupons: list });
    $('[data-cp-code]').value = ''; $('[data-cp-val]').value = ''; msg.innerHTML = `Cupom ${esc(code)} criado. <a href="carrinho.html">Testar na sacola</a>`; drawShipping();
  });
  $('[data-coupons]').addEventListener('click', (e) => { const b = e.target.closest('[data-cp-rm]'); if (b) { store.setSettings({ coupons: store.settings().coupons.filter((c) => c.code !== b.dataset.cpRm) }); drawShipping(); } });

  /* ---------- Clientes e pedidos de exemplo: pessoas fictícias, produtos do catálogo ---------- */
  function drawCrm() {
    const ids = window.RAAT_BASE.products.filter((p) => p.page).map((p) => p.id);
    const items = (pairs) => pairs.map(([i, q]) => ({ p: store.get(ids[i % ids.length]), q })).filter((x) => x.p);
    const sum = (it) => it.reduce((n, x) => n + x.p.price * x.q, 0); const names = (it) => it.map((x) => `${x.q}× ${x.p.name}`).join(', ');
    const person = (n) => ({ name: 'Cliente Exemplo ' + n, email: `cliente${n}@exemplo.com`, phone: `(00) 00000-000${n}`, wa: '550000000000' + n });
    const carts = [[1, 'há 2 horas', [[0, 1], [4, 1]]], [2, 'ontem', [[3, 1]]], [3, 'há 3 dias', [[1, 2]]]].map(([n, when, pairs]) => ({ c: person(n), when, it: items(pairs) })).filter((x) => x.it.length);
    const orders = [['EX-1004', 4, 'Aguardando pagamento', 'wait', [[2, 1]]], ['EX-1003', 5, 'Pago', 'ok', [[0, 1], [5, 1]]], ['EX-1002', 1, 'Enviado', 'ok', [[4, 2]]], ['EX-1001', 2, 'Entregue', 'done', [[3, 1], [1, 1]]]].map(([code, n, status, kind, pairs]) => ({ code, c: person(n), status, kind, it: items(pairs) })).filter((x) => x.it.length);
    const total = (list) => list.reduce((n, x) => n + sum(x.it), 0);
    $('[data-crm-kpis]').innerHTML = [['Carrinhos abandonados', carts.length, brl(total(carts)) + ' parados'], ['Pedidos', orders.length, brl(total(orders)) + ' no total'], ['Clientes', 5, 'cadastro de exemplo']].map(([l, v, f]) => `<div class="kpi"><p class="kpi-l">${l}</p><p class="kpi-v">${v}</p><p class="kpi-f">${f}</p></div>`).join('');
    $('[data-crm-carts]').innerHTML = carts.map((x) => { const text = `Olá, ${x.c.name}! Vimos que você deixou na sacola da RAAT: ${names(x.it)}. Posso ajudar a finalizar a compra?`; return `<div class="lrow"><div class="thumbs">${x.it.slice(0, 2).map((i) => `<img src="${imgOf(i.p)}" alt="" width="96" height="128" loading="lazy">`).join('')}</div><div class="l-main"><b>${x.c.name}</b><span>${esc(names(x.it))}</span><span class="l-meta">${x.when} · ${x.c.phone}</span></div><b class="l-val">${brl(sum(x.it))}</b><a class="b b-wa" href="https://wa.me/${x.c.wa}?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">Chamar no WhatsApp</a></div>`; }).join('');
    $('[data-crm-orders]').innerHTML = orders.map((x) => `<div class="lrow lrow-s"><div class="l-main"><b>${x.code} · ${x.c.name}</b><span>${esc(names(x.it))}</span></div><div class="l-side"><b class="l-val">${brl(sum(x.it))}</b><i class="tag tag-${x.kind}">${x.status}</i></div></div>`).join('');
    $('[data-crm-clients]').innerHTML = [1, 2, 3, 4, 5].map(person).map((c) => { const mine = orders.filter((o) => o.c.name === c.name); return `<div class="lrow lrow-s"><span class="avatar" aria-hidden="true">${c.name.slice(-1)}</span><div class="l-main"><b>${c.name}</b><span>${c.email} · ${c.phone}</span></div><div class="l-side"><b class="l-val">${brl(total(mine))}</b><span class="l-meta">${mine.length} pedido${mine.length === 1 ? '' : 's'}</span></div></div>`; }).join('');
  }

  /* ---------- Restaurar ---------- */
  $('[data-reset]').addEventListener('click', () => { const b = $('[data-reset]'); const m = $('[data-reset-msg]'); if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Confirmar: restaurar tudo'; m.textContent = 'Clique de novo para apagar as alterações feitas no painel neste navegador.'; return; } store.reset(); selected.clear(); b.dataset.sure = ''; b.textContent = 'Restaurar dados da demo'; m.textContent = 'Dados restaurados: catálogo, frete e cupons voltaram ao original.'; });

  const start = location.hash.slice(1); openTab(TITLES[start] ? start : 'produtos');
})();
