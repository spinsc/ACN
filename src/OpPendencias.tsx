// ─────────────────────────────────────────────────────────────────────────────
// PENDÊNCIAS DE FABRICAÇÃO E COMPRA — o que segura a OP e como ela se libera
//
// Regra definida pelo usuário em 21/09/2026:
//   • o Almoxarifado NÃO fecha "Kit 100%" com demanda de Chicotes ou Compras
//     em aberto — nesse caso ele usa "Liberar com pendência", que continua
//     funcionando como sempre. A SERRALHERIA saiu dessa trava em 17/11/2026
//     (pedido do usuário): ela só segura a conclusão da Produção;
//   • com kit liberado com pendência, o PCP libera a produção normalmente;
//   • a Produção NÃO conclui a sua etapa enquanto a pendência não fechar;
//   • e uma pendência só fecha em TRÊS etapas:
//        1. o setor responsável conclui a demanda;
//        2. o Almoxarifado confirma o recebimento do material;
//        3. o PCP libera aquela pendência para a produção.
//   • enquanto isso, um checklist discreto mostra o que falta, até 100%.
//
// O que está ligado à OP quem responde é OpVinculos.ts. Aqui só se decide o
// que segura, em que etapa está, e se desenha o checklist.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useRef } from 'react';
import { bancoOp as supabase } from './banco';
import { vinculosDaOp } from './OpVinculos';
import { confirmar, mostrarAviso } from './Feedback';
import { explicarErroDoBanco } from './ErroDoBanco';
import { logChange } from './AuditSystem';
import { Botao, Faixa, hojeISO } from './Interface';
import { lerEntregasDosPedidos, chegadaDoPedido, frasePorFornecedor } from './ComprasEntregas';
import { esperandoQuem, previsaoDaPendencia, ROTULO_DO_RECEBI, ROTULO_DO_LIBERAR, type EtapasDaPendencia } from './PendenciaEspera';
import Icone from './Icone';
import { mdiCheck, mdiCheckboxMarkedOutline, mdiCheckboxBlankOutline, mdiCheckCircleOutline } from '@mdi/js';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';
import type { Livre } from './LivreTipos';

type Lista = Livre[] | null | undefined;

/** Setores cuja demanda em aberto segura a OP. Engenharia e Laboratório ficam
 *  de fora de propósito: são apoio e nem sempre a OP depende deles para sair. */
export const SETORES_QUE_SEGURAM = ['Serralheria', 'Chicotes', 'Compras'];

const norm = (s: unknown) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
/** Demanda/compra cancelada ou descartada não vai virar material nenhum —
 *  não é pendência, é trabalho que parou de existir. Achado em 23/09/2026:
 *  itens cancelados ficavam pedindo "recebimento pelo Almoxarifado" de algo
 *  que nunca seria fabricado, e a OP nunca mais fechava. */
const foiCancelada = (v: Livre) => /cancelad|descartad/.test(norm(v.status));

/** Pedido de desenvolvimento feito pelo PCP à Engenharia (Etapa 18c, 13/10/2026). Segura a OP como as demais pendências — decisão do usuário
 *  em 12/10/2026: a OP segue, o kit sai "com pendência" e a Produção só conclui quando a Engenharia entregar —, mas não tem material
 *  para o Almoxarifado receber: a etapa "almox recebeu" não se aplica e já vem cumprida. O desenvolvimento que a Engenharia abre por conta
 *  própria (outra origem) continua sendo só apoio, como sempre foi. */
export const ehDesenvolvimentoDoPcp = (v: Livre) => v?.tipo === 'engenharia_desenvolvimento' && v?.origem === 'pcp';

/** Compra com a OC já "Recebido" no Compras/Logística: quem conferiu e deu a entrada foi o próprio Almoxarifado, então a etapa "almox recebeu" já vem cumprida
 *  e não pede mais o clique em "Recebi" (decidido com o usuário em 27/10/2026, caso da OP D0793). Fabricação (Serralheria, Chicotes) continua pedindo o "Recebi". */
export const compraJaRecebida = (v: Livre) => (v?.setor === 'Compras' || v?.grupo === 'compra') && /^recebid/.test(norm(v?.statusBruto ?? v?.status));

/** Aviso "[COMPRA RECEBIDA]" que o Compras abre ao confirmar a compra (ComprasTab, criarDemandaComprasFinalizada): é só o acompanhamento do pedido, que já é
 *  uma pendência por conta própria (a compra). Como a demanda nasce "Pendente" e ninguém a fecha, ela segurava a conclusão da Produção para sempre — a OP D0793
 *  ficou travada com a OC já recebida (19/11/2026, relato do usuário). Não conta como pendência; o pedido de compra continua contando. */
const ehAvisoDeCompra = (v: Livre) => v?.grupo === 'demanda' && /^\s*\[COMPRA RECEBIDA\]/i.test(String(v?.titulo || ''));

const seguraAOp = (v: Livre) => {
  if (foiCancelada(v)) return false;
  if (ehAvisoDeCompra(v)) return false;
  if (v.tipo === 'engenharia_desenvolvimento') return v.origem === 'pcp';
  if (v.grupo === 'compra') return true;
  if (v.grupo !== 'demanda') return false;
  return SETORES_QUE_SEGURAM.some(s => norm(v.setor) === norm(s));
};

/** Etapas de uma pendência. `op.pendencias_kit[id]` guarda as etapas 2 e 3. */
export function etapasDaPendencia(v: Livre, op: Opl) {
  const reg = (op?.pendencias_kit || {})[v.id] || {};
  return {
    setor:    !v.aberto,                 // status da própria demanda
    recebido: ehDesenvolvimentoDoPcp(v) || compraJaRecebida(v) || !!reg.recebido,
    liberado: !!reg.liberado,
    quemRecebeu:  reg.recebido || null,
    quemLiberou:  reg.liberado || null,
  };
}
export const pendenciaFechada = (v: Livre, op: Opl) => {
  const e = etapasDaPendencia(v, op);
  return e.setor && e.recebido && e.liberado;
};

/** Pendências da OP: as demandas de fabricação/compra que ainda não fecharam
 *  as três etapas. Lista vazia = OP sem nada segurando. */
export function pendenciasDaOp(vinculos: Lista, op: Opl) {
  return (vinculos || []).filter(seguraAOp).filter((v: Livre) => !pendenciaFechada(v, op));
}

/** Quantas das 3 etapas já foram cumpridas, somando todas as pendências. */
export function progressoPendencias(vinculos: Lista, op: Opl) {
  const todas = (vinculos || []).filter(seguraAOp);
  if (!todas.length) return { total: 0, feitas: 0, pct: 100, pendentes: [] };
  // o pedido de desenvolvimento do PCP tem 2 etapas (a Engenharia entrega, o PCP libera): o recebimento do Almoxarifado não conta
  const feitas = todas.reduce((s: number, v: Livre) => {
    const e = etapasDaPendencia(v, op);
    return s + Number(e.setor) + (ehDesenvolvimentoDoPcp(v) ? 0 : Number(e.recebido)) + Number(e.liberado);
  }, 0);
  const total = todas.reduce((s: number, v: Livre) => s + (ehDesenvolvimentoDoPcp(v) ? 2 : 3), 0);
  return { total, feitas, pct: Math.round((feitas / total) * 100), pendentes: pendenciasDaOp(todas, op) };
}

/** Carrega as pendências de uma OP (usado pelas telas que precisam travar).
 *  12e80 (25/11/2026): `falhas` diz o NOME do que o banco recusou ler. Antes a leitura recusada virava "nenhuma pendência" e a Produção concluía a OP
 *  com compra e fabricação ainda em aberto: quem trava (a conclusão da Produção) tem de olhar `falhas` e NÃO seguir quando ela não está vazia. */
export async function carregarPendencias(op: Opl) {
  const falhas: string[] = [];
  const vinculos = await vinculosDaOp(op, falhas);
  const todas = vinculos.filter(seguraAOp);
  return { todas, abertas: pendenciasDaOp(todas, op), falhas: [...new Set(falhas)] };
}

/** A frase que as telas mostram quando a leitura das pendências foi recusada. */
export const frasePendenciasNaoLidas = (falhas: string[] | null | undefined) =>
  `Não foi possível conferir as pendências de fabricação e compra agora (não li: ${(falhas || []).join(', ')}). Por isso não dá para dizer que não há nenhuma — tente de novo.`;

/** Mensagem de bloqueio, ou '' quando pode seguir. */
export function motivoBloqueio(abertas: Lista, acao: string) {
  if (!abertas?.length) return '';
  const lista = abertas.map((v: Livre) => `• ${v.setor || 'Setor'}: ${v.titulo}`).join('\n');
  return `${acao} com ${abertas.length} pendência(s) de fabricação/compra em aberto:\n\n${lista}`;
}

// ── Gravação das etapas 2 e 3 ────────────────────────────────────────────────
async function marcarEtapa(op: Opl, vinculo: Livre, etapa: string, currentUser: UsuarioLogado, onFeito: (novo: Livre) => void) {
  const agora = new Date().toISOString();
  const atual = { ...(op.pendencias_kit || {}) };
  const reg = { ...(atual[vinculo.id] || {}) };
  reg[etapa] = { por: currentUser?.nome || currentUser?.email || '—', em: agora };
  atual[vinculo.id] = reg;
  // 12e80: o banco responde "ok, 0 linhas" a uma gravação que não pôde fazer; a etapa só vale como registrada se a linha voltou
  const { data: gravada, error } = await supabase.from('oples').update({ pendencias_kit: atual }).eq('id', op.id).select('id');
  if (error) { mostrarAviso('Não foi possível registrar: ' + explicarErroDoBanco(error), 'erro'); return false; }
  if (!gravada?.length) { mostrarAviso('Não foi possível registrar: o banco não alterou a OP (ela pode ter sido removida ou você não tem permissão). Nada foi registrado.', 'erro'); return false; }
  const texto = etapa === 'recebido'
    ? `Almoxarifado confirmou o recebimento de "${vinculo.titulo}" (${vinculo.setor || '—'}).`
    : `PCP liberou a pendência "${vinculo.titulo}" (${vinculo.setor || '—'}) para a produção.`;
  const { error: erroHist } = await supabase.from('logs_movimentacao_opl').insert([{
    opl_id: op.id, numero_opl: op.opl, setor: etapa === 'recebido' ? 'Almoxarifado' : 'PCP',
    evento: texto, status_anterior: op.status_geral, status_novo: op.status_geral,
    usuario_nome: currentUser?.nome, data_hora: agora,
  }]);
  if (erroHist) mostrarAviso('A etapa foi registrada, mas o histórico da OP não recebeu a linha desta etapa.', 'atencao');
  logChange({ module: etapa === 'recebido' ? 'almoxarifado' : 'pcp', entityType: 'oples', entityId: op.id,
    changeType: 'UPDATE', oldRow: { pendencias_kit: op.pendencias_kit }, newRow: { pendencias_kit: atual }, user: currentUser });
  onFeito?.(atual);
  return true;
}

/** O botão do próprio passo da pessoa está à mostra: o Almoxarifado vê "Confirmar: material recebido" quando o setor já concluiu e falta ele; o PCP vê "Liberar…" quando falta só ele. */
const temBotao = (modo: string, e: EtapasDaPendencia) =>
  (modo === 'almox' && e.setor && !e.recebido) || (modo === 'pcp' && e.setor && e.recebido && !e.liberado);

// ── Checklist discreto ───────────────────────────────────────────────────────
// 12e53 (09/10/2026): só aparência — a cor (âmbar enquanto falta, verde quando fecha) mora no design.css por [data-pnd]; a barra de andamento
// passou a ser um <progress> (antes era uma div com a largura escrita no código)
const Passo = ({ ok, texto, quem }: { ok: boolean; texto: React.ReactNode; quem?: Livre | null }) => (
  <span title={quem ? `${quem.por} · ${new Date(quem.em).toLocaleString('pt-BR')}` : undefined}
    className={'acn-pnd-passo' + (ok ? ' ok' : '')}>
    <Icone path={ok ? mdiCheckboxMarkedOutline : mdiCheckboxBlankOutline} size={13} /> {texto}
  </span>
);

/**
 * modo: 'almox'  → botão de confirmar recebimento
 *       'pcp'    → botão de liberar a pendência
 *       'ver'    → só leitura (Produção, dossiê, detalhe da OP)
 */
export function ChecklistPendencias({ op, vinculos, modo = 'ver', currentUser, onMudou, compacto = false }: { op?: Opl; vinculos?: Livre[]; modo?: string; currentUser: UsuarioLogado; onMudou?: (novo: Livre) => void; compacto?: boolean }) {
  const [reg, setReg] = useState(op?.pendencias_kit || {});
  const [salvando, setSalvando] = useState(null);
  const ocupado = useRef(false);   // 12e80: dois cliques no mesmo instante gravavam duas vezes (o botão só desliga depois do desenho)
  useEffect(() => { setReg(op?.pendencias_kit || {}); }, [op?.id, op?.pendencias_kit]);

  const opAtual = { ...op, pendencias_kit: reg } as Opl;
  const todas = (vinculos || []).filter(seguraAOp);
  if (!todas.length) return null;
  const { pct } = progressoPendencias(todas, opAtual);

  const agir = async (v: Livre, etapa: string) => {
    const pergunta = etapa === 'recebido'
      ? `Confirmar que o Almoxarifado recebeu "${v.titulo}"?`
      : `Liberar a pendência "${v.titulo}" para a produção?`;
    if (ocupado.current) return;
    ocupado.current = true;
    try {
      if (!await confirmar(pergunta)) return;
      setSalvando(v.id);
      await marcarEtapa(opAtual, v, etapa, currentUser, (novo) => { setReg(novo); onMudou?.(novo); });
    } catch (e) {
      mostrarAviso('Não foi possível registrar: ' + explicarErroDoBanco(e), 'erro');
    } finally {
      ocupado.current = false;
      setSalvando(null);
    }
  };

  return (
    <div className={'acn-pnd' + (compacto ? ' compacto' : '')} data-pnd={pct === 100 ? 'ok' : 'aberto'}>
      <div className="acn-pnd-cab">
        <span className="acn-pnd-tit">
          {pct === 100 ? <><Icone path={mdiCheckCircleOutline} size={13} /> Pendências resolvidas</> : `Pendências de fabricação/compra — ${pct}%`}
        </span>
        <progress className="acn-pnd-prog" value={pct} max={100} aria-label="Andamento das pendências" />
      </div>
      {todas.map((v: Livre) => {
        const e = etapasDaPendencia(v, opAtual);
        const fechada = e.setor && e.recebido && e.liberado;
        return (
          <div key={v.id} className={'acn-pnd-linha' + (fechada ? ' fechada' : '')}>
            <span className="acn-pnd-nome">
              <span className="acn-pnd-setor">{v.setor || '—'}</span> · {v.titulo}
            </span>
            <Passo ok={e.setor}    texto="setor concluiu" />
            {!ehDesenvolvimentoDoPcp(v) && <Passo ok={e.recebido} texto="almox recebeu"  quem={e.quemRecebeu} />}
            <Passo ok={e.liberado} texto="PCP liberou"    quem={e.quemLiberou} />
            {modo === 'almox' && e.setor && !e.recebido && (
              <Botao pequeno variante="primario" icone={salvando === v.id ? undefined : mdiCheck} onClick={() => agir(v, 'recebido')} disabled={salvando === v.id}>
                {salvando === v.id ? '...' : ROTULO_DO_RECEBI}
              </Botao>
            )}
            {modo === 'pcp' && e.setor && e.recebido && !e.liberado && (
              <Botao pequeno variante="primario" icone={salvando === v.id ? undefined : mdiCheck} onClick={() => agir(v, 'liberado')} disabled={salvando === v.id}>
                {salvando === v.id ? '...' : ROTULO_DO_LIBERAR}
              </Botao>
            )}
            {/* 4.5 (23/12/2026): em TODA tela do checklist, de quem é a vez e, para a compra que não chegou, quando deve chegar; some quando a pessoa tem o botão do próprio passo */}
            {(() => {
              const vez = !temBotao(modo, e) ? esperandoQuem(v, e) : null;
              const prev = previsaoDaPendencia(v, e, hojeISO());
              if (!vez && !prev) return null;
              return (
                <span className="acn-pnd-espera" data-teste="pnd-espera" data-quem={vez?.quem}>
                  {vez?.texto}
                  {prev && <>{vez ? ' · ' : ''}<span className="acn-pnd-prev" data-teste="pnd-previsao" data-atrasada={prev.atrasada ? 'sim' : undefined} title={prev.detalhe || undefined}>{prev.texto}</span></>}
                </span>
              );
            })()}
          </div>
        );
      })}
    </div>
  );
}

/** Carrega os vínculos e desenha o checklist — para telas que não têm a lista. */
export function ChecklistPendenciasAuto({ op, modo = 'ver', currentUser, onMudou, compacto = false }: { op?: Opl; modo?: string; currentUser: UsuarioLogado; onMudou?: (novo: Livre) => void; compacto?: boolean }) {
  const [vinculos, setVinculos] = useState<Livre[] | null>(null);
  const [falhas, setFalhas] = useState<string[]>([]);   // 12e80: o que o banco recusou ler; leitura recusada não vale como "nenhuma pendência"
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    if (!op?.id) return;
    let vivo = true;
    const lista: string[] = [];
    vinculosDaOp(op, lista)
      .then(v => { if (vivo) { setVinculos(v); setFalhas([...new Set(lista)]); } })
      .catch(() => { if (vivo) { setVinculos([]); setFalhas(['pendências da OP']); } });
    return () => { vivo = false; };
  }, [op?.id, tentativa]);
  if (!vinculos) return null;
  return (
    <>
      {falhas.length > 0 && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={() => { setVinculos(null); setTentativa(n => n + 1); }}>Tentar de novo</Botao>}>
          {frasePendenciasNaoLidas(falhas)}
        </Faixa>
      )}
      <ChecklistPendencias op={op} vinculos={vinculos} modo={modo} currentUser={currentUser}
        onMudou={onMudou} compacto={compacto} />
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ÍNDICE REVERSO — quais OPs têm pendência, numa consulta só
//
// O caminho normal (OpVinculos.vinculosDaOp) parte da OP e faz ~13 consultas.
// Para uma LISTA de OPs isso não serve, então aqui a busca é ao contrário:
// parte das demandas em aberto dos três setores e devolve as OPs que elas
// seguram. Duas consultas para a tela inteira.
// ─────────────────────────────────────────────────────────────────────────────
// 'Recebido'/'Recebida' é o encerramento da compra (a OC chegou): faltava aqui e o índice tratava a compra recebida como ainda aberta — a OP D0793
// ficou presa em "Aguardando Almox" com a OC recebida (27/10/2026): o kit 100% barrava e o painel "Recebimento de pendências" não mostrava o botão
// "Recebi", porque esse painel só lista o que o setor já concluiu. O dossiê da OP (OpVinculos.estaAberto) já lia "Recebido" como encerrado; os dois agora concordam.
const ENCERRADOS = ['Concluido', 'Concluído', 'Concluida', 'Concluída', 'Recebido', 'Recebida', 'Cancelada', 'Cancelado', 'Descartado'];
/** Cancelada/Descartado sai da lista de vez: não é pendência aguardando
 *  recebimento, é trabalho que não vai mais existir (ver foiCancelada acima). */
const CANCELADOS_RE = /cancelad|descartad/i;

export async function indicePendencias() {
  const mapa = new Map<string, Livre[]>() as Map<string, Livre[]> & { falhas: string[] };          // opId -> [{id, setor, titulo, aberto}]
  // 12e80 (25/11/2026): `mapa.falhas` = nomes do que o banco recusou ler. Antes a recusa virava "esta OP não tem pendência" (o Almoxarifado fechava o Kit 100% sem conferir):
  // quem trava com o índice tem de olhar `mapa.falhas` e não liberar enquanto ela não estiver vazia.
  mapa.falhas = [];
  const add = (opId: unknown, item: Livre) => {
    if (!opId || CANCELADOS_RE.test(item.statusBruto || '')) return;
    const k = String(opId);
    if (!mapa.has(k)) mapa.set(k, []);
    if (!mapa.get(k)!.some((x) => x.id === item.id)) mapa.get(k)!.push(item);
  };

  const [setoriais, avulsas, compras, desenvolvimentos] = await Promise.all([
    supabase.from('demandas_setoriais').select('id,opl_id,setor_destino,descricao,status,data_conclusao')
      .not('opl_id', 'is', null).in('setor_destino', SETORES_QUE_SEGURAM),
    supabase.from('demandas_avulsas').select('id,setor,titulo,status,vinculo_id,vinculos,data_fim,atualizado_em')
      .in('setor', SETORES_QUE_SEGURAM),
    supabase.from('pcp_pedidos_compra').select('id,vinculo_id,vinculo_tipo,numero_pedido,numero_oc,descricao_material,status_compra,data_prevista_recebimento,data_recebimento_real,data_conclusao,fornecedor,vencedoras,vencedora_id,tem_divergencia')
      .not('vinculo_id', 'is', null),
    // 18c: só os pedidos do PCP seguram a OP (o desenvolvimento aberto pela própria Engenharia segue sendo apoio)
    supabase.from('engenharia_desenvolvimento').select('id,opl_id,opl_ids,titulo,concluida,origem').eq('origem', 'pcp'),
  ]);

  [[setoriais, 'demandas dos setores'], [avulsas, 'demandas gerais'], [compras, 'compras'], [desenvolvimentos, 'pedidos de desenvolvimento']]
    .forEach(([r, nome]: any) => { if (r.error) mapa.falhas.push(nome); }); // any-ok: a lista mistura respostas de tabelas diferentes, só se lê o erro

  (setoriais.data || []).forEach(d => add(d.opl_id, {
    id: d.id, setor: d.setor_destino, titulo: d.descricao || `Demanda ${d.setor_destino}`,
    aberto: !ENCERRADOS.includes(String(d.status || '')), statusBruto: d.status, concluidoEm: d.data_conclusao || null,
  }));

  (avulsas.data || []).forEach(d => {
    const item = { id: d.id, setor: d.setor, titulo: d.titulo || `Demanda ${d.setor}`,
      aberto: !ENCERRADOS.includes(String(d.status || '')), statusBruto: d.status, concluidoEm: d.data_fim || d.atualizado_em || null };
    add(d.vinculo_id, item);
    (Array.isArray(d.vinculos) ? d.vinculos : []).forEach(v => { if (v?.tipo === 'op' || !v?.tipo) add(v?.id, item); });
  });

  (desenvolvimentos.data || []).forEach(d => {
    // um pedido vale para a OP ou para as unidades de um lote (opl_ids); `semRecebimento`: não há material para o Almoxarifado receber
    const ids = (Array.isArray(d.opl_ids) && d.opl_ids.length ? d.opl_ids : [d.opl_id]).filter(Boolean);
    ids.forEach(opId => add(opId, {
      id: d.id, setor: 'Engenharia', titulo: d.titulo || 'Desenvolvimento',
      aberto: !d.concluida, statusBruto: d.concluida ? 'Concluído' : 'Em desenvolvimento',
      tipo: 'engenharia_desenvolvimento', origem: 'pcp', semRecebimento: true,
    }));
  });

  // E4 (17/11/2026): pedido com mais de um fornecedor diz, por fornecedor, o que já chegou e quando chega o resto. A pendência continua sendo do PEDIDO
  // (o kit só fecha com tudo em mãos); a data de previsão é a da última entrega que falta, e a frase por fornecedor vai na dica. Leitura recusada só tira a frase: a trava não depende dela.
  const entregasDosPedidos = await lerEntregasDosPedidos((compras.data || []).filter(c => c.vinculo_tipo !== 'estoque'));
  const hoje = hojeISO();

  (compras.data || []).forEach(c => {
    // Reposição de estoque tem no `vinculo_id` o id do ITEM, não de uma OP
    // (ver Estoque.tsx). Sem esta guarda ela entrava no índice pendurada num
    // id que não é OP nenhuma — hoje só lixo, mas é o tipo de coisa que vira
    // pendência fantasma quando alguém mudar o vínculo (24/09/2026).
    if (c.vinculo_tipo === 'estoque') return;
    add(c.vinculo_id, {
      id: c.id, setor: 'Compras', titulo: c.descricao_material || c.numero_pedido || 'Pedido de compra',
      aberto: !ENCERRADOS.includes(String(c.status_compra || '')), statusBruto: c.status_compra,
      // previsão de chegada (mostrada na fila do Almoxarifado) e quando chegou (para o alerta de pendência sanada, 27/10/2026)
      ...(() => {
        const previsaoDoPedido = c.data_prevista_recebimento ? String(c.data_prevista_recebimento).slice(0, 10) : null;
        const ch = chegadaDoPedido(c, entregasDosPedidos.linhas, hoje);
        if (!ch.varias) return { previsao: previsaoDoPedido };
        if (entregasDosPedidos.erro) return { previsao: previsaoDoPedido, detalhe: 'não foi possível ler a data de cada fornecedor agora' };
        return { previsao: ch.distante || previsaoDoPedido, detalhe: frasePorFornecedor(ch.entregas, hoje) };
      })(),
      concluidoEm: c.data_recebimento_real || c.data_conclusao || null, numero: c.numero_oc || c.numero_pedido || null,
    });
  });

  return mapa;
}

/** O registro das etapas 2 e 3 de uma pendência do índice. Para o pedido de desenvolvimento do PCP (`semRecebimento`) o "recebido" já vem cumprido. */
const registroDaPendencia = (p: Livre, op: Opl) => {
  const reg = { ...((op?.pendencias_kit || {})[p.id] || {}) };
  if (p.semRecebimento && !reg.recebido) reg.recebido = { por: 'não se aplica', em: null };
  if (compraJaRecebida(p) && !reg.recebido) reg.recebido = { por: 'compra recebida', em: null };
  return reg;
};

/** A Serralheria NÃO trava o kit (pedido do usuário em 17/11/2026): a peça de serralheria é fabricada para a OP e chega à produção por conta
 *  própria, então o Almoxarifado fecha o Kit 100% (e embala o envio) com a demanda dela ainda aberta. Ela segue sendo pendência da OP: o
 *  checklist continua mostrando as três etapas e a Produção só conclui quando ela fechar (travaConclusaoProducao não foi mexida). */
export const naoTravaOKit = (p: Livre) => norm(p?.setor) === 'serralheria';

/** O Almoxarifado só fecha "Kit 100%" quando tem tudo em mãos: nenhuma demanda
 *  de Chicotes, Compras ou desenvolvimento do PCP pode estar em aberto nem esperando o recebimento. */
export function travaKit100(pendenciasDaOp: Lista, op: Opl) {
  const faltando = (pendenciasDaOp || []).filter((p: Livre) => {
    if (naoTravaOKit(p)) return false;
    const reg = registroDaPendencia(p, op);
    return p.aberto || !reg.recebido;
  });
  return faltando;
}

/** Só os itens que o SETOR JÁ CONCLUIU e ainda esperam o Almoxarifado confirmar
 *  o recebimento — a etapa que só ele cumpre. Diferente de travaKit100 (que
 *  também lista o que o setor ainda nem terminou): aqui é só o que dá pra agir
 *  agora. Usado no painel de OPs que já saíram do kiting (ver AlmoxarifadoTab). */
export function travaRecebimento(pendenciasDaOp: Lista, op: Opl) {
  return (pendenciasDaOp || []).filter((p: Livre) => {
    const reg = registroDaPendencia(p, op);
    return !p.aberto && !reg.recebido;
  });
}

/** Só o que o PCP pode fazer AGORA: o setor já concluiu, o Almoxarifado já recebeu e falta o "PCP
 *  liberou". É a mesma condição do botão "✔ Liberar" do checklist, para a tela do PCP contar quantas
 *  OPs pedem ação dele e quantas só aguardam outro setor (Etapa 9 do plano de UX, 30/09/2026). */
export function liberaveisPeloPcp(pendenciasDaOp: Lista, op: Opl) {
  return (pendenciasDaOp || []).filter((p: Livre) => {
    const reg = registroDaPendencia(p, op);
    return !p.aberto && !!reg.recebido && !reg.liberado;
  });
}

/** A Produção só conclui com as três etapas cumpridas em todas as pendências. */
export function travaConclusaoProducao(pendenciasDaOp: Lista, op: Opl) {
  return (pendenciasDaOp || []).filter((p: Livre) => {
    const reg = registroDaPendencia(p, op);
    return p.aberto || !reg.recebido || !reg.liberado;
  });
}

export const textoFaltando = (faltando: Lista) =>
  (faltando || []).map((p: Livre) => `• ${p.setor}: ${p.titulo}`).join('\n');
