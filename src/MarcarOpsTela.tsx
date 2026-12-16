// A caixinha de cada linha da fila e a barra que aparece quando há OPs marcadas (item 5.10 do plano do Almoxarifado, 15/12/2026).
import { mdiClose, mdiPrinterOutline, mdiTagMultipleOutline } from '@mdi/js';
import { Botao } from './Interface';
import type { EstadoDoGrupo } from './ListaDaOnda';

export function CaixaDaFila({ estado, rotulo, aoMudar }: { estado: EstadoDoGrupo; rotulo: string; aoMudar: (marcar: boolean) => void }) {
  return (
    <input type="checkbox" className="acn-alm-marcar" checked={estado === 'todas'} aria-label={rotulo} title={rotulo}
      ref={el => { if (el) el.indeterminate = estado === 'algumas'; }}
      onChange={e => aoMudar(e.target.checked)} />
  );
}

export function BarraDasMarcadas({ quantas, aoImprimirLista, aoImprimirEtiquetas, aoLimpar }: { quantas: number; aoImprimirLista: () => void; aoImprimirEtiquetas: () => void; aoLimpar: () => void }) {
  if (!quantas) return null;
  return (
    <div className="acn-alm-barra-marcadas" role="region" aria-label="Impressão das OPs marcadas" data-teste="barra-marcadas">
      <strong>{quantas} OP{quantas === 1 ? '' : 's'} marcada{quantas === 1 ? '' : 's'}</strong>
      <div className="acn-alm-barra-marcadas-botoes">
        <Botao pequeno variante="primario" icone={mdiPrinterOutline} onClick={aoImprimirLista} title="Uma linha por item, com o total a pegar e quanto vai em cada OP marcada">Imprimir lista</Botao>
        <Botao pequeno variante="secundario" icone={mdiTagMultipleOutline} onClick={aoImprimirEtiquetas} title="Uma etiqueta por OP para colar na caixa do kit">Imprimir etiquetas</Botao>
        <Botao pequeno variante="discreto" icone={mdiClose} onClick={aoLimpar}>Limpar</Botao>
      </div>
    </div>
  );
}
