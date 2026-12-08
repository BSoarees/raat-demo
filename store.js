/* RAAT · demo. "Banco" da demonstração: catálogo base (catalog-data.js) + alterações feitas no painel,
   guardadas só no navegador de quem abre (localStorage). Nada é enviado a servidor algum. */
(() => {
  const BASE = window.RAAT_BASE || { products: [] };
  const KEY = 'raat-demo-admin';
  const blank = () => ({ edits: {}, added: [], removed: [], settings: {} });
  const DEFAULTS = { freeShippingMin: null, shippingValue: null, coupons: [] };
  let state = blank();
  try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && typeof v === 'object') state = Object.assign(blank(), v); } catch { /* sem armazenamento */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* vale só nesta página */ } };
  const shape = (p) => ({ stock: null, active: true, sizes: [], sizesAvailable: null, max: 5, cats: [], ...p });
  const all = () => [...state.added.map(shape), ...BASE.products.filter((p) => !state.removed.includes(p.id)).map((p) => shape({ ...p, ...(state.edits[p.id] || {}) }))];
  const get = (id) => all().find((p) => p.id === +id) || null;
  const update = (id, patch) => { id = +id; const a = state.added.find((p) => p.id === id); if (a) Object.assign(a, patch); else state.edits[id] = { ...(state.edits[id] || {}), ...patch }; save(); return get(id); };
  const add = (p) => { const id = Math.max(900000, ...state.added.map((x) => x.id)) + 1; const item = { id, name: 'Produto novo', price: 0, regular: 0, cats: [], img: 'img/logo-escuro.png', url: '', sizes: [], stock: null, active: true, max: 5, ...p, added: true, page: 'produto.html?id=' + id }; state.added.unshift(item); save(); return shape(item); };
  const remove = (id) => { id = +id; const n = state.added.length; state.added = state.added.filter((p) => p.id !== id); if (state.added.length === n && !state.removed.includes(id)) state.removed.push(id); delete state.edits[id]; save(); };
  const settings = () => ({ ...DEFAULTS, ...state.settings, coupons: (state.settings.coupons || []).slice() });
  const setSettings = (patch) => { state.settings = { ...state.settings, ...patch }; save(); return settings(); };
  const reset = () => { state = blank(); try { localStorage.removeItem(KEY); } catch { /* nada a limpar */ } };
  const changed = () => state.added.length > 0 || state.removed.length > 0 || Object.keys(state.edits).length > 0;
  const brl = (c) => 'R$ ' + (c / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  // Totais da sacola conforme as regras definidas no painel (sem regra, o envio fica "a calcular").
  const totals = (items, code) => {
    const s = settings(); const subtotal = items.reduce((n, i) => { const p = get(i.id); return n + (p ? p.price * i.qty : 0); }, 0);
    const c = code ? s.coupons.find((x) => x.code === String(code).toUpperCase()) : null;
    const discount = c ? Math.min(subtotal, c.type === 'pct' ? Math.round(subtotal * c.value / 100) : c.value) : 0;
    const base = subtotal - discount; const free = s.freeShippingMin != null && base >= s.freeShippingMin;
    const shipping = free ? 0 : s.shippingValue; // null = calculado pelo CEP na loja
    return { subtotal, coupon: c, discount, free, shipping, missing: s.freeShippingMin != null && !free ? s.freeShippingMin - base : 0, total: base + (shipping || 0), settings: s };
  };
  window.RAAT = { store: { all, get, update, add, remove, settings, setSettings, reset, changed, totals }, brl, sections: BASE.sections || [] };
})();
