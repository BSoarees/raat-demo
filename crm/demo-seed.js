// Só na demonstração. Na primeira visita grava dados de EXEMPLO no navegador:
// pessoas fictícias (sobrenome "Exemplo", telefone com DDD 00, e-mail @exemplo.com),
// pedidos montados com produtos do catálogo da loja e uma equipe de exemplo.
// Não faz nenhuma requisição de rede.
(() => {
  const PREFIX = 'raat_crm_';
  const P = [{"id":10459,"name":"Calça jeans RAAT RT6","price":329.99,"sizes":["36","38","40","42","44","46","48","50","52","54"]},{"id":10205,"name":"CAMISA MADE IN ARENA Curta lisa Rosa","price":359.99,"sizes":["P","M","G","GG","XG"]},{"id":9899,"name":"Jaqueta Corta Vento Preto team RAAT","price":399.99,"sizes":["P","M","G","GG","XG"]},{"id":4248,"name":"Camisa Manga longa lisa branca RAAT","price":223.99,"sizes":["P","M","G","GG","XG"]},{"id":2199,"name":"Camisa polo verde RAAT masculina","price":179.99,"sizes":["P","M","G","GG","XGG"]}]; // [{ id, name, price (reais), sizes }] vindos do catálogo da loja no build
  try {
    if (localStorage.getItem(PREFIX + 'demo_seeded') || !P.length) return;
    const now = Date.now();
    const ago = (days, hours = 0) => new Date(now - days * 86400000 - hours * 3600000).toISOString();
    const day = (offset) => new Date(now + offset * 86400000).toISOString().slice(0, 10);
    const item = (index, qty, sizeIndex = 1) => { const p = P[index % P.length]; return { product_id: p.id, name: p.name, qty, unit_price: p.price, size: p.sizes.length ? p.sizes[Math.min(sizeIndex, p.sizes.length - 1)] : null }; };
    const month = String(new Date(now).getMonth() + 1).padStart(2, '0');
    const CAMPAIGN_A = 'Exemplo · Coleção country';
    const CAMPAIGN_B = 'Exemplo · Remarketing sacola';

    // [nome, etapa, origem, utm_source, campanha, cidade, tamanho, cadastrado há (dias), na etapa há (dias), aniversário, cadência feita]
    const people = [
      ['Ana Exemplo', 'Carrinho abandonado', 'Instagram (anúncio)', 'instagram', CAMPAIGN_A, 'Cidade Exemplo A', 'M', 1, 1, '1994-03-12', []],
      ['Bruno Exemplo', 'Carrinho abandonado', 'Google (busca)', 'google', null, 'Cidade Exemplo B', '42', 3, 3, '1988-07-30', ['C1']],
      ['Carla Exemplo', 'Carrinho abandonado', 'Instagram (anúncio)', 'instagram', CAMPAIGN_B, 'Cidade Exemplo A', 'P', 0, 0, `1996-${month}-21`, []],
      ['Diego Exemplo', 'Primeira compra', 'Instagram (anúncio)', 'instagram', CAMPAIGN_A, 'Cidade Exemplo C', 'G', 6, 5, '1990-11-02', ['P1']],
      ['Elisa Exemplo', 'Primeira compra', 'Loja (direto)', '', null, 'Cidade Exemplo B', 'M', 12, 11, '1999-01-17', ['P1']],
      ['Fábio Exemplo', 'Recompra', 'Facebook (anúncio)', 'facebook', CAMPAIGN_A, 'Cidade Exemplo D', '44', 70, 4, '1985-05-09', ['P1']],
      ['Gabi Exemplo', 'Recompra', 'Indicação', '', null, 'Cidade Exemplo A', 'P', 95, 20, '1992-09-25', ['P1', 'P2']],
      ['Hugo Exemplo', 'Cliente fiel', 'Evento ou rodeio', '', null, 'Cidade Exemplo C', 'GG', 240, 30, `1983-${month}-05`, []],
      ['Iara Exemplo', 'Cliente fiel', 'Instagram (perfil)', 'instagram', null, 'Cidade Exemplo E', 'M', 310, 60, '1991-02-14', ['N1']],
      ['João Exemplo', 'Inativo', 'Google (anúncio)', 'google', null, 'Cidade Exemplo B', '40', 400, 40, '1987-12-19', []],
    ];
    const customers = people.map(([name, stage, source, utm, campaign, city, size, since, inStage, birthday, done], i) => ({
      id: `ex-c${i + 1}`, name, contact_name: name, phone: `(00) 90000-00${String(i + 1).padStart(2, '0')}`, email: `cliente${i + 1}@exemplo.com`, cpf: '',
      stage, source, utm_source: utm, utm_campaign: campaign, city, size, birthday, notes: '', qualification: { cadencia: done },
      created_at: ago(since, i), updated_at: ago(inStage), stage_changed_at: ago(inStage, 2),
    }));

    // [cliente, status, há (dias), itens, cupom]
    const rows = [
      [1, 'Carrinho abandonado', 1, [item(0, 1, 2), item(4, 1)]], [2, 'Carrinho abandonado', 3, [item(1, 1, 3)]], [3, 'Carrinho abandonado', 0, [item(5, 2, 0)]],
      [4, 'Pago', 5, [item(2, 1, 2)]], [5, 'Enviado', 11, [item(3, 1), item(6, 1)], 'BEMVINDO10'],
      [6, 'Entregue', 68, [item(0, 1, 4)]], [6, 'Em separação', 4, [item(7, 2, 4)]],
      [7, 'Entregue', 90, [item(4, 1, 0)]], [7, 'Entregue', 20, [item(5, 1, 0), item(2, 1, 0)]],
      [8, 'Entregue', 230, [item(1, 1, 5)]], [8, 'Entregue', 120, [item(3, 2, 3)]], [8, 'Entregue', 30, [item(6, 1, 3), item(0, 1, 5)]], [8, 'Aguardando pagamento', 0, [item(7, 1, 3)]],
      [9, 'Entregue', 300, [item(2, 1)]], [9, 'Entregue', 150, [item(4, 2)]], [9, 'Entregue', 60, [item(5, 1)]],
      [10, 'Entregue', 390, [item(1, 1, 2)]], [10, 'Entregue', 180, [item(6, 1, 2)]], [10, 'Cancelado', 170, [item(3, 1, 2)]],
    ];
    let code = 1000;
    const PAID = ['Pago', 'Em separação', 'Enviado', 'Entregue'];
    const orders = rows.map(([c, status, days, items, coupon], i) => ({
      id: `ex-o${i + 1}`, code: status === 'Carrinho abandonado' ? null : `EX-${++code}`, customer_id: `ex-c${c}`, status, items, coupon: coupon || null, created_at: ago(days, i % 7),
    }));
    for (const c of customers) {
      const paid = orders.filter((o) => o.customer_id === c.id && PAID.includes(o.status));
      c.orders_count = paid.length;
      c.total_spent = Math.round(paid.reduce((t, o) => t + o.items.reduce((n, it) => n + it.qty * it.unit_price, 0), 0) * 100) / 100;
    }

    const users = [
      ['Dona Exemplo', 'dono@exemplo.com', 'admin'], ['Gerente Exemplo', 'gerente@exemplo.com', 'gestor'], ['Vendas Exemplo', 'vendas@exemplo.com', 'comercial'],
      ['Estoque Exemplo', 'estoque@exemplo.com', 'operacional'], ['Suporte Crxate (exemplo)', 'suporte@exemplo.com', 'suporte'],
    ].map(([name, email, role], i) => ({ id: `ex-u${i + 1}`, name, email, role, is_active: true, created_at: ago(200 - i * 10) }));

    const tasks = [
      ['Chamar quem deixou peças na sacola esta semana', 'ex-u3', day(0)], ['Fotografar a coleção nova', 'ex-u4', day(3)],
      ['Conferir estoque das calças jeans', 'ex-u4', day(-2)], ['Revisar cupom de primeira compra', 'ex-u2', day(5)],
    ].map(([title, assigned_to, due_date], i) => ({ id: `ex-t${i + 1}`, title, assigned_to, due_date, status: 'A fazer', priority: 'media', created_at: ago(6 - i) }));

    const ad_insights = [];
    for (let d = 0; d < 30; d++) {
      ad_insights.push({ date: day(-d), campaign_id: 'ex-a', campaign_name: CAMPAIGN_A, spend: 38 + (d % 5) * 4, impressions: 4200 + (d % 7) * 310, clicks: 96 + (d % 6) * 9, platform_leads: 0 });
      ad_insights.push({ date: day(-d), campaign_id: 'ex-b', campaign_name: CAMPAIGN_B, spend: 14 + (d % 4) * 2, impressions: 1500 + (d % 5) * 120, clicks: 41 + (d % 4) * 5, platform_leads: 0 });
    }

    const put = (key, value) => localStorage.setItem(PREFIX + key, JSON.stringify(value));
    put('leads', customers); put('orders', orders); put('users', users); put('tasks', tasks); put('ad_insights', ad_insights);
    localStorage.setItem(PREFIX + 'demo_seeded', '1');
  } catch { /* armazenamento bloqueado: o CRM abre vazio */ }
})();
