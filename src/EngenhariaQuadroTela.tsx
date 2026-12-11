// O QUADRO DA ENGENHARIA (aba Engenharia › Quadro, 11/12/2026): tudo o que a Engenharia tem para fazer num lugar só, em três visões (Quadro, Agenda por pessoa e Lista), no molde de Serviços de
// terceiros. Pedido da Engenharia: "tem muita coisa atropelando os prazos já definidos; a ideia é visualizar para planejar melhor o tempo".
// Esta tela desenha e chama: as regras estão em EngenhariaQuadro.ts, a leitura em EngenhariaQuadroDados.ts e as gravações de arrastar em EngenhariaQuadroAcoes.ts.
// Abrir um item usa o endereço do próprio item (projeto e tarefa: `#/engenharia/projeto|tarefa/<código>`; demanda e OP abrem por cima de qualquer tela), nunca uma janela nova daqui.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { mdiAccountOutline, mdiCalendarOutline, mdiChevronLeft, mdiChevronRight, mdiMagnify, mdiOpenInNew, mdiRefresh } from '@mdi/js';
import Icone from './Icone';
import { Botao, Chips, Faixa, Selo, Tag, hojeISO } from './Interface';
import { ColaboradorSelect } from './ColaboradorSelect';
import { DEPTOS } from './RhDepartamentos';
import { intervaloVisivel } from './IntervaloVisivel';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { irParaEndereco } from './EnderecoDoNavegador';
import { montarEnderecoDoRegistroDaTela } from './Rotas';
import { abrirDemandaPeloEndereco } from './DemandaNoEndereco';
import { abrirOpPeloEndereco } from './OpNoEndereco';
import { ehGerenteDev, papeisExigidos } from './DesenvolvimentoModelo';
import { indiceDaEtapaAtiva, NOMES_DAS_ETAPAS } from './DesenvolvimentoQuadro';
import { DIAS_DA_SEMANA, janelaDaAgenda, andarNaAgenda, rotuloDaJanela, diaDeOutroMes } from './TerceirosAgenda';
import type { PeriodoDaAgenda } from './TerceirosAgenda';
import {
  COLUNAS_ENG, FOCOS_ENG, ROTULO_DO_TIPO, ROTULO_DA_ACAO, TIPOS_ENG, concluidaRecente, dataBR, diasEntre, itemPedeAcao, linhasDaAgenda, ordenarItens, passaNosFiltros, passoAte,
  pessoasDosItens, podeArrastarItem, resumoDoQuadro, selosDoItem, ITENS_NO_MESMO_DIA,
} from './EngenhariaQuadro';
import type { FiltrosEng, FocoEng, ItemEng, SituacaoEng, TipoEng } from './EngenhariaQuadro';
import { lerQuadroDaEngenharia } from './EngenhariaQuadroDados';
import { executarAcao, iniciarEtapaDoProjeto } from './EngenhariaQuadroAcoes';
import type { DemandaDev } from './DesenvolvimentoDominio';
import type { Opl } from './OpTipo';
import type { UsuarioLogado } from './UsuarioLogado';
import './terceiros.css';   // colunas, cartões e a Agenda reaproveitam as classes acn-terc-* (o mesmo desenho do quadro de Serviços de terceiros)
import './engenhariaquadro.css';

const VISOES = ['quadro', 'agenda', 'lista'] as const;
const TIPOS_VALIDOS = ['todos', 'projeto', 'tarefa', 'demanda', 'op'];
const FOCOS_VALIDOS = FOCOS_ENG.map(f => f.id as string);
const FAMILIA_DO_TIPO: Record<TipoEng, 'marca' | 'info' | 'neutro' | 'atencao'> = { projeto: 'marca', tarefa: 'info', demanda: 'neutro', op: 'atencao' };
const diaCurto = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const plural = (n: number, s: string, p: string) => `${n} ${n === 1 ? s : p}`;

type Props = {
  currentUser: UsuarioLogado;
  /** A OP só anda pela aba Análise: arrastar abre a janela de iniciar a análise ou a de liberar a BOM, que moram lá. */
  aoIniciarAnaliseOp?: (op: Opl) => void;
  aoLiberarBomOp?: (op: Opl) => void;
};

/** Abre o item pelo endereço dele. */
function abrirItem(it: ItemEng) {
  if (it.tipo === 'projeto') irParaEndereco(montarEnderecoDoRegistroDaTela('engenharia', 'projeto', it.id));
  else if (it.tipo === 'tarefa') irParaEndereco(montarEnderecoDoRegistroDaTela('engenharia', 'tarefa', it.id));
  else if (it.tipo === 'demanda') abrirDemandaPeloEndereco(it.id);
  else if (it.op) abrirOpPeloEndereco(it.op);
}

// ═══ o cartão ═════════════════════════════════════════════════════════════════════════════════════════════════════
function CartaoEng({ it, hoje, aoAbrir, aoComecar, aoTerminar }: { it: ItemEng; hoje: string; aoAbrir: (it: ItemEng) => void; aoComecar: (it: ItemEng) => void; aoTerminar: () => void }) {
  const selos = selosDoItem(it, hoje);
  const critico = selos.some(s => s.familia === 'erro');
  const arrasta = podeArrastarItem(it);
  return (
    <div className={'acn-terc-card acn-eq-card' + (arrasta ? ' arrastavel' : '') + (critico ? ' critico' : '')}
      data-item={it.chave} data-tipo={it.tipo} data-situacao={it.situacao} tabIndex={0} role="group" aria-label={`${ROTULO_DO_TIPO[it.tipo]}: ${it.titulo}`}
      draggable={arrasta}
      onDragStart={e => { e.dataTransfer.setData('text/plain', it.chave); e.dataTransfer.effectAllowed = 'move'; aoComecar(it); }}
      onDragEnd={aoTerminar}
      onClick={() => aoAbrir(it)}
      onKeyDown={e => { if (e.key === 'Enter' && e.target === e.currentTarget) aoAbrir(it); }}>
      <div className="acn-eq-card-topo">
        <Selo familia={FAMILIA_DO_TIPO[it.tipo]} ponto={false}>{ROTULO_DO_TIPO[it.tipo]}</Selo>
        {it.op && it.tipo !== 'op' && <Tag title="OP ligada">OP {it.op}</Tag>}
      </div>
      <strong className="acn-eq-titulo" title={it.titulo}>{it.titulo}</strong>
      {it.detalhe && <span className="acn-eq-detalhe">{it.detalhe}</span>}
      {it.porQuePausada && <span className="acn-eq-pausa">{it.porQuePausada}</span>}
      <div className="acn-terc-card-meta">
        {(it.responsavel || it.situacao !== 'concluida') && <span title="Responsável"><Icone path={mdiAccountOutline} size={13} />{it.responsavel || 'Sem responsável'}</span>}
        {it.prazo && <span title={it.rotuloDoPrazo}><Icone path={mdiCalendarOutline} size={13} />{it.rotuloDoPrazo === 'Prazo' ? '' : it.rotuloDoPrazo + ' '}{dataBR(it.prazo)}</span>}
      </div>
      {selos.length > 0 && <div className="acn-terc-card-selos">{selos.map(s => <Selo key={s.chave} familia={s.familia} ponto={false} title={s.dica}>{s.texto}</Selo>)}</div>}
    </div>
  );
}

// ═══ janela: iniciar a etapa de um projeto (o que a etapa pede para começar: responsável, data prevista e, se a etapa exige, quem da Qualidade dá o parecer) ═══
function ModalIniciarEtapa({ it, currentUser, onClose, onIniciou }: { it: ItemEng; currentUser: UsuarioLogado; onClose: () => void; onIniciou: () => void }) {
  const d = it.bruto as DemandaDev;
  const idx = indiceDaEtapaAtiva(d);
  const etapa = (d.etapas || [])[idx];
  const [responsavel, setResponsavel] = useState<string>(etapa?.responsavel || currentUser?.nome || '');
  const [dataPrevista, setDataPrevista] = useState<string>(etapa?.data_prevista ? String(etapa.data_prevista).slice(0, 10) : '');
  const [qualidade, setQualidade] = useState<string>(etapa?.qualidade_nome || '');
  const [ocupado, setOcupado] = useState(false);
  const exigeQualidade = !!etapa && papeisExigidos(etapa.nome, d.tipo_desenvolvimento).includes('qualidade');
  const iniciar = async () => {
    if (ocupado) return;
    setOcupado(true);
    const r = await iniciarEtapaDoProjeto(it, { idx, responsavel, data_prevista: dataPrevista, qualidade_nome: qualidade }, currentUser);
    setOcupado(false);
    if (r.gravou) onIniciou();
  };
  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-box acn-eq-modal" role="dialog" aria-label="Iniciar a etapa">
        <div className="modal-title">Iniciar a etapa {idx + 1}. {NOMES_DAS_ETAPAS[idx] || etapa?.nome} — {it.titulo}</div>
        <div className="acn-eq-modal-campos">
          <label className="acn-terc-campo">
            <span className="acn-label">Responsável *</span>
            <ColaboradorSelect departamentos={DEPTOS.engenharia} value={responsavel} onChange={setResponsavel} incluirUsuariosDaAba="engenharia" placeholder="Selecione o responsável" />
          </label>
          <label className="acn-terc-campo">
            <span className="acn-label">Data prevista</span>
            <input type="date" className="acn-input" value={dataPrevista} onChange={e => setDataPrevista(e.target.value)} />
          </label>
          {exigeQualidade && (
            <label className="acn-terc-campo">
              <span className="acn-label">Pessoa da Qualidade (dá o parecer) *</span>
              <ColaboradorSelect value={qualidade} onChange={setQualidade} placeholder="Selecione quem dá o parecer" />
            </label>
          )}
        </div>
        <p className="acn-terc-dica">Os entregáveis e a porta de decisão da etapa continuam dentro do projeto. A data prevista é a que o quadro e a Agenda mostram.</p>
        <div className="acn-eq-modal-botoes">
          <Botao variante="primario" disabled={ocupado || !responsavel.trim() || (exigeQualidade && !qualidade.trim())} onClick={iniciar}>{ocupado ? 'Iniciando…' : 'Iniciar a etapa'}</Botao>
          <Botao onClick={onClose}>Cancelar</Botao>
        </div>
      </div>
    </div>
  );
}

// ═══ a Agenda por pessoa ══════════════════════════════════════════════════════════════════════════════════════════
function AgendaEng({ itens, hoje, aoAbrir }: { itens: ItemEng[]; hoje: string; aoAbrir: (it: ItemEng) => void }) {
  const [periodo, setPeriodo] = useState<PeriodoDaAgenda>('semana');
  const [ancora, setAncora] = useState(hoje);
  const janela = useMemo(() => janelaDaAgenda(ancora, periodo), [ancora, periodo]);
  const dias = periodo === 'semana' ? janela.dias : janela.dias;
  const linhas = useMemo(() => linhasDaAgenda(itens, dias, hoje), [itens, dias, hoje]);
  const naJanela = linhas.reduce((s, l) => s + l.naJanela, 0);
  const sobrecargas = linhas.filter(l => l.sobrecarga);
  const marca = (d: string) => `${d === hoje ? ' hoje' : ''}${d < hoje ? ' passado' : ''}${[5, 6].includes(janela.dias.indexOf(d) % 7) ? ' fds' : ''}`;
  const chip = (it: ItemEng) => {
    const dica = `${ROTULO_DO_TIPO[it.tipo]} · ${it.titulo}${it.detalhe ? ' · ' + it.detalhe : ''}`;
    return (
      <div key={it.chave} className={`acn-terc-visita acn-eq-visita t-${it.tipo}${itemPedeAcao(it, hoje) ? ' atrasada' : ''}${it.situacao === 'pausada' ? ' pausada' : ''}`}
        role="button" tabIndex={0} title={dica} aria-label={dica} data-item={it.chave}
        onClick={() => aoAbrir(it)} onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); aoAbrir(it); } }}>
        <span className="acn-terc-visita-topo"><em>{ROTULO_DO_TIPO[it.tipo]}</em>{it.titulo}</span>
      </div>
    );
  };
  // no mês não há linha por pessoa: cada dia mostra quem tem prazo nele
  const porDiaDoMes = useMemo(() => {
    const m = new Map<string, ItemEng[]>();
    for (const l of linhas) for (const [d, lista] of l.porDia) m.set(d, [...(m.get(d) || []), ...lista]);
    return m;
  }, [linhas]);
  return (
    <div className="acn-terc-agenda acn-eq-agenda">
      <div className="acn-terc-ag-barra">
        <div className="acn-terc-ag-nav">
          <Botao pequeno icone={mdiChevronLeft} onClick={() => setAncora(andarNaAgenda(ancora, periodo, -1))}>{periodo === 'semana' ? 'Semana anterior' : 'Mês anterior'}</Botao>
          <Botao pequeno onClick={() => setAncora(hoje)}>{periodo === 'semana' ? 'Esta semana' : 'Este mês'}</Botao>
          <Botao pequeno icone={mdiChevronRight} onClick={() => setAncora(andarNaAgenda(ancora, periodo, 1))}>{periodo === 'semana' ? 'Próxima semana' : 'Próximo mês'}</Botao>
          <strong className="acn-terc-ag-periodo">{rotuloDaJanela(ancora, periodo)}</strong>
        </div>
        <div className="acn-terc-ag-escolhas">
          <Chips rotulo="Período" ativo={periodo} onChange={id => setPeriodo(id as PeriodoDaAgenda)} itens={[{ id: 'semana', rotulo: 'Semana' }, { id: 'mes', rotulo: 'Mês' }]} />
        </div>
      </div>
      {sobrecargas.length > 0 && (
        <Faixa tom="erro">
          <strong>Prazos atropelando:</strong> {sobrecargas.map(l => l.pessoa).join(', ')} {sobrecargas.length === 1 ? 'tem' : 'têm'} {ITENS_NO_MESMO_DIA} ou mais prazos no mesmo dia neste período.
        </Faixa>
      )}
      <p className="acn-terc-ag-resumo acn-ajuda">
        {naJanela === 0 ? 'Nenhum prazo neste período.' : `${plural(naJanela, 'prazo', 'prazos')} neste período.`} A Agenda mostra cada item aberto no dia do prazo dele; o que não tem prazo aparece só no Quadro e na Lista (e a linha da pessoa diz quantos são).
      </p>
      {periodo === 'semana' ? (
        <div className="acn-rolagem">
          <div className="acn-terc-ag-semana">
            <div className="acn-terc-ag-cab">
              <span className="acn-terc-ag-canto" />
              {janela.dias.map((d, i) => <span key={d} className={'acn-terc-ag-dia' + marca(d)}>{DIAS_DA_SEMANA[i]}<em>{diaCurto(d)}</em></span>)}
            </div>
            {linhas.map(l => (
              <div key={l.chave} className={'acn-terc-ag-linha' + (l.sobrecarga ? ' choque' : '')} data-linha={l.chave}>
                <div className="acn-terc-ag-rot">
                  <strong className={l.semResponsavel ? 'acn-terc-sem' : ''}>{l.pessoa}</strong>
                  <span className="acn-ajuda">{plural(l.abertos, 'aberto', 'abertos')}{l.semPrazo ? ` · ${l.semPrazo} sem prazo` : ''}</span>
                  {l.atrasados > 0 && <span className="acn-txt-erro">{plural(l.atrasados, 'atrasado', 'atrasados')}</span>}
                </div>
                {janela.dias.map((d, i) => {
                  const doDia = l.porDia.get(d) || [];
                  return (
                    <div key={d} data-dia={d} data-rotulo={`${DIAS_DA_SEMANA[i]} ${diaCurto(d)}`}
                      className={'acn-terc-ag-cel' + marca(d) + (doDia.length ? '' : ' vazia') + (doDia.length >= ITENS_NO_MESMO_DIA ? ' choque' : '')}>
                      {doDia.map(chip)}
                    </div>
                  );
                })}
              </div>
            ))}
            {linhas.length === 0 && <div className="acn-terc-ag-vazia">Nada aberto com os filtros escolhidos.</div>}
          </div>
        </div>
      ) : (
        <div className="acn-rolagem">
          <div className="acn-terc-ag-mes">
            <div className="acn-terc-ag-mes-cab">{DIAS_DA_SEMANA.map(d => <span key={d}>{d}</span>)}</div>
            <div className="acn-terc-ag-mes-grade">
              {janela.dias.map((d, i) => {
                const doDia = porDiaDoMes.get(d) || [];
                const aparecem = doDia.slice(0, 3);
                return (
                  <div key={d} data-dia={d} data-rotulo={`${DIAS_DA_SEMANA[i % 7]} ${diaCurto(d)}`}
                    className={'acn-terc-ag-mdia' + marca(d) + (diaDeOutroMes(d, janela.mes) ? ' outro' : '') + (doDia.length ? '' : ' vazia')}>
                    <span className="acn-terc-ag-mdia-num">{Number(d.slice(8))}</span>
                    {aparecem.map(chip)}
                    {doDia.length > aparecem.length && (
                      <Botao pequeno variante="discreto" className="acn-terc-ag-mais" onClick={() => { setAncora(d); setPeriodo('semana'); }} title="Abrir a semana deste dia">mais {doDia.length - aparecem.length}</Botao>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══ a tela ══════════════════════════════════════════════════════════════════════════════════════════════════════
export default function EngenhariaQuadroTela({ currentUser, aoIniciarAnaliseOp, aoLiberarBomOp }: Props) {
  const [visao, setVisao] = useFiltroNoEndereco({ tela: 'engenharia', aba: 'quadro', chave: 'visao', padrao: 'quadro', validar: v => (VISOES as readonly string[]).includes(v) });
  const [tipo, setTipo] = useFiltroNoEndereco({ tela: 'engenharia', aba: 'quadro', chave: 'tipo', padrao: 'todos', validar: v => TIPOS_VALIDOS.includes(v) });
  const [foco, setFoco] = useFiltroNoEndereco({ tela: 'engenharia', aba: 'quadro', chave: 'foco', padrao: 'todos', validar: v => FOCOS_VALIDOS.includes(v) });
  const [pessoa, setPessoa] = useFiltroNoEndereco({ tela: 'engenharia', aba: 'quadro', chave: 'pessoa', padrao: '' });
  const [busca, setBusca] = useState('');
  const [itens, setItens] = useState<ItemEng[]>([]);
  const [falhas, setFalhas] = useState<string[]>([]);
  const [soMinhas, setSoMinhas] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [lido, setLido] = useState(false);
  const [aviso, setAviso] = useState<{ tom: 'info' | 'erro' | 'ok'; texto: string } | null>(null);
  const [iniciandoEtapa, setIniciandoEtapa] = useState<ItemEng | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [hoje, setHoje] = useState(hojeISO());
  const arrastando = useRef<ItemEng | null>(null);
  const [soltarEm, setSoltarEm] = useState<string | null>(null);
  const seq = useRef(0);
  const gerente = ehGerenteDev(currentUser);

  const ler = useCallback(async () => {
    const minha = ++seq.current;
    setCarregando(true);
    const h = hojeISO();
    const r = await lerQuadroDaEngenharia(currentUser, h);
    if (minha !== seq.current) return;   // a resposta de uma leitura antiga não passa por cima da mais nova
    setHoje(h); setItens(r.itens); setFalhas(r.falhas); setSoMinhas(r.soAsMinhasTarefas); setCarregando(false); setLido(true);
  }, [currentUser]);
  useEffect(() => { ler(); const t = intervaloVisivel(() => ler(), 60000); return () => clearInterval(t); }, [ler]);

  const filtros: FiltrosEng = { tipo: tipo as FiltrosEng['tipo'], pessoa, foco: foco as FocoEng, busca };
  const visiveis = useMemo(() => itens.filter(i => passaNosFiltros(i, filtros, hoje)), [itens, tipo, pessoa, foco, busca, hoje]);   // eslint-disable-line react-hooks/exhaustive-deps
  const resumo = useMemo(() => resumoDoQuadro(itens.filter(i => passaNosFiltros(i, { ...filtros, foco: 'todos' }, hoje)), hoje), [itens, tipo, pessoa, busca, hoje]);   // eslint-disable-line react-hooks/exhaustive-deps
  const pessoas = useMemo(() => pessoasDosItens(itens), [itens]);

  const abrir = (it: ItemEng) => abrirItem(it);

  const soltar = async (it: ItemEng, destino: SituacaoEng) => {
    const passo = passoAte(it, destino, gerente);
    if (!passo) return;
    if (passo.tipo === 'abre') {
      setAviso({ tom: 'info', texto: passo.aviso });
      if (passo.janela === 'analise_op' && aoIniciarAnaliseOp) aoIniciarAnaliseOp(it.bruto as Opl);
      else if (passo.janela === 'liberar_bom' && aoLiberarBomOp) aoLiberarBomOp(it.bruto as Opl);
      else abrir(it);
      return;
    }
    if (passo.acao === 'iniciar_etapa') { setIniciandoEtapa(it); return; }
    if (ocupado) return;
    setOcupado(true); setAviso(null);
    const r = await executarAcao(it, passo.acao, currentUser);
    setOcupado(false);
    if (r.abrir) { setAviso({ tom: 'info', texto: `Abri “${it.titulo}”. ${r.abrir}` }); abrir(it); return; }
    if (r.erro) setAviso({ tom: 'erro', texto: r.erro });
    else if (r.gravou) setAviso({ tom: 'ok', texto: `Feito: ${ROTULO_DA_ACAO[passo.acao]} — “${it.titulo}”.` });
    if (r.gravou || r.erro) ler();
  };

  const soltarNaColuna = (e: React.DragEvent, col: SituacaoEng) => {
    e.preventDefault(); setSoltarEm(null);
    const it = arrastando.current; arrastando.current = null;
    if (it && it.situacao !== col) soltar(it, col);
  };

  const noQuadro = visiveis.filter(i => concluidaRecente(i, hoje));
  const naLista = ordenarItens(visiveis.filter(i => concluidaRecente(i, hoje)), hoje);

  return (
    <div className="acn-terc acn-eq">
      <div className="acn-eq-topo">
        <Chips rotulo="Visão" ativo={visao} onChange={id => setVisao(id)} itens={[{ id: 'quadro', rotulo: 'Quadro' }, { id: 'agenda', rotulo: 'Agenda por pessoa' }, { id: 'lista', rotulo: 'Lista' }]} />
        <Botao pequeno icone={mdiRefresh} disabled={carregando} onClick={() => ler()}>{carregando ? 'Lendo…' : 'Atualizar'}</Botao>
      </div>

      <div className="acn-eq-numeros" data-teste="numeros">
        {[
          { id: 'todos', rot: 'Abertos', n: resumo.abertos, fam: '' },
          { id: 'atrasados', rot: 'Atrasados ou vencem hoje', n: resumo.atrasados + resumo.hoje, fam: resumo.atrasados + resumo.hoje > 0 ? 'erro' : '' },
          { id: 'semana', rot: 'Vencem em 7 dias', n: resumo.semana, fam: resumo.semana > 0 ? 'atencao' : '' },
          { id: 'sem_prazo', rot: 'Sem prazo', n: resumo.semPrazo, fam: '' },
        ].map(c => (
          <button key={c.id} type="button" className={'acn-eq-num' + (c.fam ? ' ' + c.fam : '') + (foco === c.id ? ' ativo' : '')} aria-pressed={foco === c.id}
            onClick={() => setFoco(foco === c.id ? 'todos' : c.id)} data-foco={c.id}>
            <strong>{lido ? c.n : '—'}</strong><span>{c.rot}</span>
          </button>
        ))}
      </div>

      <div className="acn-terc-filtros">
        <div className="acn-cmp-busca-geral">
          <Icone path={mdiMagnify} size={14} />
          <input className="acn-input" type="search" value={busca} onChange={e => setBusca(e.target.value)} aria-label="Buscar no quadro da Engenharia" placeholder="Título, OP, responsável…" />
        </div>
        <select className="acn-input acn-select-mini" value={tipo} onChange={e => setTipo(e.target.value)} aria-label="Filtrar por tipo">
          <option value="todos">Todos os tipos</option>
          {TIPOS_ENG.map(t => <option key={t.id} value={t.id}>{t.plural}</option>)}
        </select>
        <select className="acn-input acn-select-mini" value={pessoa} onChange={e => setPessoa(e.target.value)} aria-label="Filtrar por responsável">
          <option value="">Responsável: todos</option>
          <option value="__sem__">Sem responsável</option>
          {pessoas.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        {foco !== 'todos' && <Botao pequeno variante="discreto" onClick={() => setFoco('todos')}>Mostrar tudo ({FOCOS_ENG.find(f => f.id === foco)?.rotulo})</Botao>}
      </div>

      {falhas.length > 0 && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={() => ler()}>Tentar de novo</Botao>}>
          Não foi possível ler {falhas.join(', ')}. O quadro mostra só o que foi lido: isso não quer dizer que não haja mais nada a fazer.
        </Faixa>
      )}
      {soMinhas && <Faixa tom="info">As tarefas de Horas/Tarefas aparecem só as suas (a mesma regra da aba Horas/Tarefas); quem é gerente vê as de toda a equipe.</Faixa>}
      {aviso && <Faixa tom={aviso.tom === 'erro' ? 'erro' : aviso.tom === 'ok' ? 'ok' : 'info'} acao={<Botao pequeno variante="discreto" onClick={() => setAviso(null)}>Fechar</Botao>}>{aviso.texto}</Faixa>}

      {!lido ? <p className="acn-ajuda">Lendo o que a Engenharia tem para fazer…</p>
        : visao === 'agenda' ? <AgendaEng itens={visiveis} hoje={hoje} aoAbrir={abrir} />
        : visao === 'lista' ? (
          <div className="acn-rolagem">
            <table className="acn-tabela acn-eq-tabela">
              <thead><tr><th>Tipo</th><th>Item</th><th>Situação</th><th>Responsável</th><th>Prazo</th><th>Alertas</th><th>Ações</th></tr></thead>
              <tbody>
                {naLista.map(it => {
                  const selos = selosDoItem(it, hoje);
                  return (
                    <tr key={it.chave} data-item={it.chave}>
                      <td><Selo familia={FAMILIA_DO_TIPO[it.tipo]} ponto={false}>{ROTULO_DO_TIPO[it.tipo]}</Selo></td>
                      <td><strong>{it.titulo}</strong><div className="acn-ajuda">{it.detalhe}{it.porQuePausada ? ` · ${it.porQuePausada}` : ''}</div></td>
                      <td>{COLUNAS_ENG.find(c => c.id === it.situacao)?.rotulo}</td>
                      <td>{it.responsavel || <span className="acn-ajuda">—</span>}</td>
                      <td>{it.prazo ? `${dataBR(it.prazo)}${it.situacao !== 'concluida' ? ` (${diasEntre(hoje, it.prazo) < 0 ? 'há ' + -diasEntre(hoje, it.prazo) + ' d' : diasEntre(hoje, it.prazo) === 0 ? 'hoje' : 'em ' + diasEntre(hoje, it.prazo) + ' d'})` : ''}` : <span className="acn-ajuda">—</span>}</td>
                      <td>{selos.filter(s => s.chave !== 'semprazo').map(s => <Selo key={s.chave} familia={s.familia} ponto={false} title={s.dica}>{s.texto}</Selo>)}</td>
                      <td><Botao pequeno icone={mdiOpenInNew} onClick={() => abrir(it)}>Abrir</Botao></td>
                    </tr>
                  );
                })}
                {naLista.length === 0 && <tr><td colSpan={7} className="acn-terc-vazio">Nada com os filtros escolhidos.</td></tr>}
              </tbody>
            </table>
          </div>
        ) : (
          <>
            <p className="acn-ajuda acn-eq-dica">Arraste o cartão para mudar a situação: tarefas e demandas iniciam, pausam, retomam e concluem; projeto inicia a etapa atual (pausar e retomar só gerente). O que não se faz arrastando abre o item e explica.</p>
            <div className="acn-terc-quadro c4 acn-eq-quadro">
              {COLUNAS_ENG.map(col => {
                const cartoes = ordenarItens(noQuadro.filter(i => i.situacao === col.id), hoje);
                return (
                  <section key={col.id} className={'acn-terc-col' + (soltarEm === col.id ? ' alvo' : '')} data-coluna={col.id} aria-label={col.rotulo}
                    onDragOver={e => { if (!arrastando.current) return; e.preventDefault(); if (soltarEm !== col.id) setSoltarEm(col.id); }}
                    onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setSoltarEm(null); }}
                    onDrop={e => soltarNaColuna(e, col.id)}>
                    <header className="acn-terc-col-cab" title={col.ajuda}><span>{col.rotulo}</span><em data-contagem>{cartoes.length}</em></header>
                    <div className="acn-terc-col-corpo">
                      {cartoes.map(it => (
                        <CartaoEng key={it.chave} it={it} hoje={hoje} aoAbrir={abrir}
                          aoComecar={x => { arrastando.current = x; }} aoTerminar={() => { arrastando.current = null; setSoltarEm(null); }} />
                      ))}
                      {cartoes.length === 0 && <div className="acn-terc-col-vazia">{col.vazia}</div>}
                    </div>
                  </section>
                );
              })}
            </div>
          </>
        )}

      {iniciandoEtapa && (
        <ModalIniciarEtapa it={iniciandoEtapa} currentUser={currentUser} onClose={() => setIniciandoEtapa(null)}
          onIniciou={() => { const t = iniciandoEtapa.titulo; setIniciandoEtapa(null); setAviso({ tom: 'ok', texto: `Feito: etapa iniciada — “${t}”.` }); ler(); }} />
      )}
    </div>
  );
}
