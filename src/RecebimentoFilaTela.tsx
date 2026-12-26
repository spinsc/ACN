// Peças de tela das melhorias da aba "Aguardando Recebimento" (11/12/2026, pedido do Matheus): a barra da fila (busca, chave da DANFE, filtros,
// ordem e imprimir), o aviso da chave lida, o campo de fotos da janela de receber e a montagem da folha de conferência.
// As regras estão em RecebimentoFila.ts, RecebimentoLotes.ts e RecebimentoImpressao.ts.
import type React from 'react';
import { Botao, Faixa, Chips } from './Interface';
import { BarraVn, BuscaVn } from './VisualNovo';   // visual novo (etapa 12, 25/12/2026)
import { mdiPrinterOutline, mdiTrayArrowDown, mdiPlus } from '@mdi/js';
import { FILTROS_DA_FILA, ORDENS_DA_FILA, textoDaSequencia, type ChaveDaNfe, type FiltroDaFila } from './RecebimentoFila';
import { FOTOS_DO_RECEBIMENTO, erroDasFotos } from './RecebimentoLotesDados';
import { resumoDosLotes, type ItemComFalta, type Lote } from './RecebimentoLotes';
import type { ListaDaEntrega } from './RecebimentoItens';
import type { FolhaDeConferencia } from './RecebimentoImpressao';
import { formatarCnpj } from './Empresas';
import { textoDaJaRecebida, motivoDaNotaSemPedido, type ComprovanteDaNota } from './RecebimentoNotaSemPedido';
import { nomeDoPedido } from './NomeDoPedido';
import type { PedidoCompra } from './PedidoCompraTipo';

/** A barra do alto da fila: o campo que busca e lê a chave da DANFE (o leitor de código de barras "digita" e aperta Enter), os filtros com a contagem, a ordem e imprimir. */
export function BarraDaFila({ busca, onBusca, onEnter, filtro, onFiltro, contagem, ordem, onOrdem, visiveis, onImprimir, visao }: {
  /** Lista, Tabela, Recebidos e Pátio, à direita */
  visao: React.ReactNode;
  busca: string; onBusca: (v: string) => void; onEnter: () => void;
  filtro: string; onFiltro: (v: string) => void; contagem: Record<FiltroDaFila, number>;
  ordem: string; onOrdem: (v: string) => void; visiveis: number; onImprimir: () => void;
}) {
  return (
    <BarraVn direita={visao}>
      <div className="acn-rec-filtros" data-barra-fila>
      <BuscaVn className="acn-rec-busca" valor={busca} onChange={onBusca} onKeyDown={(e) => { if (e.key === 'Enter') onEnter(); }}
        dica="Buscar ou ler a chave da DANFE" title="Busca por pedido, OC, fornecedor, item ou para quem; também lê a chave da DANFE (44 dígitos) do leitor de código de barras" aria-label="Buscar na fila ou ler a chave da DANFE" data-busca-fila="" />
      <select className="acn-input acn-rec-ordem" value={ordem} onChange={(e) => onOrdem(e.target.value)} aria-label="Ordem da fila">
        {ORDENS_DA_FILA.map((o) => <option key={o.id} value={o.id}>{o.rotulo}</option>)}
      </select>
      <Botao pequeno icone={mdiPrinterOutline} disabled={!visiveis} onClick={onImprimir}
        title="Imprime a lista de conferência de cada entrega que está na tela, uma folha por entrega">
        {visiveis === 1 ? 'Imprimir a lista' : visiveis > 1 ? `Imprimir as ${visiveis} listas` : 'Imprimir as listas'}
      </Botao>
      <Chips rotulo="Mostrar" ativo={filtro} onChange={onFiltro}
        itens={FILTROS_DA_FILA.map((f) => ({ id: f.id, rotulo: `${f.rotulo} (${contagem[f.id] ?? 0})` }))} />
      </div>
    </BarraVn>
  );
}

/** O que a fila diz depois de ler uma chave: a nota, o fornecedor e quantas entregas dele estão na fila (nenhuma = vermelho, com o caminho). */
export function FaixaDaChave({ chave, lendo, erro, achadas, onReceber, jaRecebida, erroRecebida, semFornecedorNoCadastro, onRegistrarSemPedido }: {
  chave: ChaveDaNfe; lendo: boolean; erro: string; achadas: number; onReceber?: () => void;
  /** O comprovante que já recebeu esta nota (do mesmo fornecedor), quando se achou; `erroRecebida` = não consegui conferir. */
  jaRecebida?: ComprovanteDaNota | null; erroRecebida?: string; semFornecedorNoCadastro?: boolean; onRegistrarSemPedido?: () => void;
}) {
  const nota = `NF-e ${chave.numero} (série ${chave.serie}) do CNPJ ${formatarCnpj(chave.cnpj)}`;
  if (lendo) return <Faixa tom="info">Procurando o fornecedor da {nota}…</Faixa>;
  if (erro) return <div data-faixa-chave="erro"><Faixa tom="erro">Não foi possível procurar o fornecedor da {nota} ({erro}). Procure pelo nome do fornecedor ou pelo número do pedido.</Faixa></div>;
  if (!achadas) return (
    <div data-faixa-chave="nenhuma">
      <Faixa tom="erro" acao={onRegistrarSemPedido ? <Botao pequeno icone={mdiPlus} onClick={onRegistrarSemPedido} data-registrar-sem-pedido>Registrar sem pedido</Botao> : undefined}>
        Nenhuma entrega na fila do fornecedor da {nota}. {motivoDaNotaSemPedido({ fornecedorNoCadastro: !semFornecedorNoCadastro, jaRecebida: jaRecebida || null, leituraDasRecebidasFalhou: !!erroRecebida })}{' '}
        Procure pelo nome do fornecedor ou pelo número do pedido. Se a mercadoria chegou mesmo assim, registre sem pedido: ela entra no Histórico, mas não baixa pedido nem libera pagamento.
      </Faixa>
    </div>
  );
  return (
    <>
    {/* a mesma nota já recebida: receber de novo duplicaria a entrada (confere pelo fornecedor e pelo número, sem os zeros da frente) */}
    {jaRecebida && <div data-faixa-chave="ja-recebida"><Faixa tom="erro">{textoDaJaRecebida(jaRecebida)}. Confira antes de receber de novo, para não duplicar a entrada no estoque.</Faixa></div>}
    {erroRecebida && <div data-faixa-chave="recebida-nao-conferida"><Faixa tom="atencao">Não foi possível conferir se esta nota já foi recebida antes ({erroRecebida}).</Faixa></div>}
    <div data-faixa-chave="achou">
      <Faixa tom="ok" acao={achadas === 1 && onReceber ? <Botao pequeno variante="primario" icone={mdiTrayArrowDown} onClick={onReceber}>Receber com a NF {chave.numero}</Botao> : undefined}>
        {nota}: {achadas === 1 ? 'esta é a entrega dele na fila' : `${achadas} entregas dele na fila; escolha a que chegou`}. O número da NF já vai preenchido na janela de receber.
      </Faixa>
    </div>
    </>
  );
}

/** O campo de fotos da janela de receber (decisão do Matheus em 11/12/2026: opcionais; obrigatória na divergência por avaria ou item trocado). */
export function CampoFotosDoRecebimento({ fotos, onMudar, obrigatoria, desligado }: { fotos: File[]; onMudar: (f: File[]) => void; obrigatoria: boolean; desligado?: boolean }) {
  const erro = erroDasFotos(fotos);
  return (
    <div className="form-group" data-fotos-recebimento>
      <label className="acn-label">Fotos (da NF, da mercadoria, da avaria){obrigatoria ? ' *' : ''}</label>
      <input type="file" multiple accept="image/*" className="acn-input" disabled={desligado} aria-label="Fotos do recebimento"
        onChange={(e) => { const novas = Array.from(e.target.files || []); if (novas.length) onMudar([...fotos, ...novas]); e.target.value = ''; }} />
      {fotos.length > 0 && (
        <ul className="acn-rec-fotos">
          {fotos.map((f, i) => (
            <li key={`${f.name}-${i}`}>{f.name}
              <Botao pequeno variante="discreto" disabled={desligado} onClick={() => onMudar(fotos.filter((_, j) => j !== i))} aria-label={`Tirar a foto ${f.name}`}>Tirar</Botao>
            </li>
          ))}
        </ul>
      )}
      {erro && <Faixa tom="erro">{erro}</Faixa>}
      {obrigatoria && !fotos.length && <Faixa tom="erro">Divergência por avaria ou item trocado: anexe pelo menos uma foto do que chegou.</Faixa>}
      <div className="acn-ajuda">Até {FOTOS_DO_RECEBIMENTO.maximo} fotos de até {FOTOS_DO_RECEBIMENTO.megas} MB. Ficam no comprovante do recebimento (Histórico e PDF da Logística).</div>
    </div>
  );
}

const diaBr = (dia: string | null | undefined) => /^\d{4}-\d{2}-\d{2}/.test(String(dia || '')) ? `${String(dia).slice(8, 10)}/${String(dia).slice(5, 7)}/${String(dia).slice(0, 4)}` : '';

/** A folha de conferência de uma linha da fila. `itens` já vem com o que falta (lote parcial) quando há lote. */
export function folhaDaLinha(p: PedidoCompra, fornecedor: string, previsao: string | null, para: string, lista: ListaDaEntrega, itens: ItemComFalta[], lotes: Lote[], quantidadeSemItens: number | null): FolhaDeConferencia {
  return {
    numeroPedido: String(p.numero_pedido || '—'), numeroOc: String(p.numero_oc || ''), fornecedor, para, previsao: diaBr(previsao),
    nome: nomeDoPedido(p) || '', comprador: String(p.comprador_nome || ''),
    itens: itens.map((i) => ({ codigo: i.codigo, nome: i.nome, descricao: i.descricao, comprado: i.comprado, jaChegou: i.jaChegou, aConferir: i.esperado, unidade: i.unidade })),
    quantidadeSemItens: itens.length ? null : quantidadeSemItens, lotes: resumoDosLotes(lotes), itensForaDaLista: lista.perdidas.length > 0,
  };
}

/** O aviso da janela de receber quando parte da entrega já chegou. */
export function AvisoDosLotes({ lotes }: { lotes: Lote[] }) {
  if (!lotes.length) return null;
  return (
    <div data-aviso-lotes>
      <Faixa tom="atencao">Parte desta entrega já chegou: {resumoDosLotes(lotes)}. A conferência começa pelo que falta; no último lote, a entrega leva as NFs e as quantidades somadas.</Faixa>
    </div>
  );
}

/**
 * Item 6 (decisão do Matheus em 11/12/2026: "em sequência"): a barra das linhas marcadas para receber com a mesma NF. Marcar uma só diz o que falta;
 * fornecedores diferentes é vermelho (uma NF é de um fornecedor só).
 */
export function BarraDasMarcadas({ quantas, fornecedor, motivo, desligado, onReceber, onDesmarcar }: {
  quantas: number; fornecedor: string; motivo: string; desligado: boolean; onReceber: () => void; onDesmarcar: () => void;
}) {
  return (
    <div data-barra-marcadas>
      <div className="acn-rec-marcadas">
        <span><strong>{quantas}</strong> {quantas === 1 ? 'linha marcada' : 'linhas marcadas'}{fornecedor ? ` · ${fornecedor}` : ''}</span>
        <Botao pequeno variante="primario" icone={mdiTrayArrowDown} disabled={!!motivo || desligado} onClick={onReceber}
          title="Abre a janela de receber de cada pedido, um depois do outro, com a NF e o dia do primeiro já preenchidos">
          {quantas > 1 ? `Receber os ${quantas} em sequência (mesma NF)` : 'Receber em sequência (mesma NF)'}
        </Botao>
        <Botao pequeno variante="discreto" onClick={onDesmarcar}>Desmarcar</Botao>
      </div>
      {motivo && (quantas > 1 ? <Faixa tom="erro">{motivo}</Faixa> : <div className="acn-ajuda">{motivo}</div>)}
    </div>
  );
}

/** O aviso no alto da janela de receber durante uma sequência: em que pedido se está e o que já foi recebido. */
export function FaixaDaSequencia({ posicao, total, feitos }: { posicao: number; total: number; feitos: string[] }) {
  return (
    <div data-faixa-sequencia={`${posicao}/${total}`}>
      <Faixa tom="info">
        <strong>{textoDaSequencia(posicao, total)}.</strong>{' '}
        {posicao > 1 ? 'A NF e o dia vieram do pedido anterior: confira os itens deste.' : 'A NF e o dia que você informar aqui seguem para os próximos pedidos.'}
        {feitos.length > 0 && <> Já recebidos nesta sequência: {feitos.join(', ')}.</>} Fechar a janela para a sequência; o que já foi recebido fica.
      </Faixa>
    </div>
  );
}
