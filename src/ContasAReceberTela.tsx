// A aba "Contas a receber" do Financeiro (R1, 24/12/2026; plano local MODULO_FISCAL/PLANO_CONTAS_A_RECEBER.md; decisões do Matheus Spinelli no mesmo dia).
// As contas nascem sozinhas do XML das notas emitidas guardadas (cada parcela, ou a nota inteira); o que o arquivo não guarda (nota de serviço) se lança à mão. O Financeiro define o
// prazo de cada cliente, confirma datas, diz onde a conta está (carteira, cobrança, antecipada) e registra o recebimento, inclusive em parte e com imposto retido.
// R2 (24/12/2026): o órgão público. Na conta dele o Financeiro anota o aceite e a liquidação (o vencimento passa a contar do aceite) e a tela mostra o prazo que cada cliente leva de fato.
// O comprovante do recebimento é opcional e mora na pasta privada contas-a-receber/.
// R3 (24/12/2026): o borderô de antecipação (BorderosTela.tsx). A conta reservada num borderô ainda não creditado não se recebe, cancela nem muda de valor ou de lugar.
// Só o Financeiro com "Ver valores" e o Admin veem (o banco confere tudo de novo). Regras em ContasAReceber.ts, leitura e gravação em ContasAReceberDados.ts.
// 26/12/2026 (visual novo, etapa 20): Lista com a conta ao lado, ou Tabela com a janela. As janelas estão em ContasAReceberJanelas.tsx e a ficha da conta em ContasAReceberFicha.tsx.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { mdiRefresh, mdiDownload, mdiPlus, mdiFileDocumentCheckOutline, mdiClockOutline, mdiBankTransfer, mdiUpload } from '@mdi/js';
import { Botao, Faixa, Selo, hojeISO, type Tom } from './Interface';
import { lerFechamentos, type Fechamento } from './CentroCustoFechamento';
import { mesDaContaAReceber, noMesFechado, SELO_CHEGOU_DEPOIS } from './FechamentoDoFinanceiro';
import { confirmar } from './Feedback';
import { baixarPlanilha } from './ExportarPlanilha';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { OPCOES_DO_FILTRO_DE_EMPRESA, filtroDeEmpresaValido, passaNoFiltroDeEmpresa, rotuloDaEmpresa, TODAS_AS_EMPRESAS, type FiltroDeEmpresa } from './Empresas';
import {
  DIAS_SEM_ACEITE, MOSTRAR, reservadaNoBordero, ROTULO_DO_MOSTRAR, passoNoOrgao, aberta, dataBR, filtrarContas, formatarDoc, formatarReais, grupoDaConta, ordenarContas, resumoDoReceber,
  saldoEmCentavos, seloDaConta, somaEmTexto, temParcial, textoDaNota, textoDoOnde, vencida, type ContaReceber, type Mostrar, type ReceberLido,
} from './ContasAReceber';
import { lerContasDoReceber, lerReceberDoBanco, refazerReceber } from './ContasAReceberDados';
import { lerCobrancasDaLocacao, type CobrancasLidas } from './LocacaoDados';
import type { UsuarioLogado } from './UsuarioLogado';
import BorderosTela, { type PassoDoBordero } from './BorderosTela';
import { JanelaDaCargaDoFocco } from './CargaDoFoccoTela';
import type { ContasDoReceber } from './JanelaDoReceber';
import { JanelaDeLancar, JanelaDoPrazo, JanelaDosPrazos, JanelaSemXml, reais, type PrazoEmEdicao } from './ContasAReceberJanelas';
import { FichaDaConta } from './ContasAReceberFicha';
import { BarraVn, BuscaVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import type { GrupoVn } from './VisualNovoRegras';
import { useListaOuTabela } from './VisualNovoUso';
import { AbaFis, SobreFis } from './FiscalPecasVn';
import './fiscal.css';
import './contasapagar.css';
import './visual-novo-financeiro.css';

const LIMITE_NA_TELA = 300;

/** Os grupos da Lista: o que pede alguém primeiro, depois pela data. */
const GRUPOS_DAS_CONTAS: GrupoVn[] = [
  { id: 'fora', rotulo: 'Aberta agora, fora do filtro' }, { id: 'semdata', rotulo: 'Sem data', tom: 'ruim' }, { id: 'vencida', rotulo: 'Vencidas', tom: 'ruim' },
  { id: 'sete', rotulo: 'Hoje e próximos 7 dias', tom: 'atencao' }, { id: 'trinta', rotulo: 'De 8 a 30 dias' }, { id: 'depois', rotulo: 'Depois de 30 dias' }, { id: 'antecipada', rotulo: 'Antecipadas' },
  { id: 'antes', rotulo: 'Antes do início' }, { id: 'recebida', rotulo: 'Recebidas' }, { id: 'cancelada', rotulo: 'Canceladas' },
];

// ═══ A aba ═════════════════════════════════════════════════════════════════════════════════
export default function ContasAReceberTela({ currentUser }: { currentUser: UsuarioLogado }) {
  const [lida, setLida] = useState<{ lido: ReceberLido | null; erro: string } | null>(null);
  const [contas, setContas] = useState<ContasDoReceber>({ contas: [], erro: '' });
  const [carregando, setCarregando] = useState(true);
  const [mostrarTxt, setMostrar] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_receber', chave: 'mostrar', padrao: 'abertas', validar: v => (MOSTRAR as string[]).includes(v) });
  const [empresaTxt, setEmpresa] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_receber', chave: 'empresa', padrao: TODAS_AS_EMPRESAS, validar: v => filtroDeEmpresaValido(v) });
  const mostrar = mostrarTxt as Mostrar;
  const empresa = empresaTxt as FiltroDeEmpresa;
  const [busca, setBusca] = useState('');
  const [aberto, setAberto] = useState<string | null>(null);   // a conta ao lado da lista
  const [naJanela, setNaJanela] = useState<string | null>(null);   // a conta na janela (Tabela)
  const [ver, troca] = useListaOuTabela('financeiro', 'contas_a_receber');
  const [aviso, setAviso] = useState<{ tom: Tom; texto: string } | null>(null);
  const [janela, setJanela] = useState<'lancar' | 'prazos' | 'semxml' | 'focco' | null>(null);
  const [bordero, setBordero] = useState<PassoDoBordero | null>(null);
  const [prazoEmEdicao, setPrazoEmEdicao] = useState<PrazoEmEdicao | null>(null);
  const [conferindo, setConferindo] = useState(false);
  const [fechamentos, setFechamentos] = useState<{ lista: Fechamento[]; erro: boolean }>({ lista: [], erro: false });
  const [locacao, setLocacao] = useState<CobrancasLidas>({ cobrancas: [], pendencias: [], erro: '' });

  const carregar = useCallback(async () => {
    setCarregando(true);
    const [l, c, fc, loc] = await Promise.all([lerReceberDoBanco(), lerContasDoReceber(),
      lerFechamentos().then(lista => ({ lista, erro: false }), () => ({ lista: [] as Fechamento[], erro: true })), lerCobrancasDaLocacao()]);
    setLida(l); setContas(c); setFechamentos(fc); setLocacao(loc); setCarregando(false);
  }, []);
  useEffect(() => { void carregar(); }, [carregar]);

  const lido = lida?.lido ?? null;
  const hoje = lido?.hoje || hojeISO();
  // a conta de locação leva o detalhe da cobrança (como foi calculada e se o registro mudou depois)
  const todos = useMemo(() => {
    const porReceber = new Map(locacao.cobrancas.map(k => [k.receber_id, k]));
    return (lido?.titulos ?? []).map(t => (t.origem === 'locacao' ? { ...t, locacao: porReceber.get(t.id) ?? null } : t));
  }, [lido, locacao]);
  const aConferir = todos.filter(t => t.locacao?.conferir && passaNoFiltroDeEmpresa(t.empresa, empresa));
  const semCobrar = locacao.pendencias.filter(p => passaNoFiltroDeEmpresa(p.empresa, empresa));
  const frasePendencia = (p: typeof semCobrar[number], meses: string[]) => `${p.contrato} ${p.cliente_nome} (${meses.join(', ')})`;
  const apelidos = useMemo(() => Object.fromEntries(contas.contas.map(c => [c.id, c.apelido])), [contas]);
  const resumo = useMemo(() => resumoDoReceber(todos, hoje, empresa), [todos, hoje, empresa]);
  const filtradas = useMemo(() => ordenarContas(filtrarContas(todos, { mostrar, empresa, busca, hoje })), [todos, mostrar, empresa, busca, hoje]);
  const semLeitura = !lido;
  const naLista = ver === 'lista';
  const contaNaJanela = naJanela ? todos.find(t => t.id === naJanela) ?? null : null;
  const naTela = filtradas.slice(0, LIMITE_NA_TELA);
  // a conta aberta que o filtro não traz continua na lista, num grupo à parte: a ficha nunca fica sem a linha dela
  const abertaFora = aberto && !naTela.some(t => t.id === aberto) ? todos.find(t => t.id === aberto) : undefined;
  const itensDaLista = abertaFora ? [abertaFora, ...naTela] : naTela;
  // o pé da lista: com "Todas" as empresas não soma o que é entre ACN e DETECH (regra dos dois CNPJ) e diz quando há antecipada dentro, que o cartão "A receber" deixa de fora
  const entreAsDuas = empresa === TODAS_AS_EMPRESAS ? filtradas.filter(t => t.entre_empresas).length : 0;
  const antecipadasNaLista = filtradas.filter(t => aberta(t) && t.onde === 'antecipado').length;
  const somaDaLista = filtradas.reduce((s, t) => s + (entreAsDuas && t.entre_empresas ? 0 : saldoEmCentavos(t)), 0);
  const mudou = (texto: string, tom: Tom = 'ok') => { setNaJanela(null); setJanela(null); setPrazoEmEdicao(null); setAviso(texto ? { tom, texto } : null); void carregar(); };
  // o que se grava na ficha não fecha uma janela que a pessoa tenha aberto pela barra enquanto o banco respondia
  const mudouNaFicha = (texto: string, tom: Tom = 'ok') => { setNaJanela(null); setAviso(texto ? { tom, texto } : null); void carregar(); };
  // no borderô as janelas ficam abertas: só a lista de contas por trás é relida
  const mudouNoBordero = (texto: string, tom: Tom = 'ok') => { setAviso(texto ? { tom, texto } : null); void carregar(); };

  const conferir = async () => {
    if (conferindo || !(await confirmar('Conferir com todas as notas emitidas guardadas? O sistema cria o que faltou e cancela o que a nota não justifica mais. O que já tem dinheiro recebido não é cancelado.'))) return;
    setConferindo(true); setAviso(null);
    const r = await refazerReceber();
    setConferindo(false);
    if (!r.ok) { setAviso({ tom: 'erro', texto: `Não foi possível conferir com as notas: ${r.erro}` }); return; }
    setAviso({ tom: r.naoLidas ? 'atencao' : 'ok', texto: `${r.notas} nota(s) conferida(s): ${r.criados} conta(s) criada(s) e ${r.cancelados} cancelada(s).${r.naoLidas ? ` ${r.naoLidas} XML não se deixou ler.` : ''}` });
    await carregar();
  };

  const exportar = () => baixarPlanilha('Contas_a_receber', [{
    nome: 'Contas', colunas: [{ rotulo: 'Conta' }, { rotulo: 'Empresa' }, { rotulo: 'Cliente', largura: 34 }, { rotulo: 'CNPJ/CPF', largura: 20 }, { rotulo: 'Nota', largura: 24 }, { rotulo: 'Emissão', largura: 12 },
      { rotulo: 'Vencimento', largura: 12 }, { rotulo: 'Situação', largura: 26 }, { rotulo: 'Onde está', largura: 26 }, { rotulo: 'Valor', formato: 'moeda' as const }, { rotulo: 'Falta receber', formato: 'moeda' as const }, { rotulo: 'Retido', formato: 'moeda' as const }, { rotulo: 'Órgão público' }, { rotulo: 'Aceite', largura: 12 }, { rotulo: 'Liquidação', largura: 12 }, { rotulo: 'Borderô' }],
    linhas: filtradas.map(t => [t.numero, rotuloDaEmpresa(t.empresa), t.cliente_nome, formatarDoc(t.cliente_doc), textoDaNota(t), dataBR(t.emissao_dia), dataBR(t.vencimento), seloDaConta(t, hoje).texto, textoDoOnde(t, apelidos),
      t.valor, saldoEmCentavos(t) / 100, t.retido, t.orgao ? 'Sim' : '', t.aceite_dia ? dataBR(t.aceite_dia) : '', t.liquidacao_dia ? dataBR(t.liquidacao_dia) : '', t.bordero || '']),
  }]);

  // o número é também o filtro (identidade visual, etapa 2, como nas Contas a pagar): clicar de novo volta ao que está em aberto
  const numero = (chave: string, filtro: Mostrar, rotulo: string, familia: 'erro' | 'atencao' | 'info' | 'ok' | null, valor: string, detalhe: string, alerta = false) => {
    const ligado = mostrar === filtro;
    return (
      <button type="button" className={`acn-kpi clicavel${ligado ? ' acn-cap-ligado' : ''}${alerta && !semLeitura ? ' acn-cap-alerta' : ''}`} data-kpi={chave} aria-pressed={ligado} onClick={() => setMostrar(ligado ? 'abertas' : filtro)}>
        <span className="rot">{familia && <i data-acn-familia={familia} />}{rotulo}</span><span className="val acn-num">{semLeitura ? '—' : valor}</span><span className="sub">{semLeitura ? 'sem leitura' : detalhe}</span>
      </button>
    );
  };

  // ── o que a Lista e a Tabela mostram igual
  const explicacao = (
    <details className="acn-cap-como">
      <summary>Como funciona</summary>
      <div className="acn-ajuda">A <strong>locação de rádios</strong> nasce sozinha no dia 1, pelo que o Telecom registrou no mês anterior. As outras contas nascem sozinhas do <strong>XML das notas emitidas</strong> guardado no Conferidor do Fiscal (cada parcela; a nota sem parcela vira uma conta). Sem data na nota, vale o <strong>prazo do cliente</strong>. A nota de serviço se lança à mão. No <strong>órgão público</strong> (marcado no prazo do cliente ou no cadastro fiscal), anote o <strong>aceite</strong> e a <strong>liquidação</strong>: o vencimento passa a contar do aceite. O que venceu antes de {dataBR(lido?.inicio || '2026-12-01')} fica em <strong>Antes do início</strong>, fora dos totais.</div>
    </details>
  );
  const numeros = (
    <div className="acn-cap-numeros">
      {numero('areceber', 'abertas', 'A receber', null, formatarReais(resumo.aReceber.centavos), `${resumo.aReceber.qtd} conta(s)`)}
      {numero('vencidas', 'vencidas', 'Vencidas', 'erro', formatarReais(resumo.vencidas.centavos), `${resumo.vencidas.qtd} conta(s)`, resumo.vencidas.qtd > 0)}
      {numero('sete', 'sete', 'Próximos 7 dias', 'atencao', formatarReais(resumo.sete.centavos), `${resumo.sete.qtd} conta(s)`)}
      {numero('antecipadas', 'antecipadas', 'Antecipadas', 'info', formatarReais(resumo.antecipadas.centavos), `${resumo.antecipadas.qtd} conta(s), fora do "a receber"`)}
      {numero('confirmar', 'confirmar', 'A confirmar', resumo.confirmar ? 'erro' : 'ok', String(resumo.confirmar), 'sem data, data ou valor', resumo.confirmar > 0)}
    </div>
  );
  const porEmpresa = !semLeitura && (
    <div className="acn-cap-rodape">
      <div className="acn-cap-empresas" data-total-por-empresa="1">
        <span className="acn-fraco">A receber por empresa:</span>
        {resumo.porEmpresa.length ? resumo.porEmpresa.map(e => <span key={e.empresa}><strong>{rotuloDaEmpresa(e.empresa)}</strong> {somaEmTexto(e.aReceber)}</span>) : <span>nada em aberto</span>}
        {empresa === TODAS_AS_EMPRESAS && todos.some(t => t.entre_empresas && aberta(t)) && <span className="acn-fraco">o que é entre ACN e DETECH fica fora do somado</span>}
      </div>
    </div>
  );
  const totalDaLista = `${filtradas.length} conta(s) · ${ROTULO_DO_MOSTRAR[mostrar].toLowerCase()}${empresa !== TODAS_AS_EMPRESAS ? ` · ${rotuloDaEmpresa(empresa)}` : ''}${antecipadasNaLista ? ` · inclui ${antecipadasNaLista} antecipada(s)` : ''}${entreAsDuas ? ` · sem somar ${entreAsDuas} entre ACN e DETECH` : ''}`;
  const vazio = carregando ? 'Lendo as contas a receber…' : semLeitura ? 'As contas a receber não foram lidas.' : !todos.length ? 'Nenhuma conta ainda: elas nascem do XML das notas emitidas guardadas.' : 'Nenhuma conta com esse filtro.';
  const chegouDepois = (t: ContaReceber) => t.situacao !== 'cancelado' && !!noMesFechado(mesDaContaAReceber(t), t.criado_em, fechamentos.lista)?.chegouDepois;
  const ficha = (t: ContaReceber, emJanela: boolean) => (
    <FichaDaConta key={emJanela ? t.id + t.atualizado_em : t.id} t={t} emJanela={emJanela} leitura={lida} parada={!emJanela && (carregando || conferindo || !!lida?.erro)} noFechado={noMesFechado(mesDaContaAReceber(t), t.criado_em, fechamentos.lista)}
      hoje={hoje} contas={contas} prazos={lido?.prazos ?? []} medias={lido?.medias ?? []} apelidos={apelidos} currentUser={currentUser} onClose={() => setNaJanela(null)} onMudou={mudouNaFicha} onRecusaDepoisDeSair={texto => setAviso({ tom: 'erro', texto })}
      onAbrirBordero={id => { setNaJanela(null); setBordero({ modo: 'ver', id }); }} />
  );
  const linhaDaConta = (t: ContaReceber) => {
    const s = seloDaConta(t, hoje);
    const passo = passoNoOrgao(t);
    return (
      <ItemVn codigo={t.numero} selo={<Selo familia={s.familia} ponto={false}>{s.texto}</Selo>} titulo={t.cliente_nome}
        sub={[textoDaNota(t), t.vencimento ? `vence ${dataBR(t.vencimento)}` : 'sem data', rotuloDaEmpresa(t.empresa)].join(' · ')}
        extra={<span className="acn-cap-item"><strong className="acn-num">{formatarReais(saldoEmCentavos(t))}</strong>{temParcial(t) && <span>de {reais(t.valor)}</span>}{passo && <em>{passo}</em>}{reservadaNoBordero(t) && <em>No borderô {t.bordero}</em>}
          {t.onde !== 'carteira' && <em>{t.onde === 'antecipado' ? apelidos[t.conta_id || ''] || 'banco' : textoDoOnde(t, apelidos)}</em>}{t.entre_empresas && <em>entre as empresas</em>}
          {t.xml_guardado && aberta(t) && <Selo familia="atencao" ponto={false}>XML guardado</Selo>}{chegouDepois(t) && <Selo familia="erro" ponto={false}>{SELO_CHEGOU_DEPOIS}</Selo>}{t.locacao?.conferir && <Selo familia="erro" ponto={false}>Conferir a locação</Selo>}</span>} />
    );
  };
  const muitas = filtradas.length > LIMITE_NA_TELA && <Faixa tom="atencao">Mostrando as {LIMITE_NA_TELA} primeiras de {filtradas.length}. Use a busca; a planilha leva todas.</Faixa>;
  const botoes = (
    <div className="acn-cap-visoes" data-contas-a-receber="1">
      <div className="acn-cap-acoes acn-crc-acoes">
        <Botao pequeno icone={mdiRefresh} onClick={carregar} disabled={carregando}>Atualizar</Botao>
        <Botao pequeno icone={mdiFileDocumentCheckOutline} onClick={conferir} disabled={conferindo || carregando} title="Refaz as contas a partir de todas as notas emitidas guardadas">{conferindo ? 'Conferindo…' : 'Conferir com as notas'}</Botao>
        <Botao pequeno icone={mdiDownload} onClick={exportar} disabled={carregando || !filtradas.length}>Baixar planilha</Botao>
        <Botao pequeno icone={mdiClockOutline} onClick={() => { setAviso(null); setJanela('prazos'); }} disabled={semLeitura}>Prazos dos clientes</Botao>
        <Botao pequeno icone={mdiBankTransfer} onClick={() => { setAviso(null); setBordero({ modo: 'lista' }); }} disabled={semLeitura} title="Antecipação: as contas que vão juntas ao banco">Borderôs</Botao>
        <Botao pequeno icone={mdiUpload} onClick={() => { setAviso(null); setJanela('focco'); }} disabled={semLeitura}>Carregar do Focco</Botao>
        <Botao pequeno variante="primario" icone={mdiPlus} onClick={() => { setAviso(null); setJanela('lancar'); }} disabled={semLeitura}>Lançar conta a receber</Botao>
      </div>
    </div>
  );

  return (<>
    <AbaFis className="acn-cap-aba" visoes={botoes} rola={!naLista} aberta={!!aberto} barra={(
      <BarraVn direita={troca}>
        <BuscaVn valor={busca} onChange={setBusca} aria-label="Buscar conta" dica="Cliente, CNPJ, nota, conta…" />
        <select className="acn-input" aria-label="Mostrar" value={mostrar} onChange={e => setMostrar(e.target.value)}>
          {MOSTRAR.map(m => {
            const n = semLeitura ? null : m === 'vencidas' ? resumo.vencidas.qtd : m === 'confirmar' ? resumo.confirmar : null;
            return <option key={m} value={m}>{ROTULO_DO_MOSTRAR[m]}{n ? ` (${n})` : ''}</option>;
          })}
        </select>
        <select className="acn-input" aria-label="Quem recebe" value={empresa} onChange={e => setEmpresa(e.target.value)}>
          {OPCOES_DO_FILTRO_DE_EMPRESA.map(o => <option key={o.id} value={o.id}>{o.id === TODAS_AS_EMPRESAS ? 'Todas as empresas' : o.rotulo}</option>)}
        </select>
      </BarraVn>
    )} faixas={<>
      {lida?.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível ler as contas a receber ({lida.erro}).</Faixa>}
      {aviso && aviso.texto && <Faixa tom={aviso.tom}>{aviso.texto}</Faixa>}
      {locacao.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível ler as cobranças da locação ({locacao.erro}): o detalhe delas e o aviso de "conferir" não aparecem.</Faixa>}
      {aConferir.length > 0 && <div className="acn-cap-espera" data-teste="locacao-conferir"><Faixa tom="erro">Locação: o registro mudou depois da cobrança. Confira {aConferir.map(t => <React.Fragment key={t.id}> <button type="button" className="acn-cap-link" onClick={() => { setAviso(null); if (naLista) setAberto(t.id); else setNaJanela(t.id); }}>{t.numero}</button></React.Fragment>)}.</Faixa></div>}
      {semCobrar.some(p => p.sem_preco.length) && <div className="acn-cap-espera" data-teste="locacao-sem-preco"><Faixa tom="erro">Locação sem preço, não cobrada: {semCobrar.filter(p => p.sem_preco.length).map(p => frasePendencia(p, p.sem_preco)).join('; ')}. Informado o preço no contrato, a cobrança sai na próxima rodada do dia 1.</Faixa></div>}
      {semCobrar.some(p => p.a_gerar.length) && <div className="acn-cap-espera" data-teste="locacao-a-gerar"><Faixa tom="atencao">Locação a cobrar na próxima rodada do dia 1: {semCobrar.filter(p => p.a_gerar.length).map(p => frasePendencia(p, p.a_gerar)).join('; ')}.</Faixa></div>}
      {fechamentos.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível conferir os meses fechados: a marca de mês fechado não aparece (a trava continua valendo ao gravar).</Faixa>}
      {!semLeitura && resumo.semAceite > 0 && <div className="acn-cap-espera">
        <Faixa tom="erro" acao={<Botao pequeno onClick={() => setMostrar('semaceite')}>Ver as sem aceite</Botao>}>{resumo.semAceite} conta(s) de órgão público sem aceite há mais de {DIAS_SEM_ACEITE} dias. Cobre o aceite e anote o dia na conta.</Faixa>
      </div>}
      {lido && lido.sem_xml.total > 0 && <div className="acn-cap-espera">
        <Faixa tom="atencao" acao={<Botao pequeno onClick={() => setJanela('semxml')}>Ver quais</Botao>}>{lido.sem_xml.total} nota(s) informada(s) nas OPs ainda não têm o XML guardado: enquanto isso não há conta a receber delas.</Faixa>
      </div>}
      {naLista && muitas}
    </>}>
      {naLista ? (
        <ListaDetalhe<ContaReceber> itens={itensDaLista} chave={t => t.id} escolhido={aberto} onEscolher={id => { setAviso(null); setAberto(id); }} rotulo="lista de contas" avisoFora={lida?.erro ? null : undefined}
          grupos={GRUPOS_DAS_CONTAS} grupoDe={t => (t === abertaFora ? 'fora' : grupoDaConta(t, hoje))} linha={linhaDaConta}
          ferramentas={<>
            {!semLeitura && <div className="acn-cap-total"><span data-total-da-lista="1">{totalDaLista} · <strong className="acn-num">{formatarReais(somaDaLista)}</strong></span></div>}
            <SobreFis><div className="acn-cap">{numeros}{porEmpresa}{explicacao}</div></SobreFis>
          </>}
          aviso={!filtradas.length && <div className="acn-empty">{vazio}</div>}
          detalhe={t => ficha(todos.find(x => x.id === t.id) ?? t, false)}
          semEscolha={<div className="acn-pcp-inicio acn-cap-inicio"><p>Escolha uma conta para ver quanto falta, onde ela está e o que fazer com ela.</p><div className="acn-cap">{numeros}{porEmpresa}{explicacao}</div></div>} />
      ) : (
        <div className="acn-cap">
          {explicacao}
          {numeros}
          {porEmpresa}
          {muitas}
          <div className="acn-rolagem">
            <table className="acn-tabela acn-densa acn-cap-tabela">
              <thead><tr><th>Conta</th><th>Cliente</th><th>Nota</th><th>Empresa</th><th>Vencimento</th><th>Situação</th><th className="acn-dir">Falta receber</th><th>Ações</th></tr></thead>
              <tbody>
                {naTela.map(t => (
                  <tr key={t.id} data-conta={t.numero} className={t.situacao === 'cancelado' ? 'acn-cap-cancelado' : vencida(t, hoje) ? 'acn-cap-vencido' : undefined}>
                    <td className="acn-nowrap"><strong>{t.numero}</strong></td>
                    <td className="acn-fpro-desc">{t.cliente_nome}<div className="acn-fraco">{formatarDoc(t.cliente_doc)}{t.entre_empresas ? ' · entre as empresas do grupo' : ''}</div></td>
                    <td className="acn-nowrap">{textoDaNota(t)}{t.xml_guardado && aberta(t) ? <div><Selo familia="atencao" ponto={false}>XML guardado</Selo></div> : null}</td>
                    <td>{rotuloDaEmpresa(t.empresa)}</td>
                    <td className="acn-nowrap">{t.vencimento ? dataBR(t.vencimento) : '—'}</td>
                    <td><Selo familia={seloDaConta(t, hoje).familia} ponto={false}>{seloDaConta(t, hoje).texto}</Selo>{passoNoOrgao(t) ? <div className="acn-fraco">{passoNoOrgao(t)}</div> : null}{chegouDepois(t) && <div><Selo familia="erro" ponto={false}>{SELO_CHEGOU_DEPOIS}</Selo></div>}{t.locacao?.conferir && <div><Selo familia="erro" ponto={false}>Conferir a locação</Selo></div>}{reservadaNoBordero(t) ? <div className="acn-fraco">No borderô {t.bordero}</div> : null}{t.onde !== 'carteira' ? <div className="acn-fraco">{t.onde === 'antecipado' ? apelidos[t.conta_id || ''] || 'banco' : textoDoOnde(t, apelidos)}</div> : null}</td>
                    <td className="acn-dir acn-num acn-nowrap">{formatarReais(saldoEmCentavos(t))}{temParcial(t) ? <div className="acn-fraco">de {reais(t.valor)}</div> : null}</td>
                    <td><div className="acn-fcad-acoes"><Botao pequeno variante={t.vencimento_a_confirmar && aberta(t) && !t.antes_do_inicio ? 'primario' : 'secundario'} onClick={() => { setAviso(null); setNaJanela(t.id); }}>Abrir…</Botao></div></td>
                  </tr>
                ))}
                {!filtradas.length && <tr><td colSpan={8} className="acn-centro acn-fraco">{vazio}</td></tr>}
              </tbody>
              {filtradas.length > 0 && <tfoot><tr className="acn-linha-total"><td colSpan={6}>{totalDaLista}</td><td className="acn-dir acn-num acn-nowrap">{formatarReais(somaDaLista)}</td><td /></tr></tfoot>}
            </table>
          </div>
        </div>
      )}
    </AbaFis>
      {contaNaJanela && ficha(contaNaJanela, true)}
      {bordero && <BorderosTela passo={bordero} titulos={todos} contas={contas} apelidos={apelidos} hoje={hoje} currentUser={currentUser} onPasso={setBordero} onMudou={mudouNoBordero} />}
      {janela === 'lancar' && <JanelaDeLancar currentUser={currentUser} onClose={() => setJanela(null)} onGravou={mudou} />}
      {janela === 'prazos' && !prazoEmEdicao && <JanelaDosPrazos prazos={lido?.prazos ?? []} medias={lido?.medias ?? []} onClose={() => setJanela(null)} onEditar={l => setPrazoEmEdicao({ documento: l?.documento ?? '', cliente_nome: l?.cliente_nome ?? '', prazo: l?.prazo ?? null })} />}
      {prazoEmEdicao && <JanelaDoPrazo inicial={prazoEmEdicao} currentUser={currentUser} onClose={() => setPrazoEmEdicao(null)} onGravou={mudou} />}
      {janela === 'semxml' && lido && <JanelaSemXml lido={lido} onClose={() => setJanela(null)} />}
      {janela === 'focco' && <JanelaDaCargaDoFocco tipo="receber" currentUser={currentUser} onClose={() => setJanela(null)} onFeito={() => { void carregar(); }} />}
  </>);
}
