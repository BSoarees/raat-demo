/* RAAT · demo. MÓDULO DE CONVERSA (versão local, sem IA e sem rede).
   Contrato único usado pelo painel:
     RAAT_ASSISTANT.interpret(texto, { products, settings }) -> Promise<resposta>
     resposta = { say }                                   só texto
              | { calls: [{ tool, args }] }               chamadas de ferramenta (o painel descreve, pede confirmação e aplica)
              | { choose: { question, options: [{ label, calls }] } }   pede para escolher entre produtos parecidos
   As ferramentas (update_product, remove_product, add_product, set_shipping, add_coupon, remove_coupon, list_products)
   são definidas em admin.js. Na versão real, basta trocar ESTE arquivo por um módulo que envia o texto ao servidor,
   onde a Claude API receberia as mesmas ferramentas e devolveria as mesmas chamadas (arquitetura proposta, ainda não construída).
   A chave ficaria no servidor, nunca aqui. */
(() => {
  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[?!.]+$/g, '').replace(/\s+/g, ' ').trim();
  const M = '(?:r\\$ ?)?(\\d{1,3}(?:\\.\\d{3})+(?:,\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)(?: reais)?';
  const cents = (s) => { s = String(s); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); return Math.round(parseFloat(s) * 100); };
  const STOP = new Set(['o', 'a', 'os', 'as', 'de', 'da', 'do', 'das', 'dos', 'um', 'uma', 'produto', 'produtos', 'raat', 'para', 'pra', 'e', 'com', 'em', 'no', 'na']);
  const stem = (t) => (t.length > 3 ? t.replace(/s$/, '').replace(/[aoe]$/, '') : t);
  const toks = (s) => norm(s).split(/[^a-z0-9]+/).filter((t) => t && !STOP.has(t)).map(stem);
  const find = (q, products) => {
    const want = toks(q); if (!want.length) return [];
    const exact = products.filter((p) => norm(p.name) === norm(q)); if (exact.length) return exact;
    return products.filter((p) => { const have = toks(p.name); return want.every((w) => have.some((h) => h === w || (w.length >= 3 && h.startsWith(w)))); });
  };
  // Resolve o produto citado; se houver mais de um parecido, devolve a pergunta de escolha.
  const withProduct = (q, products, make) => {
    const hits = find(q, products);
    if (!hits.length) return { say: `Não achei nenhum produto com "${q.trim()}". Tente outro nome ou veja a lista na aba Produtos.` };
    if (hits.length === 1) return { calls: make(hits[0]) };
    const top = hits.slice().sort((a, b) => (b.page ? 1 : 0) - (a.page ? 1 : 0)).slice(0, 8);
    return { choose: { question: `Achei ${hits.length} produtos parecidos com "${q.trim()}". Qual deles?` + (hits.length > 8 ? ' (mostrando 8)' : ''), options: top.map((p) => ({ label: p.name, calls: make(p) })) } };
  };
  const HELP = 'Entendo pedidos como: "muda o preço da camisa branca para 189,90" · "preço promocional da calça RT6 para 279,90" · "tira a promoção da calça RT6" · "tira o boné preto do ar" · "coloca o boné preto no ar" · "estoque da polo verde para 12" · "zera o estoque da jaqueta" · "renomeia a polo verde para Polo Verde Clara" · "adiciona o produto Cinto de couro por 149,90" · "remove o produto cinto de couro" · "frete grátis acima de 299" · "frete fixo de 19,90" · "tira o frete grátis" · "cria cupom EXEMPLO10 de 10%" · "remove o cupom EXEMPLO10" · "quais produtos estão sem estoque?" · "quais estão fora do ar?" · "quais estão em promoção?" · "qual o preço da camisa branca?" · "busca boné".';

  async function interpret(raw, { products, settings }) {
    const t = norm(raw); let m;
    if (!t) return { say: 'Escreva um pedido. ' + HELP };
    if (/^(ajuda|comandos|oi|ola|o que voce (sabe|faz|entende))/.test(t)) return { say: HELP };

    /* Frete */
    if (/\bfrete\b/.test(t)) {
      if (/(tira|tirar|remov|desativ|cancel|sem)\w* (o )?frete gratis/.test(t)) return { calls: [{ tool: 'set_shipping', args: { freeShippingMin: null } }] };
      if ((m = t.match(new RegExp('frete gratis\\D*' + M)))) return { calls: [{ tool: 'set_shipping', args: { freeShippingMin: cents(m[1]) } }] };
      if (/(pelo cep|calculado)/.test(t)) return { calls: [{ tool: 'set_shipping', args: { shippingValue: null } }] };
      if (!/gratis/.test(t) && (m = t.match(new RegExp('frete\\D*' + M)))) return { calls: [{ tool: 'set_shipping', args: { shippingValue: cents(m[1]) } }] };
      return { calls: [{ tool: 'list_products', args: { filter: 'frete' } }] };
    }
    /* Cupons */
    if (/\bcupo(m|ns)\b/.test(t)) {
      if ((m = t.match(/(?:remov|exclu|apag|tira|cancel)\w* (?:o )?cupom ([a-z0-9-]+)/))) return { calls: [{ tool: 'remove_coupon', args: { code: m[1].toUpperCase() } }] };
      if ((m = t.match(/cupom (?:novo |chamado |de nome )?([a-z0-9-]{3,}) .*?(\d+(?:[.,]\d{1,2})?) ?(%|por cento)?/)) && !['de', 'com', 'para'].includes(m[1])) return { calls: [{ tool: 'add_coupon', args: { code: m[1].toUpperCase(), type: m[3] ? 'pct' : 'fix', value: m[3] ? parseFloat(m[2].replace(',', '.')) : cents(m[2]) } }] };
      if (/^(quais|lista|mostra|tem)/.test(t)) return { calls: [{ tool: 'list_products', args: { filter: 'cupons' } }] };
      return { say: 'Para criar um cupom, diga o código e o desconto. Ex.: "cria cupom EXEMPLO10 de 10%" ou "cria cupom EXEMPLO20 de 20 reais".' };
    }
    /* Consultas */
    if (/^(quais|quantos|quantas|lista|listar|mostra|mostrar|tem|qual|busca|buscar|procura|procurar)\b/.test(t)) {
      if (/sem estoque|esgotad|zerad/.test(t)) return { calls: [{ tool: 'list_products', args: { filter: 'sem_estoque' } }] };
      if (/fora do ar|inativ|desativad|escondid|pausad/.test(t)) return { calls: [{ tool: 'list_products', args: { filter: 'inativos' } }] };
      if (/promoc|desconto|oferta/.test(t)) return { calls: [{ tool: 'list_products', args: { filter: 'promocao' } }] };
      if (/^quant[oa]s produtos/.test(t)) return { calls: [{ tool: 'list_products', args: { filter: 'contagem' } }] };
      if ((m = t.match(/^qual (?:e )?(?:o )?(?:preco|valor) d[aeo]s? (.+)/))) return { calls: [{ tool: 'list_products', args: { filter: 'busca', q: m[1] } }] };
      if ((m = t.match(/^(?:busca|buscar|procura|procurar|mostra|mostrar|lista|listar)r? (?:os |as |o |a )?(.+)/))) return { calls: [{ tool: 'list_products', args: { filter: 'busca', q: m[1] } }] };
    }
    /* Novo produto */
    if ((m = t.match(new RegExp('^(?:adiciona|adicionar|cria|criar|cadastra|cadastrar)\\w* (?:o |um |uma )?(?:novo )?(?:produto )?(.+?) (?:por|a|de|com preco de|custando) ' + M + '$')))) {
      // o nome sai do texto original, para manter maiúsculas e acentos
      const words = String(raw).trim().split(/\s+/); const n = m[1].split(' ').length; const first = norm(raw).split(' ').indexOf(m[1].split(' ')[0]);
      const name = words.length === norm(raw).split(' ').length && first >= 0 ? words.slice(first, first + n).join(' ') : m[1];
      return { calls: [{ tool: 'add_product', args: { name, price: cents(m[2]) } }] };
    }
    /* Remover */
    if ((m = t.match(/^(?:remov|exclu|apag|delet)\w* (?:o |a )?(?:produto )?(.+)/))) return withProduct(m[1], products, (p) => [{ tool: 'remove_product', args: { id: p.id } }]);
    /* Fora do ar / no ar */
    if ((m = t.match(/(?:tira|tirar|retira|retirar) (.+?) do ar$/)) || (m = t.match(/^(?:desativ|escond|ocult|paus)\w* (.+)/))) return withProduct(m[1], products, (p) => [{ tool: 'update_product', args: { id: p.id, patch: { active: false } } }]);
    if ((m = t.match(/(?:coloca|colocar|poe|bota|volta|voltar|devolve) (.+?) (?:no|pro|para o|ao) ar$/)) || (m = t.match(/^(?:ativ|reativ|public)\w* (.+)/))) return withProduct(m[1], products, (p) => [{ tool: 'update_product', args: { id: p.id, patch: { active: true } } }]);
    /* Estoque */
    if ((m = t.match(/zera\w* (?:o )?estoque d[aeo]s? (.+)/))) return withProduct(m[1], products, (p) => [{ tool: 'update_product', args: { id: p.id, patch: { stock: 0 } } }]);
    if ((m = t.match(/estoque d[aeo]s? (.+?) (?:para|pra|em|e|=|:) ?(\d+)/))) { const n = +m[2]; return withProduct(m[1], products, (p) => [{ tool: 'update_product', args: { id: p.id, patch: { stock: n } } }]); }
    if ((m = t.match(/^(.+?) (?:esgotou|acabou|esta esgotad[oa])$/))) return withProduct(m[1], products, (p) => [{ tool: 'update_product', args: { id: p.id, patch: { stock: 0 } } }]);
    /* Promoção */
    if ((m = t.match(/(?:tira|tirar|remov\w*|acaba\w*|encerra\w*) (?:a )?(?:promocao|desconto|oferta) d[aeo]s? (.+)/))) return withProduct(m[1], products, (p) => [{ tool: 'update_product', args: { id: p.id, patch: { price: p.regular } } }]);
    if ((m = t.match(new RegExp('(?:preco promocional|promocao|oferta) d[aeo]s? (.+?) (?:para|pra|por|em|a) ' + M)))) { const v = cents(m[2]); return withProduct(m[1], products, (p) => [{ tool: 'update_product', args: { id: p.id, patch: v < p.regular ? { price: v } : { price: v, regular: v } } }]); }
    /* Nome */
    if ((m = t.match(/(?:renomei\w*|(?:muda|mudar|altera|alterar|troca|trocar) o nome d[aeo]s?) (?:o |a )?(.+?) para (.+)/))) { const i = String(raw).toLowerCase().lastIndexOf(' para '); const name = i > 0 ? String(raw).slice(i + 6).trim().replace(/[?!.]+$/, '') : m[2]; return withProduct(m[1], products, (p) => [{ tool: 'update_product', args: { id: p.id, patch: { name } } }]); }
    /* Preço */
    if ((m = t.match(new RegExp('(?:preco|valor) d[aeo]s? (.+?) (?:para|pra|por|em|a) ' + M))) || (m = t.match(new RegExp('^(?:muda|mudar|altera|alterar|coloca|colocar|deixa|deixar|poe|bota) (?:o |a )?(.+?) (?:para|pra|por|em|a) ' + M + '$')))) {
      const v = cents(m[2]); return withProduct(m[1], products, (p) => [{ tool: 'update_product', args: { id: p.id, patch: p.regular < v || p.regular === p.price ? { price: v, regular: v } : { price: v } } }]);
    }
    return { say: 'Não entendi esse pedido. ' + HELP };
  }

  window.RAAT_ASSISTANT = { label: 'Interpretador local (demonstração)', interpret, find, examples: ['muda o preço da camisa branca para 189,90', 'tira o boné preto do ar', 'frete grátis acima de 299', 'quais produtos estão sem estoque?', 'cria cupom EXEMPLO10 de 10%', 'ajuda'] };
})();
