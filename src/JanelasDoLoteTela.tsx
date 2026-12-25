// As duas janelas de lote da fila do Almoxarifado e do Telecom (plano do Almoxarifado, 6.7, nona parte, 23/12/2026): "Falta/Pendência em lote" e "Importar seriais em lote". Antes eram
// trechos de JSX no fim de AlmoxarifadoTab.tsx; o desenho e o que a pessoa vê são os mesmos. Só mostram e avisam: o que digitar, o que gravar e o que fazer quando uma OP do lote
// não grava continua na tela (aplicarSeriaisLote e confirmarLoteAcao), que passa o texto, o estado de "aplicando" e as ações.
import { mdiCheckCircleOutline } from '@mdi/js';
import { Botao } from './Interface';
import { JanelaVn } from './VisualNovoJanela';
import { RecadoNaJanela } from './RecadoDoPcpTela';
import type { Opl } from './OpTipo';

/** O que a janela de falta/pendência em lote precisa saber do lote: a ação, o número base e as unidades. */
export type AcaoEmLote = { tipo: 'falta' | 'pendencia'; base: string; irmaos: Opl[] };
/** O que a janela de seriais precisa saber do lote: o número base e as unidades que ainda não têm kit. */
export type LoteDeSeriais = { base: string; irmaos: Opl[] };

/** Linhas coladas: cada uma é uma unidade, na ordem da lista. */
const linhasDoTexto = (texto: string) => texto.split('\n').map(l => l.trim()).filter(Boolean);

/** MODAL FALTA/PENDENCIA EM LOTE — OPs desmembradas (mesmo numero base). */
export function JanelaDaAcaoEmLote({ acao, observacao, onObservacao, processando, onConfirmar, onCancelar }: {
  acao: AcaoEmLote; observacao: string; onObservacao: (texto: string) => void; processando: boolean; onConfirmar: () => void; onCancelar: () => void;
}) {
  const falta = acao.tipo === 'falta';
  return (
    <JanelaVn nome="Ação em lote" tamanho="pequena" titulo={`${falta ? 'Falta de material em lote' : 'Liberar com pendência em lote'} — ${acao.base}`} onFechar={processando ? undefined : onCancelar}
      rodape={<>
        <Botao variante={falta ? 'perigo' : 'primario'} onClick={onConfirmar} disabled={processando}>{processando ? 'Aplicando...' : 'Confirmar em lote'}</Botao>
        <Botao onClick={onCancelar} disabled={processando}>Cancelar</Botao>
      </>}>
      <div className="acn-pcp-campos">
        <div className="acn-ajuda">
          Aplica a mesma descrição a todas as {acao.irmaos.length} unidades deste lote que ainda não estão nesta situação.
        </div>
        <div>
          <label className="acn-label" htmlFor="alm-lote-obs">
            {falta ? 'Descreva o(s) material(is) em falta *' : 'Descreva a pendência existente *'}
          </label>
          <textarea id="alm-lote-obs" className="acn-input" rows={3}
            placeholder={falta ? 'ex: Cabo de 70mm2 — 5m; Conector X — 2 unidades' : 'ex: Aguardando apenas parafuso M10, demais itens completos'}
            value={observacao} onChange={e=>onObservacao(e.target.value)} autoFocus />
        </div>
      </div>
    </JanelaVn>
  );
}

/** Importar seriais em lote: cada linha colada vira o(s) serial(is) de uma unidade, na ordem da tabela. */
export function JanelaDosSeriaisDoLote({ lote, texto, onTexto, aplicando, telecom, cuidaDoMaterial, onAplicar, onFechar, onCancelar }: {
  lote: LoteDeSeriais; texto: string; onTexto: (texto: string) => void; aplicando: boolean; telecom: boolean; cuidaDoMaterial: boolean;
  onAplicar: () => void; onFechar: () => void; onCancelar: () => void;
}) {
  const linhas = linhasDoTexto(texto);
  return (
    <JanelaVn nome="Importar seriais em lote" className="acn-alm-lote-jan" titulo={`Importar seriais em lote — ${lote.base}`} onFechar={aplicando ? undefined : onFechar}
      rodape={<>
        <Botao variante="primario" icone={mdiCheckCircleOutline}
          onClick={onAplicar} disabled={aplicando || (!texto.trim() && telecom)}>
          {aplicando ? 'Aplicando...' : `Confirmar Kiting 100% (${Math.min(linhas.length || (cuidaDoMaterial ? lote.irmaos.length : 0), lote.irmaos.length)})`}
        </Botao>
        <Botao disabled={aplicando} onClick={onCancelar}>Cancelar</Botao>
      </>}>
      <div className="acn-pcp-campos">
          <RecadoNaJanela ops={lote.irmaos} />
          <div className="acn-ajuda">
            {lote.irmaos.length} unidade(s) sem kit ainda. Cole do Excel (Ctrl+C na planilha, Ctrl+V aqui) —
            cada linha vira o(s) serial(is) de uma unidade, <strong>na ordem abaixo</strong> (não há chassi/placa para
            casar aqui, então a ordem da lista importa). Uma célula pode ter mais de um serial (separados por vírgula).
            {cuidaDoMaterial && ' Neste lote o PCP não marcou nenhum item com serial: pode confirmar sem colar nada.'}
          </div>
          <div className="acn-alm-lote-tabela">
            <table className="acn-tabela">
              <thead><tr>
                <th>#</th>
                <th>OP</th>
                <th>Serial(is) a aplicar</th>
              </tr></thead>
              <tbody>
                {lote.irmaos.map((o: Opl, i: number) => {
                  const linha = linhas[i];
                  return (
                    <tr key={o.id}>
                      <td className="acn-ajuda">{i+1}</td>
                      <td><strong>{o.opl}</strong></td>
                      <td className={linha ? 'acn-txt-ok' : 'acn-ajuda'}>{linha || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <textarea autoFocus className="acn-input acn-alm-mono" rows={Math.min(8, lote.irmaos.length)} aria-label="Seriais colados"
            placeholder={'Ex:\nSN-00123\nSN-00124, SN-00125\nSN-00126'}
            value={texto} onChange={e=>onTexto(e.target.value)} />
      </div>
    </JanelaVn>
  );
}
