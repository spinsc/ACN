// As peças de tela da pausa da OP pelo Comercial (07/12/2026): o selo vermelho das filas, o botão "Pausar", a faixa com "Retomar" e a janela da justificativa.
import React, { useEffect, useRef, useState } from 'react';
import { mdiPauseCircleOutline, mdiPlayCircleOutline } from '@mdi/js';
import Icone from './Icone';
import { Botao, Faixa, Selo, hojeISO } from './Interface';
import { confirmar, escolher, mostrarAviso } from './Feedback';
import { perguntaDaRetomada } from './DataPrometida';
import { temPoderDeGerente } from './utils/permissoes';
import { descricaoDaPausa, erroDaJustificativa, estaPausada, motivoQueNaoPausa, type OpPausavel } from './PausaDaOpRegras';
import { lerUnidadesDoLoteParaPausa, pausarOps, retomarOps } from './PausaDaOp';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';

export function SeloPausa({ op }: { op: OpPausavel | null | undefined }) {
  if (!op || !estaPausada(op)) return null;
  return (
    <span className="acn-pausa-selo" data-teste="selo-pausada">
      <Selo familia="erro" ponto={false} title={'Pausada pelo Comercial ' + descricaoDaPausa(op)}><Icone path={mdiPauseCircleOutline} size={13} /> PAUSADA</Selo>
    </span>
  );
}

/** A janela: justificativa obrigatória e, no lote, a escolha entre esta unidade e todas as que ainda podem pausar. */
function ModalPausar({ op, currentUser, onClose, onFeito }: { op: Livre; currentUser: UsuarioLogado; onClose: () => void; onFeito: () => void }) {
  const [motivo, setMotivo] = useState('');
  const [loteInteiro, setLoteInteiro] = useState(false);
  const [unidades, setUnidades] = useState<{ lista: Livre[]; erro: string; pronto: boolean }>({ lista: [], erro: '', pronto: false });
  const [salvando, setSalvando] = useState(false);
  const trava = useRef(false);

  useEffect(() => {
    let vivo = true;
    lerUnidadesDoLoteParaPausa(String(op.opl), String(op.id)).then(r => { if (vivo) setUnidades({ ...r, pronto: true }); });
    return () => { vivo = false; };
  }, [op.id]);

  const esta = unidades.lista.find(o => o.id === op.id);
  const pausaveis = unidades.lista.filter(o => !motivoQueNaoPausa(o));
  const alvos = loteInteiro ? pausaveis : esta ? [esta] : [];
  const porque = unidades.pronto && esta ? motivoQueNaoPausa(esta) : '';
  const pronto = unidades.pronto && !unidades.erro && alvos.length > 0 && !porque && !erroDaJustificativa(motivo) && !salvando;

  const pausar = async () => {
    if (trava.current || !pronto) return;
    trava.current = true; setSalvando(true);
    try {
      const r = await pausarOps(alvos, motivo, currentUser);
      if (r.erro) { mostrarAviso(`Não foi possível pausar: ${r.erro}`, 'erro'); return; }
      mostrarAviso(`${alvos.length === 1 ? 'OP ' + alvos[0].opl + ' pausada' : alvos.length + ' OPs pausadas'}.${r.semAviso ? ' ' + r.semAviso : ''}`, r.semAviso ? 'atencao' : 'ok');
      onFeito(); onClose();
    } finally { trava.current = false; setSalvando(false); }
  };

  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget && !salvando && !motivo) onClose(); }}>
      <div className="modal-box acn-modal-cadastro" role="dialog" aria-label="Pausar a OP" data-teste="pausar-op">
        <div className="acn-modal-cab"><span className="modal-title"><Icone path={mdiPauseCircleOutline} size={16} /> Pausar a OP {op.opl}</span></div>
        <div className="acn-modal-corpo acn-form-cheio">
          <div className="acn-ajuda">Enquanto pausada, a OP não anda: nenhum setor muda a etapa, separa, inicia o serviço ou envia. Ao retomar, os dias parados são somados ao prazo de entrega, e você decide se somam também à data prometida ao cliente.</div>
          {!unidades.pronto && <div className="acn-ajuda">Conferindo a OP...</div>}
          {unidades.erro && <Faixa tom="erro">Não foi possível conferir a OP ({unidades.erro}). Feche e tente de novo.</Faixa>}
          {porque && !loteInteiro && <Faixa tom="erro">Esta OP não pode ser pausada: {porque}.</Faixa>}
          {unidades.lista.length > 1 && (
            <label className="acn-pausa-lote">
              <input type="checkbox" checked={loteInteiro} onChange={e => setLoteInteiro(e.target.checked)} />
              {' '}Pausar o lote inteiro ({pausaveis.length} de {unidades.lista.length} unidades podem ser pausadas)
            </label>
          )}
          <div className="form-group">
            <label className="acn-label" htmlFor="pausa-motivo">Justificativa *</label>
            <textarea id="pausa-motivo" className="acn-input" rows={3} autoFocus value={motivo} onChange={e => setMotivo(e.target.value)} placeholder="Por que a OP precisa parar? Ex.: aguardando resposta do cliente sobre…" />
            <div className="acn-ajuda">O setor que está com a OP recebe esta justificativa nas Menções.</div>
          </div>
        </div>
        <div className="acn-modal-rodape">
          <Botao onClick={onClose} disabled={salvando}>Cancelar</Botao>
          <Botao variante="perigo" icone={mdiPauseCircleOutline} disabled={!pronto} onClick={pausar}>{salvando ? 'Pausando...' : alvos.length > 1 ? `Pausar ${alvos.length} OPs` : 'Pausar OP'}</Botao>
        </div>
      </div>
    </div>
  );
}

/** O botão do cabeçalho da OP (só para o Comercial, os gerentes e o Admin, e só enquanto dá para pausar). */
export function BotaoPausarOp({ op, currentUser, onMudou }: { op: Livre; currentUser: UsuarioLogado; onMudou: () => void }) {
  const [aberto, setAberto] = useState(false);
  const mostra = temPoderDeGerente(currentUser) && !motivoQueNaoPausa(op);
  return (
    <>
      {mostra && <Botao variante="perigo-sec" icone={mdiPauseCircleOutline} onClick={() => setAberto(true)} title="Parar esta OP até uma resposta (do cliente, por exemplo)">Pausar</Botao>}
      {aberto && <ModalPausar op={op} currentUser={currentUser} onClose={() => setAberto(false)} onFeito={onMudou} />}
    </>
  );
}

/** A faixa vermelha dentro da OP pausada, com "Retomar" para quem pode. */
export function FaixaOpPausada({ op, currentUser, onMudou }: { op: Livre; currentUser: UsuarioLogado; onMudou: () => void }) {
  const [salvando, setSalvando] = useState(false);
  const trava = useRef(false);
  if (!estaPausada(op)) return null;
  const retomar = async () => {
    if (trava.current) return;
    trava.current = true; setSalvando(true);
    try {
      const u = await lerUnidadesDoLoteParaPausa(String(op.opl), String(op.id));
      if (u.erro) { mostrarAviso(`Não foi possível retomar: ${u.erro}`, 'erro'); return; }
      const pausadas = u.lista.filter(estaPausada);
      let alvos = pausadas.filter(o => o.id === op.id);
      if (pausadas.length > 1 && await confirmar(`O lote tem ${pausadas.length} unidades pausadas. Retomar TODAS?\n\nEm "Cancelar" você decide sobre só esta unidade.`)) alvos = pausadas;
      else if (!await confirmar(`Retomar a OP ${op.opl}? Os dias parados serão somados ao prazo de entrega.`)) return;
      if (!alvos.length) { mostrarAviso('Esta OP já foi retomada por outra pessoa.', 'atencao'); onMudou(); return; }
      let somar = false;
      const pergunta = perguntaDaRetomada(alvos, hojeISO());
      if (pergunta) {
        const resposta = await escolher(pergunta, [{ id: 'somar', rotulo: 'Somar à data prometida' }, { id: 'manter', rotulo: 'Manter a data prometida', principal: true }]);
        if (!resposta) return;
        somar = resposta === 'somar';
      }
      const r = await retomarOps(alvos, currentUser, somar);
      if (r.erro) { mostrarAviso(`Não foi possível retomar: ${r.erro}`, 'erro'); return; }
      mostrarAviso(`${alvos.length === 1 ? 'OP ' + alvos[0].opl + ' retomada' : alvos.length + ' OPs retomadas'}.${r.semAviso ? ' ' + r.semAviso : ''}`, r.semAviso ? 'atencao' : 'ok');
      onMudou();
    } finally { trava.current = false; setSalvando(false); }
  };
  return (
    <div data-teste="faixa-op-pausada">
      <Faixa tom="erro" acao={temPoderDeGerente(currentUser) ? <Botao pequeno variante="primario" icone={mdiPlayCircleOutline} disabled={salvando} onClick={retomar}>{salvando ? 'Retomando...' : 'Retomar OP'}</Botao> : undefined}>
        <strong>OP PAUSADA pelo Comercial</strong> {descricaoDaPausa(op)}
      </Faixa>
    </div>
  );
}
