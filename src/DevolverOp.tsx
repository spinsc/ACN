// ─────────────────────────────────────────────────────────────────────────────
// DevolverOp — devolução de OP com escolha do destino
//
//   • Almoxarifado — refazer o kiting (kit errado, serial trocado, item faltando):
//     a OP volta para "Aguardando Almox" com o kit zerado.
//   • Engenharia — reanalisar (BOM/projeto com problema): "Devolvida para Engenharia". (Desde a Etapa 18e, de 13/10/2026, não é mais oferecida: a OP
//     não passa pela Engenharia. Fica aqui só porque OPs antigas ainda podem ter esse status no histórico.)
//   • Comercial — faltam dados (só o PCP, OP ainda em "Em Espera PCP"): "Devolvida Comercial", motivo em obs_devolucao.
//   • PCP — rever a BOM (só o Almoxarifado): volta para "Em Espera PCP" sem a BOM, e a reserva de material é solta.
//
// Usado pelo PCP e pelo Almoxarifado. O motivo é obrigatório e fica no
// histórico da OP (logs_movimentacao_opl) e em obs_devolucao_pcp.
// ─────────────────────────────────────────────────────────────────────────────
import { barradaPorPausa } from './PausaDaOp';
import React, { useState } from 'react';
import { bancoFiscal as supabase } from './banco';
import { logChange } from './AuditSystem';
import { liberarReservaDaOp } from './Estoque';
import { Botao } from './Interface';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Database } from './banco/tipos.fiscal';
import type { Opl } from './OpTipo';
import type { Livre } from './LivreTipos';

export const DESTINOS_DEVOLUCAO: Record<string, Livre> = {
  almox: {
    rotulo: 'Almoxarifado — refazer o kiting',
    ajuda: 'Kit errado, serial trocado ou item faltando. A OP volta para o Almoxarifado com o kit zerado.',
    status: 'Aguardando Almox',
  },
  engenharia: {
    rotulo: 'Engenharia — reanalisar',
    ajuda: 'Problema no BOM ou no projeto. A OP volta para a Engenharia revisar.',
    status: 'Devolvida para Engenharia',
  },
  comercial: {
    rotulo: 'Comercial — faltam dados',
    ajuda: 'A OP não tem o que o PCP precisa para configurar (itens vendidos, veículo, respostas do carro...). Volta para o Comercial corrigir e reenviar.',
    status: 'Devolvida Comercial',
  },
  pcp: {
    rotulo: 'PCP — rever a BOM',
    ajuda: 'Problema na BOM ou na estrutura. A OP volta para a triagem do PCP, sem a BOM, para ser configurada de novo; a reserva de material é solta.',
    status: 'Em Espera PCP',
  },
};

type MudancaDaOp = Database['public']['Tables']['oples']['Update'];

export async function devolverOp({ opl, destino, motivo, setorOrigem, currentUser }: { opl: Opl; destino: string; motivo?: string; setorOrigem: string; currentUser: UsuarioLogado }) {
  const d = DESTINOS_DEVOLUCAO[destino];
  const agora = new Date().toISOString();
  const texto = `${setorOrigem}: ${motivo}`;
  const upd: MudancaDaOp = { status_geral: d.status, obs_devolucao_pcp: texto };
  // OP mista (adaptação + rádio, 03/12/2026): a OP devolvida refaz a separação e a instalação, então as partes já concluídas não valem mais
  if (opl.partes_adaptacao) upd.partes_adaptacao = null;
  if (destino === 'almox') Object.assign(upd, { status_almox: null, obs_almox: `Devolvida para refazer o kit — ${motivo}`, data_liberacao_almox: agora });   // volta à fila: a espera recomeça
  if (destino === 'comercial') { delete upd.obs_devolucao_pcp; upd.obs_devolucao = motivo; }   // a tela do CRM lê obs_devolucao, como na devolução que a Engenharia fazia
  if (destino === 'pcp') Object.assign(upd, { status_bom: null, data_chegada_pcp: agora });
  const { error } = await supabase.from('oples').update(upd).eq('id', opl.id);
  if (error) return error;
  logChange({ module: setorOrigem === 'PCP' ? 'pcp' : setorOrigem === 'Telecom' ? 'telecom' : 'almoxarifado', entityType: 'oples', entityId: opl.id, changeType: 'UPDATE',
    oldRow: { status_geral: opl.status_geral, status_almox: opl.status_almox }, newRow: upd, user: currentUser });
  await supabase.from('logs_movimentacao_opl').insert([{
    opl_id: opl.id, numero_opl: opl.opl, setor: setorOrigem,
    evento: destino === 'almox'
      ? `Devolvida ao Almoxarifado para refazer o kiting. Motivo: ${motivo}`
      : destino === 'comercial' ? `OP devolvida para Comercial. Motivo: ${motivo}`
      : destino === 'pcp' ? `Devolvida ao PCP para rever a BOM. Motivo: ${motivo}`
      : `Devolvida para Engenharia. Motivo: ${motivo}`,
    status_anterior: opl.status_geral, status_novo: d.status,
    usuario_nome: currentUser?.nome, data_hora: agora,
  }]);
  if (destino === 'engenharia' || destino === 'pcp') {
    // A BOM vai ser revista: a lista de material daquela OP deixou de valer, e
    // segurar estoque com base nela travaria peça para as outras OPs sem razão.
    // Devolução ao Almoxarifado NÃO solta: ali a OP continua de pé, só o kit é
    // que vai ser refeito (regra definida com o usuário em 25/09/2026).
    const liberou = await liberarReservaDaOp({ oplId: opl.id, motivo: `BOM devolvida para ${destino === 'pcp' ? 'o PCP' : 'a Engenharia'}: ${motivo}`, currentUser });
    // 7.x do Estoque (15/10/2026): o erro era ignorado — a OP voltava e o material continuava reservado para ela, segurando peça das outras OPs sem ninguém saber
    if (liberou?.erro) alert('A OP foi devolvida, mas o material que ela tinha reservado NÃO foi liberado: ' + liberou.erro + '. Peça ao Almoxarifado para conferir as reservas.');
  }
  return null;
}

export function ModalDevolverOp({ opl, setorOrigem, destinos = ['almox'], currentUser, onClose, onFeito }: { opl: Opl; setorOrigem: string; destinos?: Livre; currentUser: UsuarioLogado; onClose: () => void; onFeito: () => void }) {
  const [destino, setDestino] = useState(destinos[0]);
  const [motivo, setMotivo] = useState('');
  const [salvando, setSalvando] = useState(false);
  const confirmar = async () => {
    if (!motivo.trim()) { alert('Descreva o motivo da devolução.'); return; }
    if (await barradaPorPausa([opl])) return;
    setSalvando(true);
    const erro = await devolverOp({ opl, destino, motivo: motivo.trim(), setorOrigem, currentUser });
    setSalvando(false);
    if (erro) { alert('Não foi possível devolver: ' + erro.message); return; }
    onFeito();
  };
  // 12e51 (09/10/2026): só aparência — a janela passou para o molde do guia; destino, motivo obrigatório e o que é gravado não mudaram
  return (
    <div className="modal-overlay">
      <div className="modal-box acn-modal-cadastro acn-dvo-jan" role="dialog" aria-label={`Devolver OP ${opl.opl}`}>
        <div className="acn-modal-cab">
          <span className="modal-title">Devolver OP {opl.opl}</span>
        </div>
        <div className="acn-modal-corpo">
          <label className="acn-label">Para onde?</label>
          <div role="radiogroup" className="acn-dvo-opcoes">
            {destinos.map((k: string) => {
              const d = DESTINOS_DEVOLUCAO[k];
              const sel = destino === k;
              return (
                <label key={k} className={'acn-dvo-opcao' + (sel ? ' sel' : '')}>
                  <input type="radio" name="destino-devolucao" checked={sel} onChange={() => setDestino(k)} />
                  <span>
                    <strong>{d.rotulo}</strong>
                    <div className="acn-ajuda">{d.ajuda}</div>
                  </span>
                </label>
              );
            })}
          </div>
          <label className="acn-label">Motivo / problema identificado *</label>
          <textarea className="acn-input acn-dvo-motivo" rows={3} autoFocus value={motivo} onChange={e => setMotivo(e.target.value)} aria-label="Motivo da devolução"
            placeholder="Ex.: serial errado na unidade /02" />
        </div>
        <div className="acn-modal-rodape">
          <Botao variante="perigo" className="acn-dvo-confirma" disabled={salvando} onClick={confirmar}>
            {salvando ? 'Devolvendo...' : 'CONFIRMAR DEVOLUÇÃO'}
          </Botao>
          <Botao disabled={salvando} onClick={onClose}>Cancelar</Botao>
        </div>
      </div>
    </div>
  );
}
