// As peças das janelas das contas a receber e do borderô (R3, 24/12/2026): a janela em si e o campo da conta bancária, sempre da mesma empresa.
import React, { useEffect } from 'react';
import { Faixa } from './Interface';
import { JanelaFis } from './FiscalPecasVn';
import { rotuloDaEmpresa } from './Empresas';
import { contasDaEmpresa, type ContaDoBanco } from './ContasAReceber';
import './contasapagar.css';
import './visual-novo-financeiro.css';

export type ContasDoReceber = { contas: ContaDoBanco[]; erro: string };

/** A janela das contas a receber, do borderô e do fluxo de caixa no visual novo (26/12/2026). */
export function Janela({ larga = false, ...resto }: Omit<React.ComponentProps<typeof JanelaFis>, 'pequena'> & { larga?: boolean }) { return <JanelaFis {...resto} pequena={!larga} />; }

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
