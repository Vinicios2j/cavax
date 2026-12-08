// Simulador de sites — MOTOR DE RECOMENDAÇÃO (regras determinísticas, explicáveis, sem IA externa).
//
// Entrada: perfil do cliente (respostas estruturadas), catálogo vivo da API (/simulator/catalog) e o registro.
// Saída: ranking SÓ de produtos ativos que atendem os requisitos obrigatórios, com justificativas tiradas
// do cadastro real, lacunas do produto atual e o que depende de confirmação. Nunca inventa produto, preço ou
// inclusão: "opcional", "sob consulta" e conflitos do cadastro NUNCA contam como incluído. Não há percentual
// de acerto; a pontuação é interna e só ordena.
import { TYPES, OBJECTIVES, CAP_LABEL, FEATURE_LABEL } from './registry.js?v=6f2a035a16';

const OBJ_LABEL = Object.fromEntries(OBJECTIVES.map((o) => [o.key, o.label]));
const PAGES_NEEDED = { 1: 1, ate4: 4, ate6: 6, ate10: 10, mais: 11 };
const SECTIONS_NEEDED = { ate5: 5, ate10: 10, mais: 11 };

/** Requisitos obrigatórios (hard) e desejáveis (soft) a partir das respostas. */
export function requirementsFrom(profile = {}) {
  const obj = new Set(profile.objectives || []);
  const a = profile.answers || {};
  const hard = [];
  const soft = [];
  const add = (list, r) => list.push(r);
  if (obj.has('vender')) {
    add(hard, { kind: 'cap', key: 'payments', label: CAP_LABEL.payments });
    add(hard, { kind: 'cap', key: 'cart', label: CAP_LABEL.cart });
  }
  if (obj.has('catalogo')) add(a.itemsCount === 'muitos' ? hard : soft, { kind: 'cap', key: 'catalog', label: CAP_LABEL.catalog });
  if (obj.has('pedidos')) add(hard, { kind: 'cap', key: 'foodOrders', label: CAP_LABEL.foodOrders });
  if (obj.has('agendar')) add(a.bookingReal === 'nao' ? soft : hard, { kind: 'cap', key: 'booking', label: CAP_LABEL.booking });
  if (obj.has('imoveis')) add(a.filters === 'nao' ? soft : hard, { kind: 'cap', key: 'listings', label: CAP_LABEL.listings });
  if (obj.has('ensinar')) add(a.studentArea === 'nao' ? soft : hard, { kind: 'cap', key: 'lms', label: CAP_LABEL.lms });
  if (obj.has('conteudo')) add(hard, { kind: 'cap', key: 'cms', label: CAP_LABEL.cms });
  if (obj.has('projetos')) add(soft, { kind: 'cap', key: 'gallery', label: CAP_LABEL.gallery });
  if (a.login === 'sim') add(hard, { kind: 'feature', key: 'userArea', label: FEATURE_LABEL.userArea });
  if (a.editContent === 'sim' && !obj.has('conteudo')) add(hard, { kind: 'feature', key: 'adminPanel', label: 'editar o conteúdo pelo painel' });
  if (a.whatsapp === 'sim') add(soft, { kind: 'feature', key: 'whatsapp', label: FEATURE_LABEL.whatsapp });
  const pages = PAGES_NEEDED[a.pages];
  if (pages) add(hard, { kind: 'pages', key: 'pages', value: pages, label: pages > 10 ? 'mais de 10 páginas' : pages === 1 ? 'uma página' : `até ${pages} páginas` });
  const sections = SECTIONS_NEEDED[a.sections];
  if (sections && (!pages || pages === 1)) add(hard, { kind: 'sections', key: 'sections', value: sections, label: sections > 10 ? 'mais de 10 seções' : `até ${sections} seções` });
  return { hard, soft };
}

const featureState = (product, key) => product?.features?.find((f) => f.key === key)?.state || null;

/**
 * Avalia um requisito num tipo. 'ok' = atende de fato; 'confirm' = só como opcional/sob consulta/conflito
 * do cadastro (não é incluído); 'no' = não atende.
 */
function check(req, type, product) {
  if (req.kind === 'cap') {
    if (req.key === 'cms' && type.caps.includes('cms')) return 'ok';
    return type.caps.includes(req.key) ? 'ok' : 'no';
  }
  if (req.kind === 'pages') return (type.limits.pages || 1) >= req.value ? 'ok' : 'no';
  if (req.kind === 'sections') {
    if ((type.limits.pages || 1) > 1) return 'ok'; // site com várias páginas comporta o conteúdo distribuído
    return (type.limits.sections || 0) >= req.value ? 'ok' : 'no';
  }
  if (req.kind === 'feature') {
    if (req.key === 'adminPanel' && type.caps.includes('cms')) return 'ok';
    if (!product) return type.caps.includes(req.key === 'userArea' ? 'accounts' : req.key) ? 'ok' : 'confirm';
    if (type.conflicts?.[req.key]) return 'confirm';
    const st = featureState(product, req.key);
    if (st === 'incluido') return 'ok';
    if (st === 'opcional' || st === 'consulta') return 'confirm';
    return 'no';
  }
  return 'no';
}

function score(type, profile, primary) {
  let s = 0;
  for (const o of profile.objectives || []) s += (o === primary ? 5 : 2) * (type.serves[o] || 0);
  if (profile.segment && type.segments?.includes(profile.segment)) s += 2;
  // Complexidade: prefere o mais simples que atende (sem upsell cego).
  s -= type.tier * 0.8;
  // Estrutura muito maior do que o pedido também pesa (ex.: 10 páginas para quem quer 1).
  const need = PAGES_NEEDED[profile.answers?.pages];
  if (need && type.limits.pages > need * 3) s -= 2;
  // Venda online sem o cliente pedir pagamento é upsell: pesa contra.
  if (type.caps.includes('payments') && !(profile.objectives || []).includes('vender')) s -= 4;
  const sec = SECTIONS_NEEDED[profile.answers?.sections];
  if (sec && sec <= 5 && (type.limits.sections || 0) > 5) s -= 5;
  return s;
}

const money = (c) => (Number.isFinite(c) ? (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : null);

function reasons(type, product, profile, reqs) {
  const out = [];
  const objs = (profile.objectives || []).filter((o) => (type.serves[o] || 0) >= 2);
  if (objs.length) out.push(`Indicado para: ${objs.map((o) => OBJ_LABEL[o].toLowerCase()).join(', ')}.`);
  for (const r of reqs.hard) if (r.kind === 'cap' && check(r, type, product) === 'ok') out.push(`Inclui ${r.label}.`);
  if (product?.pages) out.push(`Estrutura: ${product.pages}`);
  if (product?.revisions) out.push(`Ajustes: ${product.revisions}`);
  if (product?.estimate) out.push(`Prazo: ${product.estimate}`);
  return out;
}

function confirmations(type, product, reqs) {
  const out = [];
  for (const r of [...reqs.hard, ...reqs.soft]) {
    if (r.kind !== 'feature') continue;
    const c = check(r, type, product);
    if (c === 'confirm') {
      const conflict = type.conflicts?.[r.key];
      out.push(conflict ? `${r.label}: sob confirmação comercial (${conflict})` : `${r.label}: opcional ou sob consulta neste produto, não incluído no preço.`);
    }
  }
  return out;
}

/**
 * @param profile  { segment, objectives[], primary, answers{}, budgetMaxCents? }
 * @param catalog  { types: [{ key, name, styles, product }] } — vindo da API (só ativos conferidos)
 * @param currentKey tipo do produto de onde o cliente veio (opcional)
 */
export function recommend(profile = {}, catalog = { types: [] }, currentKey = null) {
  const objectives = (profile.objectives || []).filter((o) => OBJ_LABEL[o]);
  const p = { ...profile, objectives };
  const active = new Map((catalog?.types || []).filter((t) => TYPES[t.key] && !TYPES[t.key].future && t.product?.inStock).map((t) => [t.key, t]));
  if (!objectives.length) {
    return {
      status: 'needs-input',
      message: 'Conte o objetivo principal do site para recomendarmos com segurança. Enquanto isso, veja a comparação dos produtos disponíveis.',
      comparison: [...active.values()].map((t) => ({ key: t.key, name: t.product.name, price: money(t.product.priceCents), pages: t.product.pages, slug: t.product.slug })),
      ranking: [], alternatives: [], current: null, ideal: null
    };
  }
  const primary = objectives.includes(p.primary) ? p.primary : objectives[0];
  const reqs = requirementsFrom(p);

  const evalType = (key) => {
    const type = TYPES[key];
    const entry = active.get(key);
    const product = entry?.product || null;
    const results = reqs.hard.map((r) => ({ r, c: check(r, type, product) }));
    const status = results.some((x) => x.c === 'no') ? 'fails' : results.some((x) => x.c === 'confirm') ? 'partial' : 'meets';
    return {
      key, type, entry, product, status,
      gaps: results.filter((x) => x.c !== 'ok').map((x) => ({ label: x.r.label, state: x.c === 'confirm' ? 'confirmar' : 'não atende' })),
      score: score(type, p, primary)
    };
  };

  const order = (a, b) => b.score - a.score || a.type.tier - b.type.tier || (a.product?.priceCents ?? Infinity) - (b.product?.priceCents ?? Infinity);
  const all = Object.keys(TYPES).map(evalType);
  const activeEval = all.filter((x) => x.entry);

  // Orçamento opcional: só sinaliza (não muda preço nem esconde produto que atende).
  const budgetNote = (x) => (p.budgetMaxCents && x.product && x.product.priceCents > p.budgetMaxCents ? 'Acima da faixa de investimento informada.' : null);
  const card = (x, fit) => ({
    key: x.key,
    fit,
    name: x.product.name,
    slug: x.product.slug,
    price: money(x.product.priceCents),
    priceCents: x.product.priceCents,
    reasons: reasons(x.type, x.product, p, reqs),
    confirm: [...confirmations(x.type, x.product, reqs), ...x.gaps.filter((g) => g.state === 'confirmar').map((g) => `${g.label}: depende de confirmação ou contratação à parte.`)].filter((v, i, arr) => arr.indexOf(v) === i),
    budget: budgetNote(x)
  });

  const meets = activeEval.filter((x) => x.status === 'meets').sort(order);
  const partial = activeEval.filter((x) => x.status === 'partial').sort(order);
  // Ideal entre TODOS os tipos (inclusive futuros) que atendem as capacidades, sem considerar cadastro.
  const capOnly = all.filter((x) => reqs.hard.every((r) => r.kind === 'feature' || check(r, x.type, null) === 'ok')).sort(order);
  const idealX = capOnly[0] || null;
  const ideal = idealX
    ? {
        key: idealX.key,
        name: idealX.type.name,
        available: Boolean(idealX.entry) && idealX.status !== 'fails',
        message: idealX.entry
          ? null
          : `O tipo mais adequado ao que você descreveu é ${idealX.type.name}, que ainda não está disponível na loja. Ele depende de orçamento sob consulta.`
      }
    : null;

  const ranking = meets.slice(0, 3).map((x, i) => card(x, i === 0 ? 'recomendado' : 'alternativa'));
  const alternatives = partial.slice(0, 2).map((x) => card(x, 'com-confirmacao'));
  const cur = currentKey && TYPES[currentKey] ? all.find((x) => x.key === currentKey) : null;
  const current = cur
    ? { key: cur.key, name: cur.product?.name || cur.type.name, meets: cur.status === 'meets', gaps: cur.gaps, available: Boolean(cur.entry) }
    : null;

  let status = 'ok';
  let message = null;
  if (!ranking.length) {
    status = 'no-match';
    message = ideal && !ideal.available
      ? `${ideal.message} Hoje nenhum produto disponível atende todos os requisitos que você marcou${alternatives.length ? '; abaixo, opções que atendem só com itens opcionais ou sob confirmação.' : '.'}`
      : alternatives.length
      ? 'Nenhum produto disponível atende tudo o que você marcou como incluído no preço. Alguns atendem com itens opcionais ou sob confirmação, listados abaixo.'
      : 'Nenhum produto disponível na loja hoje atende todos os requisitos que você marcou. Fale com a equipe para um orçamento sob consulta: não vamos forçar um pacote que não resolve.';
  } else if (ideal && !ideal.available && ideal.key !== ranking[0].key) {
    message = ideal.message;
  }
  return { status, message, primary, requirements: reqs, ranking, alternatives, current, ideal };
}
