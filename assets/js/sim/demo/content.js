/* Simulador de sites — CONTEÚDO DE DEMONSTRAÇÃO por segmento (texto fictício e genérico, sem números,
 * certificações, depoimentos, endereços ou resultados inventados). Preços de itens são "valores de exemplo".
 * As chaves de segmento são as mesmas de assets/js/sim/registry.js (conferido em teste).
 * Script clássico: roda dentro da prévia isolada (iframe sem acesso ao site da CAVAX). */
(function () {
  'use strict';
  var S = {};
  function seg(key, d) { S[key] = d; }

  seg('moda', {
    noun: 'loja de moda', motif: 'shirt', offer: 'peças', pro: 'consultora de estilo',
    hero: ['Roupas que acompanham o seu ritmo', 'Estilo para todos os dias', 'Coleção nova, escolhas fáceis'],
    lead: 'Peças selecionadas com cuidado, provador sem pressa e atendimento que ajuda a montar o look certo.',
    services: [['Coleções da estação', 'Peças novas a cada temporada, com tamanhos variados.'], ['Consultoria de estilo', 'Ajuda para combinar peças e montar looks.'], ['Ajustes e barra', 'Pequenos ajustes para a peça cair bem.'], ['Lista de presentes', 'Separe peças para datas especiais.'], ['Retirada na loja', 'Escolha online e retire quando quiser.'], ['Atendimento por mensagem', 'Tire dúvidas de tamanho e disponibilidade.']],
    cats: ['Feminino', 'Masculino', 'Acessórios', 'Básicos'],
    items: [['Camisa de linho', 0, 18990], ['Vestido midi', 0, 24990], ['Calça alfaiataria', 1, 21990], ['Jaqueta jeans', 1, 27990], ['Bolsa de couro', 2, 31990], ['Cinto trançado', 2, 8990], ['Camiseta básica', 3, 6990], ['Moletom leve', 3, 15990]],
    articles: ['Como montar um guarda-roupa versátil', 'Tecidos leves para o calor', 'Cuidados para as peças durarem mais', 'Cores que combinam entre si', 'Básicos que nunca saem de moda', 'Como escolher o tamanho certo'],
    projects: ['Editorial de verão', 'Coleção cápsula', 'Lookbook de inverno', 'Vitrine temática', 'Campanha de lançamento', 'Peças sob medida']
  });
  seg('barbearia', {
    noun: 'barbearia', motif: 'scissors', offer: 'cortes', pro: 'barbeiro',
    hero: ['Corte, barba e um tempo para você', 'Tradição e cuidado em cada detalhe', 'Seu visual em boas mãos'],
    lead: 'Ambiente tranquilo, profissionais atenciosos e serviços pensados para quem gosta de se cuidar.',
    services: [['Corte clássico', 'Tesoura e máquina, do jeito que você pedir.'], ['Barba completa', 'Toalha quente, navalha e acabamento.'], ['Corte e barba', 'O combo para sair renovado.'], ['Pigmentação', 'Realce para barba e cabelo.'], ['Sobrancelha', 'Acabamento discreto e natural.'], ['Hidratação', 'Cuidado para fios e barba.']],
    cats: ['Cabelo', 'Barba', 'Combos', 'Cuidados'],
    items: [['Pomada modeladora', 3, 4990], ['Óleo para barba', 3, 5990], ['Shampoo para barba', 3, 3990], ['Pente de madeira', 3, 2990], ['Balm pós-barba', 3, 4590], ['Kit presente', 2, 12990], ['Cera matte', 3, 4490], ['Navalha de viagem', 3, 6990]],
    articles: ['Como manter o corte em casa', 'Cuidados diários com a barba', 'Qual corte combina com seu rosto', 'Produtos certos para cada tipo de fio', 'Com que frequência aparar a barba', 'Dicas para a primeira barba'],
    projects: ['Degradê navalhado', 'Barba desenhada', 'Corte social', 'Texturizado', 'Pompadour', 'Buzz cut']
  });
  seg('beleza', {
    noun: 'salão de beleza', motif: 'flower', offer: 'tratamentos', pro: 'profissional',
    hero: ['Beleza com cuidado e calma', 'Um momento só seu', 'Cuidado que aparece no espelho'],
    lead: 'Serviços de cabelo, unhas e estética em um ambiente acolhedor, com atenção a cada detalhe.',
    services: [['Corte e escova', 'Corte personalizado e finalização.'], ['Coloração', 'Tons pensados para você.'], ['Manicure e pedicure', 'Cuidado completo para as unhas.'], ['Design de sobrancelhas', 'Formato que valoriza o olhar.'], ['Limpeza de pele', 'Pele limpa e renovada.'], ['Penteados', 'Para eventos e ocasiões especiais.']],
    cats: ['Cabelo', 'Unhas', 'Estética', 'Maquiagem'],
    items: [['Máscara capilar', 0, 7990], ['Óleo reparador', 0, 6490], ['Kit de esmaltes', 1, 4990], ['Base fortalecedora', 1, 2990], ['Sérum facial', 2, 11990], ['Protetor solar', 2, 6990], ['Pincel de maquiagem', 3, 3990], ['Paleta de sombras', 3, 8990]],
    articles: ['Rotina simples de cuidados com a pele', 'Como manter a cor do cabelo', 'Unhas fortes: o que ajuda', 'Preparando a pele para a maquiagem', 'Cuidados após a coloração', 'Penteados fáceis para o dia a dia'],
    projects: ['Noiva clássica', 'Loiro iluminado', 'Corte bob', 'Nail art minimalista', 'Make para festa', 'Ondas naturais']
  });
  seg('saude', {
    noun: 'clínica', motif: 'heart', offer: 'consultas', pro: 'profissional de saúde',
    hero: ['Cuidado de perto, sem pressa', 'Saúde com atenção e clareza', 'Atendimento humano e organizado'],
    lead: 'Atendimento com escuta atenta, explicações claras e acompanhamento em cada etapa do cuidado.',
    services: [['Consultas', 'Avaliação com tempo para ouvir você.'], ['Exames de rotina', 'Acompanhamento preventivo.'], ['Retornos', 'Acompanhamento do tratamento.'], ['Orientação', 'Explicações claras sobre cada etapa.'], ['Teleatendimento', 'Quando for adequado ao caso.'], ['Encaminhamentos', 'Indicação de outros profissionais quando preciso.']],
    cats: ['Consultas', 'Exames', 'Prevenção', 'Orientação'],
    items: [['Kit de higiene', 3, 3990], ['Garrafa térmica', 3, 4990], ['Agenda de cuidados', 3, 2990], ['Livro de receitas leves', 3, 5990], ['Termômetro digital', 3, 3490], ['Bolsa térmica', 3, 3990], ['Organizador de remédios', 3, 2490], ['Tapete de alongamento', 3, 8990]],
    articles: ['Quando procurar um especialista', 'Hábitos simples para o dia a dia', 'Como se preparar para uma consulta', 'A importância dos exames de rotina', 'Sono e bem-estar', 'Hidratação no verão'],
    projects: ['Recepção acolhedora', 'Consultório reformado', 'Sala de exames', 'Espaço kids', 'Área de espera', 'Fachada']
  });
  seg('alimentacao', {
    noun: 'restaurante', motif: 'plate', offer: 'pratos', pro: 'chef',
    hero: ['Comida feita com calma e sabor', 'Ingredientes frescos, receitas da casa', 'Sente-se, a mesa está pronta'],
    lead: 'Pratos preparados na hora, ingredientes escolhidos com cuidado e um cardápio que muda com a estação.',
    services: [['Almoço executivo', 'Pratos do dia de segunda a sexta.'], ['Jantar à la carte', 'Cardápio completo da casa.'], ['Retirada', 'Peça e retire no balcão.'], ['Eventos', 'Espaço para comemorações.'], ['Cafés especiais', 'Grãos selecionados e métodos variados.'], ['Sobremesas da casa', 'Doces feitos aqui.']],
    cats: ['Entradas', 'Pratos principais', 'Sobremesas', 'Bebidas'],
    items: [['Bruschetta de tomate', 0, 2890], ['Caldo verde', 0, 2490], ['Risoto de cogumelos', 1, 5890], ['Filé ao molho de ervas', 1, 6990], ['Massa ao pesto', 1, 4990], ['Pudim da casa', 2, 1890], ['Torta de limão', 2, 1990], ['Suco natural', 3, 1290], ['Café coado', 3, 790]],
    articles: ['O segredo de um bom caldo', 'Ingredientes da estação', 'Como harmonizar pratos e bebidas', 'A história do nosso pudim', 'Cafés: métodos de preparo', 'Massas frescas em casa'],
    projects: ['Salão principal', 'Prato da estação', 'Cozinha aberta', 'Mesa para eventos', 'Balcão de cafés', 'Sobremesas']
  });
  seg('fotografia', {
    noun: 'estúdio de fotografia', motif: 'camera', offer: 'ensaios', pro: 'fotógrafo',
    hero: ['Imagens que contam a sua história', 'Luz, tempo e olhar atento', 'Fotografia com sensibilidade'],
    lead: 'Ensaios, eventos e retratos com direção tranquila e entrega cuidadosa de cada imagem.',
    services: [['Ensaios pessoais', 'Retratos com direção leve.'], ['Eventos', 'Cobertura discreta do começo ao fim.'], ['Produtos', 'Fotos para catálogo e redes.'], ['Corporativo', 'Retratos para equipes.'], ['Gestante e família', 'Momentos para guardar.'], ['Edição', 'Tratamento cuidadoso das imagens.']],
    cats: ['Retratos', 'Eventos', 'Produtos', 'Corporativo'],
    items: [['Impressão fine art', 3, 15990], ['Álbum de couro', 3, 49990], ['Quadro emoldurado', 3, 24990], ['Pen drive personalizado', 3, 8990], ['Calendário de fotos', 3, 6990], ['Caixa de memórias', 3, 18990], ['Cartões impressos', 3, 4990], ['Moldura de mesa', 3, 5990]],
    articles: ['Como se preparar para um ensaio', 'Luz natural: melhores horários', 'O que vestir nas fotos', 'Impressão: por que vale a pena', 'Por trás de um ensaio', 'Escolhendo o local das fotos'],
    projects: ['Retrato ao entardecer', 'Casamento no campo', 'Linha de cosméticos', 'Equipe de escritório', 'Ensaio de família', 'Retrato em estúdio']
  });
  seg('arquitetura', {
    noun: 'escritório de arquitetura', motif: 'building', offer: 'projetos', pro: 'arquiteto',
    hero: ['Espaços pensados para quem vive neles', 'Arquitetura com propósito', 'Do esboço à obra pronta'],
    lead: 'Projetos residenciais e comerciais que equilibram função, luz e materiais, com acompanhamento em cada fase.',
    services: [['Projeto residencial', 'Casas e apartamentos sob medida.'], ['Interiores', 'Ambientes funcionais e acolhedores.'], ['Projeto comercial', 'Lojas, escritórios e consultórios.'], ['Reformas', 'Planejamento para reformar sem sustos.'], ['Acompanhamento de obra', 'Visitas e orientação técnica.'], ['Consultoria', 'Estudo rápido de viabilidade.']],
    cats: ['Residencial', 'Interiores', 'Comercial', 'Reformas'],
    items: [['Luminária pendente', 2, 38990], ['Mesa lateral', 1, 45990], ['Vaso cerâmico', 1, 12990], ['Tapete de lã', 1, 89990], ['Poltrona', 1, 129990], ['Estante modular', 1, 99990], ['Espelho redondo', 1, 34990], ['Cortina de linho', 1, 29990]],
    articles: ['Como planejar uma reforma', 'Luz natural nos ambientes', 'Materiais que envelhecem bem', 'Integração de cozinha e sala', 'Pequenos espaços bem resolvidos', 'O que é um projeto executivo'],
    projects: ['Casa Pátio', 'Apartamento Luz', 'Escritório Integrado', 'Loja Conceito', 'Varanda Verde', 'Cozinha Aberta']
  });
  seg('design', {
    noun: 'estúdio de design', motif: 'pen', offer: 'projetos', pro: 'designer',
    hero: ['Design que organiza ideias', 'Marcas claras e memoráveis', 'Forma a serviço da mensagem'],
    lead: 'Identidade visual, interfaces e materiais gráficos criados a partir de uma escuta cuidadosa do seu negócio.',
    services: [['Identidade visual', 'Logo, cores e tipografia.'], ['Design de interfaces', 'Telas claras e fáceis de usar.'], ['Embalagens', 'Rótulos e caixas.'], ['Materiais gráficos', 'Cartões, folders e apresentações.'], ['Redes sociais', 'Modelos de postagem.'], ['Direção de arte', 'Coerência visual em campanhas.']],
    cats: ['Marcas', 'Interfaces', 'Embalagens', 'Editorial'],
    items: [['Pôster ilustrado', 3, 8990], ['Caderno pontilhado', 3, 4990], ['Kit de adesivos', 3, 2990], ['Ecobag estampada', 3, 5990], ['Caneca autoral', 3, 4590], ['Calendário de mesa', 3, 3990], ['Bloco de notas', 3, 2490], ['Print numerado', 3, 12990]],
    articles: ['O que forma uma identidade visual', 'Como escolher tipografia', 'Paletas de cor sem erro', 'Design de interfaces acessíveis', 'Quando renovar a marca', 'Briefing: por onde começar'],
    projects: ['Marca Aurora', 'App Rota', 'Embalagem Mel', 'Revista Norte', 'Sistema Vértice', 'Campanha Brisa']
  });
  seg('juridico', {
    noun: 'escritório', motif: 'scale', offer: 'atendimentos', pro: 'especialista',
    hero: ['Orientação clara para decisões importantes', 'Atendimento próximo e organizado', 'Seu caso tratado com atenção'],
    lead: 'Atendimento consultivo, linguagem simples e acompanhamento organizado de cada demanda.',
    services: [['Consultoria preventiva', 'Orientação antes do problema.'], ['Contratos', 'Elaboração e revisão.'], ['Empresas', 'Rotinas e obrigações do negócio.'], ['Pessoas físicas', 'Atendimento individual.'], ['Planejamento', 'Organização de documentos e prazos.'], ['Atendimento online', 'Reuniões por vídeo quando possível.']],
    cats: ['Empresas', 'Pessoas', 'Contratos', 'Consultoria'],
    items: [['Modelo de checklist', 3, 4990], ['Guia de documentos', 3, 2990], ['Planilha de prazos', 3, 3990], ['Agenda executiva', 3, 6990], ['Pasta organizadora', 3, 3490], ['E-book introdutório', 3, 1990], ['Caneta tinteiro', 3, 15990], ['Bloco timbrado', 3, 2490]],
    articles: ['Documentos que toda empresa deve guardar', 'Como ler um contrato com atenção', 'Prazos: como se organizar', 'Quando buscar orientação', 'Rotina fiscal do pequeno negócio', 'Perguntas antes de assinar'],
    projects: ['Reestruturação de contratos', 'Organização documental', 'Rotina para pequenas empresas', 'Guia de boas práticas', 'Treinamento interno', 'Planejamento anual']
  });
  seg('imobiliaria', {
    noun: 'imobiliária', motif: 'house', offer: 'imóveis', pro: 'corretor',
    hero: ['Encontre o lugar certo para você', 'Imóveis escolhidos com critério', 'Do primeiro contato às chaves'],
    lead: 'Atendimento atento para comprar, vender ou alugar, com informações claras sobre cada imóvel.',
    services: [['Venda', 'Avaliação e divulgação do imóvel.'], ['Locação', 'Busca de inquilinos e contratos.'], ['Avaliação', 'Estimativa de valor de mercado.'], ['Documentação', 'Orientação sobre papéis e etapas.'], ['Visitas guiadas', 'Agendadas no melhor horário.'], ['Administração', 'Acompanhamento de aluguéis.']],
    cats: ['Apartamentos', 'Casas', 'Comerciais', 'Terrenos'],
    items: [['Guia do comprador', 3, 1990], ['Checklist de mudança', 3, 990], ['Planner de reforma', 3, 2990], ['Kit chaveiros', 3, 3990], ['Mapa decorativo', 3, 6990], ['Capacho personalizado', 3, 8990], ['Organizador de chaves', 3, 5990], ['Caixa de mudança', 3, 1990]],
    articles: ['Comprar ou alugar: como decidir', 'Documentos para comprar um imóvel', 'Como avaliar um bairro', 'Preparando o imóvel para vender', 'Visita ao imóvel: o que observar', 'Financiamento: primeiros passos'],
    projects: ['Apartamento Vista', 'Casa Jardim', 'Sala Comercial Centro', 'Cobertura Sol', 'Studio Compacto', 'Terreno Plano']
  });
  seg('educacao', {
    noun: 'escola', motif: 'book', offer: 'cursos', pro: 'professor',
    hero: ['Aprender com método e constância', 'Conhecimento que vira prática', 'Cursos para o próximo passo'],
    lead: 'Turmas organizadas, material claro e acompanhamento para quem quer aprender de verdade.',
    services: [['Cursos livres', 'Conteúdo direto ao ponto.'], ['Aulas particulares', 'Ritmo ajustado ao aluno.'], ['Turmas online', 'Aulas ao vivo e gravadas.'], ['Reforço escolar', 'Apoio nas matérias.'], ['Preparatórios', 'Rotina de estudos e simulados.'], ['Oficinas', 'Encontros práticos e curtos.']],
    cats: ['Idiomas', 'Tecnologia', 'Negócios', 'Criatividade'],
    items: [['Caderno de estudos', 3, 3490], ['Kit marca-texto', 3, 2490], ['Planner de estudos', 3, 4490], ['Fone para aulas', 3, 12990], ['Suporte para notebook', 3, 8990], ['Mochila', 3, 15990], ['Garrafa', 3, 3990], ['Luminária de mesa', 3, 9990]],
    articles: ['Como montar uma rotina de estudos', 'Técnicas para memorizar melhor', 'Estudar online com foco', 'Como escolher um curso', 'Pausas que ajudam a aprender', 'Revisão espaçada na prática'],
    projects: ['Turma de inglês', 'Oficina de escrita', 'Curso de planilhas', 'Clube de leitura', 'Feira de ciências', 'Projeto de robótica']
  });
  seg('fitness', {
    noun: 'academia', motif: 'dumbbell', offer: 'treinos', pro: 'professor',
    hero: ['Treine com orientação e constância', 'Movimento para todas as fases', 'Seu treino, do seu jeito'],
    lead: 'Espaço equipado, aulas em grupo e professores atentos para você evoluir com segurança.',
    services: [['Musculação', 'Treinos acompanhados.'], ['Aulas em grupo', 'Funcional, dança e alongamento.'], ['Avaliação física', 'Ponto de partida do treino.'], ['Treino personalizado', 'Atenção individual.'], ['Pilates', 'Força e postura.'], ['Corrida orientada', 'Grupos ao ar livre.']],
    cats: ['Acessórios', 'Roupas', 'Suplementos', 'Equipamentos'],
    items: [['Garrafa térmica', 0, 4990], ['Toalha de treino', 0, 2990], ['Legging', 1, 11990], ['Camiseta dry', 1, 6990], ['Coqueteleira', 2, 2990], ['Elástico de resistência', 3, 3990], ['Corda de pular', 3, 2990], ['Tapete de yoga', 3, 8990]],
    articles: ['Como começar a treinar', 'Alongamento antes ou depois?', 'Descanso também é treino', 'Treinos curtos que funcionam', 'Postura no dia a dia', 'Hidratação durante o exercício'],
    projects: ['Sala de musculação', 'Estúdio de pilates', 'Área funcional', 'Grupo de corrida', 'Aula de dança', 'Espaço de alongamento']
  });
  seg('oficina', {
    noun: 'oficina mecânica', motif: 'wrench', offer: 'serviços', pro: 'mecânico',
    hero: ['Seu carro em boas mãos', 'Manutenção com transparência', 'Diagnóstico claro, serviço bem feito'],
    lead: 'Atendimento organizado, orçamento explicado antes do serviço e acompanhamento do seu veículo.',
    services: [['Revisão preventiva', 'Itens conferidos conforme o plano do veículo.'], ['Troca de óleo e filtros', 'Produtos indicados para o seu motor.'], ['Freios e suspensão', 'Inspeção e troca de peças com desgaste.'], ['Diagnóstico eletrônico', 'Leitura de falhas com equipamento adequado.'], ['Alinhamento e balanceamento', 'Direção estável e pneus durando mais.'], ['Ar-condicionado', 'Limpeza e verificação do sistema.']],
    cats: ['Manutenção', 'Freios', 'Motor', 'Acessórios'],
    items: [['Óleo sintético 1 L', 0, 5990], ['Filtro de óleo', 0, 3490], ['Pastilha de freio', 1, 12990], ['Disco de freio', 1, 18990], ['Vela de ignição', 2, 2990], ['Correia dentada', 2, 15990], ['Palheta do limpador', 3, 4990], ['Aromatizante', 3, 1990]],
    articles: ['Quando fazer a revisão do carro', 'Sinais de que o freio precisa de atenção', 'Como escolher o óleo certo', 'Cuidados antes de uma viagem', 'Por que alinhar e balancear', 'Luzes do painel: o que significam'],
    projects: ['Revisão completa', 'Troca de embreagem', 'Restauração de freios', 'Diagnóstico de motor', 'Suspensão renovada', 'Preparação para viagem']
  });
  seg('assistencia', {
    noun: 'assistência técnica', motif: 'phone', offer: 'reparos', pro: 'técnico',
    hero: ['Seu aparelho funcionando de novo', 'Conserto com orçamento claro', 'Reparo técnico sem complicação'],
    lead: 'Diagnóstico explicado, orçamento antes do conserto e acompanhamento do status do seu aparelho.',
    services: [['Troca de tela', 'Peças de qualidade e teste antes da entrega.'], ['Troca de bateria', 'Mais autonomia para o dia a dia.'], ['Conector de carga', 'Limpeza ou substituição do conector.'], ['Notebooks', 'Limpeza, formatação e troca de peças.'], ['Recuperação de sistema', 'Atualização e reinstalação de software.'], ['Avaliação técnica', 'Diagnóstico do defeito antes do orçamento.']],
    cats: ['Celulares', 'Notebooks', 'Acessórios', 'Serviços'],
    items: [['Película de vidro', 2, 2990], ['Capa protetora', 2, 3990], ['Carregador rápido', 2, 7990], ['Cabo USB-C', 2, 2490], ['Bateria de reposição', 0, 14990], ['Memória para notebook', 1, 21990], ['SSD para notebook', 1, 29990], ['Limpeza interna', 3, 8990]],
    articles: ['Como cuidar da bateria do celular', 'Tela quebrada: o que fazer primeiro', 'Notebook lento: causas comuns', 'Backup antes do conserto', 'Quando vale a pena consertar', 'Cuidados com carregadores'],
    projects: ['Troca de tela', 'Reparo de placa', 'Upgrade de notebook', 'Recuperação de sistema', 'Troca de conector', 'Limpeza preventiva']
  });
  seg('tecnologia', {
    noun: 'empresa de tecnologia', motif: 'chip', offer: 'soluções', pro: 'especialista',
    hero: ['Tecnologia que simplifica a operação', 'Software claro para problemas reais', 'Do diagnóstico à solução'],
    lead: 'Soluções digitais pensadas para o seu processo, com implantação acompanhada e suporte próximo.',
    services: [['Sistemas sob medida', 'Ferramentas para o seu processo.'], ['Integrações', 'Sistemas conversando entre si.'], ['Suporte', 'Atendimento técnico organizado.'], ['Infraestrutura', 'Ambientes estáveis.'], ['Consultoria', 'Diagnóstico e plano de ação.'], ['Treinamento', 'Equipe preparada para usar.']],
    cats: ['Software', 'Hardware', 'Acessórios', 'Serviços'],
    items: [['Teclado mecânico', 2, 34990], ['Mouse sem fio', 2, 12990], ['Hub USB-C', 2, 15990], ['Suporte de monitor', 2, 19990], ['Webcam HD', 1, 24990], ['Headset', 2, 29990], ['SSD externo', 1, 49990], ['Licença de exemplo', 0, 9990]],
    articles: ['Como escolher um sistema de gestão', 'Integrações: por onde começar', 'Boas práticas de senhas', 'Backup: o mínimo necessário', 'Quando automatizar um processo', 'Migrar para a nuvem com calma'],
    projects: ['Painel de vendas', 'App de rotas', 'Portal do cliente', 'Integração de estoque', 'Sistema de chamados', 'Relatórios automáticos']
  });
  seg('pet', {
    noun: 'pet shop', motif: 'paw', offer: 'cuidados', pro: 'tosador',
    hero: ['Cuidado e carinho para o seu pet', 'Tudo para quem tem bicho em casa', 'Banho, tosa e muito cuidado'],
    lead: 'Banho e tosa com paciência, produtos selecionados e atendimento de quem gosta de animais.',
    services: [['Banho', 'Produtos adequados a cada pelagem.'], ['Tosa', 'Higiênica ou completa.'], ['Hidratação', 'Pelos macios e brilhantes.'], ['Táxi pet', 'Busca e entrega combinadas.'], ['Consultas', 'Atendimento veterinário quando disponível.'], ['Day care', 'Um dia de cuidados.']],
    cats: ['Cães', 'Gatos', 'Higiene', 'Brinquedos'],
    items: [['Ração premium 3 kg', 0, 11990], ['Petisco natural', 0, 2490], ['Arranhador', 1, 15990], ['Areia higiênica', 1, 3990], ['Shampoo neutro', 2, 3490], ['Escova de pelos', 2, 2990], ['Bolinha resistente', 3, 1990], ['Corda de brincar', 3, 2490]],
    articles: ['Com que frequência dar banho', 'Escolhendo a ração certa', 'Brinquedos seguros', 'Cuidados no calor', 'Adaptação de um novo pet', 'Escovação: por que importa'],
    projects: ['Tosa bebê', 'Spa pet', 'Espaço de banho', 'Área de recreação', 'Vitrine de produtos', 'Dia de adoção']
  });
  seg('varejo', {
    noun: 'loja', motif: 'bag', offer: 'produtos', pro: 'atendente',
    hero: ['Tudo o que você precisa em um só lugar', 'Produtos escolhidos com cuidado', 'Compre com calma e confiança'],
    lead: 'Variedade, atendimento atencioso e informações claras sobre cada produto.',
    services: [['Retirada na loja', 'Separe e retire quando puder.'], ['Embrulho para presente', 'Pronto para entregar.'], ['Troca facilitada', 'Conforme a política da loja.'], ['Atendimento por mensagem', 'Tire dúvidas antes de comprar.'], ['Encomendas', 'Produtos sob pedido.'], ['Lista de presentes', 'Para datas especiais.']],
    cats: ['Casa', 'Cozinha', 'Presentes', 'Organização'],
    items: [['Jogo de taças', 1, 8990], ['Manta de sofá', 0, 12990], ['Vela aromática', 2, 4990], ['Kit de potes', 3, 6990], ['Luminária de mesa', 0, 11990], ['Tábua de corte', 1, 5990], ['Caixa organizadora', 3, 3990], ['Porta-retrato', 2, 3490]],
    articles: ['Como organizar a cozinha', 'Presentes para cada ocasião', 'Decorar sem gastar muito', 'Cuidados com utensílios', 'Organização em pequenos espaços', 'Aromas para a casa'],
    projects: ['Vitrine de inverno', 'Mesa posta', 'Canto de leitura', 'Despensa organizada', 'Kit presente', 'Coleção casa']
  });
  seg('outro', {
    noun: 'empresa', motif: 'star', offer: 'serviços', pro: 'especialista',
    hero: ['Soluções pensadas para você', 'Atendimento próximo e claro', 'O próximo passo começa aqui'],
    lead: 'Serviços prestados com cuidado, comunicação simples e atenção a cada cliente.',
    services: [['Atendimento personalizado', 'Entendemos o que você precisa.'], ['Planejamento', 'Etapas claras desde o início.'], ['Execução', 'Trabalho feito com cuidado.'], ['Acompanhamento', 'Você sabe o que está acontecendo.'], ['Suporte', 'Ajuda depois da entrega.'], ['Orientação', 'Respostas diretas às suas dúvidas.']],
    cats: ['Serviços', 'Produtos', 'Pacotes', 'Extras'],
    items: [['Produto exemplo A', 1, 4990], ['Produto exemplo B', 1, 7990], ['Kit exemplo', 2, 12990], ['Pacote básico', 2, 9990], ['Acessório exemplo', 3, 2990], ['Item especial', 0, 15990], ['Serviço avulso', 0, 6990], ['Vale-presente', 2, 10000]],
    articles: ['Como escolher o serviço certo', 'Perguntas antes de contratar', 'Planejamento faz diferença', 'Como acompanhamos cada etapa', 'O que esperar do atendimento', 'Dicas para começar bem'],
    projects: ['Projeto Alfa', 'Projeto Beta', 'Projeto Gama', 'Projeto Delta', 'Projeto Épsilon', 'Projeto Zeta']
  });

  // Conteúdo fixo para tipos que dependem do setor (cardápio sempre de comida, imóveis e cursos fictícios).
  var PROPERTIES = [
    { t: 'Apartamento com varanda', kind: 'Apartamentos', deal: 'Venda', beds: 2, area: 68, park: 1, price: 42000000, hood: 'Bairro das Acácias' },
    { t: 'Casa com quintal', kind: 'Casas', deal: 'Venda', beds: 3, area: 140, park: 2, price: 68000000, hood: 'Vila dos Ipês' },
    { t: 'Studio mobiliado', kind: 'Apartamentos', deal: 'Aluguel', beds: 1, area: 32, park: 0, price: 180000, hood: 'Centro Novo' },
    { t: 'Sala comercial', kind: 'Comerciais', deal: 'Aluguel', beds: 0, area: 45, park: 1, price: 250000, hood: 'Centro Novo' },
    { t: 'Cobertura duplex', kind: 'Apartamentos', deal: 'Venda', beds: 3, area: 160, park: 2, price: 125000000, hood: 'Alto das Palmeiras' },
    { t: 'Terreno plano', kind: 'Terrenos', deal: 'Venda', beds: 0, area: 360, park: 0, price: 29000000, hood: 'Recanto Verde' },
    { t: 'Casa térrea', kind: 'Casas', deal: 'Aluguel', beds: 2, area: 90, park: 1, price: 260000, hood: 'Vila dos Ipês' },
    { t: 'Loja de rua', kind: 'Comerciais', deal: 'Venda', beds: 0, area: 80, park: 0, price: 51000000, hood: 'Bairro das Acácias' }
  ];
  var MENU = {
    cats: ['Entradas', 'Pratos', 'Lanches', 'Sobremesas', 'Bebidas'],
    items: [
      { n: 'Pão de alho da casa', c: 0, p: 1890, d: 'Pão crocante com manteiga de ervas.', opts: ['Sem alho', 'Com queijo'] },
      { n: 'Bolinho de mandioca', c: 0, p: 2490, d: 'Porção com 8 unidades.', opts: ['Com molho picante'] },
      { n: 'Frango grelhado', c: 1, p: 3990, d: 'Com arroz, feijão e salada.', opts: ['Sem salada', 'Arroz integral'] },
      { n: 'Massa ao sugo', c: 1, p: 3490, d: 'Molho de tomate fresco e manjericão.', opts: ['Sem queijo', 'Massa integral'] },
      { n: 'Hambúrguer artesanal', c: 2, p: 3290, d: 'Pão brioche, queijo e molho da casa.', opts: ['Ponto bem passado', 'Sem cebola', 'Bacon extra'] },
      { n: 'Sanduíche natural', c: 2, p: 2190, d: 'Pão integral, frango e cenoura.', opts: ['Sem maionese'] },
      { n: 'Brownie', c: 3, p: 1590, d: 'Com calda de chocolate.', opts: ['Com sorvete'] },
      { n: 'Salada de frutas', c: 3, p: 1290, d: 'Frutas da estação.', opts: ['Com granola'] },
      { n: 'Suco natural', c: 4, p: 1090, d: 'Laranja, limão ou abacaxi.', opts: ['Sem açúcar', 'Com gelo'] },
      { n: 'Refrigerante lata', c: 4, p: 690, d: '350 ml.', opts: [] }
    ]
  };
  function courses(segKey) {
    var byseg = {
      fitness: ['Treino em casa para iniciantes', 'Mobilidade e postura', 'Corrida: do zero aos 5 km', 'Alongamento diário'],
      tecnologia: ['Planilhas do básico ao avançado', 'Introdução à programação', 'Segurança digital no trabalho', 'Organização com ferramentas online'],
      beleza: ['Automaquiagem para o dia a dia', 'Cuidados com a pele', 'Penteados práticos', 'Unhas em casa'],
      alimentacao: ['Pães caseiros', 'Massas frescas', 'Cozinha do dia a dia', 'Sobremesas simples'],
      fotografia: ['Fotografia com celular', 'Luz natural', 'Edição de fotos', 'Composição de imagem']
    };
    return byseg[segKey] || ['Fundamentos para começar', 'Organização e produtividade', 'Comunicação clara', 'Planejamento na prática'];
  }

  window.CXContent = { segments: S, properties: PROPERTIES, menu: MENU, courses: courses };
})();
