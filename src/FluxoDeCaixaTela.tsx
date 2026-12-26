// A aba "Fluxo de caixa" do Financeiro (R4, 24/12/2026; plano local MODULO_FISCAL/PLANO_CONTAS_A_RECEBER.md; decisões do Matheus Spinelli no mesmo dia).
// Junta, dia a dia, o que está lançado (a pagar, a receber, faturas de cartão, notas de licitação) com o que é previsto (pedidos sem nota, contas fixas, vendas sem nota,
// notas sem XML e empenhos), a partir do saldo de partida das contas. A conta a pagar vencida sai hoje; o resto que venceu, ou a venda que passou da entrega, fica fora do saldo.
// 26/12/2026 (visual novo, etapa 20): Lista (o período, as vencidas ou o grupo fora do saldo, com os lançamentos ao lado) ou Tabela, como era.
// Só o Financeiro com "Ver valores" e o Admin. Regras em FluxoDeCaixa.ts, leitura e gravação em FluxoDeCaixaDados.ts. Nada aqui muda conta nenhuma: só o saldo informado e o prazo padrão.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { mdiRefresh, mdiDownload, mdiBankOutline, mdiOpenInNew } from '@mdi/js';
import { Botao, Faixa, Selo, hojeISO, type Tom } from './Interface';
import { CampoMoeda } from './CampoMoeda';
import { Janela } from './JanelaDoReceber';
import { baixarPlanilha } from './ExportarPlanilha';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { abrirComoLink } from './EnderecoDoNavegador';
import { montarEnderecoComFiltros, montarEnderecoDaAba, montarEnderecoDoRegistroDaTela } from './Rotas';
import { abrirTituloNasContas } from './ContasAPagarEndereco';
import { abrirOpPeloEndereco } from './OpNoEndereco';
import { OPCOES_DO_FILTRO_DE_EMPRESA, TODAS_AS_EMPRESAS, filtroDeEmpresaValido, rotuloDaEmpresa, CODIGOS_DE_EMPRESA, type FiltroDeEmpresa } from './Empresas';
import { dataBR, formatarReais } from './ContasAPagar';
import {
  ROTULO_DA_FONTE, ROTULO_DO_FORA, VISOES, custoDasAntecipacoes, diasEntre, erroDoPrazoPadrao, erroDoSaldo, gruposFora, horizonte, periodos, primeiroDiaNegativo, saldoDePartida,
  somarDias, tabelaDoFluxo, visaoValida, vistaDaEmpresa, type Atalho, type GrupoFora, type LinhaDoPeriodo, type Movimento, type Visao,
} from './FluxoDeCaixa';
import { gravarFolha, gravarPrazoPadrao, gravarSaldo, montarFluxo, type FluxoMontado } from './FluxoDeCaixaDados';
import type { UsuarioLogado } from './UsuarioLogado';
import { BarraVn, DadosVn, ParteVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import type { GrupoVn } from './VisualNovoRegras';
import { useListaOuTabela } from './VisualNovoUso';
import { AbaFis, SobreFis, VisoesFis } from './FiscalPecasVn';
import './fiscal.css';
import './contasapagar.css';
import './visual-novo-financeiro.css';

const reais = (c: number | null) => (c == null ? '—' : formatarReais(c));
const comSinal = (c: number) => (c === 0 ? '—' : formatarReais(c));
const abrirAtalho = (a: Atalho) => {
  if (a.tipo === 'titulo') return abrirTituloNasContas(a.numero);
  if (a.tipo === 'op') return abrirOpPeloEndereco(a.opl);
  if (a.tipo === 'contrato') return abrirComoLink(montarEnderecoDoRegistroDaTela('licitacoes', 'contrato', a.id));
  if (a.tipo === 'previsao') return abrirComoLink(montarEnderecoComFiltros(montarEnderecoDaAba('financeiro', ['contas_a_pagar']), { visao: 'previsao' }));
  if (a.tipo === 'fixas') return abrirComoLink(montarEnderecoDaAba('financeiro', ['contas_a_pagar']));
  return abrirComoLink(montarEnderecoDaAba('financeiro', [a.tipo === 'receber' ? 'contas_a_receber' : 'cartoes']));
};

function TabelaDosMovimentos({ movimentos, comMotivo, aoAbrir }: { movimentos: Movimento[]; comMotivo?: boolean; aoAbrir: (m: Movimento) => void }) {
  return (
    <div className="acn-rolagem">
      <table className="acn-tabela acn-densa acn-cap-tabela">
        <thead><tr><th>Data</th><th>Origem</th><th>Quem</th><th>Detalhe</th><th>Empresa</th><th className="acn-dir">Valor</th><th>Ações</th></tr></thead>
        <tbody>
          {movimentos.map(m => (
            <tr key={m.chave} data-mov={m.chave}>
              <td className="acn-nowrap">{m.dia ? dataBR(m.dia) : '—'}{m.vencidaEm ? <div className="acn-fx-neg">venceu {dataBR(m.vencidaEm)}</div> : null}</td>
              <td className="acn-nowrap">{ROTULO_DA_FONTE[m.fonte]}{m.certeza === 'previsto' ? <div><Selo familia="info" ponto={false}>previsto</Selo></div> : null}</td>
              <td className="acn-fpro-desc">{m.nome}{m.entreEmpresas ? <div className="acn-fraco">entre as empresas do grupo</div> : null}</td>
              <td className="acn-fpro-desc">{m.detalhe}{comMotivo && m.fora ? <div className="acn-fx-motivo">{ROTULO_DO_FORA[m.fora]}</div> : null}</td>
              <td>{m.empresa ? rotuloDaEmpresa(m.empresa) : <span className="acn-fx-neg">sem empresa</span>}</td>
              <td className={'acn-dir acn-num acn-nowrap' + (m.centavos > 0 ? ' acn-fx-pos' : '')}>{m.centavos === 0 ? 'sem valor' : formatarReais(m.centavos)}</td>
              <td>{m.abrir ? <Botao pequeno variante="discreto" icone={mdiOpenInNew} title="Abrir" aria-label={`Abrir ${m.nome}`} onClick={() => aoAbrir(m)} /> : null}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Os mesmos lançamentos ao lado da Lista, um embaixo do outro. */
function LancamentosDoFluxo({ movimentos, comMotivo, aoAbrir }: { movimentos: Movimento[]; comMotivo?: boolean; aoAbrir: (m: Movimento) => void }) {
  if (!movimentos.length) return <div className="acn-ajuda">Nenhum lançamento.</div>;
  return (
    <ul className="acn-flx-lista">
      {movimentos.map(m => (
        <li key={m.chave} data-mov={m.chave}>
          <div className="acn-flx-quem">
            <b>{m.nome}</b>
            <span>{m.detalhe}</span>
            <span className="acn-flx-sub">
              {m.dia ? dataBR(m.dia) : 'sem data'} · {ROTULO_DA_FONTE[m.fonte]} · {m.empresa ? rotuloDaEmpresa(m.empresa) : <em>sem empresa</em>}
              {m.entreEmpresas && ' · entre as empresas do grupo'}{m.vencidaEm && <> · <em>venceu {dataBR(m.vencidaEm)}</em></>}{comMotivo && m.fora && <> · <em>{ROTULO_DO_FORA[m.fora]}</em></>}
              {m.certeza === 'previsto' && <Selo familia="info" ponto={false}>previsto</Selo>}
            </span>
          </div>
          <strong className="acn-num acn-nowrap" data-entra={m.centavos > 0 ? '' : undefined}>{m.centavos === 0 ? 'sem valor' : formatarReais(m.centavos)}</strong>
          {m.abrir ? <Botao pequeno icone={mdiOpenInNew} title="Abrir" aria-label={`Abrir ${m.nome}`} onClick={() => aoAbrir(m)} /> : <span />}
        </li>
      ))}
    </ul>
  );
}

/** O que a Lista mostra: as contas a pagar que saem hoje por estarem vencidas, os períodos e os grupos do que ficou fora do saldo. */
type ItemDoFluxo = { id: string; tipo: 'vencidas' } | { id: string; tipo: 'periodo'; l: LinhaDoPeriodo } | { id: string; tipo: 'fora'; g: GrupoFora };
const GRUPOS_DO_FLUXO: GrupoVn[] = [{ id: 'vencidas', rotulo: 'Vencidas, saem hoje', tom: 'ruim' }, { id: 'periodo', rotulo: 'Períodos' }, { id: 'fora', rotulo: 'Fora do saldo', tom: 'atencao' }];
const LIMITE_DO_GRUPO = 300;

// ═══ Saldo de partida e prazo padrão ═══════════════════════════════════════════════════════
function JanelaDosSaldos({ montado, currentUser, onClose, onGravou }: { montado: FluxoMontado; currentUser: UsuarioLogado; onClose: () => void; onGravou: (texto: string) => void }) {
  const fluxo = montado.fluxo;
  const hoje = montado.hoje;
  const partida = useMemo(() => (fluxo ? saldoDePartida(fluxo, TODAS_AS_EMPRESAS) : null), [fluxo]);
  const [dia, setDia] = useState(hoje);
  const [valores, setValores] = useState<Record<string, { saldo: string; negativo: boolean }>>({});
  const [prazo, setPrazo] = useState(String(fluxo?.prazoPadrao ?? ''));
  const folha = montado.folha?.pode ? montado.folha : null;
  const [diaDaFolha, setDiaDaFolha] = useState(String(folha?.diaUtil ?? ''));
  const [encargos, setEncargos] = useState(folha?.encargos == null ? '' : String(folha.encargos));
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const de = (id: string) => valores[id] || { saldo: '', negativo: false };
  const salvarSaldo = async (contaId: string, apelido: string) => {
    if (ocupado) return;
    const v = de(contaId);
    const e = erroDoSaldo(contaId, dia, v.saldo, hoje);
    if (e) { setErro(`${apelido}: ${e}`); return; }
    setErro(''); setOcupado(true);
    const saldo = v.negativo ? String(-Math.abs(Number(v.saldo))) : v.saldo;
    const r = await gravarSaldo({ conta_id: contaId, dia, saldo, observacao: '' }, currentUser);
    setOcupado(false);
    if (r.erro) { setErro(`${apelido}: ${r.erro}`); return; }
    setValores(x => ({ ...x, [contaId]: { saldo: '', negativo: false } }));
    onGravou(`Saldo de ${apelido} em ${dataBR(dia)} registrado.`);
  };
  const salvarPrazo = async () => {
    if (ocupado) return;
    const e = erroDoPrazoPadrao(prazo);
    if (e) { setErro(e); return; }
    setErro(''); setOcupado(true);
    const r = await gravarPrazoPadrao(prazo.trim(), currentUser);
    setOcupado(false);
    if (r.erro) { setErro(r.erro); return; }
    onGravou(`Prazo padrão: ${prazo.trim()} dias.`);
  };
  const semSaldos = fluxo?.verSaldos === false;
  const salvarFolha = async () => {
    if (ocupado) return;
    setErro(''); setOcupado(true);
    const r = await gravarFolha({ dia_util: diaDaFolha.trim(), encargos_pct: encargos.trim().replace(',', '.') }, currentUser);
    setOcupado(false);
    if (r.erro) { setErro(r.erro); return; }
    onGravou('Pagamento da folha ajustado.');
  };
  return (
    <Janela titulo={semSaldos ? 'Prazo das vendas' : 'Saldo das contas e prazo das vendas'} onClose={onClose} larga rodape={<Botao onClick={onClose}>Fechar</Botao>}>
      {!fluxo && <Faixa tom="erro">Não foi possível ler as contas. Feche e clique em Atualizar.</Faixa>}
      {erro && <Faixa tom="erro">{erro}</Faixa>}
      {fluxo && (
        <>
          {semSaldos && <div className="acn-ajuda">O saldo dos bancos é de quem tem "Ver saldos e extratos". Aqui você ajusta só o prazo das vendas.</div>}
          {!semSaldos && <>
          <div className="acn-ajuda">Informe o saldo que o banco mostra e o dia dele. Ao saldo somam-se os pagamentos e recebimentos registrados no sistema depois desse dia. Se o extrato importado na Conciliação for mais novo, vale o do extrato.</div>
          <div className="acn-fcad-campo acn-fx-dia"><label className="acn-label" htmlFor="fx-dia">Dia do saldo</label>
            <input id="fx-dia" className="acn-input" type="date" max={hoje} value={dia} onChange={e => setDia(e.target.value)} /></div>
          {!fluxo.contas.filter(c => c.ativo).length && <Faixa tom="erro">Nenhuma conta bancária ativa (Financeiro › Conciliação bancária › Contas bancárias).</Faixa>}
          {fluxo.contas.filter(c => c.ativo).map(c => {
            const atual = partida?.contas.find(x => x.conta.id === c.id);
            const v = de(c.id);
            return (
              <div key={c.id} className="acn-fx-conta" data-conta-do-banco={c.apelido}>
                <div className="acn-fx-conta-nome"><strong>{c.apelido}</strong> <span className="acn-fraco">{rotuloDaEmpresa(c.empresa)}</span>
                  <div className="acn-fraco">{atual ? `hoje: ${formatarReais(atual.centavos)} (${atual.origem === 'extrato' ? 'extrato' : 'informado'} em ${dataBR(atual.dia)}${atual.por ? ` por ${atual.por}` : ''})` : 'sem saldo informado'}</div></div>
                <CampoMoeda className="acn-input" aria-label={`Saldo de ${c.apelido}`} value={v.saldo} onChange={valor => setValores(x => ({ ...x, [c.id]: { ...de(c.id), saldo: valor } }))} />
                <label className="acn-fx-neg-caixa"><input type="checkbox" checked={v.negativo} onChange={e => setValores(x => ({ ...x, [c.id]: { ...de(c.id), negativo: e.target.checked } }))} /> negativo</label>
                <Botao pequeno data-acn-parte="1" onClick={() => salvarSaldo(c.id, c.apelido)} disabled={ocupado || v.saldo === ''}>Salvar saldo</Botao>
              </div>
            );
          })}
          <hr className="acn-fx-risco" />
          </>}
          <div className="acn-ajuda">Venda sem prazo cadastrado no cliente (Contas a receber › Prazos dos clientes): o recebimento é previsto quantos dias depois da nota ou da entrega?</div>
          <div className="acn-fx-conta">
            <div className="acn-fcad-campo"><label className="acn-label" htmlFor="fx-prazo">Prazo padrão (dias)</label>
              <input id="fx-prazo" className="acn-input" inputMode="numeric" value={prazo} onChange={e => setPrazo(e.target.value.replace(/\D/g, ''))} /></div>
            <Botao pequeno data-acn-parte="1" onClick={salvarPrazo} disabled={ocupado || prazo === String(fluxo.prazoPadrao)}>Salvar prazo</Botao>
          </div>
          {fluxo.prazoMudadoPor && <div className="acn-fraco">Último ajuste do prazo: {fluxo.prazoMudadoPor}.</div>}
          {folha && (
            <div data-folha-do-fluxo="1">
              <hr className="acn-fx-risco" />
              <div className="acn-ajuda">A folha (CLT) sai no dia útil abaixo de cada mês (segunda a sábado, sem feriado), somando salário, adicionais e benefícios da ficha. Sem os encargos informados, entra só a folha de salários.</div>
              <div className="acn-fx-conta">
                <div className="acn-fcad-campo"><label className="acn-label" htmlFor="fx-folha-dia">Dia útil do pagamento</label>
                  <input id="fx-folha-dia" className="acn-input" inputMode="numeric" value={diaDaFolha} onChange={e => setDiaDaFolha(e.target.value.replace(/\D/g, ''))} /></div>
                <div className="acn-fcad-campo"><label className="acn-label" htmlFor="fx-folha-enc">Encargos (%)</label>
                  <input id="fx-folha-enc" className="acn-input" inputMode="decimal" value={encargos} onChange={e => setEncargos(e.target.value.replace(/[^\d.,]/g, ''))} placeholder="em branco = só salários" /></div>
                <Botao pequeno data-acn-parte="1" onClick={salvarFolha} disabled={ocupado || !diaDaFolha}>Salvar folha</Botao>
              </div>
              {folha.mudadoPor && <div className="acn-fraco">Último ajuste: {folha.mudadoPor}.</div>}
            </div>
          )}
        </>
      )}
    </Janela>
  );
}

// ═══ A aba ═════════════════════════════════════════════════════════════════════════════════
export default function FluxoDeCaixaTela({ currentUser }: { currentUser: UsuarioLogado }) {
  const [montado, setMontado] = useState<FluxoMontado | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [visaoTxt, setVisao] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'fluxo_de_caixa', chave: 'ver', padrao: 'semana', validar: visaoValida });
  const [empresaTxt, setEmpresa] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'fluxo_de_caixa', chave: 'empresa', padrao: TODAS_AS_EMPRESAS, validar: v => filtroDeEmpresaValido(v) });
  const visao = visaoTxt as Visao;
  const empresa = empresaTxt as FiltroDeEmpresa;
  const [aberto, setAberto] = useState<LinhaDoPeriodo | null>(null);
  const [saldos, setSaldos] = useState(false);
  const [aviso, setAviso] = useState<{ tom: Tom; texto: string } | null>(null);
  const [modo, troca] = useListaOuTabela('financeiro', 'fluxo_de_caixa', 'modo');   // `ver` já é por dia, semana ou mês
  const naLista = modo === 'lista';
  const [escolhido, setEscolhido] = useState<string | null>(null);   // o que está ao lado da Lista

  const carregar = useCallback(async () => {
    setCarregando(true);
    setMontado(await montarFluxo(hojeISO()));
    setCarregando(false);
  }, []);
  useEffect(() => { void carregar(); }, [carregar]);

  const hoje = montado?.hoje || hojeISO();
  const fluxo = montado?.fluxo ?? null;
  const vista = useMemo(() => vistaDaEmpresa(montado?.movimentos ?? [], empresa), [montado, empresa]);
  const partida = useMemo(() => (fluxo ? saldoDePartida(fluxo, empresa) : null), [fluxo, empresa]);
  // sem as contas a pagar ou a receber o saldo projetado enganaria: não se mostra
  const saldoInicial = montado && !montado.semEssencial ? partida?.centavos ?? null : null;
  const tabela = useMemo(() => tabelaDoFluxo(vista.noSaldo, saldoInicial, periodos(visao, hoje)), [vista, saldoInicial, visao, hoje]);
  const ate = horizonte(hoje);
  const negativoLancado = useMemo(() => primeiroDiaNegativo(vista.noSaldo, saldoInicial, hoje, ate, false), [vista, saldoInicial, hoje, ate]);
  const negativoPrevisto = useMemo(() => primeiroDiaNegativo(vista.noSaldo, saldoInicial, hoje, ate, true), [vista, saldoInicial, hoje, ate]);
  const em30 = somarDias(hoje, 30);
  const soma30 = (ms: Movimento[], entrada: boolean) => ms.filter(m => m.dia && m.dia >= hoje && m.dia <= em30 && (entrada ? m.centavos > 0 : m.centavos < 0)).reduce((s, m) => s + m.centavos, 0);
  const grupos = useMemo(() => gruposFora(vista.fora), [vista]);
  const vencidas = useMemo(() => vista.noSaldo.filter(m => m.vencidaEm), [vista]);
  const totalVencidas = -vencidas.reduce((s, m) => s + m.centavos, 0) || 0;
  const verVencidas = () => (naLista ? setEscolhido('vencidas') : setAberto({ de: hoje, ate: hoje, rotulo: 'contas a pagar vencidas', movimentos: vencidas, entradasLancadas: 0, entradasPrevistas: 0, saidasLancadas: -totalVencidas, saidasPrevistas: 0, saldoLancado: null, saldoComPrevistas: null }));
  const custo = useMemo(() => custoDasAntecipacoes(montado?.contasAReceber ?? [], hoje, empresa), [montado, hoje, empresa]);
  const porEmpresa = useMemo(() => (montado && empresa === TODAS_AS_EMPRESAS ? CODIGOS_DE_EMPRESA.map(codigo => {
    const v = vistaDaEmpresa(montado.movimentos, codigo);
    return { codigo, saldo: fluxo ? saldoDePartida(fluxo, codigo).centavos : null, entradas: soma30(v.noSaldo, true), saidas: soma30(v.noSaldo, false) };
  }) : []), [montado, fluxo, empresa, hoje]);   // eslint-disable-line react-hooks/exhaustive-deps

  const velhos = partida?.contas.filter(c => c.velho) ?? [];
  const semSaldos = fluxo?.verSaldos === false;
  const foraQtd = vista.fora.filter(m => m.fora !== 'tem_op').length;

  const exportar = () => baixarPlanilha('Fluxo_de_caixa', [
    {
      nome: 'Períodos', colunas: [{ rotulo: 'Período', largura: 18 }, { rotulo: 'Entradas lançadas', formato: 'moeda' as const }, { rotulo: 'Entradas previstas', formato: 'moeda' as const },
        { rotulo: 'Saídas lançadas', formato: 'moeda' as const }, { rotulo: 'Saídas previstas', formato: 'moeda' as const }, { rotulo: 'Saldo só com o lançado', formato: 'moeda' as const }, { rotulo: 'Saldo com o previsto', formato: 'moeda' as const }],
      linhas: tabela.linhas.map(l => [l.rotulo, l.entradasLancadas / 100, l.entradasPrevistas / 100, l.saidasLancadas / 100, l.saidasPrevistas / 100,
        l.saldoLancado == null ? '' : l.saldoLancado / 100, l.saldoComPrevistas == null ? '' : l.saldoComPrevistas / 100]),
    },
    {
      nome: 'Lançamentos', colunas: [{ rotulo: 'Data', largura: 12 }, { rotulo: 'Origem', largura: 20 }, { rotulo: 'Lançado ou previsto' }, { rotulo: 'Quem', largura: 34 }, { rotulo: 'Detalhe', largura: 60 },
        { rotulo: 'Empresa' }, { rotulo: 'Valor', formato: 'moeda' as const }, { rotulo: 'Fora do saldo', largura: 28 }],
      linhas: [...vista.noSaldo, ...vista.fora].sort((a, b) => String(a.dia || '9999').localeCompare(String(b.dia || '9999'))).map(m => [m.dia ? dataBR(m.dia) : '', ROTULO_DA_FONTE[m.fonte], m.certeza === 'lancado' ? 'Lançado' : 'Previsto',
        m.nome, m.vencidaEm ? `${m.detalhe} · venceu em ${dataBR(m.vencidaEm)}` : m.detalhe, m.empresa ? rotuloDaEmpresa(m.empresa) : '', m.centavos / 100, m.fora ? ROTULO_DO_FORA[m.fora] : '']),
    },
  ]);

  const irParaFora = () => { if (naLista) { if (grupos.length) setEscolhido(`f:${grupos[0].fora}`); } else document.querySelector('[data-fora-do-saldo]')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const mudarVisao = (v: string) => { setEscolhido(e => (e?.startsWith('p:') ? null : e)); setVisao(v); };
  const abrirDaLista = (m: Movimento) => { setAberto(null); if (m.abrir) abrirAtalho(m.abrir); };
  const classeSaldo = (c: number | null) => 'acn-dir acn-num acn-nowrap' + (c != null && c < 0 ? ' acn-fx-neg' : '');

  // ── o que a Lista e a Tabela mostram igual
  const explicacao = (
    <details className="acn-cap-como">
        <summary>Como funciona</summary>
        <div className="acn-ajuda">Quem tem também a aba RH vê a <strong>folha (CLT)</strong> prevista, só o total por empresa. O saldo começa no que o banco mostra (informado por você ou o do extrato, o mais novo). Entram o <strong>lançado</strong> (contas a pagar e a receber, faturas de cartão, notas de licitação) e o <strong>previsto</strong> (pedidos de compra sem nota, contas fixas dos meses seguintes, vendas sem nota, notas sem XML e empenhos). A <strong>conta a pagar vencida</strong> (e a fatura de cartão) sai <strong>hoje</strong>. O que é a receber e venceu, ou a venda cuja entrega já passou, fica em <strong>Fora do saldo</strong>: baixe, remarque ou corrija a data para entrar na conta.</div>
      </details>
  );
  const numeros = montado && (<>
    <div className="acn-cap-numeros">
            <button type="button" className="acn-kpi clicavel" data-kpi="saldo" onClick={() => setSaldos(true)} disabled={!fluxo || semSaldos}>
              <span className="rot">Saldo de hoje</span><span className={'val acn-num' + (saldoInicial != null && saldoInicial < 0 ? ' acn-fx-neg' : '')}>{reais(saldoInicial)}</span>
              <span className="sub">{semSaldos ? 'sem permissão' : partida?.contas.length ? `${partida.contas.length} conta(s)` : 'informe o saldo'}</span>
            </button>
            <div className="acn-kpi" data-kpi="entradas"><span className="rot"><i data-acn-familia="ok" />Entradas em 30 dias</span><span className="val acn-num">{reais(soma30(vista.noSaldo, true))}</span><span className="sub">lançadas e previstas</span></div>
            <div className="acn-kpi" data-kpi="saidas"><span className="rot"><i data-acn-familia="atencao" />Saídas em 30 dias</span><span className="val acn-num">{reais(-soma30(vista.noSaldo, false) || 0)}</span><span className="sub">lançadas e previstas</span></div>
            <button type="button" className={'acn-kpi clicavel' + (foraQtd ? ' acn-cap-alerta' : '')} data-kpi="fora" onClick={irParaFora}>
              <span className="rot"><i data-acn-familia={foraQtd ? 'erro' : 'ok'} />Fora do saldo</span><span className="val acn-num">{foraQtd}</span><span className="sub">o que não entra na conta</span>
            </button>
            <div className="acn-kpi" data-kpi="antecipacao"><span className="rot"><i data-acn-familia="info" />Custo das antecipações</span><span className="val acn-num">{reais(custo.mes)}</span><span className="sub">no mês ({reais(custo.ano)} em 12 meses)</span></div>
          </div>
    <div className="acn-cap-rodape">
            <div className="acn-cap-empresas" data-total-por-empresa="1">
              {porEmpresa.length > 0 && porEmpresa.map(e => <span key={e.codigo}><strong>{rotuloDaEmpresa(e.codigo)}</strong> saldo {reais(e.saldo)} · em 30 dias entra {reais(e.entradas)} e sai {reais(-e.saidas)}</span>)}
              {empresa === TODAS_AS_EMPRESAS && vista.entreEmpresas.length > 0 && <span className="acn-fraco">o que é entre ACN e DETECH ({vista.entreEmpresas.length}) fica fora do somado</span>}
              {partida?.contas.map(c => <span key={c.conta.id} className="acn-fraco">{c.conta.apelido}: {formatarReais(c.centavos)} ({c.origem === 'extrato' ? 'extrato' : 'informado'} em {dataBR(c.dia)}{c.depois ? `, ${c.depois > 0 ? '+' : ''}${formatarReais(c.depois)} depois` : ''})</span>)}
            </div>
          </div>
  </>);
  const depois = tabela.depois.qtd > 0 && <div className="acn-ajuda">Depois de {dataBR(tabela.linhas[tabela.linhas.length - 1]?.ate || hoje)}: entram {reais(tabela.depois.entradas)} e saem {reais(-tabela.depois.saidas)} ({tabela.depois.qtd} lançamento(s); veja por mês).</div>;
  const itens: ItemDoFluxo[] = montado ? [
    ...(vencidas.length ? [{ id: 'vencidas', tipo: 'vencidas' as const }] : []),
    ...tabela.linhas.map(l => ({ id: 'p:' + l.de, tipo: 'periodo' as const, l })),
    ...grupos.map(g => ({ id: 'f:' + g.fora, tipo: 'fora' as const, g })),
  ] : [];
  // trocou a empresa ou releu e o grupo aberto deixou de existir: a ficha não pode ficar com os números de antes
  const sumiu = !!montado && !!escolhido && !itens.some(i => i.id === escolhido);
  useEffect(() => { if (sumiu) setEscolhido(null); }, [sumiu]);
  const linhaDaLista = (i: ItemDoFluxo) => {
    if (i.tipo === 'vencidas') return <ItemVn codigo="Contas a pagar vencidas" sub={`${vencidas.length} lançamento(s)`} extra={<span className="acn-cap-item"><strong className="acn-num">{formatarReais(totalVencidas)}</strong></span>} />;
    if (i.tipo === 'fora') return <ItemVn codigo={ROTULO_DO_FORA[i.g.fora]} sub={[`${i.g.movimentos.length} lançamento(s)`, i.g.entradas > 0 && `a receber ${reais(i.g.entradas)}`, i.g.saidas < 0 && `a pagar ${reais(-i.g.saidas)}`].filter(Boolean).join(' · ')} />;
    const l = i.l, negativo = l.saldoComPrevistas != null && l.saldoComPrevistas < 0;
    return <ItemVn codigo={l.rotulo} selo={negativo ? <Selo familia="erro" ponto={false}>Saldo negativo</Selo> : undefined}
      sub={l.movimentos.length ? `entra ${reais(l.entradasLancadas + l.entradasPrevistas)} · sai ${reais(-(l.saidasLancadas + l.saidasPrevistas) || 0)}` : 'nada entra nem sai'}
      extra={<span className="acn-cap-item"><strong className="acn-num">{reais(l.saldoComPrevistas)}</strong><span>com o previsto</span></span>} />;
  };
  const detalheDaLista = (i: ItemDoFluxo) => {
    if (i.tipo === 'vencidas') return (<div className="acn-cap-ficha acn-fin-corpo" data-detalhe="vencidas">
      <TituloVn sub="Saem hoje na conta, porque ainda precisam ser pagas. Dê baixa no que já foi pago.">Contas a pagar vencidas</TituloVn>
      <DadosVn dados={[{ rotulo: 'Total', valor: formatarReais(totalVencidas), tom: 'ruim' }, { rotulo: 'Contas', valor: vencidas.length }]} />
      <ParteVn titulo="Lançamentos"><LancamentosDoFluxo movimentos={vencidas} comMotivo aoAbrir={abrirDaLista} /></ParteVn>
    </div>);
    if (i.tipo === 'fora') return (<div className="acn-cap-ficha acn-fin-corpo" data-detalhe={i.g.fora}>
      <TituloVn sub="Não entra no saldo.">{ROTULO_DO_FORA[i.g.fora]}</TituloVn>
      <DadosVn dados={[{ rotulo: 'Lançamentos', valor: i.g.movimentos.length }, { rotulo: 'A receber', valor: reais(i.g.entradas) }, { rotulo: 'A pagar', valor: reais(-i.g.saidas || 0) }]} />
      <ParteVn titulo="Lançamentos"><LancamentosDoFluxo movimentos={i.g.movimentos.slice(0, LIMITE_DO_GRUPO)} aoAbrir={abrirDaLista} />
        {i.g.movimentos.length > LIMITE_DO_GRUPO && <div className="acn-ajuda">Mostrando {LIMITE_DO_GRUPO} de {i.g.movimentos.length}; a planilha leva todos.</div>}</ParteVn>
    </div>);
    const l = i.l, ruim = (c: number | null) => (c != null && c < 0 ? 'ruim' as const : undefined);
    return (<div className="acn-cap-ficha acn-fin-corpo" data-detalhe="periodo">
      <TituloVn sub={`${l.movimentos.length} lançamento(s)`}>{l.rotulo}</TituloVn>
      <DadosVn dados={[
        { rotulo: 'Entradas lançadas', valor: comSinal(l.entradasLancadas) }, { rotulo: 'Entradas previstas', valor: comSinal(l.entradasPrevistas) },
        { rotulo: 'Saídas lançadas', valor: comSinal(l.saidasLancadas) }, { rotulo: 'Saídas previstas', valor: comSinal(l.saidasPrevistas) },
        { rotulo: 'Saldo só com o lançado', valor: reais(l.saldoLancado), tom: ruim(l.saldoLancado) }, { rotulo: 'Saldo com o previsto', valor: reais(l.saldoComPrevistas), tom: ruim(l.saldoComPrevistas) },
      ]} />
      <ParteVn titulo="Lançamentos"><LancamentosDoFluxo movimentos={l.movimentos} comMotivo aoAbrir={abrirDaLista} /></ParteVn>
    </div>);
  };

  return (<>
    <AbaFis className="acn-cap-aba acn-flx" rola={!naLista} aberta={!!escolhido} visoes={(
      <div className="acn-cap-visoes">
        <VisoesFis rotulo="Ver" itens={VISOES.map(v => ({ id: v.id, rotulo: v.rotulo }))} ativo={visao} onChange={mudarVisao} />
        <div className="acn-cap-acoes acn-crc-acoes">
          <Botao pequeno icone={mdiRefresh} onClick={carregar} disabled={carregando}>Atualizar</Botao>
          <Botao pequeno icone={mdiDownload} onClick={exportar} disabled={carregando || !montado}>Baixar planilha</Botao>
          <Botao pequeno variante="primario" icone={mdiBankOutline} onClick={() => { setAviso(null); setSaldos(true); }} disabled={carregando || !fluxo}>{semSaldos ? 'Prazo das vendas' : 'Saldo das contas e prazo'}</Botao>
        </div>
      </div>
    )} barra={(
      <BarraVn direita={troca}>
        <select className="acn-input" aria-label="Empresa" value={empresa} onChange={e => setEmpresa(e.target.value)}>
          {OPCOES_DO_FILTRO_DE_EMPRESA.map(o => <option key={o.id} value={o.id}>{o.id === TODAS_AS_EMPRESAS ? 'Todas as empresas' : o.rotulo}</option>)}
        </select>
      </BarraVn>
    )} faixas={<>
      {montado && montado.naoLidos.length > 0 && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Os números estão INCOMPLETOS. Não foi possível ler: {montado.naoLidos.join('; ')}.</Faixa>
      )}
      {aviso && <Faixa tom={aviso.tom}>{aviso.texto}</Faixa>}
      <div className="acn-cap-espera acn-flx-avisos">
        {vencidas.length > 0 && <Faixa tom="erro" acao={<Botao pequeno onClick={verVencidas}>Ver quais</Botao>}>{formatarReais(totalVencidas)} em {vencidas.length} conta(s) a pagar já vencida(s) estão saindo <strong>hoje</strong>. Dê baixa no que já foi pago.</Faixa>}
        {negativoLancado && <Faixa tom="erro">Só com o que já está lançado, o saldo fica negativo em {dataBR(negativoLancado.dia)} ({formatarReais(negativoLancado.saldo)}).</Faixa>}
        {!negativoLancado && negativoPrevisto && <Faixa tom="erro">Com o previsto, o saldo fica negativo em {dataBR(negativoPrevisto.dia)} ({formatarReais(negativoPrevisto.saldo)}).</Faixa>}
        {semSaldos && <Faixa tom="info">O saldo dos bancos aparece só para quem tem "Ver saldos e extratos" (o Admin marca em Admin › Usuários). Aqui aparecem as entradas e as saídas.</Faixa>}
        {!semSaldos && partida && partida.faltando.length > 0 && (
          <Faixa tom="erro" acao={<Botao pequeno onClick={() => setSaldos(true)}>Informar</Botao>}>Sem saldo de partida: {partida.faltando.map(c => c.apelido).join(', ')}. {partida.contas.length ? 'O saldo mostrado não inclui essa(s) conta(s).' : 'Sem saldo, a tela mostra só as entradas e saídas.'}</Faixa>
        )}
        {montado?.folha?.pode && montado.folha.semSalario > 0 && <Faixa tom="erro">{montado.folha.semSalario} pessoa(s) CLT ativa(s) sem salário na ficha: a folha sai menor. Complete em RH › Colaboradores.</Faixa>}
        {velhos.length > 0 && <Faixa tom="erro" acao={<Botao pequeno onClick={() => setSaldos(true)}>Atualizar saldo</Botao>}>Saldo desatualizado: {velhos.map(c => `${c.conta.apelido} (${dataBR(c.dia)}, há ${diasEntre(c.dia, hoje)} dias)`).join(', ')}.</Faixa>}
      </div>
    </>}>
      {naLista ? (
        <ListaDetalhe<ItemDoFluxo> itens={itens} chave={i => i.id} escolhido={escolhido} onEscolher={setEscolhido} rotulo="lista de períodos" grupos={GRUPOS_DO_FLUXO} grupoDe={i => i.tipo} linha={linhaDaLista} detalhe={detalheDaLista}
          ferramentas={montado && <SobreFis><div className="acn-cap">{numeros}{explicacao}{depois}</div></SobreFis>}
          aviso={!montado && <div className="acn-empty">Montando o fluxo de caixa…</div>}
          semEscolha={<div className="acn-pcp-inicio acn-cap-inicio"><p>Escolha um período para ver o que entra, o que sai e como o saldo fica.</p><div className="acn-cap">{numeros}{explicacao}{depois}</div></div>} />
      ) : (
        <div className="acn-cap" data-fluxo-de-caixa="1">
          {explicacao}
          {!montado && <div className="acn-empty">Montando o fluxo de caixa…</div>}
          {montado && (<>
          {numeros}
          <div className="acn-rolagem">
            <table className="acn-tabela acn-densa acn-cap-tabela acn-fx-tabela">
              <thead><tr><th>Período</th><th className="acn-dir">Entradas lançadas</th><th className="acn-dir">Entradas previstas</th><th className="acn-dir">Saídas lançadas</th><th className="acn-dir">Saídas previstas</th><th className="acn-dir">Saldo só com o lançado</th><th className="acn-dir">Saldo com o previsto</th><th>Ações</th></tr></thead>
              <tbody>
                {tabela.linhas.map(l => (
                  <tr key={l.de} data-periodo={l.de} className={(l.saldoComPrevistas != null && l.saldoComPrevistas < 0) ? 'acn-cap-vencido' : undefined}>
                    <td className="acn-nowrap"><strong>{l.rotulo}</strong></td>
                    <td className="acn-dir acn-num acn-nowrap">{comSinal(l.entradasLancadas)}</td>
                    <td className="acn-dir acn-num acn-nowrap acn-fraco">{comSinal(l.entradasPrevistas)}</td>
                    <td className="acn-dir acn-num acn-nowrap">{comSinal(l.saidasLancadas)}</td>
                    <td className="acn-dir acn-num acn-nowrap acn-fraco">{comSinal(l.saidasPrevistas)}</td>
                    <td className={classeSaldo(l.saldoLancado)}>{reais(l.saldoLancado)}</td>
                    <td className={classeSaldo(l.saldoComPrevistas)}><strong>{reais(l.saldoComPrevistas)}</strong></td>
                    <td>{l.movimentos.length ? <Botao pequeno onClick={() => setAberto(l)}>Ver {l.movimentos.length}</Botao> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {depois}

          <div data-fora-do-saldo="1">
            <h3 className="acn-fx-titulo">Fora do saldo</h3>
            {!grupos.length && <div className="acn-ajuda">Nada fora do saldo.</div>}
            {grupos.map(g => (
              <details key={g.fora} className="acn-fx-grupo" data-grupo={g.fora}>
                <summary>
                  <span className={g.fora === 'tem_op' ? undefined : 'acn-fx-neg'}><strong>{ROTULO_DO_FORA[g.fora]}</strong></span> · {g.movimentos.length} lançamento(s)
                  {g.entradas > 0 && <> · a receber {reais(g.entradas)}</>}{g.saidas < 0 && <> · a pagar {reais(-g.saidas)}</>}
                </summary>
                <TabelaDosMovimentos movimentos={g.movimentos.slice(0, 300)} aoAbrir={abrirDaLista} />
                {g.movimentos.length > 300 && <div className="acn-ajuda">Mostrando 300 de {g.movimentos.length}; a planilha leva todos.</div>}
              </details>
            ))}
          </div>
          </>)}
        </div>
      )}
    </AbaFis>
      {aberto && (
        <Janela titulo={`Lançamentos de ${aberto.rotulo}`} onClose={() => setAberto(null)} larga rodape={<Botao onClick={() => setAberto(null)}>Fechar</Botao>}>
          <TabelaDosMovimentos movimentos={aberto.movimentos} comMotivo aoAbrir={abrirDaLista} />
        </Janela>
      )}
      {saldos && montado && <JanelaDosSaldos montado={montado} currentUser={currentUser} onClose={() => setSaldos(false)} onGravou={texto => { setAviso({ tom: 'ok', texto }); void carregar(); }} />}
  </>);
}
