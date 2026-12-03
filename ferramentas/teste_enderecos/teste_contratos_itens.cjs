// Teste de navegador da L3a das Licitações (30/11/2026, PLANO_LICITACOES_CONTRATOS.md): as abas "Itens e saldo" e "Empenhos e entregas" da página da ata ou do contrato, as janelas de
// item, de lista colada e de empenho, o saldo ao vivo, o empenho recusado por passar do saldo, a adesão (carona) com conta própria, o cancelamento com motivo, o "sem Ver valores" e
// a coluna de saldo da lista "Contratos e Atas".
// Mesmo padrão do teste_contratos.cjs: Chrome do Windows + puppeteer-core, conta ZZTESTE, TODA gravação externa abortada. As tabelas novas estão vazias no banco, então o que a página lê
// (`licitacao_instrumento_detalhe`, `licitacao_instrumentos_saldos`) e as três funções de gravação (`licitacao_itens_gravar`, `licitacao_empenho_gravar`, `licitacao_empenho_cancelar`)
// são SIMULADAS por um "servidor de mentira" na memória: ele guarda os itens e os empenhos do cenário e muda quando a tela grava, então a tela relê e mostra o resultado como mostraria
// no banco de verdade. O que o banco decide de verdade (saldo, trava, avisos) está nos testes do SQL (licitacoes_instrumentos_l3a_teste.sql); aqui se confere a TELA: o que ela mostra,
// o que ela envia e o que ela faz com cada resposta. Cenários em série (nunca em paralelo).
// L3b (30/11/2026): o mesmo servidor de mentira também guarda as ENTREGAS de cada empenho e responde às duas funções novas (`licitacao_entrega_gravar` e `licitacao_entrega_cancelar`), e o resumo de
// entregas da lista; os cenários E1 a E7 conferem a coluna e o filtro "Entrega", a janela das entregas, o formulário (o que falta ao vivo, avisos, o que vai ao banco, conflito e saldo velho), o
// empenho que não se cancela nem se baixa com entrega ativa (LE042 e LE043), o endereço das abas de dentro e dos filtros da lista, e o layout das janelas novas.
// L4a (30/11/2026): o mesmo servidor de mentira também guarda os ADITIVOS (prazo e quantidade) e responde às duas funções novas (`licitacao_aditivo_gravar` e `licitacao_aditivo_cancelar`), mexendo na vigência
// da ata e na quantidade registrada dos itens como o banco faz, e a leitura da página (`licitacao_instrumento_detalhe`) passou a trazer `aditivos`; os cenários A1 a A8 conferem a aba "Histórico" (números,
// filtros e tabela), a prorrogação, o aditivo de quantidade (a prévia ao vivo, o que a tela recusa, o que vai ao banco e o aviso do banco), ver, corrigir e cancelar (com a ordem dos aditivos de prazo e o saldo
// de empenho que trava o cancelamento), as recusas do banco e a trava do fim da vigência na janela de edição da ata; A9 é o layout.
// L4c (01/12/2026): o mesmo servidor de mentira também guarda os DOCUMENTOS da ata (PDF assinado, nota de empenho, termo aditivo, garantia, ofício, comprovante e outros) e responde às duas funções novas
// (`licitacao_documento_gravar` e `licitacao_documento_cancelar`); a leitura da página passou a trazer `documentos` (só os que a pessoa pode ver) e `documentos_ocultos` (quantos ativos ela NÃO vê, porque
// mostram valores). O PDF e o XML das notas agora só vêm para quem vê valores (o N12 confere). Os cenários D1 a D9 conferem a aba, os filtros, a janela de anexar (o arquivo sobe ao bucket privado antes da
// gravação), corrigir, cancelar, as recusas do banco, a leitura incompleta, a pessoa sem "Ver valores" e o layout.
// L5 (01/12/2026): o mesmo servidor de mentira também guarda a configuração dos avisos (`licitacao_alertas_config_ler` e `licitacao_alertas_config_gravar`) e, ligado `simularMencoes`, os avisos do painel Avisos; os cenários
// V1 e V2 conferem o cartão "Quando o sistema avisa" (quem pode ajustar, leitura que falha), V3 e V4 a janela de ajuste (o que a tela recusa, só o que mudou vai ao banco, as recusas do banco, o "Ler os dados de novo"
// sem desfazer o ajuste de outra pessoa), V5 o painel Avisos (o selo de cada etapa e o "Abrir" que leva às notas) e V6 o layout.
// Como rodar (com o servidor de desenvolvimento DESTA pasta de pé; o 5199 costuma ser de outra pasta de trabalho, confira):
//   $env:BASE = "http://localhost:5173/ACN/"; $env:NODE_PATH = "<pasta>\node_modules"; node teste_contratos_itens.cjs ["^S3"]
process.env.BASE = process.env.BASE || 'http://localhost:5173/ACN/';
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('./lib_enderecos.cjs');
const { crachaDeTeste, URL_BASE, ANON } = require('../auditoria_layout/cracha_teste.cjs');
const fs = require('fs');
const FOTOS = __dirname + '/saida/fotos';
fs.mkdirSync(FOTOS, { recursive: true });
const ONLY = process.argv[2] ? new RegExp(process.argv[2]) : null;

const resultados = [];
const confere = (nome, ok, detalhe = '') => { resultados.push({ nome, ok: !!ok, detalhe }); console.log(`${ok ? 'OK     ' : 'FALHOU '}${nome}${ok ? '' : '  →  ' + detalhe}`); };

// ── as datas do cenário, no fuso do navegador (o mesmo `hojeISO` da tela) ──
const dia = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const br = (iso) => iso.split('-').reverse().join('/');
const uuid = (n) => `00000000-0000-4000-8000-0000000c${String(n).padStart(4, '0')}`;
const ATA = uuid(1), CONTRATO = uuid(2);
const iid = (n) => uuid(100 + n);        // os itens (da ata: 1 a 4; do contrato: 11)
const eid = (n) => uuid(200 + n);        // os empenhos
const lid = (n) => uuid(300 + n);        // as linhas dos empenhos
const gid = (n) => uuid(400 + n);        // as entregas (L3b)
const glid = (n) => uuid(500 + n);       // as linhas das entregas
const aid = (n) => uuid(600 + n);        // os aditivos (L4a)
const alid = (n) => uuid(700 + n);       // as linhas dos aditivos de quantidade
const nid = (n) => uuid(800 + n);        // as notas fiscais (L4b)
const did = (n) => uuid(900 + n);        // os documentos (L4c)
const STAMP0 = '2026-11-01T12:00:00.000001+00:00';
const STAMP_G = '2026-11-20T12:00:00.000001+00:00';   // o carimbo das entregas semeadas
const STAMP_A = '2026-11-22T12:00:00.000001+00:00';   // o carimbo dos aditivos semeados
const STAMP_N = '2026-11-28T12:00:00.000001+00:00';   // o carimbo das notas semeadas
const STAMP_D = '2026-11-29T12:00:00.000001+00:00';   // o carimbo dos documentos semeados
const STAMP_V = '2026-12-01T09:00:00.000001+00:00';   // o carimbo da configuração dos avisos (L5)
/** A chave que diz se duas notas são a mesma (a conta da função `licitacao_nota_chave` do banco, escrita de novo aqui de propósito: o teste não pode usar o código que está testando). */
const chaveDaNotaDeMentira = (p) => { const x = String(p ?? '').trim(); return /^[0-9]+$/.test(x) ? (x.replace(/^0+/, '') || '0') : x.toLowerCase(); };

/** Uma formação de preço como o banco a devolve (linhas de produto por item do edital; a quantidade de cada item mora em `lote_por_grupo`). A oficial de partida tem 3 itens, o primeiro com 2 produtos. */
const formacaoDeMentira = (extra = {}) => ({
  id: uuid(1001), nome: 'PE 12/2026 - Alfa', versao: 2, vencedora: true, status: 'finalizada', criado_em: '2026-11-10T12:00:00+00:00',
  itens: [
    { lote_nome: 'Lote 1', grupo_nome: 'Item 1', produto: 'Barra sinalizadora', qt: 1 },
    { lote_nome: 'Lote 1', grupo_nome: 'Item 1', produto: 'Sirene', qt: 1 },
    { lote_nome: 'Lote 1', grupo_nome: 'Item 2', produto: 'Rádio VHF', qt: 1 },
    { lote_nome: 'Lote 1', grupo_nome: 'Item 3', produto: 'Kit de fixação', qt: 1 },
  ],
  parametros_globais: { lote_por_grupo: { 'Lote 1::Item 1': 10, 'Lote 1::Item 2': 1250, 'Lote 1::Item 3': 2.5 } },
  ...extra,
});

async function lerBanco(tabela, qs) {
  const s = await crachaDeTeste();
  const r = await fetch(`${URL_BASE}/rest/v1/${tabela}?${qs}`, { headers: { apikey: ANON, Authorization: 'Bearer ' + s.access_token } });
  const d = await r.json();
  if (!Array.isArray(d)) throw new Error(`a leitura de ${tabela} foi recusada: ` + JSON.stringify(d).slice(0, 200));
  return d;
}

let V = [];   // licitações Vencida reais (só leitura): o instrumento de mentira aponta para elas

// ───────────────────────────────────────────────────────────────────────────────────────────────
// O "servidor de mentira": os dois instrumentos, os itens e os empenhos de cada um, e as funções que a tela chama.
// ───────────────────────────────────────────────────────────────────────────────────────────────
function novoServidor({ veValores = true } = {}) {
  let seq = 0;
  const carimbo = () => `2026-11-30T15:00:${String(++seq % 60).padStart(2, '0')}.${String(100000 + seq)}+00:00`;
  const base = { esfera: 'municipal', prorrogavel: false, prazo_entrega_dias: null, prazo_entrega_unidade: null, prazo_entrega_regra: null, fluxo_entrega: null, destino_cidade: null, destino_uf: null, destino_cep: null,
    responsavel_nome: null, observacao: null, criado_por_nome: 'Fulano', criado_em: STAMP0, atualizado_por_nome: 'Fulano', atualizado_em: STAMP0, data_assinatura: null, vigencia_inicio: null };
  const S = {
    veValores, falharLeitura: false, falharSaldos: false,
    respostaDoProximoItem: null, respostaDoProximoEmpenho: null, respostaDoProximoCancelamento: null,
    /** o que roda quando uma resposta recusada é devolvida (para simular "outra pessoa empenhou antes") */
    aoRecusarEmpenho: null,
    avisosDoProximoEmpenho: [],
    /** L3b: as entregas de todos os empenhos (cada uma aponta para o seu empenho) e as respostas combinadas das duas funções novas */
    entregas: [],
    respostaDaProximaEntrega: null, respostaDoProximoCancelamentoDeEntrega: null, aoRecusarEntrega: null,
    /** L4a: os aditivos de todas as atas e contratos (cada um aponta para o seu instrumento) e as respostas combinadas das duas funções novas */
    aditivos: [],
    respostaDoProximoAditivo: null, respostaDoProximoCancelamentoDeAditivo: null, aoRecusarAditivo: null,
    /** L4b: as notas fiscais de todas as atas e contratos (cada uma aponta para o seu instrumento e o seu empenho), as respostas combinadas das duas funções novas e o armazenamento privado de mentira
     *  (`envios` = o que a tela subiu; `assinaturas` = o que ela pediu para abrir; `falharEnvio` = a resposta de erro do PRÓXIMO envio; `semChaveDeNotas` = a leitura que chega sem a lista de notas) */
    notas: [],
    respostaDaProximaNota: null, respostaDoProximoCancelamentoDeNota: null, aoRecusarNota: null,
    envios: [], assinaturas: [], falharEnvio: null, semChaveDeNotas: false,
    /** L4c: os documentos de todas as atas e contratos (cada um aponta para o seu instrumento), as respostas combinadas das duas funções novas e as duas leituras defeituosas
     *  (`semChaveDeDocumentos` = a leitura que chega sem a lista; `ocultosQueNaoEhNumero` = a leitura que chega com o número de ocultos em texto) */
    documentos: [],
    respostaDoProximoDocumento: null, respostaDoProximoCancelamentoDeDocumento: null, aoRecusarDocumento: null,
    semChaveDeDocumentos: false, ocultosQueNaoEhNumero: false,
    /** L5: a configuração dos avisos (a linha única do banco) e quem pode ajustá-la; `falhar` = a leitura devolve erro HTTP; `semAba` = a recusa LC000; `foraDoFormato` = a leitura que vem sem os campos;
     *  `respostaDaProximaGravacaoDosAvisos` = a resposta combinada da PRÓXIMA gravação; `aoGravarAvisos` roda antes de a gravação ser conferida (simula "outra pessoa ajustou antes");
     *  `mencoes` = os avisos de data do painel Avisos (contexto "calendario"), só respondidos quando `simularMencoes` está ligado (os outros cenários seguem lendo o banco como sempre) */
    avisos: { podeAjustar: true, falhar: false, semAba: false, foraDoFormato: false,
      config: { vigencia_ativo: true, vigencia_dias: [60, 30, 7], entrega_ativo: true, entrega_dias: [15, 5], dias_apos: 15, sem_empenho_ativo: true, sem_empenho_dias: 60,
        pagamento_ativo: true, pagamento_tolerancia_dias: 0, atualizado_por_nome: null, atualizado_em: STAMP_V } },
    leiturasDosAvisos: 0, respostaDaProximaGravacaoDosAvisos: null, aoGravarAvisos: null, mencoes: [], simularMencoes: false,
    /** 01/12/2026: o botão "Puxar da formação de preço" lê a formação ligada à licitação da ata (duas leituras REST: os vínculos e as formações, a mais recente primeiro, como o banco devolve).
     *  `lista` = as formações (linhas como o banco as devolve), `semVinculos` = a licitação só está ligada pela coluna `licitacao_id` da formação, `falharVinculos` e `falharCotacoes` = a leitura devolve erro,
     *  `pedidos` = o endereço de cada leitura (já decodificado) e `leituras` = quantas vezes cada uma foi feita */
    formacao: { lista: [], semVinculos: false, falharVinculos: false, falharCotacoes: false, pedidos: [], leituras: { vinculos: 0, cotacoes: 0 } },
    instrumentos: [
      { ...base, id: ATA, licitacao_id: V[0].id, tipo: 'ata_srp', numero: '001/2026', orgao_gerenciador: 'Órgão Alfa Teste', empresa: 'ACN', vigencia_fim: dia(200), situacao: 'em_vigor',
        aceita_adesao: true, limite_adesao_pct: 50, limite_adesoes_total_x: 2, historico: [{ em: STAMP0, por: 'Fulano', acao: 'criado' }] },
      { ...base, id: CONTRATO, licitacao_id: V[1].id, tipo: 'contrato', numero: '45/2025', orgao_gerenciador: 'Órgão Beta Teste', empresa: 'Detech', vigencia_fim: dia(90), situacao: 'em_vigor',
        aceita_adesao: false, limite_adesao_pct: null, limite_adesoes_total_x: null, historico: [{ em: STAMP0, por: 'Fulano', acao: 'criado' }] },
    ],
    itens: [], empenhos: [],
    chamadas: [],
  };
  const item = (instrumento, n, numero, descricao, unidade, qtd, valor, situacao = 'ativo') => ({
    id: iid(n), instrumento_id: instrumento, ordem: n > 10 ? 1 : n, numero, descricao, unidade, quantidade_registrada: qtd, valor_unitario: valor, situacao, observacao: null,
    criado_por_nome: 'Fulano', criado_em: STAMP0, atualizado_por_nome: 'Fulano', atualizado_em: STAMP0,
  });
  S.itens = [
    item(ATA, 1, '1', 'Carreta reboque para UTV', 'un', 10, 12500),
    item(ATA, 2, '2', 'Kit de peças de reposição', 'cj', 5, 800),
    item(ATA, 3, '3', 'Cabo de aço 6 mm', 'm', 250.5, 12.5),
    item(ATA, 4, '4', 'Item retirado de teste', 'kg', 3, 90, 'retirado'),
    item(CONTRATO, 11, '1', 'Serviço de manutenção mensal', 'mês', 12, 3500),
  ];
  const precoDe = (itemId) => S.itens.find(i => i.id === itemId).valor_unitario;
  const emp = (n, instrumento, numero, forma, orgao, extra, linhas) => ({
    id: eid(n), instrumento_id: instrumento, numero_ne: numero, forma, orgao, data_emissao: null, recebida_em: dia(-5), prazo_dias: null, prazo_unidade: null, data_limite: null, local_entrega: null, observacao: null,
    situacao: 'ativo', motivo_cancelamento: null, cancelado_em: null, cancelado_por_nome: null,
    historico: [{ em: STAMP0, por: 'Fulano', acao: 'criado', itens: linhas.map(([i, q]) => `item ${i}: ${q}`) }],
    criado_por_nome: 'Fulano', criado_em: `2026-11-0${n}T12:00:00.000001+00:00`, atualizado_por_nome: 'Fulano', atualizado_em: STAMP0,
    linhas: linhas.map(([i, q], k) => ({ id: lid(n * 10 + k), empenho_id: eid(n), item_id: iid(i), quantidade: q, valor_unitario: precoDe(iid(i)) })),
    ...extra,
  });
  S.empenhos = [
    emp(3, ATA, '2026NE000103', 'adesao', 'Órgão Carona', { recebida_em: dia(-1), data_limite: dia(30) }, [[1, 6]]),
    emp(2, ATA, '2026NE000102', 'participante', 'Prefeitura de Teste', { recebida_em: dia(-8), data_limite: dia(-2) }, [[1, 3]]),
    emp(1, ATA, '2026NE000101', 'gerenciador', null, { data_emissao: dia(-6), recebida_em: dia(-5), prazo_dias: 15, prazo_unidade: 'corridos', data_limite: dia(10), local_entrega: 'Florianópolis/SC' }, [[1, 4], [3, 100.25]]),
    emp(4, ATA, '2026NE000104', 'gerenciador', null, { recebida_em: dia(-20), data_limite: dia(-5), situacao: 'cancelado', motivo_cancelamento: 'Empenho emitido em duplicidade pelo órgão', cancelado_em: '2026-11-25T14:00:00+00:00', cancelado_por_nome: 'Beltrano',
      historico: [{ em: STAMP0, por: 'Fulano', acao: 'criado', itens: ['item 2: 5'] }, { em: '2026-11-25T14:00:00+00:00', por: 'Beltrano', acao: 'cancelado', motivo: 'Empenho emitido em duplicidade pelo órgão' }] }, [[2, 5]]),
    emp(5, CONTRATO, '2026NE000201', null, null, { recebida_em: dia(-10), data_limite: dia(20) }, [[11, 2]]),
  ];

  const semPreco = (x) => { if (S.veValores) return x; const { valor_unitario, ...resto } = x; return resto; };
  // L4c: o nome do tipo nas frases do histórico (a função `licitacao_documento_tipo_rotulo` do banco: sem o "(NE)" que a tela põe no nome da nota de empenho)
  const TIPOS_DO_BANCO = { ata_contrato: 'Ata ou contrato assinado', nota_empenho: 'Nota de empenho', termo_aditivo: 'Termo aditivo', garantia: 'Garantia contratual', oficio: 'Ofício ou autorização', comprovante_entrega: 'Comprovante de entrega ou recebimento', outro: 'Outro' };
  const rotuloDoTipoNoBanco = (t) => TIPOS_DO_BANCO[t] || t || '?';
  const anotar =(instrumentoId, texto, acao) => { const i = S.instrumentos.find(x => x.id === instrumentoId); i.historico = [...(i.historico || []), { em: carimbo(), por: 'ZZTESTE', acao, texto }]; };

  // ── L3b: a conta do que falta entregar (pedido − o que as entregas ATIVAS já levaram), a mesma do banco ──
  const levouDoItem = (empenhoId, itemId, ignorar = null) => S.entregas
    .filter(g => g.empenho_id === empenhoId && g.situacao === 'ativa' && g.id !== ignorar)
    .reduce((s, g) => s + g.linhas.filter(l => l.item_id === itemId).reduce((t, l) => t + l.quantidade, 0), 0);
  S.faltaDoEmpenho = (e, ignorar = null) => e.linhas.map(l => { const entregue = levouDoItem(e.id, l.item_id, ignorar); return { item_id: l.item_id, pedido: l.quantidade, entregue, falta: Math.max(l.quantidade - entregue, 0) }; });
  const rotuloDoItemFake = (itemId) => { const i = S.itens.find(x => x.id === itemId); return i ? (i.numero || String(i.ordem)) : '?'; };
  const qtdTexto = (n) => String(Math.round(n * 1000) / 1000).replace('.', ',');
  const ms = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  const diasEntreIso = (a, b) => Math.round((ms(b) - ms(a)) / 86400000);
  /** os avisos que o banco devolve junto da gravação (só avisam): o dia da entrega antes de recebermos o empenho e depois da data limite */
  const avisosDoDia = (emp, diaEntrega) => {
    const a = [];
    if (emp.recebida_em && diaEntrega < emp.recebida_em) a.push({ codigo: 'antes_do_empenho', texto: `A data da entrega (${br(diaEntrega)}) é antes do dia em que recebemos o empenho (${br(emp.recebida_em)}). Confira as datas.` });
    if (emp.data_limite && diaEntrega > emp.data_limite) { const n = diasEntreIso(emp.data_limite, diaEntrega); a.push({ codigo: 'depois_do_prazo', texto: `A entrega foi depois da data limite do empenho (${br(emp.data_limite)}): ${n} ${n === 1 ? 'dia' : 'dias'} de atraso.` }); }
    return a;
  };

  // L4b: o dinheiro da nota (o valor dela e o recebido) só vem para quem vê valores, como no banco (a tabela-irmã de acesso restrito).
  // L4c: o PDF e o XML da nota também moram nessa tabela-irmã (mostram o valor): quem não vê valores recebe a nota SEM as quatro chaves dos arquivos
  const semDinheiro = (x) => { if (S.veValores) return x; const { valor_total, valor_pago, pdf_arquivo, pdf_nome, xml_arquivo, xml_nome, ...resto } = x; return resto; };
  S.detalheDe = (id) => {
    const d = {
      ve_valores: S.veValores,
      itens: S.itens.filter(i => i.instrumento_id === id).sort((a, b) => a.ordem - b.ordem).map(semPreco),
      empenhos: S.empenhos.filter(e => e.instrumento_id === id).map(e => ({ ...e, linhas: e.linhas.map(semPreco), entregas: S.entregas.filter(g => g.empenho_id === e.id).sort((a, b) => a.numero - b.numero) })),
      // L4a: a leitura da página traz os aditivos (com as linhas dos de quantidade); sem eles a tela diz que o banco não respondeu o esperado
      aditivos: S.aditivos.filter(a => a.instrumento_id === id).sort((a, b) => a.numero - b.numero),
      // L4b: e as notas fiscais, a mais nova (pelo dia da emissão e, no mesmo dia, pelo lançamento) primeiro; sem a lista a tela também diz que o banco não respondeu o esperado
      notas: S.notas.filter(n => n.instrumento_id === id)
        .sort((a, b) => (a.data_emissao < b.data_emissao ? 1 : a.data_emissao > b.data_emissao ? -1 : 0) || (a.criado_em < b.criado_em ? 1 : a.criado_em > b.criado_em ? -1 : 0)).map(semDinheiro),
      // L4c: e os documentos: o banco entrega só os que a pessoa pode ver (o que mostra valores fica escondido de quem não vê valores) e diz QUANTOS ativos ela não vê, só o número
      documentos: S.documentos.filter(x => x.instrumento_id === id && (S.veValores || !x.mostra_valores))
        .sort((a, b) => (a.criado_em < b.criado_em ? 1 : a.criado_em > b.criado_em ? -1 : 0) || (a.id < b.id ? -1 : 1)),
      documentos_ocultos: S.veValores ? 0 : S.documentos.filter(x => x.instrumento_id === id && x.mostra_valores && x.situacao === 'ativo').length,
    };
    if (S.semChaveDeNotas) delete d.notas;
    if (S.semChaveDeDocumentos) delete d.documentos;
    if (S.ocultosQueNaoEhNumero) d.documentos_ocultos = 'muitos';
    return d;
  };
  // a mesma conta da função `licitacao_instrumentos_saldos` (só os itens ativos); a L3b acrescentou o resumo das entregas (empenho ATIVO com item por entregar, atrasado, e o prazo mais antigo dos em aberto)
  S.saldos = () => S.instrumentos.map(ins => {
    const its = S.itens.filter(i => i.instrumento_id === ins.id && i.situacao === 'ativo');
    if (!its.length) return null;
    const ativos = S.empenhos.filter(e => e.instrumento_id === ins.id && e.situacao === 'ativo');
    let registrada = 0, empenhada = 0, adesao = 0, esgotados = 0;
    for (const i of its) {
      let gasta = 0, ade = 0;
      for (const e of ativos) for (const l of e.linhas) if (l.item_id === i.id) { if (e.forma === 'adesao') ade += l.quantidade; else gasta += l.quantidade; }
      registrada += i.quantidade_registrada; empenhada += gasta; adesao += ade; if (gasta >= i.quantidade_registrada) esgotados++;
    }
    let abertas = 0, atrasadas = 0, proxima = null;
    for (const e of ativos) {
      if (!S.faltaDoEmpenho(e).some(f => f.falta > 0)) continue;
      abertas++; if (e.data_limite && e.data_limite < dia(0)) atrasadas++;
      if (e.data_limite && (proxima === null || e.data_limite < proxima)) proxima = e.data_limite;
    }
    return { instrumento_id: ins.id, itens: its.length, esgotados, unidades: new Set(its.map(i => i.unidade.trim().toLowerCase())).size, registrada, empenhada, adesao, empenhos: ativos.length,
      entregas_abertas: abertas, entregas_atrasadas: atrasadas, proxima_entrega: proxima };
  }).filter(Boolean);

  const erro500 = { status: 500, body: { code: 'XX000', message: 'falha simulada da leitura', details: null, hint: null } };

  /** As leituras: os instrumentos (REST, como no teste_contratos.cjs) e as duas funções que só leem. */
  S.simular = (url, r) => {
    // L5: a leitura dos avisos das atas e dos contratos (o cartão do fim da aba Contratos e Atas) e, quando o cenário liga `simularMencoes`, os avisos de data do painel Avisos
    if (/\/rest\/v1\/rpc\/licitacao_alertas_config_ler/.test(url)) {
      S.leiturasDosAvisos++;
      if (S.avisos.falhar) return erro500;
      if (S.avisos.semAba) return { body: { ok: false, codigo: 'LC000', erro: 'Você não tem acesso às Licitações para ver os avisos das atas e dos contratos.' } };
      if (S.avisos.foraDoFormato) return { body: { ok: true, pode_ajustar: S.avisos.podeAjustar, config: { vigencia_ativo: 'sim' } } };
      return { body: { ok: true, pode_ajustar: S.avisos.podeAjustar, config: { ...S.avisos.config } } };
    }
    if (S.simularMencoes && r.method() === 'GET' && /\/rest\/v1\/mencoes\?/.test(url)) return { body: /contexto=eq\.calendario/.test(url) ? S.mencoes.filter(m => !m.resolvida) : [] };
    if (/\/rest\/v1\/rpc\/licitacao_instrumento_detalhe/.test(url)) {
      if (S.falharLeitura) return erro500;
      S.leituras = (S.leituras || 0) + 1;   // quantas vezes a página leu a ata (os cenários das notas conferem que "Ler os dados de novo" lê de novo)
      return { body: S.detalheDe((JSON.parse(r.postData() || '{}')).p_id) };
    }
    if (/\/rest\/v1\/rpc\/licitacao_instrumentos_saldos/.test(url)) return S.falharSaldos ? erro500 : { body: S.saldos() };
    // 01/12/2026: as duas leituras do botão "Puxar da formação de preço". Só estas duas FORMAS de pedido contam e são respondidas: a página também lê vínculos e formações por conta própria ao abrir
    // (a lista de licitações e o valor da formação), e essas seguem para o banco como sempre foi; o botão filtra os vínculos pela licitação (`processo_id=eq.`) e lê a formação com o nome e o dia
    // em que foi criada (`criado_em`).
    if (r.method() === 'GET' && /\/rest\/v1\/cotacoes_precos_vinculos\?/.test(url) && /processo_id=eq\./.test(url)) {
      S.formacao.pedidos.push(decodeURIComponent(url.replace(/\+/g, ' '))); S.formacao.leituras.vinculos++;
      if (S.formacao.falharVinculos) return erro500;
      return { body: S.formacao.semVinculos || !S.formacao.lista.length ? [] : [{ cotacao_id: S.formacao.lista[0].id }] };
    }
    if (r.method() === 'GET' && /\/rest\/v1\/cotacoes_precos\?/.test(url) && /parametros_globais/.test(url) && /criado_em/.test(url)) {
      S.formacao.pedidos.push(decodeURIComponent(url.replace(/\+/g, ' '))); S.formacao.leituras.cotacoes++;
      // a mensagem é outra de propósito: o aviso vermelho com o MESMO texto não vira um segundo aviso, e o cenário P3 precisa distinguir as duas falhas
      return S.formacao.falharCotacoes ? { status: 500, body: { ...erro500.body, message: 'falha simulada da leitura das formações' } } : { body: S.formacao.lista };
    }
    const unico = /pgrst\.object/.test(r.headers().accept || '');
    if (/\/rest\/v1\/licitacao_instrumentos_valores\?/.test(url)) {
      const m = /[?&]instrumento_id=eq\.([0-9a-f-]{36})/i.exec(url);
      const v = { [ATA]: 1000000.5, [CONTRATO]: 42000 };
      if (m) return v[m[1]] !== undefined ? { body: { valor_global: v[m[1]] } } : { status: 406, body: { code: 'PGRST116', details: 'The result contains 0 rows', hint: null, message: 'JSON object requested, multiple (or no) rows returned' } };
      return { body: Object.entries(v).map(([instrumento_id, valor_global]) => ({ instrumento_id, valor_global })) };
    }
    if (/\/rest\/v1\/licitacao_instrumentos\?/.test(url)) {
      const m = /[?&]id=eq\.([0-9a-f-]{36})/i.exec(url);
      if (m) { const x = S.instrumentos.find(i => i.id === m[1]); return x ? { body: unico ? x : [x] } : unico ? { status: 406, body: { code: 'PGRST116', details: 'The result contains 0 rows', hint: null, message: 'JSON object requested, multiple (or no) rows returned' } } : { body: [] }; }
      const l = /[?&]licitacao_id=eq\.([0-9a-f-]{36})/i.exec(url);
      if (l) return { body: S.instrumentos.filter(i => i.licitacao_id === l[1]) };
      return { body: S.instrumentos };
    }
    return null;
  };

  /** As gravações: o que a tela manda é guardado em `S.chamadas` e muda o que o servidor de mentira devolve na próxima leitura. */
  S.escrita = (url, metodo, corpo) => {
    if (/\/rest\/v1\/rpc\/licitacao_itens_gravar/.test(url)) {
      const c = JSON.parse(corpo); S.chamadas.push({ funcao: 'itens', corpo: c });
      if (S.respostaDoProximoItem) { const r = S.respostaDoProximoItem; S.respostaDoProximoItem = null; return { body: r }; }
      let novos = 0, alterados = 0, retirados = 0, reativados = 0; const textos = [];
      for (const p of c.p_itens) {
        if (p.id) {
          const x = S.itens.find(i => i.id === p.id);
          const antes = x.situacao;
          Object.assign(x, { numero: p.numero, descricao: p.descricao, unidade: p.unidade, quantidade_registrada: Number(p.quantidade_registrada), observacao: p.observacao || null, situacao: p.situacao, atualizado_em: carimbo() });
          if ('valor_unitario' in p) x.valor_unitario = p.valor_unitario === '' ? null : Number(p.valor_unitario);
          if (antes === 'ativo' && p.situacao === 'retirado') retirados++; else if (antes === 'retirado' && p.situacao === 'ativo') reativados++; else alterados++;
          textos.push(`item ${p.numero || x.ordem} alterado`);
        } else {
          const ordem = Math.max(0, ...S.itens.filter(i => i.instrumento_id === c.p_instrumento_id).map(i => i.ordem)) + 1;
          const n = 50 + S.itens.length;
          const novo = { id: iid(n), instrumento_id: c.p_instrumento_id, ordem, numero: p.numero || null, descricao: p.descricao, unidade: p.unidade, quantidade_registrada: Number(p.quantidade_registrada), situacao: p.situacao || 'ativo', observacao: p.observacao || null,
            criado_por_nome: 'ZZTESTE', criado_em: carimbo(), atualizado_por_nome: 'ZZTESTE', atualizado_em: carimbo() };
          if ('valor_unitario' in p) novo.valor_unitario = p.valor_unitario === '' ? null : Number(p.valor_unitario);
          else novo.valor_unitario = null;
          S.itens.push(novo); novos++; textos.push(`item ${novo.numero || ordem} adicionado`);
        }
      }
      anotar(c.p_instrumento_id, `alterou os itens: ${textos.join('; ')}`, 'itens');
      return { body: { ok: true, novos, alterados, retirados, reativados } };
    }
    if (/\/rest\/v1\/rpc\/licitacao_empenho_gravar/.test(url)) {
      const c = JSON.parse(corpo); S.chamadas.push({ funcao: 'empenho', corpo: c });
      if (S.respostaDoProximoEmpenho) {
        const r = S.respostaDoProximoEmpenho; S.respostaDoProximoEmpenho = null;
        if (S.aoRecusarEmpenho) { const f = S.aoRecusarEmpenho; S.aoRecusarEmpenho = null; f(); }
        return { body: r };
      }
      const d = c.p_dados;
      if (c.p_id === null) {
        const n = 90 + S.empenhos.length;
        const novo = {
          id: eid(n), instrumento_id: d.instrumento_id, numero_ne: d.numero_ne, forma: d.forma || null, orgao: d.orgao || null, data_emissao: d.data_emissao || null, recebida_em: d.recebida_em || null,
          prazo_dias: d.prazo_dias ? Number(d.prazo_dias) : null, prazo_unidade: d.prazo_dias ? d.prazo_unidade : null, data_limite: d.data_limite || null, local_entrega: d.local_entrega || null, observacao: d.observacao || null,
          situacao: 'ativo', motivo_cancelamento: null, cancelado_em: null, cancelado_por_nome: null, historico: [{ em: carimbo(), por: 'ZZTESTE', acao: 'criado', itens: d.itens.map(x => `item ${x.item_id.slice(-3)}: ${x.quantidade}`) }],
          criado_por_nome: 'ZZTESTE', criado_em: carimbo(), atualizado_por_nome: 'ZZTESTE', atualizado_em: carimbo(),
          linhas: d.itens.map((x, k) => ({ id: lid(n * 10 + k), empenho_id: eid(n), item_id: x.item_id, quantidade: Number(x.quantidade), valor_unitario: precoDe(x.item_id) })),
        };
        S.empenhos.unshift(novo);
        anotar(d.instrumento_id, `registrou o empenho ${d.numero_ne} (${d.itens.length} ${d.itens.length === 1 ? 'item' : 'itens'})`, 'empenho_registrado');
        const avisos = S.avisosDoProximoEmpenho; S.avisosDoProximoEmpenho = [];
        return { body: { ok: true, id: novo.id, atualizado_em: novo.atualizado_em, avisos } };
      }
      const x = S.empenhos.find(e => e.id === c.p_id);
      // L3b (LE043): o empenho não pede menos do que as entregas ativas já levaram do item; a frase é a do banco
      if (Array.isArray(d.itens)) for (const it of d.itens) {
        const linha = x.linhas.find(l => l.item_id === it.item_id), levou = levouDoItem(x.id, it.item_id);
        if (linha && Number(it.quantidade) < levou) {
          const item = S.itens.find(i => i.id === it.item_id);
          return { body: { ok: false, codigo: 'LE043', erro: `O item ${rotuloDoItemFake(it.item_id)} (${item.descricao.slice(0, 50)}) já teve ${qtdTexto(levou)} ${item.unidade} entregues: o empenho não pode pedir menos que isso. Se a entrega foi lançada por engano, cancele a entrega.`, reler: false } };
        }
      }
      if (Array.isArray(d.itens)) for (const it of d.itens) { const linha = x.linhas.find(l => l.item_id === it.item_id); if (linha) linha.quantidade = Number(it.quantidade); }
      Object.assign(x, { numero_ne: d.numero_ne, data_emissao: d.data_emissao || null, recebida_em: d.recebida_em || null, data_limite: d.data_limite || null, local_entrega: d.local_entrega || null, observacao: d.observacao || null, atualizado_em: carimbo() });
      anotar(x.instrumento_id, `alterou o empenho ${x.numero_ne}: dados`, 'empenho_alterado');
      return { body: { ok: true, id: x.id, atualizado_em: x.atualizado_em, avisos: [] } };
    }
    if (/\/rest\/v1\/rpc\/licitacao_empenho_cancelar/.test(url)) {
      const c = JSON.parse(corpo); S.chamadas.push({ funcao: 'cancelar', corpo: c });
      if (S.respostaDoProximoCancelamento) { const r = S.respostaDoProximoCancelamento; S.respostaDoProximoCancelamento = null; return { body: r }; }
      const x = S.empenhos.find(e => e.id === c.p_id);
      // L4b (LE044): o empenho com nota fiscal ativa não se cancela (a conta vem antes da das entregas, como no banco); a frase é a do banco e lista até 5 números
      const notasAtivas = S.notas.filter(n => n.empenho_id === x.id && n.situacao === 'ativa');
      if (notasAtivas.length) {
        const nums = notasAtivas.map(n => n.numero).sort().slice(0, 5).join(', ');
        return { body: { ok: false, codigo: 'LE044', erro: `O empenho ${x.numero_ne} tem ${notasAtivas.length === 1 ? 'uma nota fiscal lançada' : `${notasAtivas.length} notas fiscais lançadas`} (${nums}${notasAtivas.length > 5 ? ` e mais ${notasAtivas.length - 5}` : ''}). Cancele as notas dele primeiro (cada uma com o motivo) e depois cancele o empenho.`, reler: true } };
      }
      // L3b (LE042): o empenho com entrega ativa não se cancela; a frase é a do banco
      if (S.entregas.some(g => g.empenho_id === x.id && g.situacao === 'ativa')) {
        return { body: { ok: false, codigo: 'LE042', erro: `O empenho ${x.numero_ne} já tem entrega registrada. Cancele as entregas dele primeiro (cada uma com o motivo) e depois cancele o empenho.`, reler: true } };
      }
      Object.assign(x, { situacao: 'cancelado', motivo_cancelamento: c.p_motivo, cancelado_em: '2026-11-30T15:30:00+00:00', cancelado_por_nome: 'ZZTESTE', atualizado_em: carimbo() });
      x.historico = [...x.historico, { em: carimbo(), por: 'ZZTESTE', acao: 'cancelado', motivo: c.p_motivo }];
      anotar(x.instrumento_id, `cancelou o empenho ${x.numero_ne} (${c.p_motivo}); o saldo voltou para a ata`, 'empenho_cancelado');
      return { body: { ok: true, id: x.id, atualizado_em: x.atualizado_em } };
    }
    // ── L3b: as entregas ──
    if (/\/rest\/v1\/rpc\/licitacao_entrega_gravar/.test(url)) {
      const c = JSON.parse(corpo); S.chamadas.push({ funcao: 'entrega', corpo: c });
      if (S.respostaDaProximaEntrega) {
        const r = S.respostaDaProximaEntrega; S.respostaDaProximaEntrega = null;
        if (S.aoRecusarEntrega) { const f = S.aoRecusarEntrega; S.aoRecusarEntrega = null; f(); }
        return { body: r };
      }
      const d = c.p_dados;
      if (c.p_id === null) {
        const emp = S.empenhos.find(e => e.id === d.empenho_id);
        const numero = 1 + Math.max(0, ...S.entregas.filter(g => g.empenho_id === emp.id).map(g => g.numero));
        const n = 90 + S.entregas.length;
        const novo = {
          id: gid(n), instrumento_id: emp.instrumento_id, empenho_id: emp.id, numero, data_entrega: d.data_entrega, quem_recebeu: d.quem_recebeu || null, observacao: d.observacao || null,
          situacao: 'ativa', motivo_cancelamento: null, cancelado_em: null, cancelado_por_nome: null,
          historico: [{ em: carimbo(), por: 'ZZTESTE', acao: 'criada', itens: d.itens.map(x => `item ${rotuloDoItemFake(x.item_id)}: ${x.quantidade}`) }],
          criado_por_nome: 'ZZTESTE', criado_em: carimbo(), atualizado_por_nome: 'ZZTESTE', atualizado_em: carimbo(),
          linhas: d.itens.map((x, k) => ({ id: glid(n * 10 + k), entrega_id: gid(n), item_id: x.item_id, quantidade: Number(x.quantidade) })),
        };
        S.entregas.push(novo);
        anotar(emp.instrumento_id, `registrou a entrega ${numero} do empenho ${emp.numero_ne} (${d.itens.length} ${d.itens.length === 1 ? 'item' : 'itens'})`, 'entrega_registrada');
        return { body: { ok: true, id: novo.id, numero, atualizado_em: novo.atualizado_em, avisos: avisosDoDia(emp, d.data_entrega), completa: S.faltaDoEmpenho(emp).every(f => f.falta <= 0) } };
      }
      const g = S.entregas.find(e => e.id === c.p_id), emp = S.empenhos.find(e => e.id === g.empenho_id);
      const mudou = [];
      if ((d.data_entrega || null) !== (g.data_entrega || null)) mudou.push('data da entrega');
      if ((d.quem_recebeu || null) !== (g.quem_recebeu || null)) mudou.push('quem recebeu');
      if ((d.observacao || null) !== (g.observacao || null)) mudou.push('observação');
      const linhasMudadas = [];
      for (const it of d.itens || []) { const l = g.linhas.find(x => x.item_id === it.item_id); if (!l || l.quantidade !== Number(it.quantidade)) linhasMudadas.push(it); }
      if (!mudou.length && !linhasMudadas.length) return { body: { ok: true, id: g.id, numero: g.numero, atualizado_em: g.atualizado_em, sem_mudanca: true, avisos: [] } };
      Object.assign(g, { data_entrega: d.data_entrega, quem_recebeu: d.quem_recebeu || null, observacao: d.observacao || null, atualizado_em: carimbo() });
      for (const it of linhasMudadas) { const l = g.linhas.find(x => x.item_id === it.item_id); if (l) l.quantidade = Number(it.quantidade); else g.linhas.push({ id: glid(g.linhas.length + 60), entrega_id: g.id, item_id: it.item_id, quantidade: Number(it.quantidade) }); }
      g.historico = [...g.historico, { em: carimbo(), por: 'ZZTESTE', acao: 'editada', campos: mudou, itens: linhasMudadas.map(it => `item ${rotuloDoItemFake(it.item_id)}: ${it.quantidade}`) }];
      anotar(g.instrumento_id, `alterou a entrega ${g.numero} do empenho ${emp.numero_ne}: ${[...mudou, ...linhasMudadas.map(it => `item ${rotuloDoItemFake(it.item_id)}`)].join('; ')}`, 'entrega_alterada');
      return { body: { ok: true, id: g.id, numero: g.numero, atualizado_em: g.atualizado_em, avisos: avisosDoDia(emp, d.data_entrega), completa: S.faltaDoEmpenho(emp).every(f => f.falta <= 0) } };
    }
    if (/\/rest\/v1\/rpc\/licitacao_entrega_cancelar/.test(url)) {
      const c = JSON.parse(corpo); S.chamadas.push({ funcao: 'cancelar_entrega', corpo: c });
      if (S.respostaDoProximoCancelamentoDeEntrega) { const r = S.respostaDoProximoCancelamentoDeEntrega; S.respostaDoProximoCancelamentoDeEntrega = null; return { body: r }; }
      const g = S.entregas.find(e => e.id === c.p_id), emp = S.empenhos.find(e => e.id === g.empenho_id);
      // L4b (LG042): a entrega ligada a uma nota fiscal ativa não se cancela; a frase é a do banco e lista até 5 números
      const ligadas = S.notas.filter(n => n.entrega_id === g.id && n.situacao === 'ativa');
      if (ligadas.length) {
        const nums = ligadas.map(n => n.numero).sort().slice(0, 5).join(', ');
        return { body: { ok: false, codigo: 'LG042', erro: `A entrega ${g.numero} está ligada ${ligadas.length === 1 ? `à nota fiscal ${nums}` : `a ${ligadas.length} notas fiscais (${nums}${ligadas.length > 5 ? ` e mais ${ligadas.length - 5}` : ''})`}. Tire a ligação (editando a nota) ou cancele a nota antes de cancelar a entrega.`, reler: true } };
      }
      Object.assign(g, { situacao: 'cancelada', motivo_cancelamento: c.p_motivo, cancelado_em: '2026-11-30T15:30:00+00:00', cancelado_por_nome: 'ZZTESTE', atualizado_em: carimbo() });
      g.historico = [...g.historico, { em: carimbo(), por: 'ZZTESTE', acao: 'cancelada', motivo: c.p_motivo }];
      anotar(g.instrumento_id, `cancelou a entrega ${g.numero} do empenho ${emp.numero_ne} (${c.p_motivo}); o que ela tinha entregue voltou a faltar`, 'entrega_cancelada');
      return { body: { ok: true, id: g.id, atualizado_em: g.atualizado_em } };
    }
    // ── L4a: os aditivos (o que o banco faz: o de prazo troca o fim da vigência da ata, o de quantidade soma ou tira da quantidade registrada de cada item; os textos do histórico são os do SQL) ──
    if (/\/rest\/v1\/rpc\/licitacao_aditivo_gravar/.test(url)) {
      const c = JSON.parse(corpo); S.chamadas.push({ funcao: 'aditivo', corpo: c });
      if (S.respostaDoProximoAditivo) {
        const r = S.respostaDoProximoAditivo; S.respostaDoProximoAditivo = null;
        if (S.aoRecusarAditivo) { const f = S.aoRecusarAditivo; S.aoRecusarAditivo = null; f(); }
        return { body: r };
      }
      const d = c.p_dados;
      if (c.p_id === null) {
        const ins = S.instrumentos.find(i => i.id === d.instrumento_id);
        const numero = 1 + Math.max(0, ...S.aditivos.filter(a => a.instrumento_id === ins.id).map(a => a.numero));
        const n = 90 + S.aditivos.length, agora = carimbo();
        const rotulo = `aditivo ${numero}${d.identificacao ? ` "${d.identificacao}"` : ''}`;
        const novo = {
          id: aid(n), instrumento_id: ins.id, numero, tipo: d.tipo, identificacao: d.identificacao || null, data_assinatura: d.data_assinatura || null, observacao: d.observacao || null,
          vigencia_fim_anterior: null, vigencia_fim_nova: null, situacao: 'ativo', motivo_cancelamento: null, cancelado_em: null, cancelado_por_nome: null,
          historico: [{ em: agora, por: 'ZZTESTE', acao: 'criado' }], criado_por_nome: 'ZZTESTE', criado_em: agora, atualizado_por_nome: 'ZZTESTE', atualizado_em: agora, linhas: [],
        };
        const avisos = [];
        if (d.tipo === 'prazo') {
          novo.vigencia_fim_anterior = ins.vigencia_fim; novo.vigencia_fim_nova = d.vigencia_fim_nova;
          if (!ins.prorrogavel) avisos.push({ codigo: 'nao_prorrogavel', texto: 'Esta ata ou contrato está marcado como NÃO prorrogável; o aditivo foi registrado mesmo assim.' });
          anotar(ins.id, `registrou o ${rotulo} (prazo): a vigência passou de ${br(ins.vigencia_fim)} para ${br(d.vigencia_fim_nova)}`, 'aditivo');
          ins.vigencia_fim = d.vigencia_fim_nova; ins.atualizado_em = carimbo();
        } else {
          let acrescimo = false; const textos = [];
          d.itens.forEach((it, k) => {
            const x = S.itens.find(i => i.id === it.item_id);
            const variacao = Number(it.variacao), antes = x.quantidade_registrada, depois = Math.round((antes + variacao) * 1000) / 1000;
            x.quantidade_registrada = depois; x.atualizado_em = carimbo();
            if (variacao > 0) acrescimo = true;
            novo.linhas.push({ id: alid(n * 10 + k), aditivo_id: novo.id, item_id: x.id, variacao, quantidade_antes: antes, quantidade_depois: depois, criado_em: agora });
            textos.push(`item ${x.numero || x.ordem}: ${variacao > 0 ? '+' : '-'}${qtdTexto(Math.abs(variacao))} ${x.unidade} (${qtdTexto(antes)} → ${qtdTexto(depois)})`);
          });
          if (acrescimo && ins.tipo === 'ata_srp') avisos.push({ codigo: 'acrescimo_em_ata', texto: 'Numa ata de registro de preços o acréscimo de quantidade costuma ser vedado: confira se este aditivo é cabível. Ele foi registrado.' });
          anotar(ins.id, `registrou o ${rotulo} (quantidade): ${textos.slice(0, 6).join('; ')}${textos.length > 6 ? `; e mais ${textos.length - 6}` : ''}`, 'aditivo');
        }
        S.aditivos.push(novo);
        return { body: { ok: true, id: novo.id, numero, atualizado_em: agora, avisos } };
      }
      // a correção só mexe nos três textos (o que o aditivo FEZ não se edita)
      const a = S.aditivos.find(x => x.id === c.p_id), ins = S.instrumentos.find(i => i.id === a.instrumento_id);
      const mudou = [];
      if ((d.identificacao || null) !== (a.identificacao || null)) mudou.push('identificação');
      if ((d.data_assinatura || null) !== (a.data_assinatura || null)) mudou.push('data de assinatura');
      if ((d.observacao || null) !== (a.observacao || null)) mudou.push('observação');
      if (!mudou.length) return { body: { ok: true, id: a.id, numero: a.numero, atualizado_em: a.atualizado_em, sem_mudanca: true } };
      Object.assign(a, { identificacao: d.identificacao || null, data_assinatura: d.data_assinatura || null, observacao: d.observacao || null, atualizado_em: carimbo(), atualizado_por_nome: 'ZZTESTE' });
      a.historico = [...a.historico, { em: carimbo(), por: 'ZZTESTE', acao: 'editado', campos: mudou }];
      anotar(ins.id, `editou o aditivo ${a.numero}: ${mudou.join(', ')}`, 'aditivo_editado');
      return { body: { ok: true, id: a.id, numero: a.numero, atualizado_em: a.atualizado_em, avisos: [] } };
    }
    if (/\/rest\/v1\/rpc\/licitacao_aditivo_cancelar/.test(url)) {
      const c = JSON.parse(corpo); S.chamadas.push({ funcao: 'cancelar_aditivo', corpo: c });
      if (S.respostaDoProximoCancelamentoDeAditivo) { const r = S.respostaDoProximoCancelamentoDeAditivo; S.respostaDoProximoCancelamentoDeAditivo = null; return { body: r }; }
      const a = S.aditivos.find(x => x.id === c.p_id), ins = S.instrumentos.find(i => i.id === a.instrumento_id);
      const rotulo = `aditivo ${a.numero}${a.identificacao ? ` "${a.identificacao}"` : ''}`;
      if (a.tipo === 'prazo') {
        anotar(ins.id, `cancelou o ${rotulo} (prazo; ${c.p_motivo}): a vigência voltou de ${br(ins.vigencia_fim)} para ${br(a.vigencia_fim_anterior)}`, 'aditivo_cancelado');
        ins.vigencia_fim = a.vigencia_fim_anterior; ins.atualizado_em = carimbo();
      } else {
        const textos = [];
        for (const l of a.linhas) {
          const x = S.itens.find(i => i.id === l.item_id), antes = x.quantidade_registrada, depois = Math.round((antes - l.variacao) * 1000) / 1000;
          x.quantidade_registrada = depois; x.atualizado_em = carimbo();
          textos.push(`item ${x.numero || x.ordem}: ${l.variacao > 0 ? '-' : '+'}${qtdTexto(Math.abs(l.variacao))} ${x.unidade} (${qtdTexto(antes)} → ${qtdTexto(depois)})`);
        }
        anotar(ins.id, `cancelou o ${rotulo} (quantidade; ${c.p_motivo}): ${textos.slice(0, 6).join('; ')}${textos.length > 6 ? `; e mais ${textos.length - 6}` : ''}`, 'aditivo_cancelado');
      }
      Object.assign(a, { situacao: 'cancelado', motivo_cancelamento: c.p_motivo, cancelado_em: '2026-11-30T15:30:00+00:00', cancelado_por_nome: 'ZZTESTE', atualizado_em: carimbo() });
      a.historico = [...a.historico, { em: carimbo(), por: 'ZZTESTE', acao: 'cancelado', motivo: c.p_motivo }];
      return { body: { ok: true, id: a.id, atualizado_em: a.atualizado_em } };
    }
    // ── L4b: as notas fiscais (o que o banco faz: a chave da nota, a entrega do mesmo empenho, o dinheiro só para quem vê valores, os avisos e o texto do histórico, sem número de dinheiro) ──
    if (/\/rest\/v1\/rpc\/licitacao_nota_gravar/.test(url)) {
      const c = JSON.parse(corpo); S.chamadas.push({ funcao: 'nota', corpo: c });
      if (S.respostaDaProximaNota) {
        const r = S.respostaDaProximaNota; S.respostaDaProximaNota = null;
        if (S.aoRecusarNota) { const f = S.aoRecusarNota; S.aoRecusarNota = null; f(); }
        return r.__http ? r.__http : { body: r };   // `__http` = uma resposta de rede com erro (o servidor lento, por exemplo), em vez de uma resposta da função
      }
      const d = c.p_dados || {}, tem = (k) => Object.prototype.hasOwnProperty.call(d, k);
      const recusa = (codigo, erro, reler = false) => ({ body: { ok: false, codigo, erro, reler } });
      const txt = (v) => { const x = String(v ?? '').trim(); return x === '' ? null : x; };
      const inserindo = c.p_id === null;
      let emp, antes = null, novo;
      if (inserindo) {
        emp = S.empenhos.find(e => e.id === d.empenho_id);
        if (!emp) return recusa('LN001', 'Não achei este empenho (talvez a lista esteja antiga). Releia e faça de novo.', true);
        if (emp.situacao !== 'ativo') return recusa('LN005', `O empenho ${emp.numero_ne} está cancelado: não se lança nota nele.`, true);
        novo = { id: nid(90 + S.notas.length), instrumento_id: emp.instrumento_id, empenho_id: emp.id, situacao: 'ativa', entrega_id: null, empresa: null, numero: '', serie: null, data_emissao: null,
          pagamento_previsto_em: null, pago_em: null, observacao: null, pdf_arquivo: null, pdf_nome: null, xml_arquivo: null, xml_nome: null, valor_total: null, valor_pago: null };
      } else {
        antes = S.notas.find(n => n.id === c.p_id);
        if (!antes) return recusa('LN002', 'Não achei esta nota (talvez a lista esteja antiga). Releia e faça de novo.', true);
        emp = S.empenhos.find(e => e.id === antes.empenho_id);
        if (antes.situacao === 'cancelada') return recusa('LN004', 'Esta nota está cancelada e não se edita.', true);
        if (c.p_atualizado_em && antes.atualizado_em !== c.p_atualizado_em) return recusa('LN003', 'Outra pessoa mexeu nesta nota depois que você abriu. Releia e faça de novo.', true);
        novo = { ...antes };
      }
      const ins = S.instrumentos.find(i => i.id === novo.instrumento_id);
      // o que veio na chave vale; o resto fica como estava (na nota nova, vazio)
      if (inserindo || tem('empresa')) { const e = String(d.empresa ?? '').trim().toLowerCase(); novo.empresa = e === 'acn' ? 'ACN' : e === 'detech' ? 'Detech' : e === '' ? (inserindo ? ins.empresa : antes.empresa) : null; }
      if (inserindo || tem('numero')) novo.numero = String(d.numero ?? '').trim();
      if (inserindo || tem('serie')) novo.serie = txt(d.serie);
      if (inserindo || tem('data_emissao')) novo.data_emissao = txt(d.data_emissao);
      if (inserindo || tem('entrega_id')) novo.entrega_id = txt(d.entrega_id);
      if (inserindo || tem('pagamento_previsto_em')) novo.pagamento_previsto_em = txt(d.pagamento_previsto_em);
      if (inserindo || tem('pago_em')) novo.pago_em = txt(d.pago_em);
      if (inserindo || tem('observacao')) novo.observacao = txt(d.observacao);
      // L4c: o PDF e o XML da nota mostram o valor: quem não vê valores não os anexa, não troca e não retira (o banco recusa com LN031; a tela nem manda as chaves)
      if (!S.veValores && (tem('pdf_arquivo') || tem('pdf_nome') || tem('xml_arquivo') || tem('xml_nome'))) return recusa('LN031', 'O PDF e o XML da nota mostram o valor: só quem tem a caixa "Ver valores" os anexa, troca ou retira.');
      const prefixo = `privado:licitacoes/${ins.licitacao_id}/instrumentos/${ins.id}/notas/`;
      for (const t of ['pdf', 'xml']) {
        if (!(inserindo || tem(`${t}_arquivo`))) continue;
        const ar = txt(d[`${t}_arquivo`]);
        if (ar === null) { novo[`${t}_arquivo`] = null; novo[`${t}_nome`] = null; continue; }
        // a mesma regra da função `licitacao_nota_arquivo_ok`: só dentro da pasta desta ata, com um nome simples
        if (!ar.startsWith(prefixo) || !/^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,159}$/.test(ar.slice(prefixo.length)) || ar.includes('..')) return recusa('LN024', `O ${t === 'pdf' ? 'PDF' : 'XML'} não está na pasta desta ata ou contrato. Envie o arquivo de novo.`);
        novo[`${t}_arquivo`] = ar; novo[`${t}_nome`] = txt(d[`${t}_nome`]) || ar.slice(prefixo.length).replace(/^[0-9]+_(pdf|xml)_/, '');
      }
      // as regras que a tela também confere (o banco não confia na tela), as principais e na mesma ordem
      if (!novo.numero) return recusa('LN010', 'O número da nota é obrigatório.');
      if (!novo.empresa) return recusa('LN017', 'Diga qual empresa emitiu a nota: ACN ou Detech.');
      if (!novo.data_emissao) return recusa('LN013', 'O dia da emissão da nota é obrigatório.');
      if (novo.data_emissao > dia(0) || novo.data_emissao < '2000-01-01') return recusa('LN014', `O dia da emissão (${br(novo.data_emissao)}) não pode ser no futuro nem antes de 2000. Confira o dia.`);
      if (novo.pagamento_previsto_em && novo.pagamento_previsto_em < novo.data_emissao) return recusa('LN015', 'O pagamento previsto não pode ser antes da emissão da nota.');
      if (novo.pago_em) {
        if (novo.pago_em < novo.data_emissao) return recusa('LN018', 'O dia do pagamento não pode ser antes da emissão da nota.');
        if (novo.pago_em > dia(0)) return recusa('LN019', 'O dia do pagamento está no futuro. Registre só o pagamento que já aconteceu.');
      }
      // a entrega que a nota cobre: do MESMO empenho e ainda valendo
      let ent = null;
      if (novo.entrega_id) {
        ent = S.entregas.find(g => g.id === novo.entrega_id);
        if (!ent || ent.empenho_id !== novo.empenho_id) return recusa('LN022', 'Escolha uma entrega deste mesmo empenho (talvez a lista de entregas esteja antiga). Releia e faça de novo.', true);
        if (ent.situacao !== 'ativa' && (inserindo || novo.entrega_id !== antes.entrega_id)) return recusa('LN023', `A entrega ${ent.numero} está cancelada: escolha outra ou deixe a nota sem entrega.`, true);
      }
      // o dinheiro só se grava (e só se lê) com "Ver valores"
      const totAntes = antes ? (antes.valor_total ?? null) : null, pagoAntes = antes ? (antes.valor_pago ?? null) : null;
      let totNovo = totAntes, pagoNovo = pagoAntes, totMudou = false, pagoMudou = false;
      if (S.veValores) {
        const num = (v) => { const x = String(v ?? '').trim(); return x === '' ? null : Number(x); };
        if (tem('valor_total')) totNovo = num(d.valor_total);
        if (tem('valor_pago')) pagoNovo = num(d.valor_pago);
        if ((inserindo || tem('valor_total')) && totNovo === null) return recusa('LN020', 'Diga o valor da nota.');
        if (totNovo !== null && totNovo <= 0) return recusa('LN026', 'O valor da nota tem de ser maior que zero.');
        if (pagoNovo !== null && pagoNovo < 0) return recusa('LN029', 'O valor recebido não pode ser negativo.');
        if (novo.pago_em === null) { if (tem('valor_pago') && pagoNovo !== null) return recusa('LN027', 'Diga o dia do pagamento para registrar o valor recebido.'); pagoNovo = null; }
        totMudou = totNovo !== totAntes; pagoMudou = pagoNovo !== pagoAntes;
      }
      // a mesma nota (empresa + série + número) não pode estar ativa duas vezes no sistema inteiro: diz onde ela já está
      if (inserindo || novo.empresa !== antes.empresa || chaveDaNotaDeMentira(novo.numero) !== chaveDaNotaDeMentira(antes.numero) || chaveDaNotaDeMentira(novo.serie) !== chaveDaNotaDeMentira(antes.serie)) {
        const dup = S.notas.find(n => n.situacao === 'ativa' && n.empresa === novo.empresa && chaveDaNotaDeMentira(n.serie) === chaveDaNotaDeMentira(novo.serie) && chaveDaNotaDeMentira(n.numero) === chaveDaNotaDeMentira(novo.numero) && n.id !== (c.p_id || ''));
        if (dup) {
          const ia = S.instrumentos.find(i => i.id === dup.instrumento_id), ne = S.empenhos.find(e => e.id === dup.empenho_id);
          return recusa('LN021', `A nota ${dup.numero}${dup.serie ? ` (série ${dup.serie})` : ''} da ${novo.empresa} já está lançada na ata ou contrato ${ia.numero}, empenho ${ne.numero_ne}. Confira o número, a série ou a empresa.`);
        }
      }
      // os avisos: valem só quando o dado foi mexido agora, para a mesma observação não repetir o aviso a cada edição
      const avisos = [];
      if ((inserindo || tem('data_emissao')) && emp.data_emissao && novo.data_emissao < emp.data_emissao) {
        avisos.push({ codigo: 'emissao_antes_do_empenho', texto: `A nota é de ${br(novo.data_emissao)} e o empenho ${emp.numero_ne} é de ${br(emp.data_emissao)}: a nota veio antes do empenho. Confira os dias. Ela foi registrada.` });
      }
      if (S.veValores && (totMudou || pagoMudou) && pagoNovo !== null && totNovo !== null && pagoNovo > totNovo) avisos.push({ codigo: 'recebido_acima_da_nota', texto: 'O valor recebido é maior que o valor da nota. Confira. Foi registrado.' });
      const agora = carimbo();
      if (inserindo) {
        const texto = `lançou a nota ${novo.numero}${novo.serie ? ` (série ${novo.serie})` : ''} do empenho ${emp.numero_ne}${ent ? `, entrega ${ent.numero}` : ''}`;
        Object.assign(novo, { historico: [{ em: agora, por: 'ZZTESTE', acao: 'criada', texto }], motivo_cancelamento: null, cancelado_em: null, cancelado_por_nome: null,
          criado_por_nome: 'ZZTESTE', criado_em: agora, atualizado_por_nome: 'ZZTESTE', atualizado_em: agora });
        if (S.veValores) { novo.valor_total = totNovo; novo.valor_pago = pagoNovo; }
        S.notas.push(novo);
        anotar(ins.id, texto, 'nota_lancada');
        return { body: { ok: true, id: novo.id, atualizado_em: agora, avisos } };
      }
      // daqui para baixo é a edição: o que mudou, sem número de dinheiro
      const mudou = [];
      if (novo.empresa !== antes.empresa) mudou.push('empresa');
      if (novo.numero !== antes.numero) mudou.push(`número (${antes.numero} → ${novo.numero})`);
      if ((novo.serie ?? null) !== (antes.serie ?? null)) mudou.push('série');
      if (novo.data_emissao !== antes.data_emissao) mudou.push('dia da emissão');
      if ((novo.entrega_id ?? null) !== (antes.entrega_id ?? null)) mudou.push(novo.entrega_id === null ? 'ligação com a entrega retirada' : `entrega ${ent.numero} ligada`);
      if ((novo.pagamento_previsto_em ?? null) !== (antes.pagamento_previsto_em ?? null)) mudou.push('pagamento previsto');
      if ((novo.pago_em ?? null) !== (antes.pago_em ?? null)) mudou.push(novo.pago_em === null ? 'pagamento retirado' : antes.pago_em === null ? `pagamento registrado em ${br(novo.pago_em)}` : `dia do pagamento mudou para ${br(novo.pago_em)}`);
      if (totMudou) mudou.push('valor da nota');
      if (pagoMudou && novo.pago_em !== null) mudou.push('valor recebido');
      if ((novo.observacao ?? null) !== (antes.observacao ?? null)) mudou.push('observação');
      if ((novo.pdf_arquivo ?? null) !== (antes.pdf_arquivo ?? null)) mudou.push(novo.pdf_arquivo === null ? 'PDF retirado' : 'PDF');
      if ((novo.xml_arquivo ?? null) !== (antes.xml_arquivo ?? null)) mudou.push(novo.xml_arquivo === null ? 'XML retirado' : 'XML');
      if (!mudou.length) return { body: { ok: true, id: antes.id, atualizado_em: antes.atualizado_em, sem_mudanca: true, avisos: [] } };
      const texto = `editou a nota ${antes.numero}${antes.serie ? ` (série ${antes.serie})` : ''}: ${mudou.join(', ')}`;
      const historico = [...antes.historico, { em: agora, por: 'ZZTESTE', acao: 'editada', campos: mudou, texto }];
      Object.assign(antes, novo, { historico, atualizado_em: agora, atualizado_por_nome: 'ZZTESTE' });
      if (S.veValores) { antes.valor_total = totNovo; antes.valor_pago = pagoNovo; }
      else if (antes.pago_em === null && novo.pago_em === null && pagoAntes !== null) antes.valor_pago = null;   // quem não vê valores também tira o pagamento: o valor recebido sai junto
      anotar(ins.id, texto, 'nota_editada');
      return { body: { ok: true, id: antes.id, atualizado_em: agora, avisos } };
    }
    if (/\/rest\/v1\/rpc\/licitacao_nota_cancelar/.test(url)) {
      const c = JSON.parse(corpo); S.chamadas.push({ funcao: 'cancelar_nota', corpo: c });
      if (S.respostaDoProximoCancelamentoDeNota) { const r = S.respostaDoProximoCancelamentoDeNota; S.respostaDoProximoCancelamentoDeNota = null; return r.__http ? r.__http : { body: r }; }
      const recusa = (codigo, erro, reler = false) => ({ body: { ok: false, codigo, erro, reler } });
      const n = S.notas.find(x => x.id === c.p_id);
      if (!n) return recusa('LN002', 'Não achei esta nota (talvez a lista esteja antiga). Releia e faça de novo.', true);
      if (n.situacao === 'cancelada') return recusa('LN041', 'Esta nota já está cancelada.');
      if (c.p_atualizado_em && n.atualizado_em !== c.p_atualizado_em) return recusa('LN003', 'Outra pessoa mexeu nesta nota depois que você abriu. Releia e faça de novo.', true);
      const motivo = String(c.p_motivo ?? '').trim();
      if (motivo.length < 5) return recusa('LN040', 'Diga o motivo do cancelamento (5 letras ou mais).');
      if (n.pago_em) return recusa('LN042', `A nota ${n.numero} tem o pagamento registrado (${br(n.pago_em)}). Tire o pagamento (editando a nota) antes de cancelar.`);
      const emp = S.empenhos.find(e => e.id === n.empenho_id), agora = carimbo();
      Object.assign(n, { situacao: 'cancelada', motivo_cancelamento: motivo, cancelado_em: '2026-12-01T15:30:00+00:00', cancelado_por_nome: 'ZZTESTE', atualizado_em: agora, atualizado_por_nome: 'ZZTESTE',
        historico: [...n.historico, { em: agora, por: 'ZZTESTE', acao: 'cancelada', motivo, texto: `cancelou a nota (${motivo})` }] });
      anotar(n.instrumento_id, `cancelou a nota ${n.numero}${n.serie ? ` (série ${n.serie})` : ''} do empenho ${emp ? emp.numero_ne : '?'} (${motivo})`, 'nota_cancelada');
      return { body: { ok: true, id: n.id, atualizado_em: agora } };
    }
    // ── L4c: os documentos (o que o banco faz: a ligação opcional com UM registro da MESMA ata, o documento que mostra valores só para quem vê valores, o aviso da ata assinada repetida e os textos do
    //    histórico, que nunca dizem o título de um documento restrito; as frases e os códigos são os do SQL) ──
    if (/\/rest\/v1\/rpc\/licitacao_documento_gravar/.test(url)) {
      const c = JSON.parse(corpo); S.chamadas.push({ funcao: 'documento', corpo: c });
      if (S.respostaDoProximoDocumento) {
        const r = S.respostaDoProximoDocumento; S.respostaDoProximoDocumento = null;
        if (S.aoRecusarDocumento) { const f = S.aoRecusarDocumento; S.aoRecusarDocumento = null; f(); }
        return r.__http ? r.__http : { body: r };
      }
      const d = c.p_dados || {}, tem = (k) => Object.prototype.hasOwnProperty.call(d, k);
      const recusa = (codigo, erro, reler = false) => ({ body: { ok: false, codigo, erro, reler } });
      const txt = (v) => { const x = String(v ?? '').trim(); return x === '' ? null : x; };
      const inserindo = c.p_id === null;
      let antes = null, novo, ins;
      if (inserindo) {
        ins = S.instrumentos.find(i => i.id === txt(d.instrumento_id));
        if (!ins) return recusa('LD001', 'Não achei esta ata ou contrato (talvez a lista esteja antiga). Releia e faça de novo.', true);
        novo = { id: did(90 + S.documentos.length), instrumento_id: ins.id, situacao: 'ativo', tipo: null, titulo: '', observacao: null, mostra_valores: true, empenho_id: null, entrega_id: null, aditivo_id: null, nota_id: null, arquivo: null, arquivo_nome: null };
      } else {
        antes = S.documentos.find(x => x.id === c.p_id);
        // o documento que o banco esconde de quem não vê valores "não existe" para essa pessoa
        if (!antes || (antes.mostra_valores && !S.veValores)) return recusa('LD002', 'Não achei este documento (talvez a lista esteja antiga). Releia e faça de novo.', true);
        ins = S.instrumentos.find(i => i.id === antes.instrumento_id);
        if (antes.situacao === 'cancelado') return recusa('LD004', 'Este documento está cancelado e não se edita.', true);
        if (c.p_atualizado_em && antes.atualizado_em !== c.p_atualizado_em) return recusa('LD003', 'Outra pessoa mexeu neste documento depois que você abriu. Releia e faça de novo.', true);
        novo = { ...antes };
      }
      if (inserindo || tem('tipo')) novo.tipo = String(d.tipo ?? '').trim().toLowerCase();
      if (!Object.keys(TIPOS_DO_BANCO).includes(novo.tipo)) return recusa('LD012', 'Escolha o tipo do documento.');
      if (inserindo || tem('titulo')) novo.titulo = String(d.titulo ?? '').trim();
      if (inserindo || tem('observacao')) novo.observacao = txt(d.observacao);
      // se a tela não disser, o documento é escondido (o erro para o lado seguro); os quatro primeiros tipos sempre mostram valores
      if (inserindo || tem('mostra_valores')) novo.mostra_valores = d.mostra_valores === undefined || d.mostra_valores === null ? true : !!d.mostra_valores;
      if (['ata_contrato', 'nota_empenho', 'termo_aditivo', 'garantia'].includes(novo.tipo)) novo.mostra_valores = true;
      if (novo.mostra_valores && !S.veValores) return recusa('LD031', 'Este documento mostra valores em reais: só quem tem a caixa "Ver valores" o anexa ou o altera.');
      if (!novo.titulo) return recusa('LD010', 'Dê um título ao documento.');
      if (novo.titulo.length > 120) return recusa('LD011', 'O título do documento aceita até 120 letras.');
      if ((novo.observacao || '').length > 2000) return recusa('LD013', 'A observação aceita até 2.000 letras.');
      // o arquivo: só vale na pasta DESTA ata (a mesma regra da função `licitacao_nota_arquivo_ok`) e nunca se troca
      const prefixo = `privado:licitacoes/${ins.licitacao_id}/instrumentos/${ins.id}/documentos/`;
      if (inserindo) {
        const ar = txt(d.arquivo);
        if (ar === null) return recusa('LD024', 'Anexe o arquivo do documento.');
        if (!ar.startsWith(prefixo) || !/^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,159}$/.test(ar.slice(prefixo.length)) || ar.includes('..')) return recusa('LD023', 'O arquivo não está na pasta desta ata ou contrato. Envie o arquivo de novo.');
        const nome = txt(d.arquivo_nome) || ar.slice(prefixo.length).replace(/^[0-9]+_/, '');
        if (nome.length > 200) return recusa('LD014', 'O nome do arquivo aceita até 200 letras.');
        novo.arquivo = ar; novo.arquivo_nome = nome;
      } else if (tem('arquivo') || tem('arquivo_nome')) return recusa('LD026', 'O arquivo de um documento não se troca: anexe o novo e cancele este.');
      // a ligação opcional: UM registro da MESMA ata; tirar a ligação é mandar os dois vazios
      let ligTipo = null, ligRot = null;
      if (inserindo || tem('ligacao_tipo') || tem('ligacao_id')) {
        ligTipo = txt(d.ligacao_tipo) ? String(d.ligacao_tipo).trim().toLowerCase() : null;
        const ligId = txt(d.ligacao_id);
        if ((ligTipo === null) !== (ligId === null) || (ligTipo !== null && !['empenho', 'entrega', 'aditivo', 'nota'].includes(ligTipo))) return recusa('LD020', 'Escolha o registro a que o documento se liga (empenho, entrega, aditivo ou nota), ou deixe sem ligação.');
        Object.assign(novo, { empenho_id: null, entrega_id: null, aditivo_id: null, nota_id: null });
        if (ligTipo === 'empenho') {
          const e = S.empenhos.find(x => x.id === ligId && x.instrumento_id === ins.id);
          if (!e) return recusa('LD021', 'Escolha um empenho desta ata ou contrato (talvez a lista de empenhos esteja antiga). Releia e faça de novo.', true);
          if (e.situacao !== 'ativo' && (inserindo || ligId !== antes.empenho_id)) return recusa('LD022', `O empenho ${e.numero_ne} está cancelado: escolha outro ou deixe o documento sem ligação.`, true);
          novo.empenho_id = e.id; ligRot = `ao empenho ${e.numero_ne}`;
        } else if (ligTipo === 'entrega') {
          const g = S.entregas.find(x => x.id === ligId), e = g && S.empenhos.find(x => x.id === g.empenho_id && x.instrumento_id === ins.id);
          if (!g || !e) return recusa('LD021', 'Escolha uma entrega desta ata ou contrato (talvez a lista de entregas esteja antiga). Releia e faça de novo.', true);
          if (g.situacao !== 'ativa' && (inserindo || ligId !== antes.entrega_id)) return recusa('LD022', `A entrega ${g.numero} do empenho ${e.numero_ne} está cancelada: escolha outra ou deixe o documento sem ligação.`, true);
          novo.entrega_id = g.id; ligRot = `à entrega ${g.numero} do empenho ${e.numero_ne}`;
        } else if (ligTipo === 'aditivo') {
          const a = S.aditivos.find(x => x.id === ligId && x.instrumento_id === ins.id);
          if (!a) return recusa('LD021', 'Escolha um aditivo desta ata ou contrato (talvez a lista de aditivos esteja antiga). Releia e faça de novo.', true);
          if (a.situacao !== 'ativo' && (inserindo || ligId !== antes.aditivo_id)) return recusa('LD022', `O aditivo ${a.numero} está cancelado: escolha outro ou deixe o documento sem ligação.`, true);
          novo.aditivo_id = a.id; ligRot = `ao aditivo ${a.numero}`;
        } else if (ligTipo === 'nota') {
          const n = S.notas.find(x => x.id === ligId && x.instrumento_id === ins.id);
          if (!n) return recusa('LD021', 'Escolha uma nota fiscal desta ata ou contrato (talvez a lista de notas esteja antiga). Releia e faça de novo.', true);
          if (n.situacao !== 'ativa' && (inserindo || ligId !== antes.nota_id)) return recusa('LD022', `A nota ${n.numero} está cancelada: escolha outra ou deixe o documento sem ligação.`, true);
          novo.nota_id = n.id; ligRot = `à nota ${n.numero}${n.serie ? ` (série ${n.serie})` : ''}`;
        }
      }
      // o aviso: mais de uma ata ou contrato assinado ativo (o substituto entra e o antigo se cancela, com o motivo)
      const avisos = [];
      if (novo.tipo === 'ata_contrato' && (inserindo || antes.tipo !== 'ata_contrato')) {
        const outras = S.documentos.filter(x => x.instrumento_id === ins.id && x.tipo === 'ata_contrato' && x.situacao === 'ativo' && x.id !== novo.id).length;
        if (outras > 0) avisos.push({ codigo: 'outra_ata_ativa', texto: 'Já existe outro documento ativo do tipo "Ata ou contrato assinado" nesta ata. Se este é o substituto, cancele o antigo (com o motivo). Foi registrado.' });
      }
      const agora = carimbo();
      if (inserindo) {
        Object.assign(novo, { motivo_cancelamento: null, cancelado_em: null, cancelado_por_nome: null, historico: [{ em: agora, por: 'ZZTESTE', acao: 'anexado', texto: `anexou o documento${ligRot ? `, ligado ${ligRot}` : ''}` }],
          criado_por_nome: 'ZZTESTE', criado_em: agora, atualizado_por_nome: 'ZZTESTE', atualizado_em: agora });
        S.documentos.push(novo);
        // a ata nunca diz o título de um documento que mostra valores (quem lê o histórico pode não ver valores)
        anotar(ins.id, `anexou ${novo.mostra_valores ? `um documento (${rotuloDoTipoNoBanco(novo.tipo)})` : `o documento «${novo.titulo}» (${rotuloDoTipoNoBanco(novo.tipo)})`}${ligRot ? `, ligado ${ligRot}` : ''}`, 'documento_anexado');
        return { body: { ok: true, id: novo.id, atualizado_em: agora, avisos } };
      }
      // daqui para baixo é a edição: o que mudou, sem número de dinheiro
      const mudou = [];
      if (novo.tipo !== antes.tipo) mudou.push('tipo');
      if (novo.titulo !== antes.titulo) mudou.push('título');
      if ((novo.observacao ?? null) !== (antes.observacao ?? null)) mudou.push('observação');
      if (novo.mostra_valores !== antes.mostra_valores) mudou.push('marca "mostra valores"');
      if ([novo.empenho_id, novo.entrega_id, novo.aditivo_id, novo.nota_id].join('|') !== [antes.empenho_id, antes.entrega_id, antes.aditivo_id, antes.nota_id].join('|')) mudou.push(ligTipo === null ? 'ligação retirada' : `ligado ${ligRot}`);
      if (!mudou.length) return { body: { ok: true, id: antes.id, atualizado_em: antes.atualizado_em, sem_mudanca: true, avisos: [] } };
      const rotuloAntes = rotuloDoTipoNoBanco(antes.tipo), tituloAntes = antes.titulo, restrito = antes.mostra_valores || novo.mostra_valores;
      const historico = [...antes.historico, { em: agora, por: 'ZZTESTE', acao: 'editado', campos: mudou, texto: `editou o documento: ${mudou.join(', ')}` }];
      Object.assign(antes, novo, { historico, atualizado_em: agora, atualizado_por_nome: 'ZZTESTE' });
      anotar(ins.id, `editou ${restrito ? `um documento (${rotuloAntes})` : `o documento «${tituloAntes}» (${rotuloAntes})`}: ${mudou.join(', ')}`, 'documento_editado');
      return { body: { ok: true, id: antes.id, atualizado_em: agora, avisos } };
    }
    if (/\/rest\/v1\/rpc\/licitacao_documento_cancelar/.test(url)) {
      const c = JSON.parse(corpo); S.chamadas.push({ funcao: 'cancelar_documento', corpo: c });
      if (S.respostaDoProximoCancelamentoDeDocumento) { const r = S.respostaDoProximoCancelamentoDeDocumento; S.respostaDoProximoCancelamentoDeDocumento = null; return r.__http ? r.__http : { body: r }; }
      const recusa = (codigo, erro, reler = false) => ({ body: { ok: false, codigo, erro, reler } });
      const x = S.documentos.find(d => d.id === c.p_id);
      if (!x || (x.mostra_valores && !S.veValores)) return recusa('LD002', 'Não achei este documento (talvez a lista esteja antiga). Releia e faça de novo.', true);
      if (x.situacao === 'cancelado') return recusa('LD041', 'Este documento já está cancelado.');
      if (c.p_atualizado_em && x.atualizado_em !== c.p_atualizado_em) return recusa('LD003', 'Outra pessoa mexeu neste documento depois que você abriu. Releia e faça de novo.', true);
      const motivo = String(c.p_motivo ?? '').trim();
      if (motivo.length < 5) return recusa('LD040', 'Diga o motivo do cancelamento (5 letras ou mais).');
      const agora = carimbo();
      Object.assign(x, { situacao: 'cancelado', motivo_cancelamento: motivo, cancelado_em: '2026-12-01T15:30:00+00:00', cancelado_por_nome: 'ZZTESTE', atualizado_em: agora, atualizado_por_nome: 'ZZTESTE',
        historico: [...x.historico, { em: agora, por: 'ZZTESTE', acao: 'cancelado', motivo, texto: `cancelou o documento (${motivo})` }] });
      anotar(x.instrumento_id, `cancelou ${x.mostra_valores ? `um documento (${rotuloDoTipoNoBanco(x.tipo)})` : `o documento «${x.titulo}» (${rotuloDoTipoNoBanco(x.tipo)})`} (${motivo})`, 'documento_cancelado');
      return { body: { ok: true, id: x.id, atualizado_em: agora } };
    }
    // ── L5: ajustar os dias dos avisos (a função repete as recusas e a conta do banco: só Admin e Gerente de Licitações, o carimbo velho vira LC002, e o que não muda não renova o carimbo) ──
    if (/\/rest\/v1\/rpc\/licitacao_alertas_config_gravar/.test(url)) {
      const c = JSON.parse(corpo); S.chamadas.push({ funcao: 'avisos', corpo: c });
      if (S.aoGravarAvisos) { const f = S.aoGravarAvisos; S.aoGravarAvisos = null; f(); }   // "outra pessoa ajustou antes de eu gravar"
      if (S.respostaDaProximaGravacaoDosAvisos) { const r = S.respostaDaProximaGravacaoDosAvisos; S.respostaDaProximaGravacaoDosAvisos = null; return r.__http ? r.__http : { body: r }; }
      const recusa = (codigo, erro, reler = false) => ({ body: { ok: false, codigo, erro, reler } });
      if (!S.avisos.podeAjustar) return recusa('LC001', 'Só o Admin e o Gerente de Licitações ajustam os avisos das atas e dos contratos.');
      const atual = S.avisos.config;
      if (c.p_atualizado_em && c.p_atualizado_em !== atual.atualizado_em) return recusa('LC002', 'Outra pessoa ajustou os avisos depois que você abriu. Releia e faça de novo.', true);
      const mudou = Object.keys(c.p_dados || {}).filter(k => JSON.stringify(c.p_dados[k]) !== JSON.stringify(atual[k]));
      if (!mudou.length) return { body: { ok: true, sem_mudanca: true, pode_ajustar: true, config: { ...atual } } };
      const nova = { ...atual };
      for (const k of mudou) nova[k] = c.p_dados[k];
      Object.assign(nova, { atualizado_por_nome: 'ZZTESTE', atualizado_em: carimbo() });
      S.avisos.config = nova;
      return { body: { ok: true, pode_ajustar: true, config: { ...nova } } };
    }
    // ── L5: o "Já cuidei" do painel Avisos (a gravação de sempre em `mencoes`, só respondida quando o cenário liga `simularMencoes`) ──
    if (metodo === 'PATCH' && S.simularMencoes && /\/rest\/v1\/mencoes\?/.test(url) && /contexto=eq\.calendario/.test(url)) {
      const ids = ((/[?&]id=in\.\(([^)]*)\)/.exec(url) || [])[1] || '').split(',').map(x => x.replace(/"/g, '').trim()).filter(Boolean);
      S.chamadas.push({ funcao: 'ja_cuidei', ids, corpo: JSON.parse(corpo) });
      const feitos = S.mencoes.filter(m => ids.includes(m.id));
      feitos.forEach(m => { m.resolvida = true; });
      return { body: feitos.map(m => ({ id: m.id })) };
    }
    // ── L4b: o armazenamento privado (o PDF e o XML da nota sobem antes da gravação; abrir um arquivo pede o endereço assinado na hora do clique) ──
    if (metodo === 'POST' && /\/storage\/v1\/object\/acn-privado\//.test(url)) {
      const caminho = url.split('/storage/v1/object/acn-privado/')[1].split('?')[0];
      S.envios.push({ caminho });
      if (S.falharEnvio) { const r = S.falharEnvio; S.falharEnvio = null; return r; }
      return { body: { Id: `envio-${S.envios.length}`, Key: `acn-privado/${caminho}` } };
    }
    if (metodo === 'POST' && /\/storage\/v1\/object\/sign\/acn-privado\//.test(url)) {
      const caminho = url.split('/storage/v1/object/sign/acn-privado/')[1].split('?')[0];
      S.assinaturas.push(caminho);
      return { body: { signedURL: `/object/sign/acn-privado/${caminho}?token=teste` } };
    }
    return null;
  };
  return S;
}

async function cenario(nome, opcoes, fn) {
  if (ONLY && !ONLY.test(nome)) return;
  console.log(`\n=== ${nome}`);
  let ctx;
  try { ctx = await abrir(opcoes); await fn(ctx); }
  catch (e) { confere(`${nome}: terminou sem erro inesperado`, false, (e && e.stack) || String(e)); }
  finally {
    if (ctx) {
      confere(`${nome}: sem exceção de JavaScript na página`, ctx.falhasDePagina.length === 0, ctx.falhasDePagina.join(' | '));
      await ctx.browser.close();
    }
  }
}

// o que o sistema grava sozinho ao abrir como Admin (encerrar o "Ver como") não conta: o que importa é o que o TESTE provocou
const gravadas = (gravacoes) => gravacoes.filter(g => !/\/rpc\/ver_como_/.test(g.url));
const norm = (t) => String(t || '').replace(/\s+/g, ' ').trim();
const hash = (page) => page.evaluate(() => location.hash);
const abrirLink = async (page, h) => { await page.goto(BASE + h, { waitUntil: 'domcontentloaded' }); await esperarSistema(page); };
const esperarPainel = async (page) => { await page.waitForFunction(() => { const p = document.querySelector('.acn-ct-painel'); return !!p && !p.innerText.includes('Carregando'); }, { timeout: 40000 }); await espera(500); };
const abrirPagina = async (page, id = ATA) => { await abrirLink(page, `#/licitacoes/contrato/${id}`); await page.waitForSelector('.acn-ct-pagina', { timeout: 40000 }); await esperarPainel(page); };
const clicarAbaDeDentro = (page, rotulo) => page.evaluate((r) => { const l = document.querySelector('.acn-ct-pagina [role="tablist"]'); const b = [...l.querySelectorAll('[role="tab"]')].find(x => ((x.querySelector('span') || x).innerText || '').trim() === r); if (!b) throw new Error('aba de dentro não achada ' + r); b.click(); }, rotulo);
const abasDeDentro = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-ct-pagina [role="tab"]')].map(b => ({ r: ((b.querySelector('span') || b).innerText || '').trim(), c: b.querySelector('em') ? b.querySelector('em').innerText.trim() : null, ativa: b.getAttribute('aria-selected') === 'true' })));
const clicarBotao = (page, texto, dentro = 'body') => page.evaluate((t, d) => { const raiz = document.querySelector(d) || document.body; const b = [...raiz.querySelectorAll('button')].find(x => x.innerText.replace(/\s+/g, ' ').trim() === t && !x.disabled); if (!b) throw new Error('botão não achado: ' + t + ' em ' + d); b.click(); }, texto, dentro);
const botoes = (page, dentro) => page.evaluate((d) => [...(document.querySelector(d) || document.body).querySelectorAll('button')].map(b => ({ t: b.innerText.replace(/\s+/g, ' ').trim(), off: b.disabled })), dentro);
// (o cabeçalho de tabela e o rótulo do KPI saem em MAIÚSCULA pelo estilo da página: o teste lê o texto escrito no código, com `textContent`, que não sofre o `text-transform`)
const kpis = (page) => page.evaluate(() => { const n = (t) => String(t || '').replace(/\s+/g, ' ').trim(); return [...document.querySelectorAll('.acn-ct-painel .acn-kpi')].map(k => ({ rot: n(k.querySelector('.rot').textContent), val: n(k.querySelector('.val').innerText), sub: n((k.querySelector('.sub') || {}).innerText || '') })); });
const linhasDaTabela = (page, primeiroCabecalho, dentro = '.acn-ct-painel') => page.evaluate((c, d) => {
  const raiz = document.querySelector(d); if (!raiz) return null;
  const t = [...raiz.querySelectorAll('table')].find(x => x.querySelector('th') && x.querySelector('th').textContent.trim() === c);
  if (!t) return null;
  return [...t.querySelectorAll('tbody tr')].map(tr => ({ cls: tr.className, celulas: [...tr.children].map(td => td.innerText.replace(/\s+/g, ' ').trim()) }));
}, primeiroCabecalho, dentro);
const cabecalhos = (page, primeiroCabecalho, dentro = '.acn-ct-painel') => page.evaluate((c, d) => { const raiz = document.querySelector(d); const t = [...raiz.querySelectorAll('table')].find(x => x.querySelector('th') && x.querySelector('th').textContent.trim() === c); return t ? [...t.querySelectorAll('thead th')].map(th => th.textContent.trim()) : null; }, primeiroCabecalho, dentro);
const chips = (page, grupo, dentro = '.acn-ct-painel') => page.evaluate((g, d) => { const el = [...document.querySelector(d).querySelectorAll('[role="group"]')].find(x => x.getAttribute('aria-label') === g); return el ? [...el.querySelectorAll('button')].map(b => ({ t: b.innerText.replace(/\s+/g, ' ').trim(), on: b.getAttribute('aria-pressed') === 'true' })) : null; }, grupo, dentro);
const foto = (page, nome) => page.screenshot({ path: `${FOTOS}/l3a_${nome}.png` });
const semRolagemLateral = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const toasts = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-avisos .acn-aviso')].map(a => a.innerText.replace(/\s+/g, ' ').trim()));
const faixasVermelhas = (page, dentro = 'body') => page.evaluate((d) => [...document.querySelector(d).querySelectorAll('.acn-faixa.tom-erro')].map(f => f.innerText.replace(/\s+/g, ' ').trim()), dentro);
const esperarSumir = (page, seletor, ms = 20000) => page.waitForFunction((s) => !document.querySelector(s), { timeout: ms }, seletor);
const esperarTexto = (page, seletor, texto, ms = 20000) => page.waitForFunction((s, t) => { const e = document.querySelector(s); return !!e && e.innerText.replace(/\s+/g, ' ').includes(t); }, { timeout: ms }, seletor, texto);

/** Marca o controle do campo (achado pelo rótulo exato) e devolve o seletor dele. */
let marcas = 0;
const campo = async (page, rotulo, dentro = '[role=dialog]') => {
  const nome = 'c' + (++marcas);
  const ok = await page.evaluate((r, n, d) => {
    const raiz = document.querySelector(d); if (!raiz) return false;
    const l = [...raiz.querySelectorAll('label')].find(x => x.textContent.replace(/\s+/g, ' ').trim() === r);
    const el = l && l.htmlFor && document.getElementById(l.htmlFor);
    if (!el) return false; el.setAttribute('data-t', n); return true;
  }, rotulo, nome, dentro);
  if (!ok) throw new Error(`campo não achado: ${rotulo} em ${dentro}`);
  return `[data-t="${nome}"]`;
};
// Limpa o campo como o React o vê (o gravador nativo + o evento `input`). O "triplo clique + Backspace" NÃO serve aqui: no Chrome sem tela ele só põe o cursor e o texto antigo fica (foi o que deu "24" no lugar de "2").
const limpar = (page, seletor) => page.$eval(seletor, (el) => {
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, '');
  el.dispatchEvent(new Event('input', { bubbles: true }));
});
const digitar = async (page, rotulo, texto, dentro) => { const s = await campo(page, rotulo, dentro); await limpar(page, s); if (texto) await page.type(s, texto); return s; };
const escolher = async (page, rotulo, valor, dentro) => { const s = await campo(page, rotulo, dentro); await page.select(s, valor); return s; };
const valorDe = async (page, rotulo, dentro) => { const s = await campo(page, rotulo, dentro); return page.$eval(s, el => el.value); };
const colar = async (page, seletor, texto) => {
  await page.$eval(seletor, (el, v) => { const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }, texto);
};
const quantidadeDoItem = async (page, n, texto, dentro = '[role=dialog]') => {
  const s = `${dentro} input[aria-label="Quantidade do item ${n}"]`;
  await limpar(page, s); if (texto) await page.type(s, texto);
};
// a pergunta (pedirTexto) põe o foco e seleciona o campo um instante DEPOIS de aparecer; digitar antes disso perdia as primeiras letras (a mão de gente não é tão rápida)
const esperarPergunta = async (page) => { await page.waitForSelector('.acn-dialogo', { timeout: 10000 }); await espera(400); };

// ── 01/12/2026: o que os cenários do botão "Puxar da formação de preço" usam ──
const JANELA_PUXAR = '[role=dialog][aria-label="Puxar da formação de preço"]';
const lerJanelaPuxar = (page) => page.evaluate((s) => {
  const d = document.querySelector(s); if (!d) return null;
  const n = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  return {
    titulo: n((d.querySelector('.modal-title') || {}).innerText),
    origem: n((d.querySelector('[data-teste="origem-da-lista"]') || {}).innerText),
    aviso: n((d.querySelector('.acn-faixa.tom-atencao') || {}).innerText),
    // (o rótulo sai em MAIÚSCULA pelo estilo da página: o teste lê o texto escrito no código, com `textContent`; e a linha de contagem é o `p` com `role=status`, não a faixa âmbar, que também o tem)
    rotulo: n((d.querySelector('label') || {}).textContent),
    texto: (d.querySelector('textarea') || {}).value,
    status: n((d.querySelector('p[role=status]') || {}).innerText),
    cabecalho: [...d.querySelectorAll('thead th')].map(th => n(th.textContent)),
    linhas: [...d.querySelectorAll('tbody tr')].map(tr => ({ cls: tr.className, c: [...tr.children].map(td => n(td.innerText)) })),
    botoes: [...d.querySelectorAll('.acn-modal-rodape button')].map(b => ({ t: n(b.innerText), off: b.disabled })),
  };
}, JANELA_PUXAR);
const abrirEmpenho = (page) => clicarBotao(page, 'Registrar empenho', '.acn-ct-painel');
const DIALOGO_EMPENHO = '[role=dialog][aria-label="Registrar empenho"]';
const chamadas = (S, funcao) => S.chamadas.filter(c => c.funcao === funcao);

// ── L3b: o que os cenários das entregas usam ──
const historico = (page) => page.evaluate(() => history.length);
// põe o valor como o React o vê (o gravador nativo + o evento `input`): serve para o campo de data, que não se digita no Chrome sem tela
const definir = (page, seletor, valor) => page.$eval(seletor, (el, v) => {
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}, valor);
// a janela das entregas e o formulário de UMA entrega são duas janelas empilhadas: cada uma tem o seu nome (o `aria-label`), e o seletor genérico `[role=dialog]` acharia só a de baixo
const JANELA_ENTREGAS = (ne) => `[role=dialog][aria-label="Entregas do empenho ${ne}"]`;
const FORM_ENTREGA_NOVA = (ne) => `[role=dialog][aria-label="Registrar entrega do empenho ${ne}"]`;
const FORM_ENTREGA = (numero, ne, cancelada = false) => `[role=dialog][aria-label="Entrega ${numero} do empenho ${ne}${cancelada ? ' · cancelada' : ''}"]`;
const DIALOGO_DO_EMPENHO = (ne) => `[role=dialog][aria-label="Empenho ${ne}"]`;
const quantidadeEntregue = async (page, n, texto, dentro) => {
  const s = `${dentro} input[aria-label="Quantidade entregue do item ${n}"]`;
  await limpar(page, s); if (texto) await page.type(s, texto);
};
/** O botão "Entregas" da linha do empenho abre a janela das entregas dele. */
const abrirEntregas = async (page, ne) => {
  await page.evaluate((n) => {
    const tr = [...document.querySelectorAll('.acn-ct-painel tbody tr')].find(x => x.innerText.startsWith(n)); if (!tr) throw new Error('linha não achada ' + n);
    const b = [...tr.querySelectorAll('button')].find(x => /^Entregas/.test(x.innerText.trim())); if (!b) throw new Error('botão Entregas não achado em ' + n);
    b.click();
  }, ne);
  await page.waitForSelector(JANELA_ENTREGAS(ne), { timeout: 20000 }); await espera(400);
};
const abrirEmpenhoDaLista = async (page, ne) => {
  await page.evaluate((n) => { const tr = [...document.querySelectorAll('.acn-ct-painel tbody tr')].find(x => x.innerText.startsWith(n)); [...tr.querySelectorAll('button')].find(b => /^(Abrir|Ver)$/.test(b.innerText.trim())).click(); }, ne);
  await page.waitForSelector(DIALOGO_DO_EMPENHO(ne), { timeout: 20000 }); await espera(400);
};
/** Na janela das entregas, o botão "Abrir" (ou "Ver") da linha da entrega `rotulo` ("Entrega 1") abre o formulário dela. */
const abrirEntregaDaLista = async (page, ne, rotulo, formulario) => {
  await page.evaluate((j, r) => {
    const d = document.querySelector(j); const tr = [...d.querySelectorAll('tbody tr')].find(x => x.children[0].innerText.trim() === r); if (!tr) throw new Error('entrega não achada ' + r);
    [...tr.querySelectorAll('button')].find(b => /^(Abrir|Ver)$/.test(b.innerText.trim())).click();
  }, JANELA_ENTREGAS(ne), rotulo);
  await page.waitForSelector(formulario, { timeout: 20000 }); await espera(400);
};
/** O que o formulário de uma entrega mostra: foco, campos sem rótulo, rótulos, cabeçalhos e uma linha por item (a quantidade digitada e se o campo está travado à parte). */
const lerFormDeEntrega = (page, seletor) => page.evaluate((s) => {
  const d = document.querySelector(s); if (!d) return null;
  const lab = [...d.querySelectorAll('label')].map(l => l.textContent.replace(/\s+/g, ' ').trim());
  const th = [...d.querySelectorAll('thead th')].map(t => t.textContent.trim());
  const linhas = [...d.querySelectorAll('tbody tr')].map(tr => { const i = tr.querySelector('input'); return { cls: tr.className, c: [...tr.children].map(td => td.innerText.replace(/\s+/g, ' ').trim()), qtd: i ? i.value : null, off: i ? i.disabled : null, invalido: i ? i.getAttribute('aria-invalid') : null }; });
  const semLabel = [...d.querySelectorAll('input,select,textarea')].filter(c => !c.getAttribute('aria-label') && (!c.id || !d.querySelector('label[for="' + c.id + '"]'))).length;
  return { foco: document.activeElement === d, lab, th, linhas, semLabel, contador: ((d.querySelector('.acn-filtros .acn-ajuda') || {}).innerText || '').trim() };
}, seletor);
// L3b: as entregas do cenário. NE101 (itens 1 e 3): a entrega 1 levou os 4 do item 1 (o item 3 segue por entregar) e a entrega 2, CANCELADA, não conta;
// NE103 (adesão): uma entrega levou tudo; NE102 (atrasada) e o empenho do contrato ficam sem entrega.
const semearEntregas = (S) => {
  const g = (n, empN, numero, quando, quem, obs, linhas, extra = {}) => ({
    id: gid(n), instrumento_id: ATA, empenho_id: eid(empN), numero, data_entrega: quando, quem_recebeu: quem, observacao: obs,
    situacao: 'ativa', motivo_cancelamento: null, cancelado_em: null, cancelado_por_nome: null,
    historico: [{ em: STAMP_G, por: 'Fulano', acao: 'criada', itens: linhas.map(([i, q]) => `item ${i}: ${q}`) }],
    criado_por_nome: 'Fulano', criado_em: STAMP_G, atualizado_por_nome: 'Fulano', atualizado_em: STAMP_G,
    linhas: linhas.map(([i, q], k) => ({ id: glid(n * 10 + k), entrega_id: gid(n), item_id: iid(i), quantidade: q })),
    ...extra,
  });
  S.entregas = [
    g(1, 1, 1, dia(-3), 'Maria (almoxarifado)', 'Primeira leva', [[1, 4]]),
    g(2, 1, 2, dia(-2), 'Carlos', null, [[3, 10]], { situacao: 'cancelada', motivo_cancelamento: 'Lançada no empenho errado', cancelado_em: '2026-11-25T14:00:00+00:00', cancelado_por_nome: 'Beltrano',
      historico: [{ em: STAMP_G, por: 'Fulano', acao: 'criada', itens: ['item 3: 10'] }, { em: '2026-11-25T14:00:00+00:00', por: 'Beltrano', acao: 'cancelada', motivo: 'Lançada no empenho errado' }] }),
    g(3, 3, 1, dia(-1), 'Equipe do Órgão Carona', null, [[1, 6]]),
  ];
  // o que o teste acrescenta "por outra pessoa" no meio do cenário (a janela aberta não sabe)
  S.entregaDeOutraPessoa = (empN, itemN, qtd, numero, n) => S.entregas.push(g(n, empN, numero, dia(-1), 'Outra pessoa', null, [[itemN, qtd]]));
};
// ── L4a: o que os cenários dos aditivos usam ──
// Os aditivos da ata (a quantidade registrada dos itens já é a de depois deles: o item 1 era 5 e o aditivo 2 somou 5; o item 2 era 6 e o 3 tirou 1; o item 3 era 200 e o 3 somou 50,5):
//   1 prazo ativo ("1º Termo Aditivo": ia até dia(-165) e foi a dia(35)) · 2 quantidade ativo (item 1 +5) · 3 quantidade ativo ("2º Termo Aditivo": item 2 −1 e item 3 +50,5)
//   4 quantidade CANCELADO (item 2 +2, "Lançado na ata errada") · 5 prazo ativo (de dia(35) a dia(200), o fim da vigência de hoje da ata).
// O contrato não tem aditivo nenhum.
const semearAditivos = (S) => {
  const l = (n, k, itemN, variacao, antes) => ({ id: alid(n * 10 + k), aditivo_id: aid(n), item_id: iid(itemN), variacao, quantidade_antes: antes, quantidade_depois: Math.round((antes + variacao) * 1000) / 1000, criado_em: STAMP_A });
  const a = (n, tipo, extra, linhas = []) => ({
    id: aid(n), instrumento_id: ATA, numero: n, tipo, identificacao: null, data_assinatura: null, observacao: null, vigencia_fim_anterior: null, vigencia_fim_nova: null,
    situacao: 'ativo', motivo_cancelamento: null, cancelado_em: null, cancelado_por_nome: null,
    historico: [{ em: STAMP_A, por: 'Fulano', acao: 'criado' }], criado_por_nome: 'Fulano', criado_em: STAMP_A, atualizado_por_nome: 'Fulano', atualizado_em: STAMP_A,
    linhas, ...extra,
  });
  S.aditivos = [
    a(1, 'prazo', { identificacao: '1º Termo Aditivo', data_assinatura: dia(-170), observacao: 'Prorrogação por 12 meses', vigencia_fim_anterior: dia(-165), vigencia_fim_nova: dia(35) }),
    a(2, 'quantidade', { data_assinatura: dia(-60) }, [l(2, 0, 1, 5, 5)]),
    a(3, 'quantidade', { identificacao: '2º Termo Aditivo', observacao: 'Ajuste do kit e do cabo' }, [l(3, 0, 2, -1, 6), l(3, 1, 3, 50.5, 200)]),
    a(4, 'quantidade', { situacao: 'cancelado', motivo_cancelamento: 'Lançado na ata errada', cancelado_em: '2026-11-25T14:00:00+00:00', cancelado_por_nome: 'Beltrano',
      historico: [{ em: STAMP_A, por: 'Fulano', acao: 'criado' }, { em: '2026-11-25T14:00:00+00:00', por: 'Beltrano', acao: 'cancelado', motivo: 'Lançado na ata errada' }] }, [l(4, 0, 2, 2, 5)]),
    a(5, 'prazo', { vigencia_fim_anterior: dia(35), vigencia_fim_nova: dia(200) }),
  ];
};
// o oráculo da sugestão "mais 12 meses" (a conta do Postgres: `date + interval 'N months'`, o dia 31 que cai num mês curto vai para o último dia dele); a regra da tela tem teste próprio
const maisMeses = (iso, n) => {
  const [y, m, d] = iso.split('-').map(Number); const total = y * 12 + (m - 1) + n; const ano = Math.floor(total / 12), mes = total - ano * 12;
  const ultimo = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  return `${String(ano).padStart(4, '0')}-${String(mes + 1).padStart(2, '0')}-${String(Math.min(d, ultimo)).padStart(2, '0')}`;
};
const NOVO_ADITIVO = '[role=dialog][aria-label="Registrar aditivo"]';
/** A janela de um aditivo que já existe: o nome é o título (`Aditivo 3 "2º Termo Aditivo"`, com " · cancelado" no cancelado); as aspas do título vão dentro do seletor, por isso as aspas simples. */
const JANELA_DO_ADITIVO = (titulo) => `[role=dialog][aria-label='${titulo}']`;
/** O botão "Abrir" (ou "Ver", se está cancelado) da linha do aditivo `numero` na tabela da aba Histórico. */
const abrirAditivoDaLista = async (page, numero, janela) => {
  await page.evaluate((n) => {
    const tr = [...document.querySelectorAll('.acn-ct-painel tbody tr')].find(x => new RegExp('^Aditivo ' + n + '(\\s|$)').test(x.children[0].innerText.trim())); if (!tr) throw new Error('aditivo não achado na lista: ' + n);
    [...tr.querySelectorAll('button')].find(b => /^(Abrir|Ver)$/.test(b.innerText.trim())).click();
  }, numero);
  await page.waitForSelector(janela, { timeout: 20000 }); await espera(400);
};
/** As linhas da tabela do aditivo de quantidade (a janela de registrar): o texto de cada célula, o sentido e a quantidade digitados e se a linha está marcada como problema. */
const linhasDoAditivoNovo = (page) => page.evaluate((s) => {
  const d = document.querySelector(s); if (!d) return null;
  return [...d.querySelectorAll('tbody tr')].map(tr => { const sel = tr.querySelector('select'), inp = tr.querySelector('input'); return { cls: tr.className, c: [...tr.children].map(td => td.innerText.replace(/\s+/g, ' ').trim()), sentido: sel ? sel.value : null, qtd: inp ? inp.value : null, invalido: inp ? inp.getAttribute('aria-invalid') : null }; });
}, NOVO_ADITIVO);
// a mesma ideia do `lerFormDeEntrega`: foco, campos sem rótulo, rótulos, legendas e cabeçalhos da janela do aditivo
const lerJanelaDoAditivo = (page, seletor) => page.evaluate((s) => {
  const d = document.querySelector(s); if (!d) return null;
  const semLabel = [...d.querySelectorAll('input,select,textarea')].filter(c => !c.getAttribute('aria-label') && (!c.id || !d.querySelector('label[for="' + c.id + '"]')) && c.type !== 'checkbox').length;
  return {
    foco: document.activeElement === d, semLabel,
    lab: [...d.querySelectorAll('label')].map(x => x.textContent.replace(/\s+/g, ' ').trim()),
    legendas: [...d.querySelectorAll('legend')].map(x => x.innerText.trim()),
    th: [...d.querySelectorAll('thead th')].map(t => t.textContent.trim()),
    larga: d.classList.contains('acn-ct-form-larga'),
    rodape: [...d.querySelectorAll('.acn-modal-rodape button')].map(b => ({ t: b.innerText.replace(/\s+/g, ' ').trim(), off: b.disabled, title: b.getAttribute('title') || '' })),
    todosTravados: [...d.querySelectorAll('fieldset input, fieldset select, fieldset textarea')].every(c => c.matches(':disabled')),
  };
}, seletor);
// clica no chip `texto` do grupo `grupo` (os grupos "Mostrar", "Origem" e "Entrega" repetem o rótulo "Todas": o botão sozinho não diz qual)
const clicarChip = (page, grupo, texto, dentro = '.acn-ct-painel') => page.evaluate((g, t, d) => {
  const el = [...document.querySelector(d).querySelectorAll('[role="group"]')].find(x => x.getAttribute('aria-label') === g);
  if (!el) throw new Error('grupo de chips não achado: ' + g);
  const b = [...el.querySelectorAll('button')].find(x => x.innerText.replace(/\s+/g, ' ').trim() === t);
  if (!b) throw new Error('chip não achado: ' + t + ' em ' + g);
  b.click();
}, grupo, texto, dentro);
// os avisos (alert) do sistema, guardados pelo navegador do teste (valem também depois de um F5)
const lerAlertas = (page) => page.evaluate(() => { try { return JSON.parse(sessionStorage.getItem('__alertas') || '[]'); } catch (e) { return []; } });

// ── L4b: o que os cenários das notas fiscais usam ──
// As notas da ata (NE101 = empenho 1 · NE102 = empenho 2 · NE103 = empenho 3), com as datas relativas a hoje; o carimbo de todas é o STAMP_N:
//   1 "1001" série 1 · ACN · NE101, ligada à entrega 1 · emitida há 20 dias, pagamento previsto há 5 → ATRASADA · R$ 10.000,00 · com PDF e XML
//   2 "1002" · ACN · NE101 · há 10 dias, previsto daqui a 10 → A RECEBER · R$ 5.500,50
//   3 "2001" · Detech · NE103 · há 15 dias, previsto há 5, PAGA há 2 dias com R$ 7.800,00 dos R$ 8.000,00 (retenção) · só o PDF
//   4 "1000" · ACN · NE101 · CANCELADA ("Lançada no empenho errado") · R$ 3.000,00
//   5 "3001" · ACN · NE102 · há 3 dias, sem pagamento previsto → A RECEBER sem prazo · R$ 1.200,00
//   6 "9001" · Detech · NE201 do CONTRATO (outro instrumento: só serve para a repetição entre atas) · R$ 4.000,00
// Ativas da ata: 1, 2, 3 e 5 (4 notas; 3 a receber, 1 atrasada; 1 paga); faturado R$ 24.700,50; recebido R$ 7.800,00; a receber R$ 16.700,50 (R$ 10.000,00 atrasados); a próxima a vencer é a 2.
const semearNotas = (S) => {
  const pref = `privado:licitacoes/${V[0].id}/instrumentos/${ATA}/notas/`;
  const ne = (k) => S.empenhos.find(e => e.id === eid(k)).numero_ne;
  const n = (k, instrumento, empN, numero, serie, empresa, emissao, previsto, pago, total, valorPago, extra = {}) => ({
    id: nid(k), instrumento_id: instrumento, empenho_id: eid(empN), entrega_id: null, empresa, numero, serie, data_emissao: emissao, pagamento_previsto_em: previsto, pago_em: pago, observacao: null,
    pdf_arquivo: null, pdf_nome: null, xml_arquivo: null, xml_nome: null, situacao: 'ativa', motivo_cancelamento: null, cancelado_em: null, cancelado_por_nome: null,
    historico: [{ em: STAMP_N, por: 'Fulano', acao: 'criada', texto: `lançou a nota ${numero}${serie ? ` (série ${serie})` : ''} do empenho ${ne(empN)}` }],
    criado_por_nome: 'Fulano', criado_em: `2026-11-2${k}T12:00:00.000001+00:00`, atualizado_por_nome: 'Fulano', atualizado_em: STAMP_N,
    valor_total: total, valor_pago: valorPago, ...extra,
  });
  S.notas = [
    n(1, ATA, 1, '1001', '1', 'ACN', dia(-20), dia(-5), null, 10000, null, { entrega_id: gid(1), pdf_arquivo: `${pref}1700000001000_pdf_danfe-1001.pdf`, pdf_nome: 'DANFE 1001.pdf', xml_arquivo: `${pref}1700000001000_xml_nfe-1001.xml`, xml_nome: 'NFe 1001.xml' }),
    n(2, ATA, 1, '1002', null, 'ACN', dia(-10), dia(10), null, 5500.5, null),
    n(3, ATA, 3, '2001', null, 'Detech', dia(-15), dia(-5), dia(-2), 8000, 7800, { pdf_arquivo: `${pref}1700000002000_pdf_danfe-2001.pdf`, pdf_nome: 'DANFE 2001.pdf' }),
    n(4, ATA, 1, '1000', null, 'ACN', dia(-30), dia(-10), null, 3000, null, { situacao: 'cancelada', motivo_cancelamento: 'Lançada no empenho errado', cancelado_em: '2026-11-25T14:00:00+00:00', cancelado_por_nome: 'Beltrano',
      historico: [{ em: STAMP_N, por: 'Fulano', acao: 'criada', texto: `lançou a nota 1000 do empenho ${ne(1)}` }, { em: '2026-11-25T14:00:00+00:00', por: 'Beltrano', acao: 'cancelada', motivo: 'Lançada no empenho errado', texto: 'cancelou a nota (Lançada no empenho errado)' }] }),
    n(5, ATA, 2, '3001', null, 'ACN', dia(-3), null, null, 1200, null),
    n(6, CONTRATO, 5, '9001', null, 'Detech', dia(-12), dia(20), null, 4000, null),
  ];
};
const NOVA_NOTA = '[role=dialog][aria-label="Lançar nota fiscal"]';
/** A janela de uma nota que já existe: o nome é o título (`Nota 1001 (série 1)`, com " · cancelada" na cancelada); os parênteses ficam dentro do seletor, por isso as aspas simples. */
const JANELA_DA_NOTA = (titulo) => `[role=dialog][aria-label='${titulo}']`;
const abrirAbaDasNotas = async (page) => { await clicarAbaDeDentro(page, 'Notas fiscais'); await espera(500); };
/** O botão `botao` (padrão: "Abrir" ou "Ver") da linha da nota `numero` na tabela da aba. */
const clicarNaNota = async (page, numero, botao = /^(Abrir|Ver)$/) => {
  await page.evaluate((n, b) => {
    const tr = [...document.querySelectorAll('.acn-ct-painel tbody tr')].find(x => x.children[0].innerText.replace(/\s+/g, ' ').trim().split(' ')[0] === n); if (!tr) throw new Error('nota não achada na lista: ' + n);
    const alvo = [...tr.querySelectorAll('button')].find(x => new RegExp(b.fonte, b.flags).test(x.innerText.trim())); if (!alvo) throw new Error('botão não achado na nota ' + n + ': ' + b.fonte);
    alvo.click();
  }, numero, { fonte: botao.source, flags: botao.flags });
};
const abrirNotaDaLista = async (page, numero, janela, botao) => { await clicarNaNota(page, numero, botao); await page.waitForSelector(janela, { timeout: 20000 }); await espera(400); };
/** O que a janela da nota mostra: foco, campos sem rótulo, rótulos, legendas, o rodapé (texto, se está desligado e a dica) e se todos os campos dos grupos estão travados. */
const lerJanelaDaNota = (page, seletor) => page.evaluate((s) => {
  const d = document.querySelector(s); if (!d) return null;
  const semLabel = [...d.querySelectorAll('input,select,textarea')].filter(c => c.type !== 'file' && !c.getAttribute('aria-label') && (!c.id || !d.querySelector('label[for="' + c.id + '"]'))).length;
  return {
    foco: document.activeElement === d, semLabel,
    lab: [...d.querySelectorAll('label')].map(x => x.textContent.replace(/\s+/g, ' ').trim()),
    legendas: [...d.querySelectorAll('legend')].map(x => x.innerText.trim()),
    rodape: [...d.querySelectorAll('.acn-modal-rodape button')].map(b => ({ t: b.innerText.replace(/\s+/g, ' ').trim(), off: b.disabled, title: b.getAttribute('title') || '' })),
    todosTravados: [...d.querySelectorAll('fieldset input, fieldset select, fieldset textarea')].every(c => c.matches(':disabled')),
  };
}, seletor);
/** O texto da janela da nota (para conferir frases inteiras). */
const textoDaJanela = (page, seletor) => page.$eval(seletor, d => d.innerText.replace(/\s+/g, ' '));
/** As linhas do histórico de uma janela da nota (a mais nova primeiro): "quando quem texto". */
const historicoDaNota = (page, seletor) => page.$$eval(`${seletor} .acn-ct-historico li`, els => els.map(li => li.innerText.replace(/\s+/g, ' ').trim()));
/** As linhas da tabela da aba "Notas fiscais" (o texto de cada célula) e as classes. */
const linhasDasNotas = (page) => linhasDaTabela(page, 'Nota');
const numerosDasNotas = async (page) => ((await linhasDasNotas(page)) || []).map(r => r.celulas[0].split(' ')[0]);
/** Põe um arquivo no campo de arquivo `aria-label` da janela (o Chrome sem tela não abre o seletor: manda o arquivo direto ao campo). */
const escolherArquivo = async (page, janela, rotuloDoCampo, caminho) => { const campoDeArquivo = await page.$(`${janela} input[type=file][aria-label="${rotuloDoCampo}"]`); if (!campoDeArquivo) throw new Error('campo de arquivo não achado: ' + rotuloDoCampo); await campoDeArquivo.uploadFile(caminho); await espera(300); };
const PASTA_TEMP = require('os').tmpdir();
/** Cria um arquivo de mentira (só para o teste "subir"); o conteúdo não importa: o armazenamento é simulado. */
const arquivoDeMentira = (nome, bytes = 2048) => { const caminho = require('path').join(PASTA_TEMP, nome); fs.writeFileSync(caminho, Buffer.alloc(bytes, 'a')); return caminho; };

// ── L4c: o que os cenários dos documentos usam ──
// Os documentos da ata (o carimbo de criação é 2026-11-2<k>, então o de número maior é o mais novo; RESTRITO = mostra valores em reais, escondido de quem não vê valores):
//   1 "Ata assinada" · ata_contrato · RESTRITO · sem ligação                                     5 "Planilha de preços" · outro · RESTRITO (marcado por quem anexou) · sem ligação
//   2 "NE 2026NE000101" · nota_empenho · RESTRITO · ligado ao empenho 1                          6 "Apólice antiga" · garantia · RESTRITO · CANCELADO ("Apólice trocada pela nova")
//   3 "Ofício de prorrogação" · oficio · ligado ao aditivo 5 (observação escrita)                7 "Termo do 1º aditivo" · termo_aditivo · RESTRITO · ligado ao aditivo 1
//   4 "Canhoto da entrega 1" · comprovante_entrega · ligado à entrega 1                          8 "Ofício sobre a nota 1001" · oficio · ligado à nota 1
//   9 "Contrato assinado" · ata_contrato · RESTRITO · do CONTRATO (outro instrumento: serve para provar que a lista é só da ata aberta)
// Para quem vê valores a ata tem 7 ativos e 1 cancelado; para quem NÃO vê valores, 3 visíveis (3, 4 e 8), nenhum cancelado e 4 ocultos ativos (1, 2, 5 e 7: o cancelado escondido não entra na conta).
const semearDocumentos = (S) => {
  const pref = `privado:licitacoes/${V[0].id}/instrumentos/${ATA}/documentos/`;
  const prefC = `privado:licitacoes/${V[1].id}/instrumentos/${CONTRATO}/documentos/`;
  const ne = (k) => S.empenhos.find(e => e.id === eid(k)).numero_ne;
  const d = (k, instrumento, tipo, titulo, restrito, arquivo, nome, extra = {}) => ({
    id: did(k), instrumento_id: instrumento, tipo, titulo, observacao: null, mostra_valores: restrito, empenho_id: null, entrega_id: null, aditivo_id: null, nota_id: null,
    arquivo: `${instrumento === ATA ? pref : prefC}${arquivo}`, arquivo_nome: nome,
    situacao: 'ativo', motivo_cancelamento: null, cancelado_em: null, cancelado_por_nome: null,
    historico: [{ em: STAMP_D, por: 'Fulano', acao: 'anexado', texto: 'anexou o documento' }],
    criado_por_nome: 'Fulano', criado_em: `2026-11-2${k}T12:00:00.000001+00:00`, atualizado_por_nome: 'Fulano', atualizado_em: STAMP_D, ...extra,
  });
  const anexou = (ligado) => [{ em: STAMP_D, por: 'Fulano', acao: 'anexado', texto: `anexou o documento, ligado ${ligado}` }];
  S.documentos = [
    d(1, ATA, 'ata_contrato', 'Ata assinada', true, '1700000010001_ata-assinada.pdf', 'Ata assinada.pdf'),
    d(2, ATA, 'nota_empenho', 'NE 2026NE000101', true, '1700000010002_ne-101.pdf', 'NE 101.pdf', { empenho_id: eid(1), historico: anexou(`ao empenho ${ne(1)}`) }),
    d(3, ATA, 'oficio', 'Ofício de prorrogação', false, '1700000010003_oficio-prorrogacao.pdf', 'Ofício de prorrogação.pdf', { aditivo_id: aid(5), observacao: 'Resposta do órgão ao pedido de prorrogação', historico: anexou('ao aditivo 5') }),
    d(4, ATA, 'comprovante_entrega', 'Canhoto da entrega 1', false, '1700000010004_canhoto-1.jpg', 'Canhoto 1.jpg', { entrega_id: gid(1), historico: anexou(`à entrega 1 do empenho ${ne(1)}`) }),
    d(5, ATA, 'outro', 'Planilha de preços', true, '1700000010005_planilha-precos.xlsx', 'Planilha de preços.xlsx'),
    d(6, ATA, 'garantia', 'Apólice antiga', true, '1700000010006_apolice.pdf', 'Apólice.pdf', { situacao: 'cancelado', motivo_cancelamento: 'Apólice trocada pela nova', cancelado_em: '2026-11-27T14:00:00+00:00', cancelado_por_nome: 'Beltrano',
      historico: [{ em: STAMP_D, por: 'Fulano', acao: 'anexado', texto: 'anexou o documento' }, { em: '2026-11-27T14:00:00+00:00', por: 'Beltrano', acao: 'cancelado', motivo: 'Apólice trocada pela nova', texto: 'cancelou o documento (Apólice trocada pela nova)' }] }),
    d(7, ATA, 'termo_aditivo', 'Termo do 1º aditivo', true, '1700000010007_termo-1.pdf', 'Termo 1.pdf', { aditivo_id: aid(1), historico: anexou('ao aditivo 1') }),
    d(8, ATA, 'oficio', 'Ofício sobre a nota 1001', false, '1700000010008_oficio-nota-1001.pdf', 'Ofício nota 1001.pdf', { nota_id: nid(1), historico: anexou('à nota 1001 (série 1)') }),
    d(9, CONTRATO, 'ata_contrato', 'Contrato assinado', true, '1700000010009_contrato.pdf', 'Contrato.pdf'),
  ];
};

(async () => {
  // 01/12/2026 (manual de Contratos e Atas, MANUAIS/licitacoes/fotos.cjs): com `FOTOS_MANUAL` este arquivo não testa nada. Ele entrega o servidor de mentira e os ajudantes ao módulo das fotos, que usa
  // licitações INVENTADAS (nada do banco real pode aparecer no manual, que vai para o repositório público) e tira as fotos das telas. Os cenários abaixo não rodam nesse modo.
  if (process.env.FOTOS_MANUAL) {
    const fotos = require(process.env.FOTOS_MANUAL);
    V = fotos.licitacoesDeExemplo();
    await fotos.rodar({
      novoServidor, formacaoDeMentira, semearEntregas, semearAditivos, semearNotas, semearDocumentos, cenario, abrirLink, abrirPagina, esperarPainel, clicarAbaDeDentro, abasDeDentro, clicarBotao, botoes, chips,
      campo, digitar, escolher, valorDe, colar, quantidadeDoItem, esperarSumir, esperarTexto, abrirEntregas, abrirEmpenhoDaLista, abrirAditivoDaLista, abrirNotaDaLista, NOVA_NOTA, NOVO_ADITIVO,
      ATA, CONTRATO, eid, iid, gid, nid, did, aid, uuid, dia, br, STAMP_V, STAMP0, espera, esperarSistema, BASE, USUARIO_ADMIN, getV: () => V,
    });
    return;
  }
  V = await lerBanco('licitacoes', 'select=id,numero,nome_projeto,status&status=eq.Vencida&order=atualizado_em.desc&limit=5');
  if (V.length < 2) throw new Error('o teste precisa de pelo menos 2 licitações Vencida no banco (só para o instrumento de mentira apontar para elas)');
  console.log(`licitações Vencida lidas: ${V.length}`);

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    await cenario('S1 Itens e saldo: números, tabela, contas por item, filtros e busca', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      const abas = await abasDeDentro(page);
      confere('as abas de dentro mostram as contagens (3 empenhos ativos, 3 itens na lista, 0 notas e 0 documentos; o Histórico não tem contagem) e "Empenhos e entregas" abre ativa', abas[0].r === 'Empenhos e entregas' && abas[0].c === '3' && abas[0].ativa && abas[1].r === 'Itens e saldo' && abas[1].c === '3'
        && abas[2].r === 'Notas fiscais' && abas[2].c === '0' && abas[3].r === 'Documentos' && abas[3].c === '0' && abas[4].r === 'Histórico' && !abas[4].c, JSON.stringify(abas));
      const cabecalho = await page.evaluate(() => { const d = [...document.querySelectorAll('.acn-ct-dado')].map(x => x.innerText.replace(/\s+/g, ' ')); return { saldo: d.find(t => t.startsWith('Saldo dos itens')), selo: [...document.querySelectorAll('.acn-ct-selos')].map(x => x.innerText.replace(/\s+/g, ' ')).join('|') }; });
      confere('o alto da página diz o saldo dos itens ("3 itens · 0 esgotados · 3 empenhos") e não marca "Saldo esgotado"', /3 itens · 0 esgotados · 3 empenhos/.test(cabecalho.saldo || '') && !/Saldo esgotado/.test(cabecalho.selo), JSON.stringify(cabecalho));
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      const k = await kpis(page);
      confere('KPIs: 3 itens (1 retirado), 0 esgotados, 3 empenhos ativos e o valor registrado (só quem vê valores)', k.length === 4 && k[0].val === '3' && /1 retirado da lista/.test(k[0].sub) && k[1].val === '0' && /de 3 itens/.test(k[1].sub) && k[2].rot === 'Empenhos ativos' && k[2].val === '3' && /132\.131,25/.test(k[3].val), JSON.stringify(k));
      const cab = await cabecalhos(page, 'Nº');
      confere('as colunas: registrada, empenhada, saldo, a conta da adesão, o que já foi entregue e o valor unitário (a ata tem adesão)', JSON.stringify(cab) === JSON.stringify(['Nº', 'Descrição', 'Un', 'Registrada', 'Empenhada', 'Saldo', 'Adesão', 'Entregue', 'Valor unit.', 'Situação', 'Ações']), JSON.stringify(cab));
      let l = await linhasDaTabela(page, 'Nº');
      confere('a tabela padrão mostra os 3 itens da lista (o retirado fica de fora)', l.length === 3, JSON.stringify(l));
      const c = l.map(x => x.celulas);
      confere('item 1: registrada 10, empenhada 7 (a adesão de 6 NÃO entra), saldo 3, a adesão à parte, nada entregue ainda ("0 faltam 13": a adesão também espera a entrega) e o preço', c[0][3] === '10' && c[0][4] === '7' && c[0][5] === '3' && c[0][6] === '6' && c[0][7] === '0 faltam 13' && /R\$ ?12\.500,00/.test(c[0][8]) && c[0][9] === 'Na lista', JSON.stringify(c[0]));
      confere('item 2: o empenho cancelado devolve o saldo (empenhada 0, saldo 5) e não deve entrega', c[1][3] === '5' && c[1][4] === '0' && c[1][5] === '5' && c[1][6] === '—' && c[1][7] === '—', JSON.stringify(c[1]));
      confere('item 3: quantidade com casas decimais ("250,5" − "100,25" = "150,25") e "0 faltam 100,25" de entrega', c[2][2] === 'm' && c[2][3] === '250,5' && c[2][4] === '100,25' && c[2][5] === '150,25' && c[2][7] === '0 faltam 100,25', JSON.stringify(c[2]));
      const m = await chips(page, 'Mostrar');
      confere('o filtro "Mostrar" tem Na lista 3, Retirados 1 e Todos 4', m && /Na lista\s*3/.test(m[0].t) && m[0].on && /Retirados\s*1/.test(m[1].t) && /Todos\s*4/.test(m[2].t), JSON.stringify(m));
      await clicarBotao(page, 'Retirados 1'); await espera(300);
      l = await linhasDaTabela(page, 'Nº');
      confere('"Retirados" mostra só o item 4, apagado, com o selo "Retirado" e sem selo de esgotado', l.length === 1 && /retirado/.test(l[0].cls) && l[0].celulas[9] === 'Retirado' && !/Esgotado/.test(l[0].celulas[5]), JSON.stringify(l));
      await foto(page, 'itens_retirados');
      await clicarBotao(page, 'Todos 4'); await espera(300);
      confere('"Todos" mostra os 4', (await linhasDaTabela(page, 'Nº')).length === 4);
      await page.type('.acn-ct-painel .acn-ct-filtros .acn-ct-busca', 'CABO DE ACO'); await espera(300);
      l = await linhasDaTabela(page, 'Nº');
      confere('a busca ignora acento e maiúscula ("CABO DE ACO" acha "Cabo de aço 6 mm") e o contador diz "1 item de 4"', l.length === 1 && /Cabo de aço/.test(l[0].celulas[1]) && /1 item de 4/.test(await page.$eval('.acn-ct-painel .acn-ct-contagem', e => e.innerText)), JSON.stringify(l));
      await page.type('.acn-ct-painel .acn-ct-filtros .acn-ct-busca', ' zzz'); await espera(300);
      confere('busca sem resultado diz "Nenhum item com os filtros de agora."', /Nenhum item com os filtros de agora\./.test(await page.$eval('.acn-ct-painel', e => e.innerText)));
      await clicarBotao(page, 'Limpar filtros'); await espera(300);
      l = await linhasDaTabela(page, 'Nº');
      confere('"Limpar filtros" volta à lista com os 3 itens', l && l.length === 3);
      const bs = await botoes(page, '.acn-ct-painel');
      confere('quem pode editar vê "Colar lista de itens", "Adicionar item" e "Editar" em cada linha', bs.some(b => b.t === 'Colar lista de itens') && bs.some(b => b.t === 'Adicionar item') && bs.filter(b => b.t === 'Editar').length === 3, JSON.stringify(bs.map(b => b.t)));
      await foto(page, 'itens');
      confere('nada foi gravado', gravadas(gravacoes).length === 0, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    await cenario('S2 Empenhos: resumo, adesão com conta própria, lista, origem, filtros e busca', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      const k = await kpis(page);
      const esperadoValor = 51253.13 + 37500 + 75000;   // E1: 4 × 12.500 + 100,25 × 12,50; E2: 3 × 12.500; E3: 6 × 12.500 (cancelado fora)
      confere('KPIs: 3 empenhos ativos (1 cancelado, 1 de adesão), 3 entregas em aberto (1 atrasada), o próximo prazo e o valor dos ativos', k.length === 4 && k[0].val === '3' && /1 cancelado · 1 de adesão/.test(k[0].sub) && k[1].rot === 'Entregas em aberto' && k[1].val === '3' && /1 atrasada: a data limite já passou/.test(k[1].sub)
        && k[2].val === br(dia(10)) && new RegExp(`2026NE000101 · em 10 dias`).test(k[2].sub) && /163\.753,13/.test(k[3].val), JSON.stringify({ k, esperadoValor }));
      const adesao = await page.evaluate(() => { const h = [...document.querySelectorAll('.acn-ct-painel h3')].find(x => /Adesões/.test(x.innerText)); const card = h && h.closest('.acn-ct-cartao'); return { achou: !!h, texto: card ? card.innerText.replace(/\s+/g, ' ') : '' }; });
      confere('o painel "Adesões (carona): conta própria" explica que a adesão não gasta o saldo e mostra os limites da ata (50% por órgão, 2 vezes no total)', adesao.achou && /não gasta o saldo da ata/.test(adesao.texto) && /50% do registrado/.test(adesao.texto) && /2 vezes o registrado/.test(adesao.texto) && /ninguém é barrado/.test(adesao.texto), adesao.texto);
      const la = await linhasDaTabela(page, 'Nº');
      confere('a adesão do item 1: 6 de 20 no total (dentro) e "Órgão Carona: 6 de 5" acima do limite por órgão, linha em alerta e selo "acima"', la && la.length === 1 && la[0].celulas[4].startsWith('6') && !/acima do limite/.test(la[0].celulas[4]) && la[0].celulas[5] === '20' && /Órgão Carona: 6 de 5/.test(la[0].celulas[6]) && /acima/.test(la[0].celulas[6]) && /alerta/.test(la[0].cls), JSON.stringify(la));
      confere('a ata aceita adesão: não há aviso vermelho de "NÃO aceita adesão"', !(await faixasVermelhas(page, '.acn-ct-painel')).some(t => /NÃO aceita adesão/.test(t)));
      const cab = await cabecalhos(page, 'Empenho (NE)');
      confere('as colunas da lista (na ata: "Origem"; a entrega logo depois da data limite; o valor só para quem vê valores)', JSON.stringify(cab) === JSON.stringify(['Empenho (NE)', 'Origem', 'Itens', 'Recebido em', 'Data limite', 'Entrega', 'Valor', 'Situação', 'Ações']), JSON.stringify(cab));
      let l = await linhasDaTabela(page, 'Empenho (NE)');
      const porNe = (ne) => (l || []).find(x => x.celulas[0].startsWith(ne));
      confere('a lista padrão tem os 3 empenhos ativos (o cancelado fica de fora)', l.length === 3 && !porNe('2026NE000104'), JSON.stringify(l));
      const e1 = porNe('2026NE000101'), e2 = porNe('2026NE000102'), e3 = porNe('2026NE000103');
      confere('NE 101 (gerenciador): emitido em, origem, itens, recebido, data limite com a distância, "Nada entregue", valor e "Abrir" + "Entregas"', e1 && e1.celulas[0] === `2026NE000101 emitido em ${br(dia(-6))}` && e1.celulas[1] === 'Gerenciador' && e1.celulas[2] === '1: 4 un · 3: 100,25 m' && e1.celulas[3] === br(dia(-5)) && e1.celulas[4] === `${br(dia(10))} em 10 dias`
        && e1.celulas[5] === 'Nada entregue 0 de 2 itens entregues' && /R\$ ?51\.253,13/.test(e1.celulas[6]) && e1.celulas[7] === 'Ativo' && e1.celulas[8] === 'Abrir Entregas Notas', JSON.stringify(e1));
      confere('NE 102 (participante): a origem diz o órgão, a data limite que já passou diz "há 2 dias" e a entrega diz "Atrasada" com o prazo', e2 && e2.celulas[1] === 'Participante · Prefeitura de Teste' && e2.celulas[4] === `${br(dia(-2))} há 2 dias` && e2.celulas[5] === 'Atrasada 0 de 1 item entregue · prazo há 2 dias', JSON.stringify(e2));
      confere('NE 103 (adesão): a origem diz "Adesão · Órgão Carona" (a adesão também espera a entrega)', e3 && e3.celulas[1] === 'Adesão · Órgão Carona' && e3.celulas[2] === '1: 6 un' && e3.celulas[5] === 'Nada entregue 0 de 1 item entregue', JSON.stringify(e3));
      const m = await chips(page, 'Mostrar');
      confere('o filtro "Mostrar": Ativos 3, Cancelados 1, Todos 4', m && /Ativos\s*3/.test(m[0].t) && m[0].on && /Cancelados\s*1/.test(m[1].t) && /Todos\s*4/.test(m[2].t), JSON.stringify(m));
      await clicarBotao(page, 'Cancelados 1'); await espera(300);
      l = await linhasDaTabela(page, 'Empenho (NE)');
      confere('"Cancelados" mostra só o 104, apagado, com o selo "Cancelado", o botão "Ver" e SEM a distância da data limite', l.length === 1 && /retirado/.test(l[0].cls) && l[0].celulas[7] === 'Cancelado' && l[0].celulas[8] === 'Ver' && l[0].celulas[4] === br(dia(-5)) && l[0].celulas[5] === '—', JSON.stringify(l));
      await clicarBotao(page, 'Todos 4'); await espera(300);
      confere('"Todos" mostra os 4', (await linhasDaTabela(page, 'Empenho (NE)')).length === 4);
      const o = await chips(page, 'Origem');
      confere('os chips de origem existem só na ata e contam por forma (gerenciador 2, participante 1, adesão 1)', o && /Todas/.test(o[0].t) && /Do órgão gerenciador\s*2/.test(o[1].t) && /De órgão participante\s*1/.test(o[2].t) && /De adesão \(carona\)\s*1/.test(o[3].t), JSON.stringify(o));
      await clicarBotao(page, 'De adesão (carona) 1'); await espera(300);
      l = await linhasDaTabela(page, 'Empenho (NE)');
      confere('filtrar a origem "adesão" deixa só o 103', l.length === 1 && l[0].celulas[0].startsWith('2026NE000103'), JSON.stringify(l));
      await clicarBotao(page, 'Todas'); await espera(200);
      await clicarBotao(page, 'Ativos 3'); await espera(300);
      await page.type('.acn-ct-painel .acn-ct-filtros .acn-ct-busca', 'prefeitura'); await espera(300);
      l = await linhasDaTabela(page, 'Empenho (NE)');
      confere('a busca acha pelo órgão ("prefeitura" → 102)', !!l && l.length === 1 && l[0].celulas[0].startsWith('2026NE000102'), JSON.stringify(l));
      const BUSCA = '.acn-ct-painel .acn-ct-filtros .acn-ct-busca';
      await page.$eval(BUSCA, (el) => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(el, ''); el.dispatchEvent(new Event('input', { bubbles: true })); });
      await page.type(BUSCA, 'cabo aco'); await espera(400);
      l = await linhasDaTabela(page, 'Empenho (NE)');
      confere('a busca acha pelo ITEM que o empenho pede ("cabo aco" → 101)', !!l && l.length === 1 && l[0].celulas[0].startsWith('2026NE000101'), JSON.stringify({ busca: await page.$eval(BUSCA, e => e.value), l, painel: l ? '' : (await page.$eval('.acn-ct-painel', e => e.innerText.replace(/\s+/g, ' ').slice(0, 300))) }));
      await foto(page, 'empenhos');
      confere('nada foi gravado', gravadas(gravacoes).length === 0, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    S.avisosDoProximoEmpenho = [{ codigo: 'fora_da_vigencia', texto: 'A data de recebimento do empenho está fora da vigência da ata.' }];
    await cenario('S3 Registrar empenho: saldo ao vivo, o que a tela recusa, o que vai ao banco, os avisos e o saldo novo', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      await abrirEmpenho(page);
      await page.waitForSelector(DIALOGO_EMPENHO, { timeout: 20000 }); await espera(400);
      const d0 = await page.evaluate(() => {
        const d = document.querySelector('[role=dialog]');
        const lab = [...d.querySelectorAll('label')].map(l => l.textContent.replace(/\s+/g, ' ').trim());
        const th = [...d.querySelectorAll('thead th')].map(t => t.textContent.trim());
        const linhas = [...d.querySelectorAll('tbody tr')].map(tr => [...tr.children].map((td, i) => i === 5 ? (td.querySelector('input') || {}).value : td.innerText.replace(/\s+/g, ' ').trim()));
        const semLabel = [...d.querySelectorAll('input:not([type=checkbox]),select,textarea')].filter(c => !c.getAttribute('aria-label') && (!c.id || !d.querySelector('label[for="' + c.id + '"]'))).length;
        return { foco: document.activeElement === d, lab, th, linhas, semLabel };
      });
      confere('o diálogo abre com o foco nele, todo campo com rótulo e os campos da ata (inclui "Forma *")', d0.foco && d0.semLabel === 0 && d0.lab.includes('Número do empenho (NE) *') && d0.lab.includes('Forma *') && d0.lab.includes('Dia em que recebemos o empenho') && d0.lab.includes('Data limite de entrega'), JSON.stringify(d0.lab) + ' foco=' + d0.foco + ' semLabel=' + d0.semLabel);
      confere('o diálogo traz o dia de hoje como o dia em que recebemos o empenho', (await valorDe(page, 'Dia em que recebemos o empenho')) === dia(0));
      confere('a tabela do diálogo lista os 3 itens da lista (o retirado não) com o saldo de agora (3, 5 e 150,25)', d0.th[0] === 'Nº' && d0.linhas.length === 3 && d0.linhas[0][4] === '3' && d0.linhas[1][4] === '5' && d0.linhas[2][4] === '150,25', JSON.stringify(d0));
      await foto(page, 'empenho_novo');
      await clicarBotao(page, 'Registrar empenho', '[role=dialog]'); await espera(400);
      let f = await faixasVermelhas(page, '[role=dialog]');
      confere('sem o número do empenho, a tela avisa e NÃO chama o banco', f.some(t => /O número do empenho \(NE\) é obrigatório\./.test(t)) && gravadas(gravacoes).length === 0, JSON.stringify(f));
      await digitar(page, 'Número do empenho (NE) *', '2026NE000105');
      await clicarBotao(page, 'Registrar empenho', '[role=dialog]'); await espera(400);
      f = await faixasVermelhas(page, '[role=dialog]');
      confere('sem a forma, a tela pede a forma', f.some(t => /Diga a forma do empenho/.test(t)) && gravadas(gravacoes).length === 0, JSON.stringify(f));
      await escolher(page, 'Forma *', 'gerenciador');
      await clicarBotao(page, 'Registrar empenho', '[role=dialog]'); await espera(400);
      f = await faixasVermelhas(page, '[role=dialog]');
      confere('sem nenhum item, a tela pede ao menos um item', f.some(t => /Escolha ao menos um item/.test(t)) && gravadas(gravacoes).length === 0, JSON.stringify(f));
      // o saldo ao vivo: 4 do item 1 passa do saldo (3)
      await quantidadeDoItem(page, 1, '4'); await espera(300);
      const vivo = await page.evaluate(() => { const d = document.querySelector('[role=dialog]'); const tr = [...d.querySelectorAll('tbody tr')][0]; return { cls: tr.className, sobra: tr.children[6].innerText.replace(/\s+/g, ' ').trim(), invalido: tr.querySelector('input').getAttribute('aria-invalid'), faixa: [...d.querySelectorAll('.acn-faixa.tom-erro')].map(x => x.innerText.replace(/\s+/g, ' ').trim()) }; });
      confere('pedir 4 de um item com saldo 3: a linha fica em alerta, diz "faltam 1" e a faixa vermelha diz o saldo (a conta do banco)', /alerta/.test(vivo.cls) && vivo.sobra === 'faltam 1' && vivo.invalido === 'true' && vivo.faixa.some(t => /Passou do saldo da ata\. Item 1 \(Carreta reboque para UTV\): você pede 4 un e o saldo é 3 un\./.test(t)), JSON.stringify(vivo));
      await clicarBotao(page, 'Registrar empenho', '[role=dialog]'); await espera(400);
      confere('gravar assim é recusado na tela (nada vai ao banco)', gravadas(gravacoes).length === 0 && chamadas(S, 'empenho').length === 0);
      // corrige: 2 do item 1 e 50,5 do item 3
      await quantidadeDoItem(page, 1, '2'); await quantidadeDoItem(page, 3, '50,5'); await espera(300);
      const ok = await page.evaluate(() => { const d = document.querySelector('[role=dialog]'); const trs = [...d.querySelectorAll('tbody tr')]; return { sobra1: trs[0].children[6].innerText.trim(), sobra3: trs[2].children[6].innerText.trim(), marca: d.querySelector('.acn-ct-marca').innerText.trim(), valor: [...d.querySelectorAll('p.acn-ajuda')].map(p => p.innerText.replace(/\s+/g, ' ')).find(t => /Valor deste empenho/.test(t)), alertas: trs.filter(t => /alerta/.test(t.className)).length }; });
      confere('com 2 e 50,5 o saldo que sobra é 1 e 99,75; "Só os que estou empenhando (2)" e o valor do empenho (2 × 12.500 + 50,5 × 12,50)', ok.sobra1 === '1' && ok.sobra3 === '99,75' && /\(2\)/.test(ok.marca) && /25\.631,25/.test(ok.valor || '') && ok.alertas === 0, JSON.stringify(ok));
      // o prazo sugere a data limite, que só vale se a pessoa a aceitar
      await digitar(page, 'Prazo de entrega (dias)', '10'); await espera(300);
      const sug = await page.evaluate(() => { const b = [...document.querySelectorAll('[role=dialog] .acn-ct-sugestao button')].find(x => x.innerText.trim() === 'Usar essa data'); return { achou: !!b, texto: (document.querySelector('[role=dialog] .acn-ct-sugestao') || {}).innerText || '' }; });
      confere('com o prazo digitado a tela SUGERE a data limite (dia de hoje + 10) e não a preenche sozinha', sug.achou && sug.texto.includes(br(dia(10))) && (await valorDe(page, 'Data limite de entrega')) === '', JSON.stringify(sug));
      await clicarBotao(page, 'Usar essa data', '[role=dialog]'); await espera(200);
      confere('"Usar essa data" preenche a data limite', (await valorDe(page, 'Data limite de entrega')) === dia(10));
      await digitar(page, 'Observação', 'conferido no teste');
      await foto(page, 'empenho_preenchido');
      await clicarBotao(page, 'Registrar empenho', '[role=dialog]');
      await esperarSumir(page, '[role=dialog][aria-label="Registrar empenho"]'); await espera(300);
      const ts = await toasts(page);
      confere('o aviso verde "Empenho registrado." aparece quando o banco confirma', ts.some(t => /Empenho registrado\./.test(t)), JSON.stringify(ts));
      const gr = gravadas(gravacoes).filter(g => /licitacao_empenho_gravar/.test(g.url));
      confere('UMA gravação, pela função do banco, e nenhuma outra', gr.length === 1 && gravadas(gravacoes).length === 1, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
      const c = JSON.parse(gr[0].corpo), p = c.p_dados;
      confere('o que vai ao banco: empenho novo (sem id e sem carimbo), a ata, o número, a forma, o dia, o prazo, a data limite e as quantidades com ponto decimal',
        c.p_id === null && c.p_atualizado_em === null && p.instrumento_id === ATA && p.numero_ne === '2026NE000105' && p.forma === 'gerenciador' && p.orgao === '' && p.recebida_em === dia(0) && p.prazo_dias === '10' && p.prazo_unidade === 'corridos'
          && p.data_limite === dia(10) && p.observacao === 'conferido no teste' && JSON.stringify(p.itens) === JSON.stringify([{ item_id: iid(1), quantidade: '2' }, { item_id: iid(3), quantidade: '50.5' }]), JSON.stringify(c));
      // o que a tela faz com a resposta: relê e mostra o empenho novo, o aviso em vermelho e o saldo novo
      await esperarTexto(page, '.acn-ct-painel', 'foi gravado, mas atenção');
      const aviso = await page.evaluate(() => { const f = [...document.querySelectorAll('.acn-ct-painel .acn-faixa.tom-erro')].find(x => /foi gravado, mas atenção/.test(x.innerText)); return f ? { texto: f.innerText.replace(/\s+/g, ' '), itens: [...f.querySelectorAll('li')].map(li => li.innerText.trim()), botao: [...f.querySelectorAll('button')].map(b => b.innerText.trim()) } : null; });
      confere('o aviso do banco aparece em vermelho, com o número do empenho, e se dispensa com "Entendi"', aviso && /O empenho 2026NE000105 foi gravado, mas atenção/.test(aviso.texto) && aviso.itens.length === 1 && /fora da vigência da ata/.test(aviso.itens[0]) && aviso.botao.includes('Entendi'), JSON.stringify(aviso));
      await espera(500);
      const k = await kpis(page);
      const l = await linhasDaTabela(page, 'Empenho (NE)');
      confere('a lista releu: 4 empenhos ativos e o novo aparece (gerenciador, itens 1 e 3, data limite em 10 dias)', k[0].val === '4' && l.length === 4 && l.some(x => x.celulas[0].startsWith('2026NE000105') && x.celulas[2] === '1: 2 un · 3: 50,5 m' && x.celulas[4] === `${br(dia(10))} em 10 dias`), JSON.stringify({ k: k[0], l: l.map(x => x.celulas[0]) }));
      const abas = await abasDeDentro(page);
      confere('a contagem da aba "Empenhos e entregas" subiu para 4', abas[0].c === '4', JSON.stringify(abas));
      await clicarBotao(page, 'Entendi', '.acn-ct-painel'); await espera(300);
      confere('"Entendi" dispensa o aviso', !(await faixasVermelhas(page, '.acn-ct-painel')).some(t => /foi gravado, mas atenção/.test(t)));
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      const itens = (await linhasDaTabela(page, 'Nº')).map(x => x.celulas);
      confere('na aba "Itens e saldo" o saldo novo: item 1 empenhada 9 e saldo 1; item 3 empenhada 150,75 e saldo 99,75', itens[0][4] === '9' && itens[0][5] === '1' && itens[2][4] === '150,75' && itens[2][5] === '99,75', JSON.stringify(itens));
      await clicarAbaDeDentro(page, 'Histórico'); await espera(300);
      const hist = await page.$eval('.acn-ct-painel', e => e.innerText.replace(/\s+/g, ' '));
      confere('o Histórico da ata registra o empenho, sem números de dinheiro', /ZZTESTE registrou o empenho 2026NE000105 \(2 itens\)/.test(hist) && !/R\$/.test(hist), hist.slice(0, 300));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    await cenario('S4 Saldo velho: o banco recusa (LE030), diz o saldo de verdade e "Atualizar os saldos" relê sem perder o digitado', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      await abrirEmpenho(page);
      await page.waitForSelector(DIALOGO_EMPENHO, { timeout: 20000 }); await espera(300);
      await digitar(page, 'Número do empenho (NE) *', '2026NE000106');
      await escolher(page, 'Forma *', 'gerenciador');
      await quantidadeDoItem(page, 1, '3'); await espera(300);
      confere('com saldo 3 na tela, pedir 3 está liberado (sem alerta)', (await faixasVermelhas(page, '[role=dialog]')).length === 0);
      // enquanto a janela está aberta, "outra pessoa" empenhou 2 do item 1: o banco recusa e a tela velha não sabia
      S.respostaDoProximoEmpenho = { ok: false, codigo: 'LE030', erro: 'Passou do saldo da ata. Item 1 (Carreta reboque para UTV): você pede 3 un e o saldo é 1 un.', reler: false };
      S.aoRecusarEmpenho = () => { S.empenhos.unshift({ ...S.empenhos.find(e => e.id === eid(1)), id: eid(70), numero_ne: '2026NE000999', forma: 'gerenciador', orgao: null, situacao: 'ativo', linhas: [{ id: lid(700), empenho_id: eid(70), item_id: iid(1), quantidade: 2, valor_unitario: 12500 }] }); };
      await clicarBotao(page, 'Registrar empenho', '[role=dialog]'); await espera(900);
      const r = await page.evaluate(() => { const d = document.querySelector('[role=dialog]'); const f = [...d.querySelectorAll('.acn-faixa.tom-erro')][0]; return { aberto: !!d, texto: f ? f.innerText.replace(/\s+/g, ' ') : '', botoes: f ? [...f.querySelectorAll('button')].map(b => b.innerText.trim()) : [] }; });
      confere('o banco recusou com o saldo de verdade: a mensagem dele aparece em vermelho, com "Atualizar os saldos" (e não "Fechar e ler de novo")', r.aberto && /você pede 3 un e o saldo é 1 un/.test(r.texto) && r.botoes.includes('Atualizar os saldos') && !r.botoes.includes('Fechar e ler de novo'), JSON.stringify(r));
      confere('a janela continua aberta com o que foi digitado', (await valorDe(page, 'Número do empenho (NE) *')) === '2026NE000106' && (await page.$eval(`${DIALOGO_EMPENHO} input[aria-label="Quantidade do item 1"]`, e => e.value)) === '3');
      await clicarBotao(page, 'Atualizar os saldos', '[role=dialog]'); await espera(1200);
      const depois = await page.evaluate(() => { const d = document.querySelector('[role=dialog]'); const tr = [...d.querySelectorAll('tbody tr')][0]; return { aberto: !!d, saldo: tr.children[4].innerText.trim(), qtd: tr.querySelector('input').value, sobra: tr.children[6].innerText.trim(), faixas: [...d.querySelectorAll('.acn-faixa.tom-erro')].map(x => x.innerText.replace(/\s+/g, ' ')) }; });
      confere('depois de "Atualizar os saldos": o saldo do item 1 virou 1, o "3" digitado continua e a tela já mostra "faltam 2"', depois.aberto && depois.saldo === '1' && depois.qtd === '3' && depois.sobra === 'faltam 2' && depois.faixas.some(t => /Passou do saldo da ata/.test(t)), JSON.stringify(depois));
      await foto(page, 'empenho_saldo_velho');
      await quantidadeDoItem(page, 1, '1'); await espera(300);
      confere('corrigindo para o saldo que sobra (1) a linha sai do alerta', (await page.evaluate(() => [...document.querySelectorAll('[role=dialog] tbody tr')].filter(t => /alerta/.test(t.className)).length)) === 0);
      confere('foi uma só tentativa de gravar (a segunda não aconteceu)', chamadas(S, 'empenho').length === 1);
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    S.avisosDoProximoEmpenho = [
      { codigo: 'adesao_orgao', texto: 'Adesão acima do limite por órgão: o Item 1 passou de 5 un para "Órgão Carona".' },
      { codigo: 'adesao_total', texto: 'Adesões acima do limite total: o Item 1 passou de 20 un.' },
    ];
    await cenario('S5 Adesão (carona): não gasta o saldo, passar do limite só avisa e grava mesmo assim', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      await abrirEmpenho(page);
      await page.waitForSelector(DIALOGO_EMPENHO, { timeout: 20000 }); await espera(300);
      await digitar(page, 'Número do empenho (NE) *', '2026NE000107');
      await escolher(page, 'Forma *', 'adesao'); await espera(300);
      const lab = await page.evaluate(() => [...document.querySelectorAll('[role=dialog] label')].map(l => l.textContent.replace(/\s+/g, ' ').trim()));
      confere('na adesão aparece o campo "Órgão que aderiu *" e o texto de que ela não gasta o saldo', lab.includes('Órgão que aderiu *') && /A adesão não gasta o saldo da ata/.test(await page.$eval('[role=dialog]', e => e.innerText)), JSON.stringify(lab));
      await clicarBotao(page, 'Registrar empenho', '[role=dialog]'); await espera(300);
      confere('sem o órgão, a tela pede o órgão que aderiu', (await faixasVermelhas(page, '[role=dialog]')).some(t => /Diga o órgão que aderiu à ata/.test(t)) && gravadas(gravacoes).length === 0);
      await digitar(page, 'Órgão que aderiu *', 'Órgão Carona');
      await quantidadeDoItem(page, 1, '50'); await espera(400);
      const v = await page.evaluate(() => { const d = document.querySelector('[role=dialog]'); const tr = [...d.querySelectorAll('tbody tr')][0]; return { cabecalho: [...d.querySelectorAll('thead th')][6].textContent.trim(), celula: tr.children[6].innerText.trim(), cls: tr.className, faixas: [...d.querySelectorAll('.acn-faixa.tom-erro')].map(x => x.innerText.replace(/\s+/g, ' ')) }; });
      confere('pedir 50 numa adesão (o saldo é 3) NÃO é "passou do saldo": a coluna vira "Saldo", mostra 3 e a linha não fica em alerta', v.cabecalho === 'Saldo' && v.celula === '3' && !/alerta/.test(v.cls) && !v.faixas.some(t => /Passou do saldo/.test(t)), JSON.stringify(v));
      confere('a tela avisa em vermelho que passa do limite por órgão E do limite total, e que isto só avisa', v.faixas.some(t => /Adesão acima do limite por órgão: o Item 1 \(Carreta reboque para UTV\) soma 56 un para "Órgão Carona", e o limite é 50% de 10 = 5 un\./.test(t) && /Adesões acima do limite total: o Item 1 \(Carreta reboque para UTV\) soma 56 un, e o limite é 2 vezes 10 = 20 un\./.test(t) && /Isto só avisa: o empenho de adesão grava mesmo assim\./.test(t)), JSON.stringify(v.faixas));
      await foto(page, 'empenho_adesao');
      await clicarBotao(page, 'Registrar empenho', '[role=dialog]');
      await esperarSumir(page, DIALOGO_EMPENHO); await espera(300);
      const c = JSON.parse(chamadas(S, 'empenho')[0].corpo ? JSON.stringify(chamadas(S, 'empenho')[0].corpo) : '{}');
      confere('a adesão foi gravada mesmo passando dos limites: forma "adesao", o órgão e a quantidade', c.p_dados.forma === 'adesao' && c.p_dados.orgao === 'Órgão Carona' && JSON.stringify(c.p_dados.itens) === JSON.stringify([{ item_id: iid(1), quantidade: '50' }]), JSON.stringify(c));
      await esperarTexto(page, '.acn-ct-painel', 'foi gravado, mas atenção');
      const aviso = await page.evaluate(() => [...document.querySelectorAll('.acn-ct-painel .acn-faixa.tom-erro li')].map(li => li.innerText.trim()));
      confere('os dois avisos do banco aparecem em vermelho', aviso.length === 2 && /limite por órgão/.test(aviso[0]) && /limite total/.test(aviso[1]), JSON.stringify(aviso));
      await espera(500);
      const la = await linhasDaTabela(page, 'Nº');
      confere('o painel da adesão relê: o item 1 soma 56 de 20 ("acima do limite")', la && la[0].celulas[4].startsWith('56') && /acima do limite/.test(la[0].celulas[4]), JSON.stringify(la));
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(300);
      const itens = (await linhasDaTabela(page, 'Nº')).map(x => x.celulas);
      confere('o saldo do item 1 NÃO mudou (continua 3): a adesão tem conta própria (adesões: 56)', itens[0][5] === '3' && itens[0][6] === '56', JSON.stringify(itens[0]));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    await cenario('S6 Cancelar o empenho (motivo de 5 letras ou mais), o saldo volta e o cancelado só se lê', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      // abre o empenho 101 (a linha com o botão "Abrir")
      await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-ct-painel tbody tr')].find(x => x.innerText.startsWith('2026NE000101')); [...tr.querySelectorAll('button')].find(b => b.innerText.trim() === 'Abrir').click(); });
      await page.waitForSelector('[role=dialog][aria-label="Empenho 2026NE000101"]', { timeout: 20000 }); await espera(400);
      const d = await page.evaluate(() => {
        const dlg = document.querySelector('[role=dialog]');
        return { qtds: [...dlg.querySelectorAll('tbody input')].map(i => i.value).filter(Boolean), rodape: [...dlg.querySelectorAll('.acn-modal-rodape button')].map(b => b.innerText.trim()), historico: [...dlg.querySelectorAll('.acn-ct-historico li')].map(li => li.innerText.replace(/\s+/g, ' ')), legendas: [...dlg.querySelectorAll('legend')].map(l => l.innerText.trim()) };
      });
      confere('o empenho abre com o que está gravado (4 do item 1 e 100,25 do item 3), o histórico dele e os cinco botões do rodapé (os das entregas e das notas ficam ao lado do de cancelar)', JSON.stringify(d.qtds) === JSON.stringify(['4', '100,25']) && d.historico.length === 1 && JSON.stringify(d.rodape) === JSON.stringify(['Cancelar este empenho', 'Entregas', 'Notas', 'Cancelar', 'Salvar alterações']), JSON.stringify(d));
      confere('os campos vêm preenchidos: número, forma, prazo e data limite', (await valorDe(page, 'Número do empenho (NE) *')) === '2026NE000101' && (await valorDe(page, 'Forma *')) === 'gerenciador' && (await valorDe(page, 'Prazo de entrega (dias)')) === '15' && (await valorDe(page, 'Data limite de entrega')) === dia(10));
      await foto(page, 'empenho_aberto');
      await clicarBotao(page, 'Cancelar este empenho', '[role=dialog]');
      await esperarPergunta(page);
      confere('a pergunta do cancelamento diz o número e que o saldo volta (e a linha continua guardada)', /Cancelar o empenho 2026NE000101\?/.test(await page.$eval('.acn-dialogo', e => e.getAttribute('aria-label'))) && /O saldo dele volta para a ata/.test(await page.$eval('.acn-dialogo', e => e.innerText)));
      await page.type('.acn-dialogo-campo', 'abc');
      await clicarBotao(page, 'Confirmar', '.acn-dialogo'); await espera(500);
      const curto = await faixasVermelhas(page, '[role=dialog]');
      confere('motivo com menos de 5 letras é recusado na tela e NADA vai ao banco', curto.some(t => /Diga o motivo do cancelamento \(5 letras ou mais\)\./.test(t)) && chamadas(S, 'cancelar').length === 0, JSON.stringify(curto));
      await clicarBotao(page, 'Cancelar este empenho', '[role=dialog]');
      await esperarPergunta(page);
      await page.type('.acn-dialogo-campo', 'Empenho emitido em duplicidade');
      await clicarBotao(page, 'Confirmar', '.acn-dialogo');
      await esperarSumir(page, '[role=dialog][aria-label="Empenho 2026NE000101"]'); await espera(300);
      const ch = chamadas(S, 'cancelar');
      confere('o que vai ao banco: o código do empenho, o motivo e o carimbo que a tela leu (a trava de quem mexeu antes)', ch.length === 1 && ch[0].corpo.p_id === eid(1) && ch[0].corpo.p_motivo === 'Empenho emitido em duplicidade' && ch[0].corpo.p_atualizado_em === STAMP0, JSON.stringify(ch));
      confere('uma só gravação, pela função do banco', gravadas(gravacoes).length === 1 && /licitacao_empenho_cancelar/.test(gravadas(gravacoes)[0].url), JSON.stringify(gravadas(gravacoes).map(g => g.url)));
      confere('o aviso verde diz que o saldo voltou', (await toasts(page)).some(t => /Empenho 2026NE000101 cancelado: o saldo voltou para a ata\./.test(t)), JSON.stringify(await toasts(page)));
      await espera(700);
      const k = await kpis(page);
      confere('a lista releu: 2 empenhos ativos e 2 cancelados', k[0].val === '2' && /2 cancelados/.test(k[0].sub), JSON.stringify(k[0]));
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      const itens = (await linhasDaTabela(page, 'Nº')).map(x => x.celulas);
      confere('o saldo voltou: item 1 empenhada 3 e saldo 7; item 3 empenhada 0 e saldo 250,5', itens[0][4] === '3' && itens[0][5] === '7' && itens[2][4] === '0' && itens[2][5] === '250,5', JSON.stringify(itens));
      await clicarAbaDeDentro(page, 'Empenhos e entregas'); await espera(300);
      await clicarBotao(page, 'Cancelados 2'); await espera(300);
      await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-ct-painel tbody tr')].find(x => x.innerText.startsWith('2026NE000101')); [...tr.querySelectorAll('button')].find(b => b.innerText.trim() === 'Ver').click(); });
      await page.waitForSelector('[role=dialog][aria-label="Empenho 2026NE000101 · cancelado"]', { timeout: 20000 }); await espera(400);
      const ro = await page.evaluate(() => {
        const dlg = document.querySelector('[role=dialog]');
        const controles = [...dlg.querySelectorAll('input,select,textarea')];
        return { todosTravados: controles.every(c => c.matches(':disabled')), n: controles.length, rodape: [...dlg.querySelectorAll('.acn-modal-rodape button')].map(b => b.innerText.trim()), faixa: (dlg.querySelector('.acn-faixa.tom-erro') || {}).innerText || '', linhas: dlg.querySelectorAll('tbody tr').length };
      });
      confere('o empenho cancelado só se lê: todos os campos travados, só o botão "Fechar" e a faixa com o motivo e quem cancelou', ro.todosTravados && ro.n > 5 && JSON.stringify(ro.rodape) === JSON.stringify(['Fechar']) && /Empenho cancelado/.test(ro.faixa) && /por ZZTESTE/.test(ro.faixa) && /Motivo: Empenho emitido em duplicidade/.test(ro.faixa), JSON.stringify(ro));
      confere('e mostra só os itens que o empenho pedia (2), sem a lista da ata inteira', ro.linhas === 2, JSON.stringify(ro));
      await foto(page, 'empenho_cancelado');
      await clicarBotao(page, 'Fechar', '[role=dialog] .acn-modal-rodape'); await espera(300);
      confere('"Fechar" fecha sem perguntar e sem gravar', !(await page.$('[role=dialog]')) && gravadas(gravacoes).length === 1);
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    await cenario('S7 Conflito: outra pessoa mexeu no empenho (LE003) → "Fechar e ler de novo"; o carimbo que vai é o da hora em que a janela abriu', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-ct-painel tbody tr')].find(x => x.innerText.startsWith('2026NE000102')); [...tr.querySelectorAll('button')].find(b => b.innerText.trim() === 'Abrir').click(); });
      await page.waitForSelector('[role=dialog][aria-label="Empenho 2026NE000102"]', { timeout: 20000 }); await espera(300);
      await digitar(page, 'Observação', 'mudei isto');
      S.respostaDoProximoEmpenho = { ok: false, codigo: 'LE003', erro: 'Outra pessoa mexeu neste empenho depois que você abriu. Releia e faça de novo.', reler: true };
      await clicarBotao(page, 'Salvar alterações', '[role=dialog]'); await espera(800);
      const c = chamadas(S, 'empenho')[0].corpo;
      confere('a correção envia o código do empenho e o carimbo que a tela leu, e o empenho não vai como novo', c.p_id === eid(2) && c.p_atualizado_em === STAMP0 && c.p_dados.numero_ne === '2026NE000102' && c.p_dados.observacao === 'mudei isto' && !('instrumento_id' in c.p_dados), JSON.stringify(c));
      const r = await page.evaluate(() => { const f = document.querySelector('[role=dialog] .acn-faixa.tom-erro'); return { texto: f ? f.innerText.replace(/\s+/g, ' ') : '', botoes: f ? [...f.querySelectorAll('button')].map(b => b.innerText.trim()) : [] }; });
      confere('a faixa vermelha traz a mensagem do banco e o botão "Fechar e ler de novo" (não o de atualizar saldos)', /Outra pessoa mexeu neste empenho/.test(r.texto) && r.botoes.includes('Fechar e ler de novo') && !r.botoes.includes('Atualizar os saldos'), JSON.stringify(r));
      await clicarBotao(page, 'Fechar e ler de novo', '[role=dialog]'); await espera(800);
      confere('"Fechar e ler de novo" fecha a janela e relê a página', !(await page.$('[role=dialog]')) && (await linhasDaTabela(page, 'Empenho (NE)')).length === 3);
      await foto(page, 'empenho_conflito');
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    await cenario('S8 Colar a lista de itens da planilha: confere linha por linha antes de gravar', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      await clicarBotao(page, 'Colar lista de itens', '.acn-ct-painel');
      await page.waitForSelector('[role=dialog][aria-label="Colar lista de itens"]', { timeout: 20000 }); await espera(300);
      const ajuda = await page.$eval('[role=dialog]', e => e.innerText.replace(/\s+/g, ' '));
      confere('a janela explica a ordem das colunas (com o valor unitário opcional, para quem vê valores)', /Nº do item · Descrição · Unidade · Quantidade · Valor unitário \(opcional\)/.test(ajuda), ajuda.slice(0, 400));
      const texto = ['Item\tDescrição\tUn\tQtd\tValor unit.', '5\tMangueira hidráulica\tm\t12,5\t45,90', '6\tPneu aro 15\tun\t8\t', '7\tLinha sem quantidade\tun\t\t', '1\tCarreta reboque para UTV\tun\t10\t12.500,00', '8\tItem com letra\tun\tabc\t'].join('\n');
      await colar(page, '[role=dialog] textarea', texto); await espera(400);
      const prev = await page.evaluate(() => { const d = document.querySelector('[role=dialog]'); return { status: (d.querySelector('[role=status]') || {}).innerText || '', linhas: [...d.querySelectorAll('tbody tr')].map(tr => ({ cls: tr.className, c: [...tr.children].map(td => td.innerText.replace(/\s+/g, ' ').trim()) })), botao: [...d.querySelectorAll('.acn-modal-rodape button')].map(b => ({ t: b.innerText.trim(), off: b.disabled })) }; });
      confere('a prévia diz "2 linhas prontas · 3 com problema (ficam de fora) · a linha de títulos foi pulada"', /2 linhas prontas · 3 com problema \(ficam de fora\) · a linha de títulos foi pulada/.test(prev.status), prev.status);
      confere('cada linha diz o que há de errado (sem quantidade, repetida da ata, quantidade que não é número) e as boas dizem "Pronta"', prev.linhas.length === 5 && prev.linhas[0].c[6] === 'Pronta' && prev.linhas[1].c[6] === 'Pronta' && /Falta a quantidade/.test(prev.linhas[2].c[6]) && /Já existe na ata um item com este número e esta descrição/.test(prev.linhas[3].c[6]) && /A quantidade "abc" não é um número válido/.test(prev.linhas[4].c[6]) && /alerta/.test(prev.linhas[2].cls), JSON.stringify(prev.linhas));
      confere('o botão diz "Adicionar 2 itens"', prev.botao.some(b => b.t === 'Adicionar 2 itens' && !b.off), JSON.stringify(prev.botao));
      await foto(page, 'colar');
      await clicarBotao(page, 'Adicionar 2 itens', '[role=dialog]');
      await esperarSumir(page, '[role=dialog]'); await espera(300);
      const ch = chamadas(S, 'itens');
      confere('o que vai ao banco: a ata e SÓ as 2 linhas boas, com a quantidade e o valor com ponto decimal (a linha sem valor não leva o campo)',
        ch.length === 1 && ch[0].corpo.p_instrumento_id === ATA && JSON.stringify(ch[0].corpo.p_itens) === JSON.stringify([
          { numero: '5', descricao: 'Mangueira hidráulica', unidade: 'm', quantidade_registrada: '12.5', situacao: 'ativo', valor_unitario: '45.9' },
          { numero: '6', descricao: 'Pneu aro 15', unidade: 'un', quantidade_registrada: '8', situacao: 'ativo' },
        ]), JSON.stringify(ch));
      confere('o aviso verde diz "2 itens adicionados à lista."', (await toasts(page)).some(t => /2 itens adicionados à lista\./.test(t)), JSON.stringify(await toasts(page)));
      await espera(800);
      const k = await kpis(page);
      const l = await linhasDaTabela(page, 'Nº');
      confere('a página releu: 5 itens na lista e os dois novos aparecem com saldo igual à quantidade registrada', k[0].val === '5' && l.length === 5 && l.some(x => x.celulas[1] === 'Mangueira hidráulica' && x.celulas[3] === '12,5' && x.celulas[5] === '12,5') && l.some(x => x.celulas[1] === 'Pneu aro 15' && x.celulas[5] === '8'), JSON.stringify({ k: k[0], l: l.map(x => x.celulas.slice(0, 6)) }));
      await clicarAbaDeDentro(page, 'Histórico'); await espera(300);
      confere('o Histórico da ata diz que os itens mudaram', /ZZTESTE alterou os itens: item 5 adicionado; item 6 adicionado/.test(await page.$eval('.acn-ct-painel', e => e.innerText.replace(/\s+/g, ' '))));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  // 01/12/2026 (pedido do setor de Licitações): o botão "Puxar da formação de preço" da aba "Itens e saldo" lê a formação ligada à licitação da ata (a oficial; senão a finalizada mais recente; senão a
  // mais recente) e abre a janela da colagem já com os itens do EDITAL (um por item da formação, com os produtos na descrição), para a pessoa conferir e adicionar. Os cenários P1 a P7 conferem o que a
  // tela lê, mostra, grava e avisa. O que o banco decide (gravar os itens) é o mesmo da colagem e já tem o seu teste (S8).
  {
    const S = novoServidor();
    S.formacao.lista = [
      formacaoDeMentira({ id: uuid(1003), nome: 'PE 12/2026 - rascunho novo', versao: 3, vencedora: false, status: 'rascunho', criado_em: '2026-11-20T12:00:00+00:00',
        itens: [{ lote_nome: 'Lote 1', grupo_nome: 'Item 1', produto: 'Produto do rascunho', qt: 1 }], parametros_globais: {} }),
      formacaoDeMentira(),   // a oficial (vencedora)
      formacaoDeMentira({ id: uuid(1002), nome: 'PE 12/2026 - antiga', versao: 1, vencedora: false, status: 'finalizada', criado_em: '2026-10-01T12:00:00+00:00' }),
    ];
    await cenario('P1 Puxar da formação de preço: lê a formação oficial, abre a janela com os itens do edital e nada é gravado antes de a pessoa conferir', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      const barra = await page.$$eval('.acn-ct-barra-acoes button', bs => bs.map(b => b.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean));
      confere('a barra tem, nesta ordem, "Puxar da formação de preço", "Colar lista de itens" e "Adicionar item"', JSON.stringify(barra) === JSON.stringify(['Puxar da formação de preço', 'Colar lista de itens', 'Adicionar item']), JSON.stringify(barra));
      await clicarBotao(page, 'Puxar da formação de preço', '.acn-ct-painel');
      await page.waitForSelector(JANELA_PUXAR, { timeout: 20000 }); await espera(300);
      const j = await lerJanelaPuxar(page);
      confere('a janela tem o título e a frase de origem: a formação OFICIAL, com nome e versão, e a ordem das colunas (com o valor unitário opcional, para quem vê valores)',
        !!j && j.titulo === 'Puxar da formação de preço' && /Itens lidos da formação "PE 12\/2026 - Alfa" v2 \(a oficial desta licitação\)\./.test(j.origem) && /Nº do item · Descrição · Unidade · Quantidade · Valor unitário \(opcional\)/.test(j.origem) && /Corrija o que for preciso/.test(j.origem), JSON.stringify(j && j.origem));
      confere('o aviso em âmbar diz que a ata já tem 3 itens e que os da formação serão ACRESCENTADOS', !!j && /Esta ata já tem 3 itens na lista: os da formação serão ACRESCENTADOS, sem trocar nem apagar nenhum\./.test(j.aviso), JSON.stringify(j && j.aviso));
      confere('o campo se chama "Itens da formação" e já vem com os 3 itens do edital: número, descrição com os produtos, unidade e quantidade (1.250 e 2,5 como a equipe escreve)',
        !!j && j.rotulo === 'Itens da formação' && j.texto === ['1\tItem 1 — Barra sinalizadora, Sirene\tun\t10', '2\tItem 2 — Rádio VHF\tun\t1.250', '3\tItem 3 — Kit de fixação\tun\t2,5'].join('\n'), JSON.stringify(j && j.texto));
      confere('a conferência diz "3 linhas prontas" e cada linha diz "Pronta" (sem repetida e sem erro)', !!j && j.status === '3 linhas prontas' && j.linhas.length === 3 && j.linhas.every(l => l.c[l.c.length - 1] === 'Pronta'), JSON.stringify(j && { s: j.status, l: j.linhas }));
      confere('a tabela mostra Nº, descrição, unidade e quantidade de cada item', !!j && JSON.stringify(j.linhas.map(l => l.c.slice(1, 5))) === JSON.stringify([['1', 'Item 1 — Barra sinalizadora, Sirene', 'un', '10'], ['2', 'Item 2 — Rádio VHF', 'un', '1.250'], ['3', 'Item 3 — Kit de fixação', 'un', '2,5']]), JSON.stringify(j && j.linhas));
      confere('o botão diz "Adicionar 3 itens" e está ligado', !!j && j.botoes.some(b => b.t === 'Adicionar 3 itens' && !b.off), JSON.stringify(j && j.botoes));
      confere('leu a formação UMA vez (vínculos e formações), pela licitação da ata, e a oficial ganhou do rascunho (mais recente) e da antiga',
        S.formacao.leituras.vinculos === 1 && S.formacao.leituras.cotacoes === 1 && S.formacao.pedidos.length === 2 && /tipo=eq\.licitacao/.test(S.formacao.pedidos[0]) && S.formacao.pedidos.every(u => u.includes(V[0].id)) && !!j && !/rascunho|antiga/.test(j.origem), JSON.stringify(S.formacao.pedidos));
      confere('nada foi gravado antes de a pessoa conferir', gravadas(gravacoes).length === 0 && chamadas(S, 'itens').length === 0, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
      await foto(page, 'puxar_formacao');
      await page.keyboard.press('Escape'); await esperarSumir(page, JANELA_PUXAR); await espera(300);
      confere('a lista que não foi mexida fecha sem perguntar nada (é só ler de novo)', !(await page.$('.acn-dialogo')) && !(await page.$(JANELA_PUXAR)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    S.formacao.lista = [formacaoDeMentira()];
    S.formacao.semVinculos = true;   // a licitação só está ligada pela coluna `licitacao_id` da formação: a segunda forma do filtro
    await cenario('P2 Puxar e adicionar: o texto se corrige antes de gravar, só as linhas boas vão ao banco e puxar de novo marca o que já entrou como repetido', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      await clicarBotao(page, 'Puxar da formação de preço', '.acn-ct-painel');
      await page.waitForSelector(JANELA_PUXAR, { timeout: 20000 }); await espera(300);
      confere('sem linha nos vínculos a formação vem pela coluna da licitação (a leitura das formações pede `licitacao_id` e não o `id.in`)', S.formacao.leituras.cotacoes === 1 && /licitacao_id=eq\./.test(S.formacao.pedidos[1]) && !/id\.in/.test(S.formacao.pedidos[1]), JSON.stringify(S.formacao.pedidos));
      // a pessoa corrige a quantidade do item 2 (1.250 → 1.300) e estraga a do item 3
      await colar(page, `${JANELA_PUXAR} textarea`, ['1\tItem 1 — Barra sinalizadora, Sirene\tun\t10', '2\tItem 2 — Rádio VHF\tun\t1.300', '3\tItem 3 — Kit de fixação\tun\tabc'].join('\n')); await espera(400);
      const antes = await lerJanelaPuxar(page);
      confere('a prévia acompanha o que a pessoa digita: "2 linhas prontas · 1 com problema (ficam de fora)", e a linha estragada diz o porquê',
        !!antes && /^2 linhas prontas · 1 com problema \(ficam de fora\)$/.test(antes.status) && /A quantidade "abc" não é um número válido\./.test(antes.linhas[2].c[antes.linhas[2].c.length - 1]) && /alerta/.test(antes.linhas[2].cls) && antes.botoes.some(b => b.t === 'Adicionar 2 itens' && !b.off), JSON.stringify(antes));
      await clicarBotao(page, 'Adicionar 2 itens', JANELA_PUXAR);
      await esperarSumir(page, JANELA_PUXAR); await espera(300);
      const ch = chamadas(S, 'itens');
      confere('o que vai ao banco: a ata e SÓ as 2 linhas boas, como a pessoa as deixou (1.300 vira 1300), unidade "un" e sem preço (a formação não traz)',
        ch.length === 1 && ch[0].corpo.p_instrumento_id === ATA && JSON.stringify(ch[0].corpo.p_itens) === JSON.stringify([
          { numero: '1', descricao: 'Item 1 — Barra sinalizadora, Sirene', unidade: 'un', quantidade_registrada: '10', situacao: 'ativo' },
          { numero: '2', descricao: 'Item 2 — Rádio VHF', unidade: 'un', quantidade_registrada: '1300', situacao: 'ativo' },
        ]), JSON.stringify(ch));
      confere('o aviso verde diz "2 itens adicionados à lista."', (await toasts(page)).some(t => /2 itens adicionados à lista\./.test(t)), JSON.stringify(await toasts(page)));
      await espera(800);
      const k = await kpis(page);
      const l = await linhasDaTabela(page, 'Nº');
      confere('a página releu: 5 itens na lista, e os dois novos aparecem com saldo igual à quantidade registrada', k[0].val === '5' && l.length === 5 && l.some(x => x.celulas[1] === 'Item 2 — Rádio VHF' && x.celulas[3] === '1.300' && x.celulas[5] === '1.300'), JSON.stringify({ k: k[0], l: l.map(x => x.celulas.slice(0, 6)) }));
      // puxar de novo: o que já entrou volta como repetido, o que ficou de fora segue pronto
      await clicarBotao(page, 'Puxar da formação de preço', '.acn-ct-painel');
      await page.waitForSelector(JANELA_PUXAR, { timeout: 20000 }); await espera(300);
      const de_novo = await lerJanelaPuxar(page);
      confere('puxar de novo: o aviso diz que a ata já tem 5 itens, as duas linhas que entraram voltam como "Já existe na ata…" e só a 3ª segue pronta',
        !!de_novo && /Esta ata já tem 5 itens na lista/.test(de_novo.aviso) && de_novo.status === '1 linha pronta · 2 com problema (ficam de fora)'
        && /Já existe na ata um item com este número e esta descrição\./.test(de_novo.linhas[0].c[6]) && /Já existe na ata um item com este número e esta descrição\./.test(de_novo.linhas[1].c[6]) && de_novo.linhas[2].c[6] === 'Pronta'
        && de_novo.botoes.some(b => b.t === 'Adicionar 1 item' && !b.off), JSON.stringify(de_novo));
      await page.keyboard.press('Escape'); await esperarSumir(page, JANELA_PUXAR); await espera(300);
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    await cenario('P3 Sem formação, sem itens ou com a leitura recusada: a tela avisa e não abre nada, e o botão volta a funcionar', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      const tenta = async () => { await clicarBotao(page, 'Puxar da formação de preço', '.acn-ct-painel'); await espera(900); };
      const botaoVoltou = () => page.evaluate(() => { const b = [...document.querySelectorAll('.acn-ct-barra-acoes button')].find(x => /formação/.test(x.innerText)); return !!b && !b.disabled && b.innerText.trim() === 'Puxar da formação de preço'; });
      // a licitação não tem nenhuma formação
      S.formacao.lista = [];
      await tenta();
      confere('sem nenhuma formação: o aviso diz que a licitação não tem Formação de Preço com itens e aponta o que fazer; nenhuma janela abre', (await toasts(page)).some(t => /Esta licitação não tem Formação de Preço com itens para puxar\. Cadastre os itens com "Colar lista de itens" ou "Adicionar item"\./.test(t)) && !(await page.$(JANELA_PUXAR)), JSON.stringify(await toasts(page)));
      confere('o botão volta a ficar ligado, com o nome de sempre', await botaoVoltou());
      // a formação existe, mas não tem itens
      S.formacao.lista = [formacaoDeMentira({ itens: [] })];
      await tenta();
      confere('formação sem itens: o mesmo aviso, sem janela', (await toasts(page)).filter(t => /não tem Formação de Preço com itens/.test(t)).length >= 1 && !(await page.$(JANELA_PUXAR)));
      // a leitura dos vínculos é recusada
      S.formacao.lista = [formacaoDeMentira()]; S.formacao.falharVinculos = true;
      await tenta();
      confere('leitura recusada (vínculos): o aviso diz "Não foi possível ler a Formação de Preço" e NÃO diz que a licitação não tem formação; nenhuma janela abre',
        (await toasts(page)).some(t => /^Não foi possível ler a Formação de Preço: /.test(t)) && !(await page.$(JANELA_PUXAR)), JSON.stringify(await toasts(page)));
      // a leitura das formações é recusada
      S.formacao.falharVinculos = false; S.formacao.falharCotacoes = true;
      const antes = (await toasts(page)).filter(t => /^Não foi possível ler a Formação de Preço: /.test(t)).length;
      await tenta();
      confere('leitura recusada (formações): o mesmo aviso de leitura, sem janela', (await toasts(page)).filter(t => /^Não foi possível ler a Formação de Preço: /.test(t)).length > antes && !(await page.$(JANELA_PUXAR)), JSON.stringify(await toasts(page)));
      confere('depois de cada falha o botão volta a ficar ligado', await botaoVoltou());
      // tudo certo de novo: a mesma tela abre a janela
      S.formacao.falharCotacoes = false;
      await tenta();
      confere('com a leitura normalizada, o botão abre a janela com os itens (a falha não deixou nada preso)', !!(await page.$(JANELA_PUXAR)) && (await lerJanelaPuxar(page)).status === '3 linhas prontas');
      confere('nenhuma dessas tentativas gravou nada', gravadas(gravacoes).length === 0 && chamadas(S, 'itens').length === 0, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    S.formacao.lista = [formacaoDeMentira()];
    await cenario('P4 Fechar sem gravar: a lista que ninguém mexeu fecha sem perguntar; a lista corrigida pergunta antes de se perder', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      await clicarBotao(page, 'Puxar da formação de preço', '.acn-ct-painel');
      await page.waitForSelector(JANELA_PUXAR, { timeout: 20000 }); await espera(300);
      await clicarBotao(page, 'Cancelar', `${JANELA_PUXAR} .acn-modal-rodape`); await esperarSumir(page, JANELA_PUXAR); await espera(300);
      confere('"Cancelar" com a lista intacta fecha direto', !(await page.$(JANELA_PUXAR)) && !(await page.$('.acn-dialogo')));
      await clicarBotao(page, 'Puxar da formação de preço', '.acn-ct-painel');
      await page.waitForSelector(JANELA_PUXAR, { timeout: 20000 }); await espera(300);
      await colar(page, `${JANELA_PUXAR} textarea`, '1\tItem 1 corrigido\tun\t12'); await espera(300);
      await page.keyboard.press('Escape'); await esperarPergunta(page);
      const msg = await page.$eval('.acn-dialogo', e => e.innerText.replace(/\s+/g, ' '));
      confere('com o texto corrigido o Esc pergunta: "A lista editada ainda não foi gravada e se perde. Fechar mesmo assim?"', /A lista editada ainda não foi gravada e se perde\. Fechar mesmo assim\?/.test(msg), msg);
      await clicarBotao(page, 'Cancelar', '.acn-dialogo'); await espera(400);
      const ficou = await lerJanelaPuxar(page);
      confere('responder "Cancelar" mantém a janela e o que a pessoa corrigiu', !!ficou && ficou.texto === '1\tItem 1 corrigido\tun\t12' && ficou.status === '1 linha pronta', JSON.stringify(ficou));
      await page.keyboard.press('Escape'); await esperarPergunta(page);
      await clicarBotao(page, 'Sim, continuar', '.acn-dialogo'); await esperarSumir(page, JANELA_PUXAR); await espera(300);
      confere('responder "Sim, continuar" fecha a janela e nada foi gravado', !(await page.$(JANELA_PUXAR)) && gravadas(gravacoes).length === 0 && chamadas(S, 'itens').length === 0, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    S.formacao.lista = [formacaoDeMentira()];
    await cenario('P5 Clique duplo no botão lê a formação uma vez só e abre uma janela só', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page }) => {
      await abrirPagina(page, ATA);
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-ct-painel .acn-ct-barra-acoes button')].find(x => x.innerText.trim() === 'Puxar da formação de preço'); b.click(); b.click(); });
      await page.waitForSelector(JANELA_PUXAR, { timeout: 20000 }); await espera(800);
      const janelas = await page.$$eval('[role=dialog]', ds => ds.length);
      confere('dois cliques no mesmo instante: uma leitura de vínculos, uma das formações e uma janela só', S.formacao.leituras.vinculos === 1 && S.formacao.leituras.cotacoes === 1 && janelas === 1, JSON.stringify({ leituras: S.formacao.leituras, janelas }));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor({ veValores: false });
    S.formacao.lista = [formacaoDeMentira()];
    await cenario('P6 Sem "Ver valores": a janela de puxar não fala em valor unitário e o que vai ao banco não leva preço', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      await clicarBotao(page, 'Puxar da formação de preço', '.acn-ct-painel');
      await page.waitForSelector(JANELA_PUXAR, { timeout: 20000 }); await espera(300);
      const j = await lerJanelaPuxar(page);
      confere('a frase diz só "Nº do item · Descrição · Unidade · Quantidade" e a tabela não tem a coluna do preço', !!j && /Nº do item · Descrição · Unidade · Quantidade\./.test(j.origem) && !/Valor unitário/.test(j.origem) && !j.cabecalho.includes('Valor unit.'), JSON.stringify(j && { o: j.origem, c: j.cabecalho }));
      await clicarBotao(page, 'Adicionar 3 itens', JANELA_PUXAR);
      await esperarSumir(page, JANELA_PUXAR); await espera(300);
      const ch = chamadas(S, 'itens');
      confere('o que vai ao banco são os 3 itens, sem nenhum campo de preço', ch.length === 1 && ch[0].corpo.p_itens.length === 3 && ch[0].corpo.p_itens.every(p => !('valor_unitario' in p)), JSON.stringify(ch));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    S.formacao.lista = [formacaoDeMentira({
      itens: [
        { lote_nome: 'Lote 1', grupo_nome: 'Item 1', produto: 'Barra sinalizadora', qt: 1 }, { lote_nome: 'Lote 1', grupo_nome: 'Item 1', produto: 'Sirene', qt: 1 }, { lote_nome: 'Lote 2', grupo_nome: 'Item 1', produto: 'Rádio VHF', qt: 1 },
        { lote_nome: 'Lote 2', grupo_nome: 'Viatura tipo A', produto: 'Kit de fixação', qt: 1 }, { lote_nome: 'Lote 2', grupo_nome: 'Viatura tipo B', produto: 'Kit de fixação', qt: 1 },
      ],
      parametros_globais: { lote_por_grupo: { 'Lote 1::Item 1': 10, 'Lote 2::Item 1': 3, 'Lote 2::Viatura tipo A': 2, 'Lote 2::Viatura tipo B': 1 } },
    })];
    await cenario('P7 Formação com mais de um lote: o lote vai na frente da descrição e o número recomeça em cada lote', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page }) => {
      await abrirPagina(page, ATA);
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      await clicarBotao(page, 'Puxar da formação de preço', '.acn-ct-painel');
      await page.waitForSelector(JANELA_PUXAR, { timeout: 20000 }); await espera(300);
      const j = await lerJanelaPuxar(page);
      confere('4 itens em dois lotes: "Lote 1 › Item 1", "Lote 2 › Item 1" (que repete o número 1 de propósito), e os de nome livre numerados pela posição dentro do lote (2 e 3)',
        !!j && j.status === '4 linhas prontas' && JSON.stringify(j.linhas.map(l => l.c.slice(1, 5))) === JSON.stringify([
          ['1', 'Lote 1 › Item 1 — Barra sinalizadora, Sirene', 'un', '10'], ['1', 'Lote 2 › Item 1 — Rádio VHF', 'un', '3'],
          ['2', 'Lote 2 › Viatura tipo A — Kit de fixação', 'un', '2'], ['3', 'Lote 2 › Viatura tipo B — Kit de fixação', 'un', '1'],
        ]), JSON.stringify(j && j.linhas));
      confere('o número repetido entre lotes NÃO é tratado como linha repetida (a descrição é outra)', !!j && j.linhas.every(l => l.c[l.c.length - 1] === 'Pronta'), JSON.stringify(j && j.linhas.map(l => l.c[l.c.length - 1])));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    await cenario('S9 Um item: cadastrar, corrigir sem baixar da quantidade já empenhada, a recusa do banco e o conflito', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      await clicarBotao(page, 'Adicionar item', '.acn-ct-painel');
      await page.waitForSelector('[role=dialog][aria-label="Adicionar item"]', { timeout: 20000 }); await espera(300);
      const lab = await page.evaluate(() => [...document.querySelectorAll('[role=dialog] label')].map(l => l.textContent.replace(/\s+/g, ' ').trim()));
      confere('o formulário do item tem número, unidade, quantidade, valor unitário (quem vê valores), descrição e observação — e nada de "Situação" no item novo', JSON.stringify(lab) === JSON.stringify(['Nº do item', 'Unidade', 'Quantidade registrada *', 'Valor unitário (R$)', 'Descrição *', 'Observação']), JSON.stringify(lab));
      await clicarBotao(page, 'Adicionar item', '[role=dialog] .acn-modal-rodape'); await espera(300);
      confere('sem descrição a tela recusa', (await faixasVermelhas(page, '[role=dialog]')).some(t => /Todo item precisa de descrição\./.test(t)) && chamadas(S, 'itens').length === 0);
      await digitar(page, 'Descrição *', 'Cadeira de rodas');
      await digitar(page, 'Quantidade registrada *', 'abc');
      confere('letras digitadas na quantidade nem entram no campo (só número, ponto e vírgula)', (await valorDe(page, 'Quantidade registrada *')) === '');
      await clicarBotao(page, 'Adicionar item', '[role=dialog] .acn-modal-rodape'); await espera(300);
      confere('sem quantidade a tela pede a quantidade e não chama o banco', (await faixasVermelhas(page, '[role=dialog]')).some(t => /Diga a quantidade registrada do item/.test(t)) && chamadas(S, 'itens').length === 0);
      await digitar(page, 'Quantidade registrada *', '1,2,3');
      await clicarBotao(page, 'Adicionar item', '[role=dialog] .acn-modal-rodape'); await espera(300);
      confere('quantidade com vírgula demais é recusada com a explicação', (await faixasVermelhas(page, '[role=dialog]')).some(t => /A quantidade "1,2,3" não é um número válido/.test(t)) && chamadas(S, 'itens').length === 0);
      await digitar(page, 'Quantidade registrada *', '2,5');
      await digitar(page, 'Valor unitário (R$)', '1250');
      await digitar(page, 'Nº do item', '5-A');
      await foto(page, 'item_novo');
      await clicarBotao(page, 'Adicionar item', '[role=dialog] .acn-modal-rodape');
      await esperarSumir(page, '[role=dialog]'); await espera(300);
      const p = chamadas(S, 'itens')[0].corpo.p_itens[0];
      confere('o que vai ao banco: número com letra, descrição, unidade, quantidade "2.5" e o valor em número (1250), sem id (item novo)', p.numero === '5-A' && p.descricao === 'Cadeira de rodas' && p.unidade === 'un' && p.quantidade_registrada === '2.5' && Number(p.valor_unitario) === 1250 && p.situacao === 'ativo' && !('id' in p), JSON.stringify(p));
      await espera(700);
      confere('o item novo aparece na lista (5 itens) e o aviso verde diz "Item adicionado à lista."', (await linhasDaTabela(page, 'Nº')).length === 4 && (await toasts(page)).some(t => /Item adicionado à lista\./.test(t)), JSON.stringify(await toasts(page)));
      // corrigir o item 1 (empenhado 7): a quantidade registrada não pode ficar abaixo
      await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-ct-painel tbody tr')].find(x => x.children[0].innerText.trim() === '1'); [...tr.querySelectorAll('button')].find(b => b.innerText.trim() === 'Editar').click(); });
      await page.waitForSelector('[role=dialog][aria-label="Item 1"]', { timeout: 20000 }); await espera(300);
      confere('o item abre com o que está gravado (e agora com o campo "Situação")', (await valorDe(page, 'Quantidade registrada *')) === '10' && (await valorDe(page, 'Descrição *')) === 'Carreta reboque para UTV' && (await valorDe(page, 'Situação')) === 'ativo');
      await digitar(page, 'Quantidade registrada *', '6');
      await clicarBotao(page, 'Salvar alterações', '[role=dialog]'); await espera(300);
      confere('baixar a quantidade para menos do que já foi empenhado (7) é recusado na tela, com a explicação', (await faixasVermelhas(page, '[role=dialog]')).some(t => /O item já tem 7 un empenhadas, então a quantidade registrada não pode ficar abaixo disso\./.test(t)) && chamadas(S, 'itens').length === 1);
      await digitar(page, 'Quantidade registrada *', '10');
      await escolher(page, 'Situação', 'retirado');
      S.respostaDoProximoItem = { ok: false, codigo: 'LI106', erro: 'O item "Carreta reboque para UTV" está num empenho ativo (2026NE000101, 2026NE000102). Cancele o empenho antes de retirar o item.', reler: false };
      await clicarBotao(page, 'Salvar alterações', '[role=dialog]'); await espera(700);
      const q = chamadas(S, 'itens')[1].corpo.p_itens[0];
      confere('retirar o item envia o código e o carimbo que a tela leu', q.id === iid(1) && q.atualizado_em === STAMP0 && q.situacao === 'retirado', JSON.stringify(q));
      let r = await page.evaluate(() => { const f = document.querySelector('[role=dialog] .acn-faixa.tom-erro'); return { texto: f ? f.innerText.replace(/\s+/g, ' ') : '', botoes: f ? [...f.querySelectorAll('button')].map(b => b.innerText.trim()) : [], aberto: !!document.querySelector('[role=dialog]') }; });
      confere('o banco recusou (item em uso): a mensagem dele aparece em vermelho, a janela continua aberta e não oferece reler', r.aberto && /está num empenho ativo/.test(r.texto) && /Cancele o empenho antes de retirar o item/.test(r.texto) && r.botoes.length === 0, JSON.stringify(r));
      S.respostaDoProximoItem = { ok: false, codigo: 'LI101', erro: 'Outra pessoa mexeu neste item depois que você abriu. Releia e faça de novo.', reler: true };
      await clicarBotao(page, 'Salvar alterações', '[role=dialog]'); await espera(700);
      r = await page.evaluate(() => { const f = document.querySelector('[role=dialog] .acn-faixa.tom-erro'); return { texto: f ? f.innerText.replace(/\s+/g, ' ') : '', botoes: f ? [...f.querySelectorAll('button')].map(b => b.innerText.trim()) : [] }; });
      confere('quando outra pessoa mexeu no item a faixa oferece "Fechar e ler de novo"', /Outra pessoa mexeu neste item/.test(r.texto) && r.botoes.includes('Fechar e ler de novo'), JSON.stringify(r));
      await clicarBotao(page, 'Fechar e ler de novo', '[role=dialog]'); await espera(700);
      confere('e ele fecha a janela e relê', !(await page.$('[role=dialog]')) && (await linhasDaTabela(page, 'Nº')).length === 4);
      await foto(page, 'item_depois');
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    await cenario('S10 Contrato (não é ata): sem forma nem adesão, "do contrato" nos textos', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, CONTRATO);
      const cab = await cabecalhos(page, 'Empenho (NE)');
      confere('na lista a coluna se chama "Órgão" (e não "Origem") e não há chips de origem nem painel de adesão', JSON.stringify(cab) === JSON.stringify(['Empenho (NE)', 'Órgão', 'Itens', 'Recebido em', 'Data limite', 'Entrega', 'Valor', 'Situação', 'Ações']) && !(await chips(page, 'Origem')) && !(await page.evaluate(() => [...document.querySelectorAll('.acn-ct-painel h3')].some(h => /Adesões/.test(h.innerText)))), JSON.stringify(cab));
      const l = await linhasDaTabela(page, 'Empenho (NE)');
      confere('o empenho do contrato mostra o órgão do contrato, o item, a entrega ("Nada entregue") e o valor (2 × 3.500)', l.length === 1 && l[0].celulas[1] === 'Órgão Beta Teste' && l[0].celulas[2] === '1: 2 mês' && l[0].celulas[5] === 'Nada entregue 0 de 1 item entregue' && /R\$ ?7\.000,00/.test(l[0].celulas[6]), JSON.stringify(l));
      await abrirEmpenho(page);
      await page.waitForSelector(DIALOGO_EMPENHO, { timeout: 20000 }); await espera(300);
      const lab = await page.evaluate(() => [...document.querySelectorAll('[role=dialog] label')].map(x => x.textContent.replace(/\s+/g, ' ').trim()));
      confere('o formulário do contrato não tem o campo "Forma"', !lab.includes('Forma *') && lab.includes('Número do empenho (NE) *'), JSON.stringify(lab));
      await digitar(page, 'Número do empenho (NE) *', '2026NE000202');
      await quantidadeDoItem(page, 1, '11'); await espera(300);
      confere('passar do saldo diz "do contrato" (saldo 10: 12 − 2)', (await faixasVermelhas(page, '[role=dialog]')).some(t => /Passou do saldo do contrato\. Item 1 \(Serviço de manutenção mensal\): você pede 11 mês e o saldo é 10 mês\./.test(t)));
      await quantidadeDoItem(page, 1, '10'); await espera(300);
      await clicarBotao(page, 'Registrar empenho', '[role=dialog]');
      await esperarSumir(page, DIALOGO_EMPENHO); await espera(300);
      const p = chamadas(S, 'empenho')[0].corpo.p_dados;
      confere('o que vai ao banco: sem forma e sem órgão, com o contrato como instrumento', p.instrumento_id === CONTRATO && p.forma === '' && p.orgao === '' && p.numero_ne === '2026NE000202' && JSON.stringify(p.itens) === JSON.stringify([{ item_id: iid(11), quantidade: '10' }]), JSON.stringify(p));
      await espera(600);
      const k = await kpis(page);
      confere('depois de gravar o contrato mostra 2 empenhos ativos e "Saldo esgotado" no alto da página', k[0].val === '2' && /Saldo esgotado/.test(await page.$eval('.acn-ct-selos', e => e.innerText)), JSON.stringify(k));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor({ veValores: false });
    await cenario('S11 O banco diz que a pessoa NÃO vê valores: nada de dinheiro nas abas, nas janelas e no que se grava', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      const k = await kpis(page);
      const cab = await cabecalhos(page, 'Empenho (NE)');
      confere('Empenhos: sem o KPI de valor e sem a coluna "Valor" (as entregas continuam: são quantidades)', k.length === 3 && k[1].rot === 'Entregas em aberto' && cab.includes('Entrega') && !cab.includes('Valor') && !/R\$/.test(await page.$eval('.acn-ct-painel', e => e.innerText)), JSON.stringify({ k, cab }));
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      const k2 = await kpis(page);
      const cab2 = await cabecalhos(page, 'Nº');
      confere('Itens: sem o KPI "Valor registrado" e sem a coluna "Valor unit." (as quantidades continuam)', k2.length === 3 && !cab2.includes('Valor unit.') && cab2.includes('Registrada') && !/R\$/.test(await page.$eval('.acn-ct-painel', e => e.innerText)), JSON.stringify({ k2, cab2 }));
      await clicarBotao(page, 'Adicionar item', '.acn-ct-painel');
      await page.waitForSelector('[role=dialog][aria-label="Adicionar item"]', { timeout: 20000 }); await espera(300);
      const lab = await page.evaluate(() => [...document.querySelectorAll('[role=dialog] label')].map(l => l.textContent.replace(/\s+/g, ' ').trim()));
      confere('o formulário do item não tem o campo do valor unitário', !lab.includes('Valor unitário (R$)') && lab.includes('Quantidade registrada *'), JSON.stringify(lab));
      await digitar(page, 'Descrição *', 'Item sem preço'); await digitar(page, 'Quantidade registrada *', '3');
      await clicarBotao(page, 'Adicionar item', '[role=dialog] .acn-modal-rodape');
      await esperarSumir(page, '[role=dialog]'); await espera(300);
      const p = chamadas(S, 'itens')[0].corpo.p_itens[0];
      confere('o item gravado NÃO leva a chave do valor (quem não vê valores não mexe no dinheiro)', !('valor_unitario' in p) && p.descricao === 'Item sem preço', JSON.stringify(p));
      await clicarBotao(page, 'Colar lista de itens', '.acn-ct-painel');
      await page.waitForSelector('[role=dialog][aria-label="Colar lista de itens"]', { timeout: 20000 }); await espera(300);
      const aj = await page.$eval('[role=dialog]', e => e.innerText.replace(/\s+/g, ' '));
      confere('a colagem diz as colunas sem o valor unitário', /Nº do item · Descrição · Unidade · Quantidade\./.test(aj) && !/Valor unitário/.test(aj), aj.slice(0, 300));
      await colar(page, '[role=dialog] textarea', '9\tParafuso\tun\t100\t99,00\n'); await espera(300);
      const cabColar = await page.evaluate(() => [...document.querySelectorAll('[role=dialog] thead th')].map(t => t.textContent.trim()));
      confere('a prévia da colagem não tem a coluna do valor', !cabColar.includes('Valor unit.'), JSON.stringify(cabColar));
      await clicarBotao(page, 'Adicionar 1 item', '[role=dialog]');
      await esperarSumir(page, '[role=dialog]'); await espera(300);
      const p2 = chamadas(S, 'itens')[1].corpo.p_itens[0];
      confere('e o valor que veio na linha colada é descartado (não vai ao banco)', !('valor_unitario' in p2) && p2.descricao === 'Parafuso', JSON.stringify(p2));
      await clicarAbaDeDentro(page, 'Empenhos e entregas'); await espera(300);
      await abrirEmpenho(page);
      await page.waitForSelector(DIALOGO_EMPENHO, { timeout: 20000 }); await espera(300);
      await digitar(page, 'Número do empenho (NE) *', '2026NE000108'); await escolher(page, 'Forma *', 'gerenciador'); await quantidadeDoItem(page, 1, '1'); await espera(300);
      confere('a janela do empenho não mostra "Valor deste empenho"', !/Valor deste empenho/.test(await page.$eval('[role=dialog]', e => e.innerText)));
      await foto(page, 'sem_valores');
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    await cenario('S12 Leitura que falha não vira "nenhum empenho"; "Tentar de novo" relê', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page }) => {
      S.falharLeitura = true;
      await abrirLink(page, `#/licitacoes/contrato/${ATA}`); await page.waitForSelector('.acn-ct-pagina', { timeout: 40000 });
      await page.waitForFunction(() => /Não foi possível ler os itens e os empenhos/.test(document.querySelector('.acn-ct-painel').innerText), { timeout: 30000 }); await espera(400);
      const t = await page.$eval('.acn-ct-painel', e => e.innerText.replace(/\s+/g, ' '));
      const abas = await abasDeDentro(page);
      confere('a faixa vermelha diz que não foi possível ler, que isso não quer dizer que não haja nenhum, e a tela NÃO diz "Nenhum empenho registrado"', /Não foi possível ler os itens e os empenhos \(.+\)\. Isso não quer dizer que não haja nenhum/.test(t) && !/Nenhum empenho registrado/.test(t) && /Tentar de novo/.test(t), t.slice(0, 400));
      confere('sem leitura as abas não mostram contagem (não inventa zero)', abas[0].c === null && abas[1].c === null, JSON.stringify(abas));
      const dado = await page.evaluate(() => [...document.querySelectorAll('.acn-ct-dado')].map(x => x.innerText.replace(/\s+/g, ' ')).find(x => x.startsWith('Saldo dos itens')));
      confere('o alto da página não afirma saldo nenhum', !dado, dado);
      await foto(page, 'leitura_falhou');
      S.falharLeitura = false;
      await clicarBotao(page, 'Tentar de novo', '.acn-ct-painel'); await espera(1200);
      const k = await kpis(page);
      confere('"Tentar de novo" lê e mostra os 3 empenhos ativos', k[0] && k[0].val === '3' && !/Não foi possível ler/.test(await page.$eval('.acn-ct-painel', e => e.innerText)), JSON.stringify(k));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    await cenario('S13 A lista de Contratos e Atas mostra o saldo de cada ata; leitura que falha avisa e não afirma "sem itens"', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page }) => {
      await abrirLink(page, '#/licitacoes/contratos-atas');
      await page.waitForSelector('.acn-ct-aba', { timeout: 40000 });
      await page.waitForFunction(() => !document.querySelector('.acn-ct-aba').innerText.includes('Carregando'), { timeout: 40000 }); await espera(1200);
      const cab = await page.evaluate(() => [...document.querySelectorAll('.acn-ct-cartao thead th')].map(t => t.textContent.trim()));
      confere('a tabela ganhou a coluna "Saldo"', cab.includes('Saldo'), JSON.stringify(cab));
      const linhas = await page.evaluate((i) => [...document.querySelectorAll('.acn-ct-cartao tbody tr')].map(tr => ({ c: [...tr.children].map(td => td.innerText.replace(/\s+/g, ' ').trim()), saldo: (tr.querySelector('.acn-ct-saldo') || {}).innerText || null })), cab.indexOf('Saldo'));
      const ata = linhas.find(x => /001\/2026/.test(x.c.join(' '))), contrato = linhas.find(x => /45\/2025/.test(x.c.join(' ')));
      confere('a ata mostra "3 itens" e "0 esgotados · 3 empenhos" (com 3 unidades diferentes não se soma em porcentagem)', ata && /3 itens/.test(ata.saldo) && /0 esgotados · 3 empenhos/.test(ata.saldo), JSON.stringify(ata));
      confere('o contrato (1 item de 12 meses, 2 empenhados) mostra a porcentagem: "17% empenhado"', contrato && /17% empenhado/.test(contrato.saldo) && /2 de 12 · 1 empenho/.test(contrato.saldo), JSON.stringify(contrato));
      // L3b: a coluna "Entregas" e o aviso do alto vêm da mesma leitura (o resumo de entregas de cada instrumento)
      const ent = await page.evaluate(() => ({
        cab: [...document.querySelectorAll('.acn-ct-cartao thead th')].map(t => t.textContent.trim()),
        celulas: [...document.querySelectorAll('.acn-ct-cartao tbody tr')].map(tr => ({ linha: tr.innerText.replace(/\s+/g, ' '), entrega: (tr.querySelector('.acn-ct-entrega-celula') || {}).innerText || null })),
        kpi: [...document.querySelectorAll('.acn-ct-aba .acn-kpi')].map(k => ({ rot: k.querySelector('.rot').textContent.trim(), val: k.querySelector('.val').innerText.trim() })),
      }));
      const celAta = ent.celulas.find(x => /001\/2026/.test(x.linha)), celContrato = ent.celulas.find(x => /45\/2025/.test(x.linha));
      confere('a tabela tem a coluna "Entregas", logo depois da do saldo', ent.cab.includes('Entregas') && ent.cab.indexOf('Entregas') === ent.cab.indexOf('Saldo') + 1, JSON.stringify(ent.cab));
      confere('a ata mostra "1 atrasada" e "3 empenhos em aberto · prazo" do mais antigo (a data que já passou)', celAta && celAta.entrega.replace(/\s+/g, ' ') === `1 atrasada 3 empenhos em aberto · prazo ${br(dia(-2))}`, JSON.stringify(celAta));
      confere('o contrato mostra "1 empenho em aberto" e o próximo prazo, sem alerta', celContrato && celContrato.entrega.replace(/\s+/g, ' ') === `1 empenho em aberto próximo prazo ${br(dia(20))}`, JSON.stringify(celContrato));
      confere('o KPI "Com entrega atrasada" conta 1 (só a ata) e fica em vermelho', ent.kpi.some(k => k.rot === 'Com entrega atrasada' && k.val === '1') && await page.evaluate(() => { const k = [...document.querySelectorAll('.acn-ct-aba .acn-kpi')].find(x => x.querySelector('.rot').textContent.trim() === 'Com entrega atrasada'); return !!k && k.querySelector('.val').classList.contains('acn-txt-erro'); }), JSON.stringify(ent.kpi));
      await foto(page, 'lista_saldo');
      // a leitura do saldo que falha
      S.falharSaldos = true;
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.acn-ct-aba', { timeout: 40000 });
      await page.waitForFunction(() => !document.querySelector('.acn-ct-aba').innerText.includes('Carregando'), { timeout: 40000 }); await espera(1500);
      const f = await page.evaluate(() => ({ faixa: [...document.querySelectorAll('.acn-ct-aba .acn-faixa')].map(x => x.innerText.replace(/\s+/g, ' ')), celulas: [...document.querySelectorAll('.acn-ct-saldo')].map(td => td.innerText.trim()), entregas: [...document.querySelectorAll('.acn-ct-entrega-celula')].map(td => td.innerText.trim()) }));
      confere('se o saldo não puder ser lido a lista avisa e mostra "—" (não diz "sem itens")', f.faixa.some(t => /saldo/i.test(t)) && f.celulas.length > 0 && f.celulas.every(c => c === '—'), JSON.stringify(f));
      confere('e o mesmo vale para as entregas: a faixa diz que não deu para ler as entregas e a coluna mostra "—" (nunca "Tudo entregue")', f.faixa.some(t => /entregas/i.test(t) && /não quer dizer que não haja empenho nem entrega/.test(t)) && f.entregas.length > 0 && f.entregas.every(c => c === '—'), JSON.stringify(f));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  // L3b — as ENTREGAS de cada empenho (E1 a E6)
  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearEntregas(S);
    await cenario('E1 Entregas, leitura: a coluna e o filtro "Entrega", os números do alto, "Entregue" nos itens e a janela das entregas', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      const k = await kpis(page);
      const vermelho = await page.evaluate(() => document.querySelectorAll('.acn-ct-painel .acn-kpi')[1].querySelector('.val').classList.contains('acn-txt-erro'));
      confere('KPIs: 2 entregas em aberto (o 101, parcial, e o 102, atrasado), o número em vermelho, e o próximo prazo é o do 101 (o 103 já foi todo entregue)',
        k[1].rot === 'Entregas em aberto' && k[1].val === '2' && /1 atrasada: a data limite já passou/.test(k[1].sub) && vermelho && k[2].val === br(dia(10)) && k[2].sub === '2026NE000101 · em 10 dias', JSON.stringify({ k, vermelho }));
      let l = await linhasDaTabela(page, 'Empenho (NE)');
      const porNe = (ne) => (l || []).find(x => x.celulas[0].startsWith(ne));
      const e1 = porNe('2026NE000101'), e2 = porNe('2026NE000102'), e3 = porNe('2026NE000103');
      confere('NE 101: "Parcial" (1 de 2 itens entregues) e o botão diz quantas entregas valem ("Entregas (1)": a cancelada não conta)', e1 && e1.celulas[5] === 'Parcial 1 de 2 itens entregues' && e1.celulas[8] === 'Abrir Entregas (1) Notas', JSON.stringify(e1));
      confere('NE 102: "Atrasada", 0 de 1 item entregue, com o prazo "há 2 dias"; sem entrega ainda o botão é só "Entregas"', e2 && e2.celulas[5] === 'Atrasada 0 de 1 item entregue · prazo há 2 dias' && e2.celulas[8] === 'Abrir Entregas Notas', JSON.stringify(e2));
      confere('NE 103 (adesão): "Entregue" com o dia da última entrega, e a data limite já não diz "em 30 dias" (empenho todo entregue não tem prazo a cuidar)', e3 && e3.celulas[5] === `Entregue última entrega em ${br(dia(-1))}` && e3.celulas[4] === br(dia(30)) && e3.celulas[8] === 'Abrir Entregas (1) Notas', JSON.stringify(e3));
      const ce = await chips(page, 'Entrega');
      confere('o filtro "Entrega" conta Em aberto 2, Atrasadas 1 e Entregues 1', ce && ce.length === 4 && ce[0].t === 'Todas' && ce[0].on && ce[1].t === 'Em aberto 2' && ce[2].t === 'Atrasadas 1' && ce[3].t === 'Entregues 1', JSON.stringify(ce));
      await clicarChip(page, 'Entrega', 'Em aberto 2'); await espera(300);
      l = await linhasDaTabela(page, 'Empenho (NE)');
      confere('"Em aberto" mostra o 101 e o 102 (e o contador diz "2 empenhos de 4")', l.length === 2 && !!porNe('2026NE000101') && !!porNe('2026NE000102') && /2 empenhos de 4/.test(await page.$eval('.acn-ct-painel .acn-ct-contagem', e => e.innerText)), JSON.stringify(l));
      await clicarChip(page, 'Entrega', 'Atrasadas 1'); await espera(300);
      l = await linhasDaTabela(page, 'Empenho (NE)');
      confere('"Atrasadas" mostra só o 102', l.length === 1 && l[0].celulas[0].startsWith('2026NE000102'), JSON.stringify(l));
      await clicarChip(page, 'Entrega', 'Entregues 1'); await espera(300);
      l = await linhasDaTabela(page, 'Empenho (NE)');
      confere('"Entregues" mostra só o 103', l.length === 1 && l[0].celulas[0].startsWith('2026NE000103'), JSON.stringify(l));
      await clicarChip(page, 'Entrega', 'Todas'); await clicarChip(page, 'Mostrar', 'Cancelados 1'); await clicarChip(page, 'Entrega', 'Em aberto 2'); await espera(300);
      confere('o empenho cancelado não deve entrega: "Cancelados" com "Em aberto" não mostra nada', (await linhasDaTabela(page, 'Empenho (NE)')) === null && /Nenhum empenho com os filtros de agora\./.test(await page.$eval('.acn-ct-painel', e => e.innerText)));
      await clicarBotao(page, 'Limpar filtros', '.acn-ct-painel'); await espera(300);
      l = await linhasDaTabela(page, 'Empenho (NE)');
      confere('"Limpar filtros" volta aos 3 empenhos ativos', l && l.length === 3, JSON.stringify(l));
      // os itens: o que cada um já entregou, somando os empenhos ativos
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      const it = (await linhasDaTabela(page, 'Nº')).map(x => x.celulas);
      confere('"Itens e saldo", coluna "Entregue": item 1 "10 faltam 3" (o 102 ainda deve 3), item 2 "—" (só o cancelado o pedia) e item 3 "0 faltam 100,25" (a entrega cancelada não conta)', it[0][7] === '10 faltam 3' && it[1][7] === '—' && it[2][7] === '0 faltam 100,25', JSON.stringify(it));
      confere('as colunas do saldo não mudaram com as entregas (item 1: empenhada 7 e saldo 3)', it[0][4] === '7' && it[0][5] === '3', JSON.stringify(it[0]));
      await clicarAbaDeDentro(page, 'Empenhos e entregas'); await espera(300);
      // a janela das entregas do 101
      await abrirEntregas(page, '2026NE000101');
      const J = JANELA_ENTREGAS('2026NE000101');
      const resumo = await page.$eval(`${J} .acn-ct-entrega-resumo`, e => e.innerText.replace(/\s+/g, ' ').trim());
      confere('a janela do 101 diz "Parcial", a data limite com a distância, quando recebemos o empenho e o local', resumo === `Parcial Data limite ${br(dia(10))} (em 10 dias) · recebido em ${br(dia(-5))} · Florianópolis/SC`, resumo);
      const falta = (await linhasDaTabela(page, 'Nº', J)).map(x => x.celulas);
      confere('"O que falta entregar": o item 1 já foi todo entregue (selo "Entregue") e o item 3 ainda falta tudo (100,25)', JSON.stringify(falta) === JSON.stringify([['1', 'Carreta reboque para UTV', 'un', '4', '4', 'Entregue'], ['3', 'Cabo de aço 6 mm', 'm', '100,25', '0', '100,25']]), JSON.stringify(falta));
      const reg = await linhasDaTabela(page, 'Entrega', J);
      confere('"Entregas registradas": a 1 (ativa, com quem recebeu e a observação, "Abrir") e a 2 (cancelada, apagada, só "Ver")', reg && reg.length === 2 && JSON.stringify(reg[0].celulas) === JSON.stringify(['Entrega 1', br(dia(-3)), 'Maria (almoxarifado) Primeira leva', '1: 4 un', 'Ativa', 'Abrir'])
        && JSON.stringify(reg[1].celulas) === JSON.stringify(['Entrega 2', br(dia(-2)), 'Carlos', '3: 10 m', 'Cancelada', 'Ver']) && /retirado/.test(reg[1].cls), JSON.stringify(reg));
      const rod = await botoes(page, `${J} .acn-modal-rodape`);
      confere('o rodapé tem "Fechar" e "Registrar entrega" (liberado: o 101 ainda tem item por entregar)', JSON.stringify(rod) === JSON.stringify([{ t: 'Fechar', off: false }, { t: 'Registrar entrega', off: false }]), JSON.stringify(rod));
      await foto(page, 'entregas_lista');
      await clicarBotao(page, 'Fechar', `${J} .acn-modal-rodape`); await espera(300);
      confere('"Fechar" fecha a janela das entregas', !(await page.$(J)));
      // o 103, todo entregue: nada a registrar
      await abrirEntregas(page, '2026NE000103');
      const J3 = JANELA_ENTREGAS('2026NE000103');
      const r3 = await page.evaluate((j) => { const d = document.querySelector(j); return { selo: d.querySelector('.acn-ct-entrega-resumo').innerText.replace(/\s+/g, ' ').trim(), rodape: d.querySelector('.acn-modal-rodape').innerText.replace(/\s+/g, ' '), botao: [...d.querySelectorAll('.acn-modal-rodape button')].map(b => ({ t: b.innerText.trim(), off: b.disabled })) }; }, J3);
      confere('o 103, todo entregue: o selo diz "Entregue", o rodapé explica que não há o que registrar e o botão "Registrar entrega" fica desligado', /^Entregue /.test(r3.selo) && /Tudo o que o empenho pediu já foi entregue\./.test(r3.rodape) && r3.botao.some(b => b.t === 'Registrar entrega' && b.off), JSON.stringify(r3));
      await clicarBotao(page, 'Fechar', `${J3} .acn-modal-rodape`); await espera(300);
      // o 102, sem nenhuma entrega
      await abrirEntregas(page, '2026NE000102');
      const t2 = await page.$eval(JANELA_ENTREGAS('2026NE000102'), e => e.innerText.replace(/\s+/g, ' '));
      confere('o 102, sem nenhuma entrega: o selo "Atrasada" com "há 2 dias" e o convite para registrar a primeira', /Atrasada Data limite .* \(há 2 dias\)/.test(t2) && /Nenhuma entrega registrada ainda\./.test(t2), t2.slice(0, 400));
      confere('nada foi gravado', gravadas(gravacoes).length === 0, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearEntregas(S);
    await cenario('E2 Registrar entrega: o que falta ao vivo, o que a tela recusa, os avisos do dia, o que vai ao banco e o que a tela faz com a resposta', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      // ── a entrega parcial do 101 ──
      const NE = '2026NE000101', LISTA = JANELA_ENTREGAS(NE), FORM = FORM_ENTREGA_NOVA(NE);
      await abrirEntregas(page, NE);
      await clicarBotao(page, 'Registrar entrega', LISTA);
      await page.waitForSelector(FORM, { timeout: 20000 }); await espera(400);
      const f0 = await lerFormDeEntrega(page, FORM);
      confere('o formulário abre com o foco nele e todo campo com rótulo; os campos são o dia, quem recebeu e a observação', f0.foco && f0.semLabel === 0 && JSON.stringify(f0.lab) === JSON.stringify(['Dia da entrega *', 'Quem recebeu no órgão', 'Observação']), JSON.stringify(f0));
      confere('o dia vem com hoje e a tabela tem Pedido, Entregue, Falta, Quantidade e Sobra', (await valorDe(page, 'Dia da entrega *', FORM)) === dia(0) && JSON.stringify(f0.th) === JSON.stringify(['Nº', 'Descrição', 'Un', 'Pedido', 'Entregue', 'Falta', 'Quantidade', 'Sobra']), JSON.stringify(f0.th));
      confere('o item 1, que já foi todo entregue, vem apagado, com o selo "Entregue" e o campo travado; o item 3 mostra que falta 100,25', f0.linhas.length === 2 && /retirado/.test(f0.linhas[0].cls) && f0.linhas[0].off === true && /Entregue/.test(f0.linhas[0].c[1]) && f0.linhas[0].c[5] === '0'
        && f0.linhas[1].off === false && f0.linhas[1].c[3] === '100,25' && f0.linhas[1].c[4] === '0' && f0.linhas[1].c[5] === '100,25', JSON.stringify(f0.linhas));
      await foto(page, 'entrega_nova');
      await clicarBotao(page, 'Registrar entrega', FORM); await espera(300);
      let f = await faixasVermelhas(page, FORM);
      confere('sem nenhuma quantidade a tela pede ao menos um item e NÃO chama o banco', f.some(t => /Escolha ao menos um item para a entrega e diga a quantidade\./.test(t)) && gravadas(gravacoes).length === 0, JSON.stringify(f));
      // o atalho e a limpeza
      await clicarBotao(page, 'Entregou tudo o que faltava', FORM); await espera(300);
      let v = await lerFormDeEntrega(page, FORM);
      confere('"Entregou tudo o que faltava" preenche só o item que ainda falta (100,25), a sobra vai a 0 e o contador diz "1 item nesta entrega"', v.linhas[0].qtd === '' && v.linhas[1].qtd === '100,25' && v.linhas[1].c[7] === '0' && v.contador === '1 item nesta entrega', JSON.stringify(v));
      await clicarBotao(page, 'Limpar quantidades', FORM); await espera(300);
      v = await lerFormDeEntrega(page, FORM);
      confere('"Limpar quantidades" esvazia o campo e o contador volta a "0 itens nesta entrega"', v.linhas[1].qtd === '' && v.contador === '0 itens nesta entrega', JSON.stringify(v));
      // o que a tela recusa
      await quantidadeEntregue(page, 3, '1,2,3', FORM); await espera(300);
      await clicarBotao(page, 'Registrar entrega', FORM); await espera(300);
      f = await faixasVermelhas(page, FORM); v = await lerFormDeEntrega(page, FORM);
      confere('quantidade "1,2,3": a tela explica que não é um número, a sobra diz "número inválido" e nada vai ao banco', f.some(t => /A quantidade "1,2,3" do Item 3 \(Cabo de aço 6 mm\) não é um número válido\./.test(t)) && v.linhas[1].c[7] === 'número inválido' && v.linhas[1].invalido === 'true' && gravadas(gravacoes).length === 0, JSON.stringify({ f, linhas: v.linhas }));
      await quantidadeEntregue(page, 3, '0', FORM);
      await clicarBotao(page, 'Registrar entrega', FORM); await espera(300);
      confere('quantidade 0 é recusada ("tem de ser maior que zero")', (await faixasVermelhas(page, FORM)).some(t => /A quantidade do Item 3 \(Cabo de aço 6 mm\) tem de ser maior que zero\./.test(t)) && gravadas(gravacoes).length === 0, JSON.stringify(await faixasVermelhas(page, FORM)));
      await quantidadeEntregue(page, 3, '120', FORM); await espera(300);
      v = await lerFormDeEntrega(page, FORM);
      const vivas = await faixasVermelhas(page, FORM);
      confere('entregar 120 de um item que falta 100,25: a linha fica em alerta, a sobra diz "passa 19,75" e a faixa diz quanto falta (a conta do banco)', /alerta/.test(v.linhas[1].cls) && v.linhas[1].c[7] === 'passa 19,75' && v.linhas[1].invalido === 'true'
        && vivas.some(t => /Passou do que falta entregar do empenho 2026NE000101\. Item 3 \(Cabo de aço 6 mm\): você entrega 120 m e faltam 100,25 m\./.test(t)), JSON.stringify({ linhas: v.linhas, vivas }));
      await clicarBotao(page, 'Registrar entrega', FORM); await espera(300);
      confere('gravar assim é recusado na tela (nada vai ao banco)', gravadas(gravacoes).length === 0 && chamadas(S, 'entrega').length === 0);
      await quantidadeEntregue(page, 3, '50,5', FORM); await espera(300);
      v = await lerFormDeEntrega(page, FORM);
      confere('com 50,5 a sobra é 49,75, sem alerta, e o contador diz "1 item nesta entrega"', v.linhas[1].c[7] === '49,75' && !/alerta/.test(v.linhas[1].cls) && v.contador === '1 item nesta entrega', JSON.stringify(v));
      // o dia: antes de recebermos o empenho só avisa; depois de hoje a tela recusa
      const dDia = await campo(page, 'Dia da entrega *', FORM);
      await definir(page, dDia, dia(-9)); await espera(300);
      f = await faixasVermelhas(page, FORM);
      confere('o dia antes de recebermos o empenho só AVISA, em vermelho: "antes do dia em que recebemos o empenho" e "só avisa: a entrega grava mesmo assim"',
        f.some(t => t.includes(`A data da entrega (${br(dia(-9))}) é antes do dia em que recebemos o empenho (${br(dia(-5))}). Confira as datas.`) && /Isto só avisa: a entrega grava mesmo assim\./.test(t)), JSON.stringify(f));
      await definir(page, dDia, dia(1)); await espera(200);
      await clicarBotao(page, 'Registrar entrega', FORM); await espera(300);
      confere('o dia de amanhã é recusado na tela ("é depois de hoje") e nada vai ao banco', (await faixasVermelhas(page, FORM)).some(t => /é depois de hoje\. Registre a entrega no dia em que ela acontecer\./.test(t)) && gravadas(gravacoes).length === 0, JSON.stringify(await faixasVermelhas(page, FORM)));
      await definir(page, dDia, dia(-1)); await espera(200);
      await digitar(page, 'Quem recebeu no órgão', 'João da Silva', FORM);
      await digitar(page, 'Observação', 'conferido no teste', FORM);
      await foto(page, 'entrega_preenchida');
      await clicarBotao(page, 'Registrar entrega', FORM);
      await esperarSumir(page, FORM); await espera(400);
      confere('o aviso verde "Entrega registrada." aparece quando o banco confirma', (await toasts(page)).some(t => /Entrega registrada\./.test(t)), JSON.stringify(await toasts(page)));
      const gr = gravadas(gravacoes).filter(g => /licitacao_entrega_gravar/.test(g.url));
      confere('UMA gravação, pela função do banco, e nenhuma outra', gr.length === 1 && gravadas(gravacoes).length === 1, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
      const c = JSON.parse(gr[0].corpo), p = c.p_dados;
      confere('o que vai ao banco: entrega nova (sem id e sem carimbo), o empenho, o dia, quem recebeu, a observação e o item com a quantidade em ponto decimal',
        c.p_id === null && c.p_atualizado_em === null && p.empenho_id === eid(1) && p.data_entrega === dia(-1) && p.quem_recebeu === 'João da Silva' && p.observacao === 'conferido no teste' && JSON.stringify(p.itens) === JSON.stringify([{ item_id: iid(3), quantidade: '50.5' }]), JSON.stringify(c));
      await espera(600);
      const reg = await linhasDaTabela(page, 'Entrega', LISTA);
      confere('a janela das entregas releu: a entrega 3 é a nova (a 2, cancelada, fica por último), com o item e a quantidade', reg && reg.length === 3 && JSON.stringify(reg.map(x => x.celulas[0])) === JSON.stringify(['Entrega 1', 'Entrega 3', 'Entrega 2'])
        && JSON.stringify(reg[1].celulas) === JSON.stringify(['Entrega 3', br(dia(-1)), 'João da Silva conferido no teste', '3: 50,5 m', 'Ativa', 'Abrir']), JSON.stringify(reg));
      const falta = (await linhasDaTabela(page, 'Nº', LISTA)).map(x => x.celulas);
      confere('e o que falta do item 3 caiu para 49,75', falta[1][4] === '50,5' && falta[1][5] === '49,75', JSON.stringify(falta));
      confere('sem aviso nenhum: o dia está dentro do prazo e o empenho ainda não ficou todo entregue', await page.evaluate((j) => !/foi gravada/.test(document.querySelector(j).innerText), LISTA));
      await clicarBotao(page, 'Fechar', `${LISTA} .acn-modal-rodape`); await espera(300);
      // ── a entrega que fecha o 102, depois do prazo ──
      const NE2 = '2026NE000102', LISTA2 = JANELA_ENTREGAS(NE2), FORM2 = FORM_ENTREGA_NOVA(NE2);
      await abrirEntregas(page, NE2);
      await clicarBotao(page, 'Registrar entrega', LISTA2);
      await page.waitForSelector(FORM2, { timeout: 20000 }); await espera(400);
      const aviso0 = await faixasVermelhas(page, FORM2);
      confere('o 102 venceu há 2 dias: ao abrir, a tela já avisa que hoje é "depois da data limite" (2 dias de atraso)', aviso0.some(t => t.includes(`A entrega foi depois da data limite do empenho (${br(dia(-2))}): 2 dias de atraso.`)), JSON.stringify(aviso0));
      await clicarBotao(page, 'Entregou tudo o que faltava', FORM2); await espera(300);
      await digitar(page, 'Quem recebeu no órgão', 'Equipe da Prefeitura', FORM2);
      await clicarBotao(page, 'Registrar entrega', FORM2);
      await esperarSumir(page, FORM2); await espera(500);
      const av = await page.evaluate((j) => { const d = document.querySelector(j); const fx = [...d.querySelectorAll('.acn-faixa')].find(x => /foi gravada/.test(x.innerText)); return fx ? { tom: fx.className, texto: fx.innerText.replace(/\s+/g, ' '), itens: [...fx.querySelectorAll('li')].map(li => li.innerText.trim()), botao: [...fx.querySelectorAll('button')].map(b => b.innerText.trim()) } : null; }, LISTA2);
      confere('o aviso do banco aparece em vermelho na janela: "A entrega 1 foi gravada, mas atenção", o atraso em dias e "o empenho ficou todo entregue", com "Entendi"',
        av && /tom-erro/.test(av.tom) && /A entrega 1 foi gravada, mas atenção\./.test(av.texto) && av.itens.length === 1 && /2 dias de atraso/.test(av.itens[0]) && /O empenho 2026NE000102 ficou todo entregue\./.test(av.texto) && av.botao.includes('Entendi'), JSON.stringify(av));
      await clicarBotao(page, 'Entendi', LISTA2); await espera(300);
      confere('"Entendi" dispensa o aviso', await page.evaluate((j) => !/foi gravada/.test(document.querySelector(j).innerText), LISTA2));
      const p2 = chamadas(S, 'entrega')[1].corpo;
      confere('o que foi ao banco: o empenho 102, o dia de hoje e o item 1 com 3 (tudo o que faltava)', p2.p_dados.empenho_id === eid(2) && p2.p_dados.data_entrega === dia(0) && JSON.stringify(p2.p_dados.itens) === JSON.stringify([{ item_id: iid(1), quantidade: '3' }]), JSON.stringify(p2));
      await clicarBotao(page, 'Fechar', `${LISTA2} .acn-modal-rodape`); await espera(400);
      // ── o que a página mostra depois ──
      const k = await kpis(page);
      confere('a página relida: 1 entrega em aberto (só o 101), "nenhuma atrasada" e o número já não fica vermelho', k[1].val === '1' && k[1].sub === 'nenhuma atrasada' && !(await page.evaluate(() => document.querySelectorAll('.acn-ct-painel .acn-kpi')[1].querySelector('.val').classList.contains('acn-txt-erro'))), JSON.stringify(k[1]));
      const l = await linhasDaTabela(page, 'Empenho (NE)');
      const r2 = l.find(x => x.celulas[0].startsWith('2026NE000102')), r1 = l.find(x => x.celulas[0].startsWith('2026NE000101'));
      confere('o 102 agora é "Entregue" (última entrega hoje) e o 101 segue "Parcial", com 2 entregas valendo', r2.celulas[5] === `Entregue última entrega em ${br(dia(0))}` && r2.celulas[8] === 'Abrir Entregas (1) Notas' && r1.celulas[5] === 'Parcial 1 de 2 itens entregues' && r1.celulas[8] === 'Abrir Entregas (2) Notas', JSON.stringify({ r1, r2 }));
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      const it = (await linhasDaTabela(page, 'Nº')).map(x => x.celulas);
      confere('nos itens: o item 1 já entregou tudo ("13", sem "faltam") e o item 3 mostra "50,5 faltam 49,75"', it[0][7] === '13' && it[2][7] === '50,5 faltam 49,75', JSON.stringify(it));
      await clicarAbaDeDentro(page, 'Histórico'); await espera(300);
      const hist = await page.$eval('.acn-ct-painel', e => e.innerText.replace(/\s+/g, ' '));
      confere('o Histórico da ata registra as duas entregas, sem dinheiro', /ZZTESTE registrou a entrega 3 do empenho 2026NE000101 \(1 item\)/.test(hist) && /ZZTESTE registrou a entrega 1 do empenho 2026NE000102 \(1 item\)/.test(hist) && !/R\$/.test(hist), hist.slice(0, 400));
      confere('só duas gravações no total, as duas pela função das entregas', gravadas(gravacoes).length === 2 && gravadas(gravacoes).every(g => /licitacao_entrega_gravar/.test(g.url)), JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearEntregas(S);
    await cenario('E3 Corrigir e cancelar uma entrega: o que abre, o que se recusa, o que vai ao banco, o conflito, o saldo velho (LG030) e o cancelamento com motivo', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      const NE = '2026NE000101', LISTA = JANELA_ENTREGAS(NE), F1 = FORM_ENTREGA(1, NE);
      await abrirEntregas(page, NE);
      await abrirEntregaDaLista(page, NE, 'Entrega 1', F1);
      const f0 = await lerFormDeEntrega(page, F1);
      const dados = [await valorDe(page, 'Dia da entrega *', F1), await valorDe(page, 'Quem recebeu no órgão', F1), await valorDe(page, 'Observação', F1)];
      confere('a entrega 1 abre com o que está gravado: o dia, quem recebeu, a observação e os 4 do item 1 (sem ela, faltariam 4: a sobra é 0)', JSON.stringify(dados) === JSON.stringify([dia(-3), 'Maria (almoxarifado)', 'Primeira leva'])
        && f0.linhas[0].qtd === '4' && f0.linhas[0].c[4] === '0' && f0.linhas[0].c[5] === '4' && f0.linhas[0].c[7] === '0', JSON.stringify({ dados, linhas: f0.linhas }));
      const hist0 = await page.$$eval(`${F1} .acn-ct-historico li`, els => els.map(li => li.innerText.replace(/\s+/g, ' ').trim()));
      const rod0 = (await botoes(page, `${F1} .acn-modal-rodape`)).map(b => b.t);
      confere('o histórico da entrega mostra o registro (quem e o quê) e o rodapé tem "Cancelar esta entrega", "Cancelar" e "Salvar alterações"', hist0.length === 1 && /Fulano registrou a entrega: item 1: 4/.test(hist0[0]) && JSON.stringify(rod0) === JSON.stringify(['Cancelar esta entrega', 'Cancelar', 'Salvar alterações']), JSON.stringify({ hist0, rod0 }));
      await foto(page, 'entrega_aberta');
      await quantidadeEntregue(page, 1, '5', F1); await espera(300);
      await clicarBotao(page, 'Salvar alterações', F1); await espera(300);
      confere('corrigir para 5 (faltam 4 sem esta entrega) é recusado na tela, com a conta do banco', (await faixasVermelhas(page, F1)).some(t => /Passou do que falta entregar do empenho 2026NE000101\. Item 1 \(Carreta reboque para UTV\): você entrega 5 un e faltam 4 un\./.test(t)) && chamadas(S, 'entrega').length === 0);
      await quantidadeEntregue(page, 1, '3', F1);
      await quantidadeEntregue(page, 3, '10', F1);
      await digitar(page, 'Quem recebeu no órgão', 'João', F1);
      await clicarBotao(page, 'Salvar alterações', F1);
      await esperarSumir(page, F1); await espera(500);
      const ch = chamadas(S, 'entrega');
      confere('o que vai ao banco: o código da entrega e o carimbo que a tela leu (a trava de quem mexeu antes), SEM o código do empenho, e as duas linhas',
        ch.length === 1 && ch[0].corpo.p_id === gid(1) && ch[0].corpo.p_atualizado_em === STAMP_G && !('empenho_id' in ch[0].corpo.p_dados) && ch[0].corpo.p_dados.data_entrega === dia(-3) && ch[0].corpo.p_dados.quem_recebeu === 'João'
        && JSON.stringify(ch[0].corpo.p_dados.itens) === JSON.stringify([{ item_id: iid(1), quantidade: '3' }, { item_id: iid(3), quantidade: '10' }]), JSON.stringify(ch));
      confere('o aviso verde diz "Entrega corrigida."', (await toasts(page)).some(t => /Entrega corrigida\./.test(t)), JSON.stringify(await toasts(page)));
      let reg = await linhasDaTabela(page, 'Entrega', LISTA);
      let falta = (await linhasDaTabela(page, 'Nº', LISTA)).map(x => x.celulas);
      confere('a janela das entregas releu: a entrega 1 agora leva "1: 3 un · 3: 10 m", quem recebeu "João", e falta 1 do item 1 e 90,25 do item 3', reg[0].celulas[3] === '1: 3 un · 3: 10 m' && /^João /.test(reg[0].celulas[2])
        && falta[0][4] === '3' && falta[0][5] === '1' && falta[1][4] === '10' && falta[1][5] === '90,25', JSON.stringify({ reg, falta }));
      // salvar sem mudar nada
      await abrirEntregaDaLista(page, NE, 'Entrega 1', F1);
      await clicarBotao(page, 'Salvar alterações', F1);
      await esperarSumir(page, F1); await espera(500);
      confere('salvar sem mudar nada diz "Nada mudou nesta entrega."', (await toasts(page)).some(t => /Nada mudou nesta entrega\./.test(t)) && chamadas(S, 'entrega').length === 2, JSON.stringify(await toasts(page)));
      // outra pessoa mexeu (LG003)
      await abrirEntregaDaLista(page, NE, 'Entrega 1', F1);
      await digitar(page, 'Observação', 'mudei isto', F1);
      S.respostaDaProximaEntrega = { ok: false, codigo: 'LG003', erro: 'Outra pessoa mexeu nesta entrega depois que você abriu. Releia e faça de novo.', reler: true };
      await clicarBotao(page, 'Salvar alterações', F1); await espera(800);
      const r = await page.evaluate((s) => { const fx = document.querySelector(s + ' .acn-faixa.tom-erro'); return { texto: fx ? fx.innerText.replace(/\s+/g, ' ') : '', botoes: fx ? [...fx.querySelectorAll('button')].map(b => b.innerText.trim()) : [] }; }, F1);
      confere('o banco diz que outra pessoa mexeu: a faixa traz a mensagem e o botão "Fechar e ler de novo" (não o de atualizar saldos)', /Outra pessoa mexeu nesta entrega/.test(r.texto) && r.botoes.includes('Fechar e ler de novo') && !r.botoes.includes('Atualizar os saldos'), JSON.stringify(r));
      await clicarBotao(page, 'Fechar e ler de novo', F1); await espera(900);
      confere('"Fechar e ler de novo" fecha o formulário e deixa a janela das entregas aberta, relida', !(await page.$(F1)) && !!(await page.$(LISTA)));
      // saldo velho (LG030): "outra pessoa" entregou no meio tempo
      await clicarBotao(page, 'Registrar entrega', LISTA);
      const FN = FORM_ENTREGA_NOVA(NE);
      await page.waitForSelector(FN, { timeout: 20000 }); await espera(400);
      await quantidadeEntregue(page, 3, '50', FN); await espera(300);
      confere('com a falta de 90,25 na tela, entregar 50 está liberado (sem alerta)', !(await page.evaluate((s) => [...document.querySelectorAll(s + ' tbody tr')].some(t => /alerta/.test(t.className)), FN)));
      S.respostaDaProximaEntrega = { ok: false, codigo: 'LG030', erro: 'Passou do que falta entregar do empenho 2026NE000101. Item 3 (Cabo de aço 6 mm): você entrega 50 m e faltam 20 m.', reler: false };
      S.aoRecusarEntrega = () => S.entregaDeOutraPessoa(1, 3, 70.25, 9, 80);
      await clicarBotao(page, 'Registrar entrega', FN); await espera(900);
      const r2 = await page.evaluate((s) => { const d = document.querySelector(s); const fx = d && d.querySelector('.acn-faixa.tom-erro'); return { aberto: !!d, texto: fx ? fx.innerText.replace(/\s+/g, ' ') : '', botoes: fx ? [...fx.querySelectorAll('button')].map(b => b.innerText.trim()) : [] }; }, FN);
      confere('o banco recusou com a falta de verdade (LG030): a mensagem dele em vermelho, com "Atualizar os saldos" (e não "Fechar e ler de novo")', r2.aberto && /você entrega 50 m e faltam 20 m/.test(r2.texto) && r2.botoes.includes('Atualizar os saldos') && !r2.botoes.includes('Fechar e ler de novo'), JSON.stringify(r2));
      await clicarBotao(page, 'Atualizar os saldos', FN); await espera(1200);
      const d2 = await lerFormDeEntrega(page, FN);
      confere('depois de "Atualizar os saldos": a falta do item 3 virou 20, o "50" digitado continua e a linha mostra "passa 30"', d2 && d2.linhas[1].c[5] === '20' && d2.linhas[1].qtd === '50' && d2.linhas[1].c[7] === 'passa 30', JSON.stringify(d2 && d2.linhas));
      await foto(page, 'entrega_saldo_velho');
      await quantidadeEntregue(page, 3, '20', FN); await espera(300);
      confere('corrigindo para o que falta (20) a linha sai do alerta', !(await page.evaluate((s) => [...document.querySelectorAll(s + ' tbody tr')].some(t => /alerta/.test(t.className)), FN)));
      confere('foi uma só tentativa de gravar a entrega nova (a segunda não aconteceu)', chamadas(S, 'entrega').filter(c => c.corpo.p_id === null).length === 1);
      await clicarBotao(page, 'Cancelar', `${FN} .acn-modal-rodape`); await espera(300);
      // cancelar a entrega 1, com motivo
      await abrirEntregaDaLista(page, NE, 'Entrega 1', F1);
      const stamp = S.entregas.find(g => g.id === gid(1)).atualizado_em;
      await clicarBotao(page, 'Cancelar esta entrega', F1);
      await esperarPergunta(page);
      confere('a pergunta do cancelamento diz o número da entrega e do empenho e que o que ela entregou volta a faltar', /Cancelar a entrega 1 do empenho 2026NE000101\?/.test(await page.$eval('.acn-dialogo', e => e.getAttribute('aria-label'))) && /O que ela tinha entregue volta a faltar/.test(await page.$eval('.acn-dialogo', e => e.innerText)));
      await page.type('.acn-dialogo-campo', 'abc');
      await clicarBotao(page, 'Confirmar', '.acn-dialogo'); await espera(500);
      confere('motivo com menos de 5 letras é recusado na tela e NADA vai ao banco', (await faixasVermelhas(page, F1)).some(t => /Diga o motivo do cancelamento \(5 letras ou mais\)\./.test(t)) && chamadas(S, 'cancelar_entrega').length === 0);
      await clicarBotao(page, 'Cancelar esta entrega', F1);
      await esperarPergunta(page);
      await page.type('.acn-dialogo-campo', 'Lançada por engano');
      await clicarBotao(page, 'Confirmar', '.acn-dialogo');
      await esperarSumir(page, F1); await espera(500);
      const cc = chamadas(S, 'cancelar_entrega');
      confere('o que vai ao banco: o código da entrega, o motivo e o carimbo que a tela leu', cc.length === 1 && cc[0].corpo.p_id === gid(1) && cc[0].corpo.p_motivo === 'Lançada por engano' && cc[0].corpo.p_atualizado_em === stamp, JSON.stringify({ cc, stamp }));
      confere('o aviso verde diz que o que ela tinha entregue voltou a faltar', (await toasts(page)).some(t => /Entrega 1 cancelada: o que ela tinha entregue voltou a faltar\./.test(t)), JSON.stringify(await toasts(page)));
      reg = await linhasDaTabela(page, 'Entrega', LISTA);
      confere('na lista a entrega 1 agora é "Cancelada", com "Ver"', reg.some(x => x.celulas[0] === 'Entrega 1' && x.celulas[4] === 'Cancelada' && x.celulas[5] === 'Ver'), JSON.stringify(reg));
      const FC = FORM_ENTREGA(1, NE, true);
      await abrirEntregaDaLista(page, NE, 'Entrega 1', FC);
      const ro = await page.evaluate((s) => { const d = document.querySelector(s); const controles = [...d.querySelectorAll('input,select,textarea')]; return { todosTravados: controles.every(c => c.matches(':disabled')), n: controles.length, rodape: [...d.querySelectorAll('.acn-modal-rodape button')].map(b => b.innerText.trim()), faixa: (d.querySelector('.acn-faixa.tom-erro') || {}).innerText || '' }; }, FC);
      confere('a entrega cancelada só se lê: todos os campos travados, só o botão "Fechar" e a faixa com o motivo e quem cancelou', ro.todosTravados && ro.n > 3 && JSON.stringify(ro.rodape) === JSON.stringify(['Fechar']) && /Entrega cancelada/.test(ro.faixa) && /por ZZTESTE/.test(ro.faixa) && /Motivo: Lançada por engano\./.test(ro.faixa), JSON.stringify(ro));
      await foto(page, 'entrega_cancelada');
      await clicarBotao(page, 'Fechar', `${FC} .acn-modal-rodape`); await espera(300);
      await clicarBotao(page, 'Fechar', `${LISTA} .acn-modal-rodape`); await espera(400);
      const l = await linhasDaTabela(page, 'Empenho (NE)');
      const e1 = l.find(x => x.celulas[0].startsWith(NE));
      confere('na lista de empenhos o 101 conta só as entregas que valem: a cancelada saiu do número e os dois itens voltaram a faltar', e1.celulas[5] === 'Parcial 0 de 2 itens entregues' && e1.celulas[8] === 'Abrir Entregas (1) Notas', JSON.stringify(e1));
      confere('cinco gravações no total (a correção, a que não mudou nada, o conflito, o saldo velho e o cancelamento), todas pelas funções das entregas', gravadas(gravacoes).length === 5 && gravadas(gravacoes).every(g => /licitacao_entrega_(gravar|cancelar)/.test(g.url)), JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearEntregas(S);
    await cenario('E4 O empenho com entrega não se cancela nem pede menos do que já foi entregue (LE042 e LE043): a tela explica antes e o banco recusa se a janela estava velha', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      // ── A: a página já sabe das entregas do 101 ──
      const NE = '2026NE000101', D = DIALOGO_DO_EMPENHO(NE);
      await abrirEmpenhoDaLista(page, NE);
      const rod = (await botoes(page, `${D} .acn-modal-rodape`)).map(b => b.t);
      confere('o empenho com entrega ativa mostra "Entregas (1)" ao lado de "Cancelar este empenho" (e o atalho "Notas", sem número: nenhuma nota lançada)', JSON.stringify(rod) === JSON.stringify(['Cancelar este empenho', 'Entregas (1)', 'Notas', 'Cancelar', 'Salvar alterações']), JSON.stringify(rod));
      await clicarBotao(page, 'Cancelar este empenho', D); await espera(500);
      const semPergunta = !(await page.$('.acn-dialogo'));
      const f1 = await page.evaluate((s) => { const fx = document.querySelector(s + ' .acn-faixa.tom-erro'); return { texto: fx ? fx.innerText.replace(/\s+/g, ' ') : '', botoes: fx ? [...fx.querySelectorAll('button')].map(b => b.innerText.trim()) : [] }; }, D);
      confere('"Cancelar este empenho" não chega a perguntar o motivo: a faixa vermelha explica (já tem entrega registrada, cancele as entregas primeiro) e oferece "Ver as entregas"; nada vai ao banco',
        semPergunta && /O empenho 2026NE000101 já tem entrega registrada\. Cancele as entregas dele primeiro \(cada uma com o motivo\) e depois cancele o empenho\./.test(f1.texto) && f1.botoes.includes('Ver as entregas') && chamadas(S, 'cancelar').length === 0, JSON.stringify(f1));
      await foto(page, 'empenho_com_entrega');
      await quantidadeDoItem(page, 1, '3', D); await espera(300);
      await clicarBotao(page, 'Salvar alterações', D); await espera(400);
      const f2 = await faixasVermelhas(page, D);
      confere('baixar o item 1 para 3 quando 4 já foram entregues é recusado na tela, com a explicação, e nada vai ao banco', f2.some(t => /O Item 1 \(Carreta reboque para UTV\) já teve 4 un entregues: o empenho não pode pedir menos que isso\. Se a entrega foi lançada por engano, cancele a entrega\./.test(t)) && chamadas(S, 'empenho').length === 0, JSON.stringify(f2));
      await clicarBotao(page, 'Entregas (1)', D); await espera(500);
      await page.waitForSelector('.acn-dialogo', { timeout: 5000 });
      confere('ver as entregas com o que foi digitado ainda não gravado pergunta antes ("se perde")', /O que foi digitado ainda não foi gravado e se perde/.test(await page.$eval('.acn-dialogo', e => e.innerText)));
      // a pergunta fala em "se perde": o sistema a pinta como perigo e o botão diz "Sim, continuar"
      await clicarBotao(page, 'Sim, continuar', '.acn-dialogo'); await espera(700);
      confere('confirmando, a janela do empenho fecha e abre a das entregas dele', !(await page.$(D)) && !!(await page.$(JANELA_ENTREGAS(NE))));
      await clicarBotao(page, 'Fechar', `${JANELA_ENTREGAS(NE)} .acn-modal-rodape`); await espera(300);
      await abrirEmpenhoDaLista(page, NE);
      await clicarBotao(page, 'Cancelar este empenho', D); await espera(400);
      await clicarBotao(page, 'Ver as entregas', D); await espera(700);
      confere('o botão "Ver as entregas" da faixa leva direto à janela das entregas (sem nada digitado, não pergunta)', !(await page.$(D)) && !!(await page.$(JANELA_ENTREGAS(NE))) && !(await page.$('.acn-dialogo')));
      await clicarBotao(page, 'Fechar', `${JANELA_ENTREGAS(NE)} .acn-modal-rodape`); await espera(300);
      // ── B: o 102 não tinha entrega quando a página foi lida; "outra pessoa" registrou uma depois ──
      const NE2 = '2026NE000102', D2 = DIALOGO_DO_EMPENHO(NE2);
      S.entregaDeOutraPessoa(2, 1, 1, 1, 81);   // 1 dos 3 do item 1 do 102
      await abrirEmpenhoDaLista(page, NE2);
      const rod2 = (await botoes(page, `${D2} .acn-modal-rodape`)).map(b => b.t);
      confere('a janela do 102 não sabe da entrega nova: o rodapé diz só "Entregas" (sem número)', JSON.stringify(rod2) === JSON.stringify(['Cancelar este empenho', 'Entregas', 'Notas', 'Cancelar', 'Salvar alterações']), JSON.stringify(rod2));
      await clicarBotao(page, 'Cancelar este empenho', D2);
      await esperarPergunta(page);
      await page.type('.acn-dialogo-campo', 'Pedido repetido pelo órgão');
      await clicarBotao(page, 'Confirmar', '.acn-dialogo'); await espera(900);
      const f3 = await page.evaluate((s) => { const d = document.querySelector(s); const fx = d && d.querySelector('.acn-faixa.tom-erro'); return { aberto: !!d, texto: fx ? fx.innerText.replace(/\s+/g, ' ') : '', botoes: fx ? [...fx.querySelectorAll('button')].map(b => b.innerText.trim()) : [] }; }, D2);
      confere('o banco recusou o cancelamento (LE042): a mensagem dele em vermelho e "Fechar e ler de novo" (a página não sabia da entrega)', f3.aberto && /O empenho 2026NE000102 já tem entrega registrada\./.test(f3.texto) && f3.botoes.includes('Fechar e ler de novo') && chamadas(S, 'cancelar').length === 1, JSON.stringify(f3));
      await clicarBotao(page, 'Fechar e ler de novo', D2); await espera(1000);
      const l2 = await linhasDaTabela(page, 'Empenho (NE)');
      const r102 = l2.find(x => x.celulas[0].startsWith(NE2));
      confere('"Fechar e ler de novo" fecha a janela e a página passa a mostrar a entrega do 102 ("Entregas (1)"; 1 dos 3 entregue, o item ainda falta)', !(await page.$(D2)) && r102.celulas[8] === 'Abrir Entregas (1) Notas' && r102.celulas[5] === 'Atrasada 0 de 1 item entregue · prazo há 2 dias', JSON.stringify(r102));
      // ── C: de novo o 102 (agora com 1 entrega conhecida): "outra pessoa" entregou o resto e a página não sabe ──
      S.entregaDeOutraPessoa(2, 1, 2, 2, 82);   // os outros 2 do item 1: tudo entregue
      await abrirEmpenhoDaLista(page, NE2);
      await quantidadeDoItem(page, 1, '2', D2); await espera(300);
      await clicarBotao(page, 'Salvar alterações', D2); await espera(900);
      const f4 = await page.evaluate((s) => { const d = document.querySelector(s); const fx = d && d.querySelector('.acn-faixa.tom-erro'); return { aberto: !!d, texto: fx ? fx.innerText.replace(/\s+/g, ' ') : '', botoes: fx ? [...fx.querySelectorAll('button')].map(b => b.innerText.trim()) : [] }; }, D2);
      confere('baixar o item 1 do 102 para 2 passa na tela (ela sabia de 1 entregue) mas o banco recusa (LE043: já foram 3): a mensagem dele e "Fechar e ler de novo"', f4.aberto && /O item 1 \(Carreta reboque para UTV\) já teve 3 un entregues: o empenho não pode pedir menos que isso\./.test(f4.texto) && f4.botoes.includes('Fechar e ler de novo') && chamadas(S, 'empenho').length === 1, JSON.stringify(f4));
      await clicarBotao(page, 'Fechar e ler de novo', D2); await espera(1000);
      const l3 = await linhasDaTabela(page, 'Empenho (NE)');
      const r102b = l3.find(x => x.celulas[0].startsWith(NE2));
      confere('depois de reler o 102 aparece todo entregue, com 2 entregas valendo', !(await page.$(D2)) && /^Entregue /.test(r102b.celulas[5]) && r102b.celulas[8] === 'Abrir Entregas (2) Notas', JSON.stringify(r102b));
      confere('o banco de mentira não mudou nada: o 102 segue ativo e pedindo 3; só as duas tentativas recusadas foram ao banco', S.empenhos.find(e => e.id === eid(2)).situacao === 'ativo' && S.empenhos.find(e => e.id === eid(2)).linhas[0].quantidade === 3 && gravadas(gravacoes).length === 2, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearEntregas(S);
    await cenario('E5 As abas de dentro da página têm endereço (?aba=): trocar não cria passo, F5 e link colado abrem a mesma aba, aba que não existe volta ao padrão, "Copiar o link" leva a aba', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page }) => {
      const ativa = async () => (await abasDeDentro(page)).find(a => a.ativa).r;
      const esperarLista = async () => { await page.waitForSelector('.acn-ct-aba', { timeout: 40000 }); await page.waitForFunction(() => !document.querySelector('.acn-ct-aba').innerText.includes('Carregando'), { timeout: 40000 }); await espera(900); };
      await abrirLink(page, '#/licitacoes/contratos-atas'); await esperarLista();
      await clicarBotao(page, 'Ata 001/2026'); await page.waitForSelector('.acn-ct-pagina', { timeout: 20000 }); await esperarPainel(page);
      confere('a página abre na aba padrão e a barra NÃO leva "?aba"', (await hash(page)) === `#/licitacoes/contrato/${ATA}` && (await ativa()) === 'Empenhos e entregas', await hash(page));
      const h0 = await historico(page);
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      confere('trocar para "Itens e saldo" põe "?aba=itens" na barra e NÃO cria passo no histórico', (await hash(page)) === `#/licitacoes/contrato/${ATA}?aba=itens` && (await historico(page)) === h0, `${await hash(page)} h0=${h0} h=${await historico(page)}`);
      await clicarAbaDeDentro(page, 'Histórico'); await espera(300);
      confere('a aba "Histórico" vira "?aba=historico"', (await hash(page)) === `#/licitacoes/contrato/${ATA}?aba=historico`, await hash(page));
      await clicarAbaDeDentro(page, 'Empenhos e entregas'); await espera(300);
      confere('voltar para a aba padrão tira o "?aba" da barra', (await hash(page)) === `#/licitacoes/contrato/${ATA}`, await hash(page));
      // abrir a janela das entregas não mexe no endereço nem no histórico
      const hAntes = await hash(page), nAntes = await historico(page);
      await abrirEntregas(page, '2026NE000101');
      confere('abrir a janela das entregas não muda o endereço nem cria passo', (await hash(page)) === hAntes && (await historico(page)) === nAntes, `${await hash(page)} ${await historico(page)}`);
      await clicarBotao(page, 'Fechar', `${JANELA_ENTREGAS('2026NE000101')} .acn-modal-rodape`); await espera(300);
      // F5
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(300);
      await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForSelector('.acn-ct-pagina', { timeout: 40000 }); await esperarPainel(page);
      confere('F5 em "?aba=itens" reabre a mesma aba', (await ativa()) === 'Itens e saldo' && /\?aba=itens$/.test(await hash(page)), `${await ativa()} ${await hash(page)}`);
      // link colado
      await abrirLink(page, `#/licitacoes/contrato/${CONTRATO}?aba=historico`); await page.waitForSelector('.acn-ct-pagina', { timeout: 40000 }); await esperarPainel(page);
      confere('link colado com "?aba=historico" abre a página do contrato já nessa aba', (await ativa()) === 'Histórico' && /Contrato 45\/2025/.test(await page.$eval('.acn-ct-pagina h2', e => e.innerText)), `${await ativa()}`);
      await abrirLink(page, `#/licitacoes/contrato/${ATA}?aba=zzz`); await page.waitForSelector('.acn-ct-pagina', { timeout: 40000 }); await esperarPainel(page); await espera(700);
      confere('"?aba=zzz" (uma aba que não existe) cai na aba padrão e a barra é corrigida', (await ativa()) === 'Empenhos e entregas' && (await hash(page)) === `#/licitacoes/contrato/${ATA}`, `${await ativa()} ${await hash(page)}`);
      // o Voltar e o Avançar: a aba não é passo
      await abrirLink(page, '#/licitacoes/contratos-atas'); await esperarLista();
      await clicarBotao(page, 'Ata 001/2026'); await page.waitForSelector('.acn-ct-pagina', { timeout: 20000 }); await esperarPainel(page);
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(300);
      await clicarAbaDeDentro(page, 'Histórico'); await espera(300);
      await page.goBack(); await espera(1100);
      confere('Voltar depois de trocar de aba duas vezes volta para a LISTA (a troca de aba não é passo)', !(await page.$('.acn-ct-pagina')) && (await hash(page)) === '#/licitacoes/contratos-atas', await hash(page));
      await page.goForward(); await espera(1400);
      confere('Avançar reabre a página já na aba em que ela estava ("Histórico")', !!(await page.$('.acn-ct-pagina')) && (await ativa()) === 'Histórico' && /\?aba=historico$/.test(await hash(page)), `${await ativa()} ${await hash(page)}`);
      await clicarBotao(page, 'Voltar para Contratos e Atas'); await espera(1000);
      await clicarBotao(page, 'Contrato 45/2025'); await page.waitForSelector('.acn-ct-pagina', { timeout: 20000 }); await esperarPainel(page);
      confere('abrir OUTRA ata ou contrato começa na aba padrão (a aba é da página, não vaza para a seguinte)', (await ativa()) === 'Empenhos e entregas' && (await hash(page)) === `#/licitacoes/contrato/${CONTRATO}`, `${await ativa()} ${await hash(page)}`);
      // "Copiar o link" leva a aba
      await page.evaluate(() => { window.__copiado = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { window.__copiado.push(t); return Promise.resolve(); } } }); sessionStorage.removeItem('__alertas'); });
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(300);
      await page.click('.acn-ct-pagina [aria-label="Copiar o link desta ata ou contrato"]'); await espera(600);
      let copiado = await page.evaluate(() => window.__copiado.slice());
      confere('"Copiar o link" na aba "Itens e saldo" copia o endereço COM "?aba=itens" e avisa', copiado.length === 1 && copiado[0].endsWith(`#/licitacoes/contrato/${CONTRATO}?aba=itens`) && (await lerAlertas(page)).some(t => /Link da ata ou do contrato copiado\./.test(t)), JSON.stringify({ copiado, alertas: await lerAlertas(page) }));
      await clicarAbaDeDentro(page, 'Empenhos e entregas'); await espera(300);
      await page.click('.acn-ct-pagina [aria-label="Copiar o link desta ata ou contrato"]'); await espera(600);
      copiado = await page.evaluate(() => window.__copiado.slice());
      confere('na aba padrão o link copiado é o de sempre, sem "?aba"', copiado.length === 2 && copiado[1].endsWith(`#/licitacoes/contrato/${CONTRATO}`), JSON.stringify(copiado));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearEntregas(S);
    await cenario('E6 Os filtros da lista de Contratos e Atas têm endereço: filtrar não cria passo, F5 e link colado repõem, valor que não existe volta ao padrão e o Voltar da página devolve a lista com o filtro', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page }) => {
      const esperarLista = async () => { await page.waitForSelector('.acn-ct-aba', { timeout: 40000 }); await page.waitForFunction(() => !document.querySelector('.acn-ct-aba').innerText.includes('Carregando'), { timeout: 40000 }); await espera(1300); };
      const nomes = async () => (await page.evaluate(() => [...document.querySelectorAll('.acn-ct-cartao tbody tr')].map(tr => tr.querySelector('button').innerText.trim()))).sort();
      const consulta = async () => Object.fromEntries(new URLSearchParams(((await hash(page)).split('?')[1]) || ''));
      const LISTA = '.acn-ct-aba';
      await abrirLink(page, '#/licitacoes/contratos-atas'); await esperarLista();
      const h0 = await historico(page);
      confere('a lista abre sem filtro e sem "?" na barra, com a ata e o contrato', (await hash(page)) === '#/licitacoes/contratos-atas' && JSON.stringify(await nomes()) === JSON.stringify(['Ata 001/2026', 'Contrato 45/2025']), `${await hash(page)} ${JSON.stringify(await nomes())}`);
      const ce = await chips(page, 'Entrega', LISTA);
      confere('o filtro "Entrega" conta: Todas 2, Com entrega em aberto 2 e Entrega atrasada 1', ce && ce.length === 3 && ce[0].t === 'Todas 2' && ce[1].t === 'Com entrega em aberto 2' && ce[2].t === 'Entrega atrasada 1', JSON.stringify(ce));
      await clicarChip(page, 'Entrega', 'Entrega atrasada 1', LISTA); await espera(500);
      confere('"Entrega atrasada" deixa só a ata, põe "?entrega=atrasadas" na barra e NÃO cria passo no histórico', JSON.stringify(await nomes()) === JSON.stringify(['Ata 001/2026']) && JSON.stringify(await consulta()) === JSON.stringify({ entrega: 'atrasadas' }) && (await historico(page)) === h0, `${await hash(page)} ${JSON.stringify(await nomes())} h0=${h0} h=${await historico(page)}`);
      await escolher(page, 'Empresa', 'Detech', LISTA); await espera(500);
      const c2 = await consulta();
      confere('um segundo filtro entra na mesma barra ("empresa=Detech") e a combinação não deixa nenhuma linha, com a mensagem de lista vazia', c2.entrega === 'atrasadas' && c2.empresa === 'Detech' && (await nomes()).length === 0 && /Nenhuma ata ou contrato com os filtros de agora\./.test(await page.$eval(LISTA, e => e.innerText)), `${await hash(page)}`);
      await escolher(page, 'Empresa', 'ACN', LISTA); await espera(500);
      confere('com "ACN" a ata volta (a barra diz "empresa=ACN")', JSON.stringify(await nomes()) === JSON.stringify(['Ata 001/2026']) && (await consulta()).empresa === 'ACN', `${await hash(page)}`);
      await foto(page, 'lista_filtrada');
      // F5 repõe
      await page.reload({ waitUntil: 'domcontentloaded' }); await esperarLista();
      const ce2 = await chips(page, 'Entrega', LISTA);
      confere('F5 repõe os dois filtros: a ata sozinha, o chip "Entrega atrasada" marcado e o campo Empresa em ACN', JSON.stringify(await nomes()) === JSON.stringify(['Ata 001/2026']) && ce2[2].on && (await valorDe(page, 'Empresa', LISTA)) === 'ACN', `${await hash(page)} ${JSON.stringify(ce2)}`);
      // limpar
      await clicarBotao(page, 'Limpar filtros', LISTA); await espera(500);
      confere('"Limpar filtros" esvazia a barra e mostra de novo a ata e o contrato', (await hash(page)) === '#/licitacoes/contratos-atas' && JSON.stringify(await nomes()) === JSON.stringify(['Ata 001/2026', 'Contrato 45/2025']), `${await hash(page)} ${JSON.stringify(await nomes())}`);
      // link colado, com valores bons e ruins
      await abrirLink(page, '#/licitacoes/contratos-atas?entrega=abertas&situacao=todas&ordem=zzz&vence=zzz'); await esperarLista(); await espera(500);
      const c3 = await consulta();
      const ce3 = await chips(page, 'Entrega', LISTA);
      confere('link colado: os valores bons ficam (entrega e situação) e os que não existem voltam ao padrão, com a barra corrigida', c3.entrega === 'abertas' && c3.situacao === 'todas' && !('ordem' in c3) && !('vence' in c3) && ce3[1].on && (await valorDe(page, 'Situação', LISTA)) === 'todas', `${await hash(page)} ${JSON.stringify(ce3)}`);
      // a visão
      await clicarChip(page, 'Visão', 'A cadastrar', LISTA).catch(() => null);
      const visao = await chips(page, 'Visão', LISTA);
      const rotuloACadastrar = visao && visao[1] && visao[1].t;
      await clicarChip(page, 'Visão', rotuloACadastrar, LISTA); await espera(600);
      confere('a visão "A cadastrar" entra na barra ("visao=a_cadastrar") e sai da lista de instrumentos', (await consulta()).visao === 'a_cadastrar' && !(await page.$(`${LISTA} .acn-ct-filtros`)), `${await hash(page)}`);
      const rotuloCadastrados = (await chips(page, 'Visão', LISTA))[0].t;
      await clicarChip(page, 'Visão', rotuloCadastrados, LISTA); await espera(600);
      confere('"Cadastrados" volta à lista e a barra guarda a escolha ("visao=cadastrados")', (await consulta()).visao === 'cadastrados' && !!(await page.$(`${LISTA} .acn-ct-filtros`)), `${await hash(page)}`);
      // o Voltar da página devolve a lista COM o filtro
      await abrirLink(page, '#/licitacoes/contratos-atas?entrega=atrasadas'); await esperarLista();
      confere('link colado "?entrega=atrasadas" mostra só a ata', JSON.stringify(await nomes()) === JSON.stringify(['Ata 001/2026']), `${await hash(page)} ${JSON.stringify(await nomes())}`);
      await clicarBotao(page, 'Ata 001/2026'); await page.waitForSelector('.acn-ct-pagina', { timeout: 20000 }); await espera(600);
      confere('abrir a página troca o endereço pelo dela (o filtro não vai junto)', (await hash(page)) === `#/licitacoes/contrato/${ATA}`, await hash(page));
      await page.goBack(); await esperarLista();
      confere('Voltar devolve a lista COM o filtro da barra ("?entrega=atrasadas") e só a ata', (await hash(page)) === '#/licitacoes/contratos-atas?entrega=atrasadas' && JSON.stringify(await nomes()) === JSON.stringify(['Ata 001/2026']), `${await hash(page)} ${JSON.stringify(await nomes())}`);
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearAditivos(S);
    await cenario('A1 Histórico, leitura: o alto da página, os números, os filtros, a tabela dos aditivos e a quantidade do edital em "Itens e saldo"', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      const dados = await page.$eval('.acn-ct-dados', e => e.innerText.replace(/\s+/g, ' '));
      confere('o alto da página diz que a ata foi prorrogada (e até quando ia) e resume os aditivos: 2 prorrogações · 2 de quantidade',
        new RegExp(`Vigência até ${br(dia(200))} · prorrogada \\(ia até ${br(dia(-165))}\\)`).test(dados) && /Aditivos 2 prorrogações · 2 de quantidade/.test(dados), dados);
      confere('ao abrir não há faixa de aviso de aditivo (só aparece depois de gravar) nem a de vigência vencida', !(await faixasVermelhas(page, '.acn-ct-pagina')).some(t => /gravado, mas atenção|A vigência acabou/.test(t)));
      await clicarAbaDeDentro(page, 'Histórico'); await espera(500);
      const abas = await abasDeDentro(page);
      confere('a aba "Histórico" está ativa e as cinco abas de dentro continuam lá', abas.length === 5 && abas[4].r === 'Histórico' && abas[4].ativa, JSON.stringify(abas));
      const k = await kpis(page);
      confere('número 1: 4 aditivos ativos (2 prorrogações · 2 de quantidade · 1 cancelado)', k.length === 3 && k[0].rot === 'Aditivos ativos' && k[0].val === '4' && k[0].sub === '2 prorrogações · 2 de quantidade · 1 cancelado', JSON.stringify(k[0]));
      confere('número 2: o fim da vigência de hoje e "prorrogada 2 vezes: ia até …"', k[1].rot === 'Fim da vigência' && k[1].val === br(dia(200)) && k[1].sub === `prorrogada 2 vezes: ia até ${br(dia(-165))}`, JSON.stringify(k[1]));
      confere('número 3: 3 itens com aditivo (só os de quantidade ATIVOS contam: o cancelado já foi desfeito) e "2 aditivos de quantidade em vigor"', k[2].rot === 'Itens com aditivo' && k[2].val === '3' && k[2].sub === '2 aditivos de quantidade em vigor', JSON.stringify(k[2]));
      const cm = await chips(page, 'Mostrar'), ct = await chips(page, 'Tipo');
      confere('filtro "Mostrar": Ativos 4 (marcado), Cancelados 1 e Todos 5', !!cm && JSON.stringify(cm.map(x => x.t)) === JSON.stringify(['Ativos 4', 'Cancelados 1', 'Todos 5']) && cm[0].on && !cm[1].on && !cm[2].on, JSON.stringify(cm));
      confere('filtro "Tipo": Todos (marcado), Prazo 2 e Quantidade 2', !!ct && JSON.stringify(ct.map(x => x.t)) === JSON.stringify(['Todos', 'Prazo 2', 'Quantidade 2']) && ct[0].on, JSON.stringify(ct));
      const cab = await cabecalhos(page, 'Aditivo');
      confere('a tabela tem cabeçalhos de uma palavra (a de celular vira cartões): Aditivo · Tipo · Mudança · Assinado · Registrado · Situação · Ações', JSON.stringify(cab) === JSON.stringify(['Aditivo', 'Tipo', 'Mudança', 'Assinado', 'Registrado', 'Situação', 'Ações']), JSON.stringify(cab));
      const t0 = await linhasDaTabela(page, 'Aditivo');
      confere('os ativos vêm do mais novo para o mais antigo (5, 3, 2, 1): tipo, o que mudou, assinatura, quem registrou, situação e o botão "Abrir"',
        !!t0 && t0.length === 4 && JSON.stringify(t0.map(r => r.celulas[0])) === JSON.stringify(['Aditivo 5', 'Aditivo 3 2º Termo Aditivo', 'Aditivo 2', 'Aditivo 1 1º Termo Aditivo'])
        && t0[0].celulas[1] === 'Prazo' && t0[0].celulas[2] === `Vigência: ${br(dia(35))} → ${br(dia(200))}` && t0[0].celulas[3] === '—'
        && t0[1].celulas[1] === 'Quantidade' && t0[1].celulas[2] === '2 itens: item 2 -1, item 3 +50,5'
        && t0[2].celulas[2] === '1 item: item 1 +5' && t0[2].celulas[3] === br(dia(-60))
        && t0[3].celulas[2] === `Vigência: ${br(dia(-165))} → ${br(dia(35))}` && t0[3].celulas[3] === br(dia(-170))
        && t0.every(r => r.celulas[4] === '22/11/2026 Fulano' && r.celulas[5] === 'Ativo' && r.celulas[6] === 'Abrir'), JSON.stringify(t0));
      confere('a contagem diz "4 aditivos" e o quadro quebra a ata em uma lista e o histórico dela', (await page.$eval('.acn-ct-painel .acn-ct-contagem', e => e.innerText.trim())) === '4 aditivos' && (await page.$$eval('.acn-ct-painel .acn-ct-subtitulo', es => es.map(e => e.innerText.trim()))).join('|') === 'Aditivos da ata|Histórico da ata');
      const bs = await botoes(page, '.acn-ct-painel');
      confere('quem pode editar vê o botão "Registrar aditivo" ligado e o de "Ler os aditivos de novo"', bs.some(b => b.t === 'Registrar aditivo' && !b.off) && (await page.$('.acn-ct-painel [aria-label="Ler os aditivos de novo"]')) !== null, JSON.stringify(bs));
      await foto(page, 'aditivos_historico');
      await clicarChip(page, 'Mostrar', 'Todos 5'); await espera(300);
      const t1 = await linhasDaTabela(page, 'Aditivo');
      const dica = await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-ct-painel tbody tr')].find(x => x.children[0].innerText.trim() === 'Aditivo 4'); const el = tr && tr.children[5].querySelector('[title]'); return el ? el.getAttribute('title') : null; });
      confere('"Todos 5" traz também o cancelado (aditivo 4): linha apagada, selo "Cancelado" com o motivo na dica e o botão "Ver" no lugar de "Abrir"',
        t1.length === 5 && t1[1].celulas[0] === 'Aditivo 4' && /acn-ct-retirado/.test(t1[1].cls) && t1[1].celulas[5] === 'Cancelado' && t1[1].celulas[6] === 'Ver' && dica === 'Lançado na ata errada', JSON.stringify({ t1: t1.map(r => r.celulas), dica }));
      await clicarChip(page, 'Mostrar', 'Cancelados 1'); await espera(300);
      const t2 = await linhasDaTabela(page, 'Aditivo');
      confere('"Cancelados 1" deixa só o aditivo 4, a contagem diz "1 aditivo de 5" e aparece o "Limpar filtros"', t2.length === 1 && t2[0].celulas[0] === 'Aditivo 4' && (await page.$eval('.acn-ct-painel .acn-ct-contagem', e => e.innerText.trim())) === '1 aditivo de 5' && (await botoes(page, '.acn-ct-painel')).some(b => b.t === 'Limpar filtros'), JSON.stringify(t2));
      await clicarChip(page, 'Mostrar', 'Ativos 4'); await clicarChip(page, 'Tipo', 'Prazo 2'); await espera(300);
      const t3 = await linhasDaTabela(page, 'Aditivo');
      confere('"Prazo" deixa as duas prorrogações (5 e 1) e a contagem diz "2 aditivos de 5"', t3.length === 2 && t3[0].celulas[0] === 'Aditivo 5' && t3[1].celulas[0] === 'Aditivo 1 1º Termo Aditivo' && (await page.$eval('.acn-ct-painel .acn-ct-contagem', e => e.innerText.trim())) === '2 aditivos de 5', JSON.stringify(t3));
      await clicarChip(page, 'Tipo', 'Quantidade 2'); await clicarChip(page, 'Mostrar', 'Cancelados 1'); await espera(300);
      const t4 = await linhasDaTabela(page, 'Aditivo');
      confere('"Quantidade" com "Cancelados" deixa o aditivo 4; trocar para "Prazo" nos cancelados não deixa nenhum e a tela diz "Nenhum aditivo com os filtros de agora."', t4.length === 1 && t4[0].celulas[0] === 'Aditivo 4', JSON.stringify(t4));
      await clicarChip(page, 'Tipo', 'Prazo 0'); await espera(300);
      confere('nenhum prazo cancelado: a tela diz "Nenhum aditivo com os filtros de agora." e não confunde com "nenhum aditivo registrado"', /Nenhum aditivo com os filtros de agora\./.test(await page.$eval('.acn-ct-painel', e => e.innerText)) && !/Nenhum aditivo registrado ainda/.test(await page.$eval('.acn-ct-painel', e => e.innerText)));
      await clicarBotao(page, 'Limpar filtros', '.acn-ct-painel'); await espera(300);
      confere('"Limpar filtros" volta aos 4 ativos e o botão some', (await linhasDaTabela(page, 'Aditivo')).length === 4 && !(await botoes(page, '.acn-ct-painel')).some(b => b.t === 'Limpar filtros'));
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(500);
      const it = (await linhasDaTabela(page, 'Nº')).map(r => r.celulas);
      const de = (n) => it.find(c => c[0] === n);
      confere('em "Itens e saldo" a quantidade registrada traz embaixo o que veio do edital e o que os aditivos mudaram (item 1 "edital 5 · aditivos +5", item 2 "edital 6 · aditivos -1", item 3 "edital 200 · aditivos +50,5"); o cancelado não conta',
        !!de('1') && de('1')[3] === '10 edital 5 · aditivos +5' && de('2')[3] === '5 edital 6 · aditivos -1' && de('3')[3] === '250,5 edital 200 · aditivos +50,5' && (!de('4') || de('4')[3] === '3'), JSON.stringify(it));
      confere('o saldo segue a quantidade de agora: item 1 registrada 10, empenhada 7, saldo 3', de('1')[4] === '7' && de('1')[5] === '3', JSON.stringify(de('1')));
      confere('nada foi gravado só por ler', gravadas(gravacoes).length === 0, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearAditivos(S);
    await cenario('A2 Registrar a prorrogação (aditivo de prazo): a sugestão de 12 meses, o que a tela recusa, o aviso de "não prorrogável", o que vai ao banco e a página relida', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      await clicarAbaDeDentro(page, 'Histórico'); await espera(400);
      await clicarBotao(page, 'Registrar aditivo', '.acn-ct-painel');
      await page.waitForSelector(NOVO_ADITIVO, { timeout: 20000 }); await espera(500);
      let j = await lerJanelaDoAditivo(page, NOVO_ADITIVO);
      confere('a janela abre com o foco nela, só o grupo "O que o aditivo muda" (os dados do aditivo esperam o tipo) e o botão "Registrar aditivo" desligado', !!j && j.foco && JSON.stringify(j.legendas) === JSON.stringify(['O que o aditivo muda']) && j.rodape.some(b => b.t === 'Registrar aditivo' && b.off) && j.rodape.some(b => b.t === 'Cancelar' && !b.off), JSON.stringify(j));
      const ch0 = await chips(page, 'Tipo do aditivo', NOVO_ADITIVO);
      confere('os dois tipos são chips e nenhum vem marcado: "Prazo (prorrogação)" e "Quantidade (acréscimo ou supressão)"', !!ch0 && JSON.stringify(ch0.map(x => x.t)) === JSON.stringify(['Prazo (prorrogação)', 'Quantidade (acréscimo ou supressão)']) && ch0.every(x => !x.on), JSON.stringify(ch0));
      await clicarChip(page, 'Tipo do aditivo', 'Prazo (prorrogação)', NOVO_ADITIVO); await espera(400);
      j = await lerJanelaDoAditivo(page, NOVO_ADITIVO);
      confere('escolhido o prazo aparecem "Nova vigência" e "Dados do aditivo"; a janela segue estreita e todo campo tem rótulo', JSON.stringify(j.legendas) === JSON.stringify(['O que o aditivo muda', 'Nova vigência', 'Dados do aditivo']) && !j.larga && j.semLabel === 0
        && ['Fim da vigência de hoje', 'Novo fim da vigência *', 'Identificação (opcional)', 'Data de assinatura', 'Observação'].every(r => j.lab.includes(r)) && j.rodape.some(b => b.t === 'Registrar aditivo' && !b.off), JSON.stringify(j));
      const sHoje = await campo(page, 'Fim da vigência de hoje', NOVO_ADITIVO);
      confere('o fim da vigência de hoje vem escrito e só para leitura', (await page.$eval(sHoje, e => ({ v: e.value, ro: e.readOnly }))).v === br(dia(200)) && (await page.$eval(sHoje, e => e.readOnly)) === true);
      confere('a ata é "não prorrogável": a tela avisa em vermelho e diz que grava mesmo assim', (await faixasVermelhas(page, NOVO_ADITIVO)).some(t => /marcado como NÃO prorrogável/.test(t) && /Isto só avisa: o aditivo grava mesmo assim\./.test(t)), JSON.stringify(await faixasVermelhas(page, NOVO_ADITIVO)));
      const sug = maisMeses(dia(200), 12);
      const texto0 = await page.$eval(NOVO_ADITIVO, e => e.innerText.replace(/\s+/g, ' '));
      confere('ao lado do campo a tela sugere "Mais 12 meses seria …" com o botão "Usar essa data"', texto0.includes(`Mais 12 meses seria ${br(sug)}.`) && (await botoes(page, NOVO_ADITIVO)).some(b => b.t === 'Usar essa data'), texto0.slice(0, 600));
      const salvar = () => clicarBotao(page, 'Registrar aditivo', `${NOVO_ADITIVO} .acn-modal-rodape`);
      const nada = () => chamadas(S, 'aditivo').length === 0 && gravadas(gravacoes).length === 0;
      await salvar(); await espera(400);
      confere('sem a nova data a tela recusa ("Diga até quando vai a nova vigência.") e NADA vai ao banco', (await faixasVermelhas(page, NOVO_ADITIVO)).some(t => /Diga até quando vai a nova vigência\./.test(t)) && nada(), JSON.stringify(await faixasVermelhas(page, NOVO_ADITIVO)));
      await clicarBotao(page, 'Usar essa data', NOVO_ADITIVO); await espera(300);
      const sNova = await campo(page, 'Novo fim da vigência *', NOVO_ADITIVO);
      confere('"Usar essa data" põe a sugestão no campo e a sugestão sai de cena', (await page.$eval(sNova, e => e.value)) === sug && !(await botoes(page, NOVO_ADITIVO)).some(b => b.t === 'Usar essa data'), await page.$eval(sNova, e => e.value));
      await definir(page, sNova, dia(200)); await salvar(); await espera(400);
      confere('uma data que não é depois da vigência de hoje é recusada na tela, dizendo as duas datas', (await faixasVermelhas(page, NOVO_ADITIVO)).some(t => t.includes(`A nova vigência (${br(dia(200))}) tem de ser depois da atual (${br(dia(200))}).`)) && nada(), JSON.stringify(await faixasVermelhas(page, NOVO_ADITIVO)));
      await definir(page, sNova, maisMeses(dia(200), 121)); await salvar(); await espera(400);
      confere('uma data a mais de 10 anos da atual é recusada ("confira o ano")', (await faixasVermelhas(page, NOVO_ADITIVO)).some(t => /está a mais de 10 anos da atual: confira o ano\./.test(t)) && nada(), JSON.stringify(await faixasVermelhas(page, NOVO_ADITIVO)));
      await definir(page, sNova, sug);
      const sData = await campo(page, 'Data de assinatura', NOVO_ADITIVO);
      await definir(page, sData, dia(3)); await salvar(); await espera(400);
      confere('data de assinatura no futuro é recusada ("Confira o dia")', (await faixasVermelhas(page, NOVO_ADITIVO)).some(t => /A data de assinatura do aditivo é no futuro\. Confira o dia\./.test(t)) && nada(), JSON.stringify(await faixasVermelhas(page, NOVO_ADITIVO)));
      await definir(page, sData, dia(-1));
      await digitar(page, 'Identificação (opcional)', '3º Termo Aditivo', NOVO_ADITIVO);
      await digitar(page, 'Observação', 'Prorrogação de teste', NOVO_ADITIVO);
      await foto(page, 'aditivo_prazo');
      await salvar();
      await esperarSumir(page, NOVO_ADITIVO); await espera(300);
      const ch = chamadas(S, 'aditivo');
      confere('o que vai ao banco: aditivo novo (sem código e sem carimbo), a ata, o tipo, os textos e SÓ a vigência nova (nada de itens)', ch.length === 1 && ch[0].corpo.p_id === null && ch[0].corpo.p_atualizado_em === null
        && JSON.stringify(ch[0].corpo.p_dados) === JSON.stringify({ instrumento_id: ATA, tipo: 'prazo', identificacao: '3º Termo Aditivo', data_assinatura: dia(-1), observacao: 'Prorrogação de teste', vigencia_fim_nova: sug }), JSON.stringify(ch));
      confere('uma só gravação, pela função do banco', gravadas(gravacoes).length === 1 && /licitacao_aditivo_gravar/.test(gravadas(gravacoes)[0].url), JSON.stringify(gravadas(gravacoes).map(g => g.url)));
      confere('o aviso verde diz que o aditivo 6 foi registrado', (await toasts(page)).some(t => /Aditivo 6 "3º Termo Aditivo" registrado\./.test(t)), JSON.stringify(await toasts(page)));
      const fp = await faixasVermelhas(page, '.acn-ct-pagina');
      confere('a página mostra o aviso do banco (ata não prorrogável) com o botão "Entendi"', fp.some(t => /Aditivo 6 "3º Termo Aditivo": gravado, mas atenção\./.test(t) && /marcado como NÃO prorrogável; o aditivo foi registrado mesmo assim/.test(t)) && (await botoes(page, '.acn-ct-pagina')).some(b => b.t === 'Entendi'), JSON.stringify(fp));
      await espera(800);
      const k = await kpis(page);
      confere('a página releu: 5 aditivos ativos, 3 prorrogações e o fim da vigência novo (o "ia até" segue o do edital)', k[0].val === '5' && /^3 prorrogações · 2 de quantidade/.test(k[0].sub) && k[1].val === br(sug) && k[1].sub === `prorrogada 3 vezes: ia até ${br(dia(-165))}`, JSON.stringify(k));
      const t = await linhasDaTabela(page, 'Aditivo');
      confere('o aditivo novo está no alto da lista com o que mudou', t.length === 5 && t[0].celulas[0] === 'Aditivo 6 3º Termo Aditivo' && t[0].celulas[1] === 'Prazo' && t[0].celulas[2] === `Vigência: ${br(dia(200))} → ${br(sug)}` && t[0].celulas[3] === br(dia(-1)), JSON.stringify(t[0]));
      const h = await page.$eval('.acn-ct-painel', e => e.innerText.replace(/\s+/g, ' '));
      confere('o histórico da ata registra a prorrogação, sem números de dinheiro', h.includes(`ZZTESTE registrou o aditivo 6 "3º Termo Aditivo" (prazo): a vigência passou de ${br(dia(200))} para ${br(sug)}`) && !/R\$/.test(h), h.slice(-500));
      const dados = await page.$eval('.acn-ct-dados', e => e.innerText.replace(/\s+/g, ' '));
      confere('o alto da página mostra o fim novo e "prorrogada"', dados.includes(`Vigência até ${br(sug)} · prorrogada`), dados.slice(0, 220));
      await clicarBotao(page, 'Entendi', '.acn-ct-pagina'); await espera(300);
      confere('"Entendi" tira o aviso da página', !(await faixasVermelhas(page, '.acn-ct-pagina')).some(x => /gravado, mas atenção/.test(x)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearAditivos(S);
    S.instrumentos.find(i => i.id === CONTRATO).vigencia_fim = dia(-10);   // o contrato venceu há 10 dias e segue "em vigor"
    await cenario('A3 Vigência vencida: a faixa vermelha oferece "Registrar prorrogação", que abre a janela já no prazo; gravada, a faixa some', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, CONTRATO);
      const fx = await faixasVermelhas(page, '.acn-ct-pagina');
      confere('a faixa diz que a vigência acabou e o que fazer (prorrogar ou encerrar)', fx.some(t => t.includes(`A vigência acabou em ${br(dia(-10))} e o instrumento continua "em vigor". Registre a prorrogação (aditivo de prazo) ou encerre.`)), JSON.stringify(fx));
      confere('o selo do alto diz "venceu há 10 dias"', /venceu há 10 dias/.test(await page.$eval('.acn-ct-selos', e => e.innerText)));
      await clicarBotao(page, 'Registrar prorrogação', '.acn-ct-pagina');
      await page.waitForSelector(NOVO_ADITIVO, { timeout: 20000 }); await espera(500);
      const ch = await chips(page, 'Tipo do aditivo', NOVO_ADITIVO);
      confere('a janela abre já com "Prazo (prorrogação)" escolhido, o campo da nova vigência à mostra e o fim de hoje escrito', !!ch && ch[0].on && !ch[1].on && (await valorDe(page, 'Fim da vigência de hoje', NOVO_ADITIVO)) === br(dia(-10)), JSON.stringify(ch));
      const sug = maisMeses(dia(-10), 12);
      await clicarBotao(page, 'Usar essa data', NOVO_ADITIVO); await espera(300);
      confere('"Usar essa data" põe a sugestão (mais 12 meses) no campo', (await valorDe(page, 'Novo fim da vigência *', NOVO_ADITIVO)) === sug, await valorDe(page, 'Novo fim da vigência *', NOVO_ADITIVO));
      await clicarBotao(page, 'Registrar aditivo', `${NOVO_ADITIVO} .acn-modal-rodape`);
      await esperarSumir(page, NOVO_ADITIVO); await espera(900);
      const c = chamadas(S, 'aditivo');
      confere('a gravação leva os textos que ficaram em branco como texto vazio e só a vigência nova', c.length === 1 && c[0].corpo.p_id === null && JSON.stringify(c[0].corpo.p_dados) === JSON.stringify({ instrumento_id: CONTRATO, tipo: 'prazo', identificacao: '', data_assinatura: '', observacao: '', vigencia_fim_nova: sug }), JSON.stringify(c));
      confere('o aviso verde fala do "Aditivo 1" (sem identificação: só o número)', (await toasts(page)).some(t => /Aditivo 1 registrado\./.test(t)), JSON.stringify(await toasts(page)));
      const fp = await faixasVermelhas(page, '.acn-ct-pagina');
      confere('a faixa de vigência vencida some e o selo deixa de dizer "venceu"', !fp.some(t => /A vigência acabou/.test(t)) && !/venceu/.test(await page.$eval('.acn-ct-selos', e => e.innerText)), JSON.stringify(fp));
      confere('o contrato também é "não prorrogável": o aviso do banco vem na página, com o nome do aditivo', fp.some(t => /Aditivo 1: gravado, mas atenção\./.test(t) && /NÃO prorrogável/.test(t)), JSON.stringify(fp));
      const dados = await page.$eval('.acn-ct-dados', e => e.innerText.replace(/\s+/g, ' '));
      confere('o alto da página mostra o fim novo, o fim de antes e o resumo "1 prorrogação"', dados.includes(`Vigência até ${br(sug)} · prorrogada (ia até ${br(dia(-10))})`) && /Aditivos 1 prorrogação(?! ·)/.test(dados), dados.slice(0, 260));
      await clicarAbaDeDentro(page, 'Histórico'); await espera(400);
      const t = await linhasDaTabela(page, 'Aditivo');
      confere('a aba Histórico do contrato lista o aditivo 1 com "Vigência: antes → depois" e as frases dizem "do contrato"', t.length === 1 && t[0].celulas[0] === 'Aditivo 1' && t[0].celulas[2] === `Vigência: ${br(dia(-10))} → ${br(sug)}` && /Aditivos do contrato/.test(await page.$eval('.acn-ct-painel', e => e.innerText)), JSON.stringify(t));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearAditivos(S);
    await cenario('A4 Registrar aditivo de quantidade: a prévia ao vivo, o que a tela recusa, o aviso de acréscimo em ata, o que vai ao banco e a quantidade nova em "Itens e saldo"', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      await clicarAbaDeDentro(page, 'Histórico'); await espera(400);
      await clicarBotao(page, 'Registrar aditivo', '.acn-ct-painel');
      await page.waitForSelector(NOVO_ADITIVO, { timeout: 20000 }); await espera(500);
      await clicarChip(page, 'Tipo do aditivo', 'Quantidade (acréscimo ou supressão)', NOVO_ADITIVO); await espera(500);
      const j = await lerJanelaDoAditivo(page, NOVO_ADITIVO);
      confere('escolhida a quantidade a janela fica larga, com a tabela dos itens (cabeçalhos de uma palavra) e todo campo com rótulo', !!j && j.larga && JSON.stringify(j.th) === JSON.stringify(['Nº', 'Descrição', 'Un', 'Registrada', 'Empenhada', 'Alteração', 'Quantidade', 'Depois']) && j.semLabel === 0 && j.legendas.includes('O que o aditivo faz com cada item'), JSON.stringify(j));
      let l = await linhasDoAditivoNovo(page);
      confere('3 linhas (o item 4, retirado, não recebe aditivo) com a quantidade registrada e a empenhada de agora; "Acrescentar" em todas, nada digitado e "—" na coluna do que sobra',
        !!l && l.length === 3 && l[0].c.slice(0, 5).join('|') === '1|Carreta reboque para UTV|un|10|7' && l[1].c.slice(0, 5).join('|') === '2|Kit de peças de reposição|cj|5|0' && l[2].c.slice(0, 5).join('|') === '3|Cabo de aço 6 mm|m|250,5|100,25'
        && l.every(x => x.sentido === 'acrescimo' && x.qtd === '' && x.c[7] === '—'), JSON.stringify(l));
      const salvar = () => clicarBotao(page, 'Registrar aditivo', `${NOVO_ADITIVO} .acn-modal-rodape`);
      const nada = () => chamadas(S, 'aditivo').length === 0 && gravadas(gravacoes).length === 0;
      // a faixa de erro da gravação mora no alto do corpo da janela e fica lá até a próxima tentativa; os problemas e os avisos de ao vivo moram dentro do grupo dos itens: são coisas diferentes e o teste as separa
      const faixas = () => page.evaluate((s) => [...document.querySelector(s).querySelectorAll('.acn-modal-corpo > .acn-faixa.tom-erro')].map(f => f.innerText.replace(/\s+/g, ' ').trim()), NOVO_ADITIVO);
      const aoVivo = () => page.evaluate((s) => [...document.querySelector(s).querySelectorAll('fieldset .acn-faixa.tom-erro')].map(f => f.innerText.replace(/\s+/g, ' ').trim()), NOVO_ADITIVO);
      await salvar(); await espera(400);
      confere('sem nenhuma quantidade a tela recusa ("Escolha ao menos um item…") e nada vai ao banco', (await faixas()).some(t => /Escolha ao menos um item e diga quanto acrescentar ou suprimir\./.test(t)) && nada(), JSON.stringify(await faixas()));
      await quantidadeDoItem(page, 1, '0', NOVO_ADITIVO); await espera(300);
      l = await linhasDoAditivoNovo(page);
      confere('quantidade 0 deixa a linha em alerta ("número inválido", campo marcado como inválido)', l[0].invalido === 'true' && /acn-linha-alerta/.test(l[0].cls) && /número inválido/.test(l[0].c[7]), JSON.stringify(l[0]));
      await salvar(); await espera(400);
      confere('e a gravação é recusada com a frase do item ("não pode ser zero"), sem ir ao banco', (await faixas()).some(t => /Diga quanto acrescentar ou suprimir do Item 1 \(Carreta reboque para UTV\) \(não pode ser zero\)\./.test(t)) && nada(), JSON.stringify(await faixas()));
      // "Só os que estou alterando": a linha digitada (mesmo a inválida) conta
      const marca = `${NOVO_ADITIVO} .acn-ct-marca`;
      confere('a caixa "Só os que estou alterando" conta 1 (a linha com o 0 digitado)', /Só os que estou alterando \(1\)/.test(await page.$eval(marca, e => e.innerText)), await page.$eval(marca, e => e.innerText));
      await page.click(`${marca} input`); await espera(300);
      l = await linhasDoAditivoNovo(page);
      confere('marcada, a tabela mostra só o item 1', l.length === 1 && l[0].c[0] === '1', JSON.stringify(l));
      await page.click(`${marca} input`); await espera(300);
      confere('desmarcada, voltam as 3 linhas', (await linhasDoAditivoNovo(page)).length === 3);
      // a supressão que deixa o item abaixo do que já foi empenhado (7)
      await page.select(`${NOVO_ADITIVO} select[aria-label="Acrescentar ou suprimir o item 1"]`, 'supressao');
      await quantidadeDoItem(page, 1, '4', NOVO_ADITIVO); await espera(300);
      l = await linhasDoAditivoNovo(page);
      confere('suprimir 4 do item 1 (10 → 6, mas 7 já estão empenhados): a linha fica em alerta, "Depois" mostra 6 e a faixa explica ao vivo', l[0].sentido === 'supressao' && /acn-linha-alerta/.test(l[0].cls) && l[0].invalido === 'true' && l[0].c[7] === '6'
        && (await aoVivo()).some(t => t.includes('O Item 1 (Carreta reboque para UTV) já tem 7 un empenhadas: a supressão não pode deixar a quantidade registrada abaixo disso.')), JSON.stringify({ l0: l[0], f: await aoVivo() }));
      await salvar(); await espera(400);
      confere('gravar assim é recusado na tela, com a frase do banco (LA035) e sem ir ao banco', (await faixas()).some(t => t.includes('O Item 1 (Carreta reboque para UTV) já tem 7 un empenhadas, então a supressão não pode deixar a quantidade registrada abaixo disso.')) && nada(), JSON.stringify(await faixas()));
      // a busca
      await digitar(page, 'Procurar item', 'cabo', NOVO_ADITIVO); await espera(300);
      l = await linhasDoAditivoNovo(page);
      confere('procurar "cabo" deixa só o item 3 (e o que foi digitado no item 1 continua guardado)', l.length === 1 && l[0].c[0] === '3', JSON.stringify(l));
      await digitar(page, 'Procurar item', '', NOVO_ADITIVO); await espera(300);
      confere('apagada a busca, voltam as 3 linhas com o item 1 ainda em "Suprimir 4"', (await linhasDoAditivoNovo(page)).length === 3 && (await linhasDoAditivoNovo(page))[0].qtd === '4');
      // acertando: item 1 suprime 3 (fica com 7, igual ao empenhado: vale); item 2 suprime tudo (zera); depois suprime 1; item 3 acrescenta 10
      await quantidadeDoItem(page, 1, '3', NOVO_ADITIVO);
      await page.select(`${NOVO_ADITIVO} select[aria-label="Acrescentar ou suprimir o item 2"]`, 'supressao');
      await quantidadeDoItem(page, 2, '5', NOVO_ADITIVO); await espera(300);
      confere('suprimir tudo do item 2 (5 → 0) é recusado ao vivo: "ficaria com quantidade zero ou negativa"; o item 1 em 7 (igual ao empenhado) já não é problema',
        (await aoVivo()).some(t => t.includes('O Item 2 (Kit de peças de reposição) ficaria com quantidade zero ou negativa.')) && !(await aoVivo()).some(t => /O Item 1 \(/.test(t)), JSON.stringify(await aoVivo()));
      await quantidadeDoItem(page, 2, '1', NOVO_ADITIVO);
      await quantidadeDoItem(page, 3, '10', NOVO_ADITIVO); await espera(300);
      l = await linhasDoAditivoNovo(page);
      confere('a prévia mostra o que sobra: item 1 → 7, item 2 → 4 e item 3 → 260,5; nenhuma linha em alerta', l.map(x => x.c[7]).join('|') === '7|4|260,5' && l.every(x => !/acn-linha-alerta/.test(x.cls) && !x.invalido), JSON.stringify(l));
      const fv = await aoVivo();
      confere('como é ata de registro de preços e há acréscimo, a tela avisa em vermelho que o acréscimo costuma ser vedado e que grava mesmo assim; sem problema de quantidade', fv.some(t => /Numa ata de registro de preços o acréscimo de quantidade costuma ser vedado/.test(t) && /Isto só avisa: o aditivo grava mesmo assim\./.test(t)) && !fv.some(t => /ficaria com quantidade zero|já tem .* empenhadas/.test(t)), JSON.stringify(fv));
      await digitar(page, 'Identificação (opcional)', 'Ajuste de quantidades', NOVO_ADITIVO);
      await definir(page, await campo(page, 'Data de assinatura', NOVO_ADITIVO), dia(-2));
      await foto(page, 'aditivo_quantidade');
      await salvar();
      await esperarSumir(page, NOVO_ADITIVO); await espera(300);
      const ch = chamadas(S, 'aditivo');
      confere('o que vai ao banco: o aditivo novo, a ata e SÓ as 3 linhas digitadas, com o sinal na variação ("-3", "-1", "10") e o carimbo que a tela leu de cada item',
        ch.length === 1 && ch[0].corpo.p_id === null && ch[0].corpo.p_atualizado_em === null && JSON.stringify(ch[0].corpo.p_dados) === JSON.stringify({
          instrumento_id: ATA, tipo: 'quantidade', identificacao: 'Ajuste de quantidades', data_assinatura: dia(-2), observacao: '',
          itens: [{ item_id: iid(1), variacao: '-3', item_atualizado_em: STAMP0 }, { item_id: iid(2), variacao: '-1', item_atualizado_em: STAMP0 }, { item_id: iid(3), variacao: '10', item_atualizado_em: STAMP0 }],
        }), JSON.stringify(ch));
      confere('uma só gravação, pela função do banco', gravadas(gravacoes).length === 1 && /licitacao_aditivo_gravar/.test(gravadas(gravacoes)[0].url), JSON.stringify(gravadas(gravacoes).map(g => g.url)));
      confere('o aviso verde diz que o aditivo 6 foi registrado', (await toasts(page)).some(t => /Aditivo 6 "Ajuste de quantidades" registrado\./.test(t)), JSON.stringify(await toasts(page)));
      const fp = await faixasVermelhas(page, '.acn-ct-pagina');
      confere('a página mostra o aviso que o banco devolveu (acréscimo em ata) com o botão "Entendi"', fp.some(t => /Aditivo 6 "Ajuste de quantidades": gravado, mas atenção\./.test(t) && /Ele foi registrado\./.test(t)) && (await botoes(page, '.acn-ct-pagina')).some(b => b.t === 'Entendi'), JSON.stringify(fp));
      await espera(800);
      const t = await linhasDaTabela(page, 'Aditivo');
      confere('o aditivo novo está no alto da lista: "3 itens: item 1 -3, item 2 -1, item 3 +10"', t.length === 5 && t[0].celulas[0] === 'Aditivo 6 Ajuste de quantidades' && t[0].celulas[1] === 'Quantidade' && t[0].celulas[2] === '3 itens: item 1 -3, item 2 -1, item 3 +10' && t[0].celulas[3] === br(dia(-2)), JSON.stringify(t[0]));
      const k = await kpis(page);
      confere('os números: 5 ativos (2 prorrogações · 3 de quantidade · 1 cancelado) e 3 itens com aditivo (3 aditivos de quantidade em vigor)', k[0].val === '5' && k[0].sub === '2 prorrogações · 3 de quantidade · 1 cancelado' && k[2].val === '3' && k[2].sub === '3 aditivos de quantidade em vigor', JSON.stringify(k));
      const h = await page.$eval('.acn-ct-painel', e => e.innerText.replace(/\s+/g, ' '));
      confere('o histórico da ata diz o que mudou, com a quantidade de antes e a de depois, sem dinheiro', h.includes('ZZTESTE registrou o aditivo 6 "Ajuste de quantidades" (quantidade): item 1: -3 un (10 → 7); item 2: -1 cj (5 → 4); item 3: +10 m (250,5 → 260,5)') && !/R\$/.test(h), h.slice(-500));
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(500);
      const it = (await linhasDaTabela(page, 'Nº')).map(r => r.celulas);
      const de = (n) => it.find(c => c[0] === n);
      confere('em "Itens e saldo" a quantidade é a nova e a frase soma todos os aditivos ativos: item 1 "7 · edital 5 · aditivos +2", item 2 "4 · edital 6 · aditivos -2", item 3 "260,5 · edital 200 · aditivos +60,5"',
        de('1')[3] === '7 edital 5 · aditivos +2' && de('2')[3] === '4 edital 6 · aditivos -2' && de('3')[3] === '260,5 edital 200 · aditivos +60,5', JSON.stringify(it));
      confere('o saldo novo: o item 1 (registrada 7, empenhada 7) fica esgotado; o item 3 tem saldo 160,25 (260,5 − 100,25)', /^0\b/.test(de('1')[5]) && de('1')[5].includes('Esgotado') && de('3')[5] === '160,25', JSON.stringify({ i1: de('1'), i3: de('3') }));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearAditivos(S);
    await cenario('A5 Ver, corrigir os textos e cancelar um aditivo de quantidade: o que a janela mostra, a trava do empenho, o motivo, o que vai ao banco e o efeito desfeito', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      const linhasDe = (sel) => page.evaluate((s) => [...document.querySelector(s).querySelectorAll('tbody tr')].map(tr => [...tr.children].map(td => td.innerText.replace(/\s+/g, ' ').trim())), sel);
      const rodapeDe = (sel) => page.evaluate((s) => { const b = [...document.querySelector(s).querySelectorAll('.acn-modal-rodape button')].find(x => x.innerText.trim() === 'Cancelar este aditivo'); return b ? { off: b.disabled, title: b.getAttribute('title') || '' } : null; }, sel);
      const ajudaDe = (sel) => page.evaluate((s) => [...document.querySelector(s).querySelectorAll('.acn-ajuda')].map(a => a.innerText.replace(/\s+/g, ' ')).join(' | '), sel);
      const historicoDe = (sel) => page.$$eval(`${sel} .acn-ct-historico li`, els => els.map(li => li.innerText.replace(/\s+/g, ' ').trim()));
      await abrirPagina(page, ATA);
      await clicarAbaDeDentro(page, 'Histórico'); await espera(400);
      // ── o aditivo 2 (item 1 +5): não se cancela, porque o item 1 ficaria com 5 e já tem 7 empenhadas ──
      const J2 = JANELA_DO_ADITIVO('Aditivo 2');
      await abrirAditivoDaLista(page, 2, J2);
      const j2 = await lerJanelaDoAditivo(page, J2);
      confere('abre com o foco nela, "O que o aditivo fez" (Antes · Variação · Depois), os dados e o histórico dele; a janela é larga (tem tabela) e não tem o grupo de escolher o tipo', !!j2 && j2.foco && j2.semLabel === 0 && JSON.stringify(j2.legendas) === JSON.stringify(['O que o aditivo fez', 'Dados do aditivo', 'Histórico do aditivo']) && JSON.stringify(j2.th) === JSON.stringify(['Nº', 'Descrição', 'Un', 'Antes', 'Variação', 'Depois']) && j2.larga, JSON.stringify(j2));
      confere('a tabela diz o que o aditivo fez: item 1 de 5 para 10 (+5)', JSON.stringify(await linhasDe(J2)) === JSON.stringify([['1', 'Carreta reboque para UTV', 'un', '5', '+5', '10']]), JSON.stringify(await linhasDe(J2)));
      const b2 = await rodapeDe(J2), a2 = await ajudaDe(J2);
      confere('"Cancelar este aditivo" fica desligado e diz por quê (o item 1 ficaria abaixo do que já foi empenhado), na dica do botão e no texto da janela',
        !!b2 && b2.off && b2.title.includes('O Item 1 (Carreta reboque para UTV) já tem 7 un empenhadas, então cancelar este acréscimo deixaria a quantidade registrada abaixo disso. Cancele antes o empenho que passa do que sobraria.') && a2.includes('Este aditivo não pode ser cancelado agora: O Item 1'), JSON.stringify({ b2, a2 }));
      confere('os textos vêm preenchidos (data de assinatura; identificação e observação vazias) e o histórico do aditivo diz quem o registrou', (await valorDe(page, 'Data de assinatura', J2)) === dia(-60) && (await valorDe(page, 'Identificação (opcional)', J2)) === '' && (await valorDe(page, 'Observação', J2)) === '' && (await historicoDe(J2)).length === 1 && /Fulano registrou o aditivo$/.test((await historicoDe(J2))[0]), JSON.stringify(await historicoDe(J2)));
      await clicarBotao(page, 'Cancelar', `${J2} .acn-modal-rodape`); await espera(300);
      confere('"Cancelar" (fechar) sem ter mudado nada fecha sem perguntar e sem gravar', !(await page.$(J2)) && !(await page.$('.acn-dialogo')) && gravadas(gravacoes).length === 0);
      // ── o aditivo 3: corrigir a observação ──
      const T3 = 'Aditivo 3 "2º Termo Aditivo"', J3 = JANELA_DO_ADITIVO(T3);
      await abrirAditivoDaLista(page, 3, J3);
      confere('o aditivo 3 mostra os dois itens (item 2 de 6 para 5; item 3 de 200 para 250,5) e o cancelar está LIGADO, com a dica de que nada se apaga',
        JSON.stringify(await linhasDe(J3)) === JSON.stringify([['2', 'Kit de peças de reposição', 'cj', '6', '-1', '5'], ['3', 'Cabo de aço 6 mm', 'm', '200', '+50,5', '250,5']]) && (await rodapeDe(J3)).off === false && (await ajudaDe(J3)).includes('Cancelar desfaz o efeito do aditivo e guarda o motivo; nada se apaga.'), JSON.stringify({ l: await linhasDe(J3), b: await rodapeDe(J3) }));
      confere('identificação e observação vêm preenchidas', (await valorDe(page, 'Identificação (opcional)', J3)) === '2º Termo Aditivo' && (await valorDe(page, 'Observação', J3)) === 'Ajuste do kit e do cabo');
      await digitar(page, 'Observação', 'Ajuste do kit e do cabo (corrigido)', J3);
      await foto(page, 'aditivo_aberto');
      await clicarBotao(page, 'Salvar alterações', `${J3} .acn-modal-rodape`);
      await esperarSumir(page, J3); await espera(300);
      const e1 = chamadas(S, 'aditivo');
      confere('a correção vai pelo código do aditivo, com o carimbo que a tela leu, e SÓ os três textos (nada de itens nem de vigência)', e1.length === 1 && e1[0].corpo.p_id === aid(3) && e1[0].corpo.p_atualizado_em === STAMP_A
        && JSON.stringify(e1[0].corpo.p_dados) === JSON.stringify({ identificacao: '2º Termo Aditivo', data_assinatura: '', observacao: 'Ajuste do kit e do cabo (corrigido)' }), JSON.stringify(e1));
      confere('o aviso verde diz "corrigido" e foi uma só gravação, pela função do banco', (await toasts(page)).some(t => /Aditivo 3 "2º Termo Aditivo" corrigido\./.test(t)) && gravadas(gravacoes).length === 1 && /licitacao_aditivo_gravar/.test(gravadas(gravacoes)[0].url), JSON.stringify({ t: await toasts(page), g: gravadas(gravacoes).map(g => g.url) }));
      await espera(900);
      await abrirAditivoDaLista(page, 3, J3);
      const h3 = await historicoDe(J3);
      confere('reaberto: a observação nova está lá e o histórico do aditivo tem duas linhas, a nova primeiro ("alterou: observação")', (await valorDe(page, 'Observação', J3)) === 'Ajuste do kit e do cabo (corrigido)' && h3.length === 2 && /ZZTESTE alterou: observação$/.test(h3[0]) && /Fulano registrou o aditivo$/.test(h3[1]), JSON.stringify(h3));
      await clicarBotao(page, 'Salvar alterações', `${J3} .acn-modal-rodape`);
      await esperarSumir(page, J3); await espera(300);
      confere('salvar sem mudar nada vai ao banco, que responde "sem mudança", e o aviso diz "Nada mudou neste aditivo."', chamadas(S, 'aditivo').length === 2 && (await toasts(page)).some(t => /Nada mudou neste aditivo\./.test(t)) && S.aditivos.find(a => a.id === aid(3)).historico.length === 2, JSON.stringify(await toasts(page)));
      // ── cancelar o aditivo 3 ──
      await espera(700);
      await abrirAditivoDaLista(page, 3, J3);
      await clicarBotao(page, 'Cancelar este aditivo', J3);
      await esperarPergunta(page);
      const pergunta = await page.$eval('.acn-dialogo', e => e.innerText.replace(/\s+/g, ' '));
      confere('a pergunta do cancelamento diz o nome do aditivo, que as quantidades voltam e que a linha fica guardada com o motivo', pergunta.includes('Cancelar o Aditivo 3 "2º Termo Aditivo"?') && pergunta.includes('As quantidades dos itens voltam ao que eram antes dele e a linha continua guardada, com o motivo.'), pergunta);
      await page.type('.acn-dialogo-campo', 'abc');
      await clicarBotao(page, 'Confirmar', '.acn-dialogo'); await espera(500);
      confere('motivo com menos de 5 letras é recusado na tela e NADA vai ao banco', (await faixasVermelhas(page, J3)).some(t => /Diga o motivo do cancelamento \(5 letras ou mais\)\./.test(t)) && chamadas(S, 'cancelar_aditivo').length === 0, JSON.stringify(await faixasVermelhas(page, J3)));
      await clicarBotao(page, 'Cancelar este aditivo', J3);
      await esperarPergunta(page);
      await page.type('.acn-dialogo-campo', 'Lançado na ata errada');
      const carimboAntes = S.aditivos.find(a => a.id === aid(3)).atualizado_em;
      await clicarBotao(page, 'Confirmar', '.acn-dialogo');
      await esperarSumir(page, J3); await espera(300);
      const cc = chamadas(S, 'cancelar_aditivo');
      confere('o que vai ao banco: o código, o motivo e o carimbo que a tela leu (o da última correção, não o do começo)', cc.length === 1 && cc[0].corpo.p_id === aid(3) && cc[0].corpo.p_motivo === 'Lançado na ata errada' && cc[0].corpo.p_atualizado_em === carimboAntes && carimboAntes !== STAMP_A, JSON.stringify(cc));
      confere('o aviso verde diz que as quantidades voltaram', (await toasts(page)).some(t => /Aditivo 3 "2º Termo Aditivo" cancelado: as quantidades voltaram\./.test(t)), JSON.stringify(await toasts(page)));
      await espera(900);
      const k = await kpis(page);
      confere('a página releu: 3 ativos (2 prorrogações · 1 de quantidade · 2 cancelados) e só o item 1 com aditivo', k[0].val === '3' && k[0].sub === '2 prorrogações · 1 de quantidade · 2 cancelados' && k[2].val === '1' && k[2].sub === '1 aditivo de quantidade em vigor', JSON.stringify(k));
      confere('os ativos agora são 5, 2 e 1', JSON.stringify((await linhasDaTabela(page, 'Aditivo')).map(r => r.celulas[0].split(' ').slice(0, 2).join(' '))) === JSON.stringify(['Aditivo 5', 'Aditivo 2', 'Aditivo 1']));
      await clicarChip(page, 'Mostrar', 'Cancelados 2'); await espera(300);
      const JC = JANELA_DO_ADITIVO(T3 + ' · cancelado');
      await abrirAditivoDaLista(page, 3, JC);
      const jc = await lerJanelaDoAditivo(page, JC);
      const faixaC = (await faixasVermelhas(page, JC))[0] || '';
      confere('o cancelado só se lê: faixa vermelha com quem cancelou e o motivo, todos os campos travados e só o botão "Fechar"', !!jc && /Aditivo cancelado em .* por ZZTESTE\. Motivo: Lançado na ata errada\./.test(faixaC) && jc.todosTravados && JSON.stringify(jc.rodape.map(b => b.t)) === JSON.stringify(['Fechar']), JSON.stringify({ faixaC, jc }));
      confere('e a tabela dele segue mostrando o que o aditivo tinha feito', JSON.stringify(await linhasDe(JC)) === JSON.stringify([['2', 'Kit de peças de reposição', 'cj', '6', '-1', '5'], ['3', 'Cabo de aço 6 mm', 'm', '200', '+50,5', '250,5']]), JSON.stringify(await linhasDe(JC)));
      await foto(page, 'aditivo_cancelado');
      await clicarBotao(page, 'Fechar', `${JC} .acn-modal-rodape`); await espera(300);
      confere('"Fechar" fecha sem perguntar e sem gravar nada além do que já foi gravado (a correção, o "sem mudança" e o cancelamento: 3 gravações)', !(await page.$(JC)) && gravadas(gravacoes).length === 3, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
      const h = await page.$eval('.acn-ct-painel', e => e.innerText.replace(/\s+/g, ' '));
      confere('o histórico da ata registra a correção e o cancelamento (com o que as quantidades fizeram na volta), sem dinheiro', h.includes('ZZTESTE editou o aditivo 3: observação') && h.includes('ZZTESTE cancelou o aditivo 3 "2º Termo Aditivo" (quantidade; Lançado na ata errada): item 2: +1 cj (5 → 6); item 3: -50,5 m (250,5 → 200)') && !/R\$/.test(h), h.slice(-600));
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(500);
      const it = (await linhasDaTabela(page, 'Nº')).map(r => r.celulas);
      const de = (n) => it.find(c => c[0] === n);
      confere('em "Itens e saldo" as quantidades voltaram (item 2: 6; item 3: 200) e a frase dos aditivos saiu desses itens; o item 1 segue com a do aditivo 2', de('2')[3] === '6' && de('3')[3] === '200' && de('1')[3] === '10 edital 5 · aditivos +5', JSON.stringify(it));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearAditivos(S);
    await cenario('A6 Cancelar a prorrogação: só a mais nova se cancela; a vigência volta e a mais antiga passa a poder ser cancelada; sem prorrogação volta a faixa de vigência vencida', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      const rodapeDe = (sel) => page.evaluate((s) => { const b = [...document.querySelector(s).querySelectorAll('.acn-modal-rodape button')].find(x => x.innerText.trim() === 'Cancelar este aditivo'); return b ? { off: b.disabled, title: b.getAttribute('title') || '' } : null; }, sel);
      const ajudaDe = (sel) => page.evaluate((s) => [...document.querySelector(s).querySelectorAll('.acn-ajuda')].map(a => a.innerText.replace(/\s+/g, ' ')).join(' | '), sel);
      const cancelar = async (janela, motivo) => {
        await clicarBotao(page, 'Cancelar este aditivo', janela);
        await esperarPergunta(page);
        await page.type('.acn-dialogo-campo', motivo);
        await clicarBotao(page, 'Confirmar', '.acn-dialogo');
        await esperarSumir(page, janela); await espera(900);
      };
      await abrirPagina(page, ATA);
      await clicarAbaDeDentro(page, 'Histórico'); await espera(400);
      const J1 = JANELA_DO_ADITIVO('Aditivo 1 "1º Termo Aditivo"');
      await abrirAditivoDaLista(page, 1, J1);
      const corpo1 = await page.$eval(J1, e => e.innerText.replace(/\s+/g, ' '));
      confere('o aditivo 1 mostra "Fim da vigência: antes → depois" (sem tabela de itens) e os textos vêm preenchidos', corpo1.includes(`Fim da vigência: ${br(dia(-165))} → ${br(dia(35))}`) && (await valorDe(page, 'Observação', J1)) === 'Prorrogação por 12 meses' && (await valorDe(page, 'Data de assinatura', J1)) === dia(-170) && !(await page.$(`${J1} table`)), corpo1.slice(0, 300));
      const b1 = await rodapeDe(J1), a1 = await ajudaDe(J1);
      confere('o cancelar do aditivo 1 fica desligado: há um aditivo de prazo mais novo (o 5)', !!b1 && b1.off && b1.title === 'Há um aditivo de prazo mais novo (o aditivo 5) que parte da vigência deste. Cancele primeiro o mais novo.' && a1.includes('Este aditivo não pode ser cancelado agora: Há um aditivo de prazo mais novo (o aditivo 5)'), JSON.stringify({ b1, a1 }));
      await clicarBotao(page, 'Cancelar', `${J1} .acn-modal-rodape`); await espera(300);
      // ── o 5 (o mais novo) se cancela ──
      const J5 = JANELA_DO_ADITIVO('Aditivo 5');
      await abrirAditivoDaLista(page, 5, J5);
      confere('o aditivo 5 pode ser cancelado (o botão está ligado)', (await rodapeDe(J5)).off === false);
      await cancelar(J5, 'Prorrogação lançada por engano');
      const c5 = chamadas(S, 'cancelar_aditivo');
      confere('o que vai ao banco: o aditivo 5, o motivo e o carimbo que a tela leu', c5.length === 1 && c5[0].corpo.p_id === aid(5) && c5[0].corpo.p_motivo === 'Prorrogação lançada por engano' && c5[0].corpo.p_atualizado_em === STAMP_A, JSON.stringify(c5));
      confere('o aviso verde diz que a vigência voltou', (await toasts(page)).some(t => /Aditivo 5 cancelado: a vigência voltou\./.test(t)), JSON.stringify(await toasts(page)));
      let k = await kpis(page);
      const dados = await page.$eval('.acn-ct-dados', e => e.innerText.replace(/\s+/g, ' '));
      confere('a página releu: o fim da vigência voltou para o do aditivo 1 e agora a ata foi prorrogada uma vez ("ia até" o do edital)', k[0].val === '3' && k[1].val === br(dia(35)) && k[1].sub === `prorrogada uma vez: ia até ${br(dia(-165))}` && dados.includes(`Vigência até ${br(dia(35))} · prorrogada (ia até ${br(dia(-165))})`), JSON.stringify({ k: k.slice(0, 2), dados: dados.slice(0, 200) }));
      const h = await page.$eval('.acn-ct-painel', e => e.innerText.replace(/\s+/g, ' '));
      confere('o histórico da ata diz que a vigência voltou de um dia para o outro', h.includes(`ZZTESTE cancelou o aditivo 5 (prazo; Prorrogação lançada por engano): a vigência voltou de ${br(dia(200))} para ${br(dia(35))}`), h.slice(-400));
      // ── agora o 1 pode ser cancelado ──
      await abrirAditivoDaLista(page, 1, J1);
      confere('agora o aditivo 1 é o mais novo e o cancelar está ligado', (await rodapeDe(J1)).off === false);
      await cancelar(J1, 'Prorrogação sem base legal');
      confere('cancelar o aditivo 1 também vai pela função do banco, com o carimbo dele', chamadas(S, 'cancelar_aditivo').length === 2 && chamadas(S, 'cancelar_aditivo')[1].corpo.p_id === aid(1), JSON.stringify(chamadas(S, 'cancelar_aditivo')));
      k = await kpis(page);
      confere('sem nenhuma prorrogação ativa: "nunca prorrogada · marcada como não prorrogável" e o fim da vigência é o do edital', k[1].val === br(dia(-165)) && k[1].sub === 'nunca prorrogada · marcada como não prorrogável', JSON.stringify(k[1]));
      const fx = await faixasVermelhas(page, '.acn-ct-pagina');
      confere('a ata voltou a vencer há muito tempo: a faixa vermelha da vigência vencida volta e oferece "Registrar prorrogação"', fx.some(t => new RegExp(`A vigência acabou em ${br(dia(-165))}`).test(t)) && (await botoes(page, '.acn-ct-pagina')).some(b => b.t === 'Registrar prorrogação'), JSON.stringify(fx));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearAditivos(S);
    await cenario('A7 O banco recusa: item mexido por outra pessoa (LA036), aditivo mexido (LA003), ordem dos aditivos de prazo (LA042) e uma recusa comum (LA020): o botão certo em cada caso e o digitado fica', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      const FAIXA_TOPO = '.acn-modal-corpo > .acn-faixa.tom-erro';
      const topo = (sel) => page.evaluate((s, f) => [...document.querySelector(s).querySelectorAll(f)].map(x => ({ texto: x.innerText.replace(/\s+/g, ' ').trim(), botoes: [...x.querySelectorAll('button')].map(b => b.innerText.trim()) })), sel, FAIXA_TOPO);
      await abrirPagina(page, ATA);
      await clicarAbaDeDentro(page, 'Histórico'); await espera(400);
      // ── 1. item mexido por outra pessoa (LA036) → "Ler os dados de novo": relê SEM fechar e o digitado fica ──
      await clicarBotao(page, 'Registrar aditivo', '.acn-ct-painel');
      await page.waitForSelector(NOVO_ADITIVO, { timeout: 20000 }); await espera(500);
      await clicarChip(page, 'Tipo do aditivo', 'Quantidade (acréscimo ou supressão)', NOVO_ADITIVO); await espera(500);
      await quantidadeDoItem(page, 1, '1', NOVO_ADITIVO); await espera(300);
      const NOVA_HORA = '2026-11-30T16:00:00.000001+00:00';
      S.respostaDoProximoAditivo = { ok: false, codigo: 'LA036', erro: 'Outra pessoa mexeu no item "Carreta reboque para UTV" depois que você abriu. Releia e faça de novo.', reler: true };
      S.aoRecusarAditivo = () => { const x = S.itens.find(i => i.id === iid(1)); x.quantidade_registrada = 11; x.atualizado_em = NOVA_HORA; };
      await clicarBotao(page, 'Registrar aditivo', `${NOVO_ADITIVO} .acn-modal-rodape`); await espera(700);
      let f = await topo(NOVO_ADITIVO);
      confere('a faixa vermelha traz a frase do banco e SÓ o botão "Ler os dados de novo"; a janela segue aberta', f.length === 1 && /Outra pessoa mexeu no item "Carreta reboque para UTV"/.test(f[0].texto) && f[0].botoes.join('|') === 'Ler os dados de novo' && !!(await page.$(NOVO_ADITIVO)), JSON.stringify(f));
      let l = await linhasDoAditivoNovo(page);
      confere('o que foi digitado continua lá (item 1 com 1) e o item ainda mostra a quantidade velha (10): a tela não adivinha', l[0].qtd === '1' && l[0].c[3] === '10', JSON.stringify(l[0]));
      await clicarBotao(page, 'Ler os dados de novo', `${NOVO_ADITIVO} ${FAIXA_TOPO}`); await espera(1000);
      l = await linhasDoAditivoNovo(page);
      confere('"Ler os dados de novo" relê a página SEM fechar a janela: o item 1 agora mostra 11, o 1 digitado continua e a prévia diz 12', !!(await page.$(NOVO_ADITIVO)) && l[0].c[3] === '11' && l[0].qtd === '1' && l[0].c[7] === '12', JSON.stringify(l[0]));
      await clicarBotao(page, 'Registrar aditivo', `${NOVO_ADITIVO} .acn-modal-rodape`);
      await esperarSumir(page, NOVO_ADITIVO); await espera(500);
      const c = chamadas(S, 'aditivo');
      confere('a segunda tentativa leva o carimbo NOVO do item (o que a releitura trouxe) e grava: o item 1 vira 12', c.length === 2 && c[0].corpo.p_dados.itens[0].item_atualizado_em === STAMP0 && c[1].corpo.p_dados.itens[0].item_atualizado_em === NOVA_HORA
        && S.aditivos.length === 6 && S.itens.find(i => i.id === iid(1)).quantidade_registrada === 12, JSON.stringify(c.map(x => x.corpo.p_dados.itens)));
      // ── 2. aditivo mexido por outra pessoa (LA003) → "Fechar e ler de novo" ──
      await espera(700);
      const J3 = JANELA_DO_ADITIVO('Aditivo 3 "2º Termo Aditivo"');
      await abrirAditivoDaLista(page, 3, J3);
      await digitar(page, 'Observação', 'Mudei isto', J3);
      S.respostaDoProximoAditivo = { ok: false, codigo: 'LA003', erro: 'Outra pessoa mexeu neste aditivo depois que você abriu. Releia e faça de novo.', reler: true };
      await clicarBotao(page, 'Salvar alterações', `${J3} .acn-modal-rodape`); await espera(700);
      f = await topo(J3);
      const c3 = chamadas(S, 'aditivo')[2];
      confere('a correção leva o código do aditivo e o carimbo que a tela leu; a recusa mostra a frase do banco e SÓ o botão "Fechar e ler de novo"', !!c3 && c3.corpo.p_id === aid(3) && c3.corpo.p_atualizado_em === STAMP_A && c3.corpo.p_dados.observacao === 'Mudei isto'
        && f.length === 1 && /Outra pessoa mexeu neste aditivo/.test(f[0].texto) && f[0].botoes.join('|') === 'Fechar e ler de novo', JSON.stringify({ c3, f }));
      await clicarBotao(page, 'Fechar e ler de novo', `${J3} ${FAIXA_TOPO}`); await espera(1000);
      confere('"Fechar e ler de novo" fecha a janela e relê a página (a lista tem os 5 ativos: 6, 5, 3, 2 e 1)', !(await page.$(J3)) && (await linhasDaTabela(page, 'Aditivo')).length === 5, JSON.stringify((await linhasDaTabela(page, 'Aditivo') || []).map(r => r.celulas[0])));
      // ── 3. a ordem dos aditivos de prazo (LA042): "Ler os dados de novo" mesmo quando o banco não pede para reler ──
      const J5 = JANELA_DO_ADITIVO('Aditivo 5');
      await abrirAditivoDaLista(page, 5, J5);
      S.respostaDoProximoCancelamentoDeAditivo = { ok: false, codigo: 'LA042', erro: 'Há um aditivo de prazo mais novo (o aditivo 7) que parte da vigência deste. Cancele primeiro o mais novo.', reler: false };
      await clicarBotao(page, 'Cancelar este aditivo', J5); await esperarPergunta(page);
      await page.type('.acn-dialogo-campo', 'Teste da ordem');
      await clicarBotao(page, 'Confirmar', '.acn-dialogo'); await espera(700);
      f = await topo(J5);
      confere('a recusa da ordem (LA042) mostra a frase do banco e o botão "Ler os dados de novo": a tela estava velha, mesmo sem o banco pedir para reler', f.length === 1 && /Há um aditivo de prazo mais novo/.test(f[0].texto) && f[0].botoes.join('|') === 'Ler os dados de novo', JSON.stringify(f));
      await clicarBotao(page, 'Ler os dados de novo', `${J5} ${FAIXA_TOPO}`); await espera(900);
      confere('"Ler os dados de novo" relê e a janela do aditivo segue aberta', !!(await page.$(J5)));
      await clicarBotao(page, 'Cancelar', `${J5} .acn-modal-rodape`); await espera(300);
      // ── 4. uma recusa que é do que foi digitado (LA020): só a frase, sem botão, e o digitado fica ──
      await clicarBotao(page, 'Registrar aditivo', '.acn-ct-painel');
      await page.waitForSelector(NOVO_ADITIVO, { timeout: 20000 }); await espera(500);
      await clicarChip(page, 'Tipo do aditivo', 'Prazo (prorrogação)', NOVO_ADITIVO); await espera(300);
      const sug = maisMeses(dia(200), 12);
      await definir(page, await campo(page, 'Novo fim da vigência *', NOVO_ADITIVO), sug);
      S.respostaDoProximoAditivo = { ok: false, codigo: 'LA020', erro: `A nova vigência (${br(sug)}) tem de ser depois da atual (${br(sug)}).`, reler: false };
      await clicarBotao(page, 'Registrar aditivo', `${NOVO_ADITIVO} .acn-modal-rodape`); await espera(700);
      f = await topo(NOVO_ADITIVO);
      confere('uma recusa que é do que foi digitado (LA020) mostra só a frase, sem botão de reler, e a data digitada continua no campo', f.length === 1 && /tem de ser depois da atual/.test(f[0].texto) && f[0].botoes.length === 0 && (await valorDe(page, 'Novo fim da vigência *', NOVO_ADITIVO)) === sug, JSON.stringify(f));
      confere('as quatro recusas foram 4 chamadas ao banco (3 do registrar/corrigir e 1 de cancelar) e nada mais foi gravado', chamadas(S, 'aditivo').length === 4 && chamadas(S, 'cancelar_aditivo').length === 1 && gravadas(gravacoes).length === 5, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
      // fechar com o digitado: o Esc pergunta antes
      await page.keyboard.press('Escape'); await espera(500);
      confere('o Esc com algo digitado pergunta antes ("O que foi digitado ainda não foi gravado e se perde") e a janela segue aberta', !!(await page.$('.acn-dialogo')) && /O que foi digitado ainda não foi gravado e se perde/.test(await page.$eval('.acn-dialogo', e => e.innerText)) && !!(await page.$(NOVO_ADITIVO)));
      await clicarBotao(page, 'Cancelar', '.acn-dialogo'); await espera(300);
      confere('"Cancelar" na pergunta mantém a janela e o que foi digitado', !(await page.$('.acn-dialogo')) && (await valorDe(page, 'Novo fim da vigência *', NOVO_ADITIVO)) === sug);
      await page.keyboard.press('Escape'); await espera(500);
      // a pergunta fala em "se perde": o sistema a pinta como perigo e o botão diz "Sim, continuar"
      await clicarBotao(page, 'Sim, continuar', '.acn-dialogo'); await espera(400);
      confere('"Sim, continuar" fecha a janela sem gravar', !(await page.$(NOVO_ADITIVO)) && !(await page.$('.acn-dialogo')) && chamadas(S, 'aditivo').length === 4 && gravadas(gravacoes).length === 5);
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearAditivos(S);
    await cenario('A8 O fim da vigência vem dos aditivos de prazo: na janela de edição da ata o campo fica travado; no contrato (sem aditivo), ou com os aditivos cancelados, fica livre; se a leitura falha a tela diz', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      const abrirEdicao = async (rotulo) => {
        await clicarBotao(page, 'Editar', '.acn-ct-cab');
        const E = `[role=dialog][aria-label="Editar ${rotulo}"]`;
        await page.waitForSelector(E, { timeout: 20000 }); await espera(1000);
        return E;
      };
      const lerFim = async (E) => {
        const s = await campo(page, 'Fim da vigência *', E);
        return { ...(await page.$eval(s, e => ({ off: e.disabled, v: e.value }))), texto: await page.$eval(E, d => d.innerText.replace(/\s+/g, ' ')) };
      };
      await abrirPagina(page, ATA);
      let E = await abrirEdicao('Ata 001/2026');
      let fim = await lerFim(E);
      confere('com aditivo de prazo ativo o campo "Fim da vigência" fica travado, com a data de hoje, e a dica diz que ela vem dos aditivos', fim.off && fim.v === dia(200) && fim.texto.includes(`O fim da vigência vem dos aditivos de prazo (hoje vai até ${br(dia(200))}). Para mudar, registre um novo aditivo ou cancele o último.`), JSON.stringify({ off: fim.off, v: fim.v, t: fim.texto.slice(0, 400) }));
      confere('o resto da janela segue livre (a observação aceita texto)', (await page.$eval(await campo(page, 'Observação', E), e => !e.disabled)) === true);
      await foto(page, 'ata_vigencia_travada');
      await clicarBotao(page, 'Cancelar', `${E} .acn-modal-rodape`); await espera(300);
      confere('fechar não grava nada', !(await page.$(E)) && gravadas(gravacoes).length === 0);
      // ── o contrato não tem aditivo: o campo é livre e a dica é a de sempre ──
      await abrirPagina(page, CONTRATO);
      E = await abrirEdicao('Contrato 45/2025');
      fim = await lerFim(E);
      confere('no contrato (sem aditivo) o campo fica livre e a dica é a de sempre', !fim.off && fim.v === dia(90) && fim.texto.includes('É com ele que o sistema avisa o vencimento.') && !/vem dos aditivos/.test(fim.texto), JSON.stringify({ off: fim.off, v: fim.v }));
      await clicarBotao(page, 'Cancelar', `${E} .acn-modal-rodape`); await espera(300);
      // ── os aditivos de prazo da ata cancelados: só o ATIVO trava ──
      S.aditivos.filter(a => a.tipo === 'prazo').forEach(a => { a.situacao = 'cancelado'; });
      await abrirPagina(page, ATA);
      E = await abrirEdicao('Ata 001/2026');
      fim = await lerFim(E);
      confere('com os aditivos de prazo todos cancelados o campo volta a ser livre (só o aditivo ativo trava)', !fim.off && !/vem dos aditivos/.test(fim.texto), JSON.stringify({ off: fim.off }));
      await clicarBotao(page, 'Cancelar', `${E} .acn-modal-rodape`); await espera(300);
      // ── a leitura dos aditivos falha na hora de abrir a janela: a tela não afirma que está livre ──
      semearAditivos(S);
      await abrirPagina(page, ATA);
      S.falharLeitura = true;
      E = await abrirEdicao('Ata 001/2026');
      fim = await lerFim(E);
      confere('se a leitura falha o campo segue livre e a dica diz que não deu para conferir (o banco recusaria a mudança)', !fim.off && fim.texto.includes('Não deu para conferir se há aditivo de prazo: se houver, o banco recusa a mudança do fim da vigência.'), JSON.stringify({ off: fim.off, t: fim.texto.slice(0, 300) }));
      await clicarBotao(page, 'Cancelar', `${E} .acn-modal-rodape`); await espera(300);
      confere('nada foi gravado em nenhum momento', gravadas(gravacoes).length === 0, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  for (const [nome, largura, altura, toque] of [['celular 360', 360, 740, true], ['celular 390', 390, 844, true], ['tablet 768', 768, 1024, true], ['tablet 820', 820, 1180, true], ['meia tela 960', 960, 900, false], ['tablet paisagem 1180', 1180, 820, true]]) {
    const S = novoServidor(); semearAditivos(S);
    await cenario(`A9 Layout em ${nome}: a aba Histórico e as janelas do aditivo sem rolagem para o lado e com o rodapé à vista`, { largura, altura, toque, simular: S.simular, escritaSimulada: S.escrita }, async ({ page }) => {
      const n = largura;
      const dentroDaTela = (dialogo) => page.evaluate((s) => {
        const d = document.querySelector(s); if (!d) return { achou: false };
        const r = d.getBoundingClientRect();
        const rod = d.querySelector('.acn-modal-rodape'); const rr = rod ? rod.getBoundingClientRect() : null;
        // um campo "fora" é o que passa da moldura SEM estar numa área que rola de propósito (tabela com barra)
        const fora = [...d.querySelectorAll('input,select,textarea')].filter(c => { const b = c.getBoundingClientRect(); if (!b.width) return false; if (c.closest('.acn-rolagem')) return false; return b.right > r.right + 1 || b.left < r.left - 1; }).length;
        const botoesFora = rod ? [...rod.querySelectorAll('button')].filter(b => { const x = b.getBoundingClientRect(); return x.right > innerWidth + 1 || x.left < -1 || x.bottom > innerHeight + 1; }).length : 0;
        return { achou: true, cabe: r.left >= -1 && r.right <= innerWidth + 1, semRolagemDaMoldura: d.scrollWidth <= d.clientWidth + 1, fora, botoesFora, rodapeNaTela: rr ? rr.bottom <= innerHeight + 1 : null };
      }, dialogo);
      const bom = (j) => j.achou && j.cabe && j.semRolagemDaMoldura && j.fora === 0 && j.botoesFora === 0 && j.rodapeNaTela;
      await abrirPagina(page, ATA);
      await clicarAbaDeDentro(page, 'Histórico'); await espera(500);
      confere(`${nome}: aba "Histórico" sem rolagem lateral da página`, await semRolagemLateral(page), await page.evaluate(() => document.documentElement.scrollWidth + ' x ' + innerWidth));
      const barra = await page.evaluate(() => [...document.querySelectorAll('.acn-ct-painel .acn-ct-barra-acoes button')].map(b => { const r = b.getBoundingClientRect(); return { t: b.innerText.trim() || b.getAttribute('aria-label'), dentro: r.left >= -1 && r.right <= innerWidth + 1 }; }));
      confere(`${nome}: os botões da barra da aba (ler de novo e "Registrar aditivo") ficam inteiros na tela`, barra.length === 2 && barra.every(b => b.dentro), JSON.stringify(barra));
      await foto(page, `layout_historico_${n}`);
      // a janela da prorrogação
      await clicarBotao(page, 'Registrar aditivo', '.acn-ct-painel'); await page.waitForSelector(NOVO_ADITIVO, { timeout: 20000 }); await espera(400);
      await clicarChip(page, 'Tipo do aditivo', 'Prazo (prorrogação)', NOVO_ADITIVO); await espera(400);
      let j = await dentroDaTela(NOVO_ADITIVO);
      confere(`${nome}: janela da prorrogação (com o aviso de "não prorrogável") cabe na tela, sem campo fora da moldura e com o rodapé à vista`, bom(j), JSON.stringify(j));
      await foto(page, `layout_aditivo_prazo_${n}`);
      // a janela do aditivo de quantidade, com o item 1 preenchido
      await clicarChip(page, 'Tipo do aditivo', 'Quantidade (acréscimo ou supressão)', NOVO_ADITIVO); await espera(500);
      await page.select(`${NOVO_ADITIVO} select[aria-label="Acrescentar ou suprimir o item 1"]`, 'supressao');
      await quantidadeDoItem(page, 1, '3', NOVO_ADITIVO); await quantidadeDoItem(page, 3, '10', NOVO_ADITIVO); await espera(400);
      j = await dentroDaTela(NOVO_ADITIVO);
      confere(`${nome}: janela do aditivo de quantidade (com a prévia e o aviso de acréscimo em ata) cabe na tela e o rodapé fica à vista`, bom(j), JSON.stringify(j));
      const alc = await page.evaluate((s) => {
        const caixa = (e) => { const r = e.getBoundingClientRect(); const c = e.closest('.acn-rolagem'); const cr = c ? c.getBoundingClientRect() : null; return { inteiro: r.width > 0 && r.left >= -1 && r.right <= innerWidth + 1 && (!cr || (r.left >= cr.left - 1 && r.right <= cr.right + 1)), larg: Math.round(r.width) }; };
        const d = document.querySelector(s);
        return { sel: caixa(d.querySelector('select[aria-label="Acrescentar ou suprimir o item 1"]')), qtd: caixa(d.querySelector('input[aria-label="Quantidade do item 1"]')) };
      }, NOVO_ADITIVO);
      confere(`${nome}: o seletor "Acrescentar/Suprimir" e o campo da quantidade aparecem inteiros, sem precisar rolar a tabela para o lado`, alc.sel.inteiro && alc.qtd.inteiro, JSON.stringify(alc));
      // a coluna "Depois" é a prévia do que sobra de cada item (o retorno do que a pessoa digitou): se ela cai para fora da tabela, a pessoa digita sem ver o resultado (achado nas fotos de 820 px, 01/12/2026)
      const rol = await page.evaluate((s) => {
        const d = document.querySelector(s), c = d.querySelector('.acn-ct-rolagem-linhas');
        const th = [...d.querySelectorAll('thead th')].find(x => x.textContent.trim() === 'Depois');
        const t = th ? th.getBoundingClientRect() : null, cr = c.getBoundingClientRect();
        return { cartoes: getComputedStyle(d.querySelector('thead')).display === 'none', sobra: c.scrollWidth - c.clientWidth, larguraVisivel: Math.round(c.clientWidth), larguraDaTabela: Math.round(c.scrollWidth), depoisInteiro: !!t && t.left >= cr.left - 1 && t.right <= cr.right + 1 };
      }, NOVO_ADITIVO);
      confere(`${nome}: a tabela do aditivo de quantidade não precisa rolar para o lado: a coluna "Depois" (a prévia do que sobra) fica à vista`, rol.cartoes || (rol.sobra <= 1 && rol.depoisInteiro), JSON.stringify(rol));
      await foto(page, `layout_aditivo_quantidade_${n}`);
      await clicarBotao(page, 'Cancelar', `${NOVO_ADITIVO} .acn-modal-rodape`); await espera(300);
      // um aditivo aberto (quantidade, com a tabela Antes · Variação · Depois) e um cancelado
      const J3 = JANELA_DO_ADITIVO('Aditivo 3 "2º Termo Aditivo"');
      await abrirAditivoDaLista(page, 3, J3);
      j = await dentroDaTela(J3);
      confere(`${nome}: janela do aditivo aberto (com o histórico dele) cabe na tela e o rodapé fica à vista`, bom(j), JSON.stringify(j));
      await foto(page, `layout_aditivo_aberto_${n}`);
      await clicarBotao(page, 'Cancelar', `${J3} .acn-modal-rodape`); await espera(300);
      await clicarChip(page, 'Mostrar', 'Todos 5'); await espera(300);
      const J4 = JANELA_DO_ADITIVO('Aditivo 4 · cancelado');
      await abrirAditivoDaLista(page, 4, J4);
      j = await dentroDaTela(J4);
      confere(`${nome}: janela do aditivo cancelado (a faixa com o motivo) cabe na tela e o rodapé fica à vista`, bom(j), JSON.stringify(j));
      await clicarBotao(page, 'Fechar', `${J4} .acn-modal-rodape`); await espera(300);
      confere(`${nome}: depois de fechar as janelas a página segue sem rolagem lateral`, await semRolagemLateral(page), await page.evaluate(() => document.documentElement.scrollWidth + ' x ' + innerWidth));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  for (const [nome, largura, altura, toque] of [['celular 360', 360, 740, true], ['celular 390', 390, 844, true], ['tablet 820', 820, 1180, true], ['meia tela 960', 960, 900, false], ['tablet paisagem 1180', 1180, 820, true]]) {
    const S = novoServidor(); semearEntregas(S);
    // 01/12/2026: a janela de puxar da formação também entra no layout (com nomes compridos, que são o que costuma estourar)
    S.formacao.lista = [formacaoDeMentira({ itens: [
      { lote_nome: 'Lote 1', grupo_nome: 'Item 1', produto: 'Viatura utilitária adaptada para operações de defesa civil com barra sinalizadora de LED e sirene eletrônica de 200 W', qt: 1 },
      { lote_nome: 'Lote 1', grupo_nome: 'Item 1', produto: 'Rádio VHF', qt: 1 }, { lote_nome: 'Lote 1', grupo_nome: 'Item 2', produto: 'Kit de fixação', qt: 1 },
    ], parametros_globais: { lote_por_grupo: { 'Lote 1::Item 1': 10, 'Lote 1::Item 2': 12500 } } })];
    await cenario(`S14 Layout em ${nome}: sem rolagem para o lado nas duas abas e nas sete janelas (com as entregas)`, { largura, altura, toque, simular: S.simular, escritaSimulada: S.escrita }, async ({ page }) => {
      const n = largura;
      await abrirPagina(page, ATA);
      confere(`${nome}: aba "Empenhos e entregas" sem rolagem lateral da página`, await semRolagemLateral(page), await page.evaluate(() => document.documentElement.scrollWidth + ' x ' + innerWidth));
      await foto(page, `layout_empenhos_${n}`);
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      confere(`${nome}: aba "Itens e saldo" sem rolagem lateral da página`, await semRolagemLateral(page), await page.evaluate(() => document.documentElement.scrollWidth + ' x ' + innerWidth));
      await foto(page, `layout_itens_${n}`);
      const dentroDaTela = (dialogo) => page.evaluate((s) => {
        const d = document.querySelector(s); if (!d) return { achou: false };
        const r = d.getBoundingClientRect();
        const rod = d.querySelector('.acn-modal-rodape'); const rr = rod ? rod.getBoundingClientRect() : null;
        // um campo "fora" é o que passa da moldura SEM estar numa área que rola de propósito (tabela com barra)
        const fora = [...d.querySelectorAll('input,select,textarea')].filter(c => { const b = c.getBoundingClientRect(); if (!b.width) return false; if (c.closest('.acn-rolagem')) return false; return b.right > r.right + 1 || b.left < r.left - 1; }).length;
        const botoesFora = rod ? [...rod.querySelectorAll('button')].filter(b => { const x = b.getBoundingClientRect(); return x.right > innerWidth + 1 || x.left < -1 || x.bottom > innerHeight + 1; }).length : 0;
        return { achou: true, cabe: r.left >= -1 && r.right <= innerWidth + 1, semRolagemDaMoldura: d.scrollWidth <= d.clientWidth + 1, fora, botoesFora, rodapeNaTela: rr ? rr.bottom <= innerHeight + 1 : null };
      }, dialogo);
      // item
      await clicarBotao(page, 'Adicionar item', '.acn-ct-painel'); await page.waitForSelector('[role=dialog][aria-label="Adicionar item"]', { timeout: 20000 }); await espera(500);
      let j = await dentroDaTela('[role=dialog][aria-label="Adicionar item"]');
      confere(`${nome}: janela do item cabe na tela, sem campo fora da moldura e com o rodapé à vista`, j.achou && j.cabe && j.semRolagemDaMoldura && j.fora === 0 && j.botoesFora === 0 && j.rodapeNaTela, JSON.stringify(j));
      await foto(page, `layout_item_${n}`);
      await clicarBotao(page, 'Cancelar', '[role=dialog] .acn-modal-rodape'); await espera(300);
      // colar
      await clicarBotao(page, 'Colar lista de itens', '.acn-ct-painel'); await page.waitForSelector('[role=dialog][aria-label="Colar lista de itens"]', { timeout: 20000 }); await espera(400);
      await colar(page, '[role=dialog] textarea', 'Item\tDescrição\tUn\tQtd\tValor\n5\tMangueira hidráulica com um nome bem comprido para ver como quebra\tm\t12,5\t45,90\n6\tPneu\tun\t8\t\n'); await espera(400);
      j = await dentroDaTela('[role=dialog][aria-label="Colar lista de itens"]');
      confere(`${nome}: janela da lista colada (com a prévia) cabe na tela e o rodapé fica à vista`, j.achou && j.cabe && j.semRolagemDaMoldura && j.fora === 0 && j.botoesFora === 0 && j.rodapeNaTela, JSON.stringify(j));
      await foto(page, `layout_colar_${n}`);
      await clicarBotao(page, 'Cancelar', '[role=dialog] .acn-modal-rodape'); await espera(300);
      if (await page.$('.acn-dialogo')) { await clicarBotao(page, 'Confirmar', '.acn-dialogo'); await espera(300); }
      // puxar da formação de preço (a faixa de âmbar, a frase de origem e a prévia com a descrição comprida)
      await clicarBotao(page, 'Puxar da formação de preço', '.acn-ct-painel'); await page.waitForSelector(JANELA_PUXAR, { timeout: 20000 }); await espera(500);
      j = await dentroDaTela(JANELA_PUXAR);
      confere(`${nome}: janela de puxar da formação de preço (com a faixa de aviso e a prévia) cabe na tela, sem campo fora da moldura e com o rodapé à vista`, j.achou && j.cabe && j.semRolagemDaMoldura && j.fora === 0 && j.botoesFora === 0 && j.rodapeNaTela, JSON.stringify(j));
      await foto(page, `layout_puxar_${n}`);
      await clicarBotao(page, 'Cancelar', `${JANELA_PUXAR} .acn-modal-rodape`); await espera(300);
      if (await page.$('.acn-dialogo')) { await clicarBotao(page, 'Sim, continuar', '.acn-dialogo'); await espera(300); }
      // empenho novo
      await clicarAbaDeDentro(page, 'Empenhos e entregas'); await espera(300);
      await abrirEmpenho(page); await page.waitForSelector(DIALOGO_EMPENHO, { timeout: 20000 }); await espera(500);
      await escolher(page, 'Forma *', 'adesao'); await digitar(page, 'Órgão que aderiu *', 'Órgão Carona'); await quantidadeDoItem(page, 1, '50'); await espera(400);
      j = await dentroDaTela(DIALOGO_EMPENHO);
      confere(`${nome}: janela do empenho (com os avisos da adesão) cabe na tela e o rodapé fica à vista`, j.achou && j.cabe && j.semRolagemDaMoldura && j.fora === 0 && j.botoesFora === 0 && j.rodapeNaTela, JSON.stringify(j));
      const qtdAlcancavel = await page.evaluate(() => { const i = document.querySelector('[role=dialog] input[aria-label="Quantidade do item 1"]'); const r = i.getBoundingClientRect(); const c = i.closest('.acn-rolagem'); const cr = c ? c.getBoundingClientRect() : null; return { dentroDaTelaOuDaRolagem: r.width > 0 && r.left >= -1 && r.right <= innerWidth + 1 && (!cr || (r.left >= cr.left - 1 && r.right <= cr.right + 1)), larg: Math.round(r.width) }; });
      confere(`${nome}: o campo da quantidade do item aparece inteiro, sem precisar rolar a tabela para o lado`, qtdAlcancavel.dentroDaTelaOuDaRolagem, JSON.stringify(qtdAlcancavel));
      await foto(page, `layout_empenho_${n}`);
      await clicarBotao(page, 'Cancelar', '[role=dialog] .acn-modal-rodape'); await espera(300);
      if (await page.$('.acn-dialogo')) { await clicarBotao(page, 'Confirmar', '.acn-dialogo'); await espera(300); }
      // empenho aberto
      await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-ct-painel tbody tr')].find(x => x.innerText.includes('2026NE000101')); [...tr.querySelectorAll('button')].find(b => /Abrir|Ver/.test(b.innerText)).click(); });
      await page.waitForSelector('[role=dialog][aria-label="Empenho 2026NE000101"]', { timeout: 20000 }); await espera(500);
      j = await dentroDaTela('[role=dialog][aria-label="Empenho 2026NE000101"]');
      confere(`${nome}: janela do empenho aberto (com o histórico) cabe na tela e o rodapé fica à vista`, j.achou && j.cabe && j.semRolagemDaMoldura && j.fora === 0 && j.botoesFora === 0 && j.rodapeNaTela, JSON.stringify(j));
      await foto(page, `layout_empenho_aberto_${n}`);
      await clicarBotao(page, 'Cancelar', '[role=dialog][aria-label="Empenho 2026NE000101"] .acn-modal-rodape'); await espera(300);
      if (await page.$('.acn-dialogo')) { await clicarBotao(page, 'Confirmar', '.acn-dialogo'); await espera(300); }
      // L3b: a janela das entregas do empenho e o formulário de uma entrega nova
      await abrirEntregas(page, '2026NE000101');
      const LISTA_E = JANELA_ENTREGAS('2026NE000101'), FORM_E = FORM_ENTREGA_NOVA('2026NE000101');
      j = await dentroDaTela(LISTA_E);
      confere(`${nome}: janela das entregas do empenho cabe na tela, sem campo fora da moldura e com o rodapé à vista`, j.achou && j.cabe && j.semRolagemDaMoldura && j.fora === 0 && j.botoesFora === 0 && j.rodapeNaTela, JSON.stringify(j));
      await foto(page, `layout_entregas_${n}`);
      await clicarBotao(page, 'Registrar entrega', `${LISTA_E} .acn-modal-rodape`);
      await page.waitForSelector(FORM_E, { timeout: 20000 }); await espera(500);
      await clicarBotao(page, 'Entregou tudo o que faltava', FORM_E); await espera(300);
      j = await dentroDaTela(FORM_E);
      confere(`${nome}: formulário da entrega nova cabe na tela e o rodapé fica à vista`, j.achou && j.cabe && j.semRolagemDaMoldura && j.fora === 0 && j.botoesFora === 0 && j.rodapeNaTela, JSON.stringify(j));
      const qtdEntrega = await page.evaluate((s) => { const i = document.querySelector(`${s} input[aria-label="Quantidade entregue do item 3"]`); const r = i.getBoundingClientRect(); const c = i.closest('.acn-rolagem'); const cr = c ? c.getBoundingClientRect() : null; return { dentroDaTelaOuDaRolagem: r.width > 0 && r.left >= -1 && r.right <= innerWidth + 1 && (!cr || (r.left >= cr.left - 1 && r.right <= cr.right + 1)), larg: Math.round(r.width) }; }, FORM_E);
      confere(`${nome}: o campo da quantidade entregue aparece inteiro, sem precisar rolar a tabela para o lado`, qtdEntrega.dentroDaTelaOuDaRolagem, JSON.stringify(qtdEntrega));
      await foto(page, `layout_entrega_${n}`);
      // fecha as duas janelas e confere que a página (agora com a coluna e o filtro "Entrega") segue inteira na tela
      await clicarBotao(page, 'Cancelar', `${FORM_E} .acn-modal-rodape`); await espera(300);
      await clicarBotao(page, 'Fechar', `${LISTA_E} .acn-modal-rodape`); await espera(300);
      confere(`${nome}: depois de fechar as janelas a página segue sem rolagem lateral`, await semRolagemLateral(page), await page.evaluate(() => document.documentElement.scrollWidth + ' x ' + innerWidth));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  // L4b (01/12/2026): as NOTAS FISCAIS lançadas à mão, com o pagamento acompanhado e o PDF e o XML de cada uma. O servidor de mentira também guarda as notas e responde às duas funções
  // novas (`licitacao_nota_gravar` e `licitacao_nota_cancelar`) e ao armazenamento privado; N1 a N8 conferem a aba, a janela da nota, o que a tela envia e faz com cada resposta, o pagamento, o cancelamento e o PDF e o XML;
  // N9 e N10 conferem o empenho e a entrega que têm nota (a tela explica antes de perguntar o motivo, e o banco recusa quando a página estava velha); N11 é a leitura que falha, N12 a pessoa sem "Ver valores" e N13 o layout.
  // A semente de cada cenário é `semearNotas` (as datas são relativas a hoje; o quadro das notas está lá em cima, junto do `semearNotas`).
  const novoServidorDeNotas = (opcoes) => { const S = novoServidor(opcoes); semearEntregas(S); semearNotas(S); return S; };
  /** Preenche a janela da nota (só o que vier em `d`; as datas entram como o React as vê, porque o Chrome sem tela não digita em campo de data). */
  const preencherNota = async (page, d, dentro = NOVA_NOTA) => {
    if (d.empenho !== undefined) await escolher(page, 'Empenho *', d.empenho, dentro);
    if (d.entrega !== undefined) await escolher(page, 'Entrega que a nota cobre (opcional)', d.entrega, dentro);
    if (d.numero !== undefined) await digitar(page, 'Número da nota *', d.numero, dentro);
    if (d.serie !== undefined) await digitar(page, 'Série (opcional)', d.serie, dentro);
    if (d.empresa !== undefined) await escolher(page, 'Empresa que emitiu *', d.empresa, dentro);
    if (d.emissao !== undefined) await definir(page, await campo(page, 'Dia da emissão *', dentro), d.emissao);
    if (d.valor !== undefined) await digitar(page, 'Valor da nota (R$) *', d.valor, dentro);
    if (d.previsto !== undefined) await definir(page, await campo(page, 'Pagamento previsto até', dentro), d.previsto);
    if (d.pago !== undefined) await definir(page, await campo(page, 'Pago em', dentro), d.pago);
    if (d.valorPago !== undefined) await digitar(page, 'Valor recebido (R$)', d.valorPago, dentro);
    if (d.obs !== undefined) await digitar(page, 'Observação (opcional)', d.obs, dentro);
    await espera(300);
  };
  /** A primeira faixa vermelha de uma janela: o texto e os botões dela (é o que a janela diz quando recusa). */
  const faixaDaJanela = (page, seletor) => page.evaluate((s) => {
    const d = document.querySelector(s); const fx = d && d.querySelector('.acn-faixa.tom-erro');
    if (!fx) return { aberto: !!d, texto: '', botoes: [] };
    // o texto da faixa SEM o nome dos botões dela (o `innerText` os leva junto, no fim)
    const botoes = [...fx.querySelectorAll('button')].map(b => b.innerText.trim());
    const texto = botoes.reduce((t, b) => t.replace(b, ''), fx.innerText).replace(/\s+/g, ' ').trim();
    return { aberto: true, texto, botoes };
  }, seletor);
  const dentroDaTelaDe = (page, dialogo) => page.evaluate((s) => {
    const d = document.querySelector(s); if (!d) return { achou: false };
    const r = d.getBoundingClientRect();
    const rod = d.querySelector('.acn-modal-rodape'); const rr = rod ? rod.getBoundingClientRect() : null;
    // um campo "fora" é o que passa da moldura SEM estar numa área que rola de propósito (tabela com barra)
    const fora = [...d.querySelectorAll('input,select,textarea')].filter(c => { const b = c.getBoundingClientRect(); if (!b.width) return false; if (c.closest('.acn-rolagem')) return false; return b.right > r.right + 1 || b.left < r.left - 1; }).length;
    const botoesFora = rod ? [...rod.querySelectorAll('button')].filter(b => { const x = b.getBoundingClientRect(); return x.right > innerWidth + 1 || x.left < -1 || x.bottom > innerHeight + 1; }).length : 0;
    return { achou: true, cabe: r.left >= -1 && r.right <= innerWidth + 1, semRolagemDaMoldura: d.scrollWidth <= d.clientWidth + 1, fora, botoesFora, rodapeNaTela: rr ? rr.bottom <= innerHeight + 1 : null };
  }, dialogo);
  const boaNaTela = (j) => !!j.achou && j.cabe && j.semRolagemDaMoldura && j.fora === 0 && j.botoesFora === 0 && !!j.rodapeNaTela;
  const contagemDaLista = (page) => page.$eval('.acn-ct-painel .acn-ct-contagem', e => e.innerText.replace(/\s+/g, ' ').trim());
  /** O botão "Lançar nota" da barra da aba (fora da janela). */
  const abrirLancarNota = async (page) => { await clicarBotao(page, 'Lançar nota', '.acn-ct-painel .acn-ct-barra-acoes'); await page.waitForSelector(NOVA_NOTA, { timeout: 20000 }); await espera(450); };
  const gravarNaJanela = async (page, janela, rotulo, ms = 800) => { await clicarBotao(page, rotulo, `${janela} .acn-modal-rodape`); await espera(ms); };

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidorDeNotas();
    await cenario('N1 Notas fiscais, leitura: a aba, o resumo do alto, os números, a tabela, os filtros e a busca', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      const abas = await abasDeDentro(page);
      const abaNotas = abas.find(a => a.r === 'Notas fiscais');
      confere('a aba "Notas fiscais" mostra a contagem das notas ATIVAS (4: a cancelada não conta)', !!abaNotas && abaNotas.c === '4', JSON.stringify(abas));
      const alto = await page.evaluate(() => ({ dados: [...document.querySelectorAll('.acn-ct-dado')].map(x => x.innerText.replace(/\s+/g, ' ').trim()), selos: [...document.querySelectorAll('.acn-ct-selos')].map(x => x.innerText.replace(/\s+/g, ' ')).join('|') }));
      const dado = alto.dados.find(t => t.startsWith('Notas fiscais'));
      confere('o alto da página resume as notas ("4 notas · 3 a receber (1 atrasada) · 1 paga · faturado R$ 24.700,50") e o selo diz "Pagamento atrasado"', !!dado && dado.includes('4 notas · 3 a receber (1 atrasada) · 1 paga · faturado R$ 24.700,50') && /Pagamento atrasado/.test(alto.selos), JSON.stringify(alto));
      await abrirAbaDasNotas(page);
      confere('trocar para a aba muda o endereço para "?aba=notas"', (await hash(page)) === `#/licitacoes/contrato/${ATA}?aba=notas`, await hash(page));
      const k = await kpis(page);
      confere('KPIs: 4 notas ativas (1 cancelada), 3 a receber (1 atrasada, com os valores), 1 paga (recebido) e o faturado contra o empenhado', JSON.stringify(k) === JSON.stringify([
        { rot: 'Notas ativas', val: '4', sub: '1 cancelada' },
        { rot: 'A receber', val: '3', sub: '1 atrasada: o pagamento previsto já passou · R$ 16.700,50 (R$ 10.000,00 atrasados)' },
        { rot: 'Pagas', val: '1', sub: 'recebido R$ 7.800,00' },
        { rot: 'Faturado', val: 'R$ 24.700,50', sub: 'de R$ 163.753,13 empenhados (15%)' },
      ]), JSON.stringify(k));
      confere('o número "A receber" fica vermelho quando há nota atrasada', await page.$eval('.acn-ct-painel .acn-kpi:nth-child(2) .val', e => e.classList.contains('acn-txt-erro')));
      const cab = await cabecalhos(page, 'Nota');
      confere('as colunas: nota, empenho, emissão, valor, pagamento, arquivos e ações', JSON.stringify(cab) === JSON.stringify(['Nota', 'Empenho', 'Emissão', 'Valor', 'Pagamento', 'Arquivos', 'Ações']), JSON.stringify(cab));
      const l = await linhasDasNotas(page);
      const esperadas = [
        ['3001 ACN', '2026NE000102', br(dia(-3)), 'R$ 1.200,00', 'A receber sem data prevista', '—', 'Abrir Pagamento'],
        ['1002 ACN', '2026NE000101', br(dia(-10)), 'R$ 5.500,50', `A receber previsto até ${br(dia(10))} · em 10 dias`, '—', 'Abrir Pagamento'],
        ['2001 Detech', '2026NE000103', br(dia(-15)), 'R$ 8.000,00 recebido R$ 7.800,00', `Paga em ${br(dia(-2))} · 3 dias depois do previsto`, 'PDF', 'Abrir'],
        ['1001 · série 1 ACN', '2026NE000101 Entrega 1', br(dia(-20)), 'R$ 10.000,00', `Atrasada venceu em ${br(dia(-5))} · há 5 dias`, 'PDF XML', 'Abrir Pagamento'],
      ];
      confere('a tabela traz as 4 notas ATIVAS, da emissão mais nova para a mais velha, cada uma com série, empresa, entrega, valor (e o recebido que difere), pagamento e arquivos', l.length === 4 && esperadas.every((e, i) => JSON.stringify(l[i].celulas) === JSON.stringify(e)) && l.every(r => !/retirado/.test(r.cls)), JSON.stringify(l.map(r => r.celulas)));
      await foto(page, 'notas_lista');
      const m = await chips(page, 'Mostrar'), pg = await chips(page, 'Pagamento');
      confere('os chips: Mostrar = Ativas 4 (ligado), Canceladas 1, Todas 5 · Pagamento = Todas (ligado), A receber 3, Atrasadas 1, Pagas 1', JSON.stringify(m.map(x => [x.t, x.on])) === JSON.stringify([['Ativas 4', true], ['Canceladas 1', false], ['Todas 5', false]])
        && JSON.stringify(pg.map(x => [x.t, x.on])) === JSON.stringify([['Todas', true], ['A receber 3', false], ['Atrasadas 1', false], ['Pagas 1', false]]), JSON.stringify({ m, pg }));
      confere('a contagem diz "4 notas" sem filtro', (await contagemDaLista(page)) === '4 notas', await contagemDaLista(page));
      // ── os filtros de pagamento ──
      await clicarChip(page, 'Pagamento', 'Atrasadas 1'); await espera(300);
      confere('"Atrasadas" mostra só a 1001 e a contagem diz "1 nota de 5"', JSON.stringify(await numerosDasNotas(page)) === JSON.stringify(['1001']) && (await contagemDaLista(page)) === '1 nota de 5', JSON.stringify({ n: await numerosDasNotas(page), c: await contagemDaLista(page) }));
      await clicarChip(page, 'Pagamento', 'A receber 3'); await espera(300);
      confere('"A receber" mostra as 3 ainda não pagas (a atrasada também)', JSON.stringify(await numerosDasNotas(page)) === JSON.stringify(['3001', '1002', '1001']), JSON.stringify(await numerosDasNotas(page)));
      await clicarChip(page, 'Pagamento', 'Pagas 1'); await espera(300);
      confere('"Pagas" mostra só a 2001', JSON.stringify(await numerosDasNotas(page)) === JSON.stringify(['2001']), JSON.stringify(await numerosDasNotas(page)));
      await clicarChip(page, 'Pagamento', 'Todas'); await clicarChip(page, 'Mostrar', 'Canceladas 1'); await espera(300);
      const c = await linhasDasNotas(page);
      confere('"Canceladas" mostra só a 1000, apagada, com o selo "Cancelada", sem o botão de pagamento e com "Ver"', c.length === 1 && /retirado/.test(c[0].cls)
        && JSON.stringify(c[0].celulas) === JSON.stringify(['1000 ACN', '2026NE000101', br(dia(-30)), 'R$ 3.000,00', 'Cancelada', '—', 'Ver']), JSON.stringify(c));
      // a célula "Pagamento" é a 5ª (a 4ª é o valor, que só existe para quem vê valores): o selo da cancelada leva o motivo no `title`
      const dica = await page.evaluate(() => { const td = document.querySelector('.acn-ct-painel tbody tr').children[4]; const el = td && td.querySelector('[title]'); return el ? el.getAttribute('title') : null; });
      confere('o selo "Cancelada" leva o motivo na dica', dica === 'Lançada no empenho errado', dica);
      await clicarChip(page, 'Mostrar', 'Todas 5'); await espera(300);
      confere('"Todas" mostra as 5 (a cancelada por último, no lugar da emissão dela)', JSON.stringify(await numerosDasNotas(page)) === JSON.stringify(['3001', '1002', '2001', '1001', '1000']), JSON.stringify(await numerosDasNotas(page)));
      await clicarChip(page, 'Mostrar', 'Ativas 4'); await espera(300);
      // ── a busca ──
      const buscar = async (texto) => { await digitar(page, 'Buscar', texto, '.acn-ct-painel'); await espera(300); return numerosDasNotas(page); };
      confere('buscar "danfe" acha pelo NOME do PDF (2001 e 1001)', JSON.stringify(await buscar('danfe')) === JSON.stringify(['2001', '1001']));
      confere('buscar "xml" acha pelo nome do XML (só a 1001)', JSON.stringify(await buscar('xml')) === JSON.stringify(['1001']));
      confere('buscar "detech" acha pela empresa (só a 2001)', JSON.stringify(await buscar('detech')) === JSON.stringify(['2001']));
      confere('buscar "entrega 1" acha a nota ligada à entrega 1 (só a 1001)', JSON.stringify(await buscar('entrega 1')) === JSON.stringify(['1001']));
      confere('buscar "000102" acha pelo número do empenho (só a 3001)', JSON.stringify(await buscar('000102')) === JSON.stringify(['3001']));
      const nada = await buscar('zzz');
      const vazio = await page.$eval('.acn-ct-painel', e => e.innerText.replace(/\s+/g, ' '));
      confere('uma busca sem resposta diz "Nenhuma nota com os filtros de agora." e "0 notas de 5" (não diz que não há nota lançada)', nada.length === 0 && /Nenhuma nota com os filtros de agora\./.test(vazio) && !/Nenhuma nota fiscal lançada ainda/.test(vazio) && (await contagemDaLista(page)) === '0 notas de 5', vazio.slice(0, 400));
      await clicarBotao(page, 'Limpar filtros', '.acn-ct-painel'); await espera(300);
      confere('"Limpar filtros" volta às 4 ativas e some', (await numerosDasNotas(page)).length === 4 && !(await botoes(page, '.acn-ct-painel')).some(b => b.t === 'Limpar filtros') && (await valorDe(page, 'Buscar', '.acn-ct-painel')) === '', JSON.stringify(await numerosDasNotas(page)));
      // ── o filtro por empenho ──
      await escolher(page, 'Empenho', eid(2), '.acn-ct-painel'); await espera(300);
      confere('o filtro "Empenho" = 102 mostra só a 3001 e liga o "Limpar filtros"', JSON.stringify(await numerosDasNotas(page)) === JSON.stringify(['3001']) && (await botoes(page, '.acn-ct-painel')).some(b => b.t === 'Limpar filtros') && (await contagemDaLista(page)) === '1 nota de 5', JSON.stringify({ n: await numerosDasNotas(page), c: await contagemDaLista(page) }));
      await escolher(page, 'Empenho', eid(1), '.acn-ct-painel'); await espera(300);
      await clicarChip(page, 'Mostrar', 'Todas 3'); await espera(300);
      confere('o empenho 101 com "Todas" mostra as 3 dele (1002, 1001 e a cancelada 1000)', JSON.stringify(await numerosDasNotas(page)) === JSON.stringify(['1002', '1001', '1000']), JSON.stringify(await numerosDasNotas(page)));
      // ── o link direto da aba ──
      // como um link colado: põe o endereço sem o sistema perceber (`replaceState` não dispara evento) e recarrega a página (o mesmo endereço com o mesmo `#` seria só uma navegação dentro da página, e o filtro de
      // empenho e o "Todas" ficariam como estavam; ir por "about:blank" não serve: o script que o teste injeta em toda página mexe no localStorage, que o navegador nega numa página em branco, e isso vira exceção)
      await page.evaluate((h) => { history.replaceState(null, '', location.pathname + location.search + h); }, `#/licitacoes/contrato/${ATA}?aba=notas`);
      await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
      await page.waitForSelector('.acn-ct-pagina', { timeout: 40000 }); await esperarPainel(page);
      const depoisDoLink = { aba: ((await abasDeDentro(page)).find(a => a.ativa) || {}).r, hash: await hash(page), notas: await numerosDasNotas(page) };
      confere('o link com "?aba=notas" abre a aba das notas e a barra continua com ele', depoisDoLink.aba === 'Notas fiscais' && depoisDoLink.hash === `#/licitacoes/contrato/${ATA}?aba=notas` && depoisDoLink.notas.length === 4, JSON.stringify(depoisDoLink));
      confere('nada foi gravado', gravadas(gravacoes).length === 0, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidorDeNotas();
    await cenario('N2 Lançar uma nota: a janela, o que ela traz de partida, o que vai ao banco, o aviso verde, a lista e o histórico relidos', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA); await abrirAbaDasNotas(page);
      const bar = await botoes(page, '.acn-ct-painel .acn-ct-barra-acoes');
      confere('a barra da aba tem o botão só-ícone "Ler as notas de novo" e o "Lançar nota" ligado', bar.length === 2 && bar[0].t === '' && bar[1].t === 'Lançar nota' && !bar[1].off, JSON.stringify(bar));
      await abrirLancarNota(page);
      const j0 = await lerJanelaDaNota(page, NOVA_NOTA);
      confere('a janela abre com o foco nela, todo campo com rótulo, os quatro grupos e os rótulos certos (com os dois campos de dinheiro: a pessoa vê valores)', !!j0 && j0.foco && j0.semLabel === 0
        && JSON.stringify(j0.legendas) === JSON.stringify(['A nota', 'Pagamento', 'Arquivos da nota', 'Observação'])
        && JSON.stringify(j0.lab) === JSON.stringify(['Empenho *', 'Entrega que a nota cobre (opcional)', 'Número da nota *', 'Série (opcional)', 'Empresa que emitiu *', 'Dia da emissão *', 'Valor da nota (R$) *', 'Pagamento previsto até', 'Pago em', 'Valor recebido (R$)', 'Observação (opcional)']), JSON.stringify(j0));
      confere('o rodapé: "Cancelar" e "Lançar nota" (sem "Cancelar esta nota": a nota ainda não existe), os dois ligados', JSON.stringify(j0.rodape.map(b => [b.t, b.off])) === JSON.stringify([['Cancelar', false], ['Lançar nota', false]]), JSON.stringify(j0.rodape));
      const ini = { empenho: await valorDe(page, 'Empenho *', NOVA_NOTA), empresa: await valorDe(page, 'Empresa que emitiu *', NOVA_NOTA), emissao: await valorDe(page, 'Dia da emissão *', NOVA_NOTA), numero: await valorDe(page, 'Número da nota *', NOVA_NOTA) };
      const entOff = await page.$eval(await campo(page, 'Entrega que a nota cobre (opcional)', NOVA_NOTA), e => e.disabled);
      const recOff = await page.$eval(await campo(page, 'Valor recebido (R$)', NOVA_NOTA), e => e.disabled);
      const maxEmissao = await page.$eval(await campo(page, 'Dia da emissão *', NOVA_NOTA), e => e.max);
      confere('de partida: nenhum empenho escolhido (são 3 ativos), a empresa da ata (ACN), a emissão é hoje (e não passa de hoje), a entrega fica desligada e o valor recebido também (sem dia de pagamento)', ini.empenho === '' && ini.empresa === 'ACN' && ini.emissao === dia(0) && maxEmissao === dia(0) && ini.numero === '' && entOff && recOff, JSON.stringify({ ini, entOff, recOff, maxEmissao }));
      const opcoes = await page.$$eval(`${await campo(page, 'Empenho *', NOVA_NOTA)} option`, os => os.map(o => ({ t: o.textContent.trim(), v: o.value })));
      confere('o empenho oferece "Escolha o empenho…" e só os 3 ATIVOS (o cancelado 104 não)', opcoes[0].t === 'Escolha o empenho…' && opcoes[0].v === '' && JSON.stringify(opcoes.slice(1).map(o => o.t).sort()) === JSON.stringify(['2026NE000101', '2026NE000102', '2026NE000103']), JSON.stringify(opcoes));
      await foto(page, 'nota_nova');
      await escolher(page, 'Empenho *', eid(1), NOVA_NOTA); await espera(300);
      const entOpcoes = await page.$$eval(`${await campo(page, 'Entrega que a nota cobre (opcional)', NOVA_NOTA)} option`, os => os.map(o => o.textContent.trim()));
      confere('escolhido o 101, a entrega oferece "Nenhuma entrega em especial" e só a entrega 1 (a 2 está cancelada)', JSON.stringify(entOpcoes) === JSON.stringify(['Nenhuma entrega em especial', `Entrega 1 · ${br(dia(-3))}`]), JSON.stringify(entOpcoes));
      await preencherNota(page, { entrega: gid(1), numero: '1003', serie: '1', emissao: dia(-1), valor: '7500,50', previsto: dia(15), obs: 'Nota de teste' });
      const mostrado = await valorDe(page, 'Valor da nota (R$) *', NOVA_NOTA);
      confere('o campo do valor mostra o milhar com ponto e os centavos com vírgula', mostrado === '7.500,50', mostrado);
      await gravarNaJanela(page, NOVA_NOTA, 'Lançar nota', 300);
      await esperarSumir(page, NOVA_NOTA); await espera(800);
      const ch = chamadas(S, 'nota'); const p = ch.length ? ch[0].corpo.p_dados : {};
      confere('o que vai ao banco: nota NOVA (sem código nem carimbo), com o empenho, a entrega, os dados, o valor em número e os campos vazios como texto vazio — sem chave de arquivo',
        ch.length === 1 && ch[0].corpo.p_id === null && ch[0].corpo.p_atualizado_em === null && p.empenho_id === eid(1) && p.entrega_id === gid(1) && p.numero === '1003' && p.serie === '1' && p.empresa === 'ACN'
        && p.data_emissao === dia(-1) && Number(p.valor_total) === 7500.5 && p.pagamento_previsto_em === dia(15) && p.pago_em === '' && p.valor_pago === '' && p.observacao === 'Nota de teste' && !('pdf_arquivo' in p) && !('xml_arquivo' in p), JSON.stringify(ch));
      confere('o aviso verde diz "Nota 1003 (série 1) lançada." e nenhuma faixa de atenção aparece', (await toasts(page)).some(t => /Nota 1003 \(série 1\) lançada\./.test(t)) && !(await page.evaluate(() => /foi gravada, mas atenção/.test(document.querySelector('.acn-ct-painel').innerText))), JSON.stringify(await toasts(page)));
      const l = await linhasDasNotas(page);
      confere('a lista foi relida: a 1003 é a primeira (emissão de ontem), ligada à entrega 1, "A receber" daqui a 15 dias', l.length === 5 && JSON.stringify(l[0].celulas) === JSON.stringify(['1003 · série 1 ACN', '2026NE000101 Entrega 1', br(dia(-1)), 'R$ 7.500,50', `A receber previsto até ${br(dia(15))} · em 15 dias`, '—', 'Abrir Pagamento']), JSON.stringify(l[0] && l[0].celulas));
      const k = await kpis(page);
      confere('os KPIs acompanham: 5 notas ativas, 4 a receber e o faturado sobe para R$ 32.201,00', k[0].val === '5' && k[1].val === '4' && k[3].val === 'R$ 32.201,00', JSON.stringify(k));
      const dado = await page.evaluate(() => [...document.querySelectorAll('.acn-ct-dado')].map(x => x.innerText.replace(/\s+/g, ' ').trim()).find(t => t.startsWith('Notas fiscais')));
      confere('o alto da página também: "5 notas · 4 a receber (1 atrasada) · 1 paga · faturado R$ 32.201,00"', !!dado && dado.includes('5 notas · 4 a receber (1 atrasada) · 1 paga · faturado R$ 32.201,00'), dado);
      const J = JANELA_DA_NOTA('Nota 1003 (série 1)');
      await abrirNotaDaLista(page, '1003', J);
      const h = await historicoDaNota(page, J);
      confere('a nota nova abre com o histórico: "ZZTESTE lançou a nota 1003 (série 1) do empenho 2026NE000101, entrega 1"', h.length === 1 && /ZZTESTE lançou a nota 1003 \(série 1\) do empenho 2026NE000101, entrega 1$/.test(h[0]), JSON.stringify(h));
      await clicarBotao(page, 'Cancelar', `${J} .acn-modal-rodape`); await espera(300);
      await clicarAbaDeDentro(page, 'Empenhos e entregas'); await espera(500);
      const e1 = (await linhasDaTabela(page, 'Empenho (NE)')).find(r => r.celulas[0].startsWith('2026NE000101'));
      confere('na lista de empenhos o 101 passa a ter "Notas (3)" (1001, 1002 e a 1003; a cancelada não conta)', e1 && e1.celulas[8] === 'Abrir Entregas (1) Notas (3)', JSON.stringify(e1));
      confere('uma só gravação foi ao banco: a função das notas', gravadas(gravacoes).length === 1 && /licitacao_nota_gravar/.test(gravadas(gravacoes)[0].url), JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidorDeNotas();
    await cenario('N3 O que a tela recusa antes de ir ao banco: empenho, número, valor, dias, nota repetida (com e sem zeros à esquerda); a mesma nota de OUTRA empresa passa', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA); await abrirAbaDasNotas(page);
      await abrirLancarNota(page);
      const recusa = async () => { await gravarNaJanela(page, NOVA_NOTA, 'Lançar nota', 350); const f = await faixasVermelhas(page, NOVA_NOTA); return f.length ? f[0].replace(/\s+/g, ' ') : ''; };
      const r = [];
      r.push(['sem empenho', await recusa(), 'Escolha o empenho a que a nota pertence.']);
      await preencherNota(page, { empenho: eid(1) });
      r.push(['sem número', await recusa(), 'O número da nota é obrigatório.']);
      await preencherNota(page, { numero: '1003' });
      r.push(['sem valor', await recusa(), 'Diga o valor da nota.']);
      await preencherNota(page, { valor: '0' });
      r.push(['valor zero', await recusa(), 'O valor da nota tem de ser maior que zero.']);
      await preencherNota(page, { valor: '1000', emissao: dia(2) });
      r.push(['emissão no futuro', await recusa(), `O dia da emissão (${br(dia(2))}) não pode ser no futuro nem antes de 2000. Confira o dia.`]);
      await preencherNota(page, { emissao: '' });
      r.push(['sem emissão', await recusa(), 'O dia da emissão da nota é obrigatório.']);
      await preencherNota(page, { emissao: dia(-1), previsto: dia(-3) });
      r.push(['previsto antes da emissão', await recusa(), 'O pagamento previsto não pode ser antes da emissão da nota.']);
      await preencherNota(page, { previsto: '', pago: dia(2) });
      r.push(['pago no futuro', await recusa(), 'O dia do pagamento está no futuro. Registre só o pagamento que já aconteceu.']);
      await preencherNota(page, { pago: dia(-3) });
      r.push(['pago antes da emissão', await recusa(), 'O dia do pagamento não pode ser antes da emissão da nota.']);
      await preencherNota(page, { pago: '' });
      const recOff = await page.$eval(await campo(page, 'Valor recebido (R$)', NOVA_NOTA), e => e.disabled);
      await preencherNota(page, { numero: '1002' });
      r.push(['nota repetida', await recusa(), 'A nota 1002 da ACN já está lançada nesta ata ou contrato, empenho 2026NE000101. Confira o número, a série ou a empresa.']);
      await preencherNota(page, { numero: '01002' });
      r.push(['nota repetida com zeros à esquerda', await recusa(), 'A nota 1002 da ACN já está lançada nesta ata ou contrato, empenho 2026NE000101. Confira o número, a série ou a empresa.']);
      await preencherNota(page, { numero: '1001', serie: '01' });
      r.push(['nota repetida com série em outra grafia', await recusa(), 'A nota 1001 (série 1) da ACN já está lançada nesta ata ou contrato, empenho 2026NE000101. Confira o número, a série ou a empresa.']);
      for (const [nome, veio, quer] of r) confere(`a tela recusa: ${nome}`, veio === quer, JSON.stringify({ veio, quer }));
      confere('o valor recebido fica desligado enquanto não há dia de pagamento', recOff);
      confere('nenhuma dessas recusas foi ao banco e a janela segue aberta', chamadas(S, 'nota').length === 0 && gravadas(gravacoes).length === 0 && !!(await page.$(NOVA_NOTA)), JSON.stringify(gravadas(gravacoes).map(g => g.url)));
      await foto(page, 'nota_recusa_da_tela');
      // a mesma numeração em OUTRA empresa é outra nota: a tela deixa passar e o banco aceita
      await preencherNota(page, { numero: '1002', serie: '', empresa: 'Detech' });
      await gravarNaJanela(page, NOVA_NOTA, 'Lançar nota', 300);
      await esperarSumir(page, NOVA_NOTA); await espera(700);
      const ch = chamadas(S, 'nota');
      confere('o número 1002 da Detech passa (a repetição é por empresa + série + número): a janela fecha e vai UMA gravação com a empresa Detech', ch.length === 1 && ch[0].corpo.p_dados.empresa === 'Detech' && ch[0].corpo.p_dados.numero === '1002' && (await numerosDasNotas(page)).filter(n => n === '1002').length === 2, JSON.stringify(ch.map(c => c.corpo.p_dados)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidorDeNotas();
    await cenario('N4 O que a tela faz com cada recusa do banco: nota repetida em outra ata, nota mexida por outra pessoa, lista velha, resposta vazia e servidor lento; o clique duplo grava uma vez só', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      const chamou = () => chamadas(S, 'nota').length;
      await abrirPagina(page, ATA); await abrirAbaDasNotas(page);
      // ── A: a repetição que só o banco enxerga (a 9001 da Detech é do contrato, que é outra página) ──
      await abrirLancarNota(page);
      await preencherNota(page, { empenho: eid(1), numero: '9001', empresa: 'Detech', valor: '1000' });
      await gravarNaJanela(page, NOVA_NOTA, 'Lançar nota', 900);
      let f = await faixaDaJanela(page, NOVA_NOTA);
      confere('a nota repetida em OUTRA ata a tela deixa ir e o banco recusa dizendo onde ela já está: a frase dele em vermelho, sem botão de releitura, janela aberta',
        chamou() === 1 && f.aberto && f.texto === 'A nota 9001 da Detech já está lançada na ata ou contrato 45/2025, empenho 2026NE000201. Confira o número, a série ou a empresa.' && f.botoes.length === 0, JSON.stringify(f));
      await foto(page, 'nota_recusa_do_banco');
      await preencherNota(page, { numero: '9002' });
      await gravarNaJanela(page, NOVA_NOTA, 'Lançar nota', 300);
      await esperarSumir(page, NOVA_NOTA); await espera(800);
      confere('corrigido o número, a MESMA janela grava e fecha: a 9002 entra na lista e o aviso verde diz "Nota 9002 lançada."', chamou() === 2 && (await numerosDasNotas(page)).includes('9002') && (await toasts(page)).some(t => /Nota 9002 lançada\./.test(t)), JSON.stringify({ n: chamou(), l: await numerosDasNotas(page), t: await toasts(page) }));

      // ── B: outra pessoa mexeu na nota depois que a janela abriu (LN003): fecha e lê de novo ──
      const J2 = JANELA_DA_NOTA('Nota 1002');
      await abrirNotaDaLista(page, '1002', J2);
      const carimboNovo = '2026-11-30T16:00:00.000001+00:00';
      S.notas.find(n => n.id === nid(2)).atualizado_em = carimboNovo;   // "outra pessoa" mexeu agora
      let leituras = S.leituras;
      await digitar(page, 'Observação (opcional)', 'Ligar para o órgão', J2);
      await gravarNaJanela(page, J2, 'Salvar alterações', 900);
      f = await faixaDaJanela(page, J2);
      confere('a nota que outra pessoa mexeu (LN003) é recusada com a frase do banco e o botão "Fechar e ler de novo" (a nota em si mudou: a janela tem de fechar)', f.aberto && f.texto === 'Outra pessoa mexeu nesta nota depois que você abriu. Releia e faça de novo.' && JSON.stringify(f.botoes) === JSON.stringify(['Fechar e ler de novo']), JSON.stringify(f));
      await clicarBotao(page, 'Fechar e ler de novo', `${J2} .acn-faixa`); await espera(900);
      confere('"Fechar e ler de novo" fecha a janela e a página lê tudo de novo', !(await page.$(J2)) && S.leituras > leituras, JSON.stringify({ antes: leituras, depois: S.leituras }));
      await abrirNotaDaLista(page, '1002', J2);
      await digitar(page, 'Observação (opcional)', 'Ligar para o órgão', J2);
      await gravarNaJanela(page, J2, 'Salvar alterações', 300);
      await esperarSumir(page, J2); await espera(800);
      let ult = chamadas(S, 'nota')[chamou() - 1].corpo;
      confere('a janela nova leva o carimbo novo e a correção passa: só a observação vai ao banco', ult.p_id === nid(2) && ult.p_atualizado_em === carimboNovo && Object.keys(ult.p_dados).join() === 'observacao' && ult.p_dados.observacao === 'Ligar para o órgão', JSON.stringify(ult));

      // ── C: a lista de entregas estava velha (LN022): "Ler os dados de novo" lê sem fechar e sem perder o digitado ──
      await abrirLancarNota(page);
      await preencherNota(page, { empenho: eid(1), entrega: gid(1), numero: '1010', valor: '500' });
      S.respostaDaProximaNota = { ok: false, codigo: 'LN022', erro: 'Escolha uma entrega deste mesmo empenho (talvez a lista de entregas esteja antiga). Releia e faça de novo.', reler: true };
      leituras = S.leituras;
      await gravarNaJanela(page, NOVA_NOTA, 'Lançar nota', 900);
      f = await faixaDaJanela(page, NOVA_NOTA);
      confere('a lista velha de entregas (LN022): a frase do banco e o botão "Ler os dados de novo" (o digitado vale, então a janela não fecha)', f.aberto && /^Escolha uma entrega deste mesmo empenho/.test(f.texto) && JSON.stringify(f.botoes) === JSON.stringify(['Ler os dados de novo']), JSON.stringify(f));
      await clicarBotao(page, 'Ler os dados de novo', `${NOVA_NOTA} .acn-faixa`); await espera(900);
      const numeroDigitado = await valorDe(page, 'Número da nota *', NOVA_NOTA), valorDigitado = await valorDe(page, 'Valor da nota (R$) *', NOVA_NOTA);
      confere('"Ler os dados de novo" lê a página de novo sem fechar a janela nem perder o que foi digitado (número, valor e a entrega escolhida)',
        S.leituras > leituras && !!(await page.$(NOVA_NOTA)) && numeroDigitado === '1010' && ['500', '500,00'].includes(valorDigitado) && (await valorDe(page, 'Entrega que a nota cobre (opcional)', NOVA_NOTA)) === gid(1), JSON.stringify({ numeroDigitado, valorDigitado }));

      // ── D: o banco responde sem dizer o quê, depois o servidor demora, e na terceira vez grava (a mesma janela, o mesmo digitado) ──
      S.respostaDaProximaNota = { ok: false };
      await gravarNaJanela(page, NOVA_NOTA, 'Lançar nota', 900);
      f = await faixaDaJanela(page, NOVA_NOTA);
      confere('uma resposta sem o que era esperado diz "O banco não respondeu o que era esperado." (sem botão) e a janela segue aberta', f.aberto && f.texto === 'O banco não respondeu o que era esperado.' && f.botoes.length === 0, JSON.stringify(f));
      S.respostaDaProximaNota = { __http: { status: 500, body: { code: '57014', message: 'canceling statement due to statement timeout', details: null, hint: null } } };
      await gravarNaJanela(page, NOVA_NOTA, 'Lançar nota', 900);
      f = await faixaDaJanela(page, NOVA_NOTA);
      confere('o servidor que demora (erro 500, "statement timeout") vira a frase em português, sem botão, e a janela segue aberta', f.aberto && f.texto === 'O servidor demorou demais para responder. Tente de novo em instantes.' && f.botoes.length === 0, JSON.stringify(f));
      const antesDaTerceira = chamou();
      await gravarNaJanela(page, NOVA_NOTA, 'Lançar nota', 300);
      await esperarSumir(page, NOVA_NOTA); await espera(800);
      ult = chamadas(S, 'nota')[chamou() - 1].corpo;
      confere('na terceira tentativa a mesma janela grava (com a entrega escolhida) e fecha: a 1010 entra na lista, ligada à entrega 1', chamou() === antesDaTerceira + 1 && ult.p_dados.numero === '1010' && ult.p_dados.entrega_id === gid(1) && (await linhasDasNotas(page)).some(r => r.celulas[0].startsWith('1010') && r.celulas[1] === '2026NE000101 Entrega 1'), JSON.stringify({ ult, l: (await linhasDasNotas(page)).map(r => r.celulas.slice(0, 2)) }));

      // ── E: o clique duplo no "Lançar nota" grava uma vez só ──
      await abrirLancarNota(page);
      await preencherNota(page, { empenho: eid(1), numero: '1012', valor: '300' });
      const antesDoDuplo = chamou();
      await page.evaluate((j) => { const b = [...document.querySelector(j + ' .acn-modal-rodape').querySelectorAll('button')].find(x => x.innerText.trim() === 'Lançar nota'); b.click(); b.click(); }, NOVA_NOTA);
      await esperarSumir(page, NOVA_NOTA); await espera(800);
      confere('dois cliques seguidos em "Lançar nota" mandam UMA gravação só e a nota entra uma vez na lista', chamou() === antesDoDuplo + 1 && (await numerosDasNotas(page)).filter(n => n === '1012').length === 1, JSON.stringify({ chamadas: chamou() - antesDoDuplo, l: await numerosDasNotas(page) }));
      confere('só a função das notas foi chamada em todo o cenário (nenhuma outra gravação)', gravadas(gravacoes).every(g => /licitacao_nota_gravar/.test(g.url)) && gravadas(gravacoes).length === chamou(), JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidorDeNotas();
    await cenario('N5 Corrigir uma nota: o que a janela mostra, "nada mudou", só o que mudou vai ao banco, o histórico, o Esc que pergunta e os avisos do banco (nota antes do empenho, recebido maior que a nota)', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      const chamou = () => chamadas(S, 'nota').length;
      await abrirPagina(page, ATA); await abrirAbaDasNotas(page);
      const J2 = JANELA_DA_NOTA('Nota 1002');
      await abrirNotaDaLista(page, '1002', J2);
      const j = await lerJanelaDaNota(page, J2);
      confere('a nota aberta: foco na janela, todo campo com rótulo, os cinco grupos (o Histórico por último) e os mesmos onze rótulos da nota nova', !!j && j.foco && j.semLabel === 0 && JSON.stringify(j.legendas) === JSON.stringify(['A nota', 'Pagamento', 'Arquivos da nota', 'Observação', 'Histórico da nota']) && j.lab.length === 11, JSON.stringify(j));
      confere('o rodapé tem "Cancelar esta nota", "Cancelar" e "Salvar alterações", todos ligados', JSON.stringify(j.rodape.map(b => [b.t, b.off])) === JSON.stringify([['Cancelar esta nota', false], ['Cancelar', false], ['Salvar alterações', false]]), JSON.stringify(j.rodape));
      const v = {
        empenho: await valorDe(page, 'Empenho *', J2), empresa: await valorDe(page, 'Empresa que emitiu *', J2), numero: await valorDe(page, 'Número da nota *', J2), serie: await valorDe(page, 'Série (opcional)', J2),
        emissao: await valorDe(page, 'Dia da emissão *', J2), valor: await valorDe(page, 'Valor da nota (R$) *', J2), previsto: await valorDe(page, 'Pagamento previsto até', J2), pago: await valorDe(page, 'Pago em', J2), obs: await valorDe(page, 'Observação (opcional)', J2),
      };
      const empOff = await page.$eval(await campo(page, 'Empenho *', J2), e => e.disabled), recOff = await page.$eval(await campo(page, 'Valor recebido (R$)', J2), e => e.disabled);
      confere('os campos vêm com o que está gravado; o empenho fica travado (para trocar, cancela-se a nota) e o valor recebido também (sem dia de pagamento)',
        v.empenho === eid(1) && v.empresa === 'ACN' && v.numero === '1002' && v.serie === '' && v.emissao === dia(-10) && ['5.500,50', '5.500,5', '5500.5'].includes(v.valor) && v.previsto === dia(10) && v.pago === '' && v.obs === '' && empOff && recOff, JSON.stringify({ v, empOff, recOff }));
      const texto = await textoDaJanela(page, J2);
      confere('a janela diz a situação do pagamento, quem lançou, o histórico e a dica de cancelar', texto.includes('Situação do pagamento:') && texto.includes('A receber') && texto.includes(`previsto até ${br(dia(10))} · em 10 dias`) && texto.includes('Lançada por Fulano em 22/11/2026.') && texto.includes('Cancelar guarda o motivo e libera o número para ser lançado de novo; nada se apaga.'), texto.slice(-600));

      // ── salvar sem mudar nada ──
      await gravarNaJanela(page, J2, 'Salvar alterações', 300);
      await esperarSumir(page, J2); await espera(800);
      let ch = chamadas(S, 'nota');
      confere('salvar sem mudar nada manda "{}" ao banco com o carimbo da nota; o aviso diz "Nada mudou nesta nota." e a janela fecha', ch.length === 1 && ch[0].corpo.p_id === nid(2) && ch[0].corpo.p_atualizado_em === STAMP_N && JSON.stringify(ch[0].corpo.p_dados) === '{}' && (await toasts(page)).some(t => /Nada mudou nesta nota\./.test(t)), JSON.stringify(ch));

      // ── corrigir o valor e a observação ──
      await abrirNotaDaLista(page, '1002', J2);
      await digitar(page, 'Valor da nota (R$) *', '6000', J2); await digitar(page, 'Observação (opcional)', 'Conferir com o órgão', J2);
      await gravarNaJanela(page, J2, 'Salvar alterações', 300);
      await esperarSumir(page, J2); await espera(800);
      ch = chamadas(S, 'nota'); const p = ch[1] ? ch[1].corpo.p_dados : {};
      confere('corrigir o valor e a observação: só essas duas chaves vão ao banco (o resto da nota não é reenviado)', ch.length === 2 && Object.keys(p).sort().join() === 'observacao,valor_total' && p.observacao === 'Conferir com o órgão' && Number(p.valor_total) === 6000 && ch[1].corpo.p_id === nid(2), JSON.stringify(ch[1]));
      const l1002 = (await linhasDasNotas(page)).find(r => r.celulas[0].startsWith('1002'));
      confere('o aviso diz "Nota 1002 corrigida." e a lista e o faturado acompanham (R$ 6.000,00 na linha, R$ 25.200,00 no total)', (await toasts(page)).some(t => /Nota 1002 corrigida\./.test(t)) && !!l1002 && l1002.celulas[3] === 'R$ 6.000,00' && (await kpis(page))[3].val === 'R$ 25.200,00', JSON.stringify({ l1002, k: await kpis(page) }));
      await abrirNotaDaLista(page, '1002', J2);
      const h = await historicoDaNota(page, J2);
      confere('o histórico ganhou a linha da correção (a mais nova primeiro), sem número de dinheiro', h.length === 2 && /ZZTESTE editou a nota 1002: valor da nota, observação$/.test(h[0]) && /Fulano lançou a nota 1002/.test(h[1]), JSON.stringify(h));

      // ── o Esc com o que foi digitado pergunta antes ──
      await digitar(page, 'Observação (opcional)', 'Mais um texto', J2);
      await page.keyboard.press('Escape'); await espera(500);
      const pergunta = (await page.$('.acn-dialogo')) ? await page.$eval('.acn-dialogo', e => e.innerText.replace(/\s+/g, ' ')) : '';
      confere('o Esc com algo digitado e não gravado pergunta antes ("O que foi digitado ainda não foi gravado e se perde. Fechar mesmo assim?") e a janela segue aberta', /O que foi digitado ainda não foi gravado e se perde\. Fechar mesmo assim\?/.test(pergunta) && !!(await page.$(J2)), pergunta);
      await clicarBotao(page, 'Cancelar', '.acn-dialogo'); await espera(300);
      confere('"Cancelar" na pergunta mantém a janela e o que foi digitado', !(await page.$('.acn-dialogo')) && (await valorDe(page, 'Observação (opcional)', J2)) === 'Mais um texto');
      await page.keyboard.press('Escape'); await espera(500);
      await clicarBotao(page, 'Sim, continuar', '.acn-dialogo'); await espera(500);
      confere('"Sim, continuar" fecha a janela sem gravar nada', !(await page.$(J2)) && !(await page.$('.acn-dialogo')) && chamou() === 2);

      // ── a nota lançada ANTES do empenho: grava e avisa (o banco só avisa, nunca barra) ──
      await abrirLancarNota(page);
      await preencherNota(page, { empenho: eid(1), numero: '1004', emissao: dia(-10), valor: '2000' });
      await gravarNaJanela(page, NOVA_NOTA, 'Lançar nota', 300);
      await esperarSumir(page, NOVA_NOTA); await espera(900);
      const faixas = () => page.$$eval('.acn-ct-painel .acn-faixa.tom-erro', els => els.map(e => ({ texto: e.innerText.replace(/\s+/g, ' ').trim(), botoes: [...e.querySelectorAll('button')].map(b => b.innerText.trim()) })));
      let fx = await faixas();
      confere('a nota emitida antes do empenho é gravada e a aba mostra a faixa vermelha "Nota 1004 foi gravada, mas atenção:" com a frase do banco e o botão "Entendi"',
        fx.length === 1 && fx[0].texto.startsWith('Nota 1004 foi gravada, mas atenção:') && fx[0].texto.includes(`A nota é de ${br(dia(-10))} e o empenho 2026NE000101 é de ${br(dia(-6))}: a nota veio antes do empenho. Confira os dias. Ela foi registrada.`) && fx[0].botoes.includes('Entendi'), JSON.stringify(fx));
      await clicarBotao(page, 'Entendi', '.acn-ct-painel .acn-faixa'); await espera(300);
      confere('"Entendi" tira a faixa e a nota 1004 está na lista', (await faixas()).length === 0 && (await numerosDasNotas(page)).includes('1004'), JSON.stringify(await faixas()));

      // ── o valor recebido maior que o da nota ──
      const J3 = JANELA_DA_NOTA('Nota 2001');
      await abrirNotaDaLista(page, '2001', J3);
      await digitar(page, 'Valor recebido (R$)', '8500', J3);
      await gravarNaJanela(page, J3, 'Salvar alterações', 300);
      await esperarSumir(page, J3); await espera(900);
      ch = chamadas(S, 'nota'); const ultimo = ch[ch.length - 1].corpo;
      fx = await faixas();
      confere('corrigir só o valor recebido manda só essa chave; o recebido maior que a nota é gravado e a aba avisa "Nota 2001 foi gravada, mas atenção:" com a frase do banco',
        ultimo.p_id === nid(3) && Object.keys(ultimo.p_dados).join() === 'valor_pago' && fx.length === 1 && fx[0].texto.startsWith('Nota 2001 foi gravada, mas atenção:') && fx[0].texto.includes('O valor recebido é maior que o valor da nota. Confira. Foi registrado.'), JSON.stringify({ ultimo, fx }));
      const l2001 = (await linhasDasNotas(page)).find(r => r.celulas[0].startsWith('2001'));
      confere('a linha da 2001 e o KPI "Pagas" mostram o recebido de verdade (R$ 8.500,00)', l2001.celulas[3] === 'R$ 8.000,00 recebido R$ 8.500,00' && (await kpis(page))[2].sub === 'recebido R$ 8.500,00', JSON.stringify({ l2001, k: await kpis(page) }));
      confere('só a função das notas foi chamada (4 gravações: sem mudança, correção, nota antes do empenho e recebido maior)', gravadas(gravacoes).every(g => /licitacao_nota_gravar/.test(g.url)) && chamou() === 4, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidorDeNotas();
    await cenario('N6 Registrar o pagamento: a janela abre no "Pago em", só o dia vai ao banco, o valor recebido menor (retenção), tirar o pagamento e as somas acompanham', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA); await abrirAbaDasNotas(page);
      // ── A: o botão "Pagamento" da linha de uma nota a receber ──
      const J2 = JANELA_DA_NOTA('Nota 1002');
      await abrirNotaDaLista(page, '1002', J2, /^Pagamento$/);
      const seletorPago = await campo(page, 'Pago em', J2);
      const foco = await page.evaluate((s) => document.activeElement === document.querySelector(s), seletorPago);
      const lim = await page.evaluate((s) => { const e = document.querySelector(s); return { min: e.min, max: e.max }; }, seletorPago);
      confere('"Pagamento" abre a janela da nota com o cursor no "Pago em" (que vai do dia da emissão até hoje)', foco && lim.min === dia(-10) && lim.max === dia(0), JSON.stringify({ foco, lim }));
      await preencherNota(page, { pago: dia(-1) }, J2);
      const recLigado = await page.$eval(await campo(page, 'Valor recebido (R$)', J2), e => !e.disabled);
      const t = await textoDaJanela(page, J2);
      confere('com o dia preenchido o valor recebido liga e a janela já mostra a situação "Paga em …" (sem "depois do previsto": o previsto é daqui a 10 dias)', recLigado && t.includes('Situação do pagamento:') && t.includes(`em ${br(dia(-1))}`) && !t.includes('depois do previsto'), t.slice(-500));
      await gravarNaJanela(page, J2, 'Salvar alterações', 300);
      await esperarSumir(page, J2); await espera(900);
      let ch = chamadas(S, 'nota'); let p = ch.length ? ch[0].corpo.p_dados : {};
      confere('registrar o pagamento manda só o dia (a chave pago_em) e o aviso diz "Nota 1002 corrigida."', ch.length === 1 && Object.keys(p).join() === 'pago_em' && p.pago_em === dia(-1) && (await toasts(page)).some(x => /Nota 1002 corrigida\./.test(x)), JSON.stringify(ch));
      let l = (await linhasDasNotas(page)).find(r => r.celulas[0].startsWith('1002'));
      confere('a linha da 1002 vira "Paga em …" e perde o botão "Pagamento" (fica só "Abrir")', !!l && l.celulas[4] === `Paga em ${br(dia(-1))}` && l.celulas[6] === 'Abrir', JSON.stringify(l));
      let k = await kpis(page);
      confere('os KPIs: 2 a receber (a 3001 e a 1001 atrasada: R$ 11.200,00, com R$ 10.000,00 atrasados) e 2 pagas (recebido R$ 13.300,50 = 7.800,00 + 5.500,50)', k[1].val === '2' && k[1].sub === '1 atrasada: o pagamento previsto já passou · R$ 11.200,00 (R$ 10.000,00 atrasados)' && k[2].val === '2' && k[2].sub === 'recebido R$ 13.300,50', JSON.stringify(k));

      // ── B: o valor recebido menor que o da nota (retenção de imposto) ──
      const J5 = JANELA_DA_NOTA('Nota 3001');
      await abrirNotaDaLista(page, '3001', J5, /^Pagamento$/);
      await preencherNota(page, { pago: dia(-1), valorPago: '1150' }, J5);
      await gravarNaJanela(page, J5, 'Salvar alterações', 300);
      await esperarSumir(page, J5); await espera(900);
      ch = chamadas(S, 'nota'); p = ch[1] ? ch[1].corpo.p_dados : {};
      confere('com o valor recebido menor (retenção) vão o dia e o valor, e nenhum aviso aparece (receber menos que a nota é normal)', Object.keys(p).sort().join() === 'pago_em,valor_pago' && p.pago_em === dia(-1) && Number(p.valor_pago) === 1150 && (await page.$$('.acn-ct-painel .acn-faixa.tom-erro')).length === 0, JSON.stringify(p));
      l = (await linhasDasNotas(page)).find(r => r.celulas[0].startsWith('3001'));
      confere('a linha mostra o valor da nota e, embaixo, o recebido; o KPI "Pagas" soma o recebido de verdade (R$ 14.450,50)', !!l && l.celulas[3] === 'R$ 1.200,00 recebido R$ 1.150,00' && (await kpis(page))[2].sub === 'recebido R$ 14.450,50', JSON.stringify({ l, k: await kpis(page) }));

      // ── C: tirar o pagamento (a nota paga volta a "a receber" ou "atrasada" e perde o valor recebido) ──
      const J3 = JANELA_DA_NOTA('Nota 2001');
      await abrirNotaDaLista(page, '2001', J3);
      const antes = { pago: await valorDe(page, 'Pago em', J3), rec: await valorDe(page, 'Valor recebido (R$)', J3) };
      await preencherNota(page, { pago: '' }, J3);
      const depois = { rec: await valorDe(page, 'Valor recebido (R$)', J3), desligado: await page.$eval(await campo(page, 'Valor recebido (R$)', J3), e => e.disabled) };
      confere('apagar o "Pago em" desliga e esvazia o "Valor recebido" junto (nota sem pagamento não tem valor recebido)', antes.pago === dia(-2) && ['7.800,00', '7.800', '7800'].includes(antes.rec) && depois.rec === '' && depois.desligado, JSON.stringify({ antes, depois }));
      await gravarNaJanela(page, J3, 'Salvar alterações', 300);
      await esperarSumir(page, J3); await espera(900);
      ch = chamadas(S, 'nota'); p = ch[2] ? ch[2].corpo.p_dados : {};
      confere('tirar o pagamento manda o dia e o valor recebido vazios (o banco entende como "retirar")', Object.keys(p).sort().join() === 'pago_em,valor_pago' && p.pago_em === '' && p.valor_pago === '', JSON.stringify(p));
      l = (await linhasDasNotas(page)).find(r => r.celulas[0].startsWith('2001'));
      k = await kpis(page);
      confere('a 2001 volta a "Atrasada" (o previsto foi há 5 dias), com o botão "Pagamento" de volta, e o KPI "Pagas" fica com 2 e recebido R$ 6.650,50', !!l && /^Atrasada venceu em /.test(l.celulas[4]) && l.celulas[6] === 'Abrir Pagamento' && k[2].val === '2' && k[2].sub === 'recebido R$ 6.650,50', JSON.stringify({ l, k }));
      await abrirNotaDaLista(page, '2001', J3);
      const h = await historicoDaNota(page, J3);
      confere('o histórico da 2001 diz "pagamento retirado" (sem número de dinheiro)', /ZZTESTE editou a nota 2001: pagamento retirado$/.test(h[0] || ''), JSON.stringify(h));
      await clicarBotao(page, 'Cancelar', `${J3} .acn-modal-rodape`); await espera(300);
      confere('só a função das notas foi chamada (3 gravações: pagamento, retenção e pagamento retirado)', gravadas(gravacoes).every(g => /licitacao_nota_gravar/.test(g.url)) && chamadas(S, 'nota').length === 3, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidorDeNotas();
    await cenario('N7 Cancelar uma nota: a pergunta do motivo, o motivo curto, o número que fica livre, a nota paga que não se cancela, a recusa do banco e a nota cancelada que só se lê', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA); await abrirAbaDasNotas(page);
      const J2 = JANELA_DA_NOTA('Nota 1002');
      await abrirNotaDaLista(page, '1002', J2);
      // ── A: a pergunta do motivo ──
      await clicarBotao(page, 'Cancelar esta nota', J2); await esperarPergunta(page);
      const perg = await page.$eval('.acn-dialogo', e => e.innerText.replace(/\s+/g, ' '));
      confere('"Cancelar esta nota" pergunta o motivo, explicando que a linha continua guardada e o número fica livre', perg.includes('Cancelar a nota 1002?') && perg.includes('A linha continua guardada, com o motivo, e o número dela fica livre para ser lançado de novo.') && perg.includes('Diga o motivo do cancelamento (5 letras ou mais):'), perg);
      await clicarBotao(page, 'Cancelar', '.acn-dialogo'); await espera(400);
      confere('"Cancelar" na pergunta não grava nada e a janela segue aberta', !(await page.$('.acn-dialogo')) && !!(await page.$(J2)) && chamadas(S, 'cancelar_nota').length === 0);
      // ── B: o motivo curto ──
      await clicarBotao(page, 'Cancelar esta nota', J2); await esperarPergunta(page);
      await page.type('.acn-dialogo-campo', 'abc');
      await clicarBotao(page, 'Confirmar', '.acn-dialogo'); await espera(500);
      let f = await faixaDaJanela(page, J2);
      confere('um motivo de menos de 5 letras é recusado na tela, com a frase certa, e nada vai ao banco', f.aberto && f.texto === 'Diga o motivo do cancelamento (5 letras ou mais).' && chamadas(S, 'cancelar_nota').length === 0, JSON.stringify(f));
      // ── C: cancelar de verdade ──
      await clicarBotao(page, 'Cancelar esta nota', J2); await esperarPergunta(page);
      await page.type('.acn-dialogo-campo', 'Número digitado errado');
      await clicarBotao(page, 'Confirmar', '.acn-dialogo'); await espera(300);
      await esperarSumir(page, J2); await espera(900);
      const c = chamadas(S, 'cancelar_nota');
      confere('o cancelamento vai ao banco com a nota, o motivo e o carimbo; o aviso diz "Nota 1002 cancelada."', c.length === 1 && c[0].corpo.p_id === nid(2) && c[0].corpo.p_motivo === 'Número digitado errado' && c[0].corpo.p_atualizado_em === STAMP_N && (await toasts(page)).some(x => /Nota 1002 cancelada\./.test(x)), JSON.stringify(c));
      const k = await kpis(page), nums = await numerosDasNotas(page);
      confere('a lista e os números acompanham: 3 notas ativas (2 canceladas), 2 a receber e faturado R$ 19.200,00', nums.length === 3 && !nums.includes('1002') && k[0].val === '3' && k[0].sub === '2 canceladas' && k[1].val === '2' && k[3].val === 'R$ 19.200,00', JSON.stringify({ nums, k }));
      // o número fica livre: lançar a 1002 de novo passa na tela e no banco
      await abrirLancarNota(page);
      await preencherNota(page, { empenho: eid(1), numero: '1002', valor: '5500,50' });
      await gravarNaJanela(page, NOVA_NOTA, 'Lançar nota', 300);
      await esperarSumir(page, NOVA_NOTA); await espera(900);
      confere('o número da nota cancelada fica livre: a 1002 pode ser lançada de novo (a tela e o banco aceitam)', chamadas(S, 'nota').length === 1 && (await numerosDasNotas(page)).filter(n => n === '1002').length === 1 && (await kpis(page))[0].val === '4', JSON.stringify({ l: await numerosDasNotas(page) }));
      // ── D: a nota paga não se cancela ──
      const J3 = JANELA_DA_NOTA('Nota 2001');
      await abrirNotaDaLista(page, '2001', J3);
      const r3 = await lerJanelaDaNota(page, J3), botaoCancelar = r3.rodape.find(b => b.t === 'Cancelar esta nota'), texto3 = await textoDaJanela(page, J3);
      confere('a nota paga: "Cancelar esta nota" fica desligado, com a dica dizendo por quê (tire o pagamento antes) e a mesma frase no texto da janela',
        !!botaoCancelar && botaoCancelar.off && botaoCancelar.title === `A nota 2001 tem o pagamento registrado (${br(dia(-2))}). Tire o pagamento (editando a nota) antes de cancelar.` && texto3.includes(`Esta nota não pode ser cancelada agora: A nota 2001 tem o pagamento registrado (${br(dia(-2))}).`), JSON.stringify(botaoCancelar));
      await clicarBotao(page, 'Cancelar', `${J3} .acn-modal-rodape`); await espera(300);
      // ── E: o banco recusa (outra pessoa registrou o pagamento depois que a janela abriu): LN042 ──
      const J5 = JANELA_DA_NOTA('Nota 3001');
      await abrirNotaDaLista(page, '3001', J5);
      S.notas.find(n => n.id === nid(5)).pago_em = dia(-1);   // sem mexer no carimbo: quem recusa aqui é a regra do pagamento
      const leituras = S.leituras;
      await clicarBotao(page, 'Cancelar esta nota', J5); await esperarPergunta(page);
      await page.type('.acn-dialogo-campo', 'Lançada por engano');
      await clicarBotao(page, 'Confirmar', '.acn-dialogo'); await espera(900);
      f = await faixaDaJanela(page, J5);
      confere('o banco recusa a nota que ganhou o pagamento (LN042): a frase dele e "Ler os dados de novo" (a janela fica aberta)', f.aberto && f.texto === `A nota 3001 tem o pagamento registrado (${br(dia(-1))}). Tire o pagamento (editando a nota) antes de cancelar.` && JSON.stringify(f.botoes) === JSON.stringify(['Ler os dados de novo']), JSON.stringify(f));
      await clicarBotao(page, 'Ler os dados de novo', `${J5} .acn-faixa`); await espera(900);
      const l5 = (await linhasDasNotas(page)).find(r => r.celulas[0].startsWith('3001'));
      confere('"Ler os dados de novo" lê a página (a linha da 3001 passa a "Paga") e a janela segue aberta', S.leituras > leituras && !!(await page.$(J5)) && !!l5 && l5.celulas[4].startsWith('Paga'), JSON.stringify(l5));
      await clicarBotao(page, 'Cancelar', `${J5} .acn-modal-rodape`); await espera(300);
      // ── F: a nota cancelada só se lê ──
      await clicarChip(page, 'Mostrar', 'Canceladas 2'); await espera(300);
      const J0 = JANELA_DA_NOTA('Nota 1000 · cancelada');
      await abrirNotaDaLista(page, '1000', J0);
      const r0 = await lerJanelaDaNota(page, J0), h0 = await historicoDaNota(page, J0), faixa0 = await faixaDaJanela(page, J0), arquivos0 = (await page.$$(`${J0} input[type=file]`)).length;
      confere('a nota cancelada: o nome da janela diz "· cancelada", os campos ficam travados, o rodapé só tem "Fechar" e a faixa vermelha conta quando, quem e por quê',
        r0.todosTravados && JSON.stringify(r0.rodape.map(b => b.t)) === JSON.stringify(['Fechar']) && /^Nota cancelada em .* por Beltrano\. Motivo: Lançada no empenho errado\. Ela não se altera, e o número dela ficou livre; se a nota existe de verdade, lance-a de novo\.$/.test(faixa0.texto), JSON.stringify({ r0, faixa0 }));
      confere('o histórico da cancelada traz o cancelamento com o motivo (o mais novo primeiro) e a criação', h0.length === 2 && /Beltrano cancelou a nota \(Lançada no empenho errado\)$/.test(h0[0]) && /Fulano lançou a nota 1000/.test(h0[1]), JSON.stringify(h0));
      confere('a cancelada não tem campo de arquivo (só leitura)', arquivos0 === 0, String(arquivos0));
      await clicarBotao(page, 'Fechar', `${J0} .acn-modal-rodape`); await espera(300);
      confere('só 3 gravações foram ao banco: o cancelamento da 1002, o lançamento dela de novo e o cancelamento recusado da 3001', gravadas(gravacoes).length === 3 && chamadas(S, 'cancelar_nota').length === 2 && chamadas(S, 'nota').length === 1, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidorDeNotas();
    await cenario('N8 O PDF e o XML da nota: a escolha na janela, o que a tela recusa, o envio ao bucket privado antes da gravação, a falha do envio, o arquivo reaproveitado, retirar e trocar, e o link que só pede o endereço no clique', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      const pdf = arquivoDeMentira('DANFE teste 1010.pdf', 2048), xml = arquivoDeMentira('nfe-1010.xml', 3000);
      const txt = arquivoDeMentira('anotacoes.txt', 100), vazio = arquivoDeMentira('vazio.pdf', 0), grande = arquivoDeMentira('grande.pdf', 21 * 1024 * 1024);
      // o que cada bloco de arquivo (o PDF e o XML) mostra: o rótulo, o que está escolhido ou gravado, os botões, o campo de escolher e o erro
      const blocos = (janela) => page.$$eval(`${janela} .acn-ct-arquivo`, els => els.map(e => ({
        rotulo: e.querySelector('.acn-ct-arquivo-rotulo').innerText.trim(),
        atual: [...e.querySelectorAll('.acn-ct-arquivo-atual')].map(x => x.innerText.replace(/\s+/g, ' ').trim()).join(' | '),
        botoes: [...e.querySelectorAll('button')].map(b => b.innerText.trim()),
        campo: e.querySelector('input[type=file]') ? e.querySelector('input[type=file]').getAttribute('aria-label') : null,
        erro: e.querySelector('[role=alert]') ? e.querySelector('[role=alert]').innerText.trim() : '',
      })));
      const noBloco = (janela, i, rotulo) => page.evaluate((j, n, r) => { const bloco = document.querySelector(j).querySelectorAll('.acn-ct-arquivo')[n]; const b = [...bloco.querySelectorAll('button')].find(x => x.innerText.trim() === r); if (!b) throw new Error('botão não achado no bloco ' + n + ': ' + r); b.click(); }, janela, i, rotulo);
      const pref = `licitacoes/${V[0].id}/instrumentos/${ATA}/notas/`;
      await abrirPagina(page, ATA); await abrirAbaDasNotas(page);
      // ── A: os links que já existem na lista (o nome que a pessoa deu é a dica; nada foi pedido ao armazenamento) ──
      const titulos = await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-ct-painel tbody tr')].find(x => x.children[0].innerText.trim().startsWith('1001')); return [...tr.querySelectorAll('a')].map(a => ({ t: a.innerText.trim(), title: a.getAttribute('title') })); });
      confere('a 1001 mostra os links "PDF" e "XML" com o nome do arquivo na dica, e a página ainda não pediu nenhum endereço ao armazenamento', JSON.stringify(titulos) === JSON.stringify([{ t: 'PDF', title: 'DANFE 1001.pdf' }, { t: 'XML', title: 'NFe 1001.xml' }]) && S.assinaturas.length === 0, JSON.stringify({ titulos, ass: S.assinaturas.length }));
      // ── B: a nota nova, antes de escolher qualquer arquivo ──
      await abrirLancarNota(page);
      await preencherNota(page, { empenho: eid(1), numero: '1010', valor: '900' });
      let b = await blocos(NOVA_NOTA);
      confere('os dois blocos de arquivo começam vazios: "PDF da nota (DANFE)" e "XML da nota", cada um com o campo de escolher e a dica dos 20 MB',
        b.length === 2 && b[0].rotulo === 'PDF da nota (DANFE)' && b[1].rotulo === 'XML da nota' && b[0].campo === 'Escolher o PDF da nota' && b[1].campo === 'Escolher o XML da nota' && b[0].atual === '' && b[1].atual === ''
        && (await textoDaJanela(page, NOVA_NOTA)).includes('Cada arquivo tem até 20 MB. Eles ficam nesta nota, na pasta da ata, e só abrem para quem tem a caixa "Ver valores" (o PDF e o XML trazem o valor da nota).'), JSON.stringify(b));
      // ── C: o que a tela recusa ──
      await escolherArquivo(page, NOVA_NOTA, 'Escolher o PDF da nota', txt);
      b = await blocos(NOVA_NOTA);
      confere('um arquivo que não é .pdf no campo do PDF é recusado na tela, com a frase certa, e nada fica escolhido', b[0].erro === 'O PDF da nota tem de ser um arquivo .pdf.' && b[0].atual === '', JSON.stringify(b[0]));
      await escolherArquivo(page, NOVA_NOTA, 'Escolher o PDF da nota', vazio);
      b = await blocos(NOVA_NOTA);
      confere('arquivo vazio: recusado ("O arquivo "vazio.pdf" está vazio.")', b[0].erro === 'O arquivo "vazio.pdf" está vazio.' && b[0].atual === '', JSON.stringify(b[0]));
      await escolherArquivo(page, NOVA_NOTA, 'Escolher o PDF da nota', grande);
      b = await blocos(NOVA_NOTA);
      confere('maior que 20 MB: recusado ("O PDF tem mais de 20 MB. Reduza o arquivo.")', b[0].erro === 'O PDF tem mais de 20 MB. Reduza o arquivo.' && b[0].atual === '', JSON.stringify(b[0]));
      await escolherArquivo(page, NOVA_NOTA, 'Escolher o XML da nota', pdf);
      b = await blocos(NOVA_NOTA);
      confere('um .pdf no campo do XML: "O XML da nota tem de ser um arquivo .xml."', b[1].erro === 'O XML da nota tem de ser um arquivo .xml.' && b[1].atual === '', JSON.stringify(b[1]));
      // ── D: os dois escolhidos ──
      await escolherArquivo(page, NOVA_NOTA, 'Escolher o PDF da nota', pdf);
      await escolherArquivo(page, NOVA_NOTA, 'Escolher o XML da nota', xml);
      b = await blocos(NOVA_NOTA);
      confere('os dois arquivos escolhidos aparecem com o nome, o tamanho e "sobe ao salvar", cada um com "Desfazer"; os erros antigos somem',
        /DANFE teste 1010\.pdf 2 KB · sobe ao salvar/.test(b[0].atual) && /nfe-1010\.xml 3 KB · sobe ao salvar/.test(b[1].atual) && b[0].botoes.includes('Desfazer') && b[1].botoes.includes('Desfazer') && !b[0].erro && !b[1].erro, JSON.stringify(b));
      await foto(page, 'nota_com_arquivos');
      // ── E: o envio do PDF falha (o armazenamento recusa o tamanho): nada é gravado ──
      S.falharEnvio = { status: 413, body: { statusCode: '413', error: 'Payload too large', message: 'The object exceeded the maximum allowed size' } };
      await gravarNaJanela(page, NOVA_NOTA, 'Lançar nota', 1200);
      let f = await faixaDaJanela(page, NOVA_NOTA);
      confere('o envio do PDF falha: a faixa diz "Falha ao enviar o PDF: …" com o motivo em português (o limite do sistema) e NADA é gravado nem enviado do XML',
        /^Falha ao enviar o PDF: .*50 MB/.test(f.texto) && f.botoes.length === 0 && chamadas(S, 'nota').length === 0 && S.envios.length === 1, JSON.stringify({ f, envios: S.envios.length, notas: chamadas(S, 'nota').length }));
      // ── F: na tentativa seguinte sobem os dois e a nota é gravada com o endereço privado e o nome que a pessoa deu ──
      await gravarNaJanela(page, NOVA_NOTA, 'Lançar nota', 300);
      await esperarSumir(page, NOVA_NOTA); await espera(1000);
      const envios = S.envios.map(e => e.caminho);
      let ch = chamadas(S, 'nota'); let p = ch.length ? ch[0].corpo.p_dados : {};
      confere('os dois arquivos sobem ao bucket privado, na pasta desta ata, com a hora e o tipo no nome seguro (sem espaço nem acento): 3 envios no total, contando o que falhou',
        envios.length === 3 && new RegExp('^' + pref + '\\d+_pdf_DANFE_teste_1010\\.pdf$').test(envios[1]) && new RegExp('^' + pref + '\\d+_xml_nfe-1010\\.xml$').test(envios[2]), JSON.stringify(envios));
      confere('a gravação leva o endereço privado ("privado:…") e o nome que a pessoa deu a cada arquivo, e só depois de os dois subirem', ch.length === 1 && p.pdf_arquivo === 'privado:' + envios[1] && p.pdf_nome === 'DANFE teste 1010.pdf' && p.xml_arquivo === 'privado:' + envios[2] && p.xml_nome === 'nfe-1010.xml', JSON.stringify(p));
      const l1010 = (await linhasDasNotas(page)).find(r => r.celulas[0].startsWith('1010'));
      confere('a linha da 1010 mostra os dois links ("PDF XML")', !!l1010 && l1010.celulas[5] === 'PDF XML', JSON.stringify(l1010));
      // ── G: o link só pede o endereço no clique ──
      await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-ct-painel tbody tr')].find(x => x.children[0].innerText.trim().startsWith('1010')); [...tr.querySelectorAll('a')].find(a => a.innerText.trim() === 'PDF').click(); });
      await espera(1200);
      for (const outra of await page.browser().pages()) if (outra !== page) await outra.close().catch(() => {});
      confere('clicar no "PDF" pede UM endereço assinado, do arquivo certo (sem o "privado:")', S.assinaturas.length === 1 && S.assinaturas[0] === envios[1], JSON.stringify(S.assinaturas));
      // ── H: o banco recusa a nota depois de o PDF subir: o mesmo arquivo é reaproveitado ──
      const antes = S.envios.length;
      await abrirLancarNota(page);
      await preencherNota(page, { empenho: eid(1), numero: '1011', valor: '800' });
      await escolherArquivo(page, NOVA_NOTA, 'Escolher o PDF da nota', pdf);
      S.respostaDaProximaNota = { ok: false, codigo: 'LN021', erro: 'A nota 1011 da ACN já está lançada na ata ou contrato 45/2025, empenho 2026NE000201. Confira o número, a série ou a empresa.' };
      await gravarNaJanela(page, NOVA_NOTA, 'Lançar nota', 1000);
      const depoisDaRecusa = S.envios.length - antes;
      await gravarNaJanela(page, NOVA_NOTA, 'Lançar nota', 300);
      await esperarSumir(page, NOVA_NOTA); await espera(1000);
      ch = chamadas(S, 'nota');
      const [c1, c2] = ch.slice(-2).map(c => c.corpo.p_dados);
      confere('o banco recusa a nota depois de o PDF subir: na tentativa seguinte o MESMO arquivo é reaproveitado (um envio só) e a mesma chave vai ao banco', depoisDaRecusa === 1 && S.envios.length - antes === 1 && !!c1 && !!c2 && c1.pdf_arquivo === c2.pdf_arquivo && /^privado:/.test(c2.pdf_arquivo), JSON.stringify({ depoisDaRecusa, total: S.envios.length - antes, c1, c2 }));
      // ── I: retirar e trocar, na nota que já tem os dois ──
      const J1 = JANELA_DA_NOTA('Nota 1001 (série 1)');
      await abrirNotaDaLista(page, '1001', J1);
      let b1 = await blocos(J1);
      confere('a nota com arquivos mostra o nome de cada um, o botão "Retirar" e o campo "Trocar o … da nota"', /DANFE 1001\.pdf/.test(b1[0].atual) && /NFe 1001\.xml/.test(b1[1].atual) && b1[0].botoes.includes('Retirar') && b1[0].campo === 'Trocar o PDF da nota' && b1[1].campo === 'Trocar o XML da nota', JSON.stringify(b1));
      await noBloco(J1, 0, 'Retirar'); await espera(300);
      b1 = await blocos(J1);
      confere('"Retirar" mostra "O PDF será retirado da nota ao salvar." com "Desfazer" e tira o campo de escolher', b1[0].atual === 'O PDF será retirado da nota ao salvar. Desfazer' && b1[0].campo === null, JSON.stringify(b1[0]));
      await noBloco(J1, 0, 'Desfazer'); await espera(300);
      b1 = await blocos(J1);
      confere('"Desfazer" volta ao arquivo gravado', /DANFE 1001\.pdf/.test(b1[0].atual) && b1[0].campo === 'Trocar o PDF da nota', JSON.stringify(b1[0]));
      await noBloco(J1, 0, 'Retirar'); await espera(200);
      await gravarNaJanela(page, J1, 'Salvar alterações', 300);
      await esperarSumir(page, J1); await espera(900);
      ch = chamadas(S, 'nota'); p = ch[ch.length - 1].corpo.p_dados;
      confere('retirar o PDF manda só "pdf_arquivo: null" ao banco; a linha da 1001 passa a mostrar só o "XML"', JSON.stringify(p) === '{"pdf_arquivo":null}' && (await linhasDasNotas(page)).find(r => r.celulas[0].startsWith('1001')).celulas[5] === 'XML', JSON.stringify(p));
      const e2 = S.envios.length;
      await abrirNotaDaLista(page, '1001', J1);
      await escolherArquivo(page, J1, 'Trocar o XML da nota', xml);
      b1 = await blocos(J1);
      confere('trocar o XML mostra o arquivo novo ("sobe ao salvar") no lugar do gravado', /nfe-1010\.xml 3 KB · sobe ao salvar/.test(b1[1].atual) && !/NFe 1001\.xml/.test(b1[1].atual) && b1[1].botoes.includes('Desfazer'), JSON.stringify(b1[1]));
      await gravarNaJanela(page, J1, 'Salvar alterações', 300);
      await esperarSumir(page, J1); await espera(1000);
      ch = chamadas(S, 'nota'); p = ch[ch.length - 1].corpo.p_dados;
      const titulosDepois = await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-ct-painel tbody tr')].find(x => x.children[0].innerText.trim().startsWith('1001')); return [...tr.querySelectorAll('a')].map(a => a.getAttribute('title')); });
      confere('trocar o XML sobe o arquivo novo e manda só o endereço e o nome dele; a dica do link passa a ser o nome novo', S.envios.length === e2 + 1 && Object.keys(p).sort().join() === 'xml_arquivo,xml_nome' && p.xml_nome === 'nfe-1010.xml' && /^privado:/.test(p.xml_arquivo) && JSON.stringify(titulosDepois) === JSON.stringify(['nfe-1010.xml']), JSON.stringify({ p, titulosDepois, novos: S.envios.length - e2 }));
      await abrirNotaDaLista(page, '1001', J1);
      const h = await historicoDaNota(page, J1);
      confere('o histórico da 1001 diz o que mudou em cada correção ("XML" e "PDF retirado"), sem o caminho do arquivo', h.length === 3 && /ZZTESTE editou a nota 1001 \(série 1\): XML$/.test(h[0]) && /ZZTESTE editou a nota 1001 \(série 1\): PDF retirado$/.test(h[1]), JSON.stringify(h));
      await clicarBotao(page, 'Cancelar', `${J1} .acn-modal-rodape`); await espera(300);
      confere('só a função das notas e o armazenamento privado foram usados (nenhuma outra gravação)', gravadas(gravacoes).every(g => /licitacao_nota_gravar|\/storage\/v1\/object\//.test(g.url)), JSON.stringify([...new Set(gravadas(gravacoes).map(g => g.url.replace(/^https?:\/\/[^/]+/, '').replace(/\/notas\/.*/, '/notas/…')))]));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidorDeNotas();
    await cenario('N9 O empenho e a entrega que têm nota não se cancelam: a tela explica ANTES de perguntar o motivo (LE044 e LG042), leva às notas e, tirada a ligação, deixa cancelar a entrega', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      const NE = '2026NE000101', D = DIALOGO_DO_EMPENHO(NE);
      const linhas = await linhasDaTabela(page, 'Empenho (NE)');
      const acoes = (ne) => (linhas.find(x => x.celulas[0].startsWith(ne)) || { celulas: [] }).celulas[8];
      confere('a lista de empenhos mostra o atalho das notas em cada empenho ativo, com o número das notas ATIVAS: "Notas (2)" no 101 (a cancelada 1000 não conta), "Notas (1)" no 102 e no 103',
        acoes(NE) === 'Abrir Entregas (1) Notas (2)' && acoes('2026NE000102') === 'Abrir Entregas Notas (1)' && acoes('2026NE000103') === 'Abrir Entregas (1) Notas (1)', JSON.stringify(linhas.map(x => [x.celulas[0], x.celulas[8]])));
      await clicarChip(page, 'Mostrar', 'Cancelados 1'); await espera(300);
      const canceladoNaLista = await linhasDaTabela(page, 'Empenho (NE)');
      confere('o empenho cancelado só tem "Ver" (nada de entregas nem de notas para abrir)', !!canceladoNaLista && canceladoNaLista.length === 1 && canceladoNaLista[0].celulas[8] === 'Ver', JSON.stringify(canceladoNaLista));
      await clicarChip(page, 'Mostrar', 'Ativos 3'); await espera(300);
      // ── A: o empenho com nota ──
      await abrirEmpenhoDaLista(page, NE);
      const rod = (await botoes(page, `${D} .acn-modal-rodape`)).map(b => b.t);
      confere('o empenho 101 abre com "Entregas (1)" e "Notas (2)" ao lado de "Cancelar este empenho"', JSON.stringify(rod) === JSON.stringify(['Cancelar este empenho', 'Entregas (1)', 'Notas (2)', 'Cancelar', 'Salvar alterações']), JSON.stringify(rod));
      await clicarBotao(page, 'Cancelar este empenho', D); await espera(500);
      const semPergunta = !(await page.$('.acn-dialogo'));
      let f = await faixaDaJanela(page, D);
      confere('"Cancelar este empenho" NÃO chega a perguntar o motivo: a faixa vermelha dá a frase do banco (2 notas, com os números; as notas vêm antes das entregas) e oferece "Ver as notas"; nada vai ao banco',
        semPergunta && f.texto === 'O empenho 2026NE000101 tem 2 notas fiscais lançadas (1001, 1002). Cancele as notas dele primeiro (cada uma com o motivo) e depois cancele o empenho.' && f.botoes.includes('Ver as notas') && chamadas(S, 'cancelar').length === 0, JSON.stringify(f));
      await foto(page, 'empenho_com_nota');
      await clicarBotao(page, 'Ver as notas', D); await espera(900);
      const filtro = await valorDe(page, 'Empenho', '.acn-ct-painel');
      confere('"Ver as notas" fecha a janela e abre a aba "Notas fiscais" já filtrada pelo empenho 101: só as ativas dele (1002 e 1001) e o endereço leva "?aba=notas"',
        !(await page.$(D)) && (await abasDeDentro(page)).find(a => a.ativa).r === 'Notas fiscais' && filtro === eid(1) && JSON.stringify(await numerosDasNotas(page)) === JSON.stringify(['1002', '1001']) && (await hash(page)) === `#/licitacoes/contrato/${ATA}?aba=notas`, JSON.stringify({ filtro, n: await numerosDasNotas(page), h: await hash(page) }));
      // ── B: o atalho "Notas (2)" do rodapé, com e sem algo digitado ──
      await clicarAbaDeDentro(page, 'Empenhos e entregas'); await espera(500);
      await abrirEmpenhoDaLista(page, NE);
      await quantidadeDoItem(page, 1, '3', D); await espera(300);
      await clicarBotao(page, 'Notas (2)', D); await espera(500);
      await page.waitForSelector('.acn-dialogo', { timeout: 5000 });
      const pergunta = await page.$eval('.acn-dialogo', e => e.innerText.replace(/\s+/g, ' '));
      confere('"Notas (2)" com algo digitado e não gravado pergunta antes ("se perde. Ver as notas mesmo assim?") e a janela do empenho segue aberta', /O que foi digitado ainda não foi gravado e se perde\. Ver as notas mesmo assim\?/.test(pergunta) && !!(await page.$(D)), pergunta);
      await clicarBotao(page, 'Sim, continuar', '.acn-dialogo'); await espera(900);
      confere('confirmando, a janela do empenho fecha e a aba das notas abre filtrada pelo 101', !(await page.$(D)) && (await abasDeDentro(page)).find(a => a.ativa).r === 'Notas fiscais' && (await valorDe(page, 'Empenho', '.acn-ct-painel')) === eid(1));
      // ── C: o empenho com UMA nota (a frase no singular) ──
      await clicarAbaDeDentro(page, 'Empenhos e entregas'); await espera(500);
      const NE2 = '2026NE000102', D2 = DIALOGO_DO_EMPENHO(NE2);
      await abrirEmpenhoDaLista(page, NE2);
      await clicarBotao(page, 'Cancelar este empenho', D2); await espera(500);
      f = await faixaDaJanela(page, D2);
      confere('o empenho com uma só nota diz "tem uma nota fiscal lançada (3001)" (no singular)', f.texto === 'O empenho 2026NE000102 tem uma nota fiscal lançada (3001). Cancele as notas dele primeiro (cada uma com o motivo) e depois cancele o empenho.' && f.botoes.includes('Ver as notas') && !(await page.$('.acn-dialogo')), JSON.stringify(f));
      await clicarBotao(page, 'Cancelar', `${D2} .acn-modal-rodape`); await espera(300);
      // ── D: a entrega ligada à nota ──
      await abrirEntregas(page, NE);
      const LISTA_E = JANELA_ENTREGAS(NE), FE = FORM_ENTREGA(1, NE);
      await abrirEntregaDaLista(page, NE, 'Entrega 1', FE);
      await clicarBotao(page, 'Cancelar esta entrega', FE); await espera(500);
      const semPergunta2 = !(await page.$('.acn-dialogo'));
      f = await faixaDaJanela(page, FE);
      confere('"Cancelar esta entrega" da entrega ligada à nota 1001 NÃO pergunta o motivo: a faixa vermelha dá a frase do banco e não há botão; nada vai ao banco',
        semPergunta2 && f.texto === 'A entrega 1 está ligada à nota fiscal 1001. Tire a ligação (editando a nota) ou cancele a nota antes de cancelar a entrega.' && f.botoes.length === 0 && chamadas(S, 'cancelar_entrega').length === 0, JSON.stringify(f));
      await clicarBotao(page, 'Cancelar', `${FE} .acn-modal-rodape`); await espera(300);
      await clicarBotao(page, 'Fechar', `${LISTA_E} .acn-modal-rodape`); await espera(300);
      // ── E: tira a ligação editando a nota e a entrega passa a poder ser cancelada ──
      await clicarAbaDeDentro(page, 'Notas fiscais'); await espera(500);
      const J1 = JANELA_DA_NOTA('Nota 1001 (série 1)');
      await abrirNotaDaLista(page, '1001', J1);
      await escolher(page, 'Entrega que a nota cobre (opcional)', '', J1);
      await gravarNaJanela(page, J1, 'Salvar alterações', 300);
      await esperarSumir(page, J1); await espera(900);
      const ult = chamadas(S, 'nota').slice(-1)[0];
      confere('tirar a ligação (editando a nota) manda só "entrega_id" vazio ao banco; a linha da 1001 deixa de citar a entrega', !!ult && Object.keys(ult.corpo.p_dados).join() === 'entrega_id' && ult.corpo.p_dados.entrega_id === '' && (await linhasDasNotas(page)).find(r => r.celulas[0].startsWith('1001')).celulas[1] === '2026NE000101', JSON.stringify(ult));
      await clicarAbaDeDentro(page, 'Empenhos e entregas'); await espera(500);
      await abrirEntregas(page, NE);
      await abrirEntregaDaLista(page, NE, 'Entrega 1', FE);
      await clicarBotao(page, 'Cancelar esta entrega', FE);
      await esperarPergunta(page);
      confere('sem a ligação, "Cancelar esta entrega" já chega à pergunta do motivo (desistir aqui não grava nada)', !!(await page.$('.acn-dialogo-campo')) && (await faixasVermelhas(page, FE)).length === 0, JSON.stringify(await faixasVermelhas(page, FE)));
      await clicarBotao(page, 'Cancelar', '.acn-dialogo'); await espera(400);
      confere('só uma gravação foi ao banco em todo o cenário (a correção da nota); as explicações da tela não gravam', gravadas(gravacoes).length === 1 && /licitacao_nota_gravar/.test(gravadas(gravacoes)[0].url), JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidorDeNotas();
    S.notas.find(n => n.id === nid(5)).situacao = 'cancelada';   // o 102 começa sem nota ativa
    S.notas.find(n => n.id === nid(1)).entrega_id = null;        // a entrega 1 do 101 começa sem nota
    await cenario('N10 A página estava velha: "outra pessoa" ligou uma nota à entrega e lançou uma nota no empenho depois da leitura; o banco recusa (LG042 e LE044) e "Fechar e ler de novo" faz a tela passar a explicar', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      const NE = '2026NE000101', LISTA_E = JANELA_ENTREGAS(NE), FE = FORM_ENTREGA(1, NE);
      // ── A: a entrega ──
      S.notas.find(n => n.id === nid(1)).entrega_id = gid(1);   // "outra pessoa" ligou a nota 1001 à entrega 1
      let leituras = S.leituras;
      await abrirEntregas(page, NE);
      await abrirEntregaDaLista(page, NE, 'Entrega 1', FE);
      await clicarBotao(page, 'Cancelar esta entrega', FE);
      await esperarPergunta(page);
      await page.type('.acn-dialogo-campo', 'Lançada por engano');
      await clicarBotao(page, 'Confirmar', '.acn-dialogo'); await espera(900);
      let f = await faixaDaJanela(page, FE);
      confere('a tela não sabia da ligação (passou pela conferência de antes); o banco recusa (LG042) com a frase dele e "Fechar e ler de novo"', f.aberto && f.texto === 'A entrega 1 está ligada à nota fiscal 1001. Tire a ligação (editando a nota) ou cancele a nota antes de cancelar a entrega.' && JSON.stringify(f.botoes) === JSON.stringify(['Fechar e ler de novo']) && chamadas(S, 'cancelar_entrega').length === 1, JSON.stringify(f));
      await clicarBotao(page, 'Fechar e ler de novo', `${FE} .acn-faixa`); await espera(1200);
      confere('"Fechar e ler de novo" fecha a janela da entrega e a página lê tudo de novo', !(await page.$(FE)) && S.leituras > leituras, JSON.stringify({ aberto: !!(await page.$(FE)), antes: leituras, depois: S.leituras }));
      for (const aberta of [LISTA_E]) if (await page.$(aberta)) { await clicarBotao(page, 'Fechar', `${aberta} .acn-modal-rodape`); await espera(300); }
      // ── B: agora a tela sabe: a mesma tentativa já é explicada antes de perguntar ──
      await abrirEntregas(page, NE);
      await abrirEntregaDaLista(page, NE, 'Entrega 1', FE);
      await clicarBotao(page, 'Cancelar esta entrega', FE); await espera(500);
      f = await faixaDaJanela(page, FE);
      confere('depois de ler de novo a tela já explica antes de perguntar o motivo (sem pergunta e sem nova ida ao banco)', !(await page.$('.acn-dialogo')) && /^A entrega 1 está ligada à nota fiscal 1001\./.test(f.texto) && chamadas(S, 'cancelar_entrega').length === 1, JSON.stringify(f));
      await clicarBotao(page, 'Cancelar', `${FE} .acn-modal-rodape`); await espera(300);
      await clicarBotao(page, 'Fechar', `${LISTA_E} .acn-modal-rodape`); await espera(300);
      // ── C: o empenho ──
      const NE2 = '2026NE000102', D2 = DIALOGO_DO_EMPENHO(NE2);
      S.notas.push({ ...S.notas.find(n => n.id === nid(5)), id: nid(70), numero: '3002', situacao: 'ativa', motivo_cancelamento: null, cancelado_em: null, cancelado_por_nome: null });   // "outra pessoa" lançou a 3002 no 102
      await abrirEmpenhoDaLista(page, NE2);
      const rod = (await botoes(page, `${D2} .acn-modal-rodape`)).map(b => b.t);
      confere('a janela do 102 não sabe da nota nova: o atalho diz só "Notas" (sem número)', JSON.stringify(rod) === JSON.stringify(['Cancelar este empenho', 'Entregas', 'Notas', 'Cancelar', 'Salvar alterações']), JSON.stringify(rod));
      leituras = S.leituras;
      await clicarBotao(page, 'Cancelar este empenho', D2);
      await esperarPergunta(page);
      await page.type('.acn-dialogo-campo', 'Pedido repetido pelo órgão');
      await clicarBotao(page, 'Confirmar', '.acn-dialogo'); await espera(900);
      f = await faixaDaJanela(page, D2);
      confere('o banco recusa o cancelamento do empenho (LE044): a frase dele, com o número da nota, e "Fechar e ler de novo"', f.aberto && f.texto === 'O empenho 2026NE000102 tem uma nota fiscal lançada (3002). Cancele as notas dele primeiro (cada uma com o motivo) e depois cancele o empenho.' && JSON.stringify(f.botoes) === JSON.stringify(['Fechar e ler de novo']) && chamadas(S, 'cancelar').length === 1, JSON.stringify(f));
      await clicarBotao(page, 'Fechar e ler de novo', `${D2} .acn-faixa`); await espera(1200);
      const l2 = (await linhasDaTabela(page, 'Empenho (NE)')).find(x => x.celulas[0].startsWith(NE2));
      confere('"Fechar e ler de novo" fecha a janela e a lista passa a mostrar "Notas (1)" no 102', !(await page.$(D2)) && S.leituras > leituras && l2.celulas[8] === 'Abrir Entregas Notas (1)', JSON.stringify(l2));
      confere('o empenho segue ativo e só as duas tentativas recusadas foram ao banco', S.empenhos.find(e => e.id === eid(2)).situacao === 'ativo' && S.entregas.find(g => g.id === gid(1)).situacao === 'ativa' && gravadas(gravacoes).length === 2, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidorDeNotas();
    await cenario('N11 Leitura que falha: a aba das notas não diz "nenhuma nota" nem "zero"; com notas já na tela a leitura que falha mantém o que havia e avisa; "Tentar de novo" lê', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      const faixaDaAba = () => page.evaluate(() => { const f = document.querySelector('.acn-ct-painel .acn-faixa.tom-erro'); return f ? f.innerText.replace(/\s+/g, ' ').trim() : ''; });
      const esperarFaixa = async () => { await page.waitForFunction(() => /Não foi possível ler as notas fiscais/.test(document.querySelector('.acn-ct-painel').innerText), { timeout: 30000 }); await espera(500); };
      const lerDeNovoPeloIcone = () => page.evaluate(() => [...document.querySelectorAll('.acn-ct-painel .acn-ct-barra-acoes button')].find(b => b.getAttribute('aria-label') === 'Ler as notas de novo').click());
      const botaoLancar = () => page.evaluate(() => { const b = [...document.querySelectorAll('.acn-ct-painel .acn-ct-barra-acoes button')].find(x => x.innerText.trim() === 'Lançar nota'); return b ? { off: b.disabled, title: b.getAttribute('title') } : null; });
      // ── A: a primeira leitura falha ──
      S.falharLeitura = true;
      await abrirLink(page, `#/licitacoes/contrato/${ATA}?aba=notas`);
      await page.waitForSelector('.acn-ct-pagina', { timeout: 40000 });
      await esperarFaixa();
      const t = await page.$eval('.acn-ct-painel', e => e.innerText.replace(/\s+/g, ' '));
      confere('a faixa vermelha diz que não foi possível ler as notas e que isso não quer dizer que não haja nenhuma; a tela NÃO diz "Nenhuma nota fiscal lançada ainda" e a lista manda olhar o aviso',
        /Não foi possível ler as notas fiscais \(.+\)\. Isso não quer dizer que não haja nenhuma\./.test(t) && !/última leitura que deu certo/.test(t) && !/Nenhuma nota fiscal lançada ainda/.test(t) && /Não foi possível ler as notas \(veja o aviso acima\)\./.test(t) && /Tentar de novo/.test(t), t.slice(0, 600));
      const k = await kpis(page);
      confere('os números mostram "—" e "sem leitura" (nunca "0 notas ativas"; vale também para o Faturado)', k.length >= 3 && k.every(x => x.val === '—' && x.sub === 'sem leitura'), JSON.stringify(k));
      const abas = await abasDeDentro(page);
      const dadoDasNotas = await page.evaluate(() => [...document.querySelectorAll('.acn-ct-dado')].some(x => x.innerText.replace(/\s+/g, ' ').trim().startsWith('Notas fiscais')));
      confere('a aba "Notas fiscais" não mostra contagem e o alto da página não afirma nada sobre as notas', abas.find(a => a.r === 'Notas fiscais').c === null && !dadoDasNotas, JSON.stringify({ abas, dadoDasNotas }));
      const lanc = await botaoLancar();
      confere('"Lançar nota" fica desligado e diz o porquê (a janela precisa dos empenhos e das entregas lidos)', !!lanc && lanc.off && lanc.title === 'Espere a leitura da página (ou use "Tentar de novo")', JSON.stringify(lanc));
      await foto(page, 'notas_leitura_falhou');
      // ── B: "Tentar de novo" ──
      S.falharLeitura = false;
      await clicarBotao(page, 'Tentar de novo', '.acn-ct-painel'); await espera(1500);
      const k2 = await kpis(page), abas2 = await abasDeDentro(page);
      confere('"Tentar de novo" lê: a faixa some, os números voltam (4 notas ativas, 1 paga), a aba mostra "4" e a tabela tem as 4 linhas',
        !(await faixaDaAba()) && k2.length === 4 && k2[0].val === '4' && k2[2].val === '1' && abas2.find(a => a.r === 'Notas fiscais').c === '4' && (await numerosDasNotas(page)).length === 4, JSON.stringify({ k2, abas2 }));
      const lanc2 = await botaoLancar();
      confere('com a leitura feita, "Lançar nota" volta a ficar ligado', !!lanc2 && !lanc2.off, JSON.stringify(lanc2));
      // ── C: a página já tem as notas e a leitura de agora falha ──
      S.falharLeitura = true;
      await lerDeNovoPeloIcone(); await esperarFaixa();
      const t3 = await faixaDaAba(), k3 = await kpis(page);
      confere('a leitura que falha com as notas na tela mantém a lista e os números e diz que o que aparece é da última leitura que deu certo',
        /Não foi possível ler as notas fiscais \(.+\)\. Isso não quer dizer que não haja nenhuma; o que aparece abaixo é da última leitura que deu certo\./.test(t3) && (await numerosDasNotas(page)).length === 4 && k3.length === 4 && k3[0].val === '4' && k3.every(x => x.val !== '—' && x.sub !== 'sem leitura'), JSON.stringify({ t3, k3 }));
      const lanc3 = await botaoLancar();
      confere('e "Lançar nota" segue ligado (a página ainda tem os empenhos e as entregas da última leitura; o banco confere o carimbo de qualquer jeito)', !!lanc3 && !lanc3.off, JSON.stringify(lanc3));
      // ── D: o banco responde, mas sem a lista de notas: vale como leitura que falhou ──
      S.falharLeitura = false; S.semChaveDeNotas = true;
      await clicarBotao(page, 'Tentar de novo', '.acn-ct-painel'); await espera(1500);
      const t4 = await faixaDaAba();
      confere('uma resposta sem a lista de notas não vira "nenhuma nota": a faixa diz "O banco não respondeu o que era esperado." e as 4 notas da última leitura seguem na tela',
        /Não foi possível ler as notas fiscais \(O banco não respondeu o que era esperado\.\)/.test(t4) && (await numerosDasNotas(page)).length === 4, t4);
      S.semChaveDeNotas = false;
      await clicarBotao(page, 'Tentar de novo', '.acn-ct-painel'); await espera(1500);
      confere('com o banco respondendo direito a faixa some', !(await faixaDaAba()) && (await kpis(page))[0].val === '4', await faixaDaAba());
      // ── E: a PRIMEIRA leitura vem sem a lista de notas ──
      S.semChaveDeNotas = true;
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.acn-ct-pagina', { timeout: 40000 });
      await esperarFaixa();
      const k5 = await kpis(page);
      confere('a primeira leitura sem a lista de notas também mostra "—" (nunca "0") e a faixa diz que o banco não respondeu o esperado',
        k5.length >= 3 && k5.every(x => x.val === '—' && x.sub === 'sem leitura') && /O banco não respondeu o que era esperado\./.test(await faixaDaAba()), JSON.stringify({ k5, f: await faixaDaAba() }));
      confere('nada foi gravado em nenhum momento', gravadas(gravacoes).length === 0, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidorDeNotas({ veValores: false });
    await cenario('N12 Sem "Ver valores": a aba, a janela e o que vai ao banco não têm dinheiro nenhum (nem o valor da nota, nem o recebido)', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      const dado = await page.evaluate(() => [...document.querySelectorAll('.acn-ct-dado')].map(x => x.innerText.replace(/\s+/g, ' ').trim()).find(t => t.startsWith('Notas fiscais')));
      confere('o alto da página resume as notas SEM o "faturado" e sem "R$" ("4 notas · 3 a receber (1 atrasada) · 1 paga")', !!dado && dado.includes('4 notas · 3 a receber (1 atrasada) · 1 paga') && !/faturado|R\$/.test(dado), dado);
      await abrirAbaDasNotas(page);
      const k = await kpis(page);
      confere('os números são só três (sem "Faturado") e nenhum fala em dinheiro: "Pagas" diz "com o dia do pagamento registrado" e "A receber" não traz o valor', JSON.stringify(k) === JSON.stringify([
        { rot: 'Notas ativas', val: '4', sub: '1 cancelada' },
        { rot: 'A receber', val: '3', sub: '1 atrasada: o pagamento previsto já passou' },
        { rot: 'Pagas', val: '1', sub: 'com o dia do pagamento registrado' },
      ]), JSON.stringify(k));
      const cab = await cabecalhos(page, 'Nota');
      // (L4c: o PDF e o XML da nota mostram o valor, então a coluna "Arquivos" também some para quem não vê valores: o banco nem os entrega)
      confere('a tabela não tem as colunas "Valor" nem "Arquivos" (o PDF e o XML mostram o valor)', JSON.stringify(cab) === JSON.stringify(['Nota', 'Empenho', 'Emissão', 'Pagamento', 'Ações']), JSON.stringify(cab));
      const l = await linhasDasNotas(page);
      const esperadas = [
        ['3001 ACN', '2026NE000102', br(dia(-3)), 'A receber sem data prevista', 'Abrir Pagamento'],
        ['1002 ACN', '2026NE000101', br(dia(-10)), `A receber previsto até ${br(dia(10))} · em 10 dias`, 'Abrir Pagamento'],
        ['2001 Detech', '2026NE000103', br(dia(-15)), `Paga em ${br(dia(-2))} · 3 dias depois do previsto`, 'Abrir'],
        ['1001 · série 1 ACN', '2026NE000101 Entrega 1', br(dia(-20)), `Atrasada venceu em ${br(dia(-5))} · há 5 dias`, 'Abrir Pagamento'],
      ];
      confere('as 4 linhas são as mesmas, sem o valor e sem o "recebido" (a 2001 está paga, e a tela não afirma quanto entrou)', l.length === 4 && esperadas.every((e, i) => JSON.stringify(l[i].celulas) === JSON.stringify(e)), JSON.stringify(l.map(r => r.celulas)));
      confere('nenhum "R$" aparece em toda a aba, nenhum link de PDF ou XML e a explicação diz que o PDF e o XML também são só de quem vê valores', !/R\$/.test(await page.$eval('.acn-ct-painel', e => e.innerText))
        && (await page.$$('.acn-ct-painel .acn-ct-nota-arquivos a')).length === 0 && /PDF e o XML dela mostram dinheiro/.test(await page.$eval('.acn-ct-painel', e => e.innerText)), await page.$eval('.acn-ct-painel', e => e.innerText.slice(-400)));
      await foto(page, 'notas_sem_valores');
      // ── a janela de lançar ──
      await abrirLancarNota(page);
      const j0 = await lerJanelaDaNota(page, NOVA_NOTA);
      confere('a janela de lançar tem só os nove campos que não são dinheiro (sem "Valor da nota" e sem "Valor recebido") e não fala em "R$"',
        !!j0 && JSON.stringify(j0.lab) === JSON.stringify(['Empenho *', 'Entrega que a nota cobre (opcional)', 'Número da nota *', 'Série (opcional)', 'Empresa que emitiu *', 'Dia da emissão *', 'Pagamento previsto até', 'Pago em', 'Observação (opcional)'])
        && !/R\$/.test(await textoDaJanela(page, NOVA_NOTA)), JSON.stringify(j0 && j0.lab));
      confere('e a janela de lançar não tem os blocos do PDF e do XML (campo de arquivo nenhum) e diz por quê: são só de quem vê valores', await (async () => { const t = await textoDaJanela(page, NOVA_NOTA); return (await page.$$(`${NOVA_NOTA} input[type=file]`)).length === 0 && !/PDF da nota \(DANFE\)|Escolher o (PDF|XML)/.test(t) && t.includes('O PDF e o XML da nota trazem o valor da nota: só quem tem a caixa "Ver valores" os vê e os anexa.'); })(), await textoDaJanela(page, NOVA_NOTA));
      await preencherNota(page, { empenho: eid(1), numero: '1500', emissao: dia(-1), previsto: dia(20) });
      await gravarNaJanela(page, NOVA_NOTA, 'Lançar nota', 300);
      await esperarSumir(page, NOVA_NOTA); await espera(800);
      let ch = chamadas(S, 'nota'); const p = ch.length ? ch[0].corpo.p_dados : {};
      confere('o que vai ao banco não leva chave de dinheiro nenhuma (nem "valor_total" nem "valor_pago") e a nota é lançada com o aviso verde',
        ch.length === 1 && ch[0].corpo.p_id === null && p.numero === '1500' && p.empenho_id === eid(1) && !('valor_total' in p) && !('valor_pago' in p) && (await toasts(page)).some(x => /Nota 1500 lançada\./.test(x)), JSON.stringify(ch));
      const nova = (await linhasDasNotas(page)).find(r => r.celulas[0].startsWith('1500'));
      confere('a lista relida mostra a nota nova sem valor ("A receber previsto até … · em 20 dias") e a aba passa a contar 5',
        !!nova && JSON.stringify(nova.celulas) === JSON.stringify(['1500 ACN', '2026NE000101', br(dia(-1)), `A receber previsto até ${br(dia(20))} · em 20 dias`, 'Abrir Pagamento']) && (await abasDeDentro(page)).find(a => a.r === 'Notas fiscais').c === '5', JSON.stringify(nova));
      // ── registrar o pagamento ──
      const J2 = JANELA_DA_NOTA('Nota 1002');
      await abrirNotaDaLista(page, '1002', J2, /^Pagamento$/);
      const jp = await lerJanelaDaNota(page, J2);
      confere('a janela do pagamento também não tem campo de dinheiro (só "Pago em")', !!jp && !jp.lab.some(x => /^Valor/.test(x)) && jp.lab.includes('Pago em'), JSON.stringify(jp && jp.lab));
      await preencherNota(page, { pago: dia(-1) }, J2);
      await gravarNaJanela(page, J2, 'Salvar alterações', 300);
      await esperarSumir(page, J2); await espera(900);
      ch = chamadas(S, 'nota');
      const p2 = ch[1] ? ch[1].corpo.p_dados : {};
      confere('registrar o pagamento manda só o dia (a chave pago_em), sem valor recebido', ch.length === 2 && Object.keys(p2).join() === 'pago_em' && p2.pago_em === dia(-1), JSON.stringify(ch[1]));
      const k2 = await kpis(page);
      confere('os números acompanham sem dinheiro: 5 notas ativas, 3 a receber (a atrasada continua) e 2 pagas', k2.length === 3 && k2[0].val === '5' && k2[1].val === '3' && k2[2].val === '2' && k2[2].sub === 'com o dia do pagamento registrado', JSON.stringify(k2));
      // ── a nota paga ──
      const J3 = JANELA_DA_NOTA('Nota 2001');
      await abrirNotaDaLista(page, '2001', J3);
      const j3 = await lerJanelaDaNota(page, J3);
      confere('a nota paga abre sem os campos de dinheiro e sem "R$" em lugar nenhum da janela (o valor recebido dela existe no banco, mas não vem para quem não vê valores)',
        !!j3 && !j3.lab.some(x => /^Valor/.test(x)) && !/R\$/.test(await textoDaJanela(page, J3)), JSON.stringify(j3 && j3.lab));
      await clicarBotao(page, 'Cancelar', `${J3} .acn-modal-rodape`); await espera(300);
      confere('só a função das notas foi chamada (2 gravações)', gravadas(gravacoes).length === 2 && gravadas(gravacoes).every(g => /licitacao_nota_gravar/.test(g.url)), JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  for (const [nome, largura, altura, toque] of [['celular 360', 360, 740, true], ['celular 390', 390, 844, true], ['tablet 820', 820, 1180, true], ['meia tela 960', 960, 900, false], ['tablet paisagem 1180', 1180, 820, true]]) {
    const S = novoServidorDeNotas();
    await cenario(`N13 Layout em ${nome}: a aba das notas e as janelas (lançar, nota aberta, nota cancelada e empenho com o atalho das notas) sem rolagem para o lado e com o rodapé à vista`, { largura, altura, toque, simular: S.simular, escritaSimulada: S.escrita }, async ({ page }) => {
      const n = largura, NE = '2026NE000101', DE = DIALOGO_DO_EMPENHO(NE);
      await abrirPagina(page, ATA); await abrirAbaDasNotas(page);
      confere(`${nome}: aba "Notas fiscais" sem rolagem lateral da página`, await semRolagemLateral(page), await page.evaluate(() => document.documentElement.scrollWidth + ' x ' + innerWidth));
      const barra = await page.evaluate(() => [...document.querySelectorAll('.acn-ct-painel .acn-ct-barra-acoes button')].map(b => { const r = b.getBoundingClientRect(); return { t: b.innerText.trim() || b.getAttribute('aria-label'), dentro: r.left >= -1 && r.right <= innerWidth + 1 }; }));
      confere(`${nome}: os botões da barra da aba (ler de novo e "Lançar nota") ficam inteiros na tela`, barra.length === 2 && barra.every(b => b.dentro), JSON.stringify(barra));
      const kp = await page.evaluate(() => [...document.querySelectorAll('.acn-ct-painel .acn-kpi')].map(k => { const r = k.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1; }));
      confere(`${nome}: os quatro números cabem na largura`, kp.length === 4 && kp.every(Boolean), JSON.stringify(kp));
      // as fotos mostram o que a conferência mede: primeiro os números e os filtros, depois a lista (no celular a tabela vira cartões)
      await page.evaluate(() => document.querySelector('.acn-ct-painel').scrollIntoView()); await espera(300);
      await foto(page, `layout_notas_${n}`);
      await page.evaluate(() => { const c = document.querySelector('.acn-ct-painel .acn-ct-cartao'); if (c) c.scrollIntoView(); }); await espera(300);
      await foto(page, `layout_notas_lista_${n}`);
      // ── a janela de lançar ──
      await abrirLancarNota(page);
      let j = await dentroDaTelaDe(page, NOVA_NOTA);
      confere(`${nome}: a janela "Lançar nota fiscal" cabe na tela, sem campo fora da moldura e com o rodapé à vista`, boaNaTela(j), JSON.stringify(j));
      await foto(page, `layout_nota_nova_${n}`);
      await clicarBotao(page, 'Cancelar', `${NOVA_NOTA} .acn-modal-rodape`); await espera(300);
      // ── a nota aberta (a 1001 tem série, entrega, PDF, XML e histórico) ──
      const J1 = JANELA_DA_NOTA('Nota 1001 (série 1)');
      await abrirNotaDaLista(page, '1001', J1);
      j = await dentroDaTelaDe(page, J1);
      confere(`${nome}: a janela de uma nota com série, entrega, PDF e XML cabe na tela`, boaNaTela(j), JSON.stringify(j));
      await foto(page, `layout_nota_aberta_${n}`);
      await clicarBotao(page, 'Cancelar', `${J1} .acn-modal-rodape`); await espera(300);
      // ── a nota cancelada (só leitura, com a faixa vermelha do motivo) ──
      await clicarChip(page, 'Mostrar', 'Canceladas 1'); await espera(300);
      const J0 = JANELA_DA_NOTA('Nota 1000 · cancelada');
      await abrirNotaDaLista(page, '1000', J0);
      j = await dentroDaTelaDe(page, J0);
      confere(`${nome}: a janela da nota cancelada cabe na tela`, boaNaTela(j), JSON.stringify(j));
      await foto(page, `layout_nota_cancelada_${n}`);
      await clicarBotao(page, 'Fechar', `${J0} .acn-modal-rodape`); await espera(300);
      await clicarChip(page, 'Mostrar', 'Ativas 4'); await espera(300);
      // ── a janela do empenho, com os cinco botões no rodapé ──
      await clicarAbaDeDentro(page, 'Empenhos e entregas'); await espera(500);
      confere(`${nome}: a lista de empenhos (com o atalho "Notas") sem rolagem lateral da página`, await semRolagemLateral(page), await page.evaluate(() => document.documentElement.scrollWidth + ' x ' + innerWidth));
      await abrirEmpenhoDaLista(page, NE);
      const rod = (await botoes(page, `${DE} .acn-modal-rodape`)).map(b => b.t);
      confere(`${nome}: o rodapé do empenho tem os cinco botões (com "Notas (2)")`, JSON.stringify(rod) === JSON.stringify(['Cancelar este empenho', 'Entregas (1)', 'Notas (2)', 'Cancelar', 'Salvar alterações']), JSON.stringify(rod));
      j = await dentroDaTelaDe(page, DE);
      confere(`${nome}: a janela do empenho cabe na tela com os cinco botões do rodapé à vista`, boaNaTela(j), JSON.stringify(j));
      await clicarBotao(page, 'Cancelar este empenho', DE); await espera(500);
      j = await dentroDaTelaDe(page, DE);
      const fx = await faixaDaJanela(page, DE);
      confere(`${nome}: com a faixa vermelha que explica por que o empenho não se cancela (e o botão "Ver as notas"), a janela continua cabendo na tela`, boaNaTela(j) && fx.botoes.includes('Ver as notas'), JSON.stringify({ j, fx }));
      await foto(page, `layout_empenho_notas_${n}`);
      await clicarBotao(page, 'Cancelar', `${DE} .acn-modal-rodape`); await espera(300);
      confere(`${nome}: de volta à lista, sem rolagem lateral`, await semRolagemLateral(page));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidorDeNotas();
    await cenario('N14 A entrega escolhida sai da lista (outra pessoa a cancelou): o banco recusa (LN023), "Ler os dados de novo" devolve o campo a "Nenhuma entrega em especial" e a nota grava sem a entrega, em vez de ser recusada de novo por um motivo que a pessoa não vê (achado ao testar os documentos, 01/12/2026)', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      const chamou = () => chamadas(S, 'nota').length;
      await abrirPagina(page, ATA); await abrirAbaDasNotas(page);
      await abrirLancarNota(page);
      await preencherNota(page, { empenho: eid(1), entrega: gid(1), numero: '1020', valor: '700' });
      S.entregas.find(g => g.id === gid(1)).situacao = 'cancelada';   // "outra pessoa" cancelou a entrega depois de a página ser lida
      await gravarNaJanela(page, NOVA_NOTA, 'Lançar nota', 1200);
      let f = await faixaDaJanela(page, NOVA_NOTA);
      confere('o banco recusa a entrega cancelada (LN023) com a frase dele e o botão "Ler os dados de novo" (a janela segue aberta com o digitado)', f.aberto && f.texto === 'A entrega 1 está cancelada: escolha outra ou deixe a nota sem entrega.' && JSON.stringify(f.botoes) === JSON.stringify(['Ler os dados de novo'])
        && chamou() === 1 && chamadas(S, 'nota')[0].corpo.p_dados.entrega_id === gid(1), JSON.stringify({ f, n: chamou() }));
      await clicarBotao(page, 'Ler os dados de novo', `${NOVA_NOTA} .acn-faixa`); await espera(1500);
      const sel = await campo(page, 'Entrega que a nota cobre (opcional)', NOVA_NOTA);
      const estado = await page.$eval(sel, el => ({ valor: el.value, texto: el.options[el.selectedIndex] ? el.options[el.selectedIndex].text : '(nenhuma)', ofertas: [...el.options].map(o => o.value) }));
      confere('depois de ler de novo a entrega cancelada não é mais oferecida e o campo mostra "Nenhuma entrega em especial" (o que ele GUARDA só se prova gravando: a conferência da gravação, abaixo)', estado.valor === '' && /^Nenhuma entrega em especial/.test(estado.texto) && !estado.ofertas.includes(gid(1)), JSON.stringify(estado));
      confere('o que foi digitado fica (número e valor) e a janela segue aberta', !!(await page.$(NOVA_NOTA)) && (await valorDe(page, 'Número da nota *', NOVA_NOTA)) === '1020' && ['700', '700,00'].includes(await valorDe(page, 'Valor da nota (R$) *', NOVA_NOTA)));
      await gravarNaJanela(page, NOVA_NOTA, 'Lançar nota', 300);
      await esperarSumir(page, NOVA_NOTA); await espera(900);
      const ult = chamadas(S, 'nota')[chamou() - 1].corpo;
      confere('na segunda tentativa a nota grava SEM a entrega (entrega_id vazio) e entra na lista', chamou() === 2 && ult.p_dados.numero === '1020' && ult.p_dados.entrega_id === '' && (await linhasDasNotas(page)).some(r => r.celulas[0].startsWith('1020')), JSON.stringify({ ult, n: chamou() }));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  // L4c (01/12/2026): os DOCUMENTOS da ata ou do contrato. O servidor de mentira também guarda os documentos e responde às duas funções novas (`licitacao_documento_gravar` e `licitacao_documento_cancelar`) e à leitura
  // da página (`licitacao_instrumento_detalhe`, que agora traz só os documentos que a pessoa pode ver e QUANTOS ativos ela não vê). D1 e D2 conferem a aba (quem vê valores e quem não vê), D3 o anexar (o arquivo sobe ao
  // bucket privado antes da gravação), D4 e D5 corrigir e cancelar, D6 as recusas do banco, D7 a leitura incompleta e D8 o layout. A semente é `semearDocumentos` (o quadro dos documentos está lá em cima).
  const novoServidorDeDocumentos = (opcoes) => { const S = novoServidor(opcoes); semearEntregas(S); semearAditivos(S); semearNotas(S); semearDocumentos(S); return S; };
  const NOVO_DOCUMENTO = '[role=dialog][aria-label="Anexar documento"]';
  /** A janela de um documento que já existe: o nome é o título (com " · cancelado" no cancelado); o título pode ter aspas duplas, por isso as aspas simples no seletor. */
  const JANELA_DO_DOCUMENTO = (titulo) => `[role=dialog][aria-label='${titulo}']`;
  const abrirAbaDosDocumentos = async (page) => { await clicarAbaDeDentro(page, 'Documentos'); await espera(500); };
  const abrirAnexar = async (page) => { await clicarBotao(page, 'Anexar documento', '.acn-ct-painel .acn-ct-barra-acoes'); await page.waitForSelector(NOVO_DOCUMENTO, { timeout: 20000 }); await espera(450); };
  /** As linhas da tabela da aba "Documentos", uma por documento, com cada coisa que a linha diz (o selo "Restrito", o nome do arquivo, o tipo, a ligação, o dia e quem anexou, a situação e os botões). */
  const linhasDosDocumentos = (page) => page.evaluate(() => {
    const n = (t) => String(t || '').replace(/\s+/g, ' ').trim();
    const t = [...document.querySelectorAll('.acn-ct-painel table')].find(x => x.querySelector('th') && x.querySelector('th').textContent.trim() === 'Documento');
    if (!t) return null;
    return [...t.querySelectorAll('tbody tr')].map(tr => {
      const c = [...tr.children];
      return { cls: tr.className, titulo: n(c[0].querySelector('strong').innerText), restrito: /Restrito/.test(c[0].innerText), arquivo: n((c[0].querySelector('.acn-ct-nota-arquivos') || {}).innerText),
        tipo: n(c[1].innerText), ligacao: n(c[2].innerText), anexado: n(c[3].innerText), situacao: n(c[4].innerText), acoes: n(c[5].innerText) };
    });
  });
  const titulosDosDocumentos = async (page) => ((await linhasDosDocumentos(page)) || []).map(r => r.titulo);
  /** O botão "Abrir" (ou "Ver", se está cancelado) da linha do documento de título `titulo`. */
  const abrirDocumentoDaLista = async (page, titulo, janela) => {
    await page.evaluate((t) => {
      const tr = [...document.querySelectorAll('.acn-ct-painel tbody tr')].find(x => { const s = x.querySelector('td strong'); return !!s && s.innerText.trim() === t; });
      if (!tr) throw new Error('documento não achado na lista: ' + t);
      [...tr.querySelectorAll('button')].find(b => /^(Abrir|Ver)$/.test(b.innerText.trim())).click();
    }, titulo);
    await page.waitForSelector(janela, { timeout: 20000 }); await espera(400);
  };
  /** Preenche a janela do documento (só o que vier em `d`). */
  const preencherDocumento = async (page, d, dentro = NOVO_DOCUMENTO) => {
    if (d.tipo !== undefined) await escolher(page, 'Tipo *', d.tipo, dentro);
    if (d.titulo !== undefined) await digitar(page, 'Título *', d.titulo, dentro);
    if (d.ligacao !== undefined) await escolher(page, 'Ligado a (opcional)', d.ligacao, dentro);
    if (d.obs !== undefined) await digitar(page, 'Observação (opcional)', d.obs, dentro);
    await espera(300);
  };
  /** O que o bloco do arquivo mostra: o rótulo, o que está escolhido, o nome do campo de escolher (nulo se não há campo), o erro e os botões. */
  const blocoDoArquivo = (page, janela) => page.evaluate((s) => {
    const n = (t) => String(t || '').replace(/\s+/g, ' ').trim();
    const d = document.querySelector(s); const b = d && d.querySelector('.acn-ct-arquivo'); if (!b) return null;
    const f = b.querySelector('input[type=file]');
    return { rotulo: n((b.querySelector('.acn-ct-arquivo-rotulo') || {}).innerText), atual: n((b.querySelector('.acn-ct-arquivo-atual') || {}).innerText), campo: f ? f.getAttribute('aria-label') : null, erro: n((b.querySelector('.acn-txt-erro') || {}).innerText), botoes: [...b.querySelectorAll('button')].map(x => x.innerText.trim()) };
  }, janela);
  const faixasInfo = (page, dentro = '.acn-ct-painel') => page.evaluate((d) => [...document.querySelector(d).querySelectorAll('.acn-faixa.tom-info')].map(f => f.innerText.replace(/\s+/g, ' ').trim()), dentro);
  const opcoesDoCampo = (page, seletor) => page.$eval(seletor, el => [...el.options].map(o => o.text));
  /** Quantos campos da janela ficam sem nome para quem lê a tela (um rótulo que ENVOLVE o campo, como o da caixa "mostra valores", vale). */
  const semRotulo = (page, janela) => page.$eval(janela, d => [...d.querySelectorAll('input,select,textarea')].filter(c => !c.getAttribute('aria-label') && (!c.labels || c.labels.length === 0)).length);
  const marcaDoDocumento = (page, janela) => page.$eval(`${janela} .acn-ct-marca input`, el => ({ marcada: el.checked, desligada: el.disabled })).catch(() => null);

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidorDeDocumentos();
    await cenario('D1 Documentos, leitura: a aba, o resumo do alto, os números, a tabela, os filtros, a busca, o endereço e o link do arquivo', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      const abas = await abasDeDentro(page);
      confere('a aba "Documentos" mostra a contagem dos documentos ATIVOS (7: o cancelado não conta e o documento do contrato não entra)', (abas.find(a => a.r === 'Documentos') || {}).c === '7', JSON.stringify(abas));
      const altos = await page.evaluate(() => [...document.querySelectorAll('.acn-ct-dado')].map(x => x.innerText.replace(/\s+/g, ' ').trim()));
      const dado = altos.find(t => t.startsWith('Documentos'));
      confere('o alto da página resume os documentos ("7 documentos · ata ou contrato assinado anexado")', !!dado && dado.includes('7 documentos · ata ou contrato assinado anexado'), JSON.stringify(altos));
      await abrirAbaDosDocumentos(page);
      confere('trocar para a aba muda o endereço para "?aba=documentos"', (await hash(page)) === `#/licitacoes/contrato/${ATA}?aba=documentos`, await hash(page));
      const k = await kpis(page);
      confere('KPIs: 7 documentos ativos (1 cancelado) e a ata assinada "Anexada" (1 arquivo ativo deste tipo)', JSON.stringify(k) === JSON.stringify([
        { rot: 'Documentos ativos', val: '7', sub: '1 cancelado' },
        { rot: 'Ata ou contrato assinado', val: 'Anexada', sub: '1 arquivo ativo deste tipo' },
      ]), JSON.stringify(k));
      confere('quem vê valores não recebe o aviso de "documentos ocultos" (não há nenhum para ele)', (await faixasInfo(page)).length === 0, JSON.stringify(await faixasInfo(page)));
      const cab = await cabecalhos(page, 'Documento');
      confere('as colunas: documento, tipo, ligado a, anexado, situação e ações', JSON.stringify(cab) === JSON.stringify(['Documento', 'Tipo', 'Ligado a', 'Anexado', 'Situação', 'Ações']), JSON.stringify(cab));
      let l = await linhasDosDocumentos(page);
      const ent1 = `Entrega 1 · ${br(dia(-3))} (empenho 2026NE000101)`;
      const esperadas = [
        { titulo: 'Ofício sobre a nota 1001', restrito: false, arquivo: 'Ofício nota 1001.pdf', tipo: 'Ofício ou autorização', ligacao: 'Nota 1001 (série 1)', anexado: '28/11/2026 Fulano' },
        { titulo: 'Termo do 1º aditivo', restrito: true, arquivo: 'Termo 1.pdf', tipo: 'Termo aditivo', ligacao: 'Aditivo 1 "1º Termo Aditivo"', anexado: '27/11/2026 Fulano' },
        { titulo: 'Planilha de preços', restrito: true, arquivo: 'Planilha de preços.xlsx', tipo: 'Outro', ligacao: '—', anexado: '25/11/2026 Fulano' },
        { titulo: 'Canhoto da entrega 1', restrito: false, arquivo: 'Canhoto 1.jpg', tipo: 'Comprovante de entrega ou recebimento', ligacao: ent1, anexado: '24/11/2026 Fulano' },
        { titulo: 'Ofício de prorrogação', restrito: false, arquivo: 'Ofício de prorrogação.pdf', tipo: 'Ofício ou autorização', ligacao: 'Aditivo 5', anexado: '23/11/2026 Fulano' },
        { titulo: 'NE 2026NE000101', restrito: true, arquivo: 'NE 101.pdf', tipo: 'Nota de empenho (NE)', ligacao: 'Empenho 2026NE000101', anexado: '22/11/2026 Fulano' },
        { titulo: 'Ata assinada', restrito: true, arquivo: 'Ata assinada.pdf', tipo: 'Ata ou contrato assinado', ligacao: '—', anexado: '21/11/2026 Fulano' },
      ].map(x => ({ ...x, situacao: 'Ativo', acoes: 'Abrir' }));
      const igual = (a, b) => JSON.stringify({ ...a, cls: undefined }) === JSON.stringify({ ...b, cls: undefined });
      confere('a tabela traz os 7 ATIVOS, do mais novo ao mais antigo, cada um com o selo "Restrito" (só os que mostram valores), o nome do arquivo, o tipo, a ligação, o dia e quem anexou', l.length === 7 && esperadas.every((e, i) => igual(l[i], e)) && l.every(r => !/retirado/.test(r.cls)), JSON.stringify(l));
      confere('a lista é só desta ata (o "Contrato assinado" do outro instrumento não aparece) e diz "7 documentos"', !l.some(r => r.titulo === 'Contrato assinado') && (await contagemDaLista(page)) === '7 documentos', await contagemDaLista(page));
      await foto(page, 'documentos_lista');
      const m = await chips(page, 'Mostrar');
      confere('o filtro "Mostrar" tem Ativos 7 (ligado), Cancelados 1 e Todos 8', !!m && /Ativos\s*7/.test(m[0].t) && m[0].on && /Cancelados\s*1/.test(m[1].t) && /Todos\s*8/.test(m[2].t), JSON.stringify(m));
      const tipos = await opcoesDoCampo(page, await campo(page, 'Tipo', '.acn-ct-painel'));
      confere('o filtro "Tipo" lista os sete tipos com a contagem de agora (os ativos)', JSON.stringify(tipos) === JSON.stringify(['Todos os tipos', 'Ata ou contrato assinado (1)', 'Nota de empenho (NE) (1)', 'Termo aditivo (1)', 'Garantia contratual (0)', 'Ofício ou autorização (2)', 'Comprovante de entrega ou recebimento (1)', 'Outro (1)']), JSON.stringify(tipos));
      // ── os filtros ──
      await clicarChip(page, 'Mostrar', 'Cancelados 1'); await espera(300);
      l = await linhasDosDocumentos(page);
      confere('"Cancelados" mostra só a apólice antiga, apagada, com o selo "Cancelado", o selo "Restrito" e o botão "Ver"', l.length === 1 && l[0].titulo === 'Apólice antiga' && /retirado/.test(l[0].cls) && l[0].situacao === 'Cancelado' && l[0].restrito && l[0].acoes === 'Ver' && l[0].tipo === 'Garantia contratual', JSON.stringify(l));
      await clicarChip(page, 'Mostrar', 'Todos 8'); await espera(300);
      confere('"Todos" mostra os 8 (os cancelados no meio, pelo dia em que foram anexados)', (await titulosDosDocumentos(page)).length === 8 && (await titulosDosDocumentos(page)).indexOf('Apólice antiga') === 2, JSON.stringify(await titulosDosDocumentos(page)));
      await clicarChip(page, 'Mostrar', 'Ativos 7'); await espera(300);
      await escolher(page, 'Tipo', 'oficio', '.acn-ct-painel'); await espera(300);
      confere('o filtro "Tipo: Ofício ou autorização" deixa os 2 ofícios e a contagem dos chips acompanha o tipo (Ativos 2, Cancelados 0, Todos 2)', JSON.stringify(await titulosDosDocumentos(page)) === JSON.stringify(['Ofício sobre a nota 1001', 'Ofício de prorrogação'])
        && /Ativos\s*2/.test((await chips(page, 'Mostrar'))[0].t) && /Cancelados\s*0/.test((await chips(page, 'Mostrar'))[1].t) && /Todos\s*2/.test((await chips(page, 'Mostrar'))[2].t), JSON.stringify(await chips(page, 'Mostrar')));
      await clicarBotao(page, 'Limpar filtros', '.acn-ct-painel'); await espera(300);
      confere('"Limpar filtros" volta aos 7 ativos de todos os tipos', (await titulosDosDocumentos(page)).length === 7 && (await valorDe(page, 'Tipo', '.acn-ct-painel')) === 'todos', JSON.stringify(await titulosDosDocumentos(page)));
      // ── a busca ──
      const BUSCA = '.acn-ct-painel .acn-ct-filtros .acn-ct-busca';
      await page.type(BUSCA, 'CANHOTO'); await espera(300);
      confere('a busca ignora acento e maiúscula e acha pelo título ("CANHOTO") e o contador diz "1 documento de 8"', JSON.stringify(await titulosDosDocumentos(page)) === JSON.stringify(['Canhoto da entrega 1']) && (await contagemDaLista(page)) === '1 documento de 8', await contagemDaLista(page));
      await limpar(page, BUSCA); await page.type(BUSCA, 'oficio'); await espera(300);
      confere('"oficio" (sem acento) acha os dois ofícios, pelo título e pelo tipo', JSON.stringify(await titulosDosDocumentos(page)) === JSON.stringify(['Ofício sobre a nota 1001', 'Ofício de prorrogação']), JSON.stringify(await titulosDosDocumentos(page)));
      await limpar(page, BUSCA); await page.type(BUSCA, '2026NE000101'); await espera(300);
      confere('buscar o número do empenho acha o documento ligado a ele e o ligado a uma entrega dele', JSON.stringify(await titulosDosDocumentos(page)) === JSON.stringify(['Canhoto da entrega 1', 'NE 2026NE000101']), JSON.stringify(await titulosDosDocumentos(page)));
      await limpar(page, BUSCA); await page.type(BUSCA, 'xlsx'); await espera(300);
      confere('buscar pelo nome do arquivo ("xlsx") acha a planilha', JSON.stringify(await titulosDosDocumentos(page)) === JSON.stringify(['Planilha de preços']), JSON.stringify(await titulosDosDocumentos(page)));
      await limpar(page, BUSCA); await page.type(BUSCA, 'resposta do orgao'); await espera(300);
      confere('buscar pela observação ("resposta do orgao") acha o ofício de prorrogação', JSON.stringify(await titulosDosDocumentos(page)) === JSON.stringify(['Ofício de prorrogação']), JSON.stringify(await titulosDosDocumentos(page)));
      await limpar(page, BUSCA); await page.type(BUSCA, 'zzz'); await espera(300);
      confere('busca sem resultado diz "Nenhum documento com os filtros de agora."', /Nenhum documento com os filtros de agora\./.test(await page.$eval('.acn-ct-painel', e => e.innerText)));
      await clicarBotao(page, 'Limpar filtros', '.acn-ct-painel'); await espera(300);
      confere('"Limpar filtros" volta à lista com os 7', (await titulosDosDocumentos(page)).length === 7);
      const bs = await botoes(page, '.acn-ct-painel');
      confere('quem pode editar vê "Anexar documento" (ligado) e "Abrir" em cada linha', bs.some(b => b.t === 'Anexar documento' && !b.off) && bs.filter(b => b.t === 'Abrir').length === 7, JSON.stringify(bs.map(b => b.t)));
      // ── o arquivo: a página não pede nenhum endereço até o clique ──
      confere('a página ainda não pediu NENHUM endereço assinado ao armazenamento (só se pede no clique)', S.assinaturas.length === 0, JSON.stringify(S.assinaturas));
      await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-ct-painel tbody tr')].find(x => x.querySelector('td strong').innerText.trim() === 'Ata assinada'); tr.querySelector('.acn-ct-nota-arquivos a').click(); });
      await espera(1200);
      confere('clicar no arquivo da "Ata assinada" pede UM endereço assinado, do arquivo certo (sem o "privado:")', S.assinaturas.length === 1 && S.assinaturas[0] === `licitacoes/${V[0].id}/instrumentos/${ATA}/documentos/1700000010001_ata-assinada.pdf`, JSON.stringify(S.assinaturas));
      // ── F5 volta à mesma aba ──
      await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForSelector('.acn-ct-pagina', { timeout: 40000 }); await esperarPainel(page);
      const abas2 = await abasDeDentro(page);
      confere('F5 reabre na aba "Documentos" (o endereço manda) com os mesmos 7 ativos', abas2.find(a => a.ativa).r === 'Documentos' && (await titulosDosDocumentos(page)).length === 7 && (await hash(page)) === `#/licitacoes/contrato/${ATA}?aba=documentos`, JSON.stringify(abas2));
      confere('nada foi gravado e nada foi enviado ao armazenamento', gravadas(gravacoes).filter(g => !/\/storage\/v1\/object\/sign\//.test(g.url)).length === 0 && S.envios.length === 0, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidorDeDocumentos({ veValores: false });
    await cenario('D2 Sem "Ver valores": só os documentos que não mostram valores, o aviso de quantos estão ocultos, a ata assinada "incerta" e só os três tipos que não trazem valor', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      const abas = await abasDeDentro(page);
      confere('a aba "Documentos" conta só os que a pessoa vê (3 ativos)', (abas.find(a => a.r === 'Documentos') || {}).c === '3', JSON.stringify(abas));
      const dado = (await page.evaluate(() => [...document.querySelectorAll('.acn-ct-dado')].map(x => x.innerText.replace(/\s+/g, ' ').trim()))).find(t => t.startsWith('Documentos'));
      confere('o alto da página diz "3 documentos · 4 ocultos (mostram valores)" e NÃO afirma nada sobre a ata assinada (ela pode estar entre os ocultos)', !!dado && dado.includes('3 documentos · 4 ocultos (mostram valores)') && !/ata ou contrato/i.test(dado.replace(/^Documentos/, '')), dado);
      await abrirAbaDosDocumentos(page);
      confere('o aviso azul diz "4 documentos ocultos: eles mostram valores em reais e só aparecem para quem tem a caixa "Ver valores"."', JSON.stringify(await faixasInfo(page)) === JSON.stringify(['4 documentos ocultos: eles mostram valores em reais e só aparecem para quem tem a caixa "Ver valores".']), JSON.stringify(await faixasInfo(page)));
      const k = await kpis(page);
      confere('KPIs: 3 ativos ("nenhum cancelado · 4 ocultos") e a ata assinada "—" com a explicação (nunca "Falta anexar")', JSON.stringify(k) === JSON.stringify([
        { rot: 'Documentos ativos', val: '3', sub: 'nenhum cancelado · 4 ocultos' },
        { rot: 'Ata ou contrato assinado', val: '—', sub: 'este tipo mostra valores: pode estar entre os documentos ocultos' },
      ]), JSON.stringify(k));
      const l = await linhasDosDocumentos(page);
      confere('a tabela traz só os 3 que não mostram valores, sem nenhum selo "Restrito"', JSON.stringify(l.map(r => r.titulo)) === JSON.stringify(['Ofício sobre a nota 1001', 'Canhoto da entrega 1', 'Ofício de prorrogação']) && l.every(r => !r.restrito), JSON.stringify(l));
      const m = await chips(page, 'Mostrar');
      confere('o filtro "Mostrar" conta só o que ela vê (Ativos 3, Cancelados 0, Todos 3: o cancelado restrito nem aparece)', !!m && /Ativos\s*3/.test(m[0].t) && /Cancelados\s*0/.test(m[1].t) && /Todos\s*3/.test(m[2].t), JSON.stringify(m));
      const t = await page.$eval('.acn-ct-painel', e => e.innerText.replace(/\s+/g, ' '));
      confere('o texto de rodapé diz o que ela pode anexar e nenhum "Restrito" nem nome de documento restrito aparece na aba', /Você anexa ofício, comprovante de entrega e outros documentos que não mostram valores em reais/.test(t) && !/Restrito/.test(t) && !/Ata assinada|NE 2026NE000101|Planilha de preços|Termo do 1º aditivo|Apólice antiga/.test(t), t.slice(-500));
      await foto(page, 'documentos_sem_valores');
      // ── a janela de anexar: só os três tipos que não trazem valor e nenhuma marca "mostra valores" ──
      await abrirAnexar(page);
      const tipos = await opcoesDoCampo(page, await campo(page, 'Tipo *', NOVO_DOCUMENTO));
      confere('o campo "Tipo" tem só os três tipos que não trazem valor', JSON.stringify(tipos) === JSON.stringify(['Escolha o tipo…', 'Ofício ou autorização', 'Comprovante de entrega ou recebimento', 'Outro']), JSON.stringify(tipos));
      const j0 = await lerJanelaDaNota(page, NOVO_DOCUMENTO);
      confere('a janela não tem a caixa "mostra valores" e diz o que ela pode anexar', !!j0 && !j0.lab.includes('Este documento mostra valores em reais') && (await marcaDoDocumento(page, NOVO_DOCUMENTO)) === null
        && /Você anexa documentos que não mostram valores em reais/.test(await textoDaJanela(page, NOVO_DOCUMENTO)), JSON.stringify(j0 && j0.lab));
      // ── anexar um comprovante: o que vai ao banco diz "não mostra valores" ──
      const arq = arquivoDeMentira('Comprovante_semvalor.pdf');
      await preencherDocumento(page, { tipo: 'comprovante_entrega' });
      await escolherArquivo(page, NOVO_DOCUMENTO, 'Escolher o arquivo do documento', arq);
      await gravarNaJanela(page, NOVO_DOCUMENTO, 'Anexar documento', 300);
      await esperarSumir(page, NOVO_DOCUMENTO); await espera(1000);
      const ch = chamadas(S, 'documento'); const p = ch.length ? ch[0].corpo.p_dados : {};
      confere('o que vai ao banco: tipo, o título sugerido pelo nome do arquivo e "mostra_valores: false" (e nada de dinheiro)', ch.length === 1 && p.tipo === 'comprovante_entrega' && p.titulo === 'Comprovante semvalor' && p.mostra_valores === false && p.arquivo_nome === 'Comprovante_semvalor.pdf', JSON.stringify(ch));
      const l2 = await linhasDosDocumentos(page);
      confere('depois de gravar, a lista passa a ter 4 e o aviso dos ocultos continua dizendo 4', l2.length === 4 && l2[0].titulo === 'Comprovante semvalor' && JSON.stringify(await faixasInfo(page)) === JSON.stringify(['4 documentos ocultos: eles mostram valores em reais e só aparecem para quem tem a caixa "Ver valores".']), JSON.stringify({ l2: l2.map(r => r.titulo), f: await faixasInfo(page) }));
      confere('só a função dos documentos foi chamada (1 gravação, mais o envio do arquivo)', gravadas(gravacoes).filter(g => !/\/storage\/v1\//.test(g.url)).length === 1 && /licitacao_documento_gravar/.test(gravadas(gravacoes).filter(g => !/\/storage\/v1\//.test(g.url))[0].url), JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidorDeDocumentos({ veValores: false });
    S.documentos = S.documentos.filter(x => x.mostra_valores);
    await cenario('D2b Sem "Ver valores" e TODOS os documentos escondidos: a tela diz que existem e não os mostra (nunca "nenhum documento anexado")', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page }) => {
      await abrirPagina(page, ATA);
      const dado = (await page.evaluate(() => [...document.querySelectorAll('.acn-ct-dado')].map(x => x.innerText.replace(/\s+/g, ' ').trim()))).find(t => t.startsWith('Documentos'));
      confere('o alto da página diz "nenhum documento visível · 4 ocultos (mostram valores)"', !!dado && dado.includes('nenhum documento visível · 4 ocultos (mostram valores)'), dado);
      await abrirAbaDosDocumentos(page);
      const t = await page.$eval('.acn-ct-painel', e => e.innerText.replace(/\s+/g, ' '));
      const k = await kpis(page);
      confere('a lista diz que os documentos mostram valores e só aparecem para quem tem a caixa; a tela NÃO diz "Nenhum documento anexado ainda"', /Os documentos desta ata mostram valores em reais e só aparecem para quem tem a caixa "Ver valores"\./.test(t) && !/Nenhum documento anexado ainda/.test(t), t.slice(0, 700));
      confere('os números dizem 0 ativos com "4 ocultos" e a ata assinada fica "—"', k.length === 2 && k[0].val === '0' && /4 ocultos/.test(k[0].sub) && k[1].val === '—', JSON.stringify(k));
      await foto(page, 'documentos_todos_ocultos');
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidorDeDocumentos();
    await cenario('D3 Anexar um documento: a janela, o que a tela recusa, a escolha do arquivo, as ligações, o envio ao bucket privado ANTES da gravação, o que vai ao banco e o aviso da ata assinada repetida', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA); await abrirAbaDosDocumentos(page);
      await abrirAnexar(page);
      const j0 = await lerJanelaDaNota(page, NOVO_DOCUMENTO);
      confere('a janela "Anexar documento" abre com o foco, todo campo com rótulo, os quatro campos, a caixa "mostra valores" e os grupos "O documento" e "Arquivo"',
        !!j0 && j0.foco && (await semRotulo(page, NOVO_DOCUMENTO)) === 0 && JSON.stringify(j0.lab) === JSON.stringify(['Tipo *', 'Título *', 'Ligado a (opcional)', 'Observação (opcional)', 'Este documento mostra valores em reais']) && JSON.stringify(j0.legendas) === JSON.stringify(['O documento', 'Arquivo']), JSON.stringify(j0));
      confere('o rodapé tem "Cancelar" e "Anexar documento", os dois ligados', !!j0 && JSON.stringify(j0.rodape.map(b => [b.t, b.off])) === JSON.stringify([['Cancelar', false], ['Anexar documento', false]]), JSON.stringify(j0 && j0.rodape));
      const tipos = await opcoesDoCampo(page, await campo(page, 'Tipo *', NOVO_DOCUMENTO));
      confere('o campo "Tipo" tem "Escolha o tipo…" e os sete tipos', JSON.stringify(tipos) === JSON.stringify(['Escolha o tipo…', 'Ata ou contrato assinado', 'Nota de empenho (NE)', 'Termo aditivo', 'Garantia contratual', 'Ofício ou autorização', 'Comprovante de entrega ou recebimento', 'Outro']), JSON.stringify(tipos));
      const blocoVazio = await blocoDoArquivo(page, NOVO_DOCUMENTO);
      confere('o bloco do arquivo começa vazio, com o campo de escolher e a dica dos 20 MB', !!blocoVazio && blocoVazio.rotulo === 'O arquivo do documento (PDF, imagem, Word ou Excel) *' && blocoVazio.atual === '' && blocoVazio.campo === 'Escolher o arquivo do documento' && /até 20 MB/.test(await textoDaJanela(page, NOVO_DOCUMENTO)), JSON.stringify(blocoVazio));
      // ── o que a tela recusa, na ordem do banco: tipo, título, arquivo ──
      await gravarNaJanela(page, NOVO_DOCUMENTO, 'Anexar documento', 300);
      let f = await faixaDaJanela(page, NOVO_DOCUMENTO);
      confere('sem nada preenchido: "Escolha o tipo do documento." e NADA vai ao banco nem ao armazenamento', f.texto === 'Escolha o tipo do documento.' && chamadas(S, 'documento').length === 0 && S.envios.length === 0, JSON.stringify(f));
      await preencherDocumento(page, { tipo: 'comprovante_entrega' });
      await gravarNaJanela(page, NOVO_DOCUMENTO, 'Anexar documento', 300);
      f = await faixaDaJanela(page, NOVO_DOCUMENTO);
      confere('com o tipo e sem título: "Dê um título ao documento."', f.texto === 'Dê um título ao documento.' && chamadas(S, 'documento').length === 0, JSON.stringify(f));
      await preencherDocumento(page, { titulo: 'Canhoto da entrega 2' });
      await gravarNaJanela(page, NOVO_DOCUMENTO, 'Anexar documento', 300);
      f = await faixaDaJanela(page, NOVO_DOCUMENTO);
      confere('com o título e sem arquivo: "Anexe o arquivo do documento."', f.texto === 'Anexe o arquivo do documento.' && chamadas(S, 'documento').length === 0 && S.envios.length === 0, JSON.stringify(f));
      // ── a escolha do arquivo ──
      const txtInterno = arquivoDeMentira('nota-interna.txt'), vazio = arquivoDeMentira('vazio.pdf', 0), grande = arquivoDeMentira('grande.pdf', 21 * 1024 * 1024), bom = arquivoDeMentira('Canhoto_2.pdf');
      await escolherArquivo(page, NOVO_DOCUMENTO, 'Escolher o arquivo do documento', txtInterno);
      let b = await blocoDoArquivo(page, NOVO_DOCUMENTO);
      confere('um arquivo de tipo que não é aceito (.txt) é recusado na tela, com a frase certa, e nada fica escolhido', b.erro === 'O arquivo "nota-interna.txt" não é de um tipo aceito. Anexe um PDF, uma imagem (PNG, JPG, WEBP ou GIF), um documento do Word (DOC ou DOCX) ou uma planilha do Excel (XLS ou XLSX).' && b.atual === '' && b.campo === 'Escolher o arquivo do documento', JSON.stringify(b));
      await escolherArquivo(page, NOVO_DOCUMENTO, 'Escolher o arquivo do documento', vazio);
      b = await blocoDoArquivo(page, NOVO_DOCUMENTO);
      confere('um arquivo vazio é recusado: "O arquivo "vazio.pdf" está vazio."', b.erro === 'O arquivo "vazio.pdf" está vazio.' && b.atual === '', JSON.stringify(b));
      await escolherArquivo(page, NOVO_DOCUMENTO, 'Escolher o arquivo do documento', grande);
      b = await blocoDoArquivo(page, NOVO_DOCUMENTO);
      confere('um arquivo maior que 20 MB é recusado: "O arquivo tem mais de 20 MB. Reduza o arquivo."', b.erro === 'O arquivo tem mais de 20 MB. Reduza o arquivo.' && b.atual === '', JSON.stringify(b));
      confere('os arquivos recusados não preencheram o título (o que a pessoa digitou fica)', (await valorDe(page, 'Título *', NOVO_DOCUMENTO)) === 'Canhoto da entrega 2');
      await escolherArquivo(page, NOVO_DOCUMENTO, 'Escolher o arquivo do documento', bom);
      b = await blocoDoArquivo(page, NOVO_DOCUMENTO);
      confere('o arquivo bom aparece com o nome, o tamanho e "sobe ao salvar", com "Tirar", e o erro some; o título digitado NÃO é trocado', /Canhoto_2\.pdf 2 KB · sobe ao salvar/.test(b.atual) && b.botoes.includes('Tirar') && b.campo === null && b.erro === ''
        && (await valorDe(page, 'Título *', NOVO_DOCUMENTO)) === 'Canhoto da entrega 2', JSON.stringify(b));
      await clicarBotao(page, 'Tirar', NOVO_DOCUMENTO); await espera(300);
      b = await blocoDoArquivo(page, NOVO_DOCUMENTO);
      confere('"Tirar" volta ao campo de escolher', b.atual === '' && b.campo === 'Escolher o arquivo do documento', JSON.stringify(b));
      await digitar(page, 'Título *', '', NOVO_DOCUMENTO);
      await escolherArquivo(page, NOVO_DOCUMENTO, 'Escolher o arquivo do documento', bom);
      confere('com o título vazio, o nome do arquivo vira o título sugerido ("Canhoto 2": sem a extensão e sem o sublinhado)', (await valorDe(page, 'Título *', NOVO_DOCUMENTO)) === 'Canhoto 2', await valorDe(page, 'Título *', NOVO_DOCUMENTO));
      await digitar(page, 'Título *', 'Canhoto da entrega 2', NOVO_DOCUMENTO);
      // ── a ligação e a marca "mostra valores" ──
      const camposLig = await campo(page, 'Ligado a (opcional)', NOVO_DOCUMENTO);
      const grupos = await page.$eval(camposLig, el => [...el.querySelectorAll('optgroup')].map(g => ({ g: g.label, o: [...g.querySelectorAll('option')].map(x => x.text) })));
      const ent = (n, d, ne) => `Entrega ${n} · ${br(dia(d))} (empenho ${ne})`;
      confere('o campo "Ligado a" traz "Nenhum registro em especial" e quatro grupos, só com o que está ATIVO (nem o empenho 104, nem a entrega 2, nem o aditivo 4, nem a nota 1000)', JSON.stringify((await opcoesDoCampo(page, camposLig))[0]) === JSON.stringify('Nenhum registro em especial')
        && JSON.stringify(grupos) === JSON.stringify([
          { g: 'Empenhos', o: ['Empenho 2026NE000103', 'Empenho 2026NE000102', 'Empenho 2026NE000101'] },
          { g: 'Entregas', o: [ent(1, -1, '2026NE000103'), ent(1, -3, '2026NE000101')] },
          { g: 'Aditivos', o: ['Aditivo 1 "1º Termo Aditivo"', 'Aditivo 2', 'Aditivo 3 "2º Termo Aditivo"', 'Aditivo 5'] },
          { g: 'Notas fiscais', o: ['Nota 3001', 'Nota 1002', 'Nota 2001', 'Nota 1001 (série 1)'] },
        ]), JSON.stringify(grupos));
      const marca1 = await marcaDoDocumento(page, NOVO_DOCUMENTO);
      confere('para o comprovante de entrega a caixa "mostra valores" está livre e desmarcada', !!marca1 && !marca1.marcada && !marca1.desligada, JSON.stringify(marca1));
      await preencherDocumento(page, { tipo: 'ata_contrato' });
      const marca2 = await marcaDoDocumento(page, NOVO_DOCUMENTO);
      const fa = await faixaDaJanela(page, NOVO_DOCUMENTO);
      confere('para "Ata ou contrato assinado" a caixa fica marcada e travada (o tipo sempre mostra valores) e a janela avisa em vermelho que já existe outra ata ativa («Ata assinada»), sem impedir',
        !!marca2 && marca2.marcada && marca2.desligada && /sempre mostra valores/.test(await textoDaJanela(page, NOVO_DOCUMENTO)) && /Já existe outro documento ativo do tipo "Ata ou contrato assinado" nesta ata \(«Ata assinada»\)/.test(fa.texto) && /Isto só avisa/.test(fa.texto), JSON.stringify({ marca2, fa }));
      await preencherDocumento(page, { tipo: 'comprovante_entrega', ligacao: `nota:${nid(2)}`, obs: 'Entregue na recepção do órgão' });
      confere('de volta ao comprovante o aviso da ata repetida some', !/Já existe outro documento ativo/.test(await textoDaJanela(page, NOVO_DOCUMENTO)));
      await foto(page, 'documento_anexar');
      // ── gravar: o arquivo sobe ANTES, depois o documento vai ao banco ──
      await gravarNaJanela(page, NOVO_DOCUMENTO, 'Anexar documento', 300);
      await esperarSumir(page, NOVO_DOCUMENTO); await espera(1000);
      const envios = S.envios.map(e => e.caminho);
      confere('o arquivo subiu ao bucket PRIVADO, na pasta desta ata, ANTES da gravação, com o nome seguro (e uma só vez)', envios.length === 1 && new RegExp(`^licitacoes/${V[0].id}/instrumentos/${ATA}/documentos/\\d+_Canhoto_2\\.pdf$`).test(envios[0]), JSON.stringify(envios));
      let ch = chamadas(S, 'documento'); let p = ch.length ? ch[0].corpo.p_dados : {};
      confere('o que vai ao banco: a ata, o tipo, o título, a observação, "mostra_valores: false", a ligação (tipo e código) e o endereço privado do arquivo com o nome que a pessoa deu',
        ch.length === 1 && ch[0].corpo.p_id === null && ch[0].corpo.p_atualizado_em === null && Object.keys(p).sort().join() === 'arquivo,arquivo_nome,instrumento_id,ligacao_id,ligacao_tipo,mostra_valores,observacao,tipo,titulo'
        && p.instrumento_id === ATA && p.tipo === 'comprovante_entrega' && p.titulo === 'Canhoto da entrega 2' && p.observacao === 'Entregue na recepção do órgão' && p.mostra_valores === false && p.ligacao_tipo === 'nota' && p.ligacao_id === nid(2)
        && p.arquivo === 'privado:' + envios[0] && p.arquivo_nome === 'Canhoto_2.pdf', JSON.stringify(ch));
      confere('o aviso verde diz "Documento anexado." e só a função dos documentos foi chamada (uma gravação)', (await toasts(page)).some(x => /Documento anexado\./.test(x)) && gravadas(gravacoes).filter(g => !/\/storage\/v1\//.test(g.url)).length === 1, JSON.stringify({ t: await toasts(page), g: gravadas(gravacoes).map(g => g.url) }));
      let l = await linhasDosDocumentos(page);
      confere('a lista relida mostra o documento novo em primeiro, com o tipo, a ligação, quem anexou e sem "Restrito"; a aba passa a contar 8 e o número do alto também',
        l.length === 8 && l[0].titulo === 'Canhoto da entrega 2' && !l[0].restrito && l[0].tipo === 'Comprovante de entrega ou recebimento' && l[0].ligacao === 'Nota 1002' && /ZZTESTE$/.test(l[0].anexado) && l[0].arquivo === 'Canhoto_2.pdf'
        && (await abasDeDentro(page)).find(a => a.r === 'Documentos').c === '8' && (await kpis(page))[0].val === '8', JSON.stringify({ l0: l[0], abas: await abasDeDentro(page) }));
      const hi = S.instrumentos.find(i => i.id === ATA).historico.slice(-1)[0];
      confere('o histórico da ata ganhou a frase do banco (com o título, porque o documento não mostra valores)', hi.acao === 'documento_anexado' && hi.texto === 'anexou o documento «Canhoto da entrega 2» (Comprovante de entrega ou recebimento), ligado à nota 1002', JSON.stringify(hi));
      confere('a lista segue sem aviso vermelho (o banco não devolveu nenhum)', (await faixasVermelhas(page, '.acn-ct-painel')).length === 0, JSON.stringify(await faixasVermelhas(page, '.acn-ct-painel')));
      // ── uma segunda "ata assinada": o banco registra e AVISA ──
      await abrirAnexar(page);
      await preencherDocumento(page, { tipo: 'ata_contrato', titulo: 'Ata assinada (versão 2)' });
      await escolherArquivo(page, NOVO_DOCUMENTO, 'Escolher o arquivo do documento', arquivoDeMentira('Ata_v2.pdf'));
      await gravarNaJanela(page, NOVO_DOCUMENTO, 'Anexar documento', 300);
      await esperarSumir(page, NOVO_DOCUMENTO); await espera(1000);
      ch = chamadas(S, 'documento'); p = ch.length > 1 ? ch[1].corpo.p_dados : {};
      confere('a ata assinada vai ao banco com "mostra_valores: true" (o tipo sempre mostra) e sem ligação (os dois campos vazios)', ch.length === 2 && p.tipo === 'ata_contrato' && p.mostra_valores === true && p.ligacao_tipo === '' && p.ligacao_id === '', JSON.stringify(ch[1]));
      const fx = await page.$eval('.acn-ct-painel', e => e.innerText.replace(/\s+/g, ' '));
      confere('o aviso do banco aparece na aba, em vermelho, com o título e o texto dele, e "Entendi"', (await faixasVermelhas(page, '.acn-ct-painel')).some(t => /«Ata assinada \(versão 2\)» foi gravado, mas atenção:/.test(t) && /Já existe outro documento ativo do tipo "Ata ou contrato assinado" nesta ata\. Se este é o substituto, cancele o antigo \(com o motivo\)\. Foi registrado\./.test(t)) && /Entendi/.test(fx), fx.slice(0, 500));
      const kA = await kpis(page);
      confere('o quadro da ata assinada passa a dizer "2 arquivos ativos deste tipo"', kA[1].val === 'Anexada' && kA[1].sub === '2 arquivos ativos deste tipo', JSON.stringify(kA));
      const hi2 = S.instrumentos.find(i => i.id === ATA).historico.slice(-1)[0];
      confere('e o histórico da ata NÃO diz o título do documento restrito ("anexou um documento (Ata ou contrato assinado)")', hi2.texto === 'anexou um documento (Ata ou contrato assinado)' && !/versão 2/.test(hi2.texto), JSON.stringify(hi2));
      await clicarBotao(page, 'Entendi', '.acn-ct-painel'); await espera(300);
      confere('"Entendi" tira o aviso', (await faixasVermelhas(page, '.acn-ct-painel')).length === 0);
      confere('foram duas gravações e dois envios, e mais nada', gravadas(gravacoes).filter(g => !/\/storage\/v1\//.test(g.url)).length === 2 && S.envios.length === 2, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidorDeDocumentos();
    await cenario('D4 Ver e corrigir um documento: a janela, o arquivo que não se troca, só o que mudou vai ao banco, a ligação, o tipo que mostra valores e o histórico', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA); await abrirAbaDosDocumentos(page);
      const J = JANELA_DO_DOCUMENTO('Ofício de prorrogação');
      await abrirDocumentoDaLista(page, 'Ofício de prorrogação', J);
      const j = await lerJanelaDaNota(page, J);
      confere('a janela abre com o foco, todo campo com rótulo, os quatro campos e a caixa, sem o bloco de escolher o arquivo', !!j && j.foco && (await semRotulo(page, J)) === 0 && JSON.stringify(j.lab) === JSON.stringify(['Tipo *', 'Título *', 'Ligado a (opcional)', 'Observação (opcional)', 'Este documento mostra valores em reais'])
        && (await page.$(`${J} input[type=file]`)) === null && (await blocoDoArquivo(page, J)) === null, JSON.stringify(j));
      confere('os campos vêm preenchidos (tipo, título, ligação ao aditivo 5 e observação) e a caixa "mostra valores" está livre e desmarcada',
        (await valorDe(page, 'Tipo *', J)) === 'oficio' && (await valorDe(page, 'Título *', J)) === 'Ofício de prorrogação' && (await valorDe(page, 'Ligado a (opcional)', J)) === `aditivo:${aid(5)}` && (await valorDe(page, 'Observação (opcional)', J)) === 'Resposta do órgão ao pedido de prorrogação'
        && JSON.stringify(await marcaDoDocumento(page, J)) === JSON.stringify({ marcada: false, desligada: false }), JSON.stringify(await marcaDoDocumento(page, J)));
      const tx = await textoDaJanela(page, J);
      confere('o arquivo aparece como link com o nome, a janela diz que ele não se troca e quem anexou e quando', /Ofício de prorrogação\.pdf/.test(tx) && /O arquivo de um documento não se troca: para trocar, anexe um documento novo e cancele este \(com o motivo\)\./.test(tx) && /Anexado por Fulano em 23\/11\/2026\./.test(tx), tx.slice(-700));
      confere('o rodapé tem "Cancelar este documento", "Cancelar" e "Salvar alterações"', JSON.stringify(j.rodape.map(b => b.t)) === JSON.stringify(['Cancelar este documento', 'Cancelar', 'Salvar alterações']), JSON.stringify(j.rodape));
      const h0 = await historicoDaNota(page, J);
      confere('o histórico do documento tem a entrada de quando foi anexado ("Fulano anexou o documento, ligado ao aditivo 5")', h0.length === 1 && /Fulano anexou o documento, ligado ao aditivo 5$/.test(h0[0]), JSON.stringify(h0));
      await foto(page, 'documento_aberto');
      // ── salvar sem mexer: o banco responde "sem mudança" ──
      await gravarNaJanela(page, J, 'Salvar alterações', 300);
      await esperarSumir(page, J); await espera(800);
      let ch = chamadas(S, 'documento');
      confere('salvar sem mudar nada manda uma gravação SEM chave nenhuma e o carimbo que a tela leu; o aviso diz "Nada mudou neste documento."', ch.length === 1 && ch[0].corpo.p_id === did(3) && Object.keys(ch[0].corpo.p_dados).length === 0 && ch[0].corpo.p_atualizado_em === STAMP_D && (await toasts(page)).some(x => /Nada mudou neste documento\./.test(x)), JSON.stringify({ ch, t: await toasts(page) }));
      // ── corrigir só o título ──
      await abrirDocumentoDaLista(page, 'Ofício de prorrogação', J);
      await digitar(page, 'Título *', 'Ofício de prorrogação (resposta)', J);
      await gravarNaJanela(page, J, 'Salvar alterações', 300);
      await esperarSumir(page, J); await espera(900);
      ch = chamadas(S, 'documento');
      confere('corrigir só o título manda SÓ a chave "titulo" (e o carimbo que a tela leu); o aviso diz "Documento corrigido."', ch.length === 2 && JSON.stringify(ch[1].corpo.p_dados) === JSON.stringify({ titulo: 'Ofício de prorrogação (resposta)' }) && ch[1].corpo.p_atualizado_em === STAMP_D && (await toasts(page)).some(x => /Documento corrigido\./.test(x)), JSON.stringify(ch[1]));
      confere('a lista relida mostra o título novo (no mesmo lugar) e a janela dele agora tem 2 entradas no histórico, a mais nova primeiro', (await titulosDosDocumentos(page)).includes('Ofício de prorrogação (resposta)') && !(await titulosDosDocumentos(page)).includes('Ofício de prorrogação'), JSON.stringify(await titulosDosDocumentos(page)));
      const J2 = JANELA_DO_DOCUMENTO('Ofício de prorrogação (resposta)');
      await abrirDocumentoDaLista(page, 'Ofício de prorrogação (resposta)', J2);
      const h1 = await historicoDaNota(page, J2);
      confere('o histórico: "ZZTESTE editou o documento: título" primeiro e a entrada de quando foi anexado depois', h1.length === 2 && /ZZTESTE editou o documento: título$/.test(h1[0]) && /Fulano anexou o documento/.test(h1[1]), JSON.stringify(h1));
      // ── trocar o tipo para um que mostra valores e a ligação para uma nota ──
      await preencherDocumento(page, { tipo: 'garantia', ligacao: `nota:${nid(2)}` }, J2);
      const marca = await marcaDoDocumento(page, J2);
      confere('trocar o tipo para "Garantia contratual" marca e trava a caixa "mostra valores"', !!marca && marca.marcada && marca.desligada, JSON.stringify(marca));
      await gravarNaJanela(page, J2, 'Salvar alterações', 300);
      await esperarSumir(page, J2); await espera(900);
      ch = chamadas(S, 'documento');
      confere('o que vai ao banco: SÓ o tipo, a marca (agora verdadeira) e a ligação (tipo e código juntos); o título e a observação não vão', ch.length === 3 && Object.keys(ch[2].corpo.p_dados).sort().join() === 'ligacao_id,ligacao_tipo,mostra_valores,tipo' && ch[2].corpo.p_dados.tipo === 'garantia' && ch[2].corpo.p_dados.mostra_valores === true
        && ch[2].corpo.p_dados.ligacao_tipo === 'nota' && ch[2].corpo.p_dados.ligacao_id === nid(2) && ch[2].corpo.p_id === did(3), JSON.stringify(ch[2]));
      let l = await linhasDosDocumentos(page);
      const novo = l.find(r => r.titulo === 'Ofício de prorrogação (resposta)');
      confere('a linha passa a ser "Garantia contratual", com o selo "Restrito" e ligada à "Nota 1002"', !!novo && novo.restrito && novo.tipo === 'Garantia contratual' && novo.ligacao === 'Nota 1002', JSON.stringify(novo));
      const hi = S.instrumentos.find(i => i.id === ATA).historico.slice(-1)[0];
      confere('o histórico da ata NÃO diz o título (o documento passou a mostrar valores): "editou um documento (Ofício ou autorização): tipo, marca …, ligado à nota 1002"', hi.acao === 'documento_editado' && hi.texto === 'editou um documento (Ofício ou autorização): tipo, marca "mostra valores", ligado à nota 1002' && !/resposta/.test(hi.texto), JSON.stringify(hi));
      // ── tirar a ligação ──
      await abrirDocumentoDaLista(page, 'Ofício de prorrogação (resposta)', J2);
      await preencherDocumento(page, { ligacao: '' }, J2);
      await gravarNaJanela(page, J2, 'Salvar alterações', 300);
      await esperarSumir(page, J2); await espera(900);
      ch = chamadas(S, 'documento');
      confere('tirar a ligação manda os dois campos vazios ("ligacao_tipo" e "ligacao_id") e mais nada', ch.length === 4 && JSON.stringify(ch[3].corpo.p_dados) === JSON.stringify({ ligacao_tipo: '', ligacao_id: '' }), JSON.stringify(ch[3]));
      confere('a linha passa a dizer "—" na ligação', (await linhasDosDocumentos(page)).find(r => r.titulo === 'Ofício de prorrogação (resposta)').ligacao === '—');
      // ── marcar "mostra valores" num ofício ──
      const J8 = JANELA_DO_DOCUMENTO('Ofício sobre a nota 1001');
      await abrirDocumentoDaLista(page, 'Ofício sobre a nota 1001', J8);
      await page.click(`${J8} .acn-ct-marca input`); await espera(200);
      await gravarNaJanela(page, J8, 'Salvar alterações', 300);
      await esperarSumir(page, J8); await espera(900);
      ch = chamadas(S, 'documento');
      confere('marcar a caixa de um ofício manda só "mostra_valores: true" e a linha ganha o selo "Restrito"', ch.length === 5 && JSON.stringify(ch[4].corpo.p_dados) === JSON.stringify({ mostra_valores: true }) && (await linhasDosDocumentos(page)).find(r => r.titulo === 'Ofício sobre a nota 1001').restrito, JSON.stringify(ch[4]));
      // ── fechar com o que foi digitado: o Esc pergunta antes (o botão "Cancelar" do rodapé é a saída de quem desiste de propósito, como em todas as janelas do módulo) ──
      const JC1 = JANELA_DO_DOCUMENTO('Canhoto da entrega 1');
      await abrirDocumentoDaLista(page, 'Canhoto da entrega 1', JC1);
      await digitar(page, 'Título *', 'Canhoto mudado', JC1);
      await page.keyboard.press('Escape'); await espera(500);
      const pergunta = (await page.$('.acn-dialogo')) ? await page.$eval('.acn-dialogo', e => e.innerText.replace(/\s+/g, ' ')) : '';
      confere('o Esc com o título mexido pergunta antes ("O que foi digitado ainda não foi gravado e se perde. Fechar mesmo assim?") e a janela segue aberta', /O que foi digitado ainda não foi gravado e se perde\. Fechar mesmo assim\?/.test(pergunta) && !!(await page.$(JC1)), pergunta);
      await clicarBotao(page, 'Cancelar', '.acn-dialogo'); await espera(300);
      confere('"Cancelar" na pergunta mantém a janela e o título mexido', !(await page.$('.acn-dialogo')) && (await valorDe(page, 'Título *', JC1)) === 'Canhoto mudado');
      await page.keyboard.press('Escape'); await espera(500);
      await clicarBotao(page, 'Sim, continuar', '.acn-dialogo'); await espera(400);
      confere('"Sim, continuar" fecha a janela sem gravar, e nenhuma gravação a mais foi feita (o documento não foi alterado)', !(await page.$(JC1)) && !(await page.$('.acn-dialogo')) && chamadas(S, 'documento').length === 5 && gravadas(gravacoes).filter(g => !/\/storage\/v1\//.test(g.url)).length === 5 && S.envios.length === 0, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidorDeDocumentos();
    await cenario('D5 Cancelar um documento: a pergunta, o motivo de 5 letras, o que vai ao banco, o documento cancelado só para leitura e o arquivo que continua guardado', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA); await abrirAbaDosDocumentos(page);
      const J = JANELA_DO_DOCUMENTO('Canhoto da entrega 1');
      await abrirDocumentoDaLista(page, 'Canhoto da entrega 1', J);
      const tx0 = await textoDaJanela(page, J);
      confere('a janela diz o que o cancelamento faz ("Cancelar guarda o motivo e tira o documento da lista de ativos; a linha e o arquivo continuam guardados.")', /Cancelar guarda o motivo e tira o documento da lista de ativos; a linha e o arquivo continuam guardados\./.test(tx0), tx0.slice(-600));
      await clicarBotao(page, 'Cancelar este documento', J);
      await esperarPergunta(page);
      const pergunta = await page.$eval('.acn-dialogo', e => e.innerText.replace(/\s+/g, ' '));
      confere('a pergunta diz o título, que a linha e o arquivo continuam guardados e que o documento deixa de valer para a ata', pergunta.includes('Cancelar o documento «Canhoto da entrega 1»?') && pergunta.includes('A linha e o arquivo continuam guardados, com o motivo, mas o documento deixa de valer para a ata.'), pergunta);
      await page.type('.acn-dialogo-campo', 'abc');
      await clicarBotao(page, 'Confirmar', '.acn-dialogo'); await espera(500);
      const curto = await faixasVermelhas(page, J);
      confere('motivo com menos de 5 letras é recusado na tela e NADA vai ao banco', curto.some(t => /Diga o motivo do cancelamento \(5 letras ou mais\)\./.test(t)) && chamadas(S, 'cancelar_documento').length === 0, JSON.stringify(curto));
      await clicarBotao(page, 'Cancelar este documento', J);
      await esperarPergunta(page);
      await page.type('.acn-dialogo-campo', 'Entregue ao órgão errado');
      await clicarBotao(page, 'Confirmar', '.acn-dialogo');
      await esperarSumir(page, J); await espera(900);
      const ch = chamadas(S, 'cancelar_documento');
      confere('o que vai ao banco: o código do documento, o motivo e o carimbo que a tela leu (a trava de quem mexeu antes)', ch.length === 1 && ch[0].corpo.p_id === did(4) && ch[0].corpo.p_motivo === 'Entregue ao órgão errado' && ch[0].corpo.p_atualizado_em === STAMP_D, JSON.stringify(ch));
      confere('uma só gravação, pela função do banco, e o aviso verde diz o título', gravadas(gravacoes).length === 1 && /licitacao_documento_cancelar/.test(gravadas(gravacoes)[0].url) && (await toasts(page)).some(x => /Documento «Canhoto da entrega 1» cancelado\./.test(x)), JSON.stringify({ g: gravadas(gravacoes).map(g => g.url), t: await toasts(page) }));
      confere('o documento sai da lista de ativos (6) e os chips passam a Ativos 6, Cancelados 2, Todos 8', !(await titulosDosDocumentos(page)).includes('Canhoto da entrega 1') && (await titulosDosDocumentos(page)).length === 6
        && /Ativos\s*6/.test((await chips(page, 'Mostrar'))[0].t) && /Cancelados\s*2/.test((await chips(page, 'Mostrar'))[1].t) && (await abasDeDentro(page)).find(a => a.r === 'Documentos').c === '6', JSON.stringify(await chips(page, 'Mostrar')));
      confere('a apólice e o canhoto aparecem em "Cancelados", com o selo "Cancelado" e o botão "Ver"', await (async () => { await clicarChip(page, 'Mostrar', 'Cancelados 2'); await espera(300); const l = await linhasDosDocumentos(page); return l.length === 2 && l.every(r => r.situacao === 'Cancelado' && r.acoes === 'Ver' && /retirado/.test(r.cls)); })(), JSON.stringify(await linhasDosDocumentos(page)));
      const hi = S.instrumentos.find(i => i.id === ATA).historico.slice(-1)[0];
      confere('o histórico da ata diz o título (o documento não mostra valores) e o motivo', hi.acao === 'documento_cancelado' && hi.texto === 'cancelou o documento «Canhoto da entrega 1» (Comprovante de entrega ou recebimento) (Entregue ao órgão errado)', JSON.stringify(hi));
      // ── o documento cancelado só se lê ──
      const JC = JANELA_DO_DOCUMENTO('Canhoto da entrega 1 · cancelado');
      await abrirDocumentoDaLista(page, 'Canhoto da entrega 1', JC);
      const jc = await lerJanelaDaNota(page, JC);
      const fx = await faixaDaJanela(page, JC);
      confere('a janela do cancelado tem todos os campos travados, só o botão "Fechar" e a faixa vermelha com o motivo e quem cancelou', !!jc && jc.todosTravados && JSON.stringify(jc.rodape.map(b => b.t)) === JSON.stringify(['Fechar']) && /Documento cancelado em .* por ZZTESTE\. Motivo: Entregue ao órgão errado\./.test(fx.texto) && /o arquivo continua guardado e abre pelo link abaixo/.test(fx.texto), JSON.stringify({ jc, fx }));
      const hc = await historicoDaNota(page, JC);
      confere('o histórico do cancelado diz "ZZTESTE cancelou o documento (Entregue ao órgão errado)" e o arquivo segue com link', hc.length === 2 && /ZZTESTE cancelou o documento \(Entregue ao órgão errado\)$/.test(hc[0]) && /Canhoto 1\.jpg/.test(await textoDaJanela(page, JC)), JSON.stringify(hc));
      await foto(page, 'documento_cancelado');
      await clicarBotao(page, 'Fechar', `${JC} .acn-modal-rodape`); await espera(300);
      confere('fechar não grava nada', gravadas(gravacoes).length === 1);
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidorDeDocumentos();
    await cenario('D6 As recusas do banco: o arquivo recusado (e reaproveitado), a ligação que mudou (a página lê de novo sem perder o digitado), outra pessoa que mexeu, o documento que sumiu, a falha do envio e a recusa que é do que foi digitado', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA); await abrirAbaDosDocumentos(page);
      const semStorage = () => gravadas(gravacoes).filter(g => !/\/storage\/v1\//.test(g.url));
      // ── A: o banco recusa o ARQUIVO (LD023): só a frase, sem botão de reler; o arquivo já enviado fica para a tentativa seguinte ──
      await abrirAnexar(page);
      await preencherDocumento(page, { tipo: 'oficio', titulo: 'Ofício de teste', ligacao: `aditivo:${aid(2)}`, obs: 'Texto digitado' });
      await escolherArquivo(page, NOVO_DOCUMENTO, 'Escolher o arquivo do documento', arquivoDeMentira('Oficio_recusa.pdf'));
      S.respostaDoProximoDocumento = { ok: false, codigo: 'LD023', erro: 'O arquivo não está na pasta desta ata ou contrato. Envie o arquivo de novo.', reler: false };
      await gravarNaJanela(page, NOVO_DOCUMENTO, 'Anexar documento', 1200);
      let f = await faixaDaJanela(page, NOVO_DOCUMENTO);
      confere('uma recusa que é do arquivo (LD023) mostra só a frase do banco, sem botão de reler, e a janela segue aberta com tudo digitado', f.aberto && f.texto === 'O arquivo não está na pasta desta ata ou contrato. Envie o arquivo de novo.' && f.botoes.length === 0
        && (await valorDe(page, 'Título *', NOVO_DOCUMENTO)) === 'Ofício de teste' && S.envios.length === 1 && chamadas(S, 'documento').length === 1, JSON.stringify({ f, envios: S.envios.length }));
      // ── B: a ligação mudou (LD021): "Ler os dados de novo", sem fechar a janela e sem perder o digitado; o MESMO arquivo é reaproveitado ──
      S.respostaDoProximoDocumento = { ok: false, codigo: 'LD021', erro: 'Escolha um aditivo desta ata ou contrato (talvez a lista de aditivos esteja antiga). Releia e faça de novo.', reler: true };
      await gravarNaJanela(page, NOVO_DOCUMENTO, 'Anexar documento', 1200);
      f = await faixaDaJanela(page, NOVO_DOCUMENTO);
      const ch2 = chamadas(S, 'documento');
      confere('a tentativa seguinte reaproveita o MESMO arquivo (um envio só) e leva o mesmo endereço privado ao banco', S.envios.length === 1 && ch2.length === 2 && ch2[0].corpo.p_dados.arquivo === ch2[1].corpo.p_dados.arquivo && /^privado:licitacoes\//.test(ch2[1].corpo.p_dados.arquivo), JSON.stringify({ envios: S.envios.length, a: ch2.map(c => c.corpo.p_dados.arquivo) }));
      confere('LD021 mostra a frase do banco e o botão "Ler os dados de novo" (e NÃO "Fechar e ler de novo": o que foi digitado vale)', f.texto.startsWith('Escolha um aditivo desta ata ou contrato') && f.botoes.length === 1 && f.botoes[0] === 'Ler os dados de novo', JSON.stringify(f));
      const lidas = S.leituras;
      await clicarBotao(page, 'Ler os dados de novo', NOVO_DOCUMENTO); await espera(1500);
      confere('"Ler os dados de novo" lê a página (uma leitura a mais) SEM fechar a janela e sem perder o título, a observação nem o arquivo escolhido', S.leituras === lidas + 1 && !!(await page.$(NOVO_DOCUMENTO)) && (await valorDe(page, 'Título *', NOVO_DOCUMENTO)) === 'Ofício de teste'
        && (await valorDe(page, 'Observação (opcional)', NOVO_DOCUMENTO)) === 'Texto digitado' && /Oficio_recusa\.pdf/.test((await blocoDoArquivo(page, NOVO_DOCUMENTO)).atual), JSON.stringify({ lidas, agora: S.leituras }));
      await gravarNaJanela(page, NOVO_DOCUMENTO, 'Anexar documento', 300);
      await esperarSumir(page, NOVO_DOCUMENTO); await espera(900);
      const ch3 = chamadas(S, 'documento');
      confere('a terceira tentativa grava o documento, ainda com o MESMO arquivo (um envio no total e três chamadas ao banco)', S.envios.length === 1 && ch3.length === 3 && ch3[2].corpo.p_dados.arquivo === ch3[0].corpo.p_dados.arquivo && (await titulosDosDocumentos(page))[0] === 'Ofício de teste', JSON.stringify({ envios: S.envios.length, titulos: (await titulosDosDocumentos(page)).slice(0, 2) }));
      // ── C: o registro a que o documento se liga foi cancelado por outra pessoa (LD022 de verdade, pela regra do servidor de mentira): a janela lê de novo e a ligação sumida volta para "Nenhum" ──
      await abrirAnexar(page);
      await preencherDocumento(page, { tipo: 'oficio', titulo: 'Ofício da ligação', ligacao: `aditivo:${aid(3)}` });
      await escolherArquivo(page, NOVO_DOCUMENTO, 'Escolher o arquivo do documento', arquivoDeMentira('Oficio_ligacao.pdf'));
      S.aditivos.find(a => a.id === aid(3)).situacao = 'cancelado';   // "outra pessoa" cancelou o aditivo 3 depois de a página ser lida
      await gravarNaJanela(page, NOVO_DOCUMENTO, 'Anexar documento', 1200);
      f = await faixaDaJanela(page, NOVO_DOCUMENTO);
      confere('o aditivo cancelado por outra pessoa é recusado pelo banco (LD022) com a frase dele e "Ler os dados de novo"', f.texto === 'O aditivo 3 está cancelado: escolha outro ou deixe o documento sem ligação.' && f.botoes.join() === 'Ler os dados de novo', JSON.stringify(f));
      await clicarBotao(page, 'Ler os dados de novo', NOVO_DOCUMENTO); await espera(1500);
      const sel = await campo(page, 'Ligado a (opcional)', NOVO_DOCUMENTO);
      confere('depois de ler de novo, o aditivo cancelado não é mais oferecido e o campo volta a "Nenhum registro em especial" (não fica em branco)', !(await opcoesDoCampo(page, sel)).some(o => /Aditivo 3/.test(o)) && (await page.$eval(sel, el => el.options[el.selectedIndex] ? el.options[el.selectedIndex].text : '(nenhuma)')) === 'Nenhum registro em especial', await page.$eval(sel, el => el.selectedIndex + '/' + el.value));
      await gravarNaJanela(page, NOVO_DOCUMENTO, 'Anexar documento', 300);
      await esperarSumir(page, NOVO_DOCUMENTO); await espera(900);
      const ch4 = chamadas(S, 'documento');
      confere('gravar sem a ligação funciona (os dois campos vazios) e o documento entra', ch4.length === 5 && ch4[4].corpo.p_dados.ligacao_tipo === '' && ch4[4].corpo.p_dados.ligacao_id === '' && (await titulosDosDocumentos(page))[0] === 'Ofício da ligação', JSON.stringify(ch4.slice(3).map(c => c.corpo.p_dados.ligacao_tipo)));
      // ── D: outra pessoa mexeu no documento (LD003): "Fechar e ler de novo" fecha a janela e a lista mostra o que a outra pessoa gravou ──
      const J = JANELA_DO_DOCUMENTO('Canhoto da entrega 1');
      await abrirDocumentoDaLista(page, 'Canhoto da entrega 1', J);
      await digitar(page, 'Título *', 'Canhoto (minha versão)', J);
      const doc4 = S.documentos.find(x => x.id === did(4));
      doc4.titulo = 'Canhoto (versão da outra pessoa)'; doc4.atualizado_em = '2026-11-30T16:00:00.000001+00:00';   // a "outra pessoa" gravou depois de a janela abrir
      await gravarNaJanela(page, J, 'Salvar alterações', 1200);
      f = await faixaDaJanela(page, J);
      confere('quem mexeu depois (LD003): a frase do banco e "Fechar e ler de novo" (nada é regravado por cima)', f.texto === 'Outra pessoa mexeu neste documento depois que você abriu. Releia e faça de novo.' && f.botoes.join() === 'Fechar e ler de novo' && doc4.titulo === 'Canhoto (versão da outra pessoa)', JSON.stringify(f));
      await clicarBotao(page, 'Fechar e ler de novo', J); await espera(1500);
      confere('"Fechar e ler de novo" fecha a janela e a lista passa a mostrar o título da outra pessoa', !(await page.$(J)) && (await titulosDosDocumentos(page)).includes('Canhoto (versão da outra pessoa)') && !(await titulosDosDocumentos(page)).includes('Canhoto (minha versão)'), JSON.stringify(await titulosDosDocumentos(page)));
      // ── E: o documento sumiu da leitura (LD002) na hora de cancelar ──
      const J3 = JANELA_DO_DOCUMENTO('Ofício sobre a nota 1001');
      await abrirDocumentoDaLista(page, 'Ofício sobre a nota 1001', J3);
      S.documentos = S.documentos.filter(x => x.id !== did(8));   // "outra pessoa" tirou o documento do banco
      await clicarBotao(page, 'Cancelar este documento', J3);
      await esperarPergunta(page);
      await page.type('.acn-dialogo-campo', 'Documento duplicado');
      await clicarBotao(page, 'Confirmar', '.acn-dialogo'); await espera(1200);
      f = await faixaDaJanela(page, J3);
      confere('cancelar um documento que sumiu (LD002): a frase do banco e "Fechar e ler de novo"', f.texto === 'Não achei este documento (talvez a lista esteja antiga). Releia e faça de novo.' && f.botoes.join() === 'Fechar e ler de novo' && chamadas(S, 'cancelar_documento').length === 1, JSON.stringify(f));
      await clicarBotao(page, 'Fechar e ler de novo', J3); await espera(1500);
      confere('depois de ler de novo o documento não está mais na lista', !(await page.$(J3)) && !(await titulosDosDocumentos(page)).includes('Ofício sobre a nota 1001'), JSON.stringify(await titulosDosDocumentos(page)));
      // ── F: a falha do ENVIO (o armazenamento recusa o tamanho): nada é gravado e a tentativa seguinte sobe de novo ──
      await abrirAnexar(page);
      await preencherDocumento(page, { tipo: 'outro', titulo: 'Documento do envio' });
      await escolherArquivo(page, NOVO_DOCUMENTO, 'Escolher o arquivo do documento', arquivoDeMentira('Envio_falha.pdf'));
      const enviosAntes = S.envios.length, gravacoesAntes = chamadas(S, 'documento').length;
      S.falharEnvio = { status: 413, body: { statusCode: '413', error: 'Payload too large', message: 'The object exceeded the maximum allowed size' } };
      await gravarNaJanela(page, NOVO_DOCUMENTO, 'Anexar documento', 1200);
      f = await faixaDaJanela(page, NOVO_DOCUMENTO);
      confere('o envio falha: a faixa diz "Falha ao enviar o arquivo: …" com o motivo em português (o limite do sistema) e NADA é gravado', /^Falha ao enviar o arquivo: .*50 MB/.test(f.texto) && f.botoes.length === 0 && S.envios.length === enviosAntes + 1 && chamadas(S, 'documento').length === gravacoesAntes, JSON.stringify(f));
      await gravarNaJanela(page, NOVO_DOCUMENTO, 'Anexar documento', 300);
      await esperarSumir(page, NOVO_DOCUMENTO); await espera(900);
      confere('na tentativa seguinte o arquivo sobe de novo (o outro não chegou a ser guardado) e o documento é gravado', S.envios.length === enviosAntes + 2 && chamadas(S, 'documento').length === gravacoesAntes + 1 && (await titulosDosDocumentos(page))[0] === 'Documento do envio', JSON.stringify({ envios: S.envios.length - enviosAntes }));
      // ── G: uma recusa que é do que foi digitado (LD031, por exemplo): só a frase, sem botão ──
      await abrirAnexar(page);
      await preencherDocumento(page, { tipo: 'outro', titulo: 'Documento recusado' });
      await escolherArquivo(page, NOVO_DOCUMENTO, 'Escolher o arquivo do documento', arquivoDeMentira('Recusado.pdf'));
      S.respostaDoProximoDocumento = { ok: false, codigo: 'LD031', erro: 'Este documento mostra valores em reais: só quem tem a caixa "Ver valores" o anexa ou o altera.', reler: false };
      await gravarNaJanela(page, NOVO_DOCUMENTO, 'Anexar documento', 1200);
      f = await faixaDaJanela(page, NOVO_DOCUMENTO);
      confere('uma recusa que não pede reler mostra só a frase e a janela segue aberta com o digitado', f.aberto && /^Este documento mostra valores em reais/.test(f.texto) && f.botoes.length === 0 && (await valorDe(page, 'Título *', NOVO_DOCUMENTO)) === 'Documento recusado', JSON.stringify(f));
      // ── H: o servidor de rede falha (resposta HTTP de erro): a frase em português, sem "[object Object]" ──
      S.respostaDoProximoDocumento = { __http: { status: 500, body: { code: 'XX000', message: 'falha simulada', details: null, hint: null } } };
      await gravarNaJanela(page, NOVO_DOCUMENTO, 'Anexar documento', 1200);
      f = await faixaDaJanela(page, NOVO_DOCUMENTO);
      confere('uma falha de rede/servidor mostra uma frase (nunca vazia nem "[object Object]") e não fecha a janela', f.aberto && f.texto.length > 10 && !/object Object/.test(f.texto) && !!(await page.$(NOVO_DOCUMENTO)), JSON.stringify(f));
      await page.keyboard.press('Escape'); await espera(500);
      await clicarBotao(page, 'Sim, continuar', '.acn-dialogo'); await espera(400);
      confere('o Esc com o digitado pergunta e "Sim, continuar" fecha; e tudo o que saiu da tela para o banco foi pelas duas funções dos documentos (nenhuma gravação direta em tabela)', !(await page.$(NOVO_DOCUMENTO)) && !(await page.$('.acn-dialogo')) && semStorage().length > 0
        && semStorage().every(g => /\/rpc\/licitacao_documento_(gravar|cancelar)(\?|$)/.test(g.url)), JSON.stringify(semStorage().map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidorDeDocumentos();
    await cenario('D7 Leitura que falha: a aba dos documentos não diz "nenhum documento" nem "zero"; com documentos já na tela a leitura que falha mantém o que havia e avisa; "Tentar de novo" lê; resposta sem a lista (ou com o número de ocultos errado) vale como leitura que falhou', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      const faixaDaAba = () => page.evaluate(() => { const f = document.querySelector('.acn-ct-painel .acn-faixa.tom-erro'); return f ? f.innerText.replace(/\s+/g, ' ').trim() : ''; });
      const esperarFaixa = async () => { await page.waitForFunction(() => /Não foi possível ler os documentos/.test(document.querySelector('.acn-ct-painel').innerText), { timeout: 30000 }); await espera(500); };
      const lerDeNovoPeloIcone = () => page.evaluate(() => [...document.querySelectorAll('.acn-ct-painel .acn-ct-barra-acoes button')].find(b => b.getAttribute('aria-label') === 'Ler os documentos de novo').click());
      const botaoAnexar = () => page.evaluate(() => { const b = [...document.querySelectorAll('.acn-ct-painel .acn-ct-barra-acoes button')].find(x => x.innerText.trim() === 'Anexar documento'); return b ? { off: b.disabled, title: b.getAttribute('title') } : null; });
      // ── A: a primeira leitura falha ──
      S.falharLeitura = true;
      await abrirLink(page, `#/licitacoes/contrato/${ATA}?aba=documentos`);
      await page.waitForSelector('.acn-ct-pagina', { timeout: 40000 });
      await esperarFaixa();
      const t = await page.$eval('.acn-ct-painel', e => e.innerText.replace(/\s+/g, ' '));
      confere('a faixa vermelha diz que não foi possível ler os documentos e que isso não quer dizer que não haja nenhum; a tela NÃO diz "Nenhum documento anexado ainda" e a lista manda olhar o aviso',
        /Não foi possível ler os documentos \(.+\)\. Isso não quer dizer que não haja nenhum\./.test(t) && !/última leitura que deu certo/.test(t) && !/Nenhum documento anexado ainda/.test(t) && /Não foi possível ler os documentos \(veja o aviso acima\)\./.test(t) && /Tentar de novo/.test(t), t.slice(0, 600));
      const k = await kpis(page);
      confere('os números mostram "—" e "sem leitura" (nunca "0 documentos ativos")', k.length === 2 && k.every(x => x.val === '—' && x.sub === 'sem leitura'), JSON.stringify(k));
      const abas = await abasDeDentro(page);
      const dadoDosDocs = await page.evaluate(() => [...document.querySelectorAll('.acn-ct-dado')].some(x => x.innerText.replace(/\s+/g, ' ').trim().startsWith('Documentos')));
      confere('a aba "Documentos" não mostra contagem e o alto da página não afirma nada sobre os documentos', abas.find(a => a.r === 'Documentos').c === null && !dadoDosDocs, JSON.stringify({ abas, dadoDosDocs }));
      const anx = await botaoAnexar();
      confere('"Anexar documento" fica desligado e diz o porquê (a janela precisa dos registros e dos documentos lidos)', !!anx && anx.off && anx.title === 'Espere a leitura da página (ou use "Tentar de novo")', JSON.stringify(anx));
      await foto(page, 'documentos_leitura_falhou');
      // ── B: "Tentar de novo" ──
      S.falharLeitura = false;
      await clicarBotao(page, 'Tentar de novo', '.acn-ct-painel'); await espera(1500);
      const k2 = await kpis(page), abas2 = await abasDeDentro(page);
      confere('"Tentar de novo" lê: a faixa some, os números voltam (7 ativos, ata "Anexada"), a aba mostra "7" e a tabela tem as 7 linhas', !(await faixaDaAba()) && k2.length === 2 && k2[0].val === '7' && k2[1].val === 'Anexada' && abas2.find(a => a.r === 'Documentos').c === '7' && (await titulosDosDocumentos(page)).length === 7, JSON.stringify({ k2, abas2 }));
      const anx2 = await botaoAnexar();
      confere('com a leitura feita, "Anexar documento" volta a ficar ligado', !!anx2 && !anx2.off, JSON.stringify(anx2));
      // ── C: a página já tem os documentos e a leitura de agora falha ──
      S.falharLeitura = true;
      await lerDeNovoPeloIcone(); await esperarFaixa();
      const t3 = await faixaDaAba(), k3 = await kpis(page);
      confere('a leitura que falha com os documentos na tela mantém a lista e os números e diz que o que aparece é da última leitura que deu certo',
        /Não foi possível ler os documentos \(.+\)\. Isso não quer dizer que não haja nenhum; o que aparece abaixo é da última leitura que deu certo\./.test(t3) && (await titulosDosDocumentos(page)).length === 7 && k3.length === 2 && k3[0].val === '7' && k3.every(x => x.val !== '—' && x.sub !== 'sem leitura'), JSON.stringify({ t3, k3 }));
      const anx3 = await botaoAnexar();
      confere('e "Anexar documento" segue ligado (a página ainda tem os registros da última leitura; o banco confere de qualquer jeito)', !!anx3 && !anx3.off, JSON.stringify(anx3));
      // ── D: o banco responde, mas sem a lista de documentos: vale como leitura que falhou ──
      S.falharLeitura = false; S.semChaveDeDocumentos = true;
      await clicarBotao(page, 'Tentar de novo', '.acn-ct-painel'); await espera(1500);
      const t4 = await faixaDaAba();
      confere('uma resposta sem a lista de documentos não vira "nenhum documento": a faixa diz "O banco não respondeu o que era esperado." e os 7 da última leitura seguem na tela', /Não foi possível ler os documentos \(O banco não respondeu o que era esperado\.\)/.test(t4) && (await titulosDosDocumentos(page)).length === 7, t4);
      S.semChaveDeDocumentos = false;
      await clicarBotao(page, 'Tentar de novo', '.acn-ct-painel'); await espera(1500);
      confere('com o banco respondendo direito a faixa some', !(await faixaDaAba()) && (await kpis(page))[0].val === '7', await faixaDaAba());
      // ── E: o número de documentos ocultos que não é número também vale como leitura que falhou ──
      S.ocultosQueNaoEhNumero = true;
      await clicarBotao(page, 'Tentar de novo', '.acn-ct-painel').catch(() => lerDeNovoPeloIcone()); await espera(1500);
      const t5 = await faixaDaAba();
      confere('"documentos_ocultos" que não é número: a mesma faixa ("O banco não respondeu o que era esperado.")', /Não foi possível ler os documentos \(O banco não respondeu o que era esperado\.\)/.test(t5), t5);
      S.ocultosQueNaoEhNumero = false;
      // ── F: a PRIMEIRA leitura vem sem a lista ──
      S.semChaveDeDocumentos = true;
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.acn-ct-pagina', { timeout: 40000 });
      await esperarFaixa();
      const k5 = await kpis(page);
      confere('a primeira leitura sem a lista também mostra "—" (nunca "0") e a faixa diz que o banco não respondeu o esperado', k5.length === 2 && k5.every(x => x.val === '—' && x.sub === 'sem leitura') && /O banco não respondeu o que era esperado\./.test(await faixaDaAba()), JSON.stringify({ k5, f: await faixaDaAba() }));
      confere('nada foi gravado em nenhum momento', gravadas(gravacoes).length === 0, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  for (const [nome, largura, altura, toque] of [['celular 360', 360, 740, true], ['celular 390', 390, 844, true], ['tablet 820', 820, 1180, true], ['meia tela 960', 960, 900, false], ['tablet paisagem 1180', 1180, 820, true]]) {
    const S = novoServidorDeDocumentos();
    await cenario(`D8 Layout em ${nome}: a aba dos documentos e as janelas (anexar, anexar com o aviso da ata repetida, documento aberto e documento cancelado) sem rolagem para o lado e com o rodapé à vista`, { largura, altura, toque, simular: S.simular, escritaSimulada: S.escrita }, async ({ page }) => {
      const n = largura;
      await abrirPagina(page, ATA); await abrirAbaDosDocumentos(page);
      confere(`${nome}: aba "Documentos" sem rolagem lateral da página`, await semRolagemLateral(page), await page.evaluate(() => document.documentElement.scrollWidth + ' x ' + innerWidth));
      const barra = await page.evaluate(() => [...document.querySelectorAll('.acn-ct-painel .acn-ct-barra-acoes button')].map(b => { const r = b.getBoundingClientRect(); return { t: b.innerText.trim() || b.getAttribute('aria-label'), dentro: r.left >= -1 && r.right <= innerWidth + 1 }; }));
      confere(`${nome}: os botões da barra da aba (ler de novo e "Anexar documento") ficam inteiros na tela`, barra.length === 2 && barra.every(b => b.dentro), JSON.stringify(barra));
      const kp = await page.evaluate(() => [...document.querySelectorAll('.acn-ct-painel .acn-kpi')].map(k => { const r = k.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1; }));
      confere(`${nome}: os dois números ficam dentro da tela`, kp.length === 2 && kp.every(Boolean), JSON.stringify(kp));
      await foto(page, `layout_documentos_${n}`);
      // ── a janela de anexar ──
      await abrirAnexar(page);
      let j = await dentroDaTelaDe(page, NOVO_DOCUMENTO);
      confere(`${nome}: a janela "Anexar documento" cabe na tela, sem campo fora da moldura e com o rodapé à vista`, boaNaTela(j), JSON.stringify(j));
      await foto(page, `layout_documento_anexar_${n}`);
      await preencherDocumento(page, { tipo: 'ata_contrato', titulo: 'Ata assinada (outra versão)' });
      await escolherArquivo(page, NOVO_DOCUMENTO, 'Escolher o arquivo do documento', arquivoDeMentira('Ata_outra_versao_com_um_nome_bem_comprido_para_testar_a_quebra_de_linha.pdf'));
      j = await dentroDaTelaDe(page, NOVO_DOCUMENTO);
      confere(`${nome}: com o aviso da ata repetida e um arquivo de nome comprido a janela continua cabendo na tela`, boaNaTela(j) && /Já existe outro documento ativo/.test(await textoDaJanela(page, NOVO_DOCUMENTO)), JSON.stringify(j));
      await foto(page, `layout_documento_anexar_ata_${n}`);
      await page.keyboard.press('Escape'); await espera(500);
      await clicarBotao(page, 'Sim, continuar', '.acn-dialogo'); await espera(400);
      // ── o documento aberto (com ligação, observação, arquivo e histórico) ──
      const J1 = JANELA_DO_DOCUMENTO('Ofício de prorrogação');
      await abrirDocumentoDaLista(page, 'Ofício de prorrogação', J1);
      j = await dentroDaTelaDe(page, J1);
      confere(`${nome}: a janela de um documento aberto cabe na tela`, boaNaTela(j), JSON.stringify(j));
      await foto(page, `layout_documento_aberto_${n}`);
      await clicarBotao(page, 'Cancelar', `${J1} .acn-modal-rodape`); await espera(300);
      // ── o documento cancelado (só leitura, com a faixa vermelha do motivo) ──
      await clicarChip(page, 'Mostrar', 'Cancelados 1'); await espera(300);
      const J0 = JANELA_DO_DOCUMENTO('Apólice antiga · cancelado');
      await abrirDocumentoDaLista(page, 'Apólice antiga', J0);
      j = await dentroDaTelaDe(page, J0);
      confere(`${nome}: a janela do documento cancelado cabe na tela`, boaNaTela(j), JSON.stringify(j));
      await foto(page, `layout_documento_cancelado_${n}`);
      await clicarBotao(page, 'Fechar', `${J0} .acn-modal-rodape`); await espera(300);
      confere(`${nome}: de volta à lista, sem rolagem lateral`, await semRolagemLateral(page));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  // L5 (01/12/2026): "Quando o sistema avisa" — o cartão no fim da aba Contratos e Atas, a janela que ajusta os dias e os avisos novos no painel Avisos. O servidor de mentira também guarda a
  // configuração dos avisos (uma linha só) e responde às duas funções novas (`licitacao_alertas_config_ler` e `licitacao_alertas_config_gravar`, que repete as recusas LC001 e LC002 do banco) e,
  // quando o cenário liga `S.simularMencoes`, os avisos do painel Avisos (`mencoes` com contexto "calendario"). O que o banco decide de verdade (as etapas, as chaves, quem recebe, o "Já cuidei"
  // que vale) está em supabase/sql/licitacoes_instrumentos_l5_teste.sql (44 conferências); aqui se confere a TELA. V1 e V2 conferem o cartão (quem pode ajustar, leitura que falha), V3 e V4 a janela
  // (o que a tela recusa, só o que mudou vai ao banco, as recusas do banco e o "Ler os dados de novo" sem desfazer o ajuste de outra pessoa), V5 o painel Avisos e V6 o layout.
  const CARTAO_AVISOS = '.acn-ct-avisos-cartao';
  const JANELA_AVISOS = '[role=dialog][aria-label="Ajustar os avisos das atas e dos contratos"]';
  const ROTULOS_AVISOS = { vig: 'Quantos dias antes do fim', ent: 'Quantos dias antes da data limite', sem: 'A partir de quantos dias antes do fim', tol: 'Tolerância depois do dia previsto (dias)', apos: 'Quantos dias o aviso continua depois da data' };
  const esperarCartaoDosAvisos = async (page) => {
    await page.waitForSelector(CARTAO_AVISOS, { timeout: 40000 });
    await page.waitForFunction((s) => { const c = document.querySelector(s); return !!c && !c.innerText.includes('Carregando'); }, { timeout: 40000 }, CARTAO_AVISOS);
    await espera(600);
  };
  const abrirListaDosAvisos = async (page) => { await abrirLink(page, '#/licitacoes/contratos-atas'); await esperarCartaoDosAvisos(page); };
  const recarregarListaDosAvisos = async (page) => { await page.reload({ waitUntil: 'domcontentloaded' }); await esperarCartaoDosAvisos(page); };
  /** As quatro linhas do cartão: o título, se está desligada (a classe e o selo "Desligado") e o texto de cada uma. */
  const linhasDoCartaoDosAvisos = (page) => page.evaluate((s) => [...document.querySelectorAll(`${s} .acn-ct-avisos-lista li`)].map(li => ({
    titulo: li.querySelector('strong').firstChild.textContent.trim(), desligado: li.classList.contains('acn-ct-aviso-off'), selo: !!li.querySelector('strong .acn-selo'),
    texto: li.querySelector('.acn-ajuda').innerText.replace(/\s+/g, ' ').trim() })), CARTAO_AVISOS);
  const textoDoCartaoDosAvisos = (page) => page.$eval(CARTAO_AVISOS, e => e.innerText.replace(/\s+/g, ' ').trim());
  const abrirJanelaDosAvisos = async (page) => { await clicarBotao(page, 'Ajustar os avisos', CARTAO_AVISOS); await page.waitForSelector(JANELA_AVISOS, { timeout: 20000 }); await espera(450); };
  const lerJanelaDosAvisos = async (page) => {
    const v = {};
    for (const [k, r] of Object.entries(ROTULOS_AVISOS)) v[k] = await valorDe(page, r, JANELA_AVISOS);
    return { ...v, caixas: await page.$$eval(`${JANELA_AVISOS} .acn-ct-marca input`, els => els.map(e => e.checked)) };
  };
  const digitarNosAvisos = (page, k, texto) => digitar(page, ROTULOS_AVISOS[k], texto, JANELA_AVISOS);
  const clicarCaixaDosAvisos = (page, n) => page.$$eval(`${JANELA_AVISOS} .acn-ct-marca input`, (els, i) => els[i].click(), n);
  const faixaDaJanelaDosAvisos = (page) => page.evaluate((s) => [...document.querySelector(s).querySelectorAll('.acn-faixa.tom-erro')].map(f => f.innerText.replace(/\s+/g, ' ').trim()), JANELA_AVISOS);
  const botoesDaJanelaDosAvisos = async (page) => (await botoes(page, JANELA_AVISOS)).map(b => b.t).filter(Boolean);
  const salvarAvisos = async (page, ms = 900) => { await clicarBotao(page, 'Salvar os avisos', `${JANELA_AVISOS} .acn-modal-rodape`); await espera(ms); };
  const ordenado = (o) => JSON.stringify(Object.keys(o).sort().map(k => [k, o[k]]));
  const FRASE_AJUSTADO = 'Avisos ajustados. Valem a partir da próxima rodada (de segunda a sexta, às 8h).';
  const janelaDosAvisosAberta = (page) => page.evaluate((s) => !!document.querySelector(s), JANELA_AVISOS);

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    await cenario('V1 Avisos, o cartão "Quando o sistema avisa": as quatro linhas com os dias de partida, quem recebe, quem ajustou por último e o botão só para quem pode ajustar', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirListaDosAvisos(page);
      const l = await linhasDoCartaoDosAvisos(page);
      confere('o cartão traz as quatro linhas, na ordem: fim da vigência, entrega dos empenhos, sem nenhum empenho e pagamento atrasado', JSON.stringify(l.map(x => x.titulo)) === JSON.stringify(['Fim da vigência', 'Entrega dos empenhos', 'Sem nenhum empenho', 'Pagamento atrasado']), JSON.stringify(l));
      confere('a vigência avisa 60, 30 e 7 dias antes, continua 15 dias depois do fim e cada etapa tem o seu "Já cuidei"', l[0].texto === 'Avisa 60, 30 e 7 dias antes do fim da vigência e continua por mais 15 dias depois do fim. Cada etapa tem o seu "Já cuidei".', l[0].texto);
      confere('a entrega avisa 15 e 5 dias antes da data limite de cada empenho que ainda deve item e continua 15 dias depois dela', l[1].texto === 'Avisa 15 e 5 dias antes da data limite de cada empenho que ainda deve item e continua por mais 15 dias depois dela.', l[1].texto);
      confere('"sem nenhum empenho" avisa quando faltam 60 dias para o fim', l[2].texto === 'Avisa quando a ata ou o contrato em vigor chega a 60 dias do fim sem nenhum empenho registrado e continua por mais 15 dias depois do fim.', l[2].texto);
      confere('o pagamento avisa a partir do dia seguinte ao previsto, num aviso só por ata ou contrato', l[3].texto === 'Avisa quando uma nota fiscal fica sem pagamento depois do dia previsto (a partir do dia seguinte), num aviso só por ata ou contrato.', l[3].texto);
      confere('nenhuma das quatro está desligada (nenhum selo "Desligado")', l.every(x => !x.desligado && !x.selo), JSON.stringify(l));
      const rodape = await textoDoCartaoDosAvisos(page);
      confere('o cartão diz quem recebe os avisos (perfil Licitações, Gerente de Licitações e o responsável da ata) e que eles não mostram valores em reais', /Os avisos vão ao perfil Licitações, ao Gerente de Licitações e ao responsável pela ata ou pelo contrato, no painel Avisos/.test(rodape) && /Eles não mostram valores em reais\./.test(rodape), rodape);
      confere('ninguém ajustou ainda: "Valem os dias de partida: ninguém os ajustou ainda."', /Valem os dias de partida: ninguém os ajustou ainda\./.test(rodape), rodape);
      const abaixo = await page.evaluate((s) => { const t = document.querySelector('.acn-ct-cartao:not(.acn-ct-avisos-cartao)'); const c = document.querySelector(s); return !!t && !!c && !!(t.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING); }, CARTAO_AVISOS);
      confere('o cartão fica DEPOIS da tabela das atas e dos contratos', abaixo);
      const bs = await botoes(page, CARTAO_AVISOS);
      confere('quem pode ajustar vê o botão "Ajustar os avisos" (ligado) e o cartão NÃO diz que só o Admin ajusta', bs.some(b => b.t === 'Ajustar os avisos' && !b.off) && !/Só o Admin e o Gerente de Licitações ajustam os dias/.test(rodape), JSON.stringify(bs));
      confere('a leitura dos avisos foi feita ao abrir a lista (uma vez; o servidor de desenvolvimento pode montar a tela duas vezes)', S.leiturasDosAvisos >= 1 && S.leiturasDosAvisos <= 2, String(S.leiturasDosAvisos));
      await page.$eval(CARTAO_AVISOS, e => e.scrollIntoView({ block: 'center' })); await espera(300);
      await foto(page, 'avisos_cartao');
      // ── quem só lê: sem o botão, com a frase de quem ajusta, o autor do último ajuste e um aviso desligado ──
      S.avisos.podeAjustar = false;
      S.avisos.config = { ...S.avisos.config, pagamento_ativo: false, atualizado_por_nome: 'Beltrana', atualizado_em: '2026-11-25T13:00:00.000001+00:00' };
      await recarregarListaDosAvisos(page);
      const l2 = await linhasDoCartaoDosAvisos(page);
      const rodape2 = await textoDoCartaoDosAvisos(page);
      confere('quem só lê NÃO vê o botão "Ajustar os avisos" e o cartão diz que só o Admin e o Gerente de Licitações ajustam os dias', !(await botoes(page, CARTAO_AVISOS)).some(b => b.t === 'Ajustar os avisos') && /Só o Admin e o Gerente de Licitações ajustam os dias\./.test(rodape2), rodape2);
      confere('o cartão diz quem ajustou os dias por último e quando: "ajustados por Beltrana em 25/11/2026"', /Os dias foram ajustados por Beltrana em 25\/11\/2026\./.test(rodape2) && !/Valem os dias de partida/.test(rodape2), rodape2);
      confere('o aviso desligado diz "Desligado: este aviso não é enviado." e leva o selo "Desligado"; os outros três seguem ligados', l2[3].desligado && l2[3].selo && l2[3].texto === 'Desligado: este aviso não é enviado.' && l2.slice(0, 3).every(x => !x.desligado), JSON.stringify(l2));
      confere('nada foi gravado', gravadas(gravacoes).length === 0, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    await cenario('V2 Avisos, leitura que falha: o cartão diz que não leu (nunca "avisos desligados"), "Tentar de novo" lê, a resposta fora do formato e a pessoa sem a aba valem como leitura que falhou', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      const faixaDoCartao = () => page.evaluate((s) => [...document.querySelector(s).querySelectorAll('.acn-faixa.tom-erro')].map(f => f.innerText.replace(/\s+/g, ' ').trim()), CARTAO_AVISOS);
      const esperarFaixa = () => page.waitForFunction((s) => !!document.querySelector(`${s} .acn-faixa.tom-erro`), { timeout: 40000 }, CARTAO_AVISOS);
      // ── A: o banco responde com erro ──
      S.avisos.falhar = true;
      await abrirLink(page, '#/licitacoes/contratos-atas'); await esperarFaixa(); await espera(400);
      let f = await faixaDoCartao();
      confere('leitura recusada: uma faixa vermelha "Não foi possível ler quando o sistema avisa (…). Isso não quer dizer que os avisos estejam desligados."', f.length === 1 && /^Não foi possível ler quando o sistema avisa \(.+\)\. Isso não quer dizer que os avisos estejam desligados\./.test(f[0]), JSON.stringify(f));
      const texto1 = await textoDoCartaoDosAvisos(page);
      confere('o cartão NÃO mostra as quatro linhas, nem "Desligado", nem "Valem os dias de partida", nem o botão de ajustar', (await linhasDoCartaoDosAvisos(page)).length === 0 && !/Desligado|Valem os dias de partida/.test(texto1) && !(await botoes(page, CARTAO_AVISOS)).some(b => b.t === 'Ajustar os avisos'), texto1);
      confere('a faixa traz o botão "Tentar de novo"', (await botoes(page, CARTAO_AVISOS)).some(b => b.t === 'Tentar de novo' && !b.off), JSON.stringify(await botoes(page, CARTAO_AVISOS)));
      await foto(page, 'avisos_cartao_falha');
      const antes = S.leiturasDosAvisos;
      await clicarBotao(page, 'Tentar de novo', CARTAO_AVISOS); await espera(1200);
      confere('"Tentar de novo" lê de novo e, ainda recusada, a faixa continua (nunca vira "nenhum aviso")', S.leiturasDosAvisos === antes + 1 && (await faixaDoCartao()).length === 1 && (await linhasDoCartaoDosAvisos(page)).length === 0, `${S.leiturasDosAvisos}/${antes} ${JSON.stringify(await faixaDoCartao())}`);
      S.avisos.falhar = false;
      await clicarBotao(page, 'Tentar de novo', CARTAO_AVISOS); await espera(1200);
      confere('com o banco de volta, "Tentar de novo" mostra as quatro linhas e tira a faixa', (await linhasDoCartaoDosAvisos(page)).length === 4 && (await faixaDoCartao()).length === 0, JSON.stringify(await faixaDoCartao()));
      // ── B: a resposta vem sem o formato esperado (uma caixa que não é verdadeiro ou falso, dias que faltam) ──
      S.avisos.foraDoFormato = true;
      await recarregarListaDosAvisos(page).catch(() => null); await esperarFaixa(); await espera(300);
      f = await faixaDoCartao();
      confere('resposta fora do formato: a mesma faixa, dizendo "O banco não respondeu o que era esperado." (nunca "tudo desligado")', f.length === 1 && /Não foi possível ler quando o sistema avisa \(O banco não respondeu o que era esperado\.\)/.test(f[0]) && (await linhasDoCartaoDosAvisos(page)).length === 0, JSON.stringify(f));
      S.avisos.foraDoFormato = false;
      // ── C: a pessoa não tem a aba (a recusa LC000 do banco) ──
      S.avisos.semAba = true;
      await recarregarListaDosAvisos(page).catch(() => null); await esperarFaixa(); await espera(300);
      f = await faixaDoCartao();
      confere('sem a aba Licitações o banco recusa (LC000) e o cartão mostra a frase do banco na faixa vermelha', f.length === 1 && /Você não tem acesso às Licitações para ver os avisos das atas e dos contratos\./.test(f[0]), JSON.stringify(f));
      confere('em nenhuma das três falhas a tela mostra o botão "Ajustar os avisos"', !(await botoes(page, CARTAO_AVISOS)).some(b => b.t === 'Ajustar os avisos'));
      confere('nada foi gravado', gravadas(gravacoes).length === 0, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    await cenario('V3 Avisos, a janela de ajuste: os campos de partida, o que a tela recusa antes de gravar, só o que mudou vai ao banco, o aviso na tela, o cartão novo, "Voltar aos padrões" e fechar sem perder', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirListaDosAvisos(page);
      const leiturasAoAbrir = S.leiturasDosAvisos;
      await abrirJanelaDosAvisos(page);
      const f0 = await lerJanelaDosAvisos(page);
      confere('a janela abre com os dias de partida ("60, 30 e 7", "15 e 5", 60, 0 e 15) e as quatro caixas marcadas', JSON.stringify(f0) === JSON.stringify({ vig: '60, 30 e 7', ent: '15 e 5', sem: '60', tol: '0', apos: '15', caixas: [true, true, true, true] }), JSON.stringify(f0));
      const bs0 = await botoesDaJanelaDosAvisos(page);
      confere('nos dias de partida não há "Voltar aos padrões"; o rodapé tem só "Cancelar" e "Salvar os avisos"', !bs0.includes('Voltar aos padrões') && bs0.includes('Cancelar') && bs0.includes('Salvar os avisos'), JSON.stringify(bs0));
      const sem = await semRotulo(page, JANELA_AVISOS);
      confere('todos os campos da janela têm nome para quem lê a tela (rótulo ligado ao campo ou envolvendo a caixa)', sem === 0, String(sem));
      await foto(page, 'avisos_janela');
      // ── sem mudar nada: avisa e fecha, sem ir ao banco ──
      await salvarAvisos(page, 700);
      confere('"Salvar" sem mudar nada diz "Nada mudou nos avisos.", fecha a janela e não chama o banco', !(await janelaDosAvisosAberta(page)) && (await toasts(page)).some(t => /Nada mudou nos avisos\./.test(t)) && chamadas(S, 'avisos').length === 0, JSON.stringify({ t: await toasts(page), n: chamadas(S, 'avisos').length }));
      // ── o que a tela recusa antes de gravar ──
      await abrirJanelaDosAvisos(page);
      const recusas = [
        ['vig', '0', 'Os dias do aviso de vigência ficam entre 1 e 365.'],
        ['vig', '', 'Diga pelo menos um dia para o aviso de vigência (por exemplo, 60, 30 e 7).'],
        ['vig', '60 60', 'O dia 60 está repetido no aviso de vigência.'],
        ['vig', '1 2 3 4 5', 'Use no máximo 4 dias para o aviso de vigência.'],
        ['vig', 'abc', 'Os dias do aviso de vigência são números inteiros (por exemplo, 60, 30 e 7).'],
      ];
      for (const [k, texto, esperada] of recusas) {
        await digitarNosAvisos(page, k, texto); await salvarAvisos(page, 400);
        const fx = await faixaDaJanelaDosAvisos(page);
        confere(`vigência "${texto}": a janela fica aberta com a faixa vermelha "${esperada}" e nada vai ao banco`, (await janelaDosAvisosAberta(page)) && fx.length === 1 && fx[0] === esperada && chamadas(S, 'avisos').length === 0, JSON.stringify({ fx, n: chamadas(S, 'avisos').length }));
      }
      await digitarNosAvisos(page, 'vig', '60, 30 e 7');
      await digitarNosAvisos(page, 'ent', '181'); await salvarAvisos(page, 400);
      let fx = await faixaDaJanelaDosAvisos(page);
      confere('entrega "181": o limite da entrega é 180 dias ("Os dias do aviso de entrega ficam entre 1 e 180.")', fx.length === 1 && fx[0] === 'Os dias do aviso de entrega ficam entre 1 e 180.', JSON.stringify(fx));
      await digitarNosAvisos(page, 'ent', '15 e 5');
      await digitarNosAvisos(page, 'apos', '61'); await salvarAvisos(page, 400);
      fx = await faixaDaJanelaDosAvisos(page);
      confere('"depois da data" 61: a frase diz o intervalo (0 a 60)', fx.length === 1 && fx[0] === 'A quantidade de dias de aviso depois da data tem de ser um número inteiro entre 0 e 60.', JSON.stringify(fx));
      await digitarNosAvisos(page, 'apos', '15');
      // o aviso desligado também tem os dias conferidos (os dias ficam prontos para quando ele for ligado de novo)
      await clicarCaixaDosAvisos(page, 0); await digitarNosAvisos(page, 'vig', '0'); await salvarAvisos(page, 400);
      fx = await faixaDaJanelaDosAvisos(page);
      confere('com o aviso da vigência DESLIGADO os dias ainda são conferidos ("0" continua recusado)', fx.length === 1 && fx[0] === 'Os dias do aviso de vigência ficam entre 1 e 365.' && chamadas(S, 'avisos').length === 0, JSON.stringify(fx));
      await clicarCaixaDosAvisos(page, 0); await digitarNosAvisos(page, 'vig', '60, 30 e 7');
      // ── o ajuste que vale ──
      await digitarNosAvisos(page, 'vig', '90 e 10'); await digitarNosAvisos(page, 'ent', '20, 10 e 3'); await digitarNosAvisos(page, 'sem', '45');
      await digitarNosAvisos(page, 'tol', '2'); await digitarNosAvisos(page, 'apos', '5'); await clicarCaixaDosAvisos(page, 3); await espera(300);
      const f1 = await lerJanelaDosAvisos(page);
      const bs1 = await botoesDaJanelaDosAvisos(page);
      confere('com o formulário diferente dos padrões o botão "Voltar aos padrões" aparece, e a caixa do pagamento desmarcada esmaece o campo dele (que continua editável)', bs1.includes('Voltar aos padrões') && JSON.stringify(f1.caixas) === JSON.stringify([true, true, true, false])
        && await page.$eval(`${JANELA_AVISOS} fieldset:nth-of-type(4) > div`, e => e.classList.contains('acn-ct-campo-off')) && !(await page.$eval(await campo(page, ROTULOS_AVISOS.tol, JANELA_AVISOS), e => e.disabled)), JSON.stringify({ bs1, f1 }));
      await foto(page, 'avisos_janela_mexida');
      await salvarAvisos(page, 1100);
      const c1 = chamadas(S, 'avisos');
      confere('o que vai ao banco é SÓ o que mudou (dias da vigência e da entrega, "depois da data", "sem empenho", tolerância e a caixa do pagamento), com os números como número e a lista como lista', c1.length === 1 && ordenado(c1[0].corpo.p_dados) === ordenado({ vigencia_dias: [90, 10], entrega_dias: [20, 10, 3], dias_apos: 5, sem_empenho_dias: 45, pagamento_tolerancia_dias: 2, pagamento_ativo: false }), JSON.stringify(c1));
      confere('a gravação leva o carimbo que a tela leu (para o banco recusar se outra pessoa ajustou antes)', c1.length === 1 && c1[0].corpo.p_atualizado_em === STAMP_V, JSON.stringify(c1[0] && c1[0].corpo.p_atualizado_em));
      confere('a janela só fecha depois de o banco confirmar e diz que vale a partir da próxima rodada das 8h', !(await janelaDosAvisosAberta(page)) && (await toasts(page)).some(t => t === FRASE_AJUSTADO), JSON.stringify(await toasts(page)));
      const l1 = await linhasDoCartaoDosAvisos(page);
      const r1 = await textoDoCartaoDosAvisos(page);
      confere('o cartão já mostra os dias novos, sem o pagamento, e diz quem ajustou ("ZZTESTE em 30/11/2026")', l1[0].texto === 'Avisa 90 e 10 dias antes do fim da vigência e continua por mais 5 dias depois do fim. Cada etapa tem o seu "Já cuidei".'
        && l1[1].texto === 'Avisa 20, 10 e 3 dias antes da data limite de cada empenho que ainda deve item e continua por mais 5 dias depois dela.'
        && l1[2].texto === 'Avisa quando a ata ou o contrato em vigor chega a 45 dias do fim sem nenhum empenho registrado e continua por mais 5 dias depois do fim.'
        && l1[3].desligado && l1[3].texto === 'Desligado: este aviso não é enviado.' && /Os dias foram ajustados por ZZTESTE em 30\/11\/2026\./.test(r1), JSON.stringify({ l1, r1 }));
      const carimboDoAjuste1 = S.avisos.config.atualizado_em;
      confere('o cartão usou a resposta da gravação: o banco NÃO foi lido de novo depois de gravar', S.leiturasDosAvisos === leiturasAoAbrir, `${S.leiturasDosAvisos}/${leiturasAoAbrir}`);
      // ── abrir de novo: parte do que está valendo; mexer só na tolerância do aviso desligado leva só a tolerância, com o carimbo NOVO ──
      await abrirJanelaDosAvisos(page);
      const f2 = await lerJanelaDosAvisos(page);
      confere('a janela reaberta mostra o que está valendo (90 e 10 · 20, 10 e 3 · 45 · 2 · 5 e o pagamento desmarcado)', JSON.stringify(f2) === JSON.stringify({ vig: '90 e 10', ent: '20, 10 e 3', sem: '45', tol: '2', apos: '5', caixas: [true, true, true, false] }), JSON.stringify(f2));
      await digitarNosAvisos(page, 'tol', '3'); await salvarAvisos(page, 1100);
      const c2 = chamadas(S, 'avisos');
      confere('mexer só na tolerância (do aviso desligado) grava só a tolerância, com o carimbo do ajuste anterior', c2.length === 2 && ordenado(c2[1].corpo.p_dados) === ordenado({ pagamento_tolerancia_dias: 3 }) && c2[1].corpo.p_atualizado_em === carimboDoAjuste1, JSON.stringify(c2[1]));
      // ── "Voltar aos padrões": põe os de partida na janela, sem gravar; só grava ao salvar, e só o que difere do que vale ──
      await abrirJanelaDosAvisos(page);
      await clicarBotao(page, 'Voltar aos padrões', JANELA_AVISOS); await espera(300);
      const f3 = await lerJanelaDosAvisos(page);
      confere('"Voltar aos padrões" põe 60, 30 e 7 · 15 e 5 · 60 · 0 · 15 com as quatro caixas marcadas e some', JSON.stringify(f3) === JSON.stringify({ vig: '60, 30 e 7', ent: '15 e 5', sem: '60', tol: '0', apos: '15', caixas: [true, true, true, true] }) && !(await botoesDaJanelaDosAvisos(page)).includes('Voltar aos padrões'), JSON.stringify(f3));
      confere('e ainda não gravou nada (só vale depois de "Salvar os avisos")', chamadas(S, 'avisos').length === 2);
      await salvarAvisos(page, 1100);
      const c3 = chamadas(S, 'avisos');
      confere('ao salvar os padrões vão só as seis coisas que diferem do que valia (as caixas da vigência, da entrega e do "sem empenho" não mudaram e ficam de fora)', c3.length === 3 && ordenado(c3[2].corpo.p_dados) === ordenado({ vigencia_dias: [60, 30, 7], entrega_dias: [15, 5], dias_apos: 15, sem_empenho_dias: 60, pagamento_ativo: true, pagamento_tolerancia_dias: 0 }), JSON.stringify(c3[2]));
      // ── fechar sem perder: sem mudança fecha direto; com mudança pergunta ──
      await abrirJanelaDosAvisos(page);
      await clicarBotao(page, 'Cancelar', `${JANELA_AVISOS} .acn-modal-rodape`); await espera(400);
      confere('"Cancelar" sem ter mexido em nada fecha direto, sem pergunta', !(await janelaDosAvisosAberta(page)) && !(await page.$('.acn-dialogo')));
      await abrirJanelaDosAvisos(page);
      await digitarNosAvisos(page, 'apos', '9');
      await clicarBotao(page, 'Cancelar', `${JANELA_AVISOS} .acn-modal-rodape`); await esperarPergunta(page);
      const pergunta = await page.$eval('.acn-dialogo', e => e.innerText.replace(/\s+/g, ' ').trim());
      confere('com o que foi digitado, "Cancelar" pergunta antes ("O que foi mexido ainda não foi gravado e se perde. Fechar mesmo assim?")', /O que foi mexido ainda não foi gravado e se perde\./.test(pergunta) && /Fechar mesmo assim\?/.test(pergunta), pergunta);
      await clicarBotao(page, 'Cancelar', '.acn-dialogo'); await espera(400);
      confere('responder "Cancelar" à pergunta mantém a janela aberta com o que foi digitado', (await janelaDosAvisosAberta(page)) && (await lerJanelaDosAvisos(page)).apos === '9', JSON.stringify(await lerJanelaDosAvisos(page)));
      await page.keyboard.press('Escape'); await esperarPergunta(page);
      confere('a tecla Esc faz a mesma pergunta', !!(await page.$('.acn-dialogo')));
      await clicarBotao(page, 'Sim, continuar', '.acn-dialogo'); await espera(500);
      confere('"Sim, continuar" fecha a janela sem gravar nada (continuam 3 chamadas)', !(await janelaDosAvisosAberta(page)) && chamadas(S, 'avisos').length === 3, String(chamadas(S, 'avisos').length));
      confere('toda gravação foi a função dos avisos (nunca insert ou update direto na tabela)', gravadas(gravacoes).length === 3 && gravadas(gravacoes).every(g => /\/rpc\/licitacao_alertas_config_gravar/.test(g.url)), JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    await cenario('V4 Avisos, as recusas do banco: quem não pode ajustar (LC001), o erro do banco, a resposta sem o formato, a falha da rede, o clique duplo e outra pessoa que ajustou antes (LC002, "Ler os dados de novo" sem desfazer o ajuste dela)', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirListaDosAvisos(page);
      await abrirJanelaDosAvisos(page);
      // ── A: a pessoa perdeu o direito de ajustar (LC001): a frase do banco, sem "Ler os dados de novo", e o digitado fica ──
      await digitarNosAvisos(page, 'vig', '45');
      S.respostaDaProximaGravacaoDosAvisos = { ok: false, codigo: 'LC001', erro: 'Só o Admin e o Gerente de Licitações ajustam os avisos das atas e dos contratos.', reler: false };
      await salvarAvisos(page, 700);
      let fx = await faixaDaJanelaDosAvisos(page);
      confere('LC001: a faixa vermelha traz a frase do banco, a janela fica aberta, o digitado fica e NÃO há "Ler os dados de novo"', (await janelaDosAvisosAberta(page)) && fx.length === 1 && fx[0] === 'Só o Admin e o Gerente de Licitações ajustam os avisos das atas e dos contratos.'
        && (await lerJanelaDosAvisos(page)).vig === '45' && !(await botoesDaJanelaDosAvisos(page)).includes('Ler os dados de novo'), JSON.stringify({ fx, f: await lerJanelaDosAvisos(page) }));
      // ── B: o banco recusa um valor que a tela deixou passar (LC011): a frase dele e o digitado fica ──
      S.respostaDaProximaGravacaoDosAvisos = { ok: false, codigo: 'LC011', erro: 'Cada dia do aviso de vigência tem de estar entre 1 e 365.', reler: false };
      await salvarAvisos(page, 700);
      fx = await faixaDaJanelaDosAvisos(page);
      confere('LC011: a faixa traz a frase do banco e nada se perde', fx.length === 1 && fx[0] === 'Cada dia do aviso de vigência tem de estar entre 1 e 365.' && (await lerJanelaDosAvisos(page)).vig === '45', JSON.stringify(fx));
      // ── C: a resposta vem "ok" mas sem a configuração: o banco não confirmou nada ──
      S.respostaDaProximaGravacaoDosAvisos = { ok: true, pode_ajustar: true };
      await salvarAvisos(page, 700);
      fx = await faixaDaJanelaDosAvisos(page);
      confere('resposta "ok" sem a configuração: a tela NÃO diz que gravou ("O banco não respondeu o que era esperado.") e a janela fica aberta', (await janelaDosAvisosAberta(page)) && fx.length === 1 && fx[0] === 'O banco não respondeu o que era esperado.' && !(await toasts(page)).some(t => t === FRASE_AJUSTADO), JSON.stringify({ fx, t: await toasts(page) }));
      // ── D: a rede cai na gravação ──
      S.respostaDaProximaGravacaoDosAvisos = { __http: { status: 500, body: { code: 'XX000', message: 'falha simulada da gravação', details: null, hint: null } } };
      await salvarAvisos(page, 900);
      fx = await faixaDaJanelaDosAvisos(page);
      confere('erro do servidor: faixa vermelha, janela aberta e o digitado fica (nada é dado como gravado)', (await janelaDosAvisosAberta(page)) && fx.length === 1 && fx[0].length > 0 && (await lerJanelaDosAvisos(page)).vig === '45' && !(await toasts(page)).some(t => t === FRASE_AJUSTADO), JSON.stringify({ fx }));
      confere('a recusa não grava nada: a configuração do servidor segue com os dias de partida', JSON.stringify(S.avisos.config.vigencia_dias) === JSON.stringify([60, 30, 7]), JSON.stringify(S.avisos.config));
      // ── E: o clique duplo no "Salvar" grava UMA vez ──
      const chamadasAntesDoClique = chamadas(S, 'avisos').length;
      await page.evaluate((s) => { const b = [...document.querySelectorAll(`${s} .acn-modal-rodape button`)].find(x => x.innerText.trim() === 'Salvar os avisos'); b.click(); b.click(); }, JANELA_AVISOS);
      await espera(1200);
      confere('o clique duplo em "Salvar os avisos" chama o banco UMA vez, a janela fecha e o ajuste vale', chamadas(S, 'avisos').length === chamadasAntesDoClique + 1 && !(await janelaDosAvisosAberta(page)) && JSON.stringify(S.avisos.config.vigencia_dias) === '[45]', JSON.stringify({ antes: chamadasAntesDoClique, depois: chamadas(S, 'avisos').length, cfg: S.avisos.config.vigencia_dias }));
      // ── F: outra pessoa ajustou antes (LC002) ──
      const carimboDaMinha = S.avisos.config.atualizado_em;
      await abrirJanelaDosAvisos(page);
      await digitarNosAvisos(page, 'vig', '90 e 10');
      S.aoGravarAvisos = () => { S.avisos.config = { ...S.avisos.config, entrega_dias: [25, 7], dias_apos: 30, atualizado_por_nome: 'Beltrana', atualizado_em: '2026-12-01T10:00:00.000001+00:00' }; };
      const leiturasAntes = S.leiturasDosAvisos;
      await salvarAvisos(page, 900);
      fx = await faixaDaJanelaDosAvisos(page);
      confere('LC002: a faixa diz que outra pessoa ajustou antes, traz o botão "Ler os dados de novo" e a janela fica aberta com o digitado', (await janelaDosAvisosAberta(page)) && fx.length === 1 && fx[0].startsWith('Outra pessoa ajustou os avisos depois que você abriu.')
        && (await botoesDaJanelaDosAvisos(page)).includes('Ler os dados de novo') && (await lerJanelaDosAvisos(page)).vig === '90 e 10', JSON.stringify({ fx, bs: await botoesDaJanelaDosAvisos(page) }));
      confere('a gravação recusada levou o carimbo de antes (o que a tela tinha lido)', chamadas(S, 'avisos').at(-1).corpo.p_atualizado_em === carimboDaMinha, JSON.stringify(chamadas(S, 'avisos').at(-1).corpo));
      await foto(page, 'avisos_janela_ler_de_novo');
      await clicarBotao(page, 'Ler os dados de novo', JANELA_AVISOS); await espera(1200);
      const f4 = await lerJanelaDosAvisos(page);
      confere('"Ler os dados de novo" lê o banco UMA vez, tira a faixa e NÃO fecha a janela', S.leiturasDosAvisos === leiturasAntes + 1 && (await faixaDaJanelaDosAvisos(page)).length === 0 && (await janelaDosAvisosAberta(page)), `${S.leiturasDosAvisos}/${leiturasAntes}`);
      confere('o que a pessoa mexeu (a vigência, "90 e 10") fica como digitou e o que ela NÃO tocou passa a mostrar o ajuste da outra pessoa (entrega "25 e 7", "depois da data" 30)', f4.vig === '90 e 10' && f4.ent === '25 e 7' && f4.apos === '30' && f4.sem === '60' && f4.tol === '0', JSON.stringify(f4));
      await salvarAvisos(page, 1100);
      const ult = chamadas(S, 'avisos').at(-1).corpo;
      confere('ao salvar de novo vai SÓ a vigência (o ajuste da outra pessoa não é desfeito) e com o carimbo NOVO', ordenado(ult.p_dados) === ordenado({ vigencia_dias: [90, 10] }) && ult.p_atualizado_em === '2026-12-01T10:00:00.000001+00:00', JSON.stringify(ult));
      const l4 = await linhasDoCartaoDosAvisos(page);
      confere('o cartão mostra os dois ajustes juntos (a vigência de quem salvou e a entrega e o "depois da data" da outra pessoa)', l4[0].texto === 'Avisa 90 e 10 dias antes do fim da vigência e continua por mais 30 dias depois do fim. Cada etapa tem o seu "Já cuidei".' && l4[1].texto === 'Avisa 25 e 7 dias antes da data limite de cada empenho que ainda deve item e continua por mais 30 dias depois dela.', JSON.stringify(l4));
      confere('nenhuma gravação fora da função dos avisos', gravadas(gravacoes).every(g => /\/rpc\/licitacao_alertas_config_gravar/.test(g.url)), JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  const AVISO = (n, chave, texto, extra = {}) => ({ id: uuid(9000 + n), mencionado_id: 'x', contexto: 'calendario', contexto_id: chave, texto_trecho: texto, mencionante_nome: 'Sistema', criado_em: new Date(Date.now() - n * 60000).toISOString(), resolvida: false, lida: false, aba_destino: 'licitacoes', ...extra });
  const semearAvisosDoPainel = (S) => {
    S.simularMencoes = true;
    S.mencoes = [
      AVISO(1, `contrato_vigencia:${ATA}#60:${dia(45)}`, 'Ata 001/2026 vence em 45 dias. Confira a vigência: prorrogue ou encerre.'),
      AVISO(2, `contrato_vigencia:${CONTRATO}#7:${dia(1)}`, 'Contrato 45/2025 vence amanhã. Confira a vigência: prorrogue ou encerre.'),
      AVISO(3, `contrato_vigencia:${CONTRATO}#7:${dia(-3)}`, 'Contrato 45/2025 venceu há 3 dias. Confira a vigência: prorrogue ou encerre.'),
      AVISO(4, `contrato_entrega:${ATA}#${eid(1)}#5:${dia(0)}`, 'Empenho 2026NE000101 da Ata 001/2026: a data limite de entrega é hoje e ainda faltam itens.'),
      AVISO(5, `contrato_entrega:${ATA}#${eid(2)}#5:${dia(-2)}`, 'Empenho 2026NE000102 da Ata 001/2026: a data limite de entrega passou há 2 dias e ainda faltam itens.'),
      AVISO(6, `contrato_sem_empenho:${CONTRATO}:${dia(20)}`, 'Contrato 45/2025 vence em 20 dias e ainda não tem nenhum empenho registrado.'),
      AVISO(7, `contrato_sem_empenho:${ATA}:${dia(-4)}`, 'Ata 001/2026 venceu há 4 dias sem nenhum empenho registrado.'),
      AVISO(8, `contrato_pagamento:${ATA}:${dia(-3)}`, 'Ata 001/2026: 2 notas fiscais estão com o pagamento atrasado (NF 1001; NF 1002). Confira com o órgão e registre o pagamento quando chegar.'),
      AVISO(9, `licitacao:${V[0].id}#disputa:${dia(0)}`, 'Licitação com a disputa marcada para hoje.'),
      AVISO(10, `licitacao:${V[1].id}#disputa:${dia(-1)}`, 'Licitação com a disputa de ontem.'),
    ];
  };
  const abrirPainelDosAvisos = async (page) => {
    await page.evaluate(() => { const n = [...document.querySelectorAll('.acn-notif')].find(x => { const r = x.querySelector('.acn-rotulo'); return !!r && r.textContent.trim() === 'Avisos'; }); if (!n) throw new Error('não achei o botão Avisos'); n.click(); });
    await page.waitForSelector('.acn-gav-painel[aria-label="Avisos"]', { timeout: 20000 });
    await page.waitForFunction(() => { const p = document.querySelector('.acn-gav-painel'); return !!p && !p.innerText.includes('Carregando'); }, { timeout: 20000 });
    await espera(500);
  };
  const itensDoPainelDosAvisos = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-gav-painel .acn-avo-item')].map(i => {
    const s = i.querySelector('.acn-selo');
    return { desc: i.querySelector('.acn-avo-desc').innerText.trim(), selo: s ? s.innerText.trim() : null, tom: s ? s.getAttribute('data-acn-familia') : null, texto: i.querySelector('.acn-avo-texto').innerText.replace(/\s+/g, ' ').trim() };
  }));
  const clicarNoAvisoDoPainel = (page, quemTem, botao) => page.evaluate((q, b) => {
    const i = [...document.querySelectorAll('.acn-gav-painel .acn-avo-item')].find(x => x.innerText.includes(q));
    if (!i) throw new Error('aviso não achado no painel: ' + q);
    const bt = [...i.querySelectorAll('button')].find(x => x.innerText.trim() === b);
    if (!bt) throw new Error('botão não achado no aviso: ' + b);
    bt.click();
  }, quemTem, botao);

  {
    const S = novoServidor(); semearAvisosDoPainel(S);
    await cenario('V5 Avisos, o painel Avisos: o selo diz a verdade para cada etapa ("Vence em 45 dias", "Vence amanhã", "Vigência vencida", "Entrega atrasada", "Pagamento atrasado"), as outras fontes seguem como eram, "Já cuidei" e "Abrir" (o pagamento abre as notas)', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirLink(page, '#/inicio'); await espera(1200);
      await abrirPainelDosAvisos(page);
      const it = await itensDoPainelDosAvisos(page);
      const esperado = [
        ['Vigência de ata ou contrato', 'Vence em 45 dias', 'atencao'], ['Vigência de ata ou contrato', 'Vence amanhã', 'atencao'], ['Vigência de ata ou contrato', 'Vigência vencida', 'erro'],
        ['Entrega de empenho (ata ou contrato)', 'Vence hoje', 'atencao'], ['Entrega de empenho (ata ou contrato)', 'Entrega atrasada', 'erro'],
        ['Ata ou contrato sem empenho', 'Vence em 20 dias', 'atencao'], ['Ata ou contrato sem empenho', 'Vigência vencida', 'erro'],
        ['Pagamento de nota fiscal (ata ou contrato)', 'Pagamento atrasado', 'erro'],
        ['Licitação', 'Vence hoje', 'atencao'], ['Licitação', 'Data vencida', 'erro'],
      ];
      confere('o painel mostra os 10 avisos de data, cada um com o nome da fonte, o selo e a cor certos (vermelho só para o que já passou ou está atrasado; âmbar para o que ainda vem)', it.length === 10 && esperado.every((e, i) => it[i].desc === e[0] && it[i].selo === e[1] && it[i].tom === e[2]), JSON.stringify(it.map(x => [x.desc, x.selo, x.tom])));
      confere('o texto do aviso é o que o banco gravou (a vigência de 45 dias diz "vence em 45 dias"; o pagamento lista as notas)', it[0].texto.startsWith('Ata 001/2026 vence em 45 dias.') && /NF 1001; NF 1002/.test(it[7].texto), JSON.stringify([it[0].texto, it[7].texto]));
      const dica = await page.$eval('.acn-gav-painel .acn-avo-item .acn-avo-pe button', b => b.title);
      confere('o "Já cuidei" diz que a próxima etapa do aviso avisa de novo (vigência e entrega)', /próxima etapa do aviso \(vigência e entrega de ata ou contrato\)/.test(dica), dica);
      await foto(page, 'avisos_painel');
      // ── "Já cuidei" no aviso de 45 dias: some da lista e grava só esse ──
      await clicarNoAvisoDoPainel(page, 'vence em 45 dias', 'Já cuidei'); await espera(1000);
      const it2 = await itensDoPainelDosAvisos(page);
      const ja = chamadas(S, 'ja_cuidei');
      confere('"Já cuidei" tira só esse aviso do painel e grava só o id dele, marcando a pessoa que cuidou', it2.length === 9 && !it2.some(x => x.selo === 'Vence em 45 dias') && ja.length === 1 && ja[0].ids.length === 1 && ja[0].ids[0] === uuid(9001) && ja[0].corpo.resolvida === true, JSON.stringify({ n: it2.length, ja }));
      // ── "Abrir" no pagamento atrasado: a página da ata, já na aba das notas, em UM passo do histórico ──
      const h0 = await historico(page);
      await clicarNoAvisoDoPainel(page, 'pagamento atrasado', 'Abrir');
      await page.waitForSelector('.acn-ct-pagina', { timeout: 40000 }); await esperarPainel(page);
      const abas = await abasDeDentro(page);
      confere('"Abrir" no aviso de pagamento abre a PÁGINA da ata já na aba "Notas fiscais" (o endereço leva "?aba=notas") e o painel se fecha', (await hash(page)) === `#/licitacoes/contrato/${ATA}?aba=notas` && abas.find(a => a.ativa).r === 'Notas fiscais' && !(await page.$('.acn-gav-painel')), JSON.stringify({ h: await hash(page), abas }));
      confere('abrir foi UM passo do histórico (trocar para a aba das notas não cria passo)', (await historico(page)) === h0 + 1, `${h0} -> ${await historico(page)}`);
      await foto(page, 'avisos_abre_notas');
      // ── a página já aberta em outra aba: o aviso de pagamento leva às notas sem recarregar ──
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      confere('de volta à aba "Itens e saldo"', (await hash(page)) === `#/licitacoes/contrato/${ATA}?aba=itens`, await hash(page));
      await abrirPainelDosAvisos(page);
      await clicarNoAvisoDoPainel(page, 'pagamento atrasado', 'Abrir'); await espera(1200);
      const abas2 = await abasDeDentro(page);
      confere('com a página da ata JÁ aberta em outra aba, "Abrir" no aviso de pagamento leva às "Notas fiscais" (o endereço volta a "?aba=notas")', abas2.find(a => a.ativa).r === 'Notas fiscais' && (await hash(page)) === `#/licitacoes/contrato/${ATA}?aba=notas`, JSON.stringify({ h: await hash(page), abas2 }));
      // ── o aviso de vigência abre a página da ata na aba de partida (sem dica) ──
      await abrirPainelDosAvisos(page);
      await clicarNoAvisoDoPainel(page, 'Contrato 45/2025 vence amanhã', 'Abrir');
      await page.waitForFunction((id) => location.hash.startsWith(`#/licitacoes/contrato/${id}`), { timeout: 20000 }, CONTRATO); await espera(900);
      confere('"Abrir" no aviso de vigência abre a página do contrato certo, na aba de partida (sem "?aba=")', (await hash(page)) === `#/licitacoes/contrato/${CONTRATO}` && (await page.evaluate(() => document.querySelector('.acn-ct-pagina h2').innerText)) === 'Contrato 45/2025', await hash(page));
      const escritas = gravadas(gravacoes).filter(g => !/\/storage\/v1\/object\/sign\//.test(g.url));   // (pedir o endereço assinado de uma imagem do Início é leitura, mesmo sendo POST)
      confere('nada foi gravado além do "Já cuidei"', escritas.length === 1 && /\/rest\/v1\/mencoes/.test(escritas[0].url), JSON.stringify(escritas.map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  for (const [nome, largura, altura, toque] of [['celular 360', 360, 740, true], ['celular 390', 390, 844, true], ['tablet 820', 820, 1180, true], ['meia tela 960', 960, 900, false], ['tablet paisagem 1180', 1180, 820, true]]) {
    const S = novoServidor(); semearAvisosDoPainel(S);
    await cenario(`V6 Layout em ${nome}: o cartão dos avisos, a janela de ajuste (também com a faixa do "Ler os dados de novo") e o painel Avisos sem rolagem para o lado e com o rodapé à vista`, { largura, altura, toque, simular: S.simular, escritaSimulada: S.escrita }, async ({ page }) => {
      const n = largura;
      await abrirListaDosAvisos(page);
      confere(`${nome}: a lista com o cartão dos avisos sem rolagem lateral da página`, await semRolagemLateral(page), await page.evaluate(() => document.documentElement.scrollWidth + ' x ' + innerWidth));
      const cart = await page.evaluate((s) => { const c = document.querySelector(s); const r = c.getBoundingClientRect(); const fora = [...c.querySelectorAll('li, button, p')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.right > r.right + 1 || b.left < r.left - 1); }).length; return { dentro: r.left >= -1 && r.right <= innerWidth + 1, fora }; }, CARTAO_AVISOS);
      confere(`${nome}: o cartão cabe na tela e nada dentro dele passa da borda`, cart.dentro && cart.fora === 0, JSON.stringify(cart));
      await page.$eval(CARTAO_AVISOS, e => e.scrollIntoView({ block: 'center' })); await espera(300);
      await foto(page, `layout_avisos_cartao_${n}`);
      await abrirJanelaDosAvisos(page);
      let j = await dentroDaTelaDe(page, JANELA_AVISOS);
      confere(`${nome}: a janela de ajuste cabe na tela, sem campo fora da moldura e com o rodapé à vista`, boaNaTela(j), JSON.stringify(j));
      await foto(page, `layout_avisos_janela_${n}`);
      await digitarNosAvisos(page, 'vig', '90 e 10');
      S.aoGravarAvisos = () => { S.avisos.config = { ...S.avisos.config, dias_apos: 30, atualizado_por_nome: 'Beltrana', atualizado_em: '2026-12-01T10:00:00.000001+00:00' }; };
      await salvarAvisos(page, 900);
      confere(`${nome}: com a faixa vermelha e o botão "Ler os dados de novo" (outra pessoa ajustou antes) a janela continua cabendo e o botão fica na tela`, boaNaTela(await dentroDaTelaDe(page, JANELA_AVISOS)) && (await botoesDaJanelaDosAvisos(page)).includes('Ler os dados de novo'), JSON.stringify(await dentroDaTelaDe(page, JANELA_AVISOS)));
      await foto(page, `layout_avisos_janela_faixa_${n}`);
      await page.keyboard.press('Escape'); await esperarPergunta(page);
      await clicarBotao(page, 'Sim, continuar', '.acn-dialogo'); await espera(500);
      confere(`${nome}: de volta à lista, sem rolagem lateral`, await semRolagemLateral(page));
      // ── o painel Avisos com os dez avisos ──
      await abrirPainelDosAvisos(page);
      const pn = await page.evaluate(() => {
        const p = document.querySelector('.acn-gav-painel'); const r = p.getBoundingClientRect();
        const fora = [...p.querySelectorAll('.acn-avo-item, .acn-selo, .acn-avo-pe button')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.right > r.right + 1 || b.left < r.left - 1); }).length;
        return { dentro: r.left >= -1 && r.right <= innerWidth + 1, semRolagem: p.scrollWidth <= p.clientWidth + 1, fora };
      });
      confere(`${nome}: o painel Avisos cabe na tela, sem rolagem para o lado e com os selos e botões dentro da moldura`, pn.dentro && pn.semRolagem && pn.fora === 0, JSON.stringify(pn));
      await foto(page, `layout_avisos_painel_${n}`);
    });
  }

  const falhas = resultados.filter(r => !r.ok);
  console.log(`\n${resultados.length - falhas.length}/${resultados.length} conferências OK` + (falhas.length ? `; FALHARAM ${falhas.length}` : ''));
  fs.writeFileSync(__dirname + '/saida/resultado_contratos_itens.json', JSON.stringify(resultados, null, 1));
  process.exit(falhas.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
