// A aba "Contas a pagar" do Financeiro (P1 e P2, 10/12/2026, plano local MODULO_FISCAL/PLANO_CONTAS_A_PAGAR.md; decisões do Matheus Spinelli no mesmo dia).
// Os títulos nascem sozinhos das notas de entrada (cada parcela do XML; a nota sem parcela gera um título "a confirmar"). Aqui o Financeiro vê o que vence, confirma ou muda o vencimento,
// divide o título da nota sem parcela e cancela ou reabre com motivo (P1). P2: o título anda A pagar → Programado (dia e conta) → Aprovado (alçada, em lote; quem programou não aprova o
// próprio) → Pago (baixa com conta da mesma empresa e comprovante); a nota fora da tolerância do pedido trava até o Admin ou o gerente liberar com motivo; o estorno devolve a "A pagar".
// P3a (mesmo dia): a visão "Previsão dos pedidos" (o que ainda vamos pagar pelos pedidos de compra sem nota; PrevisaoDePagamentoTela.tsx), fora dos números dos títulos.
// P4 (11/12/2026): entram aqui o pedido de pagamento de terceiro aceito pelo Financeiro, o conhecimento de frete pago por nós e a verba de viagem liberada; a janela do título mostra
// de onde ele veio (o pedido e os serviços, o frete, a viagem) e o filtro "Origem" separa cada um. O título abre pelo endereço: #/financeiro/contas-a-pagar?titulo=TP-00001.
// 14/12/2026: "Registrar como já pago": o que foi pago fora do sistema é marcado na lista (ou pela janela do título) e vai direto a Pago, sem programar nem aprovar, até 31/01/2027 (era 31/12/2026).
// 15/12/2026 (pedido do Financeiro): dar baixa em vários títulos de uma vez; o comprovante e a nota do cartão do pagamento de terceiro aparecem no título e o comprovante vem
// preenchido na baixa; a observação do "já pago" é opcional.
// Só o Financeiro com "Ver valores" e o Admin veem (o banco confere tudo de novo). Regras em ContasAPagar.ts, leitura e gravação em ContasAPagarDados.ts.
// 26/12/2026 (visual novo, etapa 20): Lista com o título ao lado, ou Tabela com a janela. As janelas estão em ContasAPagarJanelas.tsx e a ficha do título em ContasAPagarFicha.tsx.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { mdiRefresh, mdiDownload, mdiFileDocumentCheckOutline, mdiCheckDecagram, mdiCashCheck, mdiScaleBalance, mdiPlus, mdiCalendarSync, mdiCheckAll, mdiUpload, mdiSitemapOutline } from '@mdi/js';
import Icone from './Icone';
import { Botao, Faixa, Selo, hojeISO, type Tom } from './Interface';
import { lerFechamentos, type Fechamento } from './CentroCustoFechamento';
import { mesDoTituloAPagar, noMesFechado, SELO_CHEGOU_DEPOIS } from './FechamentoDoFinanceiro';
import { confirmar } from './Feedback';
import { baixarPlanilha } from './ExportarPlanilha';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { OPCOES_DO_FILTRO_DE_EMPRESA, filtroDeEmpresaValido, passaNoFiltroDeEmpresa, rotuloDaEmpresa, TODAS_AS_EMPRESAS, type FiltroDeEmpresa } from './Empresas';
import {
  prazoDoTitulo, centavos, dataBR, filtrarTitulos, formatarReais, MOSTRAR, ordenarTitulos, resumoDosTitulos, seloDoVencimento, textoDaParcela, INICIO_DAS_CONTAS,
  ehGerenteOuAdmin, etapaDoTitulo, podeAprovar, podePagar, somaDosTitulos, textoDaAlcada, ehContaAvulsa, nomeDoDocumento, tipoDoDocumento,
  familiaDaOrigem, FILTROS_DA_ORIGEM, filtroDaOrigemValido, type FiltroDaOrigem, type FamiliaDaOrigem, atalhoDoJaPagoValendo, podeRegistrarPago, MAXIMO_POR_BAIXA, outrasContasDoServico,
  type FiltroDosTitulos, type Mostrar, type Soma, type Titulo,
} from './ContasAPagar';
import {
  aprovarTitulos, conferirComAsNotas, lerContasParaPagar, lerTitulosDoBanco, lerFilaDeServicos, lerPrevisoesDoBanco, type LeituraDosTitulos, type LeituraDaFila, type LeituraDasPrevisoes,
} from './ContasAPagarDados';
import { JanelaDaBaixaEmLote, JanelaDosJaPagos, JanelaDaAlcada, dinheiro, type ContasLidas } from './ContasAPagarJanelas';
import { FichaDoTitulo, ROTULO_DA_ETAPA, SeloDaEtapa, SeloDoTitulo, formatarDoc } from './ContasAPagarFicha';
import { PrevisaoDosPedidos } from './PrevisaoDePagamentoTela';
import { NotasDeServicoAPagarTela } from './NotasDeServicoTela';
import { resumoDaFila } from './NotasDeServicoAPagar';
import { JanelaDaConta, JanelaDasContasFixas } from './ContasAPagarAvulsoTela';
import { JanelaDosCentrosPorFornecedor } from './CentroDoFornecedorTela';
import { resumoDaPrevisao } from './PrevisaoDePagamento';
import { JanelaDaCargaDoFocco } from './CargaDoFoccoTela';
import { podeSairDoDetalhe } from './JanelaFecharFora';
import { BarraVn, BuscaVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import type { GrupoVn } from './VisualNovoRegras';
import { useListaOuTabela } from './VisualNovoUso';
import { AbaFis, SobreFis, VisoesFis, type MolduraFis } from './FiscalPecasVn';
import type { UsuarioLogado } from './UsuarioLogado';
import './fiscal.css';
import './contasapagar.css';
import './visual-novo-financeiro.css';

const LIMITE_NA_TELA = 300;
const MAXIMO_POR_APROVACAO = 200;   // o mesmo limite do banco (financeiro_titulos_aprovar)
const somaEmTexto = (s: Soma) => `${s.qtd} · ${formatarReais(s.centavos)}`;

// ═══ A aba ═════════════════════════════════════════════════════════════════════════════════
/** P4: o selo da origem na lista (a nota e a conta sem nota já se mostram pelo documento). */
const SELO_DA_ORIGEM: Partial<Record<FamiliaDaOrigem, string>> = { terceiro: 'Terceiro', cte: 'Frete', viagem: 'Viagem', cartao: 'Cartão', focco: 'Focco', servico: 'Serviço' };
const ROTULO_DO_MOSTRAR: Record<Mostrar, string> = {
  abertos: 'Em aberto', vencidos: 'Vencidos', hoje: 'Vencem hoje', semana: 'Próximos 7 dias', mes: 'Próximos 30 dias', confirmar: 'A confirmar',
  a_aprovar: 'A aprovar', aprovados: 'Aprovados', travados: 'Travados', pagos: 'Pagos', antes: 'Antes do início', cancelados: 'Cancelados', todos: 'Todos',
};

/** Os grupos da Lista, na ordem do vencimento. */
const GRUPOS_DOS_TITULOS: GrupoVn[] = [
  { id: 'fora', rotulo: 'Aberto agora, fora do filtro' }, { id: 'vencido', rotulo: 'Vencidos', tom: 'ruim' }, { id: 'hoje', rotulo: 'Vencem hoje', tom: 'ruim' },
  { id: 'semana', rotulo: 'Próximos 7 dias', tom: 'atencao' }, { id: 'mes', rotulo: 'De 8 a 30 dias' }, { id: 'depois', rotulo: 'Depois de 30 dias' },
  { id: 'antes', rotulo: 'Antes do início' }, { id: 'pago', rotulo: 'Pagos' }, { id: 'cancelado', rotulo: 'Cancelados' },
];

export default function ContasAPagarTela({ currentUser }: { currentUser: UsuarioLogado }) {
  const [lida, setLida] = useState<LeituraDosTitulos | null>(null);
  const [contas, setContas] = useState<ContasLidas | null>(null);
  const [previsoes, setPrevisoes] = useState<LeituraDasPrevisoes | null>(null);
  const [fila, setFila] = useState<LeituraDaFila | null>(null);
  const [visaoTxt, setVisao] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_pagar', chave: 'visao', padrao: 'titulos', validar: v => v === 'titulos' || v === 'previsao' || v === 'servicos' });
  const [carregando, setCarregando] = useState(true);
  const [mostrarTxt, setMostrar] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_pagar', chave: 'mostrar', padrao: 'abertos', validar: v => (MOSTRAR as string[]).includes(v) });
  const [empresaTxt, setEmpresa] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_pagar', chave: 'empresa', padrao: TODAS_AS_EMPRESAS, validar: v => filtroDeEmpresaValido(v) });
  const [origemTxt, setOrigem] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_pagar', chave: 'origem', padrao: 'todas', validar: v => filtroDaOrigemValido(v) });
  // P4: o título que o endereço pede (o quadro de terceiros e o aviso levam até ele): abre a janela quando a lista chega
  const [tituloNoEndereco, setTituloNoEndereco] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_pagar', chave: 'titulo', padrao: 'nenhum', validar: v => v === 'nenhum' || /^TP-\d{5,}$/.test(v) });
  const [maisFiltros, setMaisFiltros] = useState(false);
  const [busca, setBusca] = useState('');
  const [de, setDe] = useState('');
  const [ate, setAte] = useState('');
  const [aberto, setAberto] = useState<string | null>(null);   // o título ao lado da lista
  const [naJanela, setNaJanela] = useState<string | null>(null);   // o título na janela (Tabela, Notas de serviço)
  const [ver, troca] = useListaOuTabela('financeiro', 'contas_a_pagar');
  const [aviso, setAviso] = useState<{ tom: Tom; texto: string } | null>(null);
  const [conferindo, setConferindo] = useState(false);
  const [marcados, setMarcados] = useState<string[]>([]);
  const [aprovando, setAprovando] = useState(false);
  const [vendoAlcada, setVendoAlcada] = useState(false);
  const [lancando, setLancando] = useState(false);
  const [vendoFixas, setVendoFixas] = useState(false);
  const [vendoCentros, setVendoCentros] = useState(false);
  const [carregandoFocco, setCarregandoFocco] = useState(false);
  const [registrando, setRegistrando] = useState<string[] | null>(null);
  const [fechamentos, setFechamentos] = useState<{ lista: Fechamento[]; erro: boolean }>({ lista: [], erro: false });
  const [baixando, setBaixando] = useState<string[] | null>(null);
  const mostrar = mostrarTxt as Mostrar;
  const empresa = empresaTxt as FiltroDeEmpresa;
  const origem = origemTxt as FiltroDaOrigem;
  const visao = visaoTxt === 'previsao' ? 'previsao' : visaoTxt === 'servicos' && !fila?.ausente ? 'servicos' : 'titulos';
  const naLista = visao === 'titulos' && ver === 'lista';

  const carregar = useCallback(async () => {
    setCarregando(true);
    const [l, c, pv, fl, fc] = await Promise.all([lerTitulosDoBanco(), lerContasParaPagar(), lerPrevisoesDoBanco(), lerFilaDeServicos(),
      lerFechamentos().then(lista => ({ lista, erro: false }), () => ({ lista: [] as Fechamento[], erro: true }))]);
    setLida(l); setContas(c); setPrevisoes(pv); setFila(fl); setFechamentos(fc); setCarregando(false);
  }, []);
  useEffect(() => { void carregar(); }, [carregar]);

  const hoje = lida?.lidos?.hoje || hojeISO();
  const eu = lida?.lidos?.eu ?? null;
  const aprovaAlgo = ehGerenteOuAdmin(eu);
  const todos = useMemo(() => lida?.lidos?.titulos ?? [], [lida]);
  const daEmpresa = useMemo(() => todos.filter(t => passaNoFiltroDeEmpresa(t.empresa, empresa)), [todos, empresa]);
  const resumo = useMemo(() => resumoDosTitulos(daEmpresa, hoje, empresa === TODAS_AS_EMPRESAS), [daEmpresa, hoje, empresa]);
  const filtro: FiltroDosTitulos = { mostrar, busca, de, ate, origem };
  const filtrados = useMemo(() => ordenarTitulos(filtrarTitulos(daEmpresa, { mostrar, busca, de, ate, origem }, hoje)), [daEmpresa, mostrar, busca, de, ate, origem, hoje]);
  const jaAberto = useRef('');   // cada pedido do endereço se atende uma vez: reler a lista ou trocar de visão não abre o título de novo
  useEffect(() => {
    if (tituloNoEndereco === 'nenhum') jaAberto.current = '';
    if (tituloNoEndereco === 'nenhum' || tituloNoEndereco === jaAberto.current || !lida?.lidos) return;
    const achado = todos.find(x => x.numero === tituloNoEndereco);
    if (achado) { jaAberto.current = tituloNoEndereco; (naLista ? setAberto : setNaJanela)(achado.id); }
    else setAviso({ tom: 'atencao', texto: `Não encontrei o título ${tituloNoEndereco} (ou você não tem acesso a ele).` });
  }, [tituloNoEndereco, lida, todos, naLista]);
  const irPara = (v: string) => { setAviso(null); setAberto(null); semTituloNoEndereco(); setVisao(v); };
  const sairPara = (v: string) => void podeSairDoDetalhe().then(pode => { if (pode) irPara(v); });
  const semTituloNoEndereco = () => { if (tituloNoEndereco !== 'nenhum') setTituloNoEndereco('nenhum'); };
  const fecharTitulo = () => { setNaJanela(null); semTituloNoEndereco(); };
  const escolher = (id: string | null) => { setAviso(null); setAberto(id); if (todos.find(t => t.numero === tituloNoEndereco)?.id !== id) semTituloNoEndereco(); };
  const somaFiltrados = filtrados.reduce((s, t) => s + centavos(t.valor), 0);
  const semLeitura = !lida?.lidos;
  const tituloNaJanela = naJanela ? todos.find(t => t.id === naJanela) || null : null;
  const totalPorEmpresa = Object.entries(resumo.porEmpresa).sort(([a], [b]) => a.localeCompare(b));
  const naTela = filtrados.slice(0, LIMITE_NA_TELA);
  // só valem os marcados que a pessoa ainda pode aprovar (depois de reler, o que mudou sai sozinho)
  const marcadosValidos = useMemo(() => todos.filter(t => marcados.includes(t.id) && podeAprovar(t, eu)), [todos, marcados, eu]);
  const somaMarcados = somaDosTitulos(marcadosValidos);
  // o que se marca para registrar como já pago é o aberto que não está programado: nunca o mesmo que se aprova
  const paraRegistrar = useMemo(() => todos.filter(t => marcados.includes(t.id) && podeRegistrarPago(t, eu, hoje)), [todos, marcados, eu, hoje]);
  const paraBaixar = useMemo(() => todos.filter(t => marcados.includes(t.id) && podePagar(t)), [todos, marcados]);
  const somaDaSelecao = somaDosTitulos([...marcadosValidos, ...paraRegistrar, ...paraBaixar]);
  const atalhoValendo = atalhoDoJaPagoValendo(eu, hoje);
  const marcavel = (t: Titulo) => podeAprovar(t, eu) || podePagar(t) || podeRegistrarPago(t, eu, hoje);
  // a coluna das caixinhas aparece para quem aprova e, para quem não aprova, quando há o que dar baixa
  const temCaixas = aprovaAlgo || todos.some(podePagar);
  const marcaveisNaTela = naTela.filter(marcavel);
  const todosNaTelaMarcados = marcaveisNaTela.length > 0 && marcaveisNaTela.every(t => marcados.includes(t.id));
  const colunas = temCaixas ? 9 : 8;
  const temFila = !!fila && !fila.ausente;   // o banco sem a novidade (antes de aplicar): a visão nem aparece
  const esperando = fila?.lida ? resumoDaFila(fila.lida.notas).esperando : 0;
  const periodoAberto = maisFiltros || !!de || !!ate;
  // o título aberto que o filtro não traz continua na lista, num grupo à parte: a ficha nunca fica sem a linha dela
  const abertoFora = aberto && !naTela.some(t => t.id === aberto) ? todos.find(t => t.id === aberto) : undefined;
  const itensDaLista = abertoFora ? [abertoFora, ...naTela] : naTela;
  // 24/12/2026 (identidade visual, etapa 2): o número é também o filtro; clicar de novo volta ao que está em aberto. O "previsto" leva à visão dos pedidos.
  const numero = (chave: string, filtroDele: Mostrar | null, rotulo: string, familia: string | null, valor: React.ReactNode, detalhe: string, alerta = false) => {
    const ligado = !!filtroDele && mostrar === filtroDele;
    return (
      <button type="button" className={`acn-kpi clicavel${ligado ? ' acn-cap-ligado' : ''}${alerta && !semLeitura ? ' acn-cap-alerta' : ''}`} data-kpi={chave} aria-pressed={filtroDele ? ligado : undefined}
        onClick={() => (filtroDele ? setMostrar(ligado ? 'abertos' : filtroDele) : sairPara('previsao'))}>
        <span className="rot">{familia && <i data-acn-familia={familia} />}{rotulo}</span><span className="val acn-num">{valor}</span><span className="sub">{detalhe}</span>
      </button>
    );
  };
  const resumoPrev = useMemo(() => (previsoes?.lidas ? resumoDaPrevisao(previsoes.lidas.previsoes, previsoes.lidas.hoje || hoje) : null), [previsoes, hoje]);

  const alternar = (id: string) => setMarcados(m => (m.includes(id) ? m.filter(x => x !== id) : [...m, id]));
  const alternarTodos = () => setMarcados(m => (todosNaTelaMarcados ? m.filter(id => !marcaveisNaTela.some(t => t.id === id)) : [...new Set([...m, ...marcaveisNaTela.map(t => t.id)])]));

  const aprovarMarcados = async () => {
    if (aprovando || !marcadosValidos.length) return;
    if (marcadosValidos.length > MAXIMO_POR_APROVACAO) { setAviso({ tom: 'erro', texto: `Aprove até ${MAXIMO_POR_APROVACAO} títulos de uma vez. Nada foi gravado.` }); return; }
    if (!(await confirmar(`Aprovar o pagamento de ${marcadosValidos.length} título(s), ${formatarReais(somaMarcados.centavos)}? O banco aprova todos ou nenhum.`))) return;
    setAprovando(true); setAviso(null);
    const r = await aprovarTitulos(marcadosValidos, currentUser);
    setAprovando(false);
    if (!r.ok) {
      setAviso({ tom: 'erro', texto: `Nenhum título foi aprovado: ${r.erro}` });
      if (r.reler) void carregar();
      return;
    }
    setMarcados([]);
    setAviso({ tom: 'ok', texto: `${r.aprovados} título(s) aprovado(s) (${formatarReais(somaMarcados.centavos)}).` });
    await carregar();
  };

  const conferir = async () => {
    if (conferindo) return;
    if (!(await confirmar('Conferir os títulos com todas as notas de entrada, os conhecimentos de frete guardados e as verbas de viagem que já têm título? O sistema cria o que faltou, cancela o que o documento não justifica mais (cancelado, remessa, verba mudada) e reabre o que voltou a valer. O que uma pessoa mudou não é desfeito, e título pago nunca é cancelado.'))) return;
    setConferindo(true); setAviso(null);
    const r = await conferirComAsNotas();
    setConferindo(false);
    if (!r.ok) { setAviso({ tom: 'erro', texto: `Não foi possível conferir com as notas: ${r.erro}` }); return; }
    setAviso({ tom: 'ok', texto: r.criados || r.cancelados || r.reabertos
      ? `${r.notas} nota(s), ${r.servicos ? `${r.servicos} nota(s) de serviço, ` : ''}${r.ctes} conhecimento(s) de frete e ${r.viagens} verba(s) de viagem conferidos: ${r.criados} título(s) criado(s), ${r.cancelados} cancelado(s) e ${r.reabertos} reaberto(s).`
      : `${r.notas} nota(s), ${r.servicos ? `${r.servicos} nota(s) de serviço, ` : ''}${r.ctes} conhecimento(s) de frete e ${r.viagens} verba(s) de viagem conferidos: os títulos já estavam de acordo.` });
    await carregar();
  };

  const exportar = async () => {
    await baixarPlanilha('Contas_a_pagar', [{
      nome: 'Títulos', colunas: [{ rotulo: 'Título' }, { rotulo: 'Empresa' }, { rotulo: 'Origem', largura: 20 }, { rotulo: 'Credor', largura: 34 }, { rotulo: 'CNPJ/CPF', largura: 20 }, { rotulo: 'Documento', largura: 28 },
        { rotulo: 'Parcela', largura: 24 }, { rotulo: 'Tipo da nota ou categoria', largura: 20 }, { rotulo: 'Emissão', largura: 12 }, { rotulo: 'Vencimento', largura: 12 },
        { rotulo: 'Situação', largura: 26 }, { rotulo: 'Etapa', largura: 22 }, { rotulo: 'Programado para', largura: 14 }, { rotulo: 'Conta', largura: 20 }, { rotulo: 'Aprovado por', largura: 22 },
        { rotulo: 'Travado', largura: 10 }, { rotulo: 'Valor', formato: 'moeda' as const }, { rotulo: 'Pago em', largura: 12 }, { rotulo: 'Valor pago', formato: 'moeda' as const }, { rotulo: 'Pedido(s)', largura: 18 }, { rotulo: 'Pago fora do sistema', largura: 20 }],
      linhas: filtrados.map(t => [t.numero, rotuloDaEmpresa(t.empresa), FILTROS_DA_ORIGEM.find(o => o.id === familiaDaOrigem(t.origem))?.rotulo || '', t.credor_nome, formatarDoc(t.credor_doc), nomeDoDocumento(t), textoDaParcela(t), tipoDoDocumento(t),
        dataBR(t.emissao_dia), dataBR(t.vencimento), seloDoVencimento(t, hoje).texto, ROTULO_DA_ETAPA[etapaDoTitulo(t)], t.programado_para ? dataBR(t.programado_para) : '',
        t.situacao === 'pago' ? t.pago_conta || '' : t.programado_conta || '', t.aprovado_por || '', t.travado ? 'Sim' : '', t.valor,
        t.pago_em ? dataBR(t.pago_em) : '', t.valor_pago ?? '', t.pedidos.map(p => p.numero || '').join(', '), t.pago_fora ? 'Sim' : '']),
    }]);
  };

  // ── o que a Lista e a Tabela mostram igual
  const explicacao = (
    <details className="acn-cap-como">
      <summary>Como funciona</summary>
      <div className="acn-ajuda">Os títulos nascem sozinhos das <strong>notas de entrada</strong>: cada parcela escrita no XML vira um título; a nota sem parcela gera um título com o vencimento <strong>a confirmar</strong> (o dia da emissão, até alguém confirmar ou dividir). Remessa de cliente e nota cancelada não geram título. A <strong>nota de serviço</strong> recebida vira título pelo valor líquido (a de prestador já pago por outro caminho espera na visão <strong>Notas de serviço</strong>). Também nascem sozinhos o título do <strong>pedido de pagamento de terceiro</strong> que o Financeiro aceita no quadro, o do <strong>conhecimento de frete</strong> pago por nós e o da <strong>verba de viagem</strong> liberada. O que vence antes de {dataBR(INICIO_DAS_CONTAS)} fica em <strong>Antes do início</strong>, fora dos totais (quem pagava era o Focco). Para pagar: <strong>programe</strong> o dia e a conta, a <strong>aprovação</strong> (pela alçada) libera e a <strong>baixa</strong> registra o pagamento com o comprovante. Para dar baixa em vários de uma vez, marque-os na lista. A nota que foge do pedido mais que a tolerância <strong>trava</strong> o pagamento até ser liberada. O que ainda vamos pagar pelos pedidos sem nota fica na visão <strong>Previsão dos pedidos</strong>, fora destes números. A conta <strong>sem nota</strong> (aluguel, imposto, tarifa) se lança à mão, com o centro de custo, e o que se repete todo mês vai em <strong>Contas fixas</strong>: paga, ela vira sozinha a despesa do centro.{atalhoValendo && <> O que <strong>já foi pago fora do sistema</strong> se marca na lista e se registra em <strong>Registrar como já pago</strong>, sem programar nem aprovar (vale até {dataBR(eu?.pagos_fora_ate)}).</>}</div>
    </details>
  );
  const numeros = (<>
    <div className="acn-cap-numeros">
      {numero('vencidos', 'vencidos', 'Vencidos', 'erro', semLeitura ? '—' : formatarReais(resumo.vencidos.centavos), semLeitura ? 'sem leitura' : `${resumo.vencidos.qtd} título(s)`, resumo.vencidos.qtd > 0)}
      {numero('hoje', 'hoje', 'Vencem hoje', 'erro', semLeitura ? '—' : formatarReais(resumo.hoje.centavos), semLeitura ? 'sem leitura' : `${resumo.hoje.qtd} título(s)`, resumo.hoje.qtd > 0)}
      {numero('semana', 'semana', 'Próximos 7 dias', 'atencao', semLeitura ? '—' : formatarReais(resumo.semana.centavos), semLeitura ? 'sem leitura' : `${resumo.semana.qtd} título(s)`)}
      {numero('a_aprovar', 'a_aprovar', 'A aprovar', 'atencao', semLeitura ? '—' : formatarReais(resumo.aAprovar.centavos), semLeitura ? 'sem leitura' : `${resumo.aAprovar.qtd} programado(s)`)}
      {numero('travados', 'travados', 'Travados', resumo.travados ? 'erro' : 'ok', semLeitura ? '—' : resumo.travados, semLeitura ? 'sem leitura' : 'nota × pedido fora da tolerância', resumo.travados > 0)}
    </div>
    <div className="acn-cap-menores">
      {numero('mes', 'mes', 'Próximos 30 dias', null, semLeitura ? '—' : formatarReais(resumo.mes.centavos), semLeitura ? 'sem leitura' : `${resumo.mes.qtd} título(s), contando os 7 dias`)}
      {numero('confirmar', 'confirmar', 'A confirmar', resumo.confirmar ? 'erro' : 'ok', semLeitura ? '—' : resumo.confirmar, semLeitura ? 'sem leitura' : 'vencimento provisório', resumo.confirmar > 0)}
      {numero('aprovados', 'aprovados', 'Aprovados', 'ok', semLeitura ? '—' : formatarReais(resumo.aprovados.centavos), semLeitura ? 'sem leitura' : `${resumo.aprovados.qtd} pronto(s) para pagar`)}
      {numero('previsto', null, 'Previsto (pedidos sem nota)', 'info', resumoPrev ? formatarReais(resumoPrev.mes.centavos) : '—', resumoPrev ? `próximos 30 dias · ${resumoPrev.pedidos} pedido(s) · fora dos totais` : previsoes?.erro ? 'previsão não lida' : 'lendo…')}
    </div>
  </>);
  const porEmpresaEAlcada = !semLeitura && (
    <div className="acn-cap-rodape">
      <div className="acn-cap-empresas" data-total-por-empresa="1">
        <span className="acn-fraco">Em aberto (do início em diante):</span>
        {totalPorEmpresa.length ? totalPorEmpresa.map(([emp, s]) => <span key={emp}><strong>{rotuloDaEmpresa(emp)}</strong> {somaEmTexto(s)}</span>) : <span>nada em aberto</span>}
        {empresa === TODAS_AS_EMPRESAS && totalPorEmpresa.length > 1 && <span><strong>Somado</strong> {somaEmTexto(resumo.somado)}</span>}
        {resumo.entreEmpresas.qtd > 0 && <span className="acn-fraco">{resumo.entreEmpresas.qtd} título(s) entre as empresas do grupo ({formatarReais(resumo.entreEmpresas.centavos)}) fora do somado</span>}
        {resumo.antes > 0 && <span className="acn-fraco">{resumo.antes} antes do início</span>}
        {resumo.pagos > 0 && <span className="acn-fraco">{resumo.pagos} pago(s)</span>}
      </div>
      <div className="acn-cap-alcada" data-alcada="1">
        <Icone path={mdiScaleBalance} size={14} /><span>{textoDaAlcada(eu)}</span>
        <Botao pequeno variante="discreto" onClick={() => setVendoAlcada(true)}>{eu?.admin ? 'Ver ou mudar a alçada…' : 'Ver a alçada…'}</Botao>
      </div>
    </div>
  );
  const barraDosMarcados = temCaixas && somaDaSelecao.qtd > 0 && (
    <div className="acn-cap-selecao" data-barra-de-aprovacao="1">
      <span><strong>{somaDaSelecao.qtd}</strong> título(s) marcado(s) · <strong>{formatarReais(somaDaSelecao.centavos)}</strong></span>
      {marcadosValidos.length > 0 && <Botao pequeno variante="primario" icone={mdiCheckDecagram} onClick={aprovarMarcados} disabled={aprovando}>{aprovando ? 'Aprovando…' : `Aprovar ${marcadosValidos.length} título(s)`}</Botao>}
      {paraBaixar.length > 0 && <Botao pequeno variante={marcadosValidos.length ? 'secundario' : 'primario'} icone={mdiCashCheck} disabled={aprovando} onClick={() => {
        if (paraBaixar.length > MAXIMO_POR_BAIXA) { setAviso({ tom: 'erro', texto: `Dê baixa em até ${MAXIMO_POR_BAIXA} títulos de uma vez.` }); return; }
        setAviso(null); setBaixando(paraBaixar.map(t => t.id));
      }}>{`Dar baixa em ${paraBaixar.length} título(s)`}</Botao>}
      {paraRegistrar.length > 0 && <Botao pequeno variante={marcadosValidos.length || paraBaixar.length ? 'secundario' : 'primario'} icone={mdiCheckAll} onClick={() => { setAviso(null); setRegistrando(paraRegistrar.map(t => t.id)); }} disabled={aprovando}>{`Registrar ${paraRegistrar.length} como já pago(s)`}</Botao>}
      <Botao pequeno variante="discreto" onClick={() => setMarcados([])} disabled={aprovando}>Desmarcar</Botao>
    </div>
  );
  const muitos = filtrados.length > LIMITE_NA_TELA && <Faixa tom="atencao">Mostrando os {LIMITE_NA_TELA} primeiros de {filtrados.length}. Use a busca ou o período; a planilha leva todos.</Faixa>;
  const vazio = carregando ? 'Lendo as contas a pagar…' : semLeitura ? 'As contas a pagar não foram lidas.' : !todos.length ? 'Nenhum título ainda: eles nascem das notas de entrada guardadas.' : 'Nenhum título com esse filtro.';
  const caixaDoTitulo = (t: Titulo) => (marcavel(t) ? <input type="checkbox" aria-label={aprovaAlgo && podeAprovar(t, eu) ? `Marcar ${t.numero} para aprovar` : podePagar(t) ? `Marcar ${t.numero} para dar baixa` : `Marcar ${t.numero} como já pago`} checked={marcados.includes(t.id)} onChange={() => alternar(t.id)} /> : null);
  const marcarTodos = <input type="checkbox" aria-label="Marcar todos desta lista" checked={todosNaTelaMarcados} disabled={!marcaveisNaTela.length} onChange={alternarTodos} title={!marcaveisNaTela.length ? 'Nada nesta lista para aprovar, dar baixa ou registrar' : atalhoValendo ? 'Marca os títulos desta lista que você pode aprovar, dar baixa ou registrar como já pagos' : 'Marca os títulos desta lista que você pode aprovar ou dar baixa'} />;
  const chegouDepois = (t: Titulo) => t.situacao !== 'cancelado' && !!noMesFechado(mesDoTituloAPagar(t), t.criado_em, fechamentos.lista)?.chegouDepois;
  const ficha = (t: Titulo, emJanela: boolean) => (
    <FichaDoTitulo key={emJanela ? t.id + t.atualizado_em : t.id} titulo={t} emJanela={emJanela} leitura={lida} parada={!emJanela && (carregando || !!lida?.erro)} hoje={hoje} eu={eu} contas={contas} currentUser={currentUser}
      irmaos={ordenarTitulos(todos.filter(o => o.chave === t.chave))} repetidas={outrasContasDoServico(t, todos)}
      noFechado={noMesFechado(mesDoTituloAPagar(t), t.criado_em, fechamentos.lista)}
      onCentroMarcado={() => void carregar()}
      onClose={fecharTitulo} onAbrir={id => (emJanela ? setNaJanela(id) : void podeSairDoDetalhe().then(pode => { if (pode) escolher(id); }))}
      baixarJuntos={paraBaixar.some(x => x.id === t.id) ? paraBaixar.map(x => x.id) : []}
      registrarJuntos={paraRegistrar.some(x => x.id === t.id) ? paraRegistrar.map(x => x.id) : []}
      onVarios={(modo, ids) => { if (emJanela) fecharTitulo(); setAviso(null); if (modo === 'pagar') setBaixando(ids.slice(0, MAXIMO_POR_BAIXA)); else setRegistrando(ids); }}
      onMudou={(texto, tom = 'ok') => { if (emJanela) fecharTitulo(); setAviso(texto ? { tom, texto } : null); void carregar(); }} />
  );
  const linhaDoTitulo = (t: Titulo) => {
    const s = seloDoVencimento(t, hoje);
    const familia = familiaDaOrigem(t.origem);
    const deOnde = ehContaAvulsa(t) ? (t.origem === 'conta_fixa' ? 'Conta fixa' : 'Sem nota') : SELO_DA_ORIGEM[familia];
    return (
      <ItemVn codigo={t.numero} selo={<Selo familia={s.familia} ponto={false}>{s.texto}</Selo>} titulo={t.credor_nome}
        sub={[nomeDoDocumento(t), `vence ${dataBR(t.vencimento)}`, rotuloDaEmpresa(t.empresa), t.pedidos.map(p => p.numero || '—').join(', ')].filter(Boolean).join(' · ')}
        extra={<span className="acn-cap-item"><strong className="acn-num">{dinheiro(t.valor)}</strong><SeloDaEtapa t={t} />{deOnde && <em>{deOnde}</em>}{t.entre_empresas && <em>entre as empresas</em>}{chegouDepois(t) && <Selo familia="erro" ponto={false}>{SELO_CHEGOU_DEPOIS}</Selo>}</span>} />
    );
  };

  const visoes = (
    <div className="acn-cap-visoes" data-contas-a-pagar="1" data-visao-das-contas="1">
      <VisoesFis rotulo="Visão" ativo={visao} onChange={irPara} itens={[
        { id: 'titulos', rotulo: 'Títulos a pagar' },
        { id: 'previsao', rotulo: 'Previsão dos pedidos', contagem: resumoPrev ? resumoPrev.pedidos || null : null },
        ...(temFila ? [{ id: 'servicos', rotulo: 'Notas de serviço', contagem: esperando || null }] : []),
      ]} />
      <div className="acn-cap-acoes" data-contas-sem-nota={visao === 'titulos' ? '1' : undefined}>
        <Botao pequeno icone={mdiRefresh} onClick={carregar} disabled={carregando}>Atualizar</Botao>
        {visao === 'titulos' && (<>
        <Botao pequeno icone={mdiFileDocumentCheckOutline} onClick={conferir} disabled={conferindo || carregando} title="Refaz os títulos a partir de todas as notas de entrada guardadas">{conferindo ? 'Conferindo…' : 'Conferir com as notas'}</Botao>
        <Botao pequeno icone={mdiDownload} onClick={exportar} disabled={carregando || !filtrados.length}>Baixar planilha</Botao>
        <Botao pequeno icone={mdiCalendarSync} onClick={() => { setAviso(null); setVendoFixas(true); }} disabled={semLeitura}>Contas fixas</Botao>
        <Botao pequeno icone={mdiSitemapOutline} onClick={() => { setAviso(null); setVendoCentros(true); }} disabled={semLeitura}>Centros por fornecedor</Botao>
        <Botao pequeno icone={mdiUpload} onClick={() => { setAviso(null); setCarregandoFocco(true); }} disabled={semLeitura}>Carregar do Focco</Botao>
        <Botao pequeno variante="primario" icone={mdiPlus} onClick={() => { setAviso(null); setLancando(true); }} disabled={semLeitura}>Lançar conta a pagar</Botao>
        </>)}
      </div>
    </div>
  );
  const recado = aviso && aviso.texto && <Faixa tom={aviso.tom}>{aviso.texto}</Faixa>;
  const moldura: MolduraFis = { visoes, ver, troca, embutida: false, avisos: recado || null };
  const depoisDeMudar = (texto: string, tom: Tom = 'ok') => { setAviso(texto ? { tom, texto } : null); void carregar(); };

  return (<>
    {visao === 'previsao' ? (
      <PrevisaoDosPedidos moldura={moldura} lida={previsoes} carregando={carregando} empresa={empresa} setEmpresa={setEmpresa} currentUser={currentUser} onMudou={depoisDeMudar} onReler={() => { void carregar(); }} />
    ) : visao === 'servicos' ? (
      <NotasDeServicoAPagarTela moldura={moldura} lida={fila} carregando={carregando} empresa={empresa} setEmpresa={setEmpresa} currentUser={currentUser} onMudou={depoisDeMudar} onReler={() => { void carregar(); }}
        onAbrirTitulo={id => setNaJanela(id)} />
    ) : (
      <AbaFis className="acn-cap-aba" visoes={visoes} rola={!naLista} aberta={!!aberto} barra={(
        <BarraVn direita={troca}>
          <BuscaVn valor={busca} onChange={setBusca} aria-label="Buscar título" dica="Fornecedor, CNPJ, nota, título, pedido…" />
          <select className="acn-input" aria-label="Mostrar" value={mostrar} onChange={e => setMostrar(e.target.value)}>
            {MOSTRAR.map(m => {
              const n = semLeitura ? null : m === 'vencidos' ? resumo.vencidos.qtd : m === 'hoje' ? resumo.hoje.qtd : m === 'confirmar' ? resumo.confirmar
                : m === 'a_aprovar' ? resumo.aAprovar.qtd : m === 'aprovados' ? resumo.aprovados.qtd : m === 'travados' ? resumo.travados : null;
              return <option key={m} value={m}>{ROTULO_DO_MOSTRAR[m]}{n ? ` (${n})` : ''}</option>;
            })}
          </select>
          <select className="acn-input" aria-label="Quem deve" value={empresa} onChange={e => setEmpresa(e.target.value)}>
            {OPCOES_DO_FILTRO_DE_EMPRESA.map(o => <option key={o.id} value={o.id}>{o.id === TODAS_AS_EMPRESAS ? 'Todas as empresas' : o.rotulo}</option>)}
          </select>
          <select className="acn-input" aria-label="Origem" value={origem} onChange={e => setOrigem(e.target.value)}>
            {FILTROS_DA_ORIGEM.map(o => <option key={o.id} value={o.id}>{o.id === 'todas' ? 'Todas as origens' : o.rotulo}</option>)}
          </select>
          <Botao pequeno variante="discreto" aria-expanded={periodoAberto} onClick={() => setMaisFiltros(v => !v)}>Mais filtros</Botao>
          {periodoAberto && (<>
            <label className="acn-cap-periodo"><span>Vence de</span><input className="acn-input" type="date" value={de} onChange={e => setDe(e.target.value)} aria-label="Vencimento a partir de" /></label>
            <label className="acn-cap-periodo"><span>até</span><input className="acn-input" type="date" value={ate} onChange={e => setAte(e.target.value)} aria-label="Vencimento até" /></label>
          </>)}
        </BarraVn>
      )} faixas={<>
        {lida?.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível ler as contas a pagar ({lida.erro}).</Faixa>}
        {recado}
        {fechamentos.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível conferir os meses fechados: a marca de mês fechado não aparece (a trava continua valendo ao gravar).</Faixa>}
        {temFila && esperando > 0 && <div className="acn-cap-espera"><Faixa tom="atencao" acao={<Botao pequeno onClick={() => sairPara('servicos')}>Ver</Botao>}>{esperando} nota(s) de serviço esperando você: são de prestador já pago por outro caminho.</Faixa></div>}
        {naLista && muitos}
      </>}>
        {naLista ? (<>
          <ListaDetalhe<Titulo> itens={itensDaLista} chave={t => t.id} escolhido={aberto} onEscolher={escolher} rotulo="lista de títulos" avisoFora={lida?.erro ? null : undefined}
            grupos={GRUPOS_DOS_TITULOS} grupoDe={t => (t === abertoFora ? 'fora' : prazoDoTitulo(t, hoje))} linha={linhaDoTitulo} ladoDaLinha={t => temCaixas && marcavel(t) && <label className="acn-fis-marcar">{caixaDoTitulo(t)}</label>}
            ferramentas={<>
              <div className="acn-cap-total">
                {temCaixas && <label className="acn-cap-todos">{marcarTodos}<span>Marcar todos</span></label>}
                {!semLeitura && <span data-total-da-lista="1">{filtrados.length} título(s) {ROTULO_DO_MOSTRAR[filtro.mostrar].toLowerCase()} · <strong className="acn-num">{formatarReais(somaFiltrados)}</strong></span>}
              </div>
              <SobreFis><div className="acn-cap">{numeros}{porEmpresaEAlcada}{explicacao}</div></SobreFis>
            </>}
            aviso={!filtrados.length && <div className="acn-empty">{vazio}</div>}
            detalhe={t => ficha(todos.find(x => x.id === t.id) ?? t, false)}
            semEscolha={<div className="acn-pcp-inicio acn-cap-inicio"><p>Escolha um título para ver o que é, em que etapa está e o que fazer com ele.</p><div className="acn-cap">{numeros}{porEmpresaEAlcada}{explicacao}</div></div>} />
          {barraDosMarcados}
        </>) : (
          <div className="acn-cap">
            {explicacao}
            {numeros}
            {porEmpresaEAlcada}
            {barraDosMarcados}
            {muitos}
          <div className="acn-rolagem">
            <table className="acn-tabela acn-densa acn-cap-tabela">
              <thead><tr>
                {temCaixas && <th className="acn-cap-marca">{marcarTodos}</th>}
                <th>Título</th><th>Fornecedor</th><th>Documento</th><th>Empresa</th><th>Vencimento</th><th>Situação</th><th className="acn-dir">Valor</th><th>Ações</th>
              </tr></thead>
              <tbody>
                {naTela.map(t => {
                  return (
                    <tr key={t.id} data-titulo={t.numero} className={t.situacao === 'cancelado' ? 'acn-cap-cancelado' : prazoDoTitulo(t, hoje) === 'vencido' ? 'acn-cap-vencido' : undefined}>
                      {temCaixas && <td className="acn-cap-marca">{caixaDoTitulo(t)}</td>}
                      <td className="acn-nowrap"><strong>{t.numero}</strong>{t.pedidos.length ? <div className="acn-fraco">{t.pedidos.map(p => p.numero || '—').join(', ')}</div> : null}</td>
                      <td className="acn-fpro-desc">{t.credor_nome}<div className="acn-fraco">{formatarDoc(t.credor_doc)}{t.entre_empresas ? ' · entre as empresas do grupo' : ''}</div></td>
                      <td className="acn-fpro-desc">{nomeDoDocumento(t)}{ehContaAvulsa(t) && <> <Selo familia="neutro" ponto={false}>{t.origem === 'conta_fixa' ? 'Conta fixa' : 'Sem nota'}</Selo></>}{SELO_DA_ORIGEM[familiaDaOrigem(t.origem)] && <> <Selo familia="neutro" ponto={false}>{SELO_DA_ORIGEM[familiaDaOrigem(t.origem)]}</Selo></>}<div className="acn-fraco">{textoDaParcela(t)} · {tipoDoDocumento(t)}</div></td>
                      <td>{rotuloDaEmpresa(t.empresa)}</td>
                      <td className="acn-nowrap">{dataBR(t.vencimento)}</td>
                      <td><div><SeloDoTitulo t={t} hoje={hoje} /></div><div><SeloDaEtapa t={t} /></div>
                        {chegouDepois(t) && <div><Selo familia="erro" ponto={false}>{SELO_CHEGOU_DEPOIS}</Selo></div>}</td>
                      <td className="acn-dir acn-num acn-nowrap">{dinheiro(t.valor)}{t.situacao === 'pago' && t.valor_pago != null && centavos(t.valor_pago) !== centavos(t.valor) ? <div className="acn-fraco">pago {dinheiro(t.valor_pago)}</div> : null}</td>
                      <td><div className="acn-fcad-acoes"><Botao pequeno variante={t.vencimento_a_confirmar && t.situacao === 'aberto' && !t.antes_do_inicio ? 'primario' : 'secundario'} onClick={() => { setAviso(null); setNaJanela(t.id); }}>{t.vencimento_a_confirmar && t.situacao === 'aberto' ? 'Confirmar…' : 'Abrir…'}</Botao></div></td>
                    </tr>
                  );
                })}
                {!filtrados.length && <tr><td colSpan={colunas} className="acn-centro acn-fraco">{vazio}</td></tr>}
              </tbody>
              {filtrados.length > 0 && <tfoot><tr className="acn-linha-total"><td colSpan={colunas - 2}>{filtrados.length} título(s) {ROTULO_DO_MOSTRAR[filtro.mostrar].toLowerCase()}{empresa !== TODAS_AS_EMPRESAS ? ` · ${rotuloDaEmpresa(empresa)}` : ''}</td><td className="acn-dir acn-num acn-nowrap">{formatarReais(somaFiltrados)}</td><td /></tr></tfoot>}
            </table>
          </div>
          </div>
        )}
      </AbaFis>
    )}
      {tituloNaJanela && ficha(tituloNaJanela, true)}
      {lancando && <JanelaDaConta original={null} hoje={hoje} currentUser={currentUser} onClose={() => setLancando(false)} onReler={() => { setLancando(false); void carregar(); }}
        onGravado={texto => { setLancando(false); setAviso({ tom: 'ok', texto }); void carregar(); }} />}
      {carregandoFocco && <JanelaDaCargaDoFocco tipo="pagar" currentUser={currentUser} onClose={() => setCarregandoFocco(false)} onFeito={() => { void carregar(); }} />}
      {vendoCentros && <JanelaDosCentrosPorFornecedor currentUser={currentUser} onClose={() => { setVendoCentros(false); void carregar(); }} onMudou={() => { /* a lista relê ao fechar */ }} />}
      {vendoFixas && <JanelaDasContasFixas hoje={hoje} currentUser={currentUser} onClose={() => { setVendoFixas(false); void carregar(); }} onMudou={() => { /* a lista relê ao fechar */ }} />}
      {registrando && <JanelaDosJaPagos titulos={ordenarTitulos(todos.filter(t => registrando.includes(t.id) && podeRegistrarPago(t, eu, hoje)))} hoje={hoje} eu={eu} contas={contas} currentUser={currentUser}
        onClose={() => setRegistrando(null)} onReler={() => { setRegistrando(null); void carregar(); }}
        onGravou={texto => { setRegistrando(null); setMarcados([]); setAviso({ tom: 'ok', texto }); void carregar(); }} />}
      {baixando && <JanelaDaBaixaEmLote titulos={ordenarTitulos(todos.filter(t => baixando.includes(t.id) && podePagar(t)))} hoje={hoje} contas={contas} currentUser={currentUser}
        onClose={() => setBaixando(null)} onReler={() => { setBaixando(null); void carregar(); }}
        onGravou={texto => { setBaixando(null); setMarcados([]); setAviso({ tom: 'ok', texto }); void carregar(); }} />}
      {vendoAlcada && <JanelaDaAlcada currentUser={currentUser} onClose={() => setVendoAlcada(false)} onMudou={texto => { setVendoAlcada(false); setAviso({ tom: 'ok', texto }); void carregar(); }} />}
  </>);
}
