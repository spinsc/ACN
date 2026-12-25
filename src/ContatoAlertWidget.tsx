import React, { useState, useEffect, useRef, useCallback } from 'react';
import { intervaloVisivel } from './IntervaloVisivel';
import { bancoGeral as supabase } from './banco';
import { createPortal } from 'react-dom';
import { hojeISO, diaISO, diaBR, Botao } from './Interface';
import { JanelaVn } from './VisualNovoJanela';
import './visual-novo-paineis.css';
import Icone from './Icone';
import { mdiBellRingOutline, mdiCalendarOutline, mdiClockOutline, mdiAccountOutline, mdiCellphone, mdiDomain, mdiCheck, mdiClose } from '@mdi/js';
import type { UsuarioLogado } from './UsuarioLogado';

/** O contato agendado de um card, como a leitura o traz. */
type ContatoAgendado = {
  id: string | null; titulo: string | null; orgao: string | null; responsavel_nome: string | null;
  prox_contato: string | null; hora_prox_contato: string | null; nome_contato: string | null; contato: string | null;
};

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function hojeStr() {
  return hojeISO(); // YYYY-MM-DD
}

function daqui2Dias() {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  return diaISO(d);
}

function horaAtualMinutos() {
  const n = new Date();
  return n.getHours() * 60 + n.getMinutes();
}

function horaParaMinutos(hora: string) {
  if (!hora) return null;
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

function fmtHora(hora: string | null) {
  return hora ? hora.slice(0, 5) : '';
}

// Chave de dismissal para evitar reexibir alertas já vistos nesta sessão
function keyDismiss(id: string, tipo: string) {
  return `alerta_${tipo}_${id}_${hojeStr()}`;
}

function isDismissed(id: string, tipo: string) {
  try { return !!sessionStorage.getItem(keyDismiss(id, tipo)); } catch { return false; }
}

function dismiss(id: string, tipo: string) {
  try { sessionStorage.setItem(keyDismiss(id, tipo), '1'); } catch {}
}

// ─── POPUP 15 MINUTOS ─────────────────────────────────────────────────────────
// A janela vai direto no corpo da página: os avisos do canto moram numa pilha própria (.acn-cta-pilha), que ficaria por baixo do chat.
function Popup15Min({ contatos, onClose }: { contatos: ContatoAgendado[]; onClose: () => void }) {
  return createPortal(
    <JanelaVn classeFundo="acn-cta-ov" className="acn-cta-jan" tamanho="pequena" papel="alertdialog" naoFechaFora
      titulo={<><Icone path={mdiBellRingOutline} size={24} /> Contato em 15 minutos!</>}
      sub={`Você tem ${contatos.length} contato${contatos.length > 1 ? 's' : ''} agendado${contatos.length > 1 ? 's' : ''} agora`}
      rodape={<Botao variante="primario" icone={mdiCheck} onClick={onClose}>Entendido</Botao>}>
      {contatos.map(c => (
        <div key={c.id} className="acn-cta-item">
          <b>{c.titulo}</b>
          <div className="acn-cta-quando"><Icone path={mdiClockOutline} size={15} /> {fmtHora(c.hora_prox_contato)} — {diaBR(c.prox_contato)}</div>
          {c.nome_contato && (
            <div className="acn-cta-linha">
              <Icone path={mdiAccountOutline} size={15} /> {c.nome_contato}
              {c.contato && <span> · <Icone path={mdiCellphone} size={15} /> {c.contato}</span>}
            </div>
          )}
          {c.orgao && <div className="acn-cta-linha"><Icone path={mdiDomain} size={15} /> {c.orgao}</div>}
        </div>
      ))}
    </JanelaVn>, document.body);
}

// ─── BANNER 2 DIAS ────────────────────────────────────────────────────────────
function Banner2Dias({ contatos, onClose }: { contatos: ContatoAgendado[]; onClose: () => void }) {
  return (
    <div className="acn-vn acn-cta-banner atencao" role="status">
      <div className="acn-cta-banner-cab">
        <div className="acn-cta-banner-tit"><Icone path={mdiCalendarOutline} size={18} /> {contatos.length} contato{contatos.length > 1 ? 's' : ''} em 2 dias</div>
        <Botao variante="discreto" pequeno icone={mdiClose} className="acn-cta-banner-x" aria-label="Fechar" title="Fechar" onClick={onClose} />
      </div>
      <div className="acn-cta-banner-corpo">
        {contatos.map(c => (
          <div key={c.id} className="acn-cta-banner-item">
            <b>{c.titulo}</b>
            <div className="acn-cta-quando">
              <Icone path={mdiCalendarOutline} size={15} /> {diaBR(c.prox_contato)}
              {c.hora_prox_contato && <span> <Icone path={mdiClockOutline} size={15} /> {fmtHora(c.hora_prox_contato)}</span>}
            </div>
            {c.nome_contato && <div className="acn-cta-linha"><Icone path={mdiAccountOutline} size={15} /> {c.nome_contato}{c.contato ? ` · ${c.contato}` : ''}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── COMPONENTE PRINCIPAL ─────────────────────────────────────────────────────
export default function ContatoAlertWidget({ currentUser }: { currentUser: UsuarioLogado }) {
  const [alertas15, setAlertas15]   = useState<ContatoAgendado[]>([]);
  const [alertas2d, setAlertas2d]   = useState<ContatoAgendado[]>([]);
  const [popup15, setPopup15]       = useState(false);
  const [banner2d, setBanner2d]     = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(null!);

  const verificar = useCallback(async () => {
    const hoje   = hojeStr();
    const em2d   = daqui2Dias();
    const agora  = horaAtualMinutos();
    const nomeUser = currentUser?.nome || '';

    // Busca contatos agendados para hoje e em 2 dias para este usuário
    const { data } = await supabase
      .from('crm_oportunidades_basico')
      .select('id, titulo, orgao, responsavel_nome, prox_contato, hora_prox_contato, nome_contato, contato')
      .in('prox_contato', [hoje, em2d])
      .eq('responsavel_nome', nomeUser);

    if (!data) return;

    // 15 min antes: prox_contato === hoje E hora dentro dos próximos 15 min (ou até 5 min passados)
    const novos15 = data.filter(c => {
      if (c.prox_contato !== hoje) return false;
      if (!c.hora_prox_contato) return false;
      if (isDismissed(c.id!, '15min')) return false;
      const horaC = horaParaMinutos(c.hora_prox_contato);
      if (horaC === null) return false;
      const diff = horaC - agora; // positivo = ainda não chegou, negativo = passou
      return diff >= -5 && diff <= 15; // janela: -5min a +15min
    });

    // 2 dias antes: prox_contato === daqui 2 dias
    const novos2d = data.filter(c => {
      if (c.prox_contato !== em2d) return false;
      if (isDismissed(c.id!, '2dias')) return false;
      return true;
    });

    if (novos15.length > 0) { setAlertas15(novos15); setPopup15(true); }
    if (novos2d.length > 0) { setAlertas2d(novos2d); setBanner2d(true); }
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser?.nome) return;
    verificar(); // verifica imediatamente
    timerRef.current = intervaloVisivel(verificar, 60_000); // repete a cada 1 min
    return () => clearInterval(timerRef.current);
  }, [verificar]);

  const fecharPopup15 = () => {
    alertas15.forEach(c => dismiss(c.id!, '15min'));
    setPopup15(false);
    setAlertas15([]);
  };

  const fecharBanner2d = () => {
    alertas2d.forEach(c => dismiss(c.id!, '2dias'));
    setBanner2d(false);
    setAlertas2d([]);
  };

  return (
    <>
      {popup15 && alertas15.length > 0 && (
        <Popup15Min contatos={alertas15} onClose={fecharPopup15} />
      )}
      {banner2d && alertas2d.length > 0 && (
        <Banner2Dias contatos={alertas2d} onClose={fecharBanner2d} />
      )}
    </>
  );
}
