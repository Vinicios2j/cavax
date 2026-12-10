/* Simulador — famílias de SITES (landing express/premium, institucional, personalizado, portfólio, blog)
 * e o "kit" de blocos compartilhado com fam-commerce.js. Cada estilo tem composição própria:
 *  imersivo → palco WebGL em tela cheia, cartões de vidro, navegação flutuante;
 *  moderno  → editorial claro, títulos serifados, imagens planas, listas numeradas;
 *  híbrido  → hero dividido com cartão 3D, grade "bento" e chips. */
(function () {
  'use strict';
  var X = window.CX, h = X.h, C = X.content;

  // ------------------------------------------------------------------ kit de blocos por estilo
  var SCENE = { shirt: 'product', scissors: 'hub', flower: 'crystal', heart: 'hub', plate: 'plate', camera: 'gallery', building: 'stack', pen: 'books', scale: 'stack', house: 'house', book: 'books', dumbbell: 'stack', chip: 'grid', paw: 'hub', bag: 'product', star: 'crystal', food: 'plate', wrench: 'stack', phone: 'grid' };
  function sceneOf(ctx) { return SCENE[ctx.brand.seg.motif] || 'hub'; }

  /** Hero: o mesmo conteúdo em três composições diferentes. */
  function hero(ctx, o) {
    var b = ctx.brand, st = ctx.style;
    var title = o.title || b.seg.hero[{ imersivo: 0, moderno: 1, hibrido: 2 }[st]];
    var lead = o.lead || b.description || b.seg.lead;
    var text = h('div', { class: 'cx-hero-text' },
      o.kicker ? h('p', { class: 'cx-kicker', text: o.kicker }) : null,
      h(o.h || 'h1', { class: 'cx-h1', text: title }),
      h('p', { class: 'cx-lead', text: lead }),
      o.actions ? h('div', { class: 'cx-actions' }, o.actions) : null,
      o.extra || null,
      b.fictional && ctx.page === 'inicio' ? X.partners(b) : null);
    var label = 'Ilustração 3D de exemplo para ' + b.seg.noun;
    if (st === 'imersivo') {
      return h('section', { class: 'cx-hero hero-imm', 'data-sec': 'hero', 'aria-label': 'Destaque' },
        X.stage(b, o.scene || sceneOf(ctx), { cls: 'cx-hero-stage', label: label }),
        h('div', { class: 'cx-wrap' }, text));
    }
    if (st === 'moderno') {
      return h('section', { class: 'cx-hero hero-mod', 'data-sec': 'hero', 'aria-label': 'Destaque' },
        h('div', { class: 'cx-wrap cx-hero-grid' }, text, X.img(b, { mode: 'soft', ratio: 4 / 5, seed: 1, cls: 'cx-hero-img', label: 'Imagem ilustrativa de ' + b.seg.noun })));
    }
    var card = h('div', { class: 'cx-hero-card' },
      X.stage(b, o.scene || sceneOf(ctx), { cls: 'cx-card-stage', label: label }),
      h('div', { class: 'cx-chips' }, (o.chips || X.services(b).slice(0, 3).map(function (s) { return s[0]; })).map(function (c) { return h('span', { class: 'cx-chip', text: c }); })));
    return h('section', { class: 'cx-hero hero-hyb', 'data-sec': 'hero', 'aria-label': 'Destaque' }, h('div', { class: 'cx-wrap cx-hero-grid' }, text, card));
  }

  /** Grade de cartões (serviços, diferenciais…) — muda de forma por estilo. */
  function cards(ctx, items, o) {
    o = o || {};
    var st = ctx.style;
    return h('div', { class: 'cx-cards cards-' + st + (o.cls ? ' ' + o.cls : '') }, items.map(function (it, i) {
      var head = st === 'moderno' ? h('span', { class: 'cx-num', 'aria-hidden': 'true', text: String(i + 1).padStart(2, '0') })
        : st === 'imersivo' ? h('span', { class: 'cx-glow', 'aria-hidden': 'true' })
        : (i === 0 && !o.flat ? X.img(ctx.brand, { seed: 5 + i, ratio: 16 / 9, cls: 'cx-card-img' }) : null);
      var inner = [head, h(o.hTag || 'h3', { text: it[0] }), it[1] ? h('p', { text: it[1] }) : null, it[2] || null];
      return h('article', { class: 'cx-card' + (st === 'hibrido' && i === 0 && !o.flat ? ' big' : '') }, inner);
    }));
  }

  function steps(ctx, list) {
    return h('ol', { class: 'cx-steps steps-' + ctx.style }, list.map(function (s, i) { return h('li', {}, h('span', { class: 'cx-step-n', 'aria-hidden': 'true', text: String(i + 1) }), h('div', {}, h('h3', { text: s[0] }), h('p', { text: s[1] }))); }));
  }

  function gallery(ctx, n, onOpen, titles) {
    var b = ctx.brand;
    return h('div', { class: 'cx-gallery gal-' + ctx.style }, Array.from({ length: n }, function (_, i) {
      var t = titles ? titles[i % titles.length] : b.seg.projects[i % b.seg.projects.length];
      var fig = X.img(b, { seed: 10 + i, ratio: i % 3 === 0 ? 4 / 5 : 4 / 3, label: t, mode: ctx.style === 'moderno' && i % 2 ? 'soft' : undefined });
      return onOpen ? h('button', { class: 'cx-gal-item', type: 'button', 'aria-label': 'Abrir ' + t, onclick: function () { onOpen(i, t); } }, fig, h('span', { class: 'cx-gal-cap', text: t })) : h('div', { class: 'cx-gal-item' }, fig, h('span', { class: 'cx-gal-cap', text: t }));
    }));
  }

  function contact(ctx, o) {
    o = o || {};
    return h('div', { class: 'cx-contact' },
      h('div', { class: 'cx-contact-info' },
        h('p', { text: 'Fale com ' + ctx.brand.name + '. Responderemos pelo canal que você preferir.' }),
        h('ul', { class: 'cx-info-list' },
          h('li', {}, h('strong', { text: 'Telefone: ' }), ctx.brand.fictional ? '(00) 0000-0000' : 'seu telefone aqui'),
          h('li', {}, h('strong', { text: 'E-mail: ' }), ctx.brand.fictional ? 'contato@exemplo.com.br' : 'seu e-mail aqui'),
          h('li', {}, h('strong', { text: 'Endereço: ' }), ctx.brand.fictional ? 'Rua Exemplo, 123 · Centro' : 'seu endereço aqui'))),
      X.form(o.fields || [{ name: 'nome', label: 'Nome', required: true }, { name: 'email', label: 'E-mail', type: 'email', required: true }, { name: 'msg', label: 'Mensagem', type: 'textarea', required: true, wide: true }], o.submit || 'Enviar mensagem', o.done));
  }

  function band(ctx, title, label, onClick) {
    return h('section', { class: 'cx-band band-' + ctx.style, 'data-sec': 'cta', 'aria-label': title }, h('div', { class: 'cx-wrap cx-band-row' }, h('h2', { class: 'cx-h2', text: title }), X.btn(label, onClick, 'primary')));
  }

  var FAQ = function (b) {
    return [
      ['Como faço para ' + (b.seg.offer === 'cortes' ? 'marcar um horário' : 'falar com vocês') + '?', 'Pelo formulário de contato ou pelos canais informados na página. As respostas são combinadas com você.'],
      ['Onde vocês atendem?', 'Informe aqui a sua região de atendimento. Este texto é um exemplo.'],
      ['Quais formas de pagamento aceitam?', 'Esta resposta é definida por você. A prévia não mostra condições reais.'],
      ['Posso tirar dúvidas antes?', 'Sim. Envie sua pergunta pelo formulário — nesta prévia, nada é enviado.']
    ];
  };
  var STEPS = [['Contato', 'Você conta o que precisa.'], ['Proposta', 'Combinamos o que será feito.'], ['Execução', 'O serviço é realizado com acompanhamento.'], ['Entrega', 'Você recebe e aprova o resultado.']];
  var DIFFS = function (b) { return [['Atendimento próximo', 'Conversa direta com quem faz o trabalho.'], ['Clareza', 'Você sabe o que esperar em cada etapa de ' + b.seg.offer + '.'], ['Cuidado nos detalhes', 'Acabamento e atenção do começo ao fim.'], ['Agenda organizada', 'Horários e prazos combinados com você.']]; };

  X.kit = { hero: hero, cards: cards, steps: steps, gallery: gallery, contact: contact, band: band, FAQ: FAQ, STEPS: STEPS, DIFFS: DIFFS, sceneOf: sceneOf };

  // ------------------------------------------------------------------ LANDING (Express: 5 seções · Premium: 10 seções)
  X.families.landing = {
    pages: function () { return [{ id: 'inicio', label: 'Início' }]; },
    render: function (ctx) {
      var b = ctx.brand, premium = ctx.type === 'landing-premium';
      var toContact = function () { var t = document.getElementById('sec-contato'); if (t) t.scrollIntoView(); var i = t && t.querySelector('input'); if (i) i.focus(); };
      ctx.cta = { label: 'Fale conosco', onClick: toContact };
      var s = [hero(ctx, { actions: [X.btn('Quero saber mais', toContact, 'primary'), X.btn('Ver serviços', function () { document.getElementById('sec-servicos').scrollIntoView(); }, 'ghost')] })];
      if (premium) s.push(X.section('problema', 'Para quem busca ' + b.seg.offer + ' com tranquilidade', h('div', { class: 'cx-split' }, h('p', { class: 'cx-big', text: 'Sem complicação: você encontra o que precisa, entende como funciona e fala com a gente na hora certa.' }), X.img(b, { seed: 2, mode: 'soft' })), { kicker: 'Por que existimos' }));
      s.push(X.section('servicos', 'Serviços', cards(ctx, X.services(b)), { kicker: 'O que oferecemos', lead: 'Lista de exemplo. Na versão final, os serviços e textos são os seus.' }));
      if (premium) {
        s.push(X.section('diferenciais', 'Diferenciais', cards(ctx, DIFFS(b), { flat: true })));
        s.push(X.section('como', 'Como funciona', steps(ctx, STEPS)));
        s.push(X.section('galeria', 'Galeria', gallery(ctx, 6)));
        s.push(band(ctx, 'Pronto para começar?', 'Chamar agora', toContact));
        s.push(X.section('sobre', 'Sobre ' + b.name, h('div', { class: 'cx-split' }, X.img(b, { seed: 4 }), h('p', { class: 'cx-big', text: b.description || 'Conte aqui a sua história, o que move o seu trabalho e como você atende.' }))));
      } else {
        s.push(X.section('sobre', 'Sobre', h('p', { class: 'cx-big', text: b.description || 'Conte aqui a sua história em poucas linhas e mostre por que escolher você.' })));
      }
      s.push(X.section('faq', 'Perguntas frequentes', X.faq(FAQ(b))));
      s.push(X.section('contato', 'Contato', contact(ctx)));
      ctx.anchors = s.filter(function (x) { return x.id && x.id !== 'sec-problema'; }).slice(0, premium ? 6 : 4).map(function (x) { var k = x.id.slice(4); return [k, { servicos: 'Serviços', diferenciais: 'Diferenciais', como: 'Como funciona', galeria: 'Galeria', sobre: 'Sobre', faq: 'Dúvidas', contato: 'Contato' }[k] || k]; });
      if (!ctx.anchors.some(function (a) { return a[0] === 'contato'; })) ctx.anchors.push(['contato', 'Contato']);
      return s;
    }
  };

  // ------------------------------------------------------------------ INSTITUCIONAL (6 páginas)
  X.families.institucional = {
    pages: function () { return [{ id: 'inicio', label: 'Início' }, { id: 'sobre', label: 'Sobre' }, { id: 'servicos', label: 'Serviços' }, { id: 'galeria', label: 'Galeria' }, { id: 'duvidas', label: 'Dúvidas' }, { id: 'contato', label: 'Contato' }]; },
    render: function (ctx) {
      var b = ctx.brand, sv = X.services(b);
      ctx.cta = { label: 'Contato', onClick: function () { X.go('contato'); } };
      if (ctx.page === 'inicio') return [
        hero(ctx, { actions: [X.btn('Conheça os serviços', function () { X.go('servicos'); }, 'primary'), X.btn('Fale conosco', function () { X.go('contato'); }, 'ghost')] }),
        X.section('destaques', 'Serviços em destaque', cards(ctx, sv.slice(0, 3).map(function (s, i) { return [s[0], s[1], X.link('Saiba mais', 'servicos', i, 'cx-more')]; }))),
        X.section('diferenciais', 'Por que escolher ' + b.name, cards(ctx, DIFFS(b), { flat: true })),
        band(ctx, 'Vamos conversar?', 'Ir para contato', function () { X.go('contato'); })];
      if (ctx.page === 'sobre') return [
        hero(ctx, { h: 'h1', title: 'Sobre ' + b.name, lead: b.description || 'Apresente aqui a sua trajetória, valores e jeito de trabalhar.', kicker: 'Quem somos' }),
        X.section('missao', 'Missão, visão e valores', cards(ctx, [['Missão', 'Escreva aqui o propósito do seu trabalho.'], ['Visão', 'Onde você quer chegar.'], ['Valores', 'O que não se negocia no seu atendimento.']], { flat: true })),
        X.section('equipe', 'Equipe', h('div', { class: 'cx-team' }, ['Pessoa responsável', 'Atendimento', 'Especialista'].map(function (r, i) { return h('figure', { class: 'cx-person' }, X.img(b, { seed: 30 + i, ratio: 1, label: 'Foto ilustrativa' }), h('figcaption', {}, h('strong', { text: 'Nome de exemplo' }), h('span', { text: r }))); })))];
      if (ctx.page === 'servicos') {
        var sel = ctx.param == null ? null : Number(ctx.param);
        if (sel != null && sv[sel]) return [
          X.section('servico', sv[sel][0], h('div', { class: 'cx-split' }, X.img(b, { seed: 40 + sel }), h('div', {}, h('p', { class: 'cx-big', text: sv[sel][1] }), h('p', { text: 'Detalhe aqui como o serviço funciona, para quem é indicado e como contratar.' }), h('div', { class: 'cx-actions' }, X.btn('Solicitar contato', function () { X.go('contato'); }, 'primary'), X.link('← Todos os serviços', 'servicos', null, 'cx-btn ghost')))), { kicker: 'Serviço' })];
        return [X.section('lista', 'Serviços', cards(ctx, sv.map(function (s, i) { return [s[0], s[1], X.link('Ver detalhes', 'servicos', i, 'cx-more')]; })), { lead: 'Clique em um serviço para ver a página de detalhes.' }), X.section('como', 'Como trabalhamos', steps(ctx, STEPS))];
      }
      if (ctx.page === 'galeria') return [X.section('galeria', 'Galeria', gallery(ctx, 9, function (i, t) { X.modal(t, X.img(b, { seed: 10 + i, ratio: 4 / 3, label: t })); }), { lead: 'Imagens ilustrativas. Na versão final, entram as suas fotos.' })];
      if (ctx.page === 'duvidas') return [X.section('faq', 'Perguntas frequentes', X.faq(FAQ(b)))];
      return [X.section('contato', 'Contato', contact(ctx))];
    }
  };

  // ------------------------------------------------------------------ PERSONALIZADO PREMIUM (10 páginas, com área do cliente e painel demonstrativos)
  X.families.personalizado = {
    pages: function () { return [{ id: 'inicio', label: 'Início' }, { id: 'sobre', label: 'Sobre' }, { id: 'solucoes', label: 'Soluções' }, { id: 'projetos', label: 'Projetos' }, { id: 'processo', label: 'Processo' }, { id: 'conteudo', label: 'Conteúdo' }, { id: 'duvidas', label: 'Dúvidas' }, { id: 'contato', label: 'Contato' }, { id: 'cliente', label: 'Área do cliente' }, { id: 'painel', label: 'Painel', nav: false }]; },
    render: function (ctx) {
      var b = ctx.brand, sv = X.services(b), S = ctx.S;
      S.extra.tickets = S.extra.tickets || [['Pedido de ajuste na página inicial', 'Em andamento'], ['Atualizar fotos da galeria', 'Concluído']];
      ctx.cta = { label: 'Área do cliente', onClick: function () { X.go('cliente'); } };
      switch (ctx.page) {
        case 'inicio': return [
          hero(ctx, { actions: [X.btn('Conhecer soluções', function () { X.go('solucoes'); }, 'primary'), X.btn('Ver projetos', function () { X.go('projetos'); }, 'ghost')] }),
          X.section('solucoes', 'Soluções', cards(ctx, sv.slice(0, 4).map(function (s) { return [s[0], s[1]]; }))),
          X.section('projetos', 'Projetos recentes', gallery(ctx, 3, function () { X.go('projetos'); })),
          band(ctx, 'Tem um projeto em mente?', 'Conversar', function () { X.go('contato'); })];
        case 'sobre': return [hero(ctx, { title: 'Sobre ' + b.name, kicker: 'Quem somos' }), X.section('valores', 'Como pensamos', cards(ctx, DIFFS(b), { flat: true }))];
        case 'solucoes': return [X.section('solucoes', 'Soluções', cards(ctx, sv), { lead: 'Cada solução pode ter uma página própria na versão final.' })];
        case 'projetos': return [X.section('projetos', 'Projetos', gallery(ctx, 6, function (i, t) { X.modal(t, h('div', {}, X.img(b, { seed: 10 + i, ratio: 16 / 9, label: t }), h('p', { text: 'Descrição do projeto de exemplo.' }))); }))];
        case 'processo': return [X.section('processo', 'Processo', steps(ctx, STEPS.concat([['Acompanhamento', 'Suporte combinado depois da entrega.']])))];
        case 'conteudo': return [X.section('conteudo', 'Conteúdo', cards(ctx, b.seg.articles.slice(0, 4).map(function (a) { return [a, 'Resumo do artigo de exemplo.']; }), { flat: true }))];
        case 'duvidas': return [X.section('faq', 'Perguntas frequentes', X.faq(FAQ(b)))];
        case 'contato': return [X.section('contato', 'Contato', contact(ctx))];
        case 'cliente':
          if (!S.extra.logged) return [X.section('login', 'Área do cliente', h('div', { class: 'cx-login' },
            h('p', { text: 'Demonstração: não há usuários nem senhas. Use o botão para ver como a área funciona.' }),
            X.btn('Entrar como cliente de exemplo', function () { S.extra.logged = true; X.render(); }, 'primary')), { kicker: 'Acesso' })];
          return [X.section('cliente', 'Olá, cliente de exemplo', h('div', {},
            h('div', { class: 'cx-kpis' }, [['Solicitações abertas', String(S.extra.tickets.filter(function (t) { return t[1] !== 'Concluído'; }).length)], ['Concluídas', String(S.extra.tickets.filter(function (t) { return t[1] === 'Concluído'; }).length)]].map(function (k) { return h('div', { class: 'cx-kpi' }, h('strong', { text: k[1] }), h('span', { text: k[0] })); })),
            h('table', { class: 'cx-table' }, h('caption', { text: 'Suas solicitações (exemplo)' }), h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: 'Solicitação' }), h('th', { scope: 'col', text: 'Situação' }))), h('tbody', {}, S.extra.tickets.map(function (t) { return h('tr', {}, h('td', { text: t[0] }), h('td', { text: t[1] })); }))),
            X.form([{ name: 'pedido', label: 'Nova solicitação', required: true, wide: true }], 'Registrar (simulação)', function () { S.extra.tickets.push(['Nova solicitação de exemplo', 'Recebida']); X.render(); }),
            h('div', { class: 'cx-actions' }, X.link('Abrir painel administrativo', 'painel', null, 'cx-btn ghost'), X.btn('Sair', function () { S.extra.logged = false; X.render(); }, 'ghost'))))];
        case 'painel': return [X.section('painel', 'Painel administrativo (demonstração)', h('div', {},
          h('p', { text: 'Aqui você editaria textos, fotos e serviços. Nesta prévia, as mudanças ficam só na memória.' }),
          h('ul', { class: 'cx-admin-list' }, sv.map(function (s, i) { return h('li', {}, h('span', { text: s[0] }), X.btn('Destacar', function () { X.toast('Serviço “' + s[0] + '” destacado (simulação).'); }, 'ghost small', { 'aria-label': 'Destacar ' + s[0] })); }))))];
      }
      return [];
    }
  };

  // ------------------------------------------------------------------ PORTFÓLIO (4 páginas, com galeria filtrável e edição local)
  X.families.portfolio = {
    pages: function () { return [{ id: 'inicio', label: 'Início' }, { id: 'trabalhos', label: 'Trabalhos' }, { id: 'sobre', label: 'Sobre' }, { id: 'contato', label: 'Contato' }]; },
    render: function (ctx) {
      var b = ctx.brand, S = ctx.S;
      S.extra.titles = S.extra.titles && S.extra.titles.seg === b.segment ? S.extra.titles : { seg: b.segment, list: b.seg.projects.slice() };
      var titles = S.extra.titles.list;
      var open = function (i) {
        var input = h('input', { id: 'edit-title', value: titles[i], maxlength: 60 });
        X.modal(titles[i], h('div', {}, X.img(b, { seed: 10 + i, ratio: 16 / 9, label: titles[i] }), h('p', { text: 'Descrição do trabalho de exemplo: desafio, solução e resultado contados por você.' }),
          h('details', { class: 'cx-edit' }, h('summary', { text: 'Editar título (simulação do painel)' }), h('label', { for: 'edit-title', text: 'Título do trabalho' }), input,
            X.btn('Salvar na prévia', function () { var v = input.value.replace(/\s+/g, ' ').trim().slice(0, 60); if (v) { titles[i] = v; document.querySelector('dialog').close(); X.render(); X.toast('Título alterado só nesta prévia.'); } }, 'primary small'))));
      };
      ctx.cta = { label: 'Contato', onClick: function () { X.go('contato'); } };
      if (ctx.page === 'inicio') return [
        hero(ctx, { scene: 'gallery', kicker: b.seg.pro, actions: [X.btn('Ver trabalhos', function () { X.go('trabalhos'); }, 'primary'), X.btn('Contato', function () { X.go('contato'); }, 'ghost')] }),
        X.section('selecao', 'Trabalhos selecionados', gallery(ctx, 4, open, titles))];
      if (ctx.page === 'trabalhos') {
        var cats = ['Todos'].concat(b.seg.cats.slice(0, 3));
        var cur = ctx.param == null ? 0 : Number(ctx.param);
        var idx = titles.map(function (_, i) { return i; }).filter(function (i) { return cur === 0 || i % 3 === cur - 1; });
        return [X.section('trabalhos', 'Trabalhos', h('div', {},
          h('div', { class: 'cx-filters', role: 'group', 'aria-label': 'Filtrar trabalhos' }, cats.map(function (c, i) { return X.btn(c, function () { X.go('trabalhos', i); }, i === cur ? 'chip on' : 'chip', { 'aria-pressed': String(i === cur) }); })),
          h('div', { class: 'cx-gallery gal-' + ctx.style }, idx.map(function (i) { return h('button', { class: 'cx-gal-item', type: 'button', 'aria-label': 'Abrir ' + titles[i], onclick: function () { open(i); } }, X.img(b, { seed: 10 + i, ratio: 4 / 3, label: titles[i] }), h('span', { class: 'cx-gal-cap', text: titles[i] })); }))))];
      }
      if (ctx.page === 'sobre') return [X.section('sobre', 'Sobre', h('div', { class: 'cx-split' }, X.img(b, { seed: 50, ratio: 4 / 5, label: 'Retrato ilustrativo' }), h('div', {}, h('p', { class: 'cx-big', text: b.description || 'Conte quem você é, como trabalha e o que te diferencia.' }), h('h3', { text: 'Especialidades' }), h('ul', { class: 'cx-tags' }, X.services(b).slice(0, 5).map(function (s) { return h('li', { text: s[0] }); })))))];
      return [X.section('contato', 'Vamos trabalhar juntos?', contact(ctx, { fields: [{ name: 'nome', label: 'Nome', required: true }, { name: 'email', label: 'E-mail', type: 'email', required: true }, { name: 'tipo', label: 'Tipo de projeto', type: 'select', options: b.seg.cats }, { name: 'msg', label: 'Conte sobre o projeto', type: 'textarea', required: true, wide: true }] }))];
    }
  };

  // ------------------------------------------------------------------ BLOG (7 páginas: busca, categorias e painel em sandbox)
  X.families.blog = {
    pages: function () { return [{ id: 'inicio', label: 'Início' }, { id: 'artigos', label: 'Artigos' }, { id: 'artigo', label: 'Artigo', nav: false }, { id: 'categorias', label: 'Categorias' }, { id: 'sobre', label: 'Sobre' }, { id: 'contato', label: 'Contato' }, { id: 'painel', label: 'Painel' }]; },
    render: function (ctx) {
      var b = ctx.brand, S = ctx.S;
      if (!S.extra.posts || S.extra.posts.seg !== b.segment) S.extra.posts = { seg: b.segment, list: b.seg.articles.map(function (t, i) { return { t: t, c: b.seg.cats[i % b.seg.cats.length], i: i }; }) };
      var posts = S.extra.posts.list;
      var card = function (p) { return h('article', { class: 'cx-post' }, X.img(b, { seed: 60 + p.i, ratio: 16 / 9, label: 'Imagem do artigo' }), h('p', { class: 'cx-kicker', text: p.c }), h('h3', {}, X.link(p.t, 'artigo', p.i)), h('p', { text: 'Resumo de exemplo com uma ou duas linhas sobre o assunto do artigo.' })); };
      var list = function (arr) { return arr.length ? h('div', { class: 'cx-posts posts-' + ctx.style }, arr.map(card)) : h('p', { class: 'cx-empty', role: 'status', text: 'Nenhum artigo encontrado.' }); };
      ctx.cta = { label: 'Assinar', onClick: function () { X.go('contato'); } };
      switch (ctx.page) {
        case 'inicio': return [hero(ctx, { scene: 'books', kicker: 'Blog de ' + b.name, actions: [X.btn('Ler artigos', function () { X.go('artigos'); }, 'primary')] }), X.section('recentes', 'Artigos recentes', list(posts.slice(-3).reverse()))];
        case 'artigos': {
          var q = typeof ctx.param === 'string' ? ctx.param : '';
          var res = h('div', { 'aria-live': 'polite' }, list(posts.filter(function (p) { return !q || p.t.toLowerCase().indexOf(q.toLowerCase()) >= 0; })));
          var input = h('input', { id: 'busca', type: 'search', value: q, maxlength: 60, placeholder: 'Buscar artigos', oninput: function () { var v = input.value.trim().toLowerCase(); res.replaceChildren(list(posts.filter(function (p) { return !v || p.t.toLowerCase().indexOf(v) >= 0; }))); } });
          return [X.section('artigos', 'Artigos', h('div', {}, h('div', { class: 'cx-search', role: 'search' }, h('label', { for: 'busca', class: 'sr', text: 'Buscar artigos' }), input), res))];
        }
        case 'artigo': {
          var p = posts.find(function (x) { return x.i === Number(ctx.param); }) || posts[0];
          return [h('article', { class: 'cx-article', 'data-sec': 'artigo' }, h('div', { class: 'cx-wrap narrow' },
            h('p', { class: 'cx-kicker', text: p.c }), h('h1', { class: 'cx-h1', text: p.t }), h('p', { class: 'cx-meta', text: 'Por ' + b.name + ' · leitura de exemplo' }),
            X.img(b, { seed: 60 + p.i, ratio: 16 / 9, label: 'Imagem do artigo' }),
            h('p', { text: 'Este é um texto de demonstração. Na versão final, cada artigo traz o seu conteúdo, com títulos, imagens e links organizados para leitura confortável.' }),
            h('h2', { text: 'Um subtítulo de exemplo' }),
            h('p', { text: 'Parágrafos curtos, listas e destaques ajudam o leitor a encontrar o que procura.' }),
            h('blockquote', { text: 'Um destaque do artigo aparece assim.' }),
            X.link('← Voltar aos artigos', 'artigos', null, 'cx-btn ghost')))];
        }
        case 'categorias': {
          var cur = typeof ctx.param === 'number' ? ctx.param : 0;
          return [X.section('categorias', 'Categorias', h('div', {},
            h('div', { class: 'cx-filters', role: 'group', 'aria-label': 'Categorias' }, b.seg.cats.map(function (c, i) { return X.btn(c, function () { X.go('categorias', i); }, i === cur ? 'chip on' : 'chip', { 'aria-pressed': String(i === cur) }); })),
            list(posts.filter(function (p) { return p.c === b.seg.cats[cur]; }))))];
        }
        case 'sobre': return [X.section('sobre', 'Sobre o blog', h('p', { class: 'cx-big', text: b.description || 'Explique sobre o que você escreve e para quem.' }))];
        case 'contato': return [X.section('contato', 'Contato e novidades', contact(ctx, { fields: [{ name: 'nome', label: 'Nome', required: true }, { name: 'email', label: 'E-mail', type: 'email', required: true }, { name: 'msg', label: 'Mensagem', type: 'textarea', wide: true }], submit: 'Enviar (simulação)' }))];
        case 'painel': return [X.section('painel', 'Painel do blog (sandbox)', h('div', {},
          h('p', { text: 'Escreva um título e publique: o artigo aparece na lista só nesta prévia. Nada é salvo.' }),
          X.form([{ name: 'titulo', label: 'Título do artigo', required: true, wide: true }, { name: 'cat', label: 'Categoria', type: 'select', options: b.seg.cats }], 'Publicar na prévia', null),
          h('ul', { class: 'cx-admin-list' }, posts.slice().reverse().map(function (p) { return h('li', {}, h('span', { text: p.t }), h('span', { class: 'cx-chip', text: p.c })); }))), { kicker: 'Demonstração' })].map(function (sec) {
            var f = sec.querySelector('form');
            f.addEventListener('submit', function (e) {
              var t = f.elements.titulo.value.replace(/\s+/g, ' ').trim().slice(0, 90);
              if (t) { posts.push({ t: t, c: f.elements.cat.value, i: posts.length }); setTimeout(X.render, 0); }
            }, true);
            return sec;
          });
      }
      return [];
    }
  };
})();
