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
// Só leitura: para agir, o botão leva ao módulo certo (hoje, a compra abre no Compras). Visual novo desde a etapa 26 do PLANO_VISUAL_NOVO.md (27/12/2026):
// Lista com a solicitação ao lado, ou Tabela com a solicitação em janela; a ficha está em MinhasSolicitacoesFicha.tsx.
//
// 02/12/2026 (pedido do usuário): (1) aba "Devolvidas": o Compras devolve o pedido com um motivo e quem pediu corrige aqui e devolve ao Compras;
// (2) quem pediu cancela a compra (o pedido inteiro ou só um item) em qualquer etapa até "Aprovado"; (3) entram também as demandas em que a pessoa
// foi marcada como participante (envolvida) por quem as abriu, só para acompanhar: não se cancela demanda de outra pessoa por aqui.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { bancoMencoes as supabase, bancoCompras } from './banco';
import { useAbaNoEndereco } from './AbaNoEndereco';
import type { PedidoCompra } from './PedidoCompraTipo';
import type { UsuarioLogado } from './UsuarioLogado';
import { DEVOLVIDA, podeCancelarPedido, podeCancelarItem, solicitanteAindaCancela, frasePosCancelamentoDeItem } from './ComprasDevolucao';
import { anexarValoresDosPedidos } from './PedidoValores';
import { Botao, Chips, Selo, Faixa, MenuAcoes, type Familia } from './Interface';
import { abrirVinculo } from './VinculoPicker';
import { imprimirOrdemDoSolicitante, temOrdemParaImprimir, tituloDaOrdem } from './OrdemDoSolicitante';
import { combinaBusca } from './SearchUtils';
import { mdiCartOutline, mdiClipboardTextOutline, mdiMagnify, mdiRefresh, mdiOpenInNew, mdiPrinterOutline } from '@mdi/js';
import { AbasVn, AcoesVn, BarraVn, BuscaVn, TelaVn, TituloVn } from './VisualNovo';
import { JanelaVn } from './VisualNovoJanela';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { useListaOuTabela } from './VisualNovoUso';
import FichaDaSolicitacao, { dh, nomeDe, prazoDe, SeloDoParticipante, TIPO_ROTULO, type Analise, type DemandaAvulsa, type DemandaDoSetor, type Solicitacao } from './MinhasSolicitacoesFicha';
import './visual-novo-pcp.css';
import './visual-novo-cadastros.css';
import './visual-novo-solicitacoes.css';

const LIMITE = 300;

// as janelas de corrigir e cancelar moram no ComprasFluxo (grande): só baixam quando a pessoa clica
const ModalCancelarSolicitacao = React.lazy(() => import('./ComprasFluxo').then(m => ({ default: m.ModalDescartar })));
const ModalCancelarItem = React.lazy(() => import('./ComprasFluxo').then(m => ({ default: m.ModalCancelarItem })));
const ModalCorrigirDevolucao = React.lazy(() => import('./ComprasFluxo').then(m => ({ default: m.ModalCorrigirDevolucao })));
const ModalEditarSolicitacao = React.lazy(() => import('./ComprasFluxo').then(m => ({ default: m.ModalEditarSolicitacao })));

// % e _ são curingas do ilike: o e-mail "ana_silva@x.com" casaria com "anaXsilva@x.com" — escapa, e depois confere igualdade exata
const escaparLike = (t: string) => String(t).replace(/[\\%_]/g, m => '\\' + m);

const TIPO_FAMILIA: Record<string, Familia> = { compra: 'marca', demanda: 'info', analise: 'neutro' };

// Compra: a mesma régua do quadro do Compras — Recebido e Descartada encerram
const COMPRA_FAMILIA: Record<string, Familia> = {
  'Pendente': 'atencao', 'Em Andamento': 'info', 'Aguardando Aprovação': 'marca', 'Aprovado': 'info',
  'Comprado': 'ok', 'Recebido': 'ok', 'Descartada': 'erro', 'Devolvida': 'erro',
};
const demandaAberta = (st: string | null) => !/conclu|cancel/i.test(String(st || ''));
const demandaFamilia = (st: string | null): Familia => {
  const t = String(st || '').toLowerCase();
  if (/conclu/.test(t)) return 'ok';
  if (/cancel/.test(t)) return 'neutro';
  if (/andamento|execu/.test(t)) return 'info';
  return 'atencao';
};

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
  const [ver, setVer] = useState<string | null>(null);   // a solicitação aberta em janela, pela Tabela
  const [escolhido, setEscolhido] = useState<Record<string, string | null>>({});   // a aberta ao lado da lista, em cada aba
  const [leitura, setLeitura] = useState(0);   // Atualizar relê também os anexos e as entregas da ficha aberta
  const [truncou, setTruncou] = useState(false);
  const [aba, setAba] = useAbaNoEndereco({ tela: 'minhas_solicitacoes' });
  const [visao, trocaDeVisao] = useListaOuTabela('minhas_solicitacoes', 'solicitacoes');
  const [acao, setAcao] = useState<{ tipo: 'cancelar' | 'item' | 'corrigir' | 'editar'; pedido: PedidoCompra } | null>(null);
  const [abrindo, setAbrindo] = useState('');

  const email = String(currentUser?.email || '').trim().toLowerCase();
  const nome = String(currentUser?.nome || '').trim();
  const verValores = currentUser?.ver_valores !== false;

  const carregar = useCallback(async () => {
    setCarregando(true);
    if (!email) { setItens([]); setErros(['Seu usuário não tem e-mail cadastrado, então não consigo achar o que você pediu.']); setCarregando(false); return; }
    const padrao = escaparLike(email);
    const meu = (x: { criado_por?: string | null }) => String(x?.criado_por || '').trim().toLowerCase() === email;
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
    const ler = <T,>(r: { error: { message: string } | null; data: unknown }, quem: string): T[] => { if (r.error) { const f = `${quem}: ${r.error.message}`; if (!falhas.includes(f)) falhas.push(f); return []; } return (r.data || []) as T[]; };
    const comprasLidas = await anexarValoresDosPedidos(ler<PedidoCompra>(c, 'compras'));   // V3b: o valor da compra mora em `pcp_pedidos_compra_valores`
    if (comprasLidas.erro) falhas.push(`valores das compras: ${comprasLidas.erro}`);
    const comprasLista = comprasLidas.pedidos.filter(meu);
    const avulsas = ler<DemandaAvulsa>(da, 'demandas').filter(meu);
    const idsMinhas = new Set(avulsas.map(d => d.id));
    const participando: DemandaAvulsa[] = [];
    for (const d of [...ler<DemandaAvulsa>(pe, 'demandas em que você é participante'), ...ler<DemandaAvulsa>(pi, 'demandas em que você é participante')]) {
      if (idsMinhas.has(d.id)) continue;   // a mesma demanda vem pelo e-mail e pelo ID
      idsMinhas.add(d.id); participando.push(d);
    }
    const setoriais = ler<DemandaDoSetor>(ds, 'demandas dos setores').filter(meu);
    const analises = ler<Analise>(an, 'análises');
    setTruncou([c, da, ds, an, pe, pi].some(r => (r.data || []).length >= LIMITE));
    // quem devolveu a compra e quando: do histórico do pedido (a devolução mais recente de cada uma)
    const devolucoes: Record<string, { por: string; em: string }> = {};
    const idsDevolvidas = comprasLista.filter((p) => p.status_compra === DEVOLVIDA).map((p) => p.id);
    if (idsDevolvidas.length) {
      const h = await bancoCompras.from('pcp_pedidos_compra_historico').select('pedido_id,usuario_nome,criado_em').eq('tipo', 'devolucao').in('pedido_id', idsDevolvidas).order('criado_em', { ascending: false });
      if (h.error) falhas.push('quem devolveu a compra: ' + h.error.message);
      else for (const x of h.data || []) if (!devolucoes[x.pedido_id]) devolucoes[x.pedido_id] = { por: x.usuario_nome || 'Compras', em: x.criado_em };
    }

    const lista: Solicitacao[] = [];
    for (const p of comprasLista) {
      const aberta = !['Recebido', 'Descartada'].includes(p.status_compra!);
      lista.push({
        chave: 'c' + p.id, tipo: 'compra', numero: p.numero_pedido!, titulo: duasLinhas(p.descricao_material) || p.numero_pedido!,
        resumo: p.vinculo_descricao || p.opl || '', para: 'Compras', situacao: p.status_compra, familia: COMPRA_FAMILIA[p.status_compra!] || 'neutro', aberta, devolucao: devolucoes[p.id] || null,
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
        para: d.setor, situacao: d.status, familia: demandaFamilia(d.status), aberta: demandaAberta(d.status), participante: true, aberta_por: d.criado_por_nome || d.criado_por || undefined,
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
      const feitos = sets.filter((s) => s.status === 'analisado').length;
      const fam = a.status === 'finalizada' ? 'ok' : a.status === 'cancelada' ? 'neutro' : 'info';
      const rot = a.status === 'finalizada' ? 'Finalizada' : a.status === 'cancelada' ? 'Cancelada' : `Em andamento (${feitos}/${sets.length || 0})`;
      lista.push({
        chave: 'n' + a.id, tipo: 'analise', numero: a.origem_numero || '', titulo: a.origem_titulo || '(sem título)', resumo: a.origem === 'crm' ? 'CRM' : 'Licitação',
        para: [...new Set(sets.map((s) => s.setor))].join(', ') || '—', situacao: rot, familia: fam, aberta: a.status === 'em_andamento',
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

  const noTipoENaBusca = useMemo(() => itens.filter(i =>
    (!tipo || i.tipo === tipo)
    && (!busca.trim() || combinaBusca(`${i.numero} ${i.titulo} ${i.resumo} ${i.para} ${i.situacao} ${i.responsavel}`, busca))
  ), [itens, tipo, busca]);
  const naSituacao = (s: string) => noTipoENaBusca.filter(i => s === 'todas' || (s === 'abertas' ? i.aberta : !i.aberta));
  const visiveis = naSituacao(situacao);

  const emAberto = itens.filter(i => i.aberta).length;
  const devolvidas = useMemo(() => itens.filter(i => i.tipo === 'compra' && i.situacao === DEVOLVIDA), [itens]);

  // lê o pedido inteiro na hora (as janelas do Compras precisam de todas as colunas e do valor) e abre a janela pedida
  const abrirAcao = async (tipo: 'cancelar' | 'item' | 'corrigir' | 'editar', item: Solicitacao) => {
    setAbrindo(item.chave + tipo);
    const { data, error } = await supabase.from('pcp_pedidos_compra').select('*').eq('id', item.bruto.id).maybeSingle();
    if (error || !data) { setAbrindo(''); alert('Não foi possível ler a solicitação: ' + (error?.message || 'ela não foi encontrada') + '. Nada foi alterado.'); return; }
    const lida = await anexarValoresDosPedidos([data]);
    setAbrindo('');
    if (lida.erro) { alert('Não foi possível ler os valores da solicitação: ' + lida.erro + '. Nada foi alterado.'); return; }
    setAcao({ tipo, pedido: lida.pedidos[0] as PedidoCompra });
  };
  const reler = () => { setLeitura(n => n + 1); carregar(); };
  const aposAcao = () => { setAcao(null); reler(); };
  // o que a pessoa pode fazer com a compra que pediu (a regra é a mesma do banco: até "Aprovado"; devolvida também)
  const acoesDaCompra = (i: Solicitacao) => {
    if (i.tipo !== 'compra') return [];
    const p = i.bruto as PedidoCompra;
    return [
      { id: 'corrigir' as const, rotulo: 'Corrigir e devolver ao Compras', onClick: () => abrirAcao('corrigir', i), oculto: p.status_compra !== DEVOLVIDA },
      { id: 'editar' as const, rotulo: 'Editar solicitação', onClick: () => abrirAcao('editar', i), oculto: !solicitanteAindaCancela(p) },
      { id: 'item' as const, rotulo: 'Cancelar um item', onClick: () => abrirAcao('item', i), perigo: true, oculto: !podeCancelarItem(p, false, true) },
      { id: 'cancelar' as const, rotulo: 'Cancelar solicitação', onClick: () => abrirAcao('cancelar', i), perigo: true, oculto: !podeCancelarPedido(p, false, true) },
    ];
  };

  const imprimir = (i: Solicitacao) => { if (!imprimirOrdemDoSolicitante(i, nome)) alert('Não foi possível abrir a janela de impressão: o navegador bloqueou. Libere as janelas deste site e tente de novo.'); };
  const abrirNoCompras = (i: Solicitacao, primario: boolean) => i.tipo === 'compra' && (
    <Botao variante={primario ? 'primario' : 'secundario'} icone={mdiOpenInNew} onClick={() => { abrirVinculo({ tipo: 'compra', id: i.bruto.id, descricao: i.numero }); setVer(null); }}>Abrir no Compras</Botao>
  );
  const botaoImprimir = (i: Solicitacao) => temOrdemParaImprimir(i) && <Botao icone={mdiPrinterOutline} onClick={() => imprimir(i)}>Imprimir {tituloDaOrdem(i).toLowerCase()}</Botao>;

  // os botões da solicitação aberta ao lado: na devolvida, corrigir vem primeiro e tudo fica à vista; nas outras, cancelar fica no menu
  const botoesDaFicha = (i: Solicitacao) => {
    const acoes = acoesDaCompra(i).filter(a => !a.oculto);
    const devolvida = i.situacao === DEVOLVIDA && i.tipo === 'compra';
    const botao = (a: (typeof acoes)[number]) => (
      <Botao key={a.id} variante={a.perigo ? 'perigo-sec' : a.id === 'corrigir' ? 'primario' : 'secundario'} disabled={!!abrindo} onClick={a.onClick}>{abrindo === i.chave + a.id ? 'Abrindo…' : a.rotulo}</Botao>
    );
    const cancelar = acoes.filter(a => a.perigo);
    return (
      <AcoesVn fim={cancelar.length > 0 && (devolvida ? cancelar.map(botao) : <MenuAcoes itens={cancelar} rotulo="Cancelar" />)}>
        {devolvida && acoes.filter(a => !a.perigo).map(botao)}
        {abrirNoCompras(i, !devolvida)}
        {!devolvida && acoes.filter(a => !a.perigo).map(botao)}
        {botaoImprimir(i)}
      </AcoesVn>
    );
  };
  const ficha = (i: Solicitacao, aoLado?: boolean) => <FichaDaSolicitacao key={i.chave} item={i} aoLado={aoLado} verValores={verValores} currentUser={currentUser} leitura={leitura} />;
  const deAgora = (i: Solicitacao) => itens.find(x => x.chave === i.chave) ?? i;   // o filtro pode esconder a solicitação aberta, mas a ficha mostra a de agora

  const naDevolvidas = aba === 'devolvidas';
  const lista = naDevolvidas ? devolvidas : visiveis;
  const naLista = naDevolvidas || visao === 'lista';
  const aberta = escolhido[aba] ?? null;
  const vazio = lista.length > 0 ? null : carregando ? <div className="acn-empty">Carregando…</div> : erros.length ? null : (
    <div className="acn-empty">
      {naDevolvidas ? 'Nenhuma solicitação devolvida. Quando o Compras devolver uma, ela aparece aqui.' : itens.length === 0 ? 'Você ainda não abriu nenhuma solicitação.' : 'Nenhuma solicitação com este filtro.'}
    </div>
  );
  const ajuda = naDevolvidas
    ? <>Compras que o Compras devolveu para você corrigir. Ajuste o pedido e devolva: ele volta para a fila do Compras com a marca "Corrigido pelo solicitante", mantendo as cotações já feitas dos itens que ficam.</>
    : <>O que <strong>você</strong> pediu: demandas para os setores, compras e análises, mais as demandas em que alguém marcou você como participante. {emAberto ? `${emAberto} em aberto.` : 'Nada em aberto.'}</>;
  const naJanela = ver ? itens.find(i => i.chave === ver) : null;

  return (
    <>
      <TelaVn className="acn-cad acn-sol" rola={!naLista}
        abas={<AbasVn ativa={aba} onChange={setAba} itens={[
          { id: 'solicitacoes', rotulo: 'Solicitações' },
          { id: 'devolvidas', rotulo: 'Devolvidas', contagem: devolvidas.length || null, titulo: 'Compras que o Compras devolveu para você corrigir' },
        ]} />}
        barra={<>
          <div className="acn-pcp-topo" data-aberta={naLista && aberta ? '' : undefined}>
            <BarraVn direita={<>
              {!naDevolvidas && trocaDeVisao}
              <Botao variante="discreto" icone={mdiRefresh} title="Atualizar" aria-label="Atualizar" onClick={reler} disabled={carregando} />
            </>}>
              {naDevolvidas ? <strong className="acn-sol-conta">{devolvidas.length === 1 ? '1 devolvida' : `${devolvidas.length} devolvidas`}</strong> : <>
                <BuscaVn valor={busca} onChange={setBusca} dica="Buscar por número, título, setor, situação…" />
                <Chips rotulo="Tipo" ativo={tipo} onChange={setTipo} itens={[
                  { id: '', rotulo: 'Todas', contagem: contagem[''] },
                  { id: 'compra', rotulo: 'Compras', icone: mdiCartOutline, contagem: contagem.compra },
                  { id: 'demanda', rotulo: 'Demandas', icone: mdiClipboardTextOutline, contagem: contagem.demanda },
                  { id: 'analise', rotulo: 'Análises', icone: mdiMagnify, contagem: contagem.analise },
                ]} />
                <Chips rotulo="Situação" ativo={situacao} onChange={setSituacao} itens={[
                  { id: 'abertas', rotulo: 'Em aberto', contagem: naSituacao('abertas').length }, { id: 'encerradas', rotulo: 'Encerradas', contagem: naSituacao('encerradas').length }, { id: 'todas', rotulo: 'Todas', contagem: noTipoENaBusca.length },
                ]} />
              </>}
            </BarraVn>
          </div>
          <div className="acn-pcp-faixas acn-cad-faixas">
            {!naDevolvidas && devolvidas.length > 0 && (
              <Faixa tom="erro" acao={<Botao pequeno onClick={() => setAba('devolvidas')}>Ver devolvidas</Botao>}>
                {devolvidas.length === 1 ? 'Uma compra sua foi devolvida pelo Compras' : `${devolvidas.length} compras suas foram devolvidas pelo Compras`} e espera sua correção.
              </Faixa>
            )}
            {erros.map((e, i) => <Faixa key={i} tom="erro">Não foi possível ler: {e}. A lista pode estar incompleta.</Faixa>)}
            {!naDevolvidas && truncou && <Faixa tom="atencao">Mostrando só as {LIMITE} mais recentes de cada tipo. Use a busca para achar as mais antigas.</Faixa>}
          </div>
        </>}>
        {naLista ? (
          <ListaDetalhe<Solicitacao> key={aba} itens={lista} chave={i => i.chave} escolhido={aberta} onEscolher={id => setEscolhido(e => ({ ...e, [aba]: id }))} rotulo="lista de solicitações"
            aviso={vazio ?? undefined} avisoFora={carregando || erros.length ? null : undefined}
            semEscolha={<div className="acn-pcp-inicio"><p>{ajuda}</p>{lista.length > 0 && <p>Escolha uma da lista para ver tudo o que foi pedido e como anda.</p>}</div>}
            linha={i => <ItemVn codigo={i.numero || TIPO_ROTULO[i.tipo]} selo={<Selo familia={i.familia}>{i.situacao || '—'}</Selo>} titulo={i.titulo}
              sub={[i.numero && TIPO_ROTULO[i.tipo], i.para && `para ${i.para}`, i.resumo, i.prazo && `prazo ${prazoDe(i)}`].filter(Boolean).join(' · ')}
              extra={i.participante && <span className="acn-selos acn-sol-marcas"><SeloDoParticipante i={i} /></span>} />}
            detalhe={daLista => {
              const i = deAgora(daLista);
              return <>
                <TituloVn selos={<Selo familia={i.familia}>{i.situacao || '—'}</Selo>} sub={[TIPO_ROTULO[i.tipo], i.resumo].filter(Boolean).join(' · ')}>{nomeDe(i)}</TituloVn>
                {botoesDaFicha(i)}
                {ficha(i, true)}
              </>;
            }} />
        ) : <>
          <p className="acn-ajuda acn-sol-ajuda">{ajuda}</p>
          {vazio ?? (lista.length > 0 && (
            <div className="acn-rolagem">
              <table className="acn-tabela acn-densa">
                <thead><tr>
                  <th>Tipo</th><th>Solicitação</th><th>Para</th><th>Situação</th><th>Aberta em</th><th>Última movimentação</th><th>Prazo</th><th>Ações</th>
                </tr></thead>
                <tbody>
                  {lista.map(i => (
                    <tr key={i.chave}>
                      <td><Selo familia={TIPO_FAMILIA[i.tipo]} ponto={false}>{TIPO_ROTULO[i.tipo]}</Selo></td>
                      <td className="acn-texto-longo">
                        <b>{nomeDe(i)}</b>
                        {i.participante && <div><SeloDoParticipante i={i} /></div>}
                        {i.resumo && <small>{i.resumo}</small>}
                      </td>
                      <td>{i.para || '—'}{i.responsavel && <small>{i.responsavel}</small>}</td>
                      <td><Selo familia={i.familia}>{i.situacao || '—'}</Selo></td>
                      <td>{dh(i.criadoEm)}</td>
                      <td>{dh(i.movimentoEm)}</td>
                      <td>{prazoDe(i)}</td>
                      <td><div className="acn-acoes-linha">
                        <Botao pequeno onClick={() => setVer(i.chave)}>Ver</Botao>
                        {acoesDaCompra(i).some(a => !a.oculto) && <MenuAcoes itens={acoesDaCompra(i)} rotulo="Corrigir ou cancelar" />}
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </>}
      </TelaVn>

      {naJanela && (
        <JanelaVn nome="Solicitação" titulo={nomeDe(naJanela)} selos={<Selo familia={naJanela.familia}>{naJanela.situacao || '—'}</Selo>} sub={[TIPO_ROTULO[naJanela.tipo], naJanela.resumo].filter(Boolean).join(' · ')}
          onFechar={() => setVer(null)} rodape={<>{abrirNoCompras(naJanela, true)}{botaoImprimir(naJanela)}<Botao onClick={() => setVer(null)}>Fechar</Botao></>}>
          {ficha(naJanela)}
        </JanelaVn>
      )}
      <React.Suspense fallback={null}>
        {acao?.tipo === 'cancelar' && <ModalCancelarSolicitacao pedido={acao.pedido} currentUser={currentUser} onClose={() => setAcao(null)} onFeito={aposAcao} />}
        {acao?.tipo === 'item' && <ModalCancelarItem pedido={acao.pedido} currentUser={currentUser} onClose={() => setAcao(null)} onFeito={(d) => { if (d) alert(frasePosCancelamentoDeItem(d)); aposAcao(); }} />}
        {acao?.tipo === 'corrigir' && <ModalCorrigirDevolucao pedido={acao.pedido} currentUser={currentUser} onClose={() => setAcao(null)} onFeito={aposAcao} />}
        {acao?.tipo === 'editar' && <ModalEditarSolicitacao pedido={acao.pedido} currentUser={currentUser} semRemoverItens={acao.pedido.status_compra !== 'Pendente'} onClose={() => setAcao(null)} onFeito={aposAcao} />}
      </React.Suspense>
    </>
  );
}
