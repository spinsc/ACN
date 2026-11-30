// Um campo com o rótulo LIGADO ao controle (L1 do PLANO_LICITACOES_CONTRATOS.md, 30/11/2026): clicar no rótulo foca o campo e o leitor de tela lê o rótulo ao entrar nele.
// O `<label>` solto ao lado de um `<input>` não faz nenhuma das duas coisas. Quem usa recebe o `id` que o controle deve levar:
//   <CampoRotulado rotulo="Tipo" className={campoCls('tipo_objeto')}>{id => <select id={id} …/>}</CampoRotulado>
// `useId` garante um id único por campo, sem o texto precisar ser inventado à mão (modelo: `Campo` de FiscalCadastrosTela.tsx, que recebe o id de fora).
import { useId, type ReactNode } from 'react';

export function CampoRotulado({ rotulo, className, dica, children }: { rotulo: ReactNode; className?: string; dica?: ReactNode; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className={className}>
      <label className="acn-label" htmlFor={id}>{rotulo}</label>
      {children(id)}
      {dica}
    </div>
  );
}

/** Só o id: para o campo que já tem o seu `<div>` e o seu `<label>` e só precisa ligá-los (`FInput`). */
export { useId as useIdDoCampo } from 'react';
