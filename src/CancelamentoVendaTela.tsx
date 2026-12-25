// Os pedidos de cancelamento esperando o gerente (Onda 3 do PLANO_COMERCIAL.md, 3.2): a faixa vermelha no Comercial e a janela para confirmar ou negar.
import React, { useCallback, useRef, useState } from 'react';
import { Botao, BotaoFechar, Faixa } from './Interface';
import { confirmar, pedirTexto, mostrarAviso } from './Feedback';
import { erroDoMotivo } from './MudancaDeVenda';
import { textoDaConfirmacao, avisoNaJanela } from './CancelamentoVenda';
import { conferirCancelamento, cancelarVenda, negarCancelamento, lerOpsParaCancelar, pedirCancelamento, type LeituraDosPedidos, type Pedido } from './CancelamentoVendaDados';
import { ehAdminOuGerente } from './utils/permissoes';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

/**
 * A janela da perda ou da desistência (CRM e Vendas do Telecom): confere as OPs vivas do card, diz o que vai acontecer e, depois de o card sair do funil, pede o
 * cancelamento. Com OP, o motivo precisa de 5 letras; sem conseguir conferir, o card não sai.
 */
export function useCancelamentoDoCard(currentUser: UsuarioLogado) {
  const [ops, setOps] = useState<{ ops: Opl[]; erro: string } | null>(null);
  const cardDaVez = useRef('');   // a resposta atrasada de outro card (rede lenta) é descartada: senão cancelaria as OPs do card errado
  const conferir = useCallback((card: { id?: unknown; licitacao_processo_id?: unknown }) => {
    const id = String(card.id);
    cardDaVez.current = id;
    setOps(null);
    lerOpsParaCancelar(card).then(r => { if (cardDaVez.current === id) setOps(r); });
  }, []);
  const podeSair = (motivo: string): boolean => {
    if (!ops) { mostrarAviso('Ainda conferindo as OPs deste card: tente de novo em um instante.', 'atencao'); return false; }
    if (ops.erro) { mostrarAviso(ops.erro, 'erro'); return false; }
    if (ops.ops.length && erroDoMotivo(motivo)) { mostrarAviso(erroDoMotivo(motivo), 'atencao'); return false; }
    return true;
  };
  /** Chamado ANTES de tirar o card do funil: se o banco recusar, nada muda. false = não seguir. */
  const pedir = async (card: { titulo?: unknown }, motivo: string): Promise<boolean> => {
    if (!ops?.ops.length) return true;
    const r = await pedirCancelamento({ ops: ops.ops, motivo, titulo: card.titulo, usuario: currentUser });
    if (r.erro) { mostrarAviso(`Nada foi feito: o pedido de cancelamento das OPs não foi registrado. ${r.erro}`, 'erro'); return false; }
    mostrarAviso(['Cancelamento das OPs pedido ao gerente.', ...r.avisos].join(' '), r.avisos.length ? 'atencao' : 'ok');
    return true;
  };
  const texto = ops ? ops.erro || avisoNaJanela(ops.ops) : '';
  const aviso = !ops ? <div className="acn-ajuda" data-teste="ops-no-modal">Conferindo as OPs deste card…</div>
    : texto ? <div data-teste="ops-no-modal"><Faixa tom="erro">{texto}</Faixa></div> : null;
  return { conferir, podeSair, pedir, aviso };
}

const diaHora = (v: unknown) => v ? new Date(String(v)).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';

export function CancelamentosEsperando({ pedidos, currentUser, onRespondido }: { pedidos: LeituraDosPedidos; currentUser: UsuarioLogado; onRespondido: () => void }) {
  const [aberta, setAberta] = useState(false);
  const [ocupado, setOcupado] = useState('');
  if (pedidos.erro) return <div data-teste="cancelamentos"><Faixa tom="erro">{pedidos.erro}</Faixa></div>;
  const n = pedidos.lista.length;
  if (!n || !ehAdminOuGerente(currentUser)) return null;

  const pedirMotivo = async (pergunta: string) => {
    const m = await pedirTexto(pergunta, '');
    if (m == null) return null;
    if (erroDoMotivo(m)) { mostrarAviso(`Nada foi feito. ${erroDoMotivo(m)}`, 'atencao'); return null; }
    return m;
  };
  const contar = (r: { erro: string; avisos: string[] }, feito: string) => {
    if (r.erro) mostrarAviso(`Não foi possível. ${r.erro}`, 'erro');
    else mostrarAviso([feito, ...r.avisos].join(' '), r.avisos.length ? 'atencao' : 'ok');
    onRespondido();
  };
  const cancelar = async (p: Pedido) => {
    setOcupado(String(p.id));
    try {
      const c = await conferirCancelamento(String(p.id));
      if (c.erro) { mostrarAviso(`Não foi possível conferir a OP ${p.opl} (${c.erro}). Nada foi cancelado.`, 'erro'); return; }
      if (c.bloqueios.length) { mostrarAviso(`A OP ${p.opl} não pode ser cancelada:\n${c.bloqueios.map(b => '• ' + b).join('\n')}`, 'erro'); return; }
      if (!await confirmar(textoDaConfirmacao(p.opl, c))) return;
      const motivo = await pedirMotivo(`Por que cancelar a OP ${p.opl}? (fica no histórico e vai aos setores)`);
      if (motivo == null) return;
      contar(await cancelarVenda(p, motivo, c, currentUser), `OP ${p.opl} cancelada.`);
    } finally { setOcupado(''); }
  };
  const negar = async (p: Pedido) => {
    setOcupado(String(p.id));
    try {
      const motivo = await pedirMotivo(`Por que NÃO cancelar a OP ${p.opl}? Ela volta a andar e quem pediu é avisado.`);
      if (motivo == null) return;
      contar(await negarCancelamento(p, motivo, currentUser), `A OP ${p.opl} volta a andar.`);
    } finally { setOcupado(''); }
  };

  return (
    <div data-teste="cancelamentos">
      <Faixa tom="erro" acao={<Botao pequeno onClick={() => setAberta(true)}>Responder</Botao>}>
        {n === 1 ? '1 OP com cancelamento pedido esperando a resposta de um gerente.' : `${n} OPs com cancelamento pedido esperando a resposta de um gerente.`}
      </Faixa>
      {aberta && (
        <div className="modal-overlay">
          <div className="modal-box" data-teste="janela-cancelamentos">
            <div className="modal-title">Cancelamentos esperando resposta <BotaoFechar onClick={() => setAberta(false)} /></div>
            {pedidos.lista.map(p => (
              <div key={String(p.id)} className="acn-quadro" data-op={String(p.opl)}>
                <div><strong>{String(p.opl)}</strong> — {String(p.cliente_nome || 'sem cliente')} · {String(p.status_geral)}</div>
                <div className="acn-ajuda">Pedido por {p.quemPediu} em {diaHora(p.cancel_pedido_em)}: {p.cancel_pedido_motivo}</div>
                <div className="acn-opl-botoes">
                  <Botao pequeno variante="perigo" disabled={!!ocupado} onClick={() => { void cancelar(p); }}>{ocupado === String(p.id) ? 'Um instante…' : 'Cancelar a OP'}</Botao>
                  <Botao pequeno disabled={!!ocupado} onClick={() => { void negar(p); }}>Não cancelar</Botao>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
