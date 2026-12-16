// Imprimir direto da fila do Almoxarifado, sem abrir o kiting (item 5.10, 15/12/2026). A janela é aberta NO CLIQUE, antes de qualquer espera (senão o navegador barra),
// e só depois vêm os endereços de prateleira. Endereço que não foi lido não impede o papel: ele sai sem a ordem das prateleiras e a tela avisa.
import { conferenciaPorItem } from './ItensAgrupados';
import { htmlDaListaDeSeparacao } from './ListaDeSeparacao';
import { htmlDaListaDaOnda, itensDaOnda, montarOnda } from './ListaDaOnda';
import { etiquetasDasOps, htmlDasEtiquetasDeCaixa } from './EtiquetaDaCaixa';
import { lerLocais } from './LocalDeEstoqueDados';
import type { Opl } from './OpTipo';

/** `bloqueada` = o navegador não deixou abrir a janela; `semEnderecos` = o papel saiu, mas sem os endereços. */
export type ResultadoDaImpressao = { bloqueada: boolean; semEnderecos: boolean };

async function escrever(montar: () => Promise<{ html: string; semEnderecos: boolean }>): Promise<ResultadoDaImpressao> {
  const w = window.open('', '_blank', 'width=900,height=720');
  if (!w) return { bloqueada: true, semEnderecos: false };
  const { html, semEnderecos } = await montar();
  w.document.write(html);
  w.document.close();
  return { bloqueada: false, semEnderecos };
}

const locaisOuNada = async (ids: string[]) => {
  try {
    const r = await lerLocais(ids);
    return { locais: r.locais, semEnderecos: !!r.erro };
  } catch {
    return { locais: {}, semEnderecos: true };
  }
};

/** A lista de UMA OP: a mesma do botão "Imprimir lista" do kiting (o que está planejado, não o que já foi marcado). */
export const imprimirListaDaOp = (op: Opl, setor: string) => escrever(async () => {
  const linhas = conferenciaPorItem(op);
  const { locais, semEnderecos } = await locaisOuNada(linhas.map(l => String(l.item_id || '')).filter(Boolean));
  return { html: htmlDaListaDeSeparacao(op, linhas, setor, new Date(), locais), semEnderecos };
});

/** A lista de várias OPs juntas: total a pegar e quanto vai em cada uma. */
export const imprimirListaDaOnda = (ops: readonly Opl[]) => escrever(async () => {
  const onda = montarOnda(ops);
  const { locais, semEnderecos } = await locaisOuNada(itensDaOnda(onda));
  return { html: htmlDaListaDaOnda(onda, locais, { semEnderecos }), semEnderecos };
});

/** As etiquetas para colar nas caixas, uma por OP. */
export const imprimirEtiquetasDeCaixa = (ops: readonly Opl[]) => escrever(async () => ({ html: htmlDasEtiquetasDeCaixa(etiquetasDasOps(ops)), semEnderecos: false }));
