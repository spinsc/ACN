// SAC › Ordens de Serviço no visual novo (etapa 23 do PLANO_VISUAL_NOVO.md, 27/12/2026): a barra, os avisos, o Quadro (kanban), a Lista com a OS ao lado e a Tabela com todas as colunas.
// Aqui só se desenha: o que se lê e se grava, as janelas de cada passo e os botões de cada OS (`acoesDaOS`) continuam no SacTab.tsx; as regras, em SacFluxo.ts.
import React, { useEffect, useState } from 'react';
import { mdiAccessPoint, mdiAlertOutline, mdiArrowRight, mdiCheckCircleOutline, mdiChevronDown, mdiChevronUp, mdiMapMarkerOutline, mdiMenuDown, mdiMenuUp, mdiPlus, mdiRefresh, mdiTimerOutline, mdiWrenchOutline } from '@mdi/js';
import Icone from './Icone';
import { Botao, Chips, Faixa, Selo, hojeISO } from './Interface';
import { BarraVn, BuscaVn, SeloVn, VisaoVn } from './VisualNovo';
import { CartaoDoQuadroVn, ColunaVn, QuadroVn } from './VisualNovoQuadro';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { SeletorEtapas, etapaInicial, useCelular, useToque } from './Celular';
import { SacResumoAoLado } from './SacResumoOS';
import {
  COLUNAS_DO_QUADRO, LEGENDAS_DE_FLUXO, OPCOES_OS_PARADA_DIAS, PRAZO_OS_PARADA_DIAS, QUEM_AGE, STATUS_OS_CANCELADA, colunaDoQuadro, diasNaEtapa, movimentosDaOS, movimentosParaAColuna,
  osParada, osSemCobranca, passagensEmLote, podeRegistrarAtendimentoRealizado, quemTemQueAgir, resumoDoQueEstaComQuem, type ColunaDoQuadro,
} from './SacFluxo';
import { BarraDaOS, DiasNaEtapa, EMPRESAS_OS, FAMILIA_STATUS_SAC, QuemAgeDaOS, STATUS_COR, SelosDaOS, StatusDaOS, fmtDataSAC as fmtDt, fmtVal, tomDaOS, valorDaOS } from './SacPecas';
import type { OrdemSac, TipoServicoSac } from './SacTipos';
import type { UsuarioLogado } from './UsuarioLogado';
import type { GrupoVn } from './VisualNovoRegras';

export type VisaoDasOS = 'quadro' | 'lista' | 'tabela';
export type FiltrosDasOS = { status: string; tipo: string; avaliacao: string; empresa: string; quem: string; parada: string; busca: string };
/** Os botões de uma OS: os passos da etapa dela, o Acompanhamento e o menu ⋯. */
export type AcoesDaOS = { passos: React.ReactNode[]; acompanhar: React.ReactNode; menu: React.ReactNode };

export type ContextoDasOrdens = {
  currentUser: UsuarioLogado;
  ordens: OrdemSac[]; filtradas: OrdemSac[]; tiposServico: TipoServicoSac[]; naoLidas: { has: (id: string) => boolean }; numerosFichas: Record<string, string>;
  visao: VisaoDasOS; trocarVisao: (v: string) => void; filtros: FiltrosDasOS; mudarFiltro: (campo: keyof FiltrosDasOS, valor: string) => void; limparFiltros: () => void;
  /** relendo depois de uma ação: a fila fica à vista e os botões esperam */
  lendo: boolean; atualizando: boolean; ultimaLeitura: Date | null; erroLeitura: string; atualizar: () => void;
  novaOS: () => void; acoesDaOS: (os: OrdemSac) => AcoesDaOS; trocarEmpresa: (os: OrdemSac) => void; abrirFicha: (os: OrdemSac) => void;
  /** a OS aberta; `null` fecha */
  aberta: OrdemSac | null; abrir: (os: OrdemSac) => void; escolher: (id: string | null) => void;
  registrarLote: (os: OrdemSac) => void; passarLote: (os: OrdemSac) => void;
  arrastandoId: string | null; setArrastandoId: (id: string | null) => void; soltarNaColuna: (coluna: string) => void;
  agenda: React.ReactNode; alertasDaAgenda: number;
};

const guardado = (chave: string) => { try { return localStorage.getItem(chave); } catch { return null; } };
const guardar = (chave: string, v: string) => { try { localStorage.setItem(chave, v); } catch { /* sem armazenamento: vale só nesta sessão */ } };
const Trava = ({ lendo, children }: { lendo: boolean; children: React.ReactNode }) => <fieldset className="acn-pcp-trava" disabled={lendo}>{children}</fieldset>;
const TELA_ESTREITA = '(max-width: 859.98px)';   // onde a lista e a OS não cabem lado a lado (a mesma medida da ListaDetalhe)
const VISOES = [{ id: 'quadro', rotulo: 'Quadro' }, { id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }];

// Lote no quadro (07/10/2026, decidido com o usuário): as OS de um mesmo lote viram UM cartão, que fica na etapa da OS mais atrasada (pendente antes de em andamento antes do Fiscal antes de concluído);
// ao abrir o lote aparecem as OS, cada uma com o seu status e as suas ações. OS sem lote seguem como cartões próprios.
type ItemDoQuadro = { tipo: 'os'; o: OrdemSac } | { tipo: 'lote'; id: string; oss: OrdemSac[] };
const ORDEM_COLUNA: Record<string, number> = { pendente: 0, andamento: 1, fiscal: 2, concluido: 3 };
function itensDaColuna(filtradas: OrdemSac[], colId: string) {
  const vistos = new Set<string>(); const itens: ItemDoQuadro[] = [];
  for (const o of filtradas) {
    const c = colunaDoQuadro(o.status!); if (c === null) continue;
    if (!o.lote_id) { if (c === colId) itens.push({ tipo: 'os', o }); continue; }
    if (vistos.has(o.lote_id)) continue; vistos.add(o.lote_id);
    const oss = filtradas.filter(x => x.lote_id === o.lote_id && colunaDoQuadro(x.status!) !== null);
    const atrasada = Object.keys(ORDEM_COLUNA).sort((a, b) => ORDEM_COLUNA[a] - ORDEM_COLUNA[b]).find(k => oss.some(x => colunaDoQuadro(x.status!) === k));
    if (atrasada === colId) itens.push({ tipo: 'lote', id: o.lote_id, oss });
  }
  return itens;
}
const minuscula = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
const apoioDaOS = (o: OrdemSac) => [o.equipamento_nome, o.modelo].filter(Boolean).join(' · ');

// ─── A barra: busca, filtros, visão e Nova OS ────────────────────────────────────────────────────────────────
type Chave = { aberta: boolean; alternar: () => void };
function Mostra({ chave, title, children }: { chave: Chave; title?: string; children: React.ReactNode }) {
  return <Botao pequeno variante="discreto" icone={chave.aberta ? mdiChevronUp : mdiChevronDown} aria-expanded={chave.aberta} title={title} onClick={chave.alternar}>{children}</Botao>;
}
function Barra({ ctx, legenda, tempo, agenda }: { ctx: ContextoDasOrdens; legenda: Chave; tempo: Chave; agenda: Chave }) {
  const { filtros, mudarFiltro, ordens, visao } = ctx;
  const { porQuem } = resumoDoQueEstaComQuem(ordens);
  // M9 (03/11/2026): os tipos vêm do cadastro (mais os que ainda existem em OS antigas), não de uma lista fixa de quatro nomes
  const tipos = [...new Set([...ctx.tiposServico.map(x => x.nome), ...ordens.map(o => o.tipo_servico)].filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), 'pt-BR'));
  return (
    <div className="acn-pcp-topo acn-sacv-topo" data-aberta={visao === 'lista' && ctx.aberta ? '' : undefined}>
      <BarraVn direita={<>
        <VisaoVn rotulo="Visão" ativo={visao} onChange={ctx.trocarVisao} itens={VISOES} />
        <Botao variante="primario" icone={mdiPlus} onClick={ctx.novaOS}>Nova OS</Botao>
      </>}>
        <BuscaVn valor={filtros.busca} onChange={v => mudarFiltro('busca', v)} dica="Buscar OS / cliente / equip." aria-label="Buscar OS" />
        <select className="acn-input" aria-label="Status da OS" value={filtros.status} onChange={e => mudarFiltro('status', e.target.value)}>
          <option value="">Status</option>
          {Object.keys(STATUS_COR).map(s => <option key={s}>{s}</option>)}
        </select>
        <select className="acn-input" aria-label="Tipo de serviço" value={filtros.tipo} onChange={e => mudarFiltro('tipo', e.target.value)}>
          <option value="">Tipo</option>
          {tipos.map(x => <option key={x}>{x}</option>)}
        </select>
        <select className="acn-input" aria-label="Presencial ou remota" value={filtros.avaliacao} onChange={e => mudarFiltro('avaliacao', e.target.value)}>
          <option value="">Atendimento</option>
          <option value="Veicular">Veiculares</option>
          <option value="Presencial">Presencial</option>
          <option value="Remota">Remota</option>
        </select>
        <select className="acn-input" aria-label="Empresa da OS" value={filtros.empresa} onChange={e => mudarFiltro('empresa', e.target.value)}>
          <option value="">Empresa</option>
          {EMPRESAS_OS.map(e => <option key={e} value={e}>{e}</option>)}
          <option value="sem">Sem empresa</option>
        </select>
        <select className="acn-input" aria-label="OS parada há mais de" value={filtros.parada} onChange={e => mudarFiltro('parada', e.target.value)}>
          <option value="">Parada há…</option>
          {OPCOES_OS_PARADA_DIAS.map(n => <option key={n} value={n}>Paradas há {n} dias ou mais</option>)}
        </select>
        {Object.values(filtros).some(Boolean) && <Botao pequeno variante="discreto" onClick={ctx.limparFiltros}>Limpar</Botao>}
        <div className="acn-filtros">
          {/* S4 (29/10/2026): o que está com cada setor hoje; clicar no setor filtra as três visões */}
          <Chips rotulo="Quem tem que agir" ativo={filtros.quem || 'todos'} onChange={id => mudarFiltro('quem', id === 'todos' ? '' : id)}
            itens={[{ id: 'todos', rotulo: 'Todos' }, ...QUEM_AGE.map(q => ({ id: q, rotulo: `${q} (${porQuem[q].total}${porQuem[q].paradas ? ` · ${porQuem[q].paradas} paradas` : ''})` }))]} />
        </div>
        <div className="acn-sacv-conta">
          <span className="acn-ajuda" data-teste="total-de-os" role="status">{ctx.filtradas.length} OS</span>
          {ctx.ultimaLeitura && <span className="acn-ajuda" data-teste="ultima-leitura" title="A lista se atualiza sozinha a cada minuto">Atualizado às {ctx.ultimaLeitura.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>}
          <Botao pequeno variante="discreto" icone={mdiRefresh} disabled={ctx.atualizando} title="Ler as OS de novo agora" onClick={ctx.atualizar}>Atualizar</Botao>
          {visao === 'quadro' && <Mostra chave={agenda}>Agenda</Mostra>}
          {ctx.alertasDaAgenda > 0 && (visao !== 'quadro' || !agenda.aberta) && <SeloVn tom="ruim" title="Compromissos da agenda que pedem atenção agora">{ctx.alertasDaAgenda} alerta{ctx.alertasDaAgenda > 1 ? 's' : ''} na agenda</SeloVn>}
          <Mostra chave={legenda}>Como a OS caminha</Mostra>
          {visao === 'tabela' && <Mostra chave={tempo} title="Mostra ou esconde as colunas Tempo do orçamento e Tempo da execução">{tempo.aberta ? 'Menos colunas' : 'Mais colunas'}</Mostra>}
        </div>
      </BarraVn>
    </div>
  );
}

// S5 (29/10/2026): as legendas leem os mesmos caminhos da barra de cada OS (SacFluxo.ts, CAMINHOS_DA_OS): Laboratório e veículo; a OS sem cobrança pula o orçamento e o Fiscal
function Legenda() {
  return (
    <div className="acn-sacv-legenda" data-teste="legenda">
      {LEGENDAS_DE_FLUXO.map(l => (
        <div key={l.rotulo} className="acn-sac-legenda-linha" aria-label={'Fluxo ' + l.rotulo}>
          <b>{l.rotulo}:</b>
          {l.etapas.map((s, i, arr) => (
            <React.Fragment key={s}>
              <Selo familia={FAMILIA_STATUS_SAC[s] || 'neutro'}>{s}</Selo>
              {i < arr.length - 1 && <Icone path={mdiArrowRight} size={14} />}
            </React.Fragment>
          ))}
        </div>
      ))}
      <span className="acn-ajuda">A OS sem cobrança (garantia ou cortesia) pula o orçamento e o Fiscal.</span>
    </div>
  );
}

/** As OS que estão com o SAC há mais tempo: na Lista elas já são o primeiro grupo, então o quadrinho só aparece no Quadro e na Tabela. */
function ComOSac({ ctx }: { ctx: ContextoDasOrdens }) {
  const { doSac } = resumoDoQueEstaComQuem(ctx.ordens);
  const paradas = doSac.filter(x => osParada(x.os));
  if (!doSac.length) return null;
  const verNaLista = (soParadas: boolean) => { ctx.mudarFiltro('quem', 'SAC'); if (soParadas) ctx.mudarFiltro('parada', String(PRAZO_OS_PARADA_DIAS)); if (ctx.visao !== 'lista') ctx.trocarVisao('lista'); };
  const aviso = paradas.length > 0 && (
    <Faixa tom="erro" acao={<Botao pequeno onClick={() => verNaLista(true)}>Ver na lista</Botao>}>
      <strong>{paradas.length} OS esperam o SAC há {PRAZO_OS_PARADA_DIAS} dias ou mais.</strong> A mais parada é a {paradas[0].os.numero_os} ({minuscula(paradas[0].oque)}), há {paradas[0].dias} dias.
    </Faixa>
  );
  return ctx.visao === 'lista' ? aviso : (
      <div className="acn-sacv-antigas" aria-label="OS que estão com o SAC" data-parada={aviso ? '' : undefined}>
        {aviso}
        {doSac.slice(0, 3).map(x => (
          <button key={x.os.id} type="button" title="Ver o resumo completo da OS" data-tom={osParada(x.os) ? 'ruim' : undefined} onClick={() => ctx.abrir(x.os)}>
            <span><b>{x.os.numero_os}</b><em>{x.dias == null ? '—' : `há ${x.dias} dia${x.dias === 1 ? '' : 's'}`}</em></span>
            <span>{x.oque}</span>
            <small>{x.os.cliente_nome || '—'} · {x.os.status}</small>
          </button>
        ))}
        {doSac.length > 3 && <div className="acn-sacv-antigas-mais"><span className="acn-ajuda">As 3 mais paradas de {doSac.length}.</span><Botao pequeno variante="discreto" onClick={() => verNaLista(false)}>Ver todas na lista</Botao></div>}
      </div>
  );
}

// ─── O quadro ────────────────────────────────────────────────────────────────────────────────────────────────
function Cartao({ ctx, o, doLote }: { ctx: ContextoDasOrdens; o: OrdemSac; doLote?: boolean }) {
  const valor = valorDaOS(o), naoLida = ctx.naoLidas.has(String(o.id));
  const { passos, acompanhar, menu } = ctx.acoesDaOS(o);
  return (
    <CartaoDoQuadroVn codigo={o.numero_os} tom={tomDaOS(o, naoLida)} onAbrir={() => ctx.abrir(o)} data-teste={doLote ? 'os-do-lote' : 'cartao-os'} data-os={o.numero_os} className={ctx.arrastandoId === o.id ? 'acn-sacv-arrastando' : undefined}
      draggable={!doLote && !ctx.lendo && movimentosDaOS(o).some(m => m.tipo !== 'cancelar')}
      onDragStart={e => { if (doLote) return; ctx.setArrastandoId(o.id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(o.id)); }}
      onDragEnd={() => ctx.setArrastandoId(null)}
      canto={<Trava lendo={ctx.lendo}>{menu}</Trava>} titulo={o.cliente_nome || '—'} sub={<>{apoioDaOS(o)}{doLote && o.numero_serie ? ' · SN ' + o.numero_serie : ''}</>}
      selo={<><StatusDaOS os={o} /><SelosDaOS os={o} numeroDaFicha={ctx.numerosFichas[o.garantia_id!]} onTrocarEmpresa={ctx.trocarEmpresa} onAbrirFicha={ctx.abrirFicha} /></>}>
      <QuemAgeDaOS os={o} /><BarraDaOS os={o} />
      <div className="acn-adp-linhas">
        {o.revisao_pendente && <span data-tom="ruim">Revisão pendente</span>}
        {naoLida && <span data-tom="info">Alterada desde que você viu</span>}
        <span>{[o.tipo_servico, `abertura ${fmtDt(o.data_abertura)}`, o.prazo_orcamento && `prazo orç. ${fmtDt(o.prazo_orcamento)}`, valor != null && fmtVal(valor)].filter(Boolean).join(' · ')}</span>
      </div>
      <div className="acn-adp-pe acn-sacv-pe"><Trava lendo={ctx.lendo}>{passos}</Trava>{acompanhar}</div>
    </CartaoDoQuadroVn>
  );
}

function CartaoDoLote({ ctx, oss, aberto, alternar }: { ctx: ContextoDasOrdens; oss: OrdemSac[]; aberto: boolean; alternar: () => void }) {
  const porStatus = Object.entries(oss.reduce((a: Record<string, number>, x) => ({ ...a, [x.status!]: (a[x.status!] || 0) + 1 }), {}));
  const naoLida = oss.some(x => ctx.naoLidas.has(String(x.id)));
  const registravel = oss.find(x => podeRegistrarAtendimentoRealizado(x));
  return <>
    <CartaoDoQuadroVn codigo={`Lote · ${oss.length} OS`} tom={oss.some(x => tomDaOS(x, false) === 'ruim') ? 'ruim' : naoLida ? 'info' : 'neutro'} data-teste="cartao-lote" titulo={oss[0].cliente_nome || '—'} sub={oss.map(x => x.numero_os).join(' · ')}
      selo={porStatus.map(([st, n]) => <Selo key={st} familia={FAMILIA_STATUS_SAC[st] || 'neutro'}>{n}× {st}</Selo>)}>
      {naoLida && <div className="acn-adp-linhas"><span data-tom="info">Alterada desde que você viu</span></div>}
      <div className="acn-adp-pe acn-sacv-pe">
        <Botao pequeno variante="secundario" icone={aberto ? mdiChevronUp : mdiChevronDown} aria-expanded={aberto} onClick={alternar}>{aberto ? 'Fechar o lote' : 'Abrir o lote'}</Botao>
        <Trava lendo={ctx.lendo}>
          {/* 30/10/2026: o lote atendido fora da fábrica se registra de uma vez (a janela traz todas as OS do lote que ainda podem ser registradas, já marcadas) */}
          {registravel && <Botao pequeno icone={mdiCheckCircleOutline} title="O serviço deste lote já foi feito fora da fábrica: registra a data, quem fez e o que foi feito, e as OS vão para Concluído" onClick={() => ctx.registrarLote(registravel)}>Registrar atendimento já realizado</Botao>}
          {/* M4 (03/11/2026): a mesma passagem (seguir sem cotação, iniciar a execução, voltar, cancelar…) para as OS marcadas do lote, em vez de uma por uma */}
          {passagensEmLote(oss).length > 0 && <Botao pequeno icone={mdiArrowRight} title="Aplica o mesmo passo a várias OS deste lote de uma vez (seguir sem cotação, iniciar a execução, voltar uma etapa, cancelar…)" onClick={() => ctx.passarLote(oss[0])}>Passar as OS do lote…</Botao>}
        </Trava>
      </div>
    </CartaoDoQuadroVn>
    {aberto && <div className="acn-adp-filhos" data-teste="lote-aberto">{oss.map(o => <Cartao key={o.id} ctx={ctx} o={o} doLote />)}</div>}
  </>;
}

type Lotes = { abertos: Set<string>; alternar: (id: string) => void };
function Quadro({ ctx, vazio, lotes }: { ctx: ContextoDasOrdens; vazio: string; lotes: Lotes }) {
  const celular = useCelular();
  const [etapaCel, setEtapaCel] = useState<string | null>(null);
  const [colunaSobre, setColunaSobre] = useState<string | null>(null);
  const { arrastandoId } = ctx;
  const arrastada = arrastandoId ? ctx.ordens.find(x => x.id === arrastandoId) : undefined;
  const colunas = COLUNAS_DO_QUADRO.map(c => ({ ...c, titulo: c.rotulo, itens: itensDaColuna(ctx.filtradas, c.id) })).map(c => ({ ...c, total: c.itens.length }));
  const coluna = (c: typeof colunas[number]) => (
    <ColunaVn key={c.id} titulo={c.rotulo} contagem={c.total} data-coluna={c.id} alvo={!!arrastada && colunaSobre === c.id}
      className={arrastada ? (movimentosParaAColuna(arrastada, c.id as ColunaDoQuadro).length ? 'acn-sacv-pode' : 'acn-sacv-nao') : undefined}
      onDragOver={e => { if (arrastandoId) { e.preventDefault(); if (colunaSobre !== c.id) setColunaSobre(c.id); } }}
      onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setColunaSobre(x => (x === c.id ? null : x)); }}
      onDrop={e => { e.preventDefault(); setColunaSobre(null); ctx.soltarNaColuna(c.id); }}>
      {!c.itens.length && <p className="acn-adp-vazio">{vazio}</p>}
      {c.itens.map(i => i.tipo === 'os' ? <Cartao key={i.o.id} ctx={ctx} o={i.o} />
        : <CartaoDoLote key={'lote-' + i.id} ctx={ctx} oss={i.oss} aberto={lotes.abertos.has(i.id)} alternar={() => lotes.alternar(i.id)} />)}
    </ColunaVn>
  );
  if (celular) {
    const ativa = colunas.find(c => c.id === etapaCel) || colunas.find(c => c.id === etapaInicial(colunas))!;
    return (
      <div className="acn-adp-celular" onDragEnd={() => setColunaSobre(null)}>
        <SeletorEtapas etapas={colunas} ativa={ativa.id} onChange={setEtapaCel} />
        <QuadroVn rotulo="Ordens de serviço por etapa">{coluna(ativa)}</QuadroVn>
      </div>
    );
  }
  return <QuadroVn rotulo="Ordens de serviço por etapa" onDragEnd={() => setColunaSobre(null)}>{colunas.map(coluna)}</QuadroVn>;
}

// ─── A lista, com a OS ao lado ───────────────────────────────────────────────────────────────────────────────
const GRUPOS: GrupoVn[] = [{ id: 'aberta', rotulo: 'Aberta agora' }, ...QUEM_AGE.map(q => ({ id: q, rotulo: `Com ${q === 'SAC' || q === 'Laboratório' || q === 'Fiscal' || q === 'Cliente' ? 'o' : 'a'} ${q}` })), { id: 'fim', rotulo: 'Sem ação pendente', fechado: true }];
function Lista({ ctx, aviso }: { ctx: ContextoDasOrdens; aviso: React.ReactNode }) {
  const { aberta } = ctx;
  // a OS aberta que o filtro não traz (um link, a que acabou de mudar de etapa) continua à vista, num grupo no alto
  const fora = !!aberta && !ctx.filtradas.some(o => o.id === aberta.id);
  const itens = [...(fora ? [aberta!] : []), ...[...ctx.filtradas].sort((a, b) => (diasNaEtapa(b) ?? -1) - (diasNaEtapa(a) ?? -1))];
  const tudoEncerrado = ctx.filtradas.every(o => !quemTemQueAgir(o)) || (!!aberta && !fora && !quemTemQueAgir(aberta));   // ou a OS aberta mora nesse grupo   // filtro "Cancelada", "Entregue"…: o grupo é o que a pessoa pediu, então já vem aberto
  return (
    <ListaDetalhe<OrdemSac> itens={itens} chave={o => String(o.id)} escolhido={aberta ? String(aberta.id) : null} onEscolher={ctx.escolher} rotulo="lista de OS" avisoFora={null}
      grupos={tudoEncerrado ? GRUPOS.map(g => ({ ...g, fechado: false })) : GRUPOS} grupoDe={o => (fora && o.id === aberta!.id ? 'aberta' : quemTemQueAgir(o)?.quem ?? 'fim')} aviso={aviso}
      semEscolha={<div className="acn-sacv-inicio">{ctx.agenda}<p>Escolha uma OS da lista para ver o que está registrado nela e o próximo passo.</p></div>}
      linha={o => <ItemVn codigo={o.numero_os} selo={<StatusDaOS os={o} />} titulo={o.cliente_nome || '—'} sub={[apoioDaOS(o), o.lote_id && 'lote'].filter(Boolean).join(' · ')}
        extra={<span className="acn-pcp-avisos">
          <em data-tom={o.status === 'Reprovado' ? 'ruim' : undefined}>{quemTemQueAgir(o)?.oque ?? o.status}</em>
          <DiasNaEtapa os={o} />
          {o.revisao_pendente && <em data-tom="ruim">Revisão pendente</em>}
          {ctx.naoLidas.has(String(o.id)) && <em>Alterada desde que você viu</em>}
        </span>} />}
      detalhe={daLista => {
        const o = aberta && aberta.id === daLista.id ? aberta : daLista, { passos, acompanhar, menu } = ctx.acoesDaOS(o);
        return <SacResumoAoLado os={o} currentUser={ctx.currentUser} fichaNumero={ctx.numerosFichas[o.garantia_id!]} onAbrirFicha={() => ctx.abrirFicha(o)}
          selos={<SelosDaOS os={o} numeroDaFicha={ctx.numerosFichas[o.garantia_id!]} onTrocarEmpresa={ctx.trocarEmpresa} onAbrirFicha={ctx.abrirFicha} comLote />}
          acoes={<><Trava lendo={ctx.lendo}>{passos}</Trava>{acompanhar}</>} menu={<Trava lendo={ctx.lendo}>{menu}</Trava>} />;
      }} />
  );
}

// ─── A tabela, com todas as colunas ──────────────────────────────────────────────────────────────────────────
const falta = (texto: string) => <span className="acn-txt-erro acn-sac-icone-texto"><Icone path={mdiAlertOutline} size={12} /> {texto}</span>;
function Tabela({ ctx, tempo }: { ctx: ContextoDasOrdens; tempo: boolean }) {
  return (
    <div className="acn-rolagem">
      <table className="acn-tabela acn-densa acn-sacv-tabela">
        <thead><tr>
          <th>Nº OS</th><th>Tipo</th><th>Atendimento</th><th>Equipamento</th><th>Cliente</th>
          <th>Abertura</th><th>Prazo do orçamento</th><th className="acn-dir">Valor</th>
          {tempo && <><th>Tempo do orçamento</th><th>Tempo da execução</th></>}<th>Status</th><th>Ações</th>
        </tr></thead>
        <tbody>
          {ctx.filtradas.map(o => {
            // horas cobradas na cotação × horas reais da execução (só OS remota): ▲ cobrou mais do que levou, ▼ cobrou menos
            const difHoras = o.tipo_avaliacao === 'Remota' && o.horas_cobradas_cotacao != null && o.kpi_execucao_horas != null && Math.abs(Number(o.horas_cobradas_cotacao) - Number(o.kpi_execucao_horas)) > 0.01;
            const cobrouMais = Number(o.horas_cobradas_cotacao) > Number(o.kpi_execucao_horas);
            const { passos, acompanhar, menu } = ctx.acoesDaOS(o);
            return (
              <tr key={o.id} data-os={o.numero_os} className={ctx.naoLidas.has(String(o.id)) ? 'acn-linha-nova' : (o.status === 'Reprovado' || osParada(o)) ? 'acn-linha-alerta' : ''}>
                <td>
                  <div className="acn-duas acn-sac-id">
                    <button type="button" className="acn-vn-kc-codigo" title="Ver o resumo completo da OS" onClick={() => ctx.abrir(o)}>{o.numero_os}</button>
                    <SelosDaOS os={o} numeroDaFicha={ctx.numerosFichas[o.garantia_id!]} onTrocarEmpresa={ctx.trocarEmpresa} onAbrirFicha={ctx.abrirFicha} comLote />
                  </div>
                </td>
                <td className="acn-texto-curto">{o.tipo_servico}{osSemCobranca(o) && o.tipo_servico !== 'Garantia' && <> <Selo familia="ok" ponto={false}>sem cobrança</Selo></>}</td>
                <td>{o.tipo_avaliacao === 'Remota' ? <Selo familia="neutro" ponto={false}><Icone path={mdiAccessPoint} size={13} /> Remota</Selo> : o.tipo_avaliacao === 'Presencial' ? <Selo familia="neutro" ponto={false}><Icone path={mdiMapMarkerOutline} size={13} /> Presencial</Selo> : <span className="acn-fraco">—</span>}</td>
                <td className="acn-texto-longo acn-sac-equip">
                  <div className="acn-duas">
                    <span>{o.equipamento_nome}</span>
                    <small>{o.modelo ? o.modelo : falta('sem modelo')}</small>
                    {o.is_manutencao_veicular
                      ? <small>{o.chassi ? <span className="acn-sac-icone-texto"><Icone path={mdiWrenchOutline} size={12} /> {o.chassi}</span> : falta('sem chassi')}</small>
                      : <small>{o.numero_serie ? `SN ${o.numero_serie}` : falta('sem série')}</small>}
                  </div>
                </td>
                <td className="acn-texto-longo">{o.cliente_nome}</td>
                <td className="acn-num">{fmtDt(o.data_abertura)}</td>
                {/* a classe de cor vai no span: a regra das células da tabela vence a classe quando ela está no <td> */}
                <td className="acn-num"><span className={o.prazo_orcamento && String(o.prazo_orcamento).slice(0, 10) < hojeISO() && ['Diagnóstico', 'Aberta'].includes(o.status!) ? 'acn-txt-erro' : ''}>{fmtDt(o.prazo_orcamento)}</span></td>
                <td className="acn-num acn-dir acn-sac-valor">{fmtVal(valorDaOS(o))}</td>
                {tempo && <td className="acn-num"><span className={o.kpi_orcamento_horas ? 'acn-txt-info' : 'acn-fraco'}>{o.kpi_orcamento_horas ? `${Number(o.kpi_orcamento_horas).toFixed(1)}h` : '—'}</span></td>}
                {tempo && <td className="acn-num">
                  <span className={o.kpi_execucao_horas ? 'acn-forte' : 'acn-fraco'}>{o.kpi_execucao_horas ? `${Number(o.kpi_execucao_horas).toFixed(1)}h` : '—'}</span>
                  {difHoras && (
                    <span className={'acn-sac-horas ' + (cobrouMais ? 'acn-txt-ok' : 'acn-txt-erro')} title={`Cobrado: ${Number(o.horas_cobradas_cotacao).toFixed(1)}h | Real: ${Number(o.kpi_execucao_horas).toFixed(1)}h`}>
                      <Icone path={mdiTimerOutline} size={12} /><Icone path={cobrouMais ? mdiMenuUp : mdiMenuDown} size={16} />
                    </span>
                  )}
                </td>}
                <td>
                  <StatusDaOS os={o} />
                  <QuemAgeDaOS os={o} /><BarraDaOS os={o} />
                  {o.revisao_pendente && <div className="acn-sac-revisao">{falta('Revisão pendente')}</div>}
                </td>
                <td><div className="acn-acoes-linha quebra"><Trava lendo={ctx.lendo}>{passos}</Trava>{acompanhar}<Trava lendo={ctx.lendo}>{menu}</Trava></div></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** A barra e os avisos (ficam no alto, fora do que rola) e o miolo da aba Ordens de Serviço. */
export function useOrdensDoSac(ctx: ContextoDasOrdens): { barra: React.ReactNode; miolo: React.ReactNode; /** no celular o Quadro e a Tabela rolam com a página inteira */ rola: boolean } {
  // A1 (03/11/2026): a legenda de etapas é consulta de vez em quando; começa fechada e a escolha de cada pessoa fica lembrada neste computador
  const [legenda, setLegenda] = useState(() => guardado('acn-sac-legenda') === 'aberta');
  // M10 (03/11/2026): as duas colunas de tempo (orçamento e execução) ficam atrás de "Mais colunas" (a escolha de cada pessoa fica lembrada neste computador)
  const [tempo, setTempo] = useState(() => guardado('acn-sac-colunas-tempo') === 'abertas');
  // na Lista a agenda fica ao lado enquanto nada foi escolhido; em tela estreita não há esse lado, então vem em cima da lista
  const [estreita, setEstreita] = useState(() => window.matchMedia(TELA_ESTREITA).matches);
  useEffect(() => { const m = window.matchMedia(TELA_ESTREITA), mudou = () => setEstreita(m.matches); m.addEventListener('change', mudou); return () => m.removeEventListener('change', mudou); }, []);
  // o Quadro precisa da altura: a agenda dele abre no botão da barra (na Lista e na Tabela ela já está à vista)
  const [agenda, setAgenda] = useState(() => guardado('acn-sac-agenda') === 'aberta');
  const celular = useCelular(), toque = useToque();
  const [lotesAbertos, setLotesAbertos] = useState<Set<string>>(new Set());   // mora aqui para o lote continuar aberto ao trocar de visão ou de aba
  const lotes: Lotes = { abertos: lotesAbertos, alternar: id => setLotesAbertos(s => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; }) };
  const reprovadas = ctx.filtradas.filter(o => colunaDoQuadro(o.status!) === null).length;
  const canceladas = ctx.ordens.filter(o => o.status === STATUS_OS_CANCELADA).length;
  const nuncaLeu = ctx.ultimaLeitura === null;
  const verStatus = (s: string) => { ctx.mudarFiltro('status', s); ctx.trocarVisao('lista'); };
  const vazio = nuncaLeu ? (ctx.erroLeitura ? 'Não lida' : 'Carregando...') : 'Nenhuma OS';
  const aviso = nuncaLeu ? (ctx.erroLeitura ? null : <div className="acn-empty">Carregando...</div>) : ctx.filtradas.length ? null : <div className="acn-empty">Nenhuma OS encontrada.</div>;

  const barra = <>
    <Barra ctx={ctx} legenda={{ aberta: legenda, alternar: () => { guardar('acn-sac-legenda', legenda ? 'fechada' : 'aberta'); setLegenda(!legenda); } }}
      tempo={{ aberta: tempo, alternar: () => { guardar('acn-sac-colunas-tempo', tempo ? 'fechadas' : 'abertas'); setTempo(!tempo); } }}
      agenda={{ aberta: agenda, alternar: () => { guardar('acn-sac-agenda', agenda ? 'fechada' : 'aberta'); setAgenda(!agenda); } }} />
    <div className="acn-pcp-faixas acn-cad-faixas acn-sacv-faixas" data-aberta={ctx.visao === 'lista' && ctx.aberta ? '' : undefined}>
      {ctx.erroLeitura && (
        <div data-erro=""><Faixa tom="erro" acao={<Botao pequeno icone={mdiRefresh} disabled={ctx.atualizando} onClick={ctx.atualizar}>Tentar de novo</Botao>}>
          Não foi possível ler as OS ({ctx.erroLeitura}). {nuncaLeu ? 'Isso não quer dizer que não haja OS.' : 'A tela mostra a última leitura.'}
        </Faixa></div>
      )}
      {legenda && <Legenda />}
      <ComOSac ctx={ctx} />
      {/* escondida, e não fora da tela: conta os alertas para o botão e guarda o que estiver digitado */}
      {ctx.visao === 'quadro' && <div className="acn-sacv-agenda-quadro" hidden={!agenda}>{ctx.agenda}</div>}
    </div>
  </>;

  const miolo = ctx.visao === 'lista' ? <Lista ctx={estreita ? { ...ctx, agenda: null } : ctx} aviso={<>{estreita && <div className="acn-sacv-agenda">{ctx.agenda}</div>}{aviso}</>} />
    : ctx.visao === 'quadro' ? <>
      <div className="acn-ajuda acn-sacv-dica" data-teste="dica-mover">
        <span>{toque ? 'Para mover uma OS, use o menu ⋯ do cartão > Mover para…' : 'Para mover uma OS, arraste o cartão para outra coluna ou use o menu ⋯ > Mover para…'}</span>
        {reprovadas > 0 && <Botao pequeno variante="discreto" title="Ficam fora do quadro: ver na lista, no filtro de status" onClick={() => verStatus('Reprovado')}>{reprovadas} OS reprovada(s) fora do quadro</Botao>}
        {canceladas > 0 && <Botao pequeno variante="discreto" title="Ficam fora do quadro e da lista: ver pelo filtro de status" onClick={() => verStatus(STATUS_OS_CANCELADA)}>{canceladas} OS cancelada(s) fora do quadro</Botao>}
      </div>
      <Quadro ctx={ctx} vazio={vazio} lotes={lotes} />
    </> : <div className="acn-sacv-pagina">{ctx.agenda}{aviso ?? <Tabela ctx={ctx} tempo={tempo} />}</div>;
  return { barra, miolo, rola: celular && ctx.visao !== 'lista' };
}
