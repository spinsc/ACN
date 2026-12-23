// ─────────────────────────────────────────────────────────────────────────────
// PEDIDO DO PCP NA ENGENHARIA — os itens a desenvolver, um por linha (Etapa 18d, 13/10/2026)
//
// Decisão do usuário em 12/10/2026: a Engenharia deixa de receber a OP e passa a receber só SOLICITAÇÕES DE DESENVOLVIMENTO. O pedido que o PCP faz
// (SolicitarDesenvolvimento.tsx) chega aqui, na aba Desenvolvimento, com a OP anexada ("Ver OP") e uma linha por item: tipo, descrição e o item vendido de
// origem. A Engenharia dá andamento item a item: pendente → em andamento → entregue (ou cancelado, com motivo).
//
// Entregar um item significa que a composição dele naquele veículo está cadastrada (decisão do usuário: quem desenvolve cadastra a estrutura; o PCP só a
// aplica na OP). Por isso a linha mostra, ao vivo, se a estrutura do veículo × item já existe, e entregar sem ela pede confirmação — não trava: pode haver
// peça avulsa que não entra em estrutura nenhuma.
//
// Cronômetro por ITEM (pedido do usuário em 16/11/2026): o tempo não é mais da tarefa por completo, e sim de cada item solicitado. Cada item tem o seu relógio, em hora útil (segunda a sexta,
// 8:00 às 17:48), com pausa e retomada, e para sozinho às 17:48 — a mesma regra da demanda avulsa (HorarioDemanda.ts, PausaDaDemanda.tsx). O tempo do pedido é a SOMA dos itens.
// Iniciar abre o relógio; entregar ou cancelar o fecha; reabrir mantém o tempo de antes e deixa o item pausado (a pessoa retoma). Item que já estava em andamento antes do relógio existir fica
// sem tempo até alguém escolher "Iniciar o tempo": nenhum tempo é inventado.
//
// Quando todos os itens estão entregues ou cancelados o pedido vira "concluído" (`concluida = true`): é isso que fecha a pendência do lado do setor
// (OpPendencias.tsx), e o PCP então a libera para a produção. Reabrir um item reabre o pedido.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useRef } from 'react';
import { bancoDesenvolvimento as supabase } from './banco';
import { rotuloDoTipo } from './DesenvolvimentoTipos';
import { OplDetalheModal } from './AcnTabShared';
import { logChange } from './AuditSystem';
import { confirmar, pedirTexto } from './Feedback';
import { Botao, Faixa, Selo, type Familia } from './Interface';
import { mdiEyeOutline, mdiPuzzleOutline } from '@mdi/js';
import { abrirTrecho, fecharTrecho, situacaoDoRelogio, type ItemComRelogio } from './HorarioDemanda';
import { useAgora, confirmarAbertura, descricaoDoRelogio, tempoEmTexto, tempoDasEtapas } from './PausaDaDemanda';
import type { Livre } from './LivreTipos';
import type { Opl } from './OpTipo';
import type { Database } from './banco/tipos.desenvolvimento';
import type { Trecho } from './HorarioDemanda';
import { hojeISO } from './Interface';
import { avisarPcpDaEntrega, lerPessoasDaEngenharia } from './PedidoDevAvisos';
import { fraseDaListaNaEntrega } from './PedidoDevRegras';   // PCP 3.4
import { lerSinaisDaEstrutura, esquecerSinaisDaEstrutura } from './SinaisDaEstruturaDados';
import type { OpDoSinal } from './SinaisDaEstrutura';

const SITUACAO: Record<string, { rotulo: string; familia: Familia }> = {
  pendente: { rotulo: 'Pendente', familia: 'atencao' },
  em_andamento: { rotulo: 'Em andamento', familia: 'info' },
  entregue: { rotulo: 'Entregue', familia: 'ok' },
  cancelado: { rotulo: 'Cancelado', familia: 'neutro' },
};
type TabelaDosItens = Database['public']['Tables']['engenharia_desenvolvimento_itens'];
// a linha do item: `trechos` é a lista de trechos do relógio (coluna jsonb)
type ItemDoPedido = Omit<TabelaDosItens['Row'], 'trechos'> & { trechos?: Trecho[] | null };
type MudancaDoItem = Omit<TabelaDosItens['Update'], 'trechos'> & { trechos?: Trecho[] };
const fechado = (i: ItemDoPedido) => i.situacao === 'entregue' || i.situacao === 'cancelado';

export default function PedidoDoPcp({ demanda, onAtualizado, currentUser }: Livre) {
  const [itens, setItens] = useState<ItemDoPedido[] | null>(null);       // null = ainda lendo
  const [erro, setErro] = useState('');
  const [estrutura, setEstrutura] = useState<Map<string, boolean> | null>(null);   // item vendido → a estrutura no veículo existe? (null = não dá para saber)
  const [emAcao, setEmAcao] = useState<string | null>(null);   // id do item em gravação (desliga os botões dele)
  const trava = useRef(false);                                 // clique duplo em "Entregar"/"Cancelar" gravava duas vezes (cuidado da 7.51/7.52)
  const [opAberta, setOpAberta] = useState<Opl | null>(null);
  const agora = useAgora();
  // 3.3 (D10, 16/12/2026): quem foi escolhido para cuidar e a previsão de entrega que o PCP lê na triagem
  const [responsavel, setResponsavel] = useState('');
  const [previsao, setPrevisao] = useState(String(demanda.previsao_entrega || '').slice(0, 10));
  const [salvandoPrevisao, setSalvandoPrevisao] = useState(false);
  const [gravada, setGravada] = useState(String(demanda.previsao_entrega || '').slice(0, 10));
  useEffect(() => { const d = String(demanda.previsao_entrega || '').slice(0, 10); setGravada(d); setPrevisao(d); }, [demanda.previsao_entrega]);
  useEffect(() => {
    if (!demanda.responsavel_pedido_id) { setResponsavel(''); return; }
    lerPessoasDaEngenharia().then(r => setResponsavel(r.pessoas.find(p => p.id === String(demanda.responsavel_pedido_id))?.nome || 'pessoa escolhida pelo PCP'));
  }, [demanda.responsavel_pedido_id]);
  const salvarPrevisao = async () => {
    setSalvandoPrevisao(true);
    const { data, error } = await supabase.from('engenharia_desenvolvimento').update({ previsao_entrega: previsao || null, atualizado_em: new Date().toISOString() }).eq('id', demanda.id).select('id');
    setSalvandoPrevisao(false);
    if (error || !data?.length) { alert('Não foi possível salvar a previsão' + (error ? ': ' + error.message : ' (nada foi gravado).')); return; }
    logChange({ module: 'engenharia', entityType: 'engenharia_desenvolvimento', entityId: demanda.id, changeType: 'UPDATE', oldRow: { previsao_entrega: gravada || null }, newRow: { previsao_entrega: previsao || null }, user: currentUser });
    setGravada(previsao);
    onAtualizado?.();
  };
  const precisoPara = String(demanda.preciso_para || '').slice(0, 10);
  const atrasou = !!precisoPara && !demanda.concluida && precisoPara < hojeISO();

  const carregar = async () => {
    const { data, error } = await supabase.from('engenharia_desenvolvimento_itens').select('*')
      .eq('desenvolvimento_id', demanda.id).order('criado_em', { ascending: true });
    // leitura que falha não pode parecer "este pedido não tem itens"
    if (error) { setErro(error.message); return null; }
    setErro('');
    setItens((data || []) as ItemDoPedido[]);
    const ids = [...new Set((data || []).map((i) => i.item_vendido_id).filter(Boolean).map(String))];
    if (demanda.veiculo_id && ids.length) {
      const { data: com, error: erroEst } = await supabase.from('veiculo_item_materiais').select('item_id')
        .eq('veiculo_id', demanda.veiculo_id).in('item_id', ids);
      if (erroEst) setEstrutura(null);   // sem a resposta do banco, não afirma nada
      else { const tem = new Set((com || []).map((c) => String(c.item_id))); setEstrutura(new Map(ids.map(id => [id, tem.has(id)]))); }
    } else setEstrutura(null);
    return (data || []) as ItemDoPedido[];
  };
  useEffect(() => { carregar(); }, [demanda.id]);

  const abrirOp = async () => {
    const { data, error } = await supabase.from('oples').select('*').eq('id', demanda.opl_id).maybeSingle();
    if (error || !data) { alert('Não foi possível abrir a OP' + (error ? ': ' + error.message : ' (não encontrada).')); return; }
    setOpAberta(data);
  };

  // todos os itens entregues ou cancelados = pedido concluído (fecha a pendência do setor); qualquer item aberto o reabre
  const sincronizarPedido = async (frescos: ItemDoPedido[]) => {
    const todosFechados = frescos.length > 0 && frescos.every(fechado);
    if (todosFechados === !!demanda.concluida) { onAtualizado?.(); return; }
    const agora = new Date().toISOString();
    const { error } = await supabase.from('engenharia_desenvolvimento').update({ concluida: todosFechados, atualizado_em: agora }).eq('id', demanda.id);
    if (error) {
      alert(`O item foi atualizado, mas o pedido não foi marcado como ${todosFechados ? 'concluído' : 'reaberto'}: ${error.message}\n\nA pendência da OP só fecha com o pedido concluído — tente de novo.`);
      return;
    }
    logChange({ module: 'engenharia', entityType: 'engenharia_desenvolvimento', entityId: demanda.id, changeType: 'UPDATE',
      oldRow: { concluida: !todosFechados }, newRow: { concluida: todosFechados }, user: currentUser });
    const entregues = frescos.filter(i => i.situacao === 'entregue').length;
    const cancelados = frescos.filter(i => i.situacao === 'cancelado').length;
    const resumo = `${entregues} item(ns) entregue(s)${cancelados ? ` e ${cancelados} cancelado(s)` : ''}`;
    const ids = ((demanda.opl_ids || []).length ? demanda.opl_ids : [demanda.opl_id]).filter(Boolean);
    const { data: ops, error: erroOps } = (ids.length ? await supabase.from('oples').select('id,opl,status_geral').in('id', ids) : { data: [], error: null }) as { data: Livre[] | null; error: unknown };
    if (!erroOps && (ops || []).length) {
      await supabase.from('logs_movimentacao_opl').insert(ops!.map((o: Livre) => ({
        opl_id: o.id, numero_opl: o.opl, setor: 'Engenharia',
        evento: todosFechados ? `Engenharia concluiu o pedido de desenvolvimento: ${resumo}. O PCP já pode liberar a pendência.` : 'Pedido de desenvolvimento reaberto pela Engenharia.',
        status_anterior: o.status_geral, status_novo: o.status_geral,
        usuario_nome: currentUser?.nome, data_hora: agora,
      })));
    }
    onAtualizado?.();
  };

  const atualizarItem = async (item: ItemDoPedido, patch: MudancaDoItem): Promise<ItemDoPedido[] | null> => {
    if (trava.current) return null;
    trava.current = true;
    setEmAcao(item.id);
    try {
      // 16/11/2026: o relógio é lista de trechos; duas pessoas mexendo no mesmo item ao mesmo tempo perderiam trechos. Só grava se o item ainda é o que a tela leu.
      const { data: gravadas, error } = await supabase.from('engenharia_desenvolvimento_itens').update({ ...patch, atualizado_em: new Date().toISOString() }).eq('id', item.id).eq('atualizado_em', item.atualizado_em).select('id');
      if (error) { alert(`Não foi possível atualizar o item: ${error.message}`); return null; }
      if (!(gravadas || []).length) { alert('Não foi possível atualizar o item: outra pessoa mexeu nele ao mesmo tempo. A tela foi atualizada; confira e tente de novo.'); await carregar(); return null; }
      logChange({ module: 'engenharia', entityType: 'engenharia_desenvolvimento_itens', entityId: item.id, changeType: 'UPDATE',
        oldRow: { situacao: item.situacao }, newRow: patch, user: currentUser });
      // o pedido fecha pela lista ATUAL do banco (outra pessoa pode ter mexido em outro item ao mesmo tempo), não pela que está na tela
      const frescos = await carregar();
      if (!frescos) { alert('O item foi atualizado, mas a lista não recarregou. Atualize a tela antes de seguir.'); return null; }
      await sincronizarPedido(frescos);
      return frescos;
    } finally {
      trava.current = false;
      setEmAcao(null);
    }
  };

  const instante = () => new Date();
  // iniciar: abre o relógio do item (a pergunta avisa se é fora do expediente, e depois das 22:00 não deixa)
  const iniciar = async (i: ItemDoPedido) => {
    const t = instante();
    if (!await confirmarAbertura(`Iniciar o desenvolvimento de "${i.descricao}"? O tempo deste item passa a contar.`, 'iniciar o item', t)) return;
    atualizarItem(i, { situacao: 'em_andamento', data_inicio: i.data_inicio || t.toISOString(), data_fim: null, trechos: abrirTrecho(i, t, currentUser?.nome) });
  };
  const pausar = (i: ItemDoPedido) => atualizarItem(i, { trechos: fecharTrecho(i, instante()) });
  const retomar = async (i: ItemDoPedido) => {
    const t = instante();
    if (!await confirmarAbertura(`Retomar "${i.descricao}"? O tempo deste item volta a contar.`, 'retomar o item', t)) return;
    atualizarItem(i, { data_inicio: i.data_inicio || t.toISOString(), data_fim: null, trechos: abrirTrecho(i, t, currentUser?.nome) });
  };
  const entregar = async (i: ItemDoPedido) => {
    if (i.item_vendido_id && estrutura && estrutura.get(String(i.item_vendido_id)) === false) {
      if (!await confirmar(`A estrutura de "${i.item_vendido_nome}" no ${demanda.veiculo_nome || 'veículo'} ainda não foi cadastrada.\n\nSem ela, a próxima OP igual vai precisar de desenvolvimento de novo. Entregar mesmo assim?`)) return;
    }
    const t = instante();
    const frescos = await atualizarItem(i, { situacao: 'entregue', entregue_em: t.toISOString(), entregue_por_nome: currentUser?.nome || null, data_fim: t.toISOString(), ...(i.data_inicio ? { trechos: fecharTrecho(i, t) } : {}) });
    if (frescos) await avisarEntrega(i, frescos);
  };
  const listaNaEntrega = async (): Promise<string> => {
    const ids = ((demanda.opl_ids || []).length ? demanda.opl_ids : [demanda.opl_id]).filter(Boolean);
    const { data, error } = await supabase.from('oples').select('id,opl,veiculo_id,tipo_projeto,itens_vendidos,bom_itens,bom_estrutura').in('id', ids).not('bom_estrutura', 'is', null);
    if (error) return fraseDaListaNaEntrega([], true);
    esquecerSinaisDaEstrutura();
    const { sinais, erro: erroSinal } = await lerSinaisDaEstrutura((data || []) as OpDoSinal[]);
    if (erroSinal) return fraseDaListaNaEntrega([], true);
    return fraseDaListaNaEntrega((data || []).flatMap((o) => { const mudou = sinais.get(String(o.id))?.mudou; return mudou ? [{ opl: String(o.opl), mudou }] : []; }));
  };
  // 3.3: a cada item entregue o PCP é avisado (abre a OP)
  const avisarEntrega = async (i: ItemDoPedido, frescos: ItemDoPedido[]) => {
    const validos = frescos.filter(x => x.situacao !== 'cancelado');
    const { data: op, error } = await supabase.from('oples').select('id,opl,cliente_nome').eq('id', demanda.opl_id).maybeSingle();
    if (error || !op) { alert('O item foi entregue, mas o aviso ao PCP não saiu: não consegui ler a OP' + (error ? ` (${error.message})` : '') + '.'); return; }
    // 3.4: a estrutura que a Engenharia cadastrou para entregar pode deixar a lista já montada desatualizada; o aviso ao PCP diz o quê
    const falhou = await avisarPcpDaEntrega({ op: op as Opl, item: String(i.descricao || ''), entregues: validos.filter(x => x.situacao === 'entregue').length, total: validos.length, usuario: currentUser, lista: await listaNaEntrega() });
    if (falhou) alert('O item foi entregue, mas o aviso ao PCP não saiu: ' + falhou);
  };
  const cancelar = async (i: ItemDoPedido) => {
    const motivo = await pedirTexto('Motivo do cancelamento deste item (fica registrado):');
    if (!motivo || !String(motivo).trim()) return;
    const t = instante();
    atualizarItem(i, { situacao: 'cancelado', observacoes: String(motivo).trim(), data_fim: t.toISOString(), ...(i.data_inicio ? { trechos: fecharTrecho(i, t) } : {}) });
  };
  const reabrir = async (i: ItemDoPedido) => {
    if (!await confirmar(`Reabrir o item "${i.descricao}"? O pedido volta a segurar a OP até ser entregue de novo.`)) return;
    // o tempo de antes fica; o item volta pausado e quem for trabalhar nele retoma
    atualizarItem(i, { situacao: 'em_andamento', entregue_em: null, entregue_por_nome: null, data_fim: null });
  };
  const abrirEstrutura = (i: ItemDoPedido) => window.dispatchEvent(new CustomEvent('engenharia:abrir-estruturas', { detail: { item_id: i.item_vendido_id, veiculo_id: demanda.veiculo_id } }));

  const total = (itens || []).length;
  const entregues = (itens || []).filter(i => i.situacao === 'entregue').length;
  const cancelados = (itens || []).filter(i => i.situacao === 'cancelado').length;
  const tempoTotal = tempoDasEtapas((itens || []).filter(i => i.data_inicio) as ItemComRelogio[], agora);

  return (
    <div className="acn-pdp">
      <div className="acn-pdp-cab">
        <Selo familia="info" ponto={false}>Pedido do PCP</Selo>
        {demanda.veiculo_nome && <span className="acn-ajuda">Veículo: {demanda.veiculo_nome}</span>}
        {(demanda.opl_ids || []).length > 1 && <span className="acn-ajuda">Vale para {demanda.opl_ids.length} OPs do lote</span>}
        {demanda.opl_id && <Botao pequeno icone={mdiEyeOutline} onClick={abrirOp}>Ver OP</Botao>}
      </div>
      <div className="acn-pdp-cab" data-teste="pedido-prazo">
        {precisoPara && <Selo familia={atrasou ? 'erro' : 'atencao'} ponto={false}>Preciso para {precisoPara.split('-').reverse().join('/')}{atrasou ? ' — vencido' : ''}</Selo>}
        {demanda.prioridade && <Selo familia="erro" ponto={false}>{demanda.prioridade}</Selo>}
        {responsavel && <span className="acn-ajuda">Responsável: {responsavel}</span>}
        <label className="acn-ajuda" htmlFor={`pdp-prev-${demanda.id}`}>Previsão de entrega</label>
        <input id={`pdp-prev-${demanda.id}`} type="date" className="acn-input acn-pdp-previsao" value={previsao} onChange={e => setPrevisao(e.target.value)} />
        {previsao !== gravada && <Botao pequeno variante="primario" disabled={salvandoPrevisao} onClick={salvarPrevisao}>Salvar previsão</Botao>}
      </div>
      {erro && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>
          Não foi possível ler os itens do pedido ({erro}). Isso não quer dizer que ele não tenha itens.
        </Faixa>
      )}
      {itens === null && !erro && <div className="acn-ajuda">Carregando os itens…</div>}
      {itens && total === 0 && <div className="acn-ajuda">Este pedido não tem itens.</div>}
      {/* 18/11/2026 (plano de layout, L2): o cartão do pedido (.sec-card) corta o que passa da borda; sem a rolagem, "Iniciar", "Entregar" e "Cancelar" (a última coluna) sumiam em janela estreita e no tablet, sem barra para alcançá-los */}
      {itens && total > 0 && (
        <div className="acn-rolagem">
          <table className="acn-tabela acn-densa">
            <thead><tr>
              <th>Tipo</th><th>O que desenvolver</th><th>Item vendido de origem</th><th>Estrutura no veículo</th><th>Situação</th><th>Tempo do item</th><th>Ações</th>
            </tr></thead>
            <tbody>
              {itens.map(i => {
                const sit = SITUACAO[i.situacao] || { rotulo: i.situacao, familia: 'neutro' };
                const sabe = i.item_vendido_id && estrutura && estrutura.has(String(i.item_vendido_id));
                const tem = sabe && estrutura!.get(String(i.item_vendido_id));
                return (
                  <tr key={i.id}>
                    <td>{rotuloDoTipo(i.tipo)}</td>
                    <td className="acn-pdp-desc">
                      {i.descricao}
                      {i.situacao === 'cancelado' && i.observacoes && <div className="acn-ajuda">Cancelado: {i.observacoes}</div>}
                      {i.situacao === 'entregue' && i.entregue_por_nome && <div className="acn-ajuda">Entregue por {i.entregue_por_nome}</div>}
                    </td>
                    <td>{i.item_vendido_nome || '—'}</td>
                    <td>
                      {sabe
                        ? (tem ? <Selo familia="ok" ponto={false}>cadastrada</Selo> : <Selo familia="erro" ponto={false}>sem estrutura</Selo>)
                        : '—'}
                      {i.item_vendido_id && demanda.veiculo_id && (
                        <div><Botao variante="discreto" pequeno icone={mdiPuzzleOutline} onClick={() => abrirEstrutura(i)}>Cadastrar estrutura</Botao></div>
                      )}
                    </td>
                    <td><Selo familia={sit.familia} ponto={false}>{sit.rotulo}</Selo></td>
                    <td className="acn-pdp-tempo">
                      {i.data_inicio ? (<>
                        <strong>{tempoEmTexto(i, agora).uteis}</strong>{tempoEmTexto(i, agora).extras && <span className="acn-ajuda"> + {tempoEmTexto(i, agora).extras} de hora extra</span>}
                        {i.situacao === 'em_andamento' && <div className="acn-ajuda">{descricaoDoRelogio(i, agora).texto}</div>}
                      </>) : <span className="acn-fraco">{i.situacao === 'em_andamento' ? 'sem tempo contado' : '—'}</span>}
                    </td>
                    <td>
                      <div className="acn-acoes-linha quebra">
                        {i.situacao === 'pendente' && <Botao variante="primario" pequeno disabled={emAcao === i.id} onClick={() => iniciar(i)}>Iniciar</Botao>}
                        {i.situacao === 'em_andamento' && situacaoDoRelogio(i, agora) === 'rodando' && <Botao variante="secundario" pequeno disabled={emAcao === i.id} onClick={() => pausar(i)}>Pausar</Botao>}
                        {i.situacao === 'em_andamento' && situacaoDoRelogio(i, agora) !== 'rodando' && <Botao variante="secundario" pequeno disabled={emAcao === i.id} onClick={() => retomar(i)}>{i.data_inicio ? 'Retomar' : 'Iniciar o tempo'}</Botao>}
                        {i.situacao === 'em_andamento' && <Botao variante="primario" pequeno disabled={emAcao === i.id} onClick={() => entregar(i)}>Entregar</Botao>}
                        {(i.situacao === 'pendente' || i.situacao === 'em_andamento') && <Botao variante="discreto" pequeno disabled={emAcao === i.id} onClick={() => cancelar(i)}>Cancelar</Botao>}
                        {fechado(i) && <Botao variante="discreto" pequeno disabled={emAcao === i.id} onClick={() => reabrir(i)}>Reabrir</Botao>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {itens && total > 0 && (
        <div className="acn-ajuda">{entregues} de {total} item(ns) entregue(s){cancelados ? ` · ${cancelados} cancelado(s)` : ''}{tempoTotal.totalMs > 0 ? ` · tempo do pedido (soma dos itens): ${tempoTotal.uteis}${tempoTotal.extras ? ` + ${tempoTotal.extras} de hora extra` : ''}` : ''}</div>
      )}
      {opAberta && <OplDetalheModal opl={opAberta} onClose={() => setOpAberta(null)} currentUser={currentUser} />}
    </div>
  );
}
