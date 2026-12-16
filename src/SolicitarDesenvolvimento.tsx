// ─────────────────────────────────────────────────────────────────────────────
// SOLICITAR DESENVOLVIMENTO À ENGENHARIA — pedido do PCP, item por item (Etapa 18c, 13/10/2026)
//
// Decisão do usuário em 12/10/2026: a OP cai direto no PCP; quando algo nunca foi adaptado e precisa de análise e desenvolvimento, o PCP
// solicita à Engenharia — com a OP anexada (todas as informações dela) e os itens que precisam ser desenvolvidos (suporte, peça, chicote ou o
// que for), um por linha. O pedido nasce no mesmo cadastro de Desenvolvimento que a Engenharia já usa (`engenharia_desenvolvimento`, com as
// 8 etapas) com `origem = 'pcp'`; as linhas ficam em `engenharia_desenvolvimento_itens` (migração da 18a). Um pedido vale para a OP ou para
// as unidades de um lote desmembrado (`opl_ids`).
//
// Pedido em aberto vira PENDÊNCIA da OP (OpPendencias.tsx): a OP segue, o kit sai "com pendência" e a Produção só conclui quando a
// Engenharia entregar — igual ao que já vale para Serralheria, Chicotes e Compras (decisão do usuário em 12/10/2026).
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useRef, useEffect } from 'react';
import { bancoDesenvolvimento as supabase } from './banco';
import { etapasIniciais } from './DesenvolvimentoPecasTab';
import { TIPOS_DESENVOLVIMENTO, rotuloDoTipo } from './DesenvolvimentoTipos';
import { logChange } from './AuditSystem';
import { Botao, Faixa } from './Interface';
import Icone from './Icone';
import { mdiCogOutline, mdiPlus, mdiClose } from '@mdi/js';
import type { Livre } from './LivreTipos';
import { diaDoPrazo } from './PedidoDaFaltaDaOp';
import { avisarEngenhariaDoPedido, lerPessoasDaEngenharia } from './PedidoDevAvisos';
import { textoDoPedidoDeDesenvolvimento, type Pessoa } from './PedidoDevRegras';
import { explicarErroDoBanco } from './ErroDoBanco';

const linhaVazia = () => ({ tipo: 'suporte', descricao: '', origem: '' });
// a lista de "item vendido de origem": item do cadastro vale pelo id; item digitado à mão (sem id) vale pelo nome
const chaveVendido = (v: Livre) => (v?.item_id ? String(v.item_id) : `txt:${v?.nome}`);

/**
 * `ops`: a OP (ou as unidades do lote) a que o pedido se aplica. `itensSugeridos`: itens que o painel de estrutura apontou como "nunca
 * adaptados neste carro" — entram já como linhas, para o PCP só confirmar o tipo e a descrição.
 */
export default function ModalSolicitarDesenvolvimento({ ops, base = null, itensSugeridos = [], currentUser, onClose, onEnviado }: Livre) {
  const ref = ops[0];
  const lote = ops.length > 1;
  const numero = lote ? (base || ref.opl) : ref.opl;
  const vendidos = (ref.itens_vendidos || []).filter((v: Livre) => v?.nome);
  const [linhas, setLinhas] = useState<Livre[]>(() => itensSugeridos.length
    ? itensSugeridos.map((i: Livre) => ({
        tipo: 'outro',
        descricao: `Estrutura de adaptação de ${i.nome}${ref.modelo ? ' no ' + ref.modelo : ''}`,
        origem: i.item_id ? String(i.item_id) : `txt:${i.nome}`,
      }))
    : [linhaVazia()]);
  const [obs, setObs] = useState('');
  // 3.3 (D10, 16/12/2026): para quando o PCP precisa (vem o prazo da OP), se a OP está parada e quem da Engenharia cuida
  const [precisoPara, setPrecisoPara] = useState(() => diaDoPrazo(ref.data_prevista_entrega) || '');
  const [parada, setParada] = useState(() => !!ref.veiculo_chegou_em);
  const [responsavel, setResponsavel] = useState('');
  const [pessoas, setPessoas] = useState<Pessoa[]>([]);
  const [erroPessoas, setErroPessoas] = useState('');
  useEffect(() => { lerPessoasDaEngenharia().then(r => { setPessoas(r.pessoas); setErroPessoas(r.erro); }); }, []);
  const [enviando, setEnviando] = useState(false);
  const emAcao = useRef(false);   // clique duplo em "Enviar" abria dois pedidos (cuidado da 7.51/7.52)
  const set = (i: number, patch: Livre) => setLinhas(ls => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  const enviar = async () => {
    if (emAcao.current) return;
    const validas = linhas.filter(l => String(l.descricao || '').trim());
    if (!validas.length) { alert('Descreva pelo menos um item que precisa ser desenvolvido.'); return; }
    emAcao.current = true;
    setEnviando(true);
    try {
      const agora = new Date().toISOString();
      const resolver = (l: Livre) => {
        const v = vendidos.find((x: Livre) => chaveVendido(x) === l.origem);
        return { id: v?.item_id || null, nome: v?.nome || null };
      };
      const resumo = validas.map(l => `• ${rotuloDoTipo(l.tipo)}: ${String(l.descricao).trim()}${resolver(l).nome ? ` (de ${resolver(l).nome})` : ''}`).join('\n');
      const prioridade = parada ? 'OP parada' : '';
      // 3.3: uma função só, tudo ou nada (antes, se os itens falhavam, o navegador apagava o pedido recém-criado)
      const { data: pedidoId, error } = await supabase.rpc('pcp_pedir_desenvolvimento', {
        p_pedido: {
          opl_id: ref.id, numero_opl: numero, opl_ids: ops.map((o: Livre) => o.id),
          cliente_nome: ref.cliente_nome || null, veiculo_id: ref.veiculo_id || null, veiculo_nome: ref.modelo || null,
          titulo: `Desenvolvimento — ${numero}`,
          descricao: obs.trim() ? `${resumo}\n\n${obs.trim()}` : resumo,
          etapas: etapasIniciais(), criado_por: currentUser?.email, criado_por_nome: currentUser?.nome,
          preciso_para: precisoPara || null, prioridade: prioridade || null, responsavel_pedido_id: responsavel || null,
        },
        p_itens: validas.map(l => ({
          tipo: l.tipo, descricao: String(l.descricao).trim(),
          item_vendido_id: resolver(l).id, item_vendido_nome: resolver(l).nome,
        })),
        p_eventos: ops.map((o: Livre) => ({
          opl_id: o.id, numero_opl: o.opl,
          evento: `PCP solicitou desenvolvimento à Engenharia: ${validas.length} item(ns)${precisoPara ? `, preciso para ${precisoPara.split('-').reverse().join('/')}` : ''}.\n${resumo}`,
          status_anterior: o.status_geral, status_novo: o.status_geral,
          usuario_nome: currentUser?.nome, data_hora: agora,
        })),
      });
      if (error || !pedidoId) { alert('Não foi possível enviar o pedido à Engenharia: ' + explicarErroDoBanco(error || { message: 'sem resposta do banco' }) + '\n\nNada foi enviado; tente de novo.'); return; }

      logChange({ module: 'pcp', entityType: 'engenharia_desenvolvimento', entityId: String(pedidoId), changeType: 'INSERT',
        oldRow: null, newRow: { numero_opl: numero, itens: validas.length, origem: 'pcp', preciso_para: precisoPara || null, prioridade: prioridade || null }, user: currentUser });
      const falhou = await avisarEngenhariaDoPedido({ pedidoId: String(pedidoId), titulo: `Desenvolvimento — ${numero}`, responsavelId: responsavel || null, usuario: currentUser,
        texto: textoDoPedidoDeDesenvolvimento({ opl: String(numero), itens: validas.length, precisoPara, prioridade, resumo }) });
      if (falhou) alert('O pedido foi enviado, mas o aviso à Engenharia não saiu: ' + falhou);
      onEnviado?.(String(pedidoId));
    } finally {
      emAcao.current = false;
      setEnviando(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-box acn-modal-cadastro acn-eng-bom" role="dialog" aria-label="Solicitar desenvolvimento à Engenharia">
        <div className="acn-modal-cab">
          <span className="modal-title"><Icone path={mdiCogOutline} size={16} /> Solicitar desenvolvimento — {numero}</span>
        </div>
        <div className="acn-modal-corpo acn-form-cheio">
          <div className="acn-ajuda">
            O pedido vai para a aba Desenvolvimento da Engenharia, com a OP anexada (todas as informações dela). A OP segue: o item vira pendência,
            o kit sai "com pendência" e a Produção só conclui quando a Engenharia entregar.
          </div>
          <div className="acn-quadro tom-info">
            <div>
              <strong>{lote ? `${ops.length} OPs do lote ${numero}` : `OP ${ref.opl}`}</strong>
              {ref.cliente_nome ? ` · ${ref.cliente_nome}` : ''}{ref.modelo ? ` · ${ref.modelo}` : ''}
            </div>
            {vendidos.length > 0 && (
              <div><strong>Vendido:</strong> {vendidos.map((v: Livre) => `${Number(v.quantidade).toLocaleString('pt-BR')}× ${v.nome}`).join(' · ')}</div>
            )}
          </div>
          <div className="acn-sdv-bloco">
            <div className="acn-label">O que precisa ser desenvolvido *</div>
            <div className="acn-sdv-linhas">
              {linhas.map((l, i) => (
                <div key={i} className="acn-sdv-linha">
                  <select className="acn-input acn-sdv-tipo" aria-label="Tipo do item" value={l.tipo} onChange={e => set(i, { tipo: e.target.value })}>
                    {TIPOS_DESENVOLVIMENTO.map(t => <option key={t.valor} value={t.valor}>{t.rotulo}</option>)}
                  </select>
                  <input className="acn-input acn-sdv-desc" aria-label="Descrição do item" placeholder="O que é e para quê (medidas, material, onde fixa...)"
                    value={l.descricao} onChange={e => set(i, { descricao: e.target.value })} />
                  <select className="acn-input acn-sdv-origem" aria-label="Item vendido de origem" value={l.origem} onChange={e => set(i, { origem: e.target.value })}>
                    <option value="">— item vendido de origem —</option>
                    {vendidos.map((v: Livre) => <option key={chaveVendido(v)} value={chaveVendido(v)}>{v.nome}</option>)}
                  </select>
                  <Botao variante="discreto" pequeno icone={mdiClose} aria-label="Remover linha" title="Remover"
                    onClick={() => setLinhas(ls => (ls.length > 1 ? ls.filter((_, j) => j !== i) : [linhaVazia()]))} />
                </div>
              ))}
            </div>
            <Botao pequeno icone={mdiPlus} onClick={() => setLinhas(ls => [...ls, linhaVazia()])}>+1 item</Botao>
          </div>
          <div className="acn-sdv-quando">
            <div className="form-group">
              <label className="acn-label" htmlFor="pcp-preciso">Preciso para</label>
              <input id="pcp-preciso" type="date" className="acn-input" value={precisoPara} onChange={e => setPrecisoPara(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="acn-label" htmlFor="pcp-responsavel">Responsável na Engenharia</label>
              <select id="pcp-responsavel" className="acn-input" value={responsavel} onChange={e => setResponsavel(e.target.value)}>
                <option value="">— avisar toda a Engenharia —</option>
                {pessoas.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
              </select>
              {erroPessoas && <div className="acn-ajuda acn-txt-erro">Não foi possível ler a Engenharia ({erroPessoas}); o pedido avisa quem conseguir ler.</div>}
            </div>
            <label className="acn-sdv-parada"><input type="checkbox" checked={parada} onChange={e => setParada(e.target.checked)} /> OP parada esperando isto</label>
          </div>
          <div className="form-group">
            <label className="acn-label" htmlFor="pcp-obs-desenv">Contexto para a Engenharia (opcional)</label>
            <textarea id="pcp-obs-desenv" className="acn-input" rows={3}
              placeholder="Referência de outro carro parecido, o que já foi tentado..."
              value={obs} onChange={e => setObs(e.target.value)} />
          </div>
          {lote && (
            <Faixa tom="info">Um pedido só para as {ops.length} unidades do lote: a pendência vale para todas e fecha junto.</Faixa>
          )}
        </div>
        <div className="acn-modal-rodape acn-sac-rodape">
          <Botao variante="primario" disabled={enviando} onClick={enviar}>{enviando ? 'Enviando...' : 'ENVIAR PEDIDO À ENGENHARIA'}</Botao>
          <Botao disabled={enviando} onClick={onClose}>Cancelar</Botao>
        </div>
      </div>
    </div>
  );
}
