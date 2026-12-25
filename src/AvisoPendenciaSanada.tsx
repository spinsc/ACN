// ─────────────────────────────────────────────────────────────────────────────
// O aviso grande, no meio da tela do Almoxarifado, de que a pendência de uma OP foi sanada (pedido do usuário em 27/10/2026).
// As regras e a gravação do "Entendi" estão em PendenciasSanadas.ts.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState } from 'react';
import { Botao } from './Interface';
import { JanelaVn } from './VisualNovoJanela';
import Icone from './Icone';
import { mdiAlertCircleOutline } from '@mdi/js';
import { marcarVistos, chaveDoUsuario } from './PendenciasSanadas';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';
import type { PendenciaSanada } from './PendenciasSanadas';

const quandoBR = (v: string) => { const d = new Date(v); return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('pt-BR'); };

export default function AvisoPendenciaSanada({ avisos, currentUser, onEntendi }: { avisos: PendenciaSanada[]; currentUser: UsuarioLogado; onEntendi?: (valor: Livre) => void }) {
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  if (!avisos?.length) return null;

  const entendi = async () => {
    setSalvando(true); setErro('');
    const falha = await marcarVistos(chaveDoUsuario(currentUser), avisos);
    setSalvando(false);
    if (falha) { setErro(falha); return; }   // fica na tela: se não gravou, o aviso voltaria na próxima abertura sem a pessoa saber
    onEntendi?.(avisos);
  };

  return (
    <JanelaVn nome="Pendências sanadas" papel="alertdialog" naoFechaFora tamanho="pequena" className="acn-alm-sanada"
      titulo={<span className="acn-alm-sanada-tit"><Icone path={mdiAlertCircleOutline} size={24} /> {avisos.length === 1 ? 'Uma pendência foi sanada' : `${avisos.length} pendências foram sanadas`}</span>}
      rodape={<Botao variante="primario" onClick={entendi} disabled={salvando}>{salvando ? 'Gravando…' : 'Entendi'}</Botao>}>
      <div className="acn-pcp-campos">
          {avisos.map((a: Livre) => (
            <div key={a.opId + '|' + a.pendenciaId} className="acn-alm-sanada-item">
              <div className="acn-alm-sanada-op">A pendência da OP {a.opl} foi sanada{a.cliente ? <span className="acn-ajuda"> · {a.cliente}</span> : null}</div>
              <div className="acn-alm-sanada-motivo">Porque {a.motivo}{quandoBR(a.quando) ? ` (${quandoBR(a.quando)})` : ''}.</div>
            </div>
          ))}
          {erro && <div className="acn-erro" role="alert">{erro}</div>}
      </div>
    </JanelaVn>
  );
}
