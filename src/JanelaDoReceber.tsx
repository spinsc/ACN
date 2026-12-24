// As peças das janelas das contas a receber e do borderô (R3, 24/12/2026): a janela em si e o campo da conta bancária, sempre da mesma empresa.
import React, { useEffect } from 'react';
import { mdiClose } from '@mdi/js';
import { Botao, Faixa } from './Interface';
import { rotuloDaEmpresa } from './Empresas';
import { contasDaEmpresa, type ContaDoBanco } from './ContasAReceber';

export type ContasDoReceber = { contas: ContaDoBanco[]; erro: string };

export function Janela({ titulo, onClose, larga = false, children, rodape }: { titulo: string; onClose: () => void; larga?: boolean; children?: React.ReactNode; rodape?: React.ReactNode }) {
  return (
    <div className="modal-overlay">
      <div className={'modal-box acn-modal-cadastro ' + (larga ? 'acn-fcad-box' : 'acn-fcad-box-p')} role="dialog" aria-label={titulo}>
        <div className="acn-modal-cab"><span className="modal-title">{titulo}</span><Botao pequeno variante="discreto" icone={mdiClose} aria-label="Fechar" onClick={onClose} /></div>
        <div className="acn-modal-corpo acn-form-cheio">{children}</div>
        {rodape && <div className="acn-modal-rodape">{rodape}</div>}
      </div>
    </div>
  );
}

export function CampoContaDoBanco({ id, empresa, contas, valor, onChange }: { id: string; empresa: string; contas: ContasDoReceber; valor: string; onChange: (v: string) => void }) {
  const daEmpresa = contasDaEmpresa(contas.contas, empresa);
  const unica = daEmpresa.length === 1 ? daEmpresa[0].id : '';
  useEffect(() => { if (unica && !valor) onChange(unica); }, [unica, valor]);   // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      {contas.erro && <Faixa tom="erro">Não foi possível ler as contas bancárias ({contas.erro}).</Faixa>}
      {!contas.erro && !daEmpresa.length && <Faixa tom="erro">Nenhuma conta bancária ativa da {rotuloDaEmpresa(empresa)} cadastrada (Financeiro › Conciliação bancária › Contas bancárias).</Faixa>}
      <div className="acn-fcad-campo"><label className="acn-label" htmlFor={id}>Conta bancária (da {rotuloDaEmpresa(empresa)})</label>
        <select id={id} className="acn-input" value={valor} onChange={e => onChange(e.target.value)} disabled={!daEmpresa.length}>
          <option value="">Escolha a conta</option>
          {daEmpresa.map(c => <option key={c.id} value={c.id}>{c.apelido}</option>)}
        </select>
      </div>
    </>
  );
}
