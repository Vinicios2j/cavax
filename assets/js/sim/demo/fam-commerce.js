/* Simulador — famílias de tipos FUTUROS (loja express/premium, catálogo, agendamento, cardápio, imobiliário, cursos).
 * Tudo é sandbox: carrinho, checkout, agenda, sacola, favoritos e progresso existem só na memória da prévia.
 * Nenhum formulário de cartão, nenhuma chamada a pagamento, frete, e-mail, WhatsApp ou API externa.
 * Valores mostrados são "valores de exemplo" do conteúdo fictício — não são preços da CAVAX. */
(function () {
  'use strict';
  var X = window.CX, h = X.h, C = X.content, K = X.kit;
  var EX = 'valor de exemplo';

  function priceTag(c) { return h('p', { class: 'cx-price' }, h('strong', { text: X.money(c) }), h('span', { class: 'cx-fine', text: ' · ' + EX })); }
  function count(arr) { return arr.reduce(function (n, it) { return n + it.q; }, 0); }
  function total(arr) { return arr.reduce(function (n, it) { return n + it.q * it.p; }, 0); }
  function addTo(arr, item, label) { var f = arr.find(function (x) { return x.k === item.k; }); if (f) f.q++; else arr.push({ k: item.k, n: item.n, p: item.p, q: 1 }); X.toast((label || 'Adicionado') + ': ' + item.n + ' (simulação).'); X.render(); }
  function lines(arr, onChange) {
    if (!arr.length) return h('p', { class: 'cx-empty', role: 'status', text: 'Vazio por enquanto.' });
    return h('ul', { class: 'cx-lines' }, arr.map(function (it, i) {
      return h('li', {}, h('span', { class: 'cx-line-n', text: it.n }),
        h('span', { class: 'cx-qty' },
          X.btn('−', function () { it.q--; if (it.q <= 0) arr.splice(i, 1); onChange(); }, 'ghost small', { 'aria-label': 'Diminuir ' + it.n }),
          h('span', { 'aria-live': 'polite', text: String(it.q) }),
          X.btn('+', function () { it.q++; onChange(); }, 'ghost small', { 'aria-label': 'Aumentar ' + it.n })),
        h('span', { class: 'cx-line-p', text: X.money(it.p * it.q) }));
    }));
  }
  /** Checkout de demonstração: só resumo e escolha ilustrativa — sem campos de cartão ou dados de pagamento. */
  function checkout(ctx, arr, back, doneMsg) {
    if (!arr.length) return [X.section('checkout', 'Finalizar pedido', h('div', {}, h('p', { class: 'cx-empty', text: 'Seu carrinho está vazio.' }), X.link('Ver produtos', back, null, 'cx-btn primary')))];
    var pays = ['Pix', 'Cartão', 'Boleto'];
    var fs = h('fieldset', { class: 'cx-pay' }, h('legend', { text: 'Forma de pagamento (ilustrativa)' }), pays.map(function (p, i) { var id = 'pay' + i; return h('label', { for: id }, h('input', { type: 'radio', name: 'pay', id: id, value: p }), ' ' + p); }));
    return [X.section('checkout', 'Finalizar pedido', h('div', { class: 'cx-split' },
      h('div', {}, h('h3', { text: 'Resumo' }), lines(arr, X.render), h('p', { class: 'cx-total' }, 'Total de exemplo: ', h('strong', { text: X.money(total(arr)) }))),
      h('div', {}, fs, h('p', { class: 'cx-fine', text: 'Na versão final, o pagamento é feito por um provedor configurado com você. Esta prévia não pede nem guarda dados de pagamento.' }),
        X.btn('Concluir pedido (simulação)', function () { if (!fs.querySelector('input:checked')) { X.toast('Escolha uma forma de pagamento ilustrativa.'); return; } arr.splice(0); X.toast(doneMsg || X.SIM); X.go(back); }, 'primary'))), { kicker: 'Demonstração' })];
  }

  function products(b) { return b.seg.items.map(function (it, i) { return { k: 'p' + i, n: it[0], cat: b.seg.cats[it[1]], p: it[2], i: i }; }); }
  function productCard(ctx, p, o) {
    o = o || {};
    var fav = ctx.S.fav[p.k];
    return h('article', { class: 'cx-prod' },
      h('button', { class: 'cx-prod-img', type: 'button', 'aria-label': 'Ver ' + p.n, onclick: function () { X.go(o.page || 'produto', p.i); } }, X.img(ctx.brand, { seed: 70 + p.i, ratio: 1, label: p.n, mode: ctx.style === 'moderno' ? 'soft' : undefined })),
      h('p', { class: 'cx-kicker', text: p.cat }), h('h3', { text: p.n }), o.noPrice ? null : priceTag(p.p),
      h('div', { class: 'cx-prod-act' },
        o.noCart ? X.btn('Pedir orçamento', function () { X.go('contato', p.i); }, 'primary small') : X.btn('Adicionar', function () { addTo(ctx.S.cart, p, 'No carrinho'); }, 'primary small', { 'aria-label': 'Adicionar ' + p.n + ' ao carrinho' }),
        o.favs ? X.btn(fav ? '♥' : '♡', function () { if (fav) delete ctx.S.fav[p.k]; else ctx.S.fav[p.k] = 1; X.render(); }, 'ghost small', { 'aria-label': (fav ? 'Remover ' : 'Favoritar ') + p.n, 'aria-pressed': String(Boolean(fav)) }) : null));
  }
  function filters(ctx, cats, page) {
    var cur = typeof ctx.param === 'string' && ctx.param.indexOf('cat:') === 0 ? ctx.param.slice(4) : 'Todos';
    return { cur: cur, el: h('div', { class: 'cx-filters', role: 'group', 'aria-label': 'Filtrar por categoria' }, ['Todos'].concat(cats).map(function (c) { return X.btn(c, function () { X.go(page, 'cat:' + c); }, c === cur ? 'chip on' : 'chip', { 'aria-pressed': String(c === cur) }); })) };
  }

  // ------------------------------------------------------------------ LOJA (Express 6 páginas · Premium 9 páginas)
  X.families.loja = {
    pages: function (ctx) {
      var base = [{ id: 'inicio', label: 'Início' }, { id: 'produtos', label: 'Produtos' }, { id: 'produto', label: 'Produto', nav: false }, { id: 'carrinho', label: 'Carrinho' }, { id: 'checkout', label: 'Finalizar', nav: false }, { id: 'contato', label: 'Contato' }];
      if (ctx.type === 'loja-premium') base.splice(3, 0, { id: 'favoritos', label: 'Favoritos' }), base.push({ id: 'conta', label: 'Minha conta' }, { id: 'sobre', label: 'Sobre' });
      return base;
    },
    render: function (ctx) {
      var b = ctx.brand, S = ctx.S, prem = ctx.type === 'loja-premium', all = products(b);
      ctx.cta = { label: 'Carrinho (' + count(S.cart) + ')', onClick: function () { X.go('carrinho'); } };
      switch (ctx.page) {
        case 'inicio': return [
          K.hero(ctx, { scene: 'product', actions: [X.btn('Ver produtos', function () { X.go('produtos'); }, 'primary')] }),
          X.section('destaques', 'Destaques', h('div', { class: 'cx-prods' }, all.slice(0, 4).map(function (p) { return productCard(ctx, p, { favs: prem }); }))),
          X.section('categorias', 'Categorias', h('div', { class: 'cx-cat-row' }, b.seg.cats.map(function (c, i) { return h('button', { class: 'cx-cat', type: 'button', onclick: function () { X.go('produtos', 'cat:' + c); } }, X.img(b, { seed: 80 + i, ratio: 16 / 9, label: c }), h('span', { text: c })); })))];
        case 'produtos': {
          var f = filters(ctx, b.seg.cats, 'produtos');
          var sort = S.extra.sort || 'rel';
          var list = all.filter(function (p) { return f.cur === 'Todos' || p.cat === f.cur; });
          if (sort === 'asc') list.sort(function (a, c) { return a.p - c.p; });
          if (sort === 'desc') list.sort(function (a, c) { return c.p - a.p; });
          var sel = h('select', { id: 'ordem', onchange: function () { S.extra.sort = sel.value; X.render(); } }, [['rel', 'Relevância'], ['asc', 'Menor valor'], ['desc', 'Maior valor']].map(function (o) { return h('option', { value: o[0], selected: o[0] === sort }, o[1]); }));
          return [X.section('produtos', 'Produtos', h('div', {}, h('div', { class: 'cx-toolbar' }, f.el, prem ? h('div', { class: 'cx-sort' }, h('label', { for: 'ordem', text: 'Ordenar' }), sel) : null), h('div', { class: 'cx-prods' }, list.map(function (p) { return productCard(ctx, p, { favs: prem }); }))))];
        }
        case 'produto': {
          var p = all[Number(ctx.param)] || all[0];
          return [X.section('produto', p.n, h('div', { class: 'cx-split' },
            prem ? X.stage(b, 'product', { cls: 'cx-prod-stage', label: 'Visualização 3D ilustrativa de ' + p.n }) : X.img(b, { seed: 70 + p.i, ratio: 1, label: p.n }),
            h('div', {}, h('p', { class: 'cx-kicker', text: p.cat }), priceTag(p.p), h('p', { text: 'Descrição do produto de exemplo: material, medidas e cuidados.' }),
              prem ? h('fieldset', { class: 'cx-pay' }, h('legend', { text: 'Variação (exemplo)' }), ['P', 'M', 'G'].map(function (v, i) { return h('label', { for: 'v' + i }, h('input', { type: 'radio', name: 'var', id: 'v' + i, value: v, checked: i === 1 }), ' ' + v); })) : null,
              h('div', { class: 'cx-actions' }, X.btn('Adicionar ao carrinho', function () { addTo(S.cart, p, 'No carrinho'); }, 'primary'), X.link('← Produtos', 'produtos', null, 'cx-btn ghost')))), { kicker: 'Produto' })];
        }
        case 'favoritos': {
          var favs = all.filter(function (p) { return S.fav[p.k]; });
          return [X.section('favoritos', 'Favoritos', favs.length ? h('div', { class: 'cx-prods' }, favs.map(function (p) { return productCard(ctx, p, { favs: true }); })) : h('p', { class: 'cx-empty', text: 'Toque no coração de um produto para guardá-lo aqui.' }))];
        }
        case 'carrinho': return [X.section('carrinho', 'Carrinho', h('div', {}, lines(S.cart, X.render), S.cart.length ? h('p', { class: 'cx-total' }, 'Total de exemplo: ', h('strong', { text: X.money(total(S.cart)) })) : null,
          h('p', { class: 'cx-fine', text: 'Frete e prazos são calculados na versão final, com o serviço escolhido por você.' }),
          h('div', { class: 'cx-actions' }, S.cart.length ? X.btn('Finalizar compra', function () { X.go('checkout'); }, 'primary') : null, X.link('Continuar comprando', 'produtos', null, 'cx-btn ghost'))))];
        case 'checkout': return checkout(ctx, S.cart, 'produtos', 'Pedido simulado concluído. Nenhuma cobrança foi feita.');
        case 'conta':
          if (!S.extra.logged) return [X.section('conta', 'Minha conta', h('div', { class: 'cx-login' }, h('p', { text: 'Demonstração sem usuários reais nem senhas.' }), X.btn('Ver conta de exemplo', function () { S.extra.logged = true; X.render(); }, 'primary')))];
          return [X.section('conta', 'Minha conta (exemplo)', h('div', {}, h('table', { class: 'cx-table' }, h('caption', { text: 'Pedidos de exemplo' }), h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: 'Pedido' }), h('th', { scope: 'col', text: 'Situação' }))), h('tbody', {}, [['#0001', 'Entregue'], ['#0002', 'Em separação']].map(function (r) { return h('tr', {}, h('td', { text: r[0] }), h('td', { text: r[1] })); }))), X.btn('Sair', function () { S.extra.logged = false; X.render(); }, 'ghost')))];
        case 'sobre': return [X.section('sobre', 'Sobre ' + b.name, h('div', { class: 'cx-split' }, X.img(b, { seed: 90 }), h('p', { class: 'cx-big', text: b.description || b.seg.lead })))];
        case 'contato': return [X.section('contato', 'Contato', K.contact(ctx))];
      }
      return [];
    }
  };

  // ------------------------------------------------------------------ CATÁLOGO (4 páginas, sem carrinho: pedido de orçamento simulado)
  X.families.catalogo = {
    pages: function () { return [{ id: 'inicio', label: 'Início' }, { id: 'catalogo', label: 'Catálogo' }, { id: 'item', label: 'Item', nav: false }, { id: 'contato', label: 'Orçamento' }]; },
    render: function (ctx) {
      var b = ctx.brand, all = products(b);
      ctx.cta = { label: 'Pedir orçamento', onClick: function () { X.go('contato'); } };
      if (ctx.page === 'inicio') return [K.hero(ctx, { scene: 'grid', actions: [X.btn('Ver catálogo', function () { X.go('catalogo'); }, 'primary')] }), X.section('linhas', 'Linhas', K.cards(ctx, b.seg.cats.map(function (c) { return [c, 'Itens de exemplo nesta linha.', X.link('Ver itens', 'catalogo', 'cat:' + c, 'cx-more')]; })))];
      if (ctx.page === 'catalogo') {
        var f = filters(ctx, b.seg.cats, 'catalogo');
        return [X.section('catalogo', 'Catálogo', h('div', {}, f.el, h('div', { class: 'cx-prods' }, all.filter(function (p) { return f.cur === 'Todos' || p.cat === f.cur; }).map(function (p) { return productCard(ctx, p, { noCart: true, noPrice: true, page: 'item' }); }))), { lead: 'Catálogo sem preços públicos: o cliente pede orçamento.' })];
      }
      if (ctx.page === 'item') {
        var p = all[Number(ctx.param)] || all[0];
        return [X.section('item', p.n, h('div', { class: 'cx-split' }, X.img(b, { seed: 70 + p.i, ratio: 1, label: p.n }), h('div', {}, h('p', { class: 'cx-kicker', text: p.cat }), h('p', { text: 'Especificações de exemplo do item.' }), h('div', { class: 'cx-actions' }, X.btn('Pedir orçamento deste item', function () { X.go('contato', p.i); }, 'primary'), X.link('← Catálogo', 'catalogo', null, 'cx-btn ghost')))))];
      }
      var pre = all[Number(ctx.param)];
      return [X.section('contato', 'Pedir orçamento', h('div', {}, pre ? h('p', { class: 'cx-note', text: 'Item escolhido: ' + pre.n }) : null, K.contact(ctx, { submit: 'Solicitar orçamento (simulação)' })))];
    }
  };

  // ------------------------------------------------------------------ AGENDAMENTO (5 páginas, agenda local)
  X.families.agendamento = {
    pages: function () { return [{ id: 'inicio', label: 'Início' }, { id: 'servicos', label: 'Serviços' }, { id: 'agendar', label: 'Agendar' }, { id: 'equipe', label: 'Equipe' }, { id: 'contato', label: 'Contato' }]; },
    render: function (ctx) {
      var b = ctx.brand, S = ctx.S, sv = X.services(b);
      var bk = S.extra.booking = S.extra.booking || { s: null, d: null, t: null, done: [] };
      ctx.cta = { label: 'Agendar', onClick: function () { X.go('agendar'); } };
      if (ctx.page === 'inicio') return [K.hero(ctx, { scene: 'clock', actions: [X.btn('Agendar horário', function () { X.go('agendar'); }, 'primary'), X.btn('Ver serviços', function () { X.go('servicos'); }, 'ghost')] }), X.section('como', 'Como agendar', K.steps(ctx, [['Escolha o serviço', 'Veja as opções disponíveis.'], ['Escolha dia e horário', 'Horários de exemplo nesta prévia.'], ['Confirme', 'Na versão final, a confirmação chega pelo canal combinado.']]))];
      if (ctx.page === 'servicos') return [X.section('servicos', 'Serviços', K.cards(ctx, sv.map(function (s, i) { return [s[0], s[1], X.btn('Agendar este', function () { bk.s = s[0]; X.go('agendar'); }, 'ghost small')]; })))];
      if (ctx.page === 'agendar') {
        var days = Array.from({ length: 6 }, function (_, i) { var d = new Date(); d.setDate(d.getDate() + i + 1); return d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }); });
        var times = ['09:00', '10:30', '13:00', '14:30', '16:00', '17:30'];
        var taken = function (d, t) { return bk.done.some(function (x) { return x.d === d && x.t === t; }) || (days.indexOf(d) + times.indexOf(t)) % 5 === 0; };
        var group = function (label, arr, key, dis) { return h('fieldset', { class: 'cx-slots' }, h('legend', { text: label }), arr.map(function (v) { var off = dis && dis(v); return X.btn(v, function () { bk[key] = v; if (key === 'd') bk.t = null; X.render(); }, 'chip' + (bk[key] === v ? ' on' : ''), { 'aria-pressed': String(bk[key] === v), disabled: off, 'aria-label': v + (off ? ' (indisponível)' : '') }); })); };
        return [X.section('agendar', 'Agendar horário', h('div', { class: 'cx-booking' },
          group('1. Serviço', sv.map(function (s) { return s[0]; }), 's'),
          group('2. Dia', days, 'd'),
          bk.d ? group('3. Horário', times, 't', function (t) { return taken(bk.d, t); }) : h('p', { class: 'cx-fine', text: 'Escolha um dia para ver os horários.' }),
          h('p', { class: 'cx-note', role: 'status', text: bk.s && bk.d && bk.t ? 'Resumo: ' + bk.s + ' · ' + bk.d + ' · ' + bk.t : 'Selecione serviço, dia e horário.' }),
          X.btn('Confirmar agendamento (simulação)', function () { if (!(bk.s && bk.d && bk.t)) { X.toast('Escolha serviço, dia e horário.'); return; } bk.done.push({ d: bk.d, t: bk.t, s: bk.s }); bk.t = null; X.toast('Agendamento simulado. Nada foi enviado.'); X.render(); }, 'primary'),
          bk.done.length ? h('div', {}, h('h3', { text: 'Seus horários nesta prévia' }), h('ul', { class: 'cx-admin-list' }, bk.done.map(function (x) { return h('li', { text: x.s + ' · ' + x.d + ' · ' + x.t }); }))) : null), { kicker: 'Agenda de demonstração' })];
      }
      if (ctx.page === 'equipe') return [X.section('equipe', 'Equipe', h('div', { class: 'cx-team' }, [b.seg.pro, b.seg.pro, 'Atendimento'].map(function (r, i) { return h('figure', { class: 'cx-person' }, X.img(b, { seed: 30 + i, ratio: 1, label: 'Foto ilustrativa' }), h('figcaption', {}, h('strong', { text: 'Nome de exemplo' }), h('span', { text: r }))); })))];
      return [X.section('contato', 'Contato', K.contact(ctx))];
    }
  };

  // ------------------------------------------------------------------ CARDÁPIO (4 páginas, sacola local)
  X.families.cardapio = {
    pages: function () { return [{ id: 'inicio', label: 'Início' }, { id: 'cardapio', label: 'Cardápio' }, { id: 'sacola', label: 'Sacola' }, { id: 'sobre', label: 'Sobre' }]; },
    render: function (ctx) {
      var b = ctx.brand, S = ctx.S, M = C.menu;
      var bag = S.extra.bag = S.extra.bag || [];
      ctx.cta = { label: 'Sacola (' + count(bag) + ')', onClick: function () { X.go('sacola'); } };
      var item = function (it, i) {
        var o = h('select', { id: 'opt' + i, 'aria-label': 'Observação para ' + it.n }, [h('option', { value: '' }, 'Sem observação')].concat(it.opts.map(function (x) { return h('option', { value: x }, x); })));
        return h('article', { class: 'cx-dish' }, X.img(b, { motif: 'food', seed: 100 + i, ratio: 1, label: it.n }), h('div', {}, h('h3', { text: it.n }), h('p', { text: it.d }), priceTag(it.p), it.opts.length ? o : null,
          X.btn('Adicionar', function () { var n = it.n + (o.value ? ' (' + o.value + ')' : ''); addTo(bag, { k: n, n: n, p: it.p }, 'Na sacola'); }, 'primary small', { 'aria-label': 'Adicionar ' + it.n })));
      };
      if (ctx.page === 'inicio') return [K.hero(ctx, { scene: 'plate', actions: [X.btn('Ver cardápio', function () { X.go('cardapio'); }, 'primary')] }), X.section('destaques', 'Mais pedidos (exemplo)', h('div', { class: 'cx-dishes' }, M.items.slice(2, 5).map(function (it) { return item(it, M.items.indexOf(it)); })))];
      if (ctx.page === 'cardapio') {
        var cur = typeof ctx.param === 'number' ? ctx.param : -1;
        return [X.section('cardapio', 'Cardápio', h('div', {},
          h('div', { class: 'cx-filters', role: 'group', 'aria-label': 'Categorias do cardápio' }, [X.btn('Tudo', function () { X.go('cardapio'); }, cur < 0 ? 'chip on' : 'chip', { 'aria-pressed': String(cur < 0) })].concat(M.cats.map(function (c, i) { return X.btn(c, function () { X.go('cardapio', i); }, i === cur ? 'chip on' : 'chip', { 'aria-pressed': String(i === cur) }); }))),
          h('div', { class: 'cx-dishes' }, M.items.map(function (it, i) { return cur < 0 || it.c === cur ? item(it, i) : null; }))))];
      }
      if (ctx.page === 'sacola') {
        if (S.extra.ordered) return [X.section('pedido', 'Pedido simulado', h('div', {}, h('ol', { class: 'cx-steps steps-' + ctx.style }, ['Recebido', 'Em preparo', 'Saiu para entrega'].map(function (t, i) { return h('li', { class: i === 0 ? 'on' : '' }, h('span', { class: 'cx-step-n', text: String(i + 1) }), h('div', {}, h('h3', { text: t }))); })), h('p', { class: 'cx-fine', text: 'Acompanhamento ilustrativo. Nada foi enviado ao estabelecimento.' }), X.btn('Fazer outro pedido', function () { S.extra.ordered = false; X.go('cardapio'); }, 'ghost')))];
        return [X.section('sacola', 'Sacola', h('div', {}, lines(bag, X.render), bag.length ? h('p', { class: 'cx-total' }, 'Total de exemplo: ', h('strong', { text: X.money(total(bag)) })) : null,
          bag.length ? X.form([{ name: 'nome', label: 'Nome', required: true }, { name: 'entrega', label: 'Entrega ou retirada', type: 'select', options: ['Retirada no local', 'Entrega'] }, { name: 'obs', label: 'Observações', type: 'textarea', wide: true }], 'Enviar pedido (simulação)', function () { bag.splice(0); S.extra.ordered = true; X.render(); }) : X.link('Ver cardápio', 'cardapio', null, 'cx-btn primary')))];
      }
      return [X.section('sobre', 'Sobre ' + b.name, h('div', { class: 'cx-split' }, X.img(b, { motif: 'food', seed: 120 }), h('div', {}, h('p', { class: 'cx-big', text: b.description || 'Conte a história da casa e o que torna a sua comida especial.' }), h('p', { text: 'Horário de funcionamento: informe aqui.' }))))];
    }
  };

  // ------------------------------------------------------------------ IMOBILIÁRIO (5 páginas, filtros e favoritos)
  X.families.imobiliario = {
    pages: function () { return [{ id: 'inicio', label: 'Início' }, { id: 'imoveis', label: 'Imóveis' }, { id: 'imovel', label: 'Imóvel', nav: false }, { id: 'favoritos', label: 'Favoritos' }, { id: 'contato', label: 'Contato' }]; },
    render: function (ctx) {
      var b = ctx.brand, S = ctx.S, P = C.properties;
      var flt = S.extra.flt = S.extra.flt || { deal: 'Todos', kind: 'Todos', beds: 0 };
      var card = function (p, i) {
        var fav = S.fav['im' + i];
        return h('article', { class: 'cx-prop' }, h('button', { class: 'cx-prod-img', type: 'button', 'aria-label': 'Ver ' + p.t, onclick: function () { X.go('imovel', i); } }, X.img(b, { motif: 'house', seed: 130 + i, ratio: 4 / 3, label: p.t })),
          h('p', { class: 'cx-kicker', text: p.deal + ' · ' + p.kind }), h('h3', { text: p.t }), h('p', { class: 'cx-meta', text: p.hood + ' · ' + p.area + ' m²' + (p.beds ? ' · ' + p.beds + ' quarto(s)' : '') }),
          priceTag(p.price), X.btn(fav ? '♥ Favorito' : '♡ Favoritar', function () { if (fav) delete S.fav['im' + i]; else S.fav['im' + i] = 1; X.render(); }, 'ghost small', { 'aria-pressed': String(Boolean(fav)), 'aria-label': (fav ? 'Remover dos favoritos: ' : 'Favoritar: ') + p.t }));
      };
      var sel = function (id, label, key, opts) { var s = h('select', { id: id, onchange: function () { flt[key] = key === 'beds' ? Number(s.value) : s.value; X.render(); } }, opts.map(function (o) { return h('option', { value: o[0], selected: String(flt[key]) === String(o[0]) }, o[1]); })); return h('div', { class: 'cx-field' }, h('label', { for: id, text: label }), s); };
      ctx.cta = { label: 'Anunciar imóvel', onClick: function () { X.go('contato'); } };
      if (ctx.page === 'inicio') return [K.hero(ctx, { scene: 'house', actions: [X.btn('Buscar imóveis', function () { X.go('imoveis'); }, 'primary')] }), X.section('destaques', 'Destaques', h('div', { class: 'cx-props' }, P.slice(0, 3).map(card)), { lead: 'Imóveis, bairros e valores fictícios.' })];
      if (ctx.page === 'imoveis') {
        var list = P.map(function (p, i) { return [p, i]; }).filter(function (x) { var p = x[0]; return (flt.deal === 'Todos' || p.deal === flt.deal) && (flt.kind === 'Todos' || p.kind === flt.kind) && p.beds >= flt.beds; });
        return [X.section('imoveis', 'Imóveis', h('div', {},
          h('form', { class: 'cx-form cx-filter-form', role: 'search', 'aria-label': 'Filtros', onsubmit: function (e) { e.preventDefault(); } },
            sel('f-deal', 'Negócio', 'deal', [['Todos', 'Todos'], ['Venda', 'Venda'], ['Aluguel', 'Aluguel']]),
            sel('f-kind', 'Tipo', 'kind', [['Todos', 'Todos'], ['Apartamentos', 'Apartamentos'], ['Casas', 'Casas'], ['Comerciais', 'Comerciais'], ['Terrenos', 'Terrenos']]),
            sel('f-beds', 'Quartos', 'beds', [[0, 'Qualquer'], [1, '1+'], [2, '2+'], [3, '3+']])),
          h('p', { class: 'cx-fine', role: 'status', text: list.length + ' imóvel(is) de exemplo' }),
          list.length ? h('div', { class: 'cx-props' }, list.map(function (x) { return card(x[0], x[1]); })) : h('p', { class: 'cx-empty', text: 'Nenhum imóvel com esses filtros.' })))];
      }
      if (ctx.page === 'imovel') {
        var i = Number(ctx.param) || 0, p = P[i] || P[0];
        return [X.section('imovel', p.t, h('div', { class: 'cx-split' },
          ctx.style === 'moderno' ? X.img(b, { motif: 'house', seed: 130 + i, ratio: 4 / 3, label: p.t }) : X.stage(b, 'house', { cls: 'cx-prod-stage', label: 'Maquete 3D ilustrativa de ' + p.t }),
          h('div', {}, h('p', { class: 'cx-kicker', text: p.deal + ' · ' + p.hood }), priceTag(p.price),
            h('ul', { class: 'cx-info-list' }, h('li', { text: 'Área: ' + p.area + ' m²' }), h('li', { text: 'Quartos: ' + p.beds }), h('li', { text: 'Vagas: ' + p.park })),
            h('div', { class: 'cx-actions' }, X.btn('Quero visitar', function () { X.go('contato', i); }, 'primary'), X.link('← Imóveis', 'imoveis', null, 'cx-btn ghost')))), { kicker: 'Imóvel de exemplo' })];
      }
      if (ctx.page === 'favoritos') {
        var favs = P.map(function (p, i) { return [p, i]; }).filter(function (x) { return S.fav['im' + x[1]]; });
        return [X.section('favoritos', 'Favoritos', favs.length ? h('div', { class: 'cx-props' }, favs.map(function (x) { return card(x[0], x[1]); })) : h('p', { class: 'cx-empty', text: 'Nenhum imóvel favoritado ainda.' }))];
      }
      var pre = P[Number(ctx.param)];
      return [X.section('contato', 'Contato', h('div', {}, pre && ctx.param != null ? h('p', { class: 'cx-note', text: 'Interesse: ' + pre.t }) : null, K.contact(ctx, { submit: 'Enviar (simulação)' })))];
    }
  };

  // ------------------------------------------------------------------ CURSOS (6 páginas, área do aluno com progresso local)
  X.families.cursos = {
    pages: function () { return [{ id: 'inicio', label: 'Início' }, { id: 'cursos', label: 'Cursos' }, { id: 'curso', label: 'Curso', nav: false }, { id: 'aluno', label: 'Área do aluno' }, { id: 'sobre', label: 'Sobre' }, { id: 'contato', label: 'Contato' }]; },
    render: function (ctx) {
      var b = ctx.brand, S = ctx.S, list = C.courses(b.segment);
      var prog = S.extra.prog = S.extra.prog || {};
      var lessons = ['Boas-vindas', 'Primeiros passos', 'Prática guiada', 'Revisão'];
      var pct = function (ci) { var d = prog[ci] || {}; return Math.round(Object.keys(d).length / lessons.length * 100); };
      var bar = function (ci) { var v = pct(ci); return h('div', { class: 'cx-progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': v, 'aria-label': 'Progresso em ' + list[ci] }, h('span', { vars: { '--p': v + '%' } }), h('em', { text: v + '%' })); };
      ctx.cta = { label: 'Área do aluno', onClick: function () { X.go('aluno'); } };
      switch (ctx.page) {
        case 'inicio': return [K.hero(ctx, { scene: 'books', actions: [X.btn('Ver cursos', function () { X.go('cursos'); }, 'primary')] }), X.section('cursos', 'Cursos em destaque', K.cards(ctx, list.slice(0, 3).map(function (c, i) { return [c, lessons.length + ' aulas de exemplo', X.link('Ver curso', 'curso', i, 'cx-more')]; })))];
        case 'cursos': return [X.section('cursos', 'Cursos', K.cards(ctx, list.map(function (c, i) { return [c, 'Curso de exemplo com ' + lessons.length + ' aulas.', X.link('Ver curso', 'curso', i, 'cx-more')]; })))];
        case 'curso': {
          var ci = Number(ctx.param) || 0;
          return [X.section('curso', list[ci], h('div', { class: 'cx-split' }, X.img(b, { motif: 'book', seed: 140 + ci, ratio: 16 / 9, label: list[ci] }), h('div', {},
            h('h3', { text: 'Aulas' }), h('ol', { class: 'cx-lessons' }, lessons.map(function (l) { return h('li', { text: l }); })),
            h('p', { class: 'cx-fine', text: 'Matrícula e pagamento são configurados na versão final.' }),
            h('div', { class: 'cx-actions' }, X.btn('Começar (demonstração)', function () { S.extra.logged = true; X.go('aluno', ci); }, 'primary'), X.link('← Cursos', 'cursos', null, 'cx-btn ghost')))), { kicker: 'Curso de exemplo' })];
        }
        case 'aluno': {
          if (!S.extra.logged) return [X.section('aluno', 'Área do aluno', h('div', { class: 'cx-login' }, h('p', { text: 'Demonstração sem cadastro, login ou senha.' }), X.btn('Entrar como aluno de exemplo', function () { S.extra.logged = true; X.render(); }, 'primary')))];
          var cur = typeof ctx.param === 'number' ? ctx.param : 0;
          return [X.section('aluno', 'Meus cursos', h('div', { class: 'cx-student' },
            h('ul', { class: 'cx-admin-list' }, list.map(function (c, i) { return h('li', {}, X.btn(c, function () { X.go('aluno', i); }, i === cur ? 'chip on' : 'chip', { 'aria-pressed': String(i === cur) }), bar(i)); })),
            h('div', {}, h('h3', { text: list[cur] }), h('ul', { class: 'cx-checks' }, lessons.map(function (l, li) {
              var id = 'l' + cur + '-' + li, done = Boolean((prog[cur] || {})[li]);
              return h('li', {}, h('input', { type: 'checkbox', id: id, checked: done, onchange: function () { prog[cur] = prog[cur] || {}; if (this.checked) prog[cur][li] = 1; else delete prog[cur][li]; X.render(); } }), h('label', { for: id, text: l }));
            })), pct(cur) === 100 ? h('p', { class: 'cx-note', role: 'status', text: 'Curso concluído nesta prévia. Certificados, se houver, são definidos na versão final.' }) : null)))];
        }
        case 'sobre': return [X.section('sobre', 'Sobre', h('p', { class: 'cx-big', text: b.description || 'Apresente quem ensina, a metodologia e para quem são os cursos.' }))];
        case 'contato': return [X.section('contato', 'Contato', K.contact(ctx))];
      }
      return [];
    }
  };
})();
