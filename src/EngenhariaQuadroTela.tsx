// O QUADRO DA ENGENHARIA (aba Engenharia › Quadro, 11/12/2026): tudo o que a Engenharia tem para fazer num lugar só, em quatro visões (Quadro, Agenda por pessoa, Lista e Tabela).
// 25/12/2026 (etapa 9 do visual novo): a Lista passou a mostrar o item ao lado, com os mesmos passos que se fazem arrastando; a lista de antes, com todas as colunas, é a Tabela.
// Pedido da Engenharia: "tem muita coisa atropelando os prazos já definidos; a ideia é visualizar para planejar melhor o tempo".
// Esta tela desenha e chama: as regras estão em EngenhariaQuadro.ts, a leitura em EngenhariaQuadroDados.ts e as gravações de arrastar em EngenhariaQuadroAcoes.ts.
// Abrir um item usa o endereço do próprio item (projeto e tarefa: `#/engenharia/projeto|tarefa/<código>`; a demanda abre por cima de qualquer tela), nunca uma janela nova daqui.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { mdiAccountOutline, mdiCalendarOutline, mdiChevronLeft, mdiChevronRight, mdiInformationOutline, mdiOpenInNew, mdiRefresh } from '@mdi/js';
import Icone from './Icone';
import { Botao, Chips, Faixa, hojeISO } from './Interface';
import { AcoesVn, BarraVn, BuscaVn, DadosVn, SeloVn, TituloVn, VisaoVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { CartaoDoQuadroVn, ColunaVn, QuadroVn } from './VisualNovoQuadro';
import { JanelaVn } from './VisualNovoJanela';
import type { TomVn } from './VisualNovoRegras';
import { ColaboradorSelect } from './ColaboradorSelect';
import { DEPTOS } from './RhDepartamentos';
import { intervaloVisivel } from './IntervaloVisivel';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { irParaEndereco } from './EnderecoDoNavegador';
import { montarEnderecoDoRegistroDaTela } from './Rotas';
import { abrirDemandaPeloEndereco } from './DemandaNoEndereco';
import { ehGerenteDev, papeisExigidos } from './DesenvolvimentoModelo';
import { indiceDaEtapaAtiva, NOMES_DAS_ETAPAS } from './DesenvolvimentoQuadro';
import { DIAS_DA_SEMANA, janelaDaAgenda, andarNaAgenda, rotuloDaJanela, diaDeOutroMes } from './TerceirosAgenda';
import type { PeriodoDaAgenda } from './TerceirosAgenda';
import {
  COLUNAS_ENG, FOCOS_ENG, ROTULO_DO_TIPO, ROTULO_DA_ACAO, TIPOS_ENG, concluidaRecente, dataBR, diasEntre, itemPedeAcao, linhasDaAgenda, ordenarItens, passaNosFiltros, passoAte,
  pessoasDosItens, podeArrastarItem, resumoDoQuadro, selosDoItem, ITENS_NO_MESMO_DIA,
} from './EngenhariaQuadro';
import type { AcaoDoPasso, FamiliaSelo, FiltrosEng, FocoEng, ItemEng, SeloEng, SituacaoEng } from './EngenhariaQuadro';
import { lerQuadroDaEngenharia } from './EngenhariaQuadroDados';
import { executarAcao, iniciarEtapaDoProjeto } from './EngenhariaQuadroAcoes';
import type { DemandaDev } from './DesenvolvimentoDominio';
import type { UsuarioLogado } from './UsuarioLogado';
import './engenhariaquadro.css';

const VISOES = ['quadro', 'agenda', 'lista', 'tabela'] as const;
const TIPOS_VALIDOS = ['todos', 'projeto', 'tarefa', 'demanda'];
const FOCOS_VALIDOS = FOCOS_ENG.map(f => f.id as string);
const TOM: Record<FamiliaSelo, TomVn> = { erro: 'ruim', atencao: 'atencao', info: 'info', ok: 'bom', neutro: 'neutro' };
const tomDosSelos = (selos: SeloEng[]): TomVn => selos.some(s => s.familia === 'erro') ? 'ruim' : selos.some(s => s.familia === 'atencao') ? 'atencao' : 'neutro';
const GRUPOS = COLUNAS_ENG.map(c => ({ id: c.id, rotulo: c.rotulo, fechado: c.id === 'concluida' }));
const diaCurto = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const emDias = (hoje: string, prazo: string) => { const d = diasEntre(hoje, prazo); return d < 0 ? 'há ' + -d + ' d' : d === 0 ? 'hoje' : 'em ' + d + ' d'; };
const textoDoPrazo = (it: ItemEng, hoje: string) => it.prazo ? `${dataBR(it.prazo)}${it.situacao !== 'concluida' ? ` (${emDias(hoje, it.prazo)})` : ''}` : '—';
const plural = (n: number, s: string, p: string) => `${n} ${n === 1 ? s : p}`;

type Props = {
  currentUser: UsuarioLogado;
};

/** Abre o item pelo endereço dele. */
function abrirItem(it: ItemEng) {
  if (it.tipo === 'projeto') irParaEndereco(montarEnderecoDoRegistroDaTela('engenharia', 'projeto', it.id));
  else if (it.tipo === 'tarefa') irParaEndereco(montarEnderecoDoRegistroDaTela('engenharia', 'tarefa', it.id));
  else abrirDemandaPeloEndereco(it.id);
}

const SeloDoTipo = ({ it }: { it: ItemEng }) => <SeloVn>{ROTULO_DO_TIPO[it.tipo]}</SeloVn>;
const SelosDoItem = ({ selos }: { selos: SeloEng[] }) => <>{selos.map(s => <SeloVn key={s.chave} tom={TOM[s.familia]} title={s.dica}>{s.texto}</SeloVn>)}</>;

// ═══ o cartão ═════════════════════════════════════════════════════════════════════════════════════════════════════
function CartaoEng({ it, hoje, aoAbrir, aoComecar, aoTerminar }: { it: ItemEng; hoje: string; aoAbrir: (it: ItemEng) => void; aoComecar: (it: ItemEng) => void; aoTerminar: () => void }) {
  const selos = selosDoItem(it, hoje);
  const tom = tomDosSelos(selos);
  const arrasta = podeArrastarItem(it);
  return (
    <CartaoDoQuadroVn className={'acn-eq-card' + (arrasta ? ' arrastavel' : '') + (tom === 'ruim' ? ' critico' : '')} tom={tom}
      data-item={it.chave} data-tipo={it.tipo} data-situacao={it.situacao} role="group" aria-label={`${ROTULO_DO_TIPO[it.tipo]}: ${it.titulo}`}
      draggable={arrasta}
      onDragStart={e => { e.dataTransfer.setData('text/plain', it.chave); e.dataTransfer.effectAllowed = 'move'; aoComecar(it); }}
      onDragEnd={aoTerminar}
      onAbrir={() => aoAbrir(it)}
      codigo={<span className="acn-eq-titulo" title={it.titulo}>{it.titulo}</span>}
      selo={<><SeloDoTipo it={it} />{it.op && <SeloVn title="OP ligada">OP {it.op}</SeloVn>}<SelosDoItem selos={selos} /></>}
      sub={it.detalhe}>
      {it.porQuePausada && <span className="acn-eq-pausa">{it.porQuePausada}</span>}
      <div className="acn-eq-meta">
        {(it.responsavel || it.situacao !== 'concluida') && <span title="Responsável"><Icone path={mdiAccountOutline} size={14} />{it.responsavel || 'Sem responsável'}</span>}
        {it.prazo && <span title={it.rotuloDoPrazo}><Icone path={mdiCalendarOutline} size={14} />{it.rotuloDoPrazo === 'Prazo' ? '' : it.rotuloDoPrazo + ' '}{dataBR(it.prazo)}</span>}
      </div>
    </CartaoDoQuadroVn>
  );
}

// ═══ o item ao lado da lista: os mesmos passos que se fazem arrastando, em botões ════════════════════════════════
const ORDEM_DOS_PASSOS: SituacaoEng[] = ['andamento', 'concluida', 'pausada', 'a_fazer'];
const comMaiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function DetalheEng({ it, hoje, gerente, ocupado, aoAbrir, aoMover }: { it: ItemEng; hoje: string; gerente: boolean; ocupado: boolean; aoAbrir: (it: ItemEng) => void; aoMover: (it: ItemEng, para: SituacaoEng) => void }) {
  const selos = selosDoItem(it, hoje);
  const passos: { para: SituacaoEng; acao: AcaoDoPasso }[] = [];
  for (const para of ORDEM_DOS_PASSOS) { const p = passoAte(it, para, gerente); if (p?.tipo === 'grava') passos.push({ para, acao: p.acao }); }
  const dias = it.prazo && it.situacao !== 'concluida' ? diasEntre(hoje, it.prazo) : null;
  return (
    <div data-teste="detalhe-eng" data-item={it.chave}>
      <TituloVn selos={<><SeloDoTipo it={it} /><SelosDoItem selos={selos} /></>} sub={it.detalhe}>{it.titulo}</TituloVn>
      <DadosVn dados={[
        { rotulo: 'Situação', valor: COLUNAS_ENG.find(c => c.id === it.situacao)?.rotulo },
        { rotulo: 'Responsável', valor: it.responsavel || (it.situacao === 'concluida' ? '—' : 'Sem responsável'), tom: !it.responsavel && it.situacao !== 'concluida' ? 'atencao' : undefined },
        { rotulo: it.rotuloDoPrazo, valor: textoDoPrazo(it, hoje), tom: dias !== null && dias <= 0 ? 'ruim' : undefined },
        ...(it.op ? [{ rotulo: 'OP ligada', valor: it.op }] : []),
        ...(it.concluidaEm ? [{ rotulo: 'Concluída em', valor: dataBR(it.concluidaEm) }] : []),
      ]} />
      {it.porQuePausada && <p className="acn-eq-parado"><b>Por que está parada:</b> {it.porQuePausada}.</p>}
      <AcoesVn fim={passos.length > 0 ? <Botao icone={mdiOpenInNew} onClick={() => aoAbrir(it)}>Abrir</Botao> : undefined}>
        {passos.map((p, i) => <Botao key={p.para} variante={i === 0 ? 'primario' : undefined} disabled={ocupado} onClick={() => aoMover(it, p.para)}>{comMaiuscula(ROTULO_DA_ACAO[p.acao])}</Botao>)}
        {passos.length === 0 && <Botao variante="primario" icone={mdiOpenInNew} onClick={() => aoAbrir(it)}>Abrir</Botao>}
      </AcoesVn>
      <p className="acn-ajuda acn-eq-dica-detalhe">Os outros passos, as observações e os arquivos ficam dentro do item: use Abrir.</p>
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
    <JanelaVn tamanho="pequena" className="acn-eq-modal" nome="Iniciar a etapa" titulo={`Iniciar a etapa ${idx + 1}. ${NOMES_DAS_ETAPAS[idx] || etapa?.nome}`} sub={it.titulo} onFechar={onClose}
      rodape={<>
        <Botao variante="primario" disabled={ocupado || !responsavel.trim() || (exigeQualidade && !qualidade.trim())} onClick={iniciar}>{ocupado ? 'Iniciando…' : 'Iniciar a etapa'}</Botao>
        <Botao onClick={onClose}>Cancelar</Botao>
      </>}>
      <div className="acn-eq-modal-campos">
        <label>
          <span className="acn-label">Responsável *</span>
          <ColaboradorSelect departamentos={DEPTOS.engenharia} value={responsavel} onChange={setResponsavel} incluirUsuariosDaAba="engenharia" placeholder="Selecione o responsável" />
        </label>
        <label>
          <span className="acn-label">Data prevista</span>
          <input type="date" className="acn-input" value={dataPrevista} onChange={e => setDataPrevista(e.target.value)} />
        </label>
        {exigeQualidade && (
          <label>
            <span className="acn-label">Pessoa da Qualidade (dá o parecer) *</span>
            <ColaboradorSelect value={qualidade} onChange={setQualidade} placeholder="Selecione quem dá o parecer" />
          </label>
        )}
      </div>
      <p className="acn-ajuda">Os entregáveis e a porta de decisão da etapa continuam dentro do projeto. A data prevista é a que o quadro e a Agenda mostram.</p>
    </JanelaVn>
  );
}

// ═══ a Agenda por pessoa ══════════════════════════════════════════════════════════════════════════════════════════
function AgendaEng({ itens, hoje, aoAbrir }: { itens: ItemEng[]; hoje: string; aoAbrir: (it: ItemEng) => void }) {
  const [periodo, setPeriodo] = useState<PeriodoDaAgenda>('semana');
  const [ancora, setAncora] = useState(hoje);
  const janela = useMemo(() => janelaDaAgenda(ancora, periodo), [ancora, periodo]);
  const linhas = useMemo(() => linhasDaAgenda(itens, janela.dias, hoje), [itens, janela, hoje]);
  const naJanela = linhas.reduce((s, l) => s + l.naJanela, 0);
  const sobrecargas = linhas.filter(l => l.sobrecarga);
  const marca = (d: string) => `${d === hoje ? ' hoje' : ''}${d < hoje ? ' passado' : ''}${[5, 6].includes(janela.dias.indexOf(d) % 7) ? ' fds' : ''}`;
  const chip = (it: ItemEng) => {
    const dica = `${ROTULO_DO_TIPO[it.tipo]} · ${it.titulo}${it.detalhe ? ' · ' + it.detalhe : ''}`;
    return (
      <div key={it.chave} className={`acn-eq-visita t-${it.tipo}${itemPedeAcao(it, hoje) ? ' atrasada' : ''}${it.situacao === 'pausada' ? ' pausada' : ''}`}
        role="button" tabIndex={0} title={dica} aria-label={dica} data-item={it.chave}
        onClick={() => aoAbrir(it)} onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); aoAbrir(it); } }}>
        <em>{ROTULO_DO_TIPO[it.tipo]}</em><span>{it.titulo}</span>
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
    <div className="acn-eq-agenda">
      <div className="acn-eq-ag-barra">
        <div className="acn-eq-ag-nav">
          <Botao pequeno icone={mdiChevronLeft} onClick={() => setAncora(andarNaAgenda(ancora, periodo, -1))}>{periodo === 'semana' ? 'Semana anterior' : 'Mês anterior'}</Botao>
          <Botao pequeno onClick={() => setAncora(hoje)}>{periodo === 'semana' ? 'Esta semana' : 'Este mês'}</Botao>
          <Botao pequeno icone={mdiChevronRight} onClick={() => setAncora(andarNaAgenda(ancora, periodo, 1))}>{periodo === 'semana' ? 'Próxima semana' : 'Próximo mês'}</Botao>
          <strong className="acn-eq-ag-periodo">{rotuloDaJanela(ancora, periodo)}</strong>
        </div>
        <Chips rotulo="Período" ativo={periodo} onChange={id => setPeriodo(id as PeriodoDaAgenda)} itens={[{ id: 'semana', rotulo: 'Semana' }, { id: 'mes', rotulo: 'Mês' }]} />
      </div>
      {sobrecargas.length > 0 && (
        <Faixa tom="erro">
          <strong>Prazos atropelando:</strong> {sobrecargas.map(l => l.pessoa).join(', ')} {sobrecargas.length === 1 ? 'tem' : 'têm'} {ITENS_NO_MESMO_DIA} ou mais prazos no mesmo dia neste período.
        </Faixa>
      )}
      <p className="acn-eq-ag-resumo acn-ajuda">
        {naJanela === 0 ? 'Nenhum prazo neste período.' : `${plural(naJanela, 'prazo', 'prazos')} neste período.`} A Agenda mostra cada item aberto no dia do prazo dele; o que não tem prazo aparece só no Quadro e na Lista (e a linha da pessoa diz quantos são).
      </p>
      {periodo === 'semana' ? (
        <div className="acn-rolagem">
          <div className="acn-eq-ag-semana">
            <div className="acn-eq-ag-cab">
              <span className="acn-eq-ag-canto" />
              {janela.dias.map((d, i) => <span key={d} className={'acn-eq-ag-dia' + marca(d)}>{DIAS_DA_SEMANA[i]}<em>{diaCurto(d)}</em></span>)}
            </div>
            {linhas.map(l => (
              <div key={l.chave} className={'acn-eq-ag-linha' + (l.sobrecarga ? ' choque' : '')} data-linha={l.chave}>
                <div className="acn-eq-ag-rot">
                  <strong className={l.semResponsavel ? 'acn-eq-sem' : ''}>{l.pessoa}</strong>
                  <span className="acn-ajuda">{plural(l.abertos, 'aberto', 'abertos')}{l.semPrazo ? ` · ${l.semPrazo} sem prazo` : ''}</span>
                  {l.atrasados > 0 && <span className="acn-txt-erro">{plural(l.atrasados, 'atrasado', 'atrasados')}</span>}
                </div>
                {janela.dias.map((d, i) => {
                  const doDia = l.porDia.get(d) || [];
                  return (
                    <div key={d} data-dia={d} data-rotulo={`${DIAS_DA_SEMANA[i]} ${diaCurto(d)}`}
                      className={'acn-eq-ag-cel' + marca(d) + (doDia.length ? '' : ' vazia') + (doDia.length >= ITENS_NO_MESMO_DIA ? ' choque' : '')}>
                      {doDia.map(chip)}
                    </div>
                  );
                })}
              </div>
            ))}
            {linhas.length === 0 && <div className="acn-eq-ag-vazia">Nada aberto com os filtros escolhidos.</div>}
          </div>
        </div>
      ) : (
        <div className="acn-rolagem">
          <div className="acn-eq-ag-mes">
            <div className="acn-eq-ag-mes-cab">{DIAS_DA_SEMANA.map(d => <span key={d}>{d}</span>)}</div>
            <div className="acn-eq-ag-mes-grade">
              {janela.dias.map((d, i) => {
                const doDia = porDiaDoMes.get(d) || [];
                const aparecem = doDia.slice(0, 3);
                return (
                  <div key={d} data-dia={d} data-rotulo={`${DIAS_DA_SEMANA[i % 7]} ${diaCurto(d)}`}
                    className={'acn-eq-ag-mdia' + marca(d) + (diaDeOutroMes(d, janela.mes) ? ' outro' : '') + (doDia.length ? '' : ' vazia')}>
                    <span className="acn-eq-ag-mdia-num">{Number(d.slice(8))}</span>
                    {aparecem.map(chip)}
                    {doDia.length > aparecem.length && (
                      <Botao pequeno variante="discreto" className="acn-eq-ag-mais" onClick={() => { setAncora(d); setPeriodo('semana'); }} title="Abrir a semana deste dia">mais {doDia.length - aparecem.length}</Botao>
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
export default function EngenhariaQuadroTela({ currentUser }: Props) {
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
  const [escolhido, setEscolhido] = useState<string | null>(null);   // o item aberto ao lado, na Lista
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
      abrir(it);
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
    <div className="acn-eq" data-visao={visao}>
      <div className="acn-eq-topo" data-aberta={visao === 'lista' && escolhido !== null ? '' : undefined}>
        <BarraVn direita={<>
          <VisaoVn rotulo="Visão" ativo={visao} onChange={id => setVisao(id)} itens={[{ id: 'quadro', rotulo: 'Quadro' }, { id: 'agenda', rotulo: 'Agenda por pessoa' }, { id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }]} />
          <Botao icone={mdiRefresh} disabled={carregando} onClick={() => ler()}>{carregando ? 'Lendo…' : 'Atualizar'}</Botao>
        </>}>
          <BuscaVn valor={busca} onChange={setBusca} dica="Título, OP, responsável…" aria-label="Buscar no quadro da Engenharia" />
          <select className="acn-input" value={tipo} onChange={e => setTipo(e.target.value)} aria-label="Filtrar por tipo">
            <option value="todos">Todos os tipos</option>
            {TIPOS_ENG.map(t => <option key={t.id} value={t.id}>{t.plural}</option>)}
          </select>
          <select className="acn-input" value={pessoa} onChange={e => setPessoa(e.target.value)} aria-label="Filtrar por responsável">
            <option value="">Responsável: todos</option>
            <option value="__sem__">Sem responsável</option>
            {pessoas.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </BarraVn>
        <div className="acn-eq-numeros" data-teste="numeros">
          {[
            { id: 'todos', rot: 'Abertos', n: resumo.abertos, fam: '' },
            { id: 'atrasados', rot: 'Atrasados ou vencem hoje', n: resumo.atrasados + resumo.hoje, fam: resumo.atrasados + resumo.hoje > 0 ? 'erro' : '' },
            { id: 'semana', rot: 'Vencem em 7 dias', n: resumo.semana, fam: resumo.semana > 0 ? 'atencao' : '' },
            { id: 'sem_prazo', rot: 'Sem prazo', n: resumo.semPrazo, fam: '' },
          ].map(c => (
            <button key={c.id} type="button" className={'acn-eq-num' + (c.fam ? ' ' + c.fam : '') + (foco === c.id ? ' ativo' : '')} aria-pressed={foco === c.id}
              onClick={() => setFoco(foco === c.id ? 'todos' : c.id)} data-foco={c.id}>
              <span>{c.rot}</span><strong>{lido ? c.n : '—'}</strong>
            </button>
          ))}
          {foco !== 'todos' && <Botao pequeno variante="discreto" onClick={() => setFoco('todos')}>Mostrar tudo ({FOCOS_ENG.find(f => f.id === foco)?.rotulo})</Botao>}
        </div>
      </div>

      {(falhas.length > 0 || soMinhas || aviso) && (
        <div className="acn-eq-faixas">
          {falhas.length > 0 && (
            <Faixa tom="erro" acao={<Botao pequeno onClick={() => ler()}>Tentar de novo</Botao>}>
              Não foi possível ler {falhas.join(', ')}. O quadro mostra só o que foi lido: isso não quer dizer que não haja mais nada a fazer.
            </Faixa>
          )}
          {aviso && <Faixa tom={aviso.tom === 'erro' ? 'erro' : aviso.tom === 'ok' ? 'ok' : 'info'} acao={<Botao pequeno variante="discreto" onClick={() => setAviso(null)}>Fechar</Botao>}>{aviso.texto}</Faixa>}
          {soMinhas && <Faixa tom="info">As tarefas de Horas/Tarefas aparecem só as suas (a mesma regra da aba Horas/Tarefas); quem é gerente vê as de toda a equipe.</Faixa>}
        </div>
      )}

      {!lido ? <p className="acn-vn-vazio">Lendo o que a Engenharia tem para fazer…</p>
        : visao === 'agenda' ? <div className="acn-eq-rola"><AgendaEng itens={visiveis} hoje={hoje} aoAbrir={abrir} /></div>
        : visao === 'lista' ? (
          <ListaDetalhe itens={naLista} chave={it => it.chave} escolhido={escolhido} onEscolher={setEscolhido} rotulo="lista" grupos={GRUPOS} grupoDe={it => it.situacao}
            linha={it => {
              const selos = selosDoItem(it, hoje), alerta = selos.find(s => s.familia === 'erro') || selos.find(s => s.familia === 'atencao');
              return <ItemVn codigo={it.titulo} selo={alerta && <SeloVn tom={TOM[alerta.familia]} title={alerta.dica}>{alerta.texto}</SeloVn>}
                sub={<>{it.detalhe}{it.responsavel ? ` · ${it.responsavel}` : ''}{it.prazo && it.situacao !== 'concluida' ? ` · ${dataBR(it.prazo)}` : ''}</>} />;
            }}
            aviso={naLista.length === 0 ? <p className="acn-vn-vazio">Nada com os filtros escolhidos.</p> : undefined}
            semEscolha="Escolha um item da lista para ver a situação, o prazo e os próximos passos."
            // o item que saiu do filtro ao ser gravado: o detalhe mostra a última leitura, nunca a cópia de antes
            detalhe={it => <DetalheEng it={itens.find(x => x.chave === it.chave) || it} hoje={hoje} gerente={gerente} ocupado={ocupado} aoAbrir={abrir} aoMover={soltar} />} />
        ) : visao === 'tabela' ? (
          <div className="acn-eq-rola">
            <table className="acn-tabela acn-eq-tabela">
              <thead><tr><th>Tipo</th><th>Item</th><th>Situação</th><th>Responsável</th><th>Prazo</th><th>Alertas</th><th>Ações</th></tr></thead>
              <tbody>
                {naLista.map(it => {
                  const selos = selosDoItem(it, hoje).filter(s => s.chave !== 'semprazo');
                  return (
                    <tr key={it.chave} data-item={it.chave} data-tom={tomDosSelos(selos) === 'ruim' ? 'ruim' : undefined}>
                      <td><SeloDoTipo it={it} /></td>
                      <td><strong>{it.titulo}</strong><small>{it.detalhe}{it.porQuePausada ? ` · ${it.porQuePausada}` : ''}</small></td>
                      <td>{COLUNAS_ENG.find(c => c.id === it.situacao)?.rotulo}</td>
                      <td>{it.responsavel || '—'}</td>
                      <td>{textoDoPrazo(it, hoje)}</td>
                      <td><span className="acn-eq-alertas"><SelosDoItem selos={selos} /></span></td>
                      <td><Botao pequeno icone={mdiOpenInNew} onClick={() => abrir(it)}>Abrir</Botao></td>
                    </tr>
                  );
                })}
                {naLista.length === 0 && <tr><td colSpan={7} className="acn-vn-vazio">Nada com os filtros escolhidos.</td></tr>}
              </tbody>
            </table>
          </div>
        ) : (
          <>
            <p className="acn-ajuda acn-eq-dica">Arraste o cartão para mudar a situação: tarefas e demandas iniciam, pausam, retomam e concluem; projeto inicia a etapa atual (pausar e retomar só gerente). O que não se faz arrastando abre o item e explica. Os mesmos passos estão em botões na Lista.</p>
            <QuadroVn rotulo="Quadro da Engenharia" className="acn-eq-quadro">
              {COLUNAS_ENG.map(col => {
                const cartoes = ordenarItens(noQuadro.filter(i => i.situacao === col.id), hoje);
                return (
                  <ColunaVn key={col.id} titulo={col.rotulo} contagem={cartoes.length} alvo={soltarEm === col.id} className="acn-eq-col" data-coluna={col.id} extra={<span className="acn-eq-ajuda" title={col.ajuda.replace(/, $/, '.')}><Icone path={mdiInformationOutline} size={16} title={col.ajuda.replace(/, $/, '.')} /></span>}
                    onDragOver={e => { if (!arrastando.current) return; e.preventDefault(); if (soltarEm !== col.id) setSoltarEm(col.id); }}
                    onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setSoltarEm(null); }}
                    onDrop={e => soltarNaColuna(e, col.id)}>
                    {cartoes.map(it => (
                      <CartaoEng key={it.chave} it={it} hoje={hoje} aoAbrir={abrir}
                        aoComecar={x => { arrastando.current = x; }} aoTerminar={() => { arrastando.current = null; setSoltarEm(null); }} />
                    ))}
                    {cartoes.length === 0 && <p className="acn-eq-vazia">{col.vazia}</p>}
                  </ColunaVn>
                );
              })}
            </QuadroVn>
          </>
        )}

      {iniciandoEtapa && (
        <ModalIniciarEtapa it={iniciandoEtapa} currentUser={currentUser} onClose={() => setIniciandoEtapa(null)}
          onIniciou={() => { const t = iniciandoEtapa.titulo; setIniciandoEtapa(null); setAviso({ tom: 'ok', texto: `Feito: etapa iniciada — “${t}”.` }); ler(); }} />
      )}
    </div>
  );
}
