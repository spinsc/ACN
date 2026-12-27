// A FICHA de uma solicitação (compra, demanda ou análise): tudo o que a pessoa preencheu ao pedir e o andamento. Serve ao detalhe ao lado da lista e à janela "Ver" da Tabela
// (MinhasSolicitacoesTab.tsx). Visual novo: etapa 26 do PLANO_VISUAL_NOVO.md (27/12/2026).
import React, { useEffect, useState } from 'react';
import { bancoMencoes as supabase } from './banco';
import type { Database } from './banco/tipos.mencoes';
import type { PedidoCompra } from './PedidoCompraTipo';
import type { UsuarioLogado } from './UsuarioLogado';
import { DEVOLVIDA } from './ComprasDevolucao';
import { Faixa, Selo, diaBR, type Familia } from './Interface';
import { lerEntregas, entregasDoPedido, temEntrega } from './ComprasEntregas';
import { PrevisaoDoPedido } from './ComprasEntregasView';
import { TIPO_LABEL } from './VinculoPicker';
// 10/11/2026 (pedido do usuário): o "Ver" mostra TUDO o que a pessoa preencheu ao pedir, usando as mesmas peças das telas dos setores
import { ItensDemandaView, vinculosDaDemanda, enderecoDoLink, type ItemDemanda } from './DemandaItens';
import { membrosDe } from './DemandaExtras';
import { caminhoDoValor } from './ArquivoPrivadoRegras';
import { LinkDeArquivo, GrupoDeArquivos } from './ArquivoPrivadoTela';
import { TIPOS_DE_CUSTO, FORMAS_DE_PAGAMENTO } from './PagamentoDeTerceiro';
import { lerReservasDaDemanda } from './ViagemReservas';
import { prioridadeDoPedido, observacoesSemPrioridade } from './PedidoDaFaltaDaOp';
import { CartaoVn, DadosVn, ParteVn } from './VisualNovo';

type Linha<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];
export type DemandaAvulsa = Omit<Linha<'demandas_avulsas'>, 'cancelada_por_pessoa_id' | 'criado_por_nome_pessoa_id' | 'criado_por_pessoa_id' | 'responsavel_nome_pessoa_id' | 'centro_custo_id' | 'grupo_id' | 'origem' | 'pedido_compra_id' | 'pintura_pedido_id' | 'pintura_servico_id' | 'responsavel_email' | 'trechos'>;
export type DemandaDoSetor = Pick<Linha<'demandas_setoriais'>, 'id' | 'numero_demanda' | 'setor_destino' | 'setor_origem' | 'descricao' | 'status' | 'prioridade' | 'data_abertura' | 'data_inicio' | 'data_conclusao' | 'updated_at' | 'responsavel_nome'
  | 'numero_opl' | 'opl' | 'chassi' | 'tipo_solicitacao' | 'quantidade' | 'unidade' | 'logs_demanda' | 'criado_por' | 'criado_por_nome' | 'observacoes_execucao' | 'centro_custo' | 'anexos' | 'valor_compra' | 'data_prevista_recebimento' | 'sac_os_id'>;
export type Analise = Pick<Linha<'analise_solicitacoes'>, 'id' | 'origem' | 'origem_titulo' | 'origem_numero' | 'status' | 'criado_por' | 'criado_em' | 'cancelada_em' | 'cancelada_por' | 'motivo_cancelamento'>
  & { analise_setores: Pick<Linha<'analise_setores'>, 'setor' | 'status' | 'analisado_em' | 'analisado_por'>[] | null };
/** Uma linha da lista: compra, demanda ou análise de quem está logado. `bruto` é a linha como veio do banco. */
export type Solicitacao = {
  chave: string; tipo: 'compra' | 'demanda' | 'analise'; numero: string; titulo: string; resumo: string; para: string;
  situacao: string | null; familia: Familia; aberta: boolean; devolucao?: { por: string; em: string } | null;
  criadoEm: string | null; movimentoEm: string | null; prazo: string | null; responsavel: string | null; bruto: PedidoCompra | DemandaAvulsa | DemandaDoSetor | Analise;
  origemTabela?: 'avulsa' | 'setorial'; participante?: boolean; aberta_por?: string;
};
type Arquivo = { id?: string; nome?: string | null; url?: string | null; descricao?: string | null; criado_em?: string | null };
type Andamento = { data?: string; hora?: string; usuario?: string; texto?: string };
type EtapaDaDemanda = { num?: number; setor?: string; obs_criacao?: string; responsavel_nome?: string; prazo?: string; status?: string };
/** O que a janela de detalhe lê de outras tabelas (anexos, veículo da frota, entrega de cada fornecedor). */
type Reservas = Awaited<ReturnType<typeof lerReservasDaDemanda>>['lista'];
type Veiculo = Pick<Linha<'frota_veiculos'>, 'id' | 'apelido' | 'modelo' | 'placa'>;
type Extras = {
  pronto: boolean; anexos: Arquivo[]; reservas: Reservas; frota: Record<string, Veiculo>; erros: string[];
  entregas: Awaited<ReturnType<typeof lerEntregas>>['linhas']; entregasLidas: boolean;
};

export const TIPO_ROTULO: Record<string, string> = { compra: 'Compra', demanda: 'Demanda', analise: 'Análise' };
export const dh = (v: string | null | undefined) => v ? new Date(v).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';
/** O prazo como a lista o mostra: só o dia. */
export const prazoDe = (i: Solicitacao) => (i.prazo ? diaBR(String(i.prazo).length > 10 && /T/.test(String(i.prazo)) ? i.prazo : String(i.prazo).slice(0, 10)) : '—');
export const nomeDe = (i: Solicitacao) => (i.numero ? i.numero + ' · ' : '') + i.titulo;
export const SeloDoParticipante = ({ i }: { i: Solicitacao }) => (i.participante
  ? <Selo familia="info" ponto={false} title={i.aberta_por ? 'Aberta por ' + i.aberta_por : undefined}>Você é participante{i.aberta_por ? ' · aberta por ' + i.aberta_por : ''}</Selo> : null);

// ── Detalhe (só leitura) ──────────────────────────────────────────────────────
// 10/11/2026 (pedido do usuário): o "Ver" mostra TUDO o que a pessoa preencheu ao pedir (compra: itens com valor, fornecedor e link, data desejada, prioridade,
// centro de custo, vínculo, observações, anexos...; demanda: itens, vínculos, envolvidos, pagamento, veículo, arquivos...). Só o que ficou em branco fica de fora.
// Dinheiro (valor de item, valor da compra, valor a pagar) segue a marca "ver valores" da pessoa, porque o comprador ou o setor pode ter preenchido depois.
function Campo({ rot, largo, children }: { rot: React.ReactNode; /** texto corrido e listas: a linha inteira */ largo?: boolean; children?: React.ReactNode }) {
  if (children == null || children === '' || children === false) return null;
  return <div className="acn-sol-campo" data-largo={largo || undefined}><span>{rot}</span><div>{children}</div></div>;
}
// texto corrido (quebra de linha preservada); vazio não vira campo
const txt = (t: unknown) => (String(t ?? '').trim() ? <div className="acn-sol-texto">{String(t).trim()}</div> : null);
const reais = (v: unknown) => (v != null && v !== '' && Number.isFinite(Number(v)) ? 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : null);
const diaDe = (v: Parameters<typeof diaBR>[0]) => (v ? diaBR(v) : null);
const rotuloDe = (lista: { id: string; rotulo: string }[], id: string) => lista.find(x => x.id === id)?.rotulo || id || '';
const TIPOS_SOLICITACAO: Record<string, string> = { compra: 'Compra', falta_op: 'Falta para a OP', reposicao_estoque: 'Reposição de estoque', liberacao_parcial_bom: 'Liberação parcial da BOM' };

function Linhas({ pares }: { pares: [string, React.ReactNode][] }) {
  const lista = pares.filter(([, v]) => v != null && v !== '' && v !== false);
  if (!lista.length) return null;
  return <ul className="acn-sol-itens">{lista.map(([k, v], i: number) => <li key={i}><strong>{k}:</strong> {v}</li>)}</ul>;
}

function ListaDeArquivos({ arquivos }: { arquivos: Arquivo[] }) {
  return (
    <GrupoDeArquivos zip="Arquivos da solicitacao">
    <ul className="acn-sol-itens">
      {arquivos.map((a, k: number) => {
        // arquivo de pasta que já mora no bucket privado (valor "privado:…" ou endereço público antigo dela) abre pelo endereço assinado (plano do bucket privado, B1, 26/11/2026)
        const privado = !!caminhoDoValor(a.url);
        const href = privado ? null : enderecoDoLink(a.url);
        return (
          <li key={a.id || k}>
            {privado ? <LinkDeArquivo nome={a.nome} valor={a.url}>{a.nome || 'arquivo'}</LinkDeArquivo>
              : href ? <a href={href} target="_blank" rel="noreferrer">{a.nome || a.url}</a> : <>{a.nome || a.url}</>}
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
function dadosDaCompra(b: PedidoCompra) {
  const itens = (Array.isArray(b.itens) ? b.itens : []).filter((i: ItemDemanda) => String(i?.nome || '').trim());
  const obs = String(b.observacoes_compra || '');
  const prioridade = prioridadeDoPedido(obs);   // 15/12/2026: inclui "OP parada" (o pedido da falta de uma OP)
  const observacoes = observacoesSemPrioridade(obs);
  const geradas = new Set(itens.map((i: ItemDemanda) => `${i.quantidade || 1}× ${i.nome}${i.descricao ? ` (${i.descricao})` : ''}`));
  const texto = String(b.descricao_material || '').split('\n').filter(l => !geradas.has(l)).join('\n').trim();
  // depois da cotação escolhida o fornecedor da compra passa a ser o vencedor; antes disso é o que a pessoa sugeriu
  const fornecedorEhSugestao = ['Pendente', 'Em Andamento'].includes(b.status_compra!);
  return { itens, prioridade, observacoes, texto, fornecedorEhSugestao };
}

// 27/11/2026 (pedido da Tati): depois de abrir a compra, quem pediu recebe um orçamento e precisa anexá-lo ao pedido que o Compras vai transformar em OC.
// O arquivo entra pelo mesmo caminho do Compras (`enviarAnexosCompra`: bucket privado, tabela de anexos do pedido) e deixa a linha "Anexou: …" no histórico,
// então o comprador o vê na Mesa de Cotações e no Resumo. Só acrescenta: remover anexo continua sendo do Compras. Pedido descartado não recebe mais arquivo.
// `aoLado`: a ficha está ao lado da lista. Ali só esta caixa recebe o arquivo arrastado: solto sobre outra solicitação da lista, ele iria para a compra que está aberta.
function AnexarNaCompra({ pedido, aoLado, currentUser, aoAnexar }: { pedido: PedidoCompra; aoLado?: boolean; currentUser: UsuarioLogado; aoAnexar: () => Promise<void> }) {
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
    <div data-acn-nao-suja="" className={'acn-sol-anexar' + (arrastando ? ' arrastando' : '')}
      onDragEnter={e => { if (!temArquivos(e)) return; e.preventDefault(); sobre.current++; setArrastando(true); }}
      onDragOver={e => { if (!temArquivos(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = enviando ? 'none' : 'copy'; }}
      onDragLeave={e => { if (!temArquivos(e)) return; sobre.current = Math.max(0, sobre.current - 1); if (!sobre.current) setArrastando(false); }}
      onDrop={e => { if (!temArquivos(e)) return; e.preventDefault(); sobre.current = 0; setArrastando(false); enviar(Array.from(e.dataTransfer.files || [])); }}>
      <label className={'acn-b acn-b-secundario acn-b-p' + (enviando ? ' ocupado' : '')}>
        <input type="file" data-soltar={aoLado ? 'pular' : undefined} multiple hidden disabled={enviando} onChange={e => { const lista = Array.from(e.target.files || []); e.target.value = ''; enviar(lista); }} />
        {enviando ? 'Enviando…' : 'Anexar arquivo'}
      </label>
      <span className="acn-ajuda">{arrastando ? 'Solte os arquivos para anexar.' : 'Orçamento, foto ou qualquer arquivo (até 20 MB cada). Dá para arrastar para cá.'}</span>
      {aviso && <Faixa tom={aviso.tom}>{aviso.texto}</Faixa>}
    </div>
  );
}

/** `leitura` muda quando a tela relê: os anexos e as entregas são lidos de novo junto. */
export default function FichaDaSolicitacao({ item, aoLado, verValores, currentUser, leitura }: { item: Solicitacao; aoLado?: boolean; verValores: boolean; currentUser: UsuarioLogado; leitura: number }) {
  const compra = item.tipo === 'compra' ? item.bruto as PedidoCompra : null;
  const avulsa = item.tipo === 'demanda' && item.origemTabela === 'avulsa' ? item.bruto as DemandaAvulsa : null;
  const setorial = item.tipo === 'demanda' && item.origemTabela === 'setorial' ? item.bruto as DemandaDoSetor : null;
  const analise = item.tipo === 'analise' ? item.bruto as Analise : null;
  const [extras, setExtras] = useState<Extras>({ pronto: false, anexos: [], reservas: [], frota: {}, erros: [], entregas: [], entregasLidas: false });

  // o que mora em outras tabelas: anexos da compra, arquivos da demanda e o veículo da frota reservado para ela. Leitura que falha avisa; nunca vira "nenhum anexo".
  useEffect(() => {
    let vivo = true;
    (async () => {
      const erros: string[] = []; let anexos: Arquivo[] = []; let reservas: Reservas = []; const frota: Record<string, Veiculo> = {};
      let entregas: Extras['entregas'] = []; let entregasLidas = false;
      if (compra) {
        const { data, error } = await supabase.from('pcp_pedidos_compra_anexos').select('id,nome,url,criado_em').eq('pedido_id', compra.id).order('criado_em');
        if (error) erros.push('os anexos (' + error.message + ')'); else anexos = data || [];
        // E4 (17/11/2026): a previsão é uma por fornecedor; leitura que falha avisa e a tela volta à data mais distante do pedido
        if (temEntrega(compra)) {
          const en = await lerEntregas([compra.id]);
          if (en.erro) erros.push('a data de cada fornecedor (' + en.erro + ')'); else { entregas = en.linhas; entregasLidas = true; }
        }
      } else if (avulsa) {
        const [an, rs] = await Promise.all([
          supabase.from('demanda_avulsa_anexos').select('id,nome,url,descricao,criado_em').eq('demanda_id', avulsa.id).order('criado_em'),
          lerReservasDaDemanda(avulsa.id),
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
  }, [item.chave, item.situacao, leitura]);   // a situação também: a compra que passou a Comprado ganha a data de cada fornecedor

  // depois de anexar, a lista da janela é lida de novo do banco (nunca só somada na tela); leitura que falha avisa
  const recarregarAnexos = async () => {
    if (!compra) return;
    const { data, error } = await supabase.from('pcp_pedidos_compra_anexos').select('id,nome,url,criado_em').eq('pedido_id', compra.id).order('criado_em');
    if (error) setExtras((e) => ({ ...e, erros: [...e.erros.filter((x: string) => !x.startsWith('os anexos')), 'os anexos (' + error.message + ')'] }));
    else setExtras((e) => ({ ...e, anexos: data || [], erros: e.erros.filter((x: string) => !x.startsWith('os anexos')) }));
  };

  const c = compra && dadosDaCompra(compra);
  // anexos: a compra e a demanda avulsa vêm das tabelas; a demanda dos setores guarda os arquivos numa lista na própria linha
  const arquivos: Arquivo[] = setorial
    ? (Array.isArray(setorial.anexos) ? setorial.anexos : []).map((x: string | Arquivo) => (typeof x === 'string' ? { nome: x, url: x } : x)).filter((x: Arquivo | null) => x && (x.url || x.nome))
    : extras.anexos;
  // andamentos: todos, do mais novo para o mais antigo
  const andamentos: Andamento[] = (avulsa ? avulsa.informacoes : setorial ? setorial.logs_demanda : null) || [];
  const todosAndamentos = [...andamentos].reverse();
  const vinculos = avulsa ? vinculosDaDemanda(avulsa) : [];
  const etapas: EtapaDaDemanda[] = avulsa && Array.isArray(avulsa.etapas) ? avulsa.etapas : [];
  const envolvidos = avulsa ? membrosDe(avulsa) : [];
  const pg = avulsa && avulsa.pagamento_terceiro?.favorecido ? avulsa.pagamento_terceiro : null;
  const carro = (r: Reservas[number]) => { const v = extras.frota[r.frota_id]; return v ? [v.apelido, v.modelo, v.placa].filter(Boolean).join(' · ') : 'Veículo da frota'; };

  const temAndamento = compra && (compra.numero_oc || (verValores && compra.valor_compra != null) || compra.data_prevista_recebimento || compra.forma_recebimento === 'coleta' || compra.data_recebimento_real || compra.reprocessos || String(compra.motivo_descarte || '').trim());
  return (
    <div className="acn-sol-ficha">
      <SeloDoParticipante i={item} />
      {compra?.status_compra === DEVOLVIDA && (
        <Faixa tom="erro">
          <strong>Motivo da devolução:</strong> {compra.motivo_devolucao || 'não informado'}
          {item.devolucao ? <> — {item.devolucao.por}, {dh(item.devolucao.em)}</> : compra.devolvida_em ? <> — {dh(compra.devolvida_em)}</> : null}
        </Faixa>
      )}
      <DadosVn dados={[{ rotulo: 'Para', valor: item.para || '—' }, { rotulo: 'Aberta em', valor: dh(item.criadoEm) }, { rotulo: 'Última movimentação', valor: dh(item.movimentoEm) },
        ...(item.prazo ? [{ rotulo: 'Prazo', valor: avulsa ? dh(item.prazo) : prazoDe(item) }] : [])]} />
      {extras.erros.map((e: string, i: number) => <Faixa key={i} tom="erro">Não foi possível ler {e}. Pode haver informações que não aparecem aqui.</Faixa>)}

      {compra && c && (<>
        <CartaoVn titulo="O que foi pedido"><div className="acn-sol-campos">
        {c.texto && <Campo largo rot="Pedido">{txt(c.texto)}</Campo>}
        {c.itens.length > 0 && <div className="acn-sol-largo"><ItensDemandaView itens={c.itens} mostrarValor={verValores} /></div>}
        {c.itens.length === 0 && <Campo rot="Quantidade">{compra.quantidade}</Campo>}
        <Campo rot="Prioridade">{c.prioridade}</Campo>
        <Campo rot="Data desejada">{diaDe(compra.prazo_entrega)}</Campo>
        <Campo rot="Centro de custo">{compra.centro_custo}</Campo>
        <Campo largo rot="Vinculada a">{compra.vinculo_tipo ? `${TIPO_LABEL[compra.vinculo_tipo] || compra.vinculo_tipo}${compra.vinculo_descricao ? ': ' + compra.vinculo_descricao : ''}` : (compra.vinculo_descricao || (compra.opl ? 'OP ' + compra.opl : ''))}</Campo>
        <Campo rot="Comprador indicado">{compra.comprador_nome}</Campo>
        <Campo rot={c.fornecedorEhSugestao ? 'Fornecedor sugerido' : 'Fornecedor da compra'}>{compra.fornecedor}</Campo>
        <Campo largo rot="Link">{compra.link_url ? (enderecoDoLink(compra.link_url) ? <a href={enderecoDoLink(compra.link_url)!} target="_blank" rel="noreferrer">{compra.link_url}</a> : compra.link_url) : null}</Campo>
        <Campo largo rot="Observações">{txt(c.observacoes)}</Campo>
        <Campo largo rot="Observações da compra">{txt(compra.observacoes)}</Campo>
        <Campo rot="Solicitado por">{[compra.criado_por_nome || compra.criado_por, compra.criado_por_setor].filter(Boolean).join(' · ')}</Campo>
        <Campo rot="Corrigida e devolvida ao Compras">{compra.corrigida_em && ['Pendente', 'Em Andamento'].includes(compra.status_compra!) ? dh(compra.corrigida_em) : null}</Campo>
        </div></CartaoVn>
        {(extras.anexos.length > 0 || (extras.pronto && compra.status_compra !== 'Descartada')) && (
          <ParteVn titulo="Anexos"><CartaoVn>
            {extras.anexos.length > 0 && <ListaDeArquivos arquivos={extras.anexos} />}
            {extras.pronto && compra.status_compra !== 'Descartada' && (
              <AnexarNaCompra pedido={compra} aoLado={aoLado} currentUser={currentUser} aoAnexar={recarregarAnexos} />
            )}
          </CartaoVn></ParteVn>
        )}
        {/* só entra quando há algo do andamento para mostrar (compra recém-pedida não tem nada disso) */}
        {temAndamento && <ParteVn titulo="Andamento da compra"><CartaoVn><div className="acn-sol-campos">
        <Campo rot="Ordem de compra">{compra.numero_oc}</Campo>
        {verValores && <Campo rot="Valor da compra">{reais(compra.valor_compra)}</Campo>}
        {extras.entregasLidas && entregasDoPedido(compra, extras.entregas).length > 1
          ? <Campo rot="Previsão de recebimento"><PrevisaoDoPedido pedido={compra} linhas={extras.entregas} comAno /></Campo>
          : <Campo rot="Previsão de recebimento">{diaDe(compra.data_prevista_recebimento)}</Campo>}
        <Campo rot="Forma de recebimento">{compra.forma_recebimento === 'coleta' ? 'Coleta pelo Compras' + (compra.coletado_em ? ' (coletado em ' + diaBR(compra.coletado_em) + ')' : '') : null}</Campo>
        <Campo rot="Recebida em">{diaDe(compra.data_recebimento_real)}</Campo>
        <Campo rot="Voltou para refazer">{compra.reprocessos ? `${compra.reprocessos} vez(es)` : null}</Campo>
        <Campo largo rot="Motivo do descarte">{txt(compra.motivo_descarte)}</Campo>
        </div></CartaoVn></ParteVn>}
      </>)}

      {avulsa && (<>
        <CartaoVn titulo="O que foi pedido"><div className="acn-sol-campos">
        <Campo rot="Prioridade">{avulsa.prioridade}</Campo>
        <Campo largo rot="Descrição">{txt(avulsa.descricao)}</Campo>
        {Array.isArray(avulsa.itens) && avulsa.itens.some((i: ItemDemanda) => String(i?.nome || '').trim()) && <div className="acn-sol-largo"><ItensDemandaView itens={avulsa.itens.filter((i: ItemDemanda) => String(i?.nome || '').trim())} mostrarValor={verValores} /></div>}
        {vinculos.length > 0 && <Campo largo rot="Vinculada a"><ul className="acn-sol-itens">{vinculos.map((v, k: number) => <li key={k}>{TIPO_LABEL[v.tipo] || v.tipo}{v.descricao ? ': ' + v.descricao : ''}</li>)}</ul></Campo>}
        <Campo rot="Centro de custo">{avulsa.centro_custo}</Campo>
        <Campo rot="Pintura">{avulsa.pintura ? 'Sim' + (avulsa.pintura_tipo ? ' — ' + avulsa.pintura_tipo : '') : null}</Campo>
        {pg && <Campo largo rot="Pagamento a terceiro"><Linhas pares={[
          ['Favorecido', pg.favorecido], ['CPF ou CNPJ', pg.documento], ['Tipo de custo', rotuloDe(TIPOS_DE_CUSTO, pg.tipo)],
          ['Valor a pagar', verValores ? reais(pg.valor) : null], ['Vencimento', diaDe(pg.vencimento)], ['Forma de pagamento', rotuloDe(FORMAS_DE_PAGAMENTO, pg.forma)],
          ['Dados para pagar', pg.dados_pagamento], ['Observação', pg.observacao],
        ]} /></Campo>}
        {extras.reservas.length > 0 && <Campo largo rot="Veículo da frota"><ul className="acn-sol-itens">{extras.reservas.map((r) => (
          <li key={r.id}>{carro(r)} · {diaBR(r.data_inicio)} a {diaBR(r.data_fim)} · {r.motivo}{r.responsavel_nome ? ' · com ' + r.responsavel_nome : ''}{r.observacao ? ' — ' + r.observacao : ''}{r.status === 'cancelada' ? <span className="acn-fraco"> (cancelada{r.motivo_cancelamento ? ': ' + r.motivo_cancelamento : ''})</span> : null}</li>
        ))}</ul></Campo>}
        {envolvidos.length > 0 && <Campo largo rot="Envolvidos">{envolvidos.map(m => m.nome).join(', ')}</Campo>}
        <Campo rot="Responsável">{avulsa.responsavel_nome}</Campo>
        <Campo largo rot="Observações">{txt(avulsa.observacoes)}</Campo>
        <Campo rot="Início da execução">{avulsa.data_inicio ? dh(avulsa.data_inicio) : null}</Campo>
        <Campo rot="Concluída em">{avulsa.data_fim ? dh(avulsa.data_fim) : null}</Campo>
        <Campo rot="Cancelada">{avulsa.cancelada_em ? dh(avulsa.cancelada_em) + (avulsa.cancelada_por ? ' por ' + avulsa.cancelada_por : '') : null}</Campo>
        <Campo largo rot="Motivo do cancelamento">{txt(avulsa.motivo_cancelamento)}</Campo>
        </div></CartaoVn>
        {etapas.length > 0 && <ParteVn titulo="Etapas"><CartaoVn><ul className="acn-sol-itens">{etapas.map((e, k) => (
          <li key={k}><strong>Etapa {e.num || k + 1}</strong>{e.setor ? ' · ' + e.setor : ''}{e.obs_criacao ? ' — ' + e.obs_criacao : ''}
            <span className="acn-fraco"> {[e.responsavel_nome, e.prazo ? 'prazo ' + dh(e.prazo) : '', e.status].filter(Boolean).join(' · ')}</span></li>
        ))}</ul></CartaoVn></ParteVn>}
      </>)}

      {setorial && (<>
        <CartaoVn titulo="O que foi pedido"><div className="acn-sol-campos">
        <Campo rot="Tipo de solicitação">{setorial.tipo_solicitacao ? (TIPOS_SOLICITACAO[setorial.tipo_solicitacao] || setorial.tipo_solicitacao) : null}</Campo>
        <Campo rot="Pedida por">{setorial.setor_origem}</Campo>
        <Campo rot="Prioridade">{setorial.prioridade}</Campo>
        <Campo largo rot="Descrição">{txt(String(setorial.descricao || '').replace(/^\[AJUSTE\]\s*/, ''))}</Campo>
        <Campo rot="Quantidade">{setorial.quantidade != null ? `${Number(setorial.quantidade).toLocaleString('pt-BR', { maximumFractionDigits: 3 })} ${setorial.unidade || ''}`.trim() : null}</Campo>
        <Campo rot="OP">{setorial.numero_opl || setorial.opl}</Campo>
        <Campo rot="Chassi">{setorial.chassi}</Campo>
        <Campo rot="OS do SAC">{setorial.sac_os_id ? 'Ligada a uma OS do SAC' : null}</Campo>
        <Campo rot="Centro de custo">{setorial.centro_custo}</Campo>
        {verValores && <Campo rot="Valor da compra">{reais(setorial.valor_compra)}</Campo>}
        <Campo rot="Previsão de recebimento">{diaDe(setorial.data_prevista_recebimento)}</Campo>
        <Campo rot="Responsável">{setorial.responsavel_nome}</Campo>
        <Campo largo rot="Observações da execução">{txt(setorial.observacoes_execucao)}</Campo>
        <Campo rot="Início da execução">{setorial.data_inicio ? dh(setorial.data_inicio) : null}</Campo>
        <Campo rot="Concluída em">{setorial.data_conclusao ? dh(setorial.data_conclusao) : null}</Campo>
        </div></CartaoVn>
      </>)}

      {item.tipo === 'demanda' && arquivos.length > 0 && <ParteVn titulo="Arquivos"><CartaoVn><ListaDeArquivos arquivos={arquivos} /></CartaoVn></ParteVn>}

      {item.tipo === 'demanda' && todosAndamentos.length > 0 && (
        <ParteVn titulo={`Andamentos (${todosAndamentos.length})`}><CartaoVn>
          <ul className="acn-sol-andamentos">
            {todosAndamentos.map((a, k) => <li key={k}><small>{dh(a.data || a.hora)} · {a.usuario || ''}</small><div>{a.texto}</div></li>)}
          </ul>
        </CartaoVn></ParteVn>
      )}

      {analise && (
        <CartaoVn titulo="O que foi pedido"><div className="acn-sol-campos">
        <Campo rot="Origem">{item.resumo}{item.numero ? ' ' + item.numero : ''}</Campo>
        <Campo largo rot="Setores pedidos">
          <ul className="acn-sol-itens">
            {(analise.analise_setores || []).map((s, k) => (
              <li key={k}>{s.setor}: {s.status === 'analisado' ? <strong className="acn-txt-ok">analisado</strong> : s.status === 'cancelado' ? 'cancelado' : 'pendente'}{s.analisado_em ? <span className="acn-fraco"> · {dh(s.analisado_em)}{s.analisado_por ? ' · ' + s.analisado_por : ''}</span> : null}</li>
            ))}
          </ul>
        </Campo>
        <Campo rot="Cancelada">{analise.cancelada_em ? dh(analise.cancelada_em) + (analise.cancelada_por ? ' por ' + analise.cancelada_por : '') : null}</Campo>
        <Campo largo rot="Motivo do cancelamento">{txt(analise.motivo_cancelamento)}</Campo>
        </div></CartaoVn>
      )}

      {!extras.pronto && (compra || avulsa) && <div className="acn-ajuda">Carregando anexos…</div>}
    </div>
  );
}
