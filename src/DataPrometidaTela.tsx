// Peças de tela da data prometida ao cliente (Comercial, Onda 4): o selo da lista, o bloco da janela da OP e a janela para informar ou mudar.
import React, { useEffect, useRef, useState } from 'react';
import { mdiCalendarCheckOutline } from '@mdi/js';
import Icone from './Icone';
import { Botao, Faixa, Selo, hojeISO } from './Interface';
import { mostrarAviso } from './Feedback';
import { dataBr } from './ChegadaDoVeiculo';
import { situacaoDaPrometida, resumoDaPrometida, textoDaPrometida, explicacaoDoRisco, podeMudarPrometida, permiteDias, temPrometida,
  formInicial, erroDoForm, pedidoParaGravar, type FormDaPrometida, type OpComPrometida } from './DataPrometida';
import { gravarPrometida, lerPrometidaDaOp } from './DataPrometidaDados';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

/** O selo da lista e do card. Sem data prometida só aparece onde se pede (`comSem`): na janela da OP, não em toda linha. */
export function SeloPrometida({ op, comSem = false }: { op: OpComPrometida; comSem?: boolean }) {
  const s = situacaoDaPrometida(op, hojeISO());
  if (s.tipo === 'sem' && !comSem) return null;
  const r = resumoDaPrometida(s);
  return <Selo familia={r.alerta ? 'erro' : 'neutro'} ponto={false} title={explicacaoDoRisco(s) || undefined}>{r.texto}</Selo>;
}

function ModalPrometida({ opl, onClose, onGravado }: { opl: Opl; onClose: () => void; onGravado: () => void }) {
  const [f, setF] = useState<FormDaPrometida>(() => formInicial(opl));
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const trava = useRef(false);
  const falta = erroDoForm(f, opl);

  const salvar = async () => {
    if (trava.current) return;
    if (falta) { setErro(falta); return; }
    trava.current = true; setSalvando(true); setErro('');
    try {
      const r = await gravarPrometida(pedidoParaGravar(String(opl.id), f, opl));
      if (r.erro) {
        setErro(r.erro);
        if (r.reler) onGravado();
        return;
      }
      mostrarAviso(`Data prometida da OP ${opl.opl} gravada.`, 'ok');
      onGravado(); onClose();
    } finally { trava.current = false; setSalvando(false); }
  };

  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget && !salvando && !f.motivo) onClose(); }}>
      <div className="modal-box acn-modal-cadastro" role="dialog" aria-label="Data prometida ao cliente" data-teste="modal-prometida">
        <div className="acn-modal-cab"><span className="modal-title"><Icone path={mdiCalendarCheckOutline} size={16} /> Data prometida da OP {opl.opl}</span></div>
        <div className="acn-modal-corpo acn-form-cheio">
          <div className="acn-ajuda">Hoje: {textoDaPrometida(opl)}. A previsão da fábrica é outra data e não muda aqui.</div>
          {permiteDias(opl) && (
            <div className="form-group" role="radiogroup" aria-label="Como foi prometido">
              <label><input type="radio" name="prometida-modo" checked={f.modo === 'data'} onChange={() => setF({ ...f, modo: 'data' })} /> Uma data</label>{' '}
              <label><input type="radio" name="prometida-modo" checked={f.modo === 'dias'} onChange={() => setF({ ...f, modo: 'dias' })} /> Dias depois da chegada do carro</label>
            </div>
          )}
          {f.modo === 'data' ? (
            <div className="form-group">
              <label className="acn-label" htmlFor="prometida-data">Data prometida *</label>
              <input id="prometida-data" type="date" className="acn-input" value={f.data} onChange={e => setF({ ...f, data: e.target.value })} />
            </div>
          ) : (
            <div className="form-group">
              <label className="acn-label" htmlFor="prometida-dias">Dias depois da chegada do carro *</label>
              <input id="prometida-dias" type="text" inputMode="numeric" className="acn-input" value={f.dias} onChange={e => setF({ ...f, dias: e.target.value.replace(/\D/g, '').slice(0, 4) })} />
              {opl.veiculo_chegou_em && <div className="acn-ajuda">O carro chegou em {dataBr(opl.veiculo_chegou_em)}: a data sai na hora.</div>}
            </div>
          )}
          <div className="form-group">
            <label className="acn-label" htmlFor="prometida-motivo">Motivo *</label>
            <textarea id="prometida-motivo" className="acn-input" rows={3} value={f.motivo} onChange={e => setF({ ...f, motivo: e.target.value })} placeholder="Ex.: o cliente pediu; a peça atrasou e combinamos a nova data" />
          </div>
          {erro && <Faixa tom="erro">{erro}</Faixa>}
        </div>
        <div className="acn-modal-rodape">
          <Botao onClick={onClose} disabled={salvando}>Cancelar</Botao>
          <Botao variante="primario" onClick={salvar} disabled={salvando}>{salvando ? 'Gravando...' : 'Gravar'}</Botao>
        </div>
      </div>
    </div>
  );
}

/** O bloco "Data prometida ao cliente" da janela da OP (card "Veículo e entrega"). Lê a OP de novo depois de gravar, sem depender de quem abriu a janela. */
export function BlocoPrometida({ opl, usuario, aoMudar }: { opl: Opl; usuario: UsuarioLogado; aoMudar?: () => void }) {
  const [aberta, setAberta] = useState(false);
  const [lida, setLida] = useState<Opl | null>(null);
  const [naoLida, setNaoLida] = useState(false);
  useEffect(() => { setLida(null); setNaoLida(false); }, [opl.id, opl.data_prometida, opl.prometida_dias, opl.data_prevista_entrega, opl.veiculo_chegou_em]);
  // quem abriu a janela pode ter lido a OP sem estas colunas: aí lê aqui; leitura que falha nunca vale como "sem data prometida"
  const semColunas = opl.data_prometida === undefined && opl.prometida_dias === undefined;
  useEffect(() => {
    if (!semColunas) return;
    let vivo = true;
    lerPrometidaDaOp(String(opl.id)).then(r => { if (!vivo) return; if (r.op) setLida(r.op); else setNaoLida(true); });
    return () => { vivo = false; };
  }, [opl.id, semColunas]);
  const atual: Opl = lida && lida.id === opl.id ? { ...opl, ...lida } : opl;
  if (atual.tipo_projeto === 'Garantia') return null;
  if (semColunas && !lida) {
    return (
      <div className="acn-opl-bloco" data-teste="bloco-prometida">
        <div className="acn-opl-rot">Data prometida ao cliente</div>
        {naoLida ? <Faixa tom="erro">Não foi possível ler a data prometida. Feche e abra a OP de novo.</Faixa> : <div className="acn-ajuda">Lendo...</div>}
      </div>
    );
  }
  const s = situacaoDaPrometida(atual, hojeISO());
  const risco = explicacaoDoRisco(s);
  const pode = podeMudarPrometida(usuario, atual) && atual.status_geral !== 'Cancelado';

  const reler = async () => {
    const r = await lerPrometidaDaOp(String(opl.id));
    if (r.erro) { mostrarAviso(`Não foi possível reler a data prometida: ${r.erro}`, 'erro'); return; }
    if (r.op) setLida(r.op);
    aoMudar?.();
  };

  return (
    <div className="acn-opl-bloco" data-teste="bloco-prometida">
      <div className="acn-opl-rot">Data prometida ao cliente</div>
      <div className="acn-opl-val">
        {textoDaPrometida(atual)}
        {s.tipo === 'dias' && s.referencia ? ` (pela previsão de chegada: ${dataBr(s.referencia)})` : ''}
      </div>
      {risco && <Faixa tom="erro">{risco}</Faixa>}
      {pode && <div><Botao pequeno onClick={() => setAberta(true)}>{temPrometida(atual) ? 'Mudar a data prometida' : 'Informar a data prometida'}</Botao></div>}
      {aberta && <ModalPrometida opl={atual} onClose={() => setAberta(false)} onGravado={reler} />}
    </div>
  );
}
