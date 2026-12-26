// Janelas pequenas do Compras (etapa 10 do visual novo, 25/12/2026): vínculo e link, todos os recebidos e as coletas. Saíram do ComprasTab.tsx; as leituras, as regras e as gravações são as mesmas.
import React, { useEffect, useRef, useState } from 'react';
import { mdiClipboardTextOutline, mdiContentSaveOutline } from '@mdi/js';
import { bancoCompras as supabase } from './banco';
import { dataMaisProxima, entregasDoPedido, lerEntregas } from './ComprasEntregas';
import { PrevisaoDoPedido } from './ComprasEntregasView';
import { DescricaoCompacta, SeloOrigemCompra } from './ComprasPecas';
import type { ItemDoPedido, LinhaDeEntrega } from './ComprasTipos';
import { confirmar } from './Feedback';
import Icone from './Icone';
import { Botao, Faixa, Selo } from './Interface';
import { nomeDoPedido } from './NomeDoPedido';
import type { PedidoCompra } from './PedidoCompraTipo';
import { combinaBusca } from './SearchUtils';
import { VinculoPicker, type VinculoValue } from './VinculoPicker';
import { BuscaVn } from './VisualNovo';
import { JanelaVn } from './VisualNovoJanela';

const itensDoPedido = (p: { itens?: unknown } | null | undefined): ItemDoPedido[] =>
  Array.isArray(p?.itens) ? (p.itens as ItemDoPedido[]).filter((i) => String(i?.nome || '').trim()) : [];

export function ModalVinculoCompra({ pedido, onClose, onSalvo }: { pedido: PedidoCompra; onClose: () => void; onSalvo?: () => void }) {
  const [vinculo, setVinculo] = useState<VinculoValue | null>(pedido.vinculo_tipo ? { tipo: pedido.vinculo_tipo, id: pedido.vinculo_id ?? '', descricao: pedido.vinculo_descricao ?? '' } : null);
  const [link, setLink] = useState(pedido.link_url || '');
  const [salvando, setSalvando] = useState(false);
  const emAcao = useRef(false);   // 7.58: clique duplo gravava duas vezes
  const salvar = async () => {
    if (emAcao.current) return;
    const l = link.trim();
    if (l && !/^https?:\/\//i.test(l)) { alert('O link precisa começar com http:// ou https://'); return; }
    if (vinculo?.tipo === 'compra' && String(vinculo.id) === String(pedido.id)) { alert('Não dá para vincular a requisição a ela mesma.'); return; }
    emAcao.current = true;
    setSalvando(true);
    const { error } = await supabase.from('pcp_pedidos_compra').update({
      vinculo_tipo: vinculo?.tipo || null, vinculo_id: vinculo?.id || null, vinculo_descricao: vinculo?.descricao || null, link_url: l || null,
    }).eq('id', pedido.id);
    emAcao.current = false;
    setSalvando(false);
    if (error) { alert('Erro ao salvar: ' + error.message); return; }
    onSalvo?.();
  };
  return (
    <JanelaVn nome="Vínculo e link" tamanho="pequena" titulo={`Vínculo e link — ${pedido.numero_pedido}`} sub={nomeDoPedido(pedido)} onFechar={onClose}
      rodape={<><Botao variante="primario" icone={mdiContentSaveOutline} disabled={salvando} onClick={salvar}>{salvando ? 'Salvando...' : 'Salvar'}</Botao><Botao onClick={onClose}>Cancelar</Botao></>}>
      <div className="acn-cpr-form">
          <div className="form-group">
            <label className="acn-label">Vincular a um PV, OP, OS, outra compra ou OFI</label>
            <VinculoPicker value={vinculo} onSelect={setVinculo} onClear={() => setVinculo(null)} />
          </div>
          <div className="form-group">
            <label className="acn-label">Link (opcional)</label>
            <input className="acn-input" placeholder="https://..."
              value={link} onChange={e => setLink(e.target.value)} />
          </div>
      </div>
    </JanelaVn>
  );
}

// ─── TODOS OS RECEBIDOS ───────────────────────────────────────────────────────
// A coluna do quadro mostra só os 10 mais recentes; o histórico inteiro fica
// aqui, em lista, com busca — é consulta, não fila de trabalho.
export function ModalRecebidos({ lista, canVerValor, onAbrir, onClose }: { lista: PedidoCompra[]; canVerValor?: boolean; onAbrir: (p: PedidoCompra) => void; onClose: () => void }) {
  const [busca, setBusca] = useState('');
  const moedaBr = (v: unknown) => v ? new Intl.NumberFormat('pt-BR', { style:'currency', currency:'BRL' }).format(Number(v)) : '—';
  const dataBr  = (d: unknown) => d ? new Date(String(d).slice(0,10) + 'T00:00:00').toLocaleDateString('pt-BR') : '—';
  const filtrados = busca.trim()
    ? lista.filter((p) => combinaBusca([p.numero_pedido, p.codigo_antigo, p.numero_oc, p.descricao_material, p.fornecedor, p.opl], busca))
    : lista;
  return (
    <JanelaVn nome="Recebidos" titulo={`Recebidos (${lista.length})`} onFechar={onClose} rodape={<Botao onClick={onClose}>Fechar</Botao>}>
      <div className="acn-cpr-recebidos-busca" data-acn-nao-suja=""><BuscaVn valor={busca} onChange={setBusca} dica="Buscar por número, OC, descrição, fornecedor ou OP" aria-label="Buscar nos recebidos" /></div>
          <div className="acn-rolagem acn-cmp-recebidos-lista">
            <table className="acn-tabela acn-densa">
              <thead><tr>
                <th>Pedido</th><th>Descrição</th><th>Fornecedor</th>
                <th>Recebido em</th>{canVerValor && <th className="acn-dir">Valor</th>}
              </tr></thead>
              <tbody>
                {filtrados.map((p) => (
                  <tr key={p.id} onClick={() => onAbrir(p)} className="acn-cmp-clicavel" title="Abrir o resumo da requisição">
                    <td>
                      <Botao pequeno variante="discreto" className="acn-cmp-link" onClick={e => { e.stopPropagation(); onAbrir(p); }}>{p.numero_pedido}</Botao>
                      {p.numero_oc && <div className="acn-cmp-oc acn-prod-ic"><Icone path={mdiClipboardTextOutline} size={11} /> {p.numero_oc}</div>}
                      <SeloOrigemCompra p={p} />
                    </td>
                    <td className="acn-cmp-desc"><DescricaoCompacta texto={nomeDoPedido(p)} linhas={1} /></td>
                    <td>{p.fornecedor || '—'}</td>
                    <td className="acn-num">{dataBr(p.data_conclusao)}</td>
                    {canVerValor && <td className="acn-dir acn-num acn-txt-ok">{moedaBr(p.valor_compra)}</td>}
                  </tr>
                ))}
                {filtrados.length === 0 && (
                  <tr><td colSpan={canVerValor ? 5 : 4} className="acn-centro acn-fraco">Nada encontrado para "{busca}".</td></tr>
                )}
              </tbody>
            </table>
          </div>
    </JanelaVn>
  );
}

// ─── COLETAS (pedido do usuário em 20/10/2026) ───────────────────────────────
// O Compras separa um dia para buscar o que comprou de fornecedores da região. Esta lista mostra as compras com coleta marcada e ainda não feita, agrupadas por dia, para o comprador ver o que
// buscar em cada dia e registrar a coleta (só depois disso a compra entra no recebimento da Logística, que confere a quantidade e credita o estoque).
const diaSemana = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' });
export function ModalColetas({ onRegistrar, onMudarDia, onAbrir, onClose }: { onRegistrar: (p: PedidoCompra, dia: string) => Promise<unknown>; onMudarDia: (p: PedidoCompra) => void; onAbrir: (p: PedidoCompra) => void; onClose: () => void }) {
  const [lista, setLista] = useState<PedidoCompra[] | null>(null);
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);
  const [ocupado, setOcupado] = useState(false);
  const [dias_, setDias] = useState<Record<string, string>>({});
  const [linhasEntregas, setLinhasEntregas] = useState<LinhaDeEntrega[]>([]);   // 17/11/2026: cada fornecedor com o seu dia de coleta (a coleta em si continua sendo registrada para o pedido todo)
  const hoje = new Date().toLocaleDateString('sv-SE');
  useEffect(() => {
    supabase.from('pcp_pedidos_compra')
      .select('id,numero_pedido,numero_oc,descricao_material,itens,fornecedor,quantidade,quantidade_comprada,data_prevista_recebimento,opl,status_compra,forma_recebimento,coletado_em,comprador_nome,vencedoras,vencedora_id,tem_divergencia,numero_nf,data_recebimento_real,quantidade_recebida,alerta_entrega_mencionado_em')
      .eq('status_compra', 'Comprado').eq('forma_recebimento', 'coleta').is('coletado_em', null).order('data_prevista_recebimento', { ascending: true, nullsFirst: false })
      .then(async ({ data, error }) => {
        if (error) { setErro(error.message); setLista(prev => prev ?? []); return; }
        const r = await lerEntregas((data || []).map((p) => p.id));
        setErro(r.erro ? `as datas de cada fornecedor: ${r.erro}` : '');
        if (!r.erro) setLinhasEntregas(r.linhas);
        // a leitura traz só as colunas que esta janela usa; o resto do pedido fica ausente (como era antes de tipar)
        setLista((data || []) as unknown as PedidoCompra[]);
      });
  }, [tentativa]);
  const grupos: { dia: string; itens: PedidoCompra[] }[] = [];
  (lista || []).forEach((p) => {
    // o pedido entra no dia da PRIMEIRA coleta que ainda falta; as datas dos outros fornecedores aparecem na própria linha
    const dia = dataMaisProxima(entregasDoPedido(p, linhasEntregas)) || String(p.data_prevista_recebimento || '').slice(0, 10) || 'sem-dia';
    const g = grupos.find(x => x.dia === dia);
    if (g) g.itens.push(p); else grupos.push({ dia, itens: [p] });
  });
  const resumoItens = (p: PedidoCompra) => {
    const its = itensDoPedido(p);
    return its.length ? its.map((i) => `${i.quantidade_comprada ?? i.quantidade ?? 1}× ${i.nome}`).join(' · ') : String(p.descricao_material || '').split('\n')[0];
  };
  const registrar = async (p: PedidoCompra, dia: string) => {
    if (ocupado) return;
    setOcupado(true);
    try { await onRegistrar(p, dia); setTentativa(n => n + 1); } finally { setOcupado(false); }
  };
  const registrarTodas = async (g: { itens: PedidoCompra[] }) => {
    if (ocupado) return;
    if (!await confirmar(`Registrar a coleta de ${g.itens.length} compra(s) como feita hoje?`)) return;
    setOcupado(true);
    try { for (const p of g.itens) await onRegistrar(p, hoje); setTentativa(n => n + 1); } finally { setOcupado(false); }
  };
  return (
    <JanelaVn nome="Coletas" titulo={`Coletas pelo Compras${lista ? ` (${lista.length})` : ''}`} onFechar={onClose} rodape={<Botao variante="primario" onClick={onClose}>Fechar</Botao>}
      sub="Compras com coleta marcada que ainda não foram buscadas, por dia. Ao registrar a coleta, a compra segue para a conferência do recebimento na Logística.">
          {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={() => setTentativa(n => n + 1)}>Tentar de novo</Botao>}>Não foi possível ler as coletas ({erro}). Isso não quer dizer que não haja coleta marcada.</Faixa>}
          {lista === null ? <div className="acn-fraco">Carregando…</div> : lista.length === 0 && !erro ? <div className="acn-empty">Nenhuma coleta pendente.</div> : grupos.map(g => {
            const atras = g.dia !== 'sem-dia' && g.dia < hoje;
            const dias = g.dia !== 'sem-dia' ? Math.floor((Date.parse(hoje + 'T12:00:00Z') - Date.parse(g.dia + 'T12:00:00Z')) / 86400000) : 0;
            return (
              <div key={g.dia} className="acn-quadro" data-coleta-dia={g.dia}>
                <div className="acn-cmp-chiplinha">
                  <strong className="acn-quadro-titulo">{g.dia === 'sem-dia' ? 'Sem dia marcado' : diaSemana(g.dia)}</strong>
                  {g.dia === hoje && <Selo familia="info" ponto={false}>hoje</Selo>}
                  {atras && <Selo familia="erro" ponto={false}>atrasada · {dias} d</Selo>}
                  <span className="acn-ajuda">{g.itens.length} compra(s)</span>
                  {g.dia <= hoje && g.itens.length > 1 && <Botao pequeno disabled={ocupado} onClick={() => registrarTodas(g)}>Todas coletadas hoje</Botao>}
                </div>
                {g.itens.map((p) => (
                  <div key={p.id} className="acn-cmp-res-cot acn-cmp-col-linha">
                    <span className="acn-forte">{p.numero_pedido}{p.numero_oc ? ` · ${p.numero_oc}` : ''}</span>
                    {entregasDoPedido(p, linhasEntregas).length > 1
                      ? <PrevisaoDoPedido pedido={p} linhas={linhasEntregas} comAno />
                      : <span>{p.fornecedor || 'Fornecedor não informado'}</span>}
                    <span className="acn-ajuda">{resumoItens(p)}</span>
                    <input type="date" className="acn-input" aria-label={`Dia em que ${p.numero_pedido} foi coletada`} max={hoje} value={dias_[p.id] ?? hoje}
                      onChange={e => setDias(d => ({ ...d, [p.id]: e.target.value }))} />
                    <Botao pequeno variante="primario" disabled={ocupado} onClick={() => registrar(p, dias_[p.id] ?? hoje)}>Registrar coleta</Botao>
                    <Botao pequeno disabled={ocupado} onClick={() => onMudarDia(p)}>Mudar o dia</Botao>
                    <Botao pequeno variante="discreto" onClick={() => onAbrir(p)}>Abrir</Botao>
                  </div>
                ))}
              </div>
            );
          })}
    </JanelaVn>
  );
}

