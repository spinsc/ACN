// A escolha da empresa dona de um documento (04/12/2026, regra "Uma operação, dois CNPJ"): um par de botões ACN | DETECH, sem padrão calado.
// Usada onde a decisão nasce: a compra (quem compra), o pagamento (quem paga), a despesa, a verba da viagem, a conta bancária.
// Tela de PROCESSO (OP, almoxarifado, produção) não usa esta peça: lá a empresa é só informação.
import React from 'react';
import { Botao, Selo } from './Interface';
import { OPCOES_DE_EMPRESA, empresasDoTexto, rotuloDaEmpresa } from './Empresas';
import type { CodigoDeEmpresa } from './Empresas';

export function EscolhaDeEmpresa({ valor, onChange, rotulo, ajuda, desabilitado, sugerida }: {
  valor: CodigoDeEmpresa | null; onChange: (v: CodigoDeEmpresa) => void; rotulo: string; ajuda?: string; desabilitado?: boolean;
  /** A empresa que o documento sugere (a da OP): aparece na dica, e a pessoa confirma clicando. */
  sugerida?: CodigoDeEmpresa | null;
}) {
  return (
    <div className="acn-emp-escolha" data-escolha-empresa={valor || ''}>
      <span className="acn-label">{rotulo}</span>
      <div className="acn-sco-prio" role="group" aria-label={rotulo}>
        {OPCOES_DE_EMPRESA.map(o => (
          <Botao key={o.valor} pequeno variante={valor === o.valor ? 'primario' : 'secundario'} aria-pressed={valor === o.valor} disabled={desabilitado} onClick={() => onChange(o.valor)}>{o.rotulo}</Botao>
        ))}
      </div>
      {(ajuda || (sugerida && !valor)) && (
        <span className="acn-ajuda">{sugerida && !valor ? `A OP ligada é da ${rotuloDaEmpresa(sugerida)}. Confirme clicando na empresa. ` : ''}{ajuda || ''}</span>
      )}
    </div>
  );
}

/** O selo da empresa dona do documento. Sem empresa não mostra nada (a falta se diz em outro lugar, quando é pendência). */
export function SeloDaEmpresa({ empresa, prefixo }: { empresa: unknown; prefixo?: string }) {
  if (!empresasDoTexto(empresa).length) return null;
  return <Selo familia="neutro" ponto={false} title={prefixo ? `${prefixo} ${rotuloDaEmpresa(empresa)}` : undefined}>{rotuloDaEmpresa(empresa)}</Selo>;
}
