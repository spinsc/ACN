// "Chegaram outros carros do lote" (Comercial, Onda 4.2): marcar de uma vez as unidades cujo carro entrou no pátio. Cada uma grava como o botão de chegada; o aviso sai uma vez só.
import React, { useEffect, useRef, useState } from 'react';
import { mdiCarMultiple } from '@mdi/js';
import Icone from './Icone';
import { Botao, Faixa } from './Interface';
import { mostrarAviso } from './Feedback';
import { podeAcionarChegada, registrarChegadaDoVeiculo, avisarChegadaDeVarias } from './ChegadaDoVeiculo';
import { permiteDias, unidadesEsperandoCarro } from './DataPrometida';
import { lerUnidadesDoCarro } from './DataPrometidaDados';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

function ModalChegadaDoLote({ opl, usuario, onClose, aoRegistrar }: { opl: Opl; usuario: UsuarioLogado; onClose: () => void; aoRegistrar?: () => void }) {
  const [lida, setLida] = useState<{ lista: Opl[]; erro: string; pronto: boolean }>({ lista: [], erro: '', pronto: false });
  const [marcadas, setMarcadas] = useState<Set<string>>(new Set());
  const [falhas, setFalhas] = useState<string[]>([]);
  const [salvando, setSalvando] = useState(false);
  const trava = useRef(false);

  const ler = React.useCallback(() => lerUnidadesDoCarro(String(opl.opl)).then(r => setLida({ lista: unidadesEsperandoCarro(r.lista), erro: r.erro, pronto: true })), [opl.opl]);
  useEffect(() => { ler(); }, [ler]);

  const alternar = (id: string) => setMarcadas(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const registrar = async () => {
    const alvos = lida.lista.filter(u => marcadas.has(String(u.id)));
    if (trava.current || !alvos.length) return;
    trava.current = true; setSalvando(true); setFalhas([]);
    try {
      const feitas: Opl[] = [];
      const erros: string[] = [];
      for (const u of alvos) {
        const r = await registrarChegadaDoVeiculo({ op: u, usuario, semMencao: true });
        if (r.ok && r.nova) feitas.push(r.nova); else erros.push(`${u.opl}: ${r.erro || 'não foi registrada'}`);
        if (r.semHistorico) erros.push(`${u.opl}: a chegada foi gravada, mas não entrou no histórico (${r.semHistorico})`);
      }
      const aviso = await avisarChegadaDeVarias(feitas, usuario);
      if (aviso.erro) erros.push(`As chegadas foram gravadas, mas o aviso não saiu (${aviso.erro}). Avise o PCP e o vendedor.`);
      if (feitas.length) { mostrarAviso(`${feitas.length} chegada(s) registrada(s).`, erros.length ? 'atencao' : 'ok'); aoRegistrar?.(); }
      setFalhas(erros);
      if (!erros.length) { onClose(); return; }
      setMarcadas(new Set());
      await ler();
    } finally { trava.current = false; setSalvando(false); }
  };

  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget && !salvando && !marcadas.size) onClose(); }}>
      <div className="modal-box acn-modal-cadastro" role="dialog" aria-label="Carros que chegaram" data-teste="modal-chegada-lote">
        <div className="acn-modal-cab"><span className="modal-title"><Icone path={mdiCarMultiple} size={16} /> Quais carros chegaram?</span></div>
        <div className="acn-modal-corpo acn-form-cheio">
          {!lida.pronto && <div className="acn-ajuda">Lendo as unidades do lote...</div>}
          {lida.erro && <Faixa tom="erro">Não foi possível ler as unidades ({lida.erro}). Feche e tente de novo.</Faixa>}
          {lida.pronto && !lida.erro && !lida.lista.length && <div className="acn-ajuda">Nenhuma unidade deste lote está esperando o carro.</div>}
          {lida.lista.map(u => (
            <label key={u.id} style={{ display: 'block' }}>
              <input type="checkbox" checked={marcadas.has(String(u.id))} onChange={() => alternar(String(u.id))} />{' '}
              <strong>{u.opl}</strong> {[u.modelo, u.placa || u.chassi].filter(Boolean).join(' · ')}
            </label>
          ))}
          {lida.lista.length > 1 && <div><Botao pequeno variante="discreto" onClick={() => setMarcadas(new Set(lida.lista.map(u => String(u.id))))}>Marcar todas</Botao></div>}
          {falhas.length > 0 && <Faixa tom="erro">{falhas.join(' · ')}</Faixa>}
        </div>
        <div className="acn-modal-rodape">
          <Botao onClick={onClose} disabled={salvando}>Fechar</Botao>
          <Botao variante="primario" onClick={registrar} disabled={salvando || !marcadas.size}>{salvando ? 'Registrando...' : marcadas.size > 1 ? `Registrar a chegada de ${marcadas.size}` : 'Registrar a chegada'}</Botao>
        </div>
      </div>
    </div>
  );
}

export function ChegadaDoLote({ opl, usuario, aoRegistrar }: { opl: Opl; usuario: UsuarioLogado; aoRegistrar?: () => void }) {
  const [aberta, setAberta] = useState(false);
  const [haOutras, setHaOutras] = useState(false);
  const pode = !!opl?.opl && permiteDias(opl) && podeAcionarChegada(usuario);
  // o botão só aparece se outra unidade da mesma venda ainda espera o carro (a 01 de um lote desmembrado não tem "/NN")
  useEffect(() => {
    if (!pode) { setHaOutras(false); return; }
    let vivo = true;
    lerUnidadesDoCarro(String(opl.opl)).then(r => { if (vivo) setHaOutras(!!r.erro || unidadesEsperandoCarro(r.lista).some(u => u.id !== opl.id)); });
    return () => { vivo = false; };
  }, [opl.id, opl.opl, opl.veiculo_chegou_em, pode]);
  if (!pode || !haOutras) return null;
  return (
    <div>
      <Botao pequeno icone={mdiCarMultiple} onClick={() => setAberta(true)}>Chegaram outros carros do lote…</Botao>
      {aberta && <ModalChegadaDoLote opl={opl} usuario={usuario} onClose={() => setAberta(false)} aoRegistrar={aoRegistrar} />}
    </div>
  );
}
