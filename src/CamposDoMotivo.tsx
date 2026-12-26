// Os dois campos do motivo (lista e detalhe), usados na perda e na desistência do CRM, na edição do card e na aba Vendas do Telecom (MotivosDePerda.ts).
import React from 'react';
import { MOTIVOS_DA_SAIDA, MOTIVO_OUTRO, partesDoMotivo, montarMotivo } from './MotivosDePerda';

export default function CamposDoMotivo({ id, valor, onChange, obrigatorio = true, autoFocus = false }: {
  id: string; valor: string; onChange: (v: string) => void; obrigatorio?: boolean; autoFocus?: boolean;
}) {
  const { motivo, detalhe } = partesDoMotivo(valor);
  const pedeTexto = motivo === MOTIVO_OUTRO;
  return (
    <>
      <div className="form-group">
        <label className="acn-label" htmlFor={id}>Motivo{obrigatorio ? ' *' : ''}</label>
        <select id={id} className="acn-input" value={motivo} autoFocus={autoFocus} onChange={e => onChange(montarMotivo(e.target.value, detalhe))}>
          <option value="">Escolha…</option>
          {MOTIVOS_DA_SAIDA.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>
      <div className="form-group">
        <label className="acn-label" htmlFor={`${id}-detalhe`}>{pedeTexto ? 'O que aconteceu *' : 'Detalhe (opcional)'}</label>
        <textarea id={`${id}-detalhe`} className="acn-input acn-crm-motivo-txt" rows={2} value={detalhe} disabled={!motivo && !detalhe} placeholder={!motivo && !detalhe ? 'Escolha o motivo primeiro' : ''} onChange={e => onChange(montarMotivo(motivo, e.target.value))} />
      </div>
    </>
  );
}
