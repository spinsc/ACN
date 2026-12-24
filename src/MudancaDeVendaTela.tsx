// A faixa do kit fechado e o botão "Pedir mudança" (Onda 3 do PLANO_COMERCIAL.md, 3.1). Regras em MudancaDeVenda.ts, gravação em MudancaDeVendaDados.ts.
import React, { useState } from 'react';
import { Botao, Faixa } from './Interface';
import { pedirTexto, mostrarAviso } from './Feedback';
import { pedirMudanca } from './MudancaDeVendaDados';
import { pedeMotivo, erroDoMotivo, camposTravados, rotuloDaMudanca, type OpDaMudanca } from './MudancaDeVenda';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

/** D22: o gerente muda o que está travado depois do kit com um motivo. '' = não precisa; null = não grava (desistiu ou o motivo não serve). */
export async function motivoDoGerente(ops: OpDaMudanca[], mudados: Record<string, unknown>, ehGerente: boolean): Promise<string | null> {
  if (!ops.some(o => pedeMotivo(o, mudados, ehGerente))) return '';
  const m = await pedirTexto(`O kit já foi fechado. Por que mudar ${camposTravados(mudados).map(rotuloDaMudanca).join(', ')}? (fica no histórico e vai a quem está com a OP)`, '');
  if (m == null) return null;
  if (erroDoMotivo(m)) { mostrarAviso(`Nada foi gravado. ${erroDoMotivo(m)}`, 'atencao'); return null; }
  return m.trim();
}

export function BotaoPedirMudanca({ op, currentUser, pequeno = true }: { op: Opl; currentUser: UsuarioLogado; pequeno?: boolean }) {
  const [enviando, setEnviando] = useState(false);
  const pedir = async () => {
    const texto = await pedirTexto(`O que precisa mudar na OP ${op.opl}? Vai a quem está com a OP e ao PCP, e fica no histórico.`, '');
    if (texto == null) return;
    if (texto.trim().length < 5) { mostrarAviso('Nada foi enviado: escreva o que precisa mudar (pelo menos 5 letras).', 'atencao'); return; }
    setEnviando(true);
    const r = await pedirMudanca(op, texto, currentUser);
    setEnviando(false);
    if (r.erro) mostrarAviso(`Não foi possível registrar o pedido. ${r.erro}`, 'erro');
    else mostrarAviso(['Pedido de mudança enviado.', ...r.avisos].join(' '), r.avisos.length ? 'atencao' : 'ok');
  };
  return <Botao pequeno={pequeno} disabled={enviando} data-teste="pedir-mudanca" onClick={() => { void pedir(); }}>Pedir mudança</Botao>;
}

export function FaixaDoKitFechado({ op, currentUser, oQue }: { op: Opl; currentUser: UsuarioLogado; oQue: string }) {
  return (
    <div data-teste="kit-fechado">
      <Faixa tom="erro" acao={<BotaoPedirMudanca op={op} currentUser={currentUser} />}>
        O kit desta OP já foi fechado: {oQue} só muda por pedido.
      </Faixa>
    </div>
  );
}
