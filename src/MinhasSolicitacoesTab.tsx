// ─────────────────────────────────────────────────────────────────────────────
// MINHAS SOLICITAÇÕES
//
// Pedido do usuário em 05/10/2026: uma tela só para acompanhar o que a PESSOA pediu — demanda para um setor
// ou compra — e só o dela. Quem abre uma solicitação ficava sem lugar para ver se andou: ela cai na tela do
// setor de destino e some da vista de quem pediu. (A tela "Demandas gerais" já tem uma lista das demandas
// avulsas, mas ela mostra também a equipe para gerente e Admin e não traz as compras.)
//
// Regra: aqui ninguém vê solicitação de outra pessoa, nem Admin nem gerente — o filtro é sempre pelo
// e-mail de quem está logado (e, nas análises, que guardam o nome, pelo nome).
//
// O que entra: compras (pcp_pedidos_compra), demandas para setores (demandas_avulsas e demandas_setoriais,
// inclusive as abertas a partir de uma OP) e pedidos de análise (analise_solicitacoes, de Licitações/CRM).
// Só leitura: para agir, o botão leva ao módulo certo (hoje, a compra abre no Compras).
//
// 02/12/2026 (pedido do usuário): (1) aba "Devolvidas": o Compras devolve o pedido com um motivo e quem pediu corrige aqui e devolve ao Compras;
// (2) quem pediu cancela a compra (o pedido inteiro ou só um item) em qualquer etapa até "Aprovado"; (3) entram também as demandas em que a pessoa
// foi marcada como participante (envolvida) por quem as abriu, só para acompanhar: não se cancela demanda de outra pessoa por aqui.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { bancoMencoes as supabase, bancoCompras } from './banco';
import { useAbaNoEndereco } from './AbaNoEndereco';
import type { Livre } from './LivreTipos';
import type { PedidoCompra } from './PedidoCompraTipo';
import type { UsuarioLogado } from './UsuarioLogado';
import { DEVOLVIDA, podeCancelarPedido, podeCancelarItem, solicitanteAindaCancela, frasePosCancelamentoDeItem } from './ComprasDevolucao';
import { anexarValoresDosPedidos } from './PedidoValores';
import Icone from './Icone';
import { Botao, Chips, Selo, Faixa, Abas, MenuAcoes, diaBR, type Familia } from './Interface';
import { lerEntregas, entregasDoPedido, temEntrega } from './ComprasEntregas';
import { PrevisaoDoPedido } from './ComprasEntregasView';
import { abrirVinculo, TIPO_LABEL } from './VinculoPicker';
// 10/11/2026 (pedido do usuário): o "Ver" mostra TUDO o que a pessoa preencheu ao pedir, usando as mesmas peças das telas dos setores
import { ItensDemandaView, vinculosDaDemanda, enderecoDoLink } from './DemandaItens';
import { membrosDe } from './DemandaExtras';
import { caminhoDoValor } from './ArquivoPrivadoRegras';
import { LinkDeArquivo, GrupoDeArquivos } from './ArquivoPrivadoTela';
import { TIPOS_DE_CUSTO, FORMAS_DE_PAGAMENTO } from './PagamentoDeTerceiro';
import { lerReservasDaDemanda } from './ViagemReservas';
import { imprimirOrdemDoSolicitante, temOrdemParaImprimir, tituloDaOrdem } from './OrdemDoSolicitante';
import { combinaBusca } from './SearchUtils';
import { prioridadeDoPedido, observacoesSemPrioridade } from './PedidoDaFaltaDaOp';
import { mdiClipboardListOutline, mdiCartOutline, mdiClipboardTextOutline, mdiMagnify, mdiRefresh, mdiOpenInNew, mdiPrinterOutline } from '@mdi/js';

const LIMITE = 300;

/** Uma linha da lista: compra, demanda ou análise de quem está logado. `bruto` é a linha como veio do banco (cada tabela traz colunas diferentes, lidas por nome). */
type Solicitacao = {
  chave: string; tipo: 'compra' | 'demanda' | 'analise'; numero: string; titulo: string; resumo: string; para: string;
  situacao: string; familia: Familia; aberta: boolean; devolucao?: { por: string; em: string } | null;
  criadoEm: string; movimentoEm: string; prazo: string | null; responsavel: string; bruto: Livre;
  origemTabela?: 'avulsa' | 'setorial'; participante?: boolean; aberta_por?: string;
};
/** O que a janela de detalhe lê de outras tabelas (anexos, veículo da frota, entrega de cada fornecedor). */
type Extras = {
  pronto: boolean; anexos: Livre[]; reservas: Livre[]; frota: Record<string, Livre>; erros: string[];
  entregas: Awaited<ReturnType<typeof lerEntregas>>['linhas']; entregasLidas: boolean;
};

// as janelas de corrigir e cancelar moram no ComprasFluxo (grande): só baixam quando a pessoa clica
const ModalCancelarSolicitacao = React.lazy(() => import('./ComprasFluxo').then(m => ({ default: m.ModalDescartar })));
const ModalCancelarItem = React.lazy(() => import('./ComprasFluxo').then(m => ({ default: m.ModalCancelarItem })));
const ModalCorrigirDevolucao = React.lazy(() => import('./ComprasFluxo').then(m => ({ default: m.ModalCorrigirDevolucao })));
const ModalEditarSolicitacao = React.lazy(() => import('./ComprasFluxo').then(m => ({ default: m.ModalEditarSolicitacao })));

// % e _ são curingas do ilike: o e-mail "ana_silva@x.com" casaria com "anaXsilva@x.com" — escapa, e depois confere igualdade exata
const escaparLike = (t: string) => String(t).replace(/[\\%_]/g, m => '\\' + m);

const TIPO_ROTULO: Record<string, string> = { compra: 'Compra', demanda: 'Demanda', analise: 'Análise' };
const TIPO_FAMILIA: Record<string, Familia> = { compra: 'marca', demanda: 'info', analise: 'neutro' };

// Compra: a mesma régua do quadro do Compras — Recebido e Descartada encerram
const COMPRA_FAMILIA: Record<string, Familia> = {
  'Pendente': 'atencao', 'Em Andamento': 'info', 'Aguardando Aprovação': 'marca', 'Aprovado': 'info',
  'Comprado': 'ok', 'Recebido': 'ok', 'Descartada': 'erro', 'Devolvida': 'erro',
};
const demandaAberta = (st: string) => !/conclu|cancel/i.test(String(st || ''));
const demandaFamilia = (st: string) => {
  const t = String(st || '').toLowerCase();
  if (/conclu/.test(t)) return 'ok';
  if (/cancel/.test(t)) return 'neutro';
  if (/andamento|execu/.test(t)) return 'info';
  return 'atencao';
};

const dh = (v: string | null | undefined) => v ? new Date(v).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';
const primeiraLinha = (t: unknown) => String(t || '').split('\n').map(s => s.trim()).filter(Boolean)[0] || '';
// compra: o texto começa pelo título, que às vezes é só "COMPRA"; as duas primeiras linhas dizem mais (o título e o 1º item)
const duasLinhas = (t: unknown) => String(t || '').split('\n').map(s => s.trim()).filter(Boolean).slice(0, 2).join(' — ').slice(0, 140);

export default function MinhasSolicitacoesTab({ currentUser }: { currentUser: UsuarioLogado }) {
  const [itens, setItens] = useState<Solicitacao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erros, setErros] = useState<string[]>([]);
  const [tipo, setTipo] = useState('');
  const [situacao, setSituacao] = useState('abertas');
  const [busca, setBusca] = useState('');
  const [ver, setVer] = useState<Solicitacao | null>(null);
  const [truncou, setTruncou] = useState(false);
  const [aba, setAba] = useAbaNoEndereco({ tela: 'minhas_solicitacoes' });
  const [acao, setAcao] = useState<{ tipo: 'cancelar' | 'item' | 'corrigir' | 'editar'; pedido: PedidoCompra } | null>(null);
  const [abrindo, setAbrindo] = useState('');

  const email = String(currentUser?.email || '').trim().toLowerCase();
  const nome = String(currentUser?.nome || '').trim();
  const verValores = currentUser?.ver_valores !== false;

  const carregar = useCallback(async () => {
    setCarregando(true);
    if (!email) { setItens([]); setErros(['Seu usuário não tem e-mail cadastrado, então não consigo achar o que você pediu.']); setCarregando(false); return; }
    const padrao = escaparLike(email);
    const meu = (x: Livre) => String(x?.criado_por || '').trim().toLowerCase() === email;
    // participante = alguém marcou esta pessoa como envolvida na demanda (a lista `membros` guarda o e-mail e, nas marcações novas, o ID da pessoa)
    const idPessoa = String(currentUser?.id || '');
    const colunasDaDemanda = 'id,titulo,descricao,setor,status,prioridade,prazo,criado_em,atualizado_em,responsavel_nome,vinculo_tipo,vinculo_id,vinculo_descricao,vinculos,itens,informacoes,motivo_cancelamento,cancelada_em,cancelada_por,criado_por,criado_por_nome,observacoes,centro_custo,pintura,pintura_tipo,membros,pagamento_terceiro,etapas,data_inicio,data_fim';
    const [c, da, ds, an, pe, pi] = await Promise.all([
      supabase.from('pcp_pedidos_compra')
        .select('id,numero_pedido,descricao_material,quantidade,status_compra,comprador_nome,fornecedor,valor_compra,prazo_entrega,data_prevista_recebimento,data_criacao,ultima_movimentacao_em,vinculo_tipo,vinculo_descricao,opl,numero_oc,centro_custo,motivo_descarte,reprocessos,observacoes_compra,itens,criado_por,criado_por_nome,criado_por_setor,link_url,observacoes,data_recebimento_real,forma_recebimento,coletado_em,vencedoras,vencedora_id,tem_divergencia,status_antes_devolucao,motivo_devolucao,devolvida_em,corrigida_em')
        .ilike('criado_por', padrao).order('data_criacao', { ascending: false }).limit(LIMITE),
      supabase.from('demandas_avulsas')
        .select('id,titulo,descricao,setor,status,prioridade,prazo,criado_em,atualizado_em,responsavel_nome,vinculo_tipo,vinculo_id,vinculo_descricao,vinculos,itens,informacoes,motivo_cancelamento,cancelada_em,cancelada_por,criado_por,criado_por_nome,observacoes,centro_custo,pintura,pintura_tipo,membros,pagamento_terceiro,etapas,data_inicio,data_fim')
        .ilike('criado_por', padrao).order('criado_em', { ascending: false }).limit(LIMITE),
      supabase.from('demandas_setoriais')
        .select('id,numero_demanda,setor_destino,setor_origem,descricao,status,prioridade,data_abertura,data_inicio,data_conclusao,updated_at,responsavel_nome,numero_opl,opl,chassi,tipo_solicitacao,quantidade,unidade,logs_demanda,criado_por,criado_por_nome,observacoes_execucao,centro_custo,anexos,valor_compra,data_prevista_recebimento,sac_os_id')
        .ilike('criado_por', padrao).order('data_abertura', { ascending: false }).limit(LIMITE),
      supabase.from('analise_solicitacoes')
        .select('id,origem,origem_titulo,origem_numero,status,criado_por,criado_em,cancelada_em,cancelada_por,motivo_cancelamento,analise_setores(setor,status,analisado_em,analisado_por)')
        .in('criado_por', [nome, email].filter(Boolean)).order('criado_em', { ascending: false }).limit(LIMITE),
      supabase.from('demandas_avulsas').select(colunasDaDemanda).contains('membros', JSON.stringify([{ email }])).order('criado_em', { ascending: false }).limit(LIMITE),
      idPessoa ? supabase.from('demandas_avulsas').select(colunasDaDemanda).contains('membros', JSON.stringify([{ pessoa_id: idPessoa }])).order('criado_em', { ascending: false }).limit(LIMITE) : Promise.resolve({ data: [], error: null }),
    ]);
    const falhas: string[] = [];
    // o aviso de cada leitura que falhou sai uma vez só (as duas leituras de participante têm o mesmo nome)
    const ler = (r: { error: { message: string } | null; data: unknown }, quem: string): Livre[] => { if (r.error) { const f = `${quem}: ${r.error.message}`; if (!falhas.includes(f)) falhas.push(f); return []; } return (r.data || []) as Livre[]; };
    const comprasLidas = await anexarValoresDosPedidos(ler(c, 'compras'));   // V3b: o valor da compra mora em `pcp_pedidos_compra_valores`
    if (comprasLidas.erro) falhas.push(`valores das compras: ${comprasLidas.erro}`);
    const comprasLista = comprasLidas.pedidos.filter(meu);
    const avulsas = ler(da, 'demandas').filter(meu);
    const idsMinhas = new Set(avulsas.map((d: Livre) => d.id));
    const participando: Livre[] = [];
    for (const d of [...ler(pe, 'demandas em que você é participante'), ...ler(pi, 'demandas em que você é participante')]) {
      if (idsMinhas.has(d.id)) continue;   // a mesma demanda vem pelo e-mail e pelo ID
      idsMinhas.add(d.id); participando.push(d);
    }
    const setoriais = ler(ds, 'demandas dos setores').filter(meu);
    const analises = ler(an, 'análises');
    setTruncou([c, da, ds, an, pe, pi].some(r => (r.data || []).length >= LIMITE));
    // quem devolveu a compra e quando: do histórico do pedido (a devolução mais recente de cada uma)
    const devolucoes: Record<string, { por: string; em: string }> = {};
    const idsDevolvidas = comprasLista.filter((p: Livre) => p.status_compra === DEVOLVIDA).map((p: Livre) => p.id);
    if (idsDevolvidas.length) {
      const h = await bancoCompras.from('pcp_pedidos_compra_historico').select('pedido_id,usuario_nome,criado_em').eq('tipo', 'devolucao').in('pedido_id', idsDevolvidas).order('criado_em', { ascending: false });
      if (h.error) falhas.push('quem devolveu a compra: ' + h.error.message);
      else for (const x of h.data || []) if (!devolucoes[x.pedido_id]) devolucoes[x.pedido_id] = { por: x.usuario_nome || 'Compras', em: x.criado_em };
    }

    const lista: Solicitacao[] = [];
    for (const p of comprasLista) {
      const aberta = !['Recebido', 'Descartada'].includes(p.status_compra);
      lista.push({
        chave: 'c' + p.id, tipo: 'compra', numero: p.numero_pedido, titulo: duasLinhas(p.descricao_material) || p.numero_pedido,
        resumo: p.vinculo_descricao || p.opl || '', para: 'Compras', situacao: p.status_compra, familia: COMPRA_FAMILIA[p.status_compra] || 'neutro', aberta, devolucao: devolucoes[p.id] || null,
        criadoEm: p.data_criacao, movimentoEm: p.ultima_movimentacao_em || p.data_criacao,
        prazo: p.data_prevista_recebimento || p.prazo_entrega, responsavel: p.comprador_nome, bruto: p,
      });
    }
    for (const d of avulsas) {
      lista.push({
        chave: 'a' + d.id, tipo: 'demanda', numero: '', titulo: d.titulo || '(sem título)', resumo: d.vinculo_descricao || primeiraLinha(d.descricao),
        para: d.setor, situacao: d.status, familia: demandaFamilia(d.status), aberta: demandaAberta(d.status),
        criadoEm: d.criado_em, movimentoEm: d.atualizado_em || d.criado_em, prazo: d.prazo, responsavel: d.responsavel_nome, bruto: d, origemTabela: 'avulsa',
      });
    }
    for (const d of participando) {
      lista.push({
        chave: 'p' + d.id, tipo: 'demanda', numero: '', titulo: d.titulo || '(sem título)', resumo: d.vinculo_descricao || primeiraLinha(d.descricao),
        para: d.setor, situacao: d.status, familia: demandaFamilia(d.status), aberta: demandaAberta(d.status), participante: true, aberta_por: d.criado_por_nome || d.criado_por,
        criadoEm: d.criado_em, movimentoEm: d.atualizado_em || d.criado_em, prazo: d.prazo, responsavel: d.responsavel_nome, bruto: d, origemTabela: 'avulsa',
      });
    }
    for (const d of setoriais) {
      lista.push({
        chave: 's' + d.id, tipo: 'demanda', numero: d.numero_demanda || '', titulo: primeiraLinha(String(d.descricao || '').replace(/^\[AJUSTE\]\s*/, '')) || '(sem descrição)',
        resumo: d.numero_opl ? 'OP ' + d.numero_opl : '', para: d.setor_destino, situacao: d.status, familia: demandaFamilia(d.status), aberta: demandaAberta(d.status),
        criadoEm: d.data_abertura, movimentoEm: d.data_conclusao || d.updated_at || d.data_abertura, prazo: null, responsavel: d.responsavel_nome, bruto: d, origemTabela: 'setorial',
      });
    }
    for (const a of analises) {
      const sets = a.analise_setores || [];
      const feitos = sets.filter((s: Livre) => s.status === 'analisado').length;
      const fam = a.status === 'finalizada' ? 'ok' : a.status === 'cancelada' ? 'neutro' : 'info';
      const rot = a.status === 'finalizada' ? 'Finalizada' : a.status === 'cancelada' ? 'Cancelada' : `Em andamento (${feitos}/${sets.length || 0})`;
      lista.push({
        chave: 'n' + a.id, tipo: 'analise', numero: a.origem_numero || '', titulo: a.origem_titulo || '(sem título)', resumo: a.origem === 'crm' ? 'CRM' : 'Licitação',
        para: [...new Set(sets.map((s: Livre) => s.setor))].join(', ') || '—', situacao: rot, familia: fam, aberta: a.status === 'em_andamento',
        criadoEm: a.criado_em, movimentoEm: a.cancelada_em || a.criado_em, prazo: null, responsavel: '', bruto: a,
      });
    }
    lista.sort((x, y) => String(y.movimentoEm || '').localeCompare(String(x.movimentoEm || '')));
    setItens(lista); setErros(falhas); setCarregando(false);
  }, [email, nome, currentUser?.id]);

  useEffect(() => { carregar(); }, [carregar]);

  const contagem = useMemo(() => ({
    '': itens.length, compra: itens.filter(i => i.tipo === 'compra').length,
    demanda: itens.filter(i => i.tipo === 'demanda').length, analise: itens.filter(i => i.tipo === 'analise').length,
  }), [itens]);

  const visiveis = useMemo(() => itens.filter(i =>
    (!tipo || i.tipo === tipo)
    && (situacao === 'todas' || (situacao === 'abertas' ? i.aberta : !i.aberta))
    && (!busca.trim() || combinaBusca(`${i.numero} ${i.titulo} ${i.resumo} ${i.para} ${i.situacao} ${i.responsavel}`, busca))
  ), [itens, tipo, situacao, busca]);

  const emAberto = itens.filter(i => i.aberta).length;
  const devolvidas = useMemo(() => itens.filter(i => i.tipo === 'compra' && i.situacao === DEVOLVIDA), [itens]);

  // lê o pedido inteiro na hora (as janelas do Compras precisam de todas as colunas e do valor) e abre a janela pedida
  const abrirAcao = async (tipo: 'cancelar' | 'item' | 'corrigir' | 'editar', item: Livre) => {
    setAbrindo(item.chave + tipo);
    const { data, error } = await supabase.from('pcp_pedidos_compra').select('*').eq('id', item.bruto.id).maybeSingle();
    if (error || !data) { setAbrindo(''); alert('Não foi possível ler a solicitação: ' + (error?.message || 'ela não foi encontrada') + '. Nada foi alterado.'); return; }
    const lida = await anexarValoresDosPedidos([data]);
    setAbrindo('');
    if (lida.erro) { alert('Não foi possível ler os valores da solicitação: ' + lida.erro + '. Nada foi alterado.'); return; }
    setAcao({ tipo, pedido: lida.pedidos[0] as PedidoCompra });
  };
  const aposAcao = () => { setAcao(null); carregar(); };
  // o que a pessoa pode fazer com a compra que pediu (a regra é a mesma do banco: até "Aprovado"; devolvida também)
  const acoesDaCompra = (i: Livre) => {
    if (i.tipo !== 'compra') return [];
    const p = i.bruto;
    return [
      { rotulo: 'Corrigir e devolver ao Compras', onClick: () => abrirAcao('corrigir', i), oculto: p.status_compra !== DEVOLVIDA },
      { rotulo: 'Editar solicitação', onClick: () => abrirAcao('editar', i), oculto: !solicitanteAindaCancela(p) },
      { rotulo: 'Cancelar um item', onClick: () => abrirAcao('item', i), perigo: true, oculto: !podeCancelarItem(p, false, true) },
      { rotulo: 'Cancelar solicitação', onClick: () => abrirAcao('cancelar', i), perigo: true, oculto: !podeCancelarPedido(p, false, true) },
    ];
  };

  return (
    <div>
      <div className="sec-card">
        <div className="sec-hdr">
          <span className="acn-cab-titulo"><Icone path={mdiClipboardListOutline} size={16} /> Minhas solicitações ({aba === 'devolvidas' ? devolvidas.length : visiveis.length})</span>
          <div className="acn-cab-filtros">
            <Botao pequeno icone={mdiRefresh} onClick={carregar} disabled={carregando}>Atualizar</Botao>
          </div>
        </div>
        <div className="sec-body">
          <Abas ativa={aba} onChange={setAba} itens={[
            { id: 'solicitacoes', rotulo: 'Solicitações' },
            { id: 'devolvidas', rotulo: 'Devolvidas', contagem: devolvidas.length || null, titulo: 'Compras que o Compras devolveu para você corrigir' },
          ]} />
          {aba === 'devolvidas' ? <>
            <div className="acn-ajuda">Compras que o Compras devolveu para você corrigir. Ajuste o pedido e devolva: ele volta para a fila do Compras com a marca "Corrigido pelo solicitante", mantendo as cotações já feitas dos itens que ficam.</div>
            {erros.map((e, i) => <Faixa key={i} tom="erro">Não foi possível ler: {e}. A lista pode estar incompleta.</Faixa>)}
            {carregando ? <div className="acn-empty">Carregando…</div> : devolvidas.length === 0 ? (
              erros.length ? null : <div className="acn-empty">Nenhuma solicitação devolvida. Quando o Compras devolver uma, ela aparece aqui.</div>
            ) : devolvidas.map(i => (
              <div key={i.chave} className="acn-ms-devolvida">
                <div className="acn-ms-devolvida-cab">
                  <strong className="acn-forte">{i.numero ? i.numero + ' · ' : ''}{i.titulo}</strong>
                  <Selo familia="erro">Devolvida</Selo>
                </div>
                <Faixa tom="erro">
                  <strong>Motivo da devolução:</strong> {i.bruto.motivo_devolucao || 'não informado'}
                  {i.devolucao ? <span className="acn-fraco"> — {i.devolucao.por}, {dh(i.devolucao.em)}</span> : i.bruto.devolvida_em ? <span className="acn-fraco"> — {dh(i.bruto.devolvida_em)}</span> : null}
                </Faixa>
                <div className="acn-acoes-linha quebra">
                  <Botao variante="primario" disabled={!!abrindo} onClick={() => abrirAcao('editar', i)}>{abrindo === i.chave + 'editar' ? 'Abrindo…' : 'Editar solicitação'}</Botao>
                  <Botao variante="primario" disabled={!!abrindo} onClick={() => abrirAcao('corrigir', i)}>{abrindo === i.chave + 'corrigir' ? 'Abrindo…' : 'Corrigir e devolver ao Compras'}</Botao>
                  {podeCancelarItem(i.bruto as PedidoCompra, false, true) && <Botao variante="perigo-sec" disabled={!!abrindo} onClick={() => abrirAcao('item', i)}>Cancelar um item</Botao>}
                  <Botao variante="perigo-sec" disabled={!!abrindo} onClick={() => abrirAcao('cancelar', i)}>Cancelar solicitação</Botao>
                  <Botao onClick={() => setVer(i)}>Ver</Botao>
                </div>
              </div>
            ))}
          </> : <>
          {devolvidas.length > 0 && (
            <Faixa tom="erro" acao={<Botao pequeno onClick={() => setAba('devolvidas')}>Ver devolvidas</Botao>}>
              {devolvidas.length === 1 ? 'Uma compra sua foi devolvida pelo Compras' : `${devolvidas.length} compras suas foram devolvidas pelo Compras`} e espera sua correção.
            </Faixa>
          )}
          <div className="acn-ajuda">O que <strong>você</strong> pediu: demandas para os setores, compras e análises, mais as demandas em que alguém marcou você como participante. {emAberto ? `${emAberto} em aberto.` : 'Nada em aberto.'}</div>

          <div className="acn-ms-filtros">
            <label className="acn-ms-busca">
              <Icone path={mdiMagnify} size={16} />
              <input className="acn-input" placeholder="Buscar por número, título, setor, situação…" value={busca} onChange={e => setBusca(e.target.value)} />
            </label>
            <Chips rotulo="Tipo" ativo={tipo} onChange={setTipo} itens={[
              { id: '', rotulo: 'Todas', contagem: contagem[''] },
              { id: 'compra', rotulo: 'Compras', icone: mdiCartOutline, contagem: contagem.compra },
              { id: 'demanda', rotulo: 'Demandas', icone: mdiClipboardTextOutline, contagem: contagem.demanda },
              { id: 'analise', rotulo: 'Análises', icone: mdiMagnify, contagem: contagem.analise },
            ]} />
            <Chips rotulo="Situação" ativo={situacao} onChange={setSituacao} itens={[
              { id: 'abertas', rotulo: 'Em aberto' }, { id: 'encerradas', rotulo: 'Encerradas' }, { id: 'todas', rotulo: 'Todas' },
            ]} />
          </div>

          {erros.map((e, i) => <Faixa key={i} tom="erro">Não foi possível ler: {e}. A lista pode estar incompleta.</Faixa>)}
          {truncou && <Faixa tom="atencao">Mostrando só as {LIMITE} mais recentes de cada tipo. Use a busca para achar as mais antigas.</Faixa>}

          {carregando ? (
            <div className="acn-empty">Carregando…</div>
          ) : visiveis.length === 0 ? (
            erros.length ? null : <div className="acn-empty">
              {itens.length === 0 ? 'Você ainda não abriu nenhuma solicitação.' : 'Nenhuma solicitação com este filtro.'}
            </div>
          ) : (
            <div className="acn-rolagem">
              <table className="acn-tabela acn-compacta">
                <thead><tr>
                  <th>Tipo</th><th>Solicitação</th><th>Para</th><th>Situação</th><th>Aberta em</th><th>Última movimentação</th><th>Prazo</th><th />
                </tr></thead>
                <tbody>
                  {visiveis.map(i => (
                    <tr key={i.chave}>
                      <td><Selo familia={TIPO_FAMILIA[i.tipo]} ponto={false}>{TIPO_ROTULO[i.tipo]}</Selo></td>
                      <td className="acn-texto-longo">
                        <strong className="acn-forte">{i.numero ? i.numero + ' · ' : ''}{i.titulo}</strong>
                        {i.participante && <div><Selo familia="info" ponto={false} title={i.aberta_por ? 'Aberta por ' + i.aberta_por : undefined}>Você é participante{i.aberta_por ? ' · aberta por ' + i.aberta_por : ''}</Selo></div>}
                        {i.resumo && <div className="acn-fraco">{i.resumo}</div>}
                      </td>
                      <td>{i.para || '—'}{i.responsavel && <div className="acn-fraco">{i.responsavel}</div>}</td>
                      <td><Selo familia={i.familia}>{i.situacao || '—'}</Selo></td>
                      <td className="acn-nowrap">{dh(i.criadoEm)}</td>
                      <td className="acn-nowrap">{dh(i.movimentoEm)}</td>
                      <td className="acn-nowrap">{i.prazo ? diaBR(String(i.prazo).length > 10 && /T/.test(String(i.prazo)) ? i.prazo : String(i.prazo).slice(0, 10)) : '—'}</td>
                      <td><div className="acn-acoes-linha">
                        <Botao pequeno onClick={() => setVer(i)}>Ver</Botao>
                        {acoesDaCompra(i).some(a => !a.oculto) && <MenuAcoes itens={acoesDaCompra(i)} rotulo="Corrigir ou cancelar" />}
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          </>}
        </div>
      </div>

      {ver && <JanelaSolicitacao item={ver} verValores={verValores} solicitante={nome} currentUser={currentUser} onClose={() => setVer(null)} />}
      <React.Suspense fallback={null}>
        {acao?.tipo === 'cancelar' && <ModalCancelarSolicitacao pedido={acao.pedido} currentUser={currentUser} onClose={() => setAcao(null)} onFeito={aposAcao} />}
        {acao?.tipo === 'item' && <ModalCancelarItem pedido={acao.pedido} currentUser={currentUser} onClose={() => setAcao(null)} onFeito={(d) => { if (d) alert(frasePosCancelamentoDeItem(d)); aposAcao(); }} />}
        {acao?.tipo === 'corrigir' && <ModalCorrigirDevolucao pedido={acao.pedido} currentUser={currentUser} onClose={() => setAcao(null)} onFeito={aposAcao} />}
        {acao?.tipo === 'editar' && <ModalEditarSolicitacao pedido={acao.pedido} currentUser={currentUser} semRemoverItens={acao.pedido.status_compra !== 'Pendente'} onClose={() => setAcao(null)} onFeito={aposAcao} />}
      </React.Suspense>
    </div>
  );
}

// ── Detalhe (só leitura) ──────────────────────────────────────────────────────
// 10/11/2026 (pedido do usuário): o "Ver" mostra TUDO o que a pessoa preencheu ao pedir (compra: itens com valor, fornecedor e link, data desejada, prioridade,
// centro de custo, vínculo, observações, anexos...; demanda: itens, vínculos, envolvidos, pagamento, veículo, arquivos...). Só o que ficou em branco fica de fora.
// Dinheiro (valor de item, valor da compra, valor a pagar) segue a marca "ver valores" da pessoa, porque o comprador ou o setor pode ter preenchido depois.
function Campo({ rot, children }: { rot: React.ReactNode; children?: React.ReactNode }) {
  if (children == null || children === '' || children === false) return null;
  return <div className="acn-ms-campo"><span className="acn-ms-rot">{rot}</span><div className="acn-ms-val">{children}</div></div>;
}
const Secao = ({ children }: { children?: React.ReactNode }) => <div className="acn-ms-secao">{children}</div>;
// texto corrido (quebra de linha preservada); vazio não vira campo
const txt = (t: unknown) => (String(t ?? '').trim() ? <div className="acn-ms-texto">{String(t).trim()}</div> : null);
const reais = (v: unknown) => (v != null && v !== '' && Number.isFinite(Number(v)) ? 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : null);
const diaDe = (v: Parameters<typeof diaBR>[0]) => (v ? diaBR(v) : null);
const rotuloDe = (lista: { id: string; rotulo: string }[], id: string) => lista.find(x => x.id === id)?.rotulo || id || '';
const TIPOS_SOLICITACAO: Record<string, string> = { compra: 'Compra', falta_op: 'Falta para a OP', reposicao_estoque: 'Reposição de estoque', liberacao_parcial_bom: 'Liberação parcial da BOM' };

function Linhas({ pares }: { pares: [string, React.ReactNode][] }) {
  const lista = pares.filter(([, v]) => v != null && v !== '' && v !== false);
  if (!lista.length) return null;
  return <ul className="acn-ms-itens">{lista.map(([k, v], i: number) => <li key={i}><strong>{k}:</strong> {v}</li>)}</ul>;
}

function ListaDeArquivos({ arquivos }: { arquivos: Livre[] }) {
  return (
    <GrupoDeArquivos zip="Arquivos da solicitacao">
    <ul className="acn-ms-itens">
      {arquivos.map((a, k: number) => {
        // arquivo de pasta que já mora no bucket privado (valor "privado:…" ou endereço público antigo dela) abre pelo endereço assinado (plano do bucket privado, B1, 26/11/2026)
        const privado = !!caminhoDoValor(a.url);
        const href = privado ? null : enderecoDoLink(a.url);
        return (
          <li key={a.id || k}>
            {privado ? <LinkDeArquivo nome={a.nome} valor={a.url}>📎 {a.nome || 'arquivo'}</LinkDeArquivo>
              : href ? <a href={href} target="_blank" rel="noreferrer">📎 {a.nome || a.url}</a> : <>📎 {a.nome || a.url}</>}
            {a.descricao ? <span className="acn-fraco"> — {a.descricao}</span> : null}
            {a.criado_em ? <span className="acn-fraco"> · {dh(a.criado_em)}</span> : null}
          </li>
        );
      })}
    </ul>
    </GrupoDeArquivos>
  );
}

// a compra guarda o título, o motivo e as linhas dos itens num texto só, e a prioridade dentro das observações: separa de volta (mesma conta do QuadroDaSolicitacao do Compras)
function dadosDaCompra(b: Livre) {
  const itens = (Array.isArray(b.itens) ? b.itens : []).filter((i: Livre) => String(i?.nome || '').trim());
  const obs = String(b.observacoes_compra || '');
  const prioridade = prioridadeDoPedido(obs);   // 15/12/2026: inclui "OP parada" (o pedido da falta de uma OP)
  const observacoes = observacoesSemPrioridade(obs);
  const geradas = new Set(itens.map((i: Livre) => `${i.quantidade || 1}× ${i.nome}${i.descricao ? ` (${i.descricao})` : ''}`));
  const texto = String(b.descricao_material || '').split('\n').filter(l => !geradas.has(l)).join('\n').trim();
  // depois da cotação escolhida o fornecedor da compra passa a ser o vencedor; antes disso é o que a pessoa sugeriu
  const fornecedorEhSugestao = ['Pendente', 'Em Andamento'].includes(b.status_compra);
  return { itens, prioridade, observacoes, texto, fornecedorEhSugestao };
}

// 27/11/2026 (pedido da Tati): depois de abrir a compra, quem pediu recebe um orçamento e precisa anexá-lo ao pedido que o Compras vai transformar em OC.
// O arquivo entra pelo mesmo caminho do Compras (`enviarAnexosCompra`: bucket privado, tabela de anexos do pedido) e deixa a linha "Anexou: …" no histórico,
// então o comprador o vê na Mesa de Cotações e no Resumo. Só acrescenta: remover anexo continua sendo do Compras. Pedido descartado não recebe mais arquivo.
function AnexarNaCompra({ pedido, currentUser, aoAnexar }: { pedido: Livre; currentUser: UsuarioLogado; aoAnexar: () => Promise<void> }) {
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<{ tom: 'ok' | 'atencao' | 'erro'; texto: string } | null>(null);
  const [arrastando, setArrastando] = useState(false);
  const sobre = React.useRef(0);   // o contador evita a marca piscar quando o arquivo passa por cima dos elementos de dentro da caixa
  const enviar = async (lista: File[]) => {
    if (enviando || !lista.length) return;
    setEnviando(true); setAviso(null);
    try {
      const { enviarAnexosCompra, registrarHistorico } = await import('./ComprasFluxo');   // só baixa quando a pessoa anexa
      const erros = (await enviarAnexosCompra(pedido.id, lista, currentUser)) as string[] & { enviados?: string[] };   // a lista de erros leva também o que já subiu
      const enviados: string[] = erros.enviados || [];
      let historicoOk = true;
      if (enviados.length) historicoOk = await registrarHistorico(pedido.id, { tipo: 'anexo', motivo: `Anexou: ${enviados.join(', ')}` }, currentUser);
      await aoAnexar();
      const falhou = erros.length ? ` Não foram enviados: ${erros.join(' · ')}.` : '';
      const semRegistro = enviados.length && !historicoOk ? ' O arquivo foi anexado, mas a linha no histórico do pedido não foi gravada.' : '';
      if (enviados.length) setAviso({ tom: erros.length || !historicoOk ? 'atencao' : 'ok', texto: `${enviados.length === 1 ? 'Arquivo anexado' : enviados.length + ' arquivos anexados'} ao pedido. O Compras já pode ver.${falhou}${semRegistro}` });
      else setAviso({ tom: 'erro', texto: `Não foi possível anexar.${falhou}` });
    } catch (e: any) { // any-ok: erro qualquer, só se lê a mensagem
      setAviso({ tom: 'erro', texto: 'Não foi possível anexar: ' + (e?.message || e) });
    } finally { setEnviando(false); }
  };
  const temArquivos = (e: React.DragEvent) => Array.from(e.dataTransfer?.types || []).includes('Files');
  return (
    <div className={'acn-ms-anexar' + (arrastando ? ' arrastando' : '')}
      onDragEnter={e => { if (!temArquivos(e)) return; e.preventDefault(); sobre.current++; setArrastando(true); }}
      onDragOver={e => { if (!temArquivos(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = enviando ? 'none' : 'copy'; }}
      onDragLeave={e => { if (!temArquivos(e)) return; sobre.current = Math.max(0, sobre.current - 1); if (!sobre.current) setArrastando(false); }}
      onDrop={e => { if (!temArquivos(e)) return; e.preventDefault(); sobre.current = 0; setArrastando(false); enviar(Array.from(e.dataTransfer.files || [])); }}>
      <label className={'acn-b acn-b-secundario acn-b-p' + (enviando ? ' ocupado' : '')}>
        <input type="file" multiple hidden disabled={enviando} onChange={e => { const lista = Array.from(e.target.files || []); e.target.value = ''; enviar(lista); }} />
        {enviando ? 'Enviando…' : '📎 Anexar arquivo'}
      </label>
      <span className="acn-ajuda">{arrastando ? 'Solte os arquivos para anexar.' : 'Orçamento, foto ou qualquer arquivo (até 20 MB cada). Dá para arrastar para cá.'}</span>
      {aviso && <Faixa tom={aviso.tom}>{aviso.texto}</Faixa>}
    </div>
  );
}

function JanelaSolicitacao({ item, verValores, solicitante, currentUser, onClose }: { item: Solicitacao; verValores: boolean; solicitante: Parameters<typeof imprimirOrdemDoSolicitante>[1]; currentUser: UsuarioLogado; onClose: () => void }) {
  const b = item.bruto;
  const avulsa = item.tipo === 'demanda' && item.origemTabela === 'avulsa';
  const setorial = item.tipo === 'demanda' && item.origemTabela === 'setorial';
  const [extras, setExtras] = useState<Extras>({ pronto: false, anexos: [], reservas: [], frota: {}, erros: [], entregas: [], entregasLidas: false });

  // o que mora em outras tabelas: anexos da compra, arquivos da demanda e o veículo da frota reservado para ela. Leitura que falha avisa; nunca vira "nenhum anexo".
  useEffect(() => {
    let vivo = true;
    (async () => {
      const erros: string[] = []; let anexos: Livre[] = []; let reservas: Livre[] = []; const frota: Record<string, Livre> = {};
      let entregas: Extras['entregas'] = []; let entregasLidas = false;
      if (item.tipo === 'compra') {
        const { data, error } = await supabase.from('pcp_pedidos_compra_anexos').select('id,nome,url,criado_em').eq('pedido_id', b.id).order('criado_em');
        if (error) erros.push('os anexos (' + error.message + ')'); else anexos = data || [];
        // E4 (17/11/2026): a previsão é uma por fornecedor; leitura que falha avisa e a tela volta à data mais distante do pedido
        if (temEntrega(b as PedidoCompra)) {
          const en = await lerEntregas([b.id]);
          if (en.erro) erros.push('a data de cada fornecedor (' + en.erro + ')'); else { entregas = en.linhas; entregasLidas = true; }
        }
      } else if (avulsa) {
        const [an, rs] = await Promise.all([
          supabase.from('demanda_avulsa_anexos').select('id,nome,url,descricao,criado_em').eq('demanda_id', b.id).order('criado_em'),
          lerReservasDaDemanda(b.id),
        ]);
        if (an.error) erros.push('os arquivos (' + an.error.message + ')'); else anexos = an.data || [];
        if (rs.erro) erros.push('o veículo da frota (' + rs.erro + ')'); else reservas = rs.lista;
        const ids = [...new Set(reservas.map((r) => r.frota_id).filter(Boolean))];
        if (ids.length) {
          const { data, error } = await supabase.from('frota_veiculos').select('id,apelido,modelo,placa').in('id', ids);
          if (error) erros.push('o nome do veículo (' + error.message + ')'); else (data || []).forEach((v) => { frota[v.id] = v; });
        }
      }
      if (vivo) setExtras({ pronto: true, anexos, reservas, frota, erros, entregas, entregasLidas });
    })();
    return () => { vivo = false; };
  }, [item.chave]);

  // depois de anexar, a lista da janela é lida de novo do banco (nunca só somada na tela); leitura que falha avisa
  const recarregarAnexos = async () => {
    const { data, error } = await supabase.from('pcp_pedidos_compra_anexos').select('id,nome,url,criado_em').eq('pedido_id', b.id).order('criado_em');
    if (error) setExtras((e) => ({ ...e, erros: [...e.erros.filter((x: string) => !x.startsWith('os anexos')), 'os anexos (' + error.message + ')'] }));
    else setExtras((e) => ({ ...e, anexos: data || [], erros: e.erros.filter((x: string) => !x.startsWith('os anexos')) }));
  };

  const c = item.tipo === 'compra' ? dadosDaCompra(b) : null;
  // anexos: a compra e a demanda avulsa vêm das tabelas; a demanda dos setores guarda os arquivos numa lista na própria linha
  const arquivos = setorial
    ? (Array.isArray(b.anexos) ? b.anexos : []).map((x: Livre) => (typeof x === 'string' ? { nome: x, url: x } : x)).filter((x: Livre) => x && (x.url || x.nome))
    : extras.anexos;
  // andamentos: todos, do mais novo para o mais antigo
  const andamentos = (avulsa ? b.informacoes : setorial ? b.logs_demanda : null) || [];
  const todosAndamentos = [...andamentos].reverse();
  const vinculos = avulsa ? vinculosDaDemanda(b) : [];
  const etapas = avulsa && Array.isArray(b.etapas) ? b.etapas : [];
  const envolvidos = avulsa ? membrosDe(b) : [];
  const pg = avulsa && b.pagamento_terceiro?.favorecido ? b.pagamento_terceiro : null;
  const carro = (r: Livre) => { const v = extras.frota[r.frota_id]; return v ? [v.apelido, v.modelo, v.placa].filter(Boolean).join(' · ') : 'Veículo da frota'; };

  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-box acn-modal-cadastro acn-sac-jan">
        <div className="acn-modal-cab">
          <span className="modal-title">{TIPO_ROTULO[item.tipo]} — {item.numero ? item.numero + ' · ' : ''}{item.titulo}</span>
        </div>
        <div className="acn-modal-corpo acn-form-cheio">
          <div className="acn-ms-cab">
            <Selo familia={item.familia}>{item.situacao || '—'}</Selo>
            <span className="acn-fraco">Aberta em {dh(item.criadoEm)}</span>
          </div>
          {extras.erros.map((e: string, i: number) => <Faixa key={i} tom="erro">Não foi possível ler {e}. Pode haver informações que não aparecem aqui.</Faixa>)}

          {c && (<>
            <Campo rot="O que foi pedido">{txt(c.texto)}</Campo>
            {c.itens.length > 0 && <ItensDemandaView itens={c.itens} mostrarValor={verValores} />}
            {c.itens.length === 0 && <Campo rot="Quantidade">{b.quantidade}</Campo>}
            <Campo rot="Prioridade">{c.prioridade}</Campo>
            <Campo rot="Data desejada">{diaDe(b.prazo_entrega)}</Campo>
            <Campo rot="Centro de custo">{b.centro_custo}</Campo>
            <Campo rot="Vinculada a">{b.vinculo_tipo ? `${TIPO_LABEL[b.vinculo_tipo] || b.vinculo_tipo}${b.vinculo_descricao ? ': ' + b.vinculo_descricao : ''}` : (b.vinculo_descricao || (b.opl ? 'OP ' + b.opl : ''))}</Campo>
            <Campo rot="Comprador indicado">{b.comprador_nome}</Campo>
            <Campo rot={c.fornecedorEhSugestao ? 'Fornecedor sugerido' : 'Fornecedor da compra'}>{b.fornecedor}</Campo>
            <Campo rot="Link">{b.link_url ? (enderecoDoLink(b.link_url) ? <a href={enderecoDoLink(b.link_url)!} target="_blank" rel="noreferrer">{b.link_url}</a> : b.link_url) : null}</Campo>
            <Campo rot="Observações">{txt(c.observacoes)}</Campo>
            <Campo rot="Observações da compra">{txt(b.observacoes)}</Campo>
            {(extras.anexos.length > 0 || (extras.pronto && b.status_compra !== 'Descartada')) && (
              <Campo rot="Anexos">
                {extras.anexos.length > 0 && <ListaDeArquivos arquivos={extras.anexos} />}
                {extras.pronto && b.status_compra !== 'Descartada' && (
                  <AnexarNaCompra pedido={b} currentUser={currentUser} aoAnexar={recarregarAnexos} />
                )}
              </Campo>
            )}
            <Campo rot="Solicitado por">{[b.criado_por_nome || b.criado_por, b.criado_por_setor].filter(Boolean).join(' · ')}</Campo>
            {/* o título só entra quando há algo do andamento para mostrar (compra recém-pedida não tem nada disso) */}
            {(b.numero_oc || (verValores && b.valor_compra != null && b.valor_compra !== '') || b.data_prevista_recebimento || b.forma_recebimento === 'coleta' || b.data_recebimento_real || b.reprocessos || String(b.motivo_descarte || '').trim()) && <Secao>Andamento da compra</Secao>}
            <Campo rot="Ordem de compra">{b.numero_oc}</Campo>
            {verValores && <Campo rot="Valor da compra">{reais(b.valor_compra)}</Campo>}
            {extras.entregasLidas && entregasDoPedido(b as PedidoCompra, extras.entregas).length > 1
              ? <Campo rot="Previsão de recebimento"><PrevisaoDoPedido pedido={b as PedidoCompra} linhas={extras.entregas} comAno /></Campo>
              : <Campo rot="Previsão de recebimento">{diaDe(b.data_prevista_recebimento)}</Campo>}
            <Campo rot="Forma de recebimento">{b.forma_recebimento === 'coleta' ? 'Coleta pelo Compras' + (b.coletado_em ? ' (coletado em ' + diaBR(b.coletado_em) + ')' : '') : null}</Campo>
            <Campo rot="Recebida em">{diaDe(b.data_recebimento_real)}</Campo>
            <Campo rot="Voltou para refazer">{b.reprocessos ? `${b.reprocessos} vez(es)` : null}</Campo>
            <Campo rot="Motivo do descarte">{txt(b.motivo_descarte)}</Campo>
            <Campo rot="Motivo da devolução">{b.status_compra === DEVOLVIDA ? txt(b.motivo_devolucao) : null}</Campo>
            <Campo rot="Corrigida e devolvida ao Compras">{b.corrigida_em && ['Pendente', 'Em Andamento'].includes(b.status_compra) ? dh(b.corrigida_em) : null}</Campo>
          </>)}

          {avulsa && (<>
            <Campo rot="Para o setor">{item.para}</Campo>
            <Campo rot="Prioridade">{b.prioridade}</Campo>
            <Campo rot="Descrição">{txt(b.descricao)}</Campo>
            {Array.isArray(b.itens) && b.itens.some((i: Livre) => String(i?.nome || '').trim()) && <ItensDemandaView itens={b.itens.filter((i: Livre) => String(i?.nome || '').trim())} mostrarValor={verValores} />}
            {vinculos.length > 0 && <Campo rot="Vinculada a"><ul className="acn-ms-itens">{vinculos.map((v, k: number) => <li key={k}>{TIPO_LABEL[v.tipo] || v.tipo}{v.descricao ? ': ' + v.descricao : ''}</li>)}</ul></Campo>}
            <Campo rot="Centro de custo">{b.centro_custo}</Campo>
            <Campo rot="Pintura">{b.pintura ? 'Sim' + (b.pintura_tipo ? ' — ' + b.pintura_tipo : '') : null}</Campo>
            {pg && <Campo rot="Pagamento a terceiro"><Linhas pares={[
              ['Favorecido', pg.favorecido], ['CPF ou CNPJ', pg.documento], ['Tipo de custo', rotuloDe(TIPOS_DE_CUSTO, pg.tipo)],
              ['Valor a pagar', verValores ? reais(pg.valor) : null], ['Vencimento', diaDe(pg.vencimento)], ['Forma de pagamento', rotuloDe(FORMAS_DE_PAGAMENTO, pg.forma)],
              ['Dados para pagar', pg.dados_pagamento], ['Observação', pg.observacao],
            ]} /></Campo>}
            {extras.reservas.length > 0 && <Campo rot="Veículo da frota"><ul className="acn-ms-itens">{extras.reservas.map((r) => (
              <li key={r.id}>{carro(r)} · {diaBR(r.data_inicio)} a {diaBR(r.data_fim)} · {r.motivo}{r.responsavel_nome ? ' · com ' + r.responsavel_nome : ''}{r.observacao ? ' — ' + r.observacao : ''}{r.status === 'cancelada' ? <span className="acn-fraco"> (cancelada{r.motivo_cancelamento ? ': ' + r.motivo_cancelamento : ''})</span> : null}</li>
            ))}</ul></Campo>}
            {envolvidos.length > 0 && <Campo rot="Envolvidos">{envolvidos.map(m => m.nome).join(', ')}</Campo>}
            <Campo rot="Responsável">{b.responsavel_nome}</Campo>
            <Campo rot="Prazo">{b.prazo ? dh(b.prazo) : null}</Campo>
            <Campo rot="Observações">{txt(b.observacoes)}</Campo>
            {etapas.length > 0 && <Campo rot="Etapas"><ul className="acn-ms-itens">{etapas.map((e: Livre, k: number) => (
              <li key={k}><strong>Etapa {e.num || k + 1}</strong>{e.setor ? ' · ' + e.setor : ''}{e.obs_criacao ? ' — ' + e.obs_criacao : ''}
                <span className="acn-fraco"> {[e.responsavel_nome, e.prazo ? 'prazo ' + dh(e.prazo) : '', e.status].filter(Boolean).join(' · ')}</span></li>
            ))}</ul></Campo>}
            {arquivos.length > 0 && <Campo rot="Arquivos"><ListaDeArquivos arquivos={arquivos} /></Campo>}
            <Campo rot="Início da execução">{b.data_inicio ? dh(b.data_inicio) : null}</Campo>
            <Campo rot="Concluída em">{b.data_fim ? dh(b.data_fim) : null}</Campo>
            <Campo rot="Cancelada">{b.cancelada_em ? dh(b.cancelada_em) + (b.cancelada_por ? ' por ' + b.cancelada_por : '') : null}</Campo>
            <Campo rot="Motivo do cancelamento">{txt(b.motivo_cancelamento)}</Campo>
          </>)}

          {setorial && (<>
            <Campo rot="Tipo de solicitação">{b.tipo_solicitacao ? (TIPOS_SOLICITACAO[b.tipo_solicitacao] || b.tipo_solicitacao) : null}</Campo>
            <Campo rot="Para o setor">{item.para}</Campo>
            <Campo rot="Pedida por">{b.setor_origem}</Campo>
            <Campo rot="Prioridade">{b.prioridade}</Campo>
            <Campo rot="Descrição">{txt(String(b.descricao || '').replace(/^\[AJUSTE\]\s*/, ''))}</Campo>
            <Campo rot="Quantidade">{b.quantidade != null && b.quantidade !== '' ? `${Number(b.quantidade).toLocaleString('pt-BR', { maximumFractionDigits: 3 })} ${b.unidade || ''}`.trim() : null}</Campo>
            <Campo rot="OP">{b.numero_opl || b.opl}</Campo>
            <Campo rot="Chassi">{b.chassi}</Campo>
            <Campo rot="OS do SAC">{b.sac_os_id ? 'Ligada a uma OS do SAC' : null}</Campo>
            <Campo rot="Centro de custo">{b.centro_custo}</Campo>
            {verValores && <Campo rot="Valor da compra">{reais(b.valor_compra)}</Campo>}
            <Campo rot="Previsão de recebimento">{diaDe(b.data_prevista_recebimento)}</Campo>
            <Campo rot="Responsável">{b.responsavel_nome}</Campo>
            <Campo rot="Observações da execução">{txt(b.observacoes_execucao)}</Campo>
            {arquivos.length > 0 && <Campo rot="Arquivos"><ListaDeArquivos arquivos={arquivos} /></Campo>}
            <Campo rot="Início da execução">{b.data_inicio ? dh(b.data_inicio) : null}</Campo>
            <Campo rot="Concluída em">{b.data_conclusao ? dh(b.data_conclusao) : null}</Campo>
          </>)}

          {item.tipo === 'demanda' && todosAndamentos.length > 0 && (
            <Campo rot={`Andamentos (${todosAndamentos.length})`}>
              <ul className="acn-ms-itens acn-ms-rolagem">
                {todosAndamentos.map((a, k: number) => <li key={k}><span className="acn-fraco">{dh(a.data || a.hora)} · {a.usuario || ''}</span> {a.texto}</li>)}
              </ul>
            </Campo>
          )}

          {item.tipo === 'analise' && (<>
            <Campo rot="Origem">{item.resumo}{item.numero ? ' ' + item.numero : ''}</Campo>
            <Campo rot="Setores pedidos">
              <ul className="acn-ms-itens">
                {(b.analise_setores || []).map((s: Livre, k: number) => (
                  <li key={k}>{s.setor}: {s.status === 'analisado' ? <strong className="acn-txt-ok">analisado</strong> : s.status === 'cancelado' ? 'cancelado' : 'pendente'}{s.analisado_em ? <span className="acn-fraco"> · {dh(s.analisado_em)}{s.analisado_por ? ' · ' + s.analisado_por : ''}</span> : null}</li>
                ))}
              </ul>
            </Campo>
            <Campo rot="Cancelada">{b.cancelada_em ? dh(b.cancelada_em) + (b.cancelada_por ? ' por ' + b.cancelada_por : '') : null}</Campo>
            <Campo rot="Motivo do cancelamento">{txt(b.motivo_cancelamento)}</Campo>
          </>)}

          {!extras.pronto && (item.tipo === 'compra' || avulsa) && <div className="acn-ajuda">Carregando anexos…</div>}
        </div>
        <div className="acn-modal-rodape acn-sac-rodape">
          {item.tipo === 'compra' && (
            <Botao variante="primario" icone={mdiOpenInNew} onClick={() => { abrirVinculo({ tipo: 'compra', id: b.id, descricao: b.numero_pedido }); onClose(); }}>Abrir no Compras</Botao>
          )}
          {temOrdemParaImprimir(item) && (
            <Botao icone={mdiPrinterOutline} onClick={() => { if (!imprimirOrdemDoSolicitante(item, solicitante)) alert('Não foi possível abrir a janela de impressão: o navegador bloqueou. Libere as janelas deste site e tente de novo.'); }}>Imprimir {tituloDaOrdem(item).toLowerCase()}</Botao>
          )}
          <Botao onClick={onClose}>Fechar</Botao>
        </div>
      </div>
    </div>
  );
}
