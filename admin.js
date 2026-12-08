/* RAAT · demo. Painel: produtos, frete, cupons, CRM de exemplo e conversa.
   Tudo acontece no navegador (store.js). Este arquivo não faz requisições de rede e não guarda dado pessoal. */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const { store, brl, sections } = window.RAAT;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const imgOf = (p) => p.img || 'img/t' + p.id + '.webp';
  const cents = (s) => { s = String(s).replace(/[^\d.,]/g, ''); if (!s) return null; if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); const n = Math.round(parseFloat(s) * 100); return Number.isFinite(n) && n >= 0 ? n : null; };
  const num = (c) => (c / 100).toFixed(2).replace('.', ',');
  const shopLink = (p) => (p.page ? p.page : 'todos.html');

  /* ---------- Ferramentas: as mesmas que a IA receberia na versão real ---------- */
  const FIELD = { name: 'nome', price: 'preço', regular: 'preço cheio', stock: 'estoque', active: 'situação', sizes: 'tamanhos', cats: 'categoria', img: 'foto' };
  const show = (k, v) => (k === 'price' || k === 'regular' ? brl(v) : k === 'active' ? (v ? 'no ar' : 'fora do ar') : k === 'stock' ? (v == null ? 'não controlado' : String(v)) : Array.isArray(v) ? (v.join(', ') || 'nenhum') : k === 'img' ? 'nova foto' : String(v));
  const tools = {
    update_product: {
      describe: ({ id, patch }) => { const p = store.get(id); if (!p) return 'Produto não encontrado.'; const parts = Object.keys(patch).filter((k) => FIELD[k]).map((k) => (k === 'active' ? (patch.active ? 'colocar no ar' : 'tirar do ar') : k === 'img' ? 'trocar a foto' : `mudar ${FIELD[k]} de ${show(k, p[k])} para ${show(k, patch[k])}`)); return `${p.name}: ${parts.join('; ')}.`; },
      run: ({ id, patch }) => { const p = store.update(id, patch); return { text: 'Feito. Já vale na loja da demo.', href: shopLink(p) }; },
    },
    remove_product: { describe: ({ id }) => { const p = store.get(id); return p ? `Remover o produto ${p.name} da loja da demo.` : 'Produto não encontrado.'; }, run: ({ id }) => { store.remove(id); return { text: 'Produto removido da loja da demo.', href: 'todos.html' }; } },
    add_product: { describe: ({ name, price }) => `Criar o produto "${name}" por ${brl(price)}, no ar, sem foto e sem categoria (edite depois na aba Produtos).`, run: ({ name, price }) => { const p = store.add({ name, price, regular: price }); return { text: 'Produto criado.', href: p.page }; } },
    set_shipping: {
      describe: (a) => [('freeShippingMin' in a) ? (a.freeShippingMin == null ? 'Tirar a regra de frete grátis.' : `Frete grátis para compras acima de ${brl(a.freeShippingMin)}.`) : '', ('shippingValue' in a) ? (a.shippingValue == null ? 'Frete volta a ser "calculado pelo CEP".' : `Frete com valor fixo de ${brl(a.shippingValue)}.`) : ''].filter(Boolean).join(' '),
      run: (a) => { store.setSettings(a); return { text: 'Regra de frete salva. Já vale na sacola e no checkout da demo.', href: 'carrinho.html' }; },
    },
    add_coupon: { describe: ({ code, type, value }) => `Criar o cupom ${code}: ${type === 'pct' ? value + '% de desconto' : brl(value) + ' de desconto'}.`, run: (c) => { const list = store.settings().coupons.filter((x) => x.code !== c.code); list.push({ code: c.code, type: c.type, value: c.value }); store.setSettings({ coupons: list }); return { text: `Cupom ${c.code} criado. Teste na sacola da demo.`, href: 'carrinho.html' }; } },
    remove_coupon: { describe: ({ code }) => (store.settings().coupons.some((c) => c.code === code) ? `Remover o cupom ${code}.` : `Não existe cupom ${code} no painel.`), run: ({ code }) => { store.setSettings({ coupons: store.settings().coupons.filter((c) => c.code !== code) }); return { text: 'Cupom removido.' }; } },
    list_products: {
      readOnly: true,
      run: ({ filter, q }) => {
        const all = store.all(); const s = store.settings(); let list = null; let title = '';
        if (filter === 'frete') return { text: `Frete grátis: ${s.freeShippingMin == null ? 'sem regra definida' : 'acima de ' + brl(s.freeShippingMin)}. Valor do frete: ${s.shippingValue == null ? 'calculado pelo CEP' : brl(s.shippingValue)}.` };
        if (filter === 'cupons') return { text: s.coupons.length ? 'Cupons: ' + s.coupons.map((c) => `${c.code} (${c.type === 'pct' ? c.value + '%' : brl(c.value)})`).join(', ') + '.' : 'Nenhum cupom criado no painel.' };
        if (filter === 'contagem') return { text: `${all.length} produtos no painel, ${all.filter((p) => p.active).length} no ar.` };
        if (filter === 'sem_estoque') { list = all.filter((p) => p.stock === 0); title = list.length ? 'Sem estoque:' : 'Nenhum produto está com estoque zerado. O site da RAAT não informa quantidades; o estoque aqui só aparece depois que você define no painel.'; }
        if (filter === 'inativos') { list = all.filter((p) => !p.active); title = list.length ? 'Fora do ar:' : 'Nenhum produto está fora do ar.'; }
        if (filter === 'promocao') { list = all.filter((p) => p.regular > p.price); title = list.length ? `Em promoção (${list.length}):` : 'Nenhum produto em promoção.'; }
        if (filter === 'busca') { const r = window.RAAT_ASSISTANT.find ? window.RAAT_ASSISTANT.find(q, all) : all.filter((p) => p.name.toLowerCase().includes(String(q).toLowerCase())); list = r; title = r.length ? `Encontrei ${r.length}:` : `Não achei produto com "${q}".`; }
        return { text: title, list: (list || []).slice(0, 12).map((p) => ({ id: p.id, label: `${p.name} · ${brl(p.price)}${p.active ? '' : ' · fora do ar'}${p.stock === 0 ? ' · esgotado' : ''}` })), more: Math.max(0, (list || []).length - 12) };
      },
    },
  };

  /* ---------- Abas ---------- */
  const tabs = $$('[data-tab]'); const panes = $$('[data-pane]');
  const openTab = (name) => { tabs.forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.tab === name))); panes.forEach((p) => { p.hidden = p.dataset.pane !== name; }); if (name === 'produtos') drawProducts(); if (name === 'frete') drawShipping(); if (name === 'crm') drawCrm(); };
  tabs.forEach((t) => t.addEventListener('click', () => { openTab(t.dataset.tab); history.replaceState(null, '', '#' + t.dataset.tab); }));

  /* ---------- Produtos ---------- */
  const plist = $('[data-plist]'); const search = $('[data-psearch]');
  const row = (p) => `<div class="prow${p.active ? '' : ' is-off'}" data-id="${p.id}"><img src="${imgOf(p)}" alt="" width="96" height="128" loading="lazy"><div class="prow-body"><b>${esc(p.name)}</b><span>${p.regular > p.price ? `<s>${brl(p.regular)}</s> ` : ''}${brl(p.price)}</span><span class="prow-tags">${p.active ? '' : '<i>Fora do ar</i>'}${p.stock === 0 ? '<i>Esgotado</i>' : (p.stock != null ? `<i>Estoque ${p.stock}</i>` : '')}${p.added ? '<i>Criado no painel</i>' : ''}</span></div><div class="prow-act"><button type="button" class="btn-line" data-edit-id="${p.id}">Editar</button><button type="button" class="link" data-toggle="${p.id}">${p.active ? 'Tirar do ar' : 'Colocar no ar'}</button></div></div>`;
  function drawProducts() { const q = search.value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); const list = store.all().filter((p) => !q || p.name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q)); $('[data-pcount]').textContent = list.length; plist.innerHTML = list.map(row).join('') || '<p class="hint">Nenhum produto encontrado.</p>'; }
  search.addEventListener('input', drawProducts);
  plist.addEventListener('click', (e) => { const t = e.target.closest('[data-toggle]'); if (t) { const p = store.get(t.dataset.toggle); store.update(p.id, { active: !p.active }); drawProducts(); return; } const b = e.target.closest('[data-edit-id]'); if (b) openEdit(+b.dataset.editId); });

  /* Editor */
  const dlg = $('[data-edit]'); const E = (k) => $(`[data-e="${k}"]`, dlg); let editing = null; let newImg = null;
  const catOptions = () => [['', 'Sem categoria']].concat(sections.flatMap((s) => [[s.cat, s.label]].concat(s.subs.map(([k, l]) => [s.cat + ' ' + k, s.label + ' › ' + l]))));
  function openEdit(id) {
    editing = id; newImg = null; const p = id ? store.get(id) : { name: '', price: 0, regular: 0, sizes: [], stock: null, active: true, cats: [], img: 'img/logo-escuro.png' };
    $('[data-edit-title]').textContent = id ? 'Editar produto' : 'Adicionar produto'; $('[data-edit-msg]').textContent = ''; $('[data-edit-rm]').hidden = !id;
    E('name').value = p.name; E('regular').value = p.regular ? num(p.regular) : ''; E('promo').value = p.regular > p.price ? num(p.price) : '';
    const opts = catOptions(); const cur = opts.filter(([v]) => v && v.split(' ').every((c) => p.cats.includes(c))).sort((a, b) => b[0].length - a[0].length)[0];
    E('cat').innerHTML = opts.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join(''); E('cat').value = cur ? cur[0] : ''; E('cat').dataset.was = E('cat').value;
    E('sizes').value = p.sizes.join(', '); E('sizes').dataset.was = E('sizes').value; E('stock').value = p.stock == null ? '' : p.stock; E('active').checked = p.active; E('photo').value = '';
    $('[data-e-img]', dlg).src = imgOf(p);
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  const closeEdit = () => { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); };
  $('[data-padd]').addEventListener('click', () => openEdit(null));
  $('[data-edit-close]').addEventListener('click', closeEdit);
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
  $('[data-edit-rm]').addEventListener('click', () => { const msg = $('[data-edit-msg]'); const b = $('[data-edit-rm]'); if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Confirmar remoção'; msg.textContent = 'Clique de novo para remover. Dá para desfazer em "Restaurar dados da demo".'; return; } store.remove(editing); closeEdit(); drawProducts(); });
  dlg.addEventListener('close', () => { const b = $('[data-edit-rm]'); b.dataset.sure = ''; b.textContent = 'Remover produto'; });

  /* ---------- Frete e cupons ---------- */
  function drawShipping() {
    const s = store.settings(); $('[data-ship-min]').value = s.freeShippingMin == null ? '' : num(s.freeShippingMin); $('[data-ship-val]').value = s.shippingValue == null ? '' : num(s.shippingValue);
    $('[data-coupons]').innerHTML = s.coupons.map((c) => `<div class="prow prow-slim"><div class="prow-body"><b>${esc(c.code)}</b><span>${c.type === 'pct' ? c.value + '% de desconto' : brl(c.value) + ' de desconto'}</span></div><div class="prow-act"><button type="button" class="link" data-cp-rm="${esc(c.code)}">Remover</button></div></div>`).join('') || '<p class="hint">Nenhum cupom criado.</p>';
  }
  $('[data-ship-save]').addEventListener('click', () => { store.setSettings({ freeShippingMin: cents($('[data-ship-min]').value), shippingValue: cents($('[data-ship-val]').value) }); drawShipping(); $('[data-ship-msg]').innerHTML = 'Frete salvo. <a href="carrinho.html">Ver na sacola</a>'; });
  $('[data-cp-add]').addEventListener('click', () => {
    const code = $('[data-cp-code]').value.trim().toUpperCase().replace(/[^A-Z0-9-]/g, ''); const type = $('[data-cp-type]').value; const raw = $('[data-cp-val]').value; const msg = $('[data-cp-msg]');
    const value = type === 'pct' ? parseFloat(raw.replace(',', '.')) : cents(raw);
    if (code.length < 3) { msg.textContent = 'O código precisa de pelo menos 3 letras ou números.'; return; } if (!(value > 0) || (type === 'pct' && value > 100)) { msg.textContent = 'Informe um valor de desconto válido.'; return; }
    tools.add_coupon.run({ code, type, value }); $('[data-cp-code]').value = ''; $('[data-cp-val]').value = ''; msg.innerHTML = `Cupom ${esc(code)} criado. <a href="carrinho.html">Testar na sacola</a>`; drawShipping();
  });
  $('[data-coupons]').addEventListener('click', (e) => { const b = e.target.closest('[data-cp-rm]'); if (b) { tools.remove_coupon.run({ code: b.dataset.cpRm }); drawShipping(); } });

  /* ---------- CRM de exemplo: pessoas fictícias, produtos do catálogo ---------- */
  function drawCrm() {
    const P = (id) => store.get(id); const ids = (window.RAAT_BASE.products.filter((p) => p.page).map((p) => p.id));
    const items = (pairs) => pairs.map(([i, q]) => ({ p: P(ids[i % ids.length]), q })).filter((x) => x.p);
    const sum = (it) => it.reduce((n, x) => n + x.p.price * x.q, 0); const names = (it) => it.map((x) => `${x.q}× ${x.p.name}`).join(', ');
    const person = (n) => ({ name: 'Cliente Exemplo ' + n, email: `cliente${n}@exemplo.com`, phone: `(00) 00000-000${n}`, wa: '550000000000' + n });
    const carts = [[1, 'há 2 horas', [[0, 1], [4, 1]]], [2, 'ontem', [[3, 1]]], [3, 'há 3 dias', [[1, 2]]]].map(([n, when, pairs]) => ({ c: person(n), when, it: items(pairs) })).filter((x) => x.it.length);
    const orders = [['EX-1004', 4, 'Aguardando pagamento', [[2, 1]]], ['EX-1003', 5, 'Pago', [[0, 1], [5, 1]]], ['EX-1002', 1, 'Enviado', [[4, 2]]], ['EX-1001', 2, 'Entregue', [[3, 1], [1, 1]]]].map(([code, n, status, pairs]) => ({ code, c: person(n), status, it: items(pairs) })).filter((x) => x.it.length);
    $('[data-crm-carts]').innerHTML = carts.map((x) => { const text = `Olá, ${x.c.name}! Vimos que você deixou na sacola da RAAT: ${names(x.it)}. Posso ajudar a finalizar a compra?`; return `<div class="prow prow-slim"><div class="prow-body"><b>${x.c.name}</b><span>${esc(names(x.it))}</span><span class="prow-tags"><i>${x.when}</i><i>${brl(sum(x.it))}</i><i>${x.c.phone}</i></span></div><div class="prow-act"><a class="btn-line" href="https://wa.me/${x.c.wa}?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">WhatsApp</a></div></div>`; }).join('');
    $('[data-crm-orders]').innerHTML = orders.map((x) => `<div class="prow prow-slim"><div class="prow-body"><b>Pedido ${x.code} · ${x.status}</b><span>${esc(names(x.it))}</span><span class="prow-tags"><i>${x.c.name}</i><i>${brl(sum(x.it))}</i></span></div></div>`).join('');
    $('[data-crm-clients]').innerHTML = [1, 2, 3, 4, 5].map(person).map((c) => { const mine = orders.filter((o) => o.c.name === c.name); return `<div class="prow prow-slim"><div class="prow-body"><b>${c.name}</b><span>${c.email} · ${c.phone}</span><span class="prow-tags"><i>${mine.length} pedido${mine.length === 1 ? '' : 's'}</i><i>${brl(mine.reduce((n, o) => n + sum(o.it), 0))}</i></span></div></div>`; }).join('');
  }

  /* ---------- Conversa ---------- */
  const log = $('[data-chat-log]'); const input = $('[data-chat-in]'); const A = window.RAAT_ASSISTANT;
  const bubble = (who, html) => { const d = document.createElement('div'); d.className = 'msg msg-' + who; d.innerHTML = html; log.appendChild(d); d.scrollIntoView({ block: 'nearest' }); return d; };
  const done = (r) => esc(r.text) + (r.href ? ` <a href="${r.href}">Ver na loja</a>` : '');
  function propose(calls) {
    const unknown = calls.find((c) => !tools[c.tool]); if (unknown) { bubble('bot', 'Não sei executar esse pedido nesta demonstração.'); return; }
    if (calls.every((c) => tools[c.tool].readOnly)) { calls.forEach((c) => { const r = tools[c.tool].run(c.args); bubble('bot', `<p><span class="msg-k">Entendi: consulta.</span> ${esc(r.text)}</p>` + (r.list && r.list.length ? `<ul>${r.list.map((x) => `<li>${esc(x.label)}</li>`).join('')}</ul>` + (r.more ? `<p>e mais ${r.more}.</p>` : '') : '')); }); return; }
    const b = bubble('bot', `<p class="msg-k">Entendi:</p><ul>${calls.map((c) => `<li>${esc(tools[c.tool].describe(c.args))}</li>`).join('')}</ul><div class="msg-act"><button type="button" class="btn" data-yes>Aplicar</button><button type="button" class="link" data-no>Cancelar</button></div>`);
    $('[data-yes]', b).addEventListener('click', () => { const out = calls.map((c) => tools[c.tool].run(c.args)); $('.msg-act', b).remove(); bubble('bot', out.map(done).join('<br>')); });
    $('[data-no]', b).addEventListener('click', () => { $('.msg-act', b).remove(); bubble('bot', 'Cancelado. Nada foi alterado.'); });
  }
  async function send(text) {
    text = String(text).trim(); if (!text) return; input.value = ''; bubble('me', esc(text));
    let r; try { r = await A.interpret(text, { products: store.all(), settings: store.settings() }); } catch { r = { say: 'Não consegui interpretar agora. Tente de novo.' }; }
    if (r.say) bubble('bot', esc(r.say));
    if (r.choose) { const b = bubble('bot', `<p>${esc(r.choose.question)}</p><div class="msg-opts">${r.choose.options.map((o, i) => `<button type="button" class="btn-line" data-opt="${i}">${esc(o.label)}</button>`).join('')}</div>`); b.addEventListener('click', (e) => { const o = e.target.closest('[data-opt]'); if (!o) return; const pick = r.choose.options[+o.dataset.opt]; $('.msg-opts', b).remove(); bubble('me', esc(pick.label)); propose(pick.calls); }); }
    if (r.calls) propose(r.calls);
  }
  $('[data-chat-send]').addEventListener('click', () => send(input.value));
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(input.value); });
  $('[data-chips]').innerHTML = (A.examples || []).map((x) => `<button type="button" data-say="${esc(x)}">${esc(x)}</button>`).join('');
  $('[data-chips]').addEventListener('click', (e) => { const b = e.target.closest('[data-say]'); if (b) send(b.dataset.say); });
  bubble('bot', 'Olá. Diga o que você quer mudar na loja da demo. Eu mostro o que entendi e só aplico depois que você confirmar. Escreva "ajuda" para ver os comandos.');

  /* ---------- Restaurar ---------- */
  $('[data-reset]').addEventListener('click', () => { const b = $('[data-reset]'); const m = $('[data-reset-msg]'); if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Confirmar: restaurar tudo'; m.textContent = 'Clique de novo para apagar as alterações feitas no painel neste navegador.'; return; } store.reset(); b.dataset.sure = ''; b.textContent = 'Restaurar dados da demo'; m.textContent = 'Dados restaurados: catálogo, frete e cupons voltaram ao original.'; drawProducts(); drawShipping(); });

  const start = location.hash.slice(1); openTab(tabs.some((t) => t.dataset.tab === start) ? start : 'conversa');
})();
