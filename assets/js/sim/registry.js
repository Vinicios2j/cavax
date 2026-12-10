// Simulador de sites — REGISTRO CENTRAL (fonte única do que cada tipo de demonstração é e faz).
//
// - `key` é estável e igual à do backend (src/config/simulator-types.js). A ligação com o produto real
//   (slug + SKU, preço, prazo, recursos incluídos/opcionais) NÃO está aqui: vem da API /simulator/catalog,
//   configurada no painel. Aqui ficam só a capacidade da DEMONSTRAÇÃO e as regras do recomendador.
// - `caps`: o que o tipo de site entrega por natureza (ex.: carrinho, agendamento). Recursos comerciais que
//   variam no cadastro (WhatsApp, painel, banco, área de usuários) são lidos do produto e podem ser
//   marcados como `conflicts` quando o próprio cadastro se contradiz (ver docs/simulador-pendencias-catalogo.md).
// - `future: true`: tipo ainda sem produto. Nunca é oferecido; o recomendador só diz "depende de consulta".

export const STYLES = [
  { key: 'imersivo', label: 'Imersivo 3D', short: 'Profundidade, cena 3D interativa e transições.' },
  { key: 'moderno', label: 'Moderno 2D', short: 'Editorial, tipografia forte e leitura impecável.' },
  { key: 'hibrido', label: 'Híbrido', short: 'Layout 2D refinado com 3D em pontos estratégicos.' }
];

export const OBJECTIVES = [
  { key: 'divulgar', label: 'Divulgar a empresa' },
  { key: 'contatos', label: 'Captar contatos e pedidos de orçamento' },
  { key: 'campanha', label: 'Página para campanha de anúncios' },
  { key: 'projetos', label: 'Mostrar projetos e trabalhos' },
  { key: 'conteudo', label: 'Publicar artigos e conteúdo' },
  { key: 'vender', label: 'Vender e receber pagamentos no site' },
  { key: 'catalogo', label: 'Mostrar catálogo (sem pagamento no site)' },
  { key: 'pedidos', label: 'Receber pedidos de comida' },
  { key: 'agendar', label: 'Agendar horários' },
  { key: 'imoveis', label: 'Divulgar imóveis' },
  { key: 'ensinar', label: 'Ensinar / oferecer cursos' }
];

// Segmentos: rótulo, objetivos sugeridos e paleta inicial (a marca do cliente pode trocar as 3 cores).
export const SEGMENTS = [
  { key: 'moda', label: 'Moda e roupas', objectives: ['divulgar', 'catalogo'], palette: ['#1F2A44', '#E8D5C4', '#C2593F'] },
  { key: 'barbearia', label: 'Barbearia', objectives: ['divulgar', 'contatos'], palette: ['#1C1917', '#F5F0E6', '#B45309'] },
  { key: 'beleza', label: 'Salão e estética', objectives: ['divulgar', 'contatos'], palette: ['#4A2C3A', '#FBF1EE', '#D9839B'] },
  { key: 'saude', label: 'Saúde e clínicas', objectives: ['divulgar', 'contatos'], palette: ['#0F4C5C', '#F2F8F7', '#2BA59B'] },
  { key: 'alimentacao', label: 'Restaurante, café e lanchonete', objectives: ['divulgar', 'contatos'], palette: ['#3B1F14', '#FFF4E6', '#E4572E'] },
  { key: 'fotografia', label: 'Fotografia', objectives: ['projetos', 'contatos'], palette: ['#111111', '#F4F1EC', '#9C6B3F'] },
  { key: 'arquitetura', label: 'Arquitetura e interiores', objectives: ['projetos', 'contatos'], palette: ['#2E3532', '#EFEDE7', '#8A9A5B'] },
  { key: 'design', label: 'Design e criação', objectives: ['projetos', 'contatos'], palette: ['#14112B', '#F6F4FF', '#6C4CF5'] },
  { key: 'juridico', label: 'Advocacia, contabilidade e consultoria', objectives: ['divulgar', 'contatos'], palette: ['#14213D', '#F5F3EE', '#A6894B'] },
  { key: 'imobiliaria', label: 'Imobiliária e corretores', objectives: ['imoveis', 'contatos'], palette: ['#123B33', '#F3F6F4', '#D49A3A'] },
  { key: 'educacao', label: 'Educação e cursos', objectives: ['ensinar', 'divulgar'], palette: ['#1D3557', '#F1FAEE', '#E76F51'] },
  { key: 'fitness', label: 'Academia e esportes', objectives: ['divulgar', 'contatos'], palette: ['#101418', '#EEF2F0', '#22C55E'] },
  { key: 'oficina', label: 'Oficina mecânica', objectives: ['divulgar', 'contatos'], palette: ['#1B1F24', '#F2F3F5', '#E0A100'] },
  { key: 'assistencia', label: 'Assistência técnica', objectives: ['divulgar', 'contatos'], palette: ['#0F1B2D', '#F1F5FA', '#1E88E5'] },
  { key: 'tecnologia', label: 'Tecnologia e software', objectives: ['divulgar', 'contatos'], palette: ['#0B1220', '#EEF3FF', '#3B82F6'] },
  { key: 'pet', label: 'Pet shop e veterinária', objectives: ['divulgar', 'contatos'], palette: ['#24324A', '#FFF8EC', '#F2A541'] },
  { key: 'varejo', label: 'Comércio e varejo', objectives: ['divulgar', 'catalogo'], palette: ['#1E293B', '#F8FAFC', '#EA580C'] },
  { key: 'outro', label: 'Outro', objectives: [], palette: ['#1F2937', '#F9FAFB', '#2563EB'] }
];

// Capacidades da DEMONSTRAÇÃO (o que o tipo de site é). Recursos comerciais variáveis ficam no produto.
// serves: aderência 0–3 a cada objetivo. tier: complexidade (desempate pelo mais simples que atende).
export const TYPES = {
  'landing-express': {
    name: 'Landing Page Express', family: 'landing', tier: 1, future: false,
    limits: { pages: 1, sections: 5 },
    caps: ['forms', 'seo', 'social'],
    serves: { divulgar: 3, contatos: 3, campanha: 2, catalogo: 1, projetos: 1 },
    segments: ['barbearia', 'beleza', 'saude', 'alimentacao', 'fitness', 'pet', 'juridico', 'moda', 'varejo', 'oficina', 'assistencia'],
    animations: 'leve',
    conflicts: { whatsapp: 'A descrição cita botão de WhatsApp, mas a tabela marca "Opcional (cobrado à parte)".' },
    structure: ['Início com chamada', 'Apresentação/oferta', 'Serviços e benefícios', 'Diferenciais ou perguntas', 'Contato com formulário']
  },
  'landing-premium': {
    name: 'Landing Page Premium', family: 'landing', tier: 2, future: false,
    limits: { pages: 1, sections: 10 },
    caps: ['forms', 'seo', 'social', 'animations', 'tracking'],
    serves: { campanha: 3, contatos: 3, divulgar: 2, catalogo: 1 },
    segments: ['saude', 'juridico', 'tecnologia', 'educacao', 'fitness', 'beleza'],
    animations: 'incluida',
    conflicts: {
      whatsapp: 'A descrição cita integração com WhatsApp, mas a tabela marca "Opcional (cobrado à parte)".',
      databaseAccess: 'Propriedade marca "Acesso ao banco: Incluído", mas banco de dados está "Não incluído".'
    },
    structure: ['Início', 'Apresentação', 'Problema', 'Solução', 'Benefícios', 'Oferta', 'Diferenciais', 'Como funciona', 'Perguntas', 'Contato']
  },
  institucional: {
    name: 'Site Institucional', family: 'institucional', tier: 3, future: false,
    limits: { pages: 6 },
    caps: ['forms', 'seo', 'social', 'multiPage', 'analytics'],
    serves: { divulgar: 3, contatos: 2, catalogo: 1, projetos: 1 },
    segments: ['juridico', 'saude', 'tecnologia', 'arquitetura', 'barbearia', 'varejo', 'pet', 'oficina', 'assistencia'],
    animations: 'leve',
    conflicts: {
      whatsapp: 'A descrição cita integração com WhatsApp, mas a tabela marca "Opcional (cobrado à parte)".',
      adminAccess: 'Propriedade marca acesso administrativo e ao banco como incluídos, mas painel e banco estão "Não incluído".'
    },
    structure: ['Início', 'Sobre', 'Serviços', 'Diferenciais', 'Perguntas', 'Contato']
  },
  personalizado: {
    name: 'Site Personalizado Premium', family: 'personalizado', tier: 5, future: false,
    limits: { pages: 10 },
    caps: ['forms', 'seo', 'social', 'multiPage', 'analytics', 'animations', 'custom'],
    serves: { divulgar: 3, contatos: 2, projetos: 2, campanha: 1 },
    segments: ['tecnologia', 'arquitetura', 'juridico', 'saude', 'design'],
    animations: 'incluida',
    conflicts: {
      adminPanel: 'A tabela marca painel administrativo como incluído, mas "Serviços opcionais" também o lista à parte.',
      database: 'A tabela marca banco de dados como incluído, mas "Serviços opcionais" também o lista à parte.',
      userArea: 'A tabela marca área de usuários como incluída, mas "Serviços opcionais" também a lista à parte.'
    },
    structure: ['Início', 'Sobre', 'Soluções', 'Solução em detalhe', 'Projetos', 'Diferenciais', 'Processo', 'Perguntas', 'Contato', 'Área do cliente (demonstrativa)']
  },
  portfolio: {
    name: 'Site de Portfólio Profissional', family: 'portfolio', tier: 2, future: false,
    limits: { pages: 4 },
    caps: ['forms', 'seo', 'social', 'multiPage', 'gallery'],
    serves: { projetos: 3, contatos: 2, divulgar: 1 },
    segments: ['fotografia', 'arquitetura', 'design'],
    animations: 'leve',
    conflicts: {
      whatsapp: 'A descrição cita integração com WhatsApp, mas a tabela marca "Opcional (cobrado à parte)".',
      adminPanel: 'A tabela marca painel administrativo como incluído, mas "Custos adicionais" também o lista à parte.'
    },
    structure: ['Início', 'Sobre', 'Projetos (galeria com filtros)', 'Contato']
  },
  blog: {
    name: 'Blog Profissional', family: 'blog', tier: 3, future: false,
    limits: { pages: 7 },
    caps: ['forms', 'seo', 'social', 'multiPage', 'cms', 'search', 'analytics'],
    serves: { conteudo: 3, divulgar: 2, contatos: 1 },
    segments: ['saude', 'juridico', 'tecnologia', 'educacao', 'fitness', 'pet'],
    animations: 'leve',
    conflicts: {},
    structure: ['Início', 'Artigos', 'Artigo', 'Categorias', 'Sobre', 'Contato', 'Privacidade']
  },
  // ---------------------------------------------------------------- tipos futuros (sem produto)
  'loja-express': {
    name: 'Loja Virtual Express', family: 'loja', tier: 4, future: true,
    limits: { pages: 6 }, caps: ['multiPage', 'catalog', 'cart', 'payments'],
    serves: { vender: 3, catalogo: 2, divulgar: 1 }, segments: ['moda', 'varejo', 'pet'], animations: 'leve', conflicts: {},
    structure: ['Vitrine', 'Categoria', 'Produto', 'Carrinho', 'Checkout (simulado)', 'Pedido']
  },
  'loja-premium': {
    name: 'Loja Virtual Premium', family: 'loja', tier: 6, future: true,
    limits: { pages: 9 }, caps: ['multiPage', 'catalog', 'cart', 'payments', 'filters', 'accounts', 'adminProducts'],
    serves: { vender: 3, catalogo: 2, divulgar: 1 }, segments: ['moda', 'varejo', 'pet', 'tecnologia'], animations: 'incluida', conflicts: {},
    structure: ['Vitrine', 'Catálogo com filtros', 'Produto', 'Carrinho', 'Checkout (simulado)', 'Conta', 'Pedidos', 'Painel de produtos', 'Painel de pedidos']
  },
  catalogo: {
    name: 'Catálogo Digital', family: 'catalogo', tier: 3, future: true,
    limits: { pages: 4 }, caps: ['multiPage', 'catalog', 'quote'],
    serves: { catalogo: 3, contatos: 2, divulgar: 2 }, segments: ['moda', 'varejo', 'pet', 'arquitetura'], animations: 'leve', conflicts: {},
    structure: ['Vitrine', 'Categorias e busca', 'Produto', 'Pedido de orçamento']
  },
  agendamento: {
    name: 'Site com Agendamento', family: 'agendamento', tier: 4, future: true,
    limits: { pages: 5 }, caps: ['multiPage', 'booking'],
    serves: { agendar: 3, divulgar: 2, contatos: 1 }, segments: ['barbearia', 'beleza', 'saude', 'fitness', 'pet'], animations: 'leve', conflicts: {},
    structure: ['Início', 'Serviços', 'Profissionais', 'Agendar', 'Gestão (demonstrativa)']
  },
  cardapio: {
    name: 'Cardápio Digital com Pedidos', family: 'cardapio', tier: 3, future: true,
    limits: { pages: 4 }, caps: ['catalog', 'cart', 'foodOrders'],
    serves: { pedidos: 3, divulgar: 1, catalogo: 1 }, segments: ['alimentacao'], animations: 'leve', conflicts: {},
    structure: ['Cardápio', 'Item e opções', 'Sacola', 'Resumo do pedido (simulado)']
  },
  imobiliario: {
    name: 'Site Imobiliário', family: 'imobiliario', tier: 4, future: true,
    limits: { pages: 5 }, caps: ['multiPage', 'listings', 'filters'],
    serves: { imoveis: 3, contatos: 2, divulgar: 1 }, segments: ['imobiliaria'], animations: 'leve', conflicts: {},
    structure: ['Início', 'Imóveis com filtros', 'Ficha do imóvel', 'Favoritos', 'Contato']
  },
  cursos: {
    name: 'Portal de Cursos', family: 'cursos', tier: 5, future: true,
    limits: { pages: 6 }, caps: ['multiPage', 'lms', 'accounts'],
    serves: { ensinar: 3, conteudo: 1, divulgar: 1 }, segments: ['educacao', 'fitness', 'tecnologia'], animations: 'leve', conflicts: {},
    structure: ['Vitrine de cursos', 'Curso', 'Área do aluno', 'Aula', 'Progresso', 'Gestão (demonstrativa)']
  }
};

export const TYPE_KEYS = Object.keys(TYPES);

// Recursos comerciais lidos do produto (chaves do cadastro "Condições comerciais").
export const FEATURE_LABEL = {
  whatsapp: 'WhatsApp',
  adminPanel: 'Painel administrativo',
  database: 'Banco de dados',
  userArea: 'Área de usuários',
  forms: 'Formulário',
  seo: 'SEO',
  responsive: 'Layout responsivo',
  adminAccess: 'Acesso administrativo',
  databaseAccess: 'Acesso ao banco'
};

// Capacidades da demonstração em linguagem do cliente.
export const CAP_LABEL = {
  payments: 'pagamento online', cart: 'carrinho de compras', catalog: 'catálogo de produtos', quote: 'pedido de orçamento',
  booking: 'agendamento de horários', foodOrders: 'pedidos de comida', listings: 'listagem de imóveis com filtros', lms: 'área do aluno',
  cms: 'publicação de artigos pelo painel', multiPage: 'várias páginas', gallery: 'galeria de projetos', animations: 'animações personalizadas',
  tracking: 'Google Analytics e Meta Pixel', accounts: 'contas de clientes', filters: 'filtros avançados', search: 'busca interna'
};
