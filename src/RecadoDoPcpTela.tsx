// PCP 2.5 (17/12/2026): o recado do PCP à vista de quem separa: na linha da fila e no alto das janelas do kit e de embalar.
// Vermelho porque é um aviso que precisa ser lido antes de separar (regra "alerta é vermelho"). Regras em RecadoDoPcp.ts.

import { Selo } from './Interface';
import { FaixaVn } from './VisualNovo';
import { numerosCurtos, recadosDasOps, type OpComRecado } from './RecadoDoPcp';

/** Linha da fila: uma OP, ou as unidades de um lote (recados diferentes ficam para quem abrir as unidades). */
export function RecadoNaLinha({ ops }: { ops: OpComRecado[] }) {
  const grupos = recadosDasOps(ops);
  if (!grupos.length) return null;
  const [primeiro] = grupos;
  const igualEmTodas = grupos.length === 1 && primeiro.opls.length === ops.length;
  return (
    <div className="acn-alm-obs acn-texto-medio" data-teste="recado-na-fila">
      <Selo familia="erro" ponto={false}>{primeiro.rotulo}</Selo>{' '}
      {igualEmTodas ? primeiro.texto : `em ${grupos.reduce((n, g) => n + g.opls.length, 0)} de ${ops.length} unidades: abra "Ver unidades" para ler.`}
    </div>
  );
}

/** Alto das janelas do kit e de embalar (uma OP, ou várias no lote). */
export function RecadoNaJanela({ ops }: { ops: (OpComRecado | null | undefined)[] }) {
  const grupos = recadosDasOps(ops.filter((o): o is OpComRecado => !!o));
  if (!grupos.length) return null;
  const variasOps = ops.length > 1;
  return (
    <div data-teste="recado-na-janela">
      <FaixaVn tom="ruim">
        {grupos.map((g) => (
          <div key={`${g.rotulo}|${g.texto}`}>
            <strong>{g.rotulo}{variasOps && g.opls.length < ops.length ? ` (${numerosCurtos(g.opls)})` : ''}:</strong> {g.texto}
          </div>
        ))}
      </FaixaVn>
    </div>
  );
}
