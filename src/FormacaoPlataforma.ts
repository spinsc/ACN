// A plataforma de licitação de uma formação de preços (24/12/2026, encerramento do plano de UX).
//
// A tela guardava o REGISTRO da plataforma, achado na lista das ativas. Quando ele não estava na lista, a formação abria "sem plataforma" e o Salvar seguinte apagava a ligação do banco,
// sem ninguém ter pedido. Três jeitos de cair nisso: a plataforma desativada no Admin, a lista que não carregou (a 7.59 só barrava o salvar) e a formação aberta antes de a lista chegar.
// Agora a tela guarda o CÓDIGO (é ele que se grava) e o registro só serve para mostrar o nome, o desconto e a retenção.
import type { PlataformaDaFormacao } from './FormacaoTipos';

/** O registro da plataforma escolhida, ou `null` (nenhuma escolhida, ou ainda não dá para mostrar). `null` aqui NÃO quer dizer "sem plataforma": quem diz isso é o código vazio. */
export function plataformaEscolhida(plataformas: PlataformaDaFormacao[], id: string | null): PlataformaDaFormacao | null {
  return (id && plataformas.find(p => p.id === id)) || null;
}

/** As opções da lista: as ativas e, mesmo desativadas, a escolhida e a que veio gravada na formação (quem trocou sem querer consegue voltar). Desativada nenhuma outra formação escolhe. */
export function plataformasParaEscolher(plataformas: PlataformaDaFormacao[], ...codigos: (string | null)[]): PlataformaDaFormacao[] {
  return plataformas.filter(p => p.ativo !== false || codigos.includes(p.id));
}

/** O texto de cada opção: o nome, o desconto e a retenção, e que está desativada. */
export function rotuloDaPlataforma(p: PlataformaDaFormacao): string {
  return p.nome + (p.desconto_pct ? ` (desc: ${p.desconto_pct}%)` : '') + (p.retencao_pct ? ` (ret: ${p.retencao_pct}%)` : '') + (p.ativo === false ? ' (desativada)' : '');
}

/** A formação tem plataforma, mas a tela não a mostra: com a lista já lida (`lida`), é registro que não existe mais; sem ela, é só esperar ou ler de novo. */
export function plataformaNaoMostrada(plataformas: PlataformaDaFormacao[], id: string | null, lida: boolean): boolean {
  return !!id && lida && !plataformaEscolhida(plataformas, id);
}

/** A plataforma ao restaurar um rascunho do navegador. O rascunho de antes de 24/12/2026 (sem `plataformaPorCodigo`) podia dizer "sem plataforma" pelo próprio defeito: aí fica a que está
 *  gravada na formação, e `mantida` manda a tela avisar. No rascunho novo, vazio quer dizer que a pessoa escolheu "Sem Plataforma". */
export function plataformaDoRascunho(noRascunho: string | null | undefined, porCodigo: boolean, gravada: string | null): { id: string | null; mantida: boolean } {
  if (noRascunho) return { id: noRascunho, mantida: false };
  return !porCodigo && gravada ? { id: gravada, mantida: true } : { id: null, mantida: false };
}

/** Por que não dá para gerar o PDF agora (`''` = dá): sem o registro da plataforma ele sairia sem o desconto, a retenção e o líquido, e ficaria anexado à OP assim. */
export function motivoQueNaoGeraPdf(plataformas: PlataformaDaFormacao[], id: string | null, lida: boolean): string {
  if (!id || plataformaEscolhida(plataformas, id)) return '';
  return lida ? 'Não foi possível gerar o PDF: a plataforma desta formação não existe mais no cadastro. Escolha outra plataforma ou "Sem Plataforma".'
    : 'Não foi possível gerar o PDF: a lista de plataformas ainda não foi lida, e ele sairia sem o desconto e a retenção. Espere um instante ou recarregue a tela.';
}
