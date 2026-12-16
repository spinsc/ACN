// Baixar direto para o computador, sem abrir em outra aba (08/12/2026). Serve a arquivo privado e comum: o endereço é o mesmo de "abrir" (assinado, pedido na hora),
// então só baixa quem já podia abrir. O arquivo é lido para a memória porque o navegador ignora o nome pedido em endereço de outro site.
import { urlDoArquivo } from './ArquivoPrivado';
import { nomeDoZip, nomeParaBaixar, semNomesRepetidos } from './ArquivoBaixarRegras';

export type ArquivoParaBaixar = { valor: string; nome?: string | null };

async function lerArquivo(valor: string): Promise<Blob | null> {
  try {
    const url = await urlDoArquivo(valor, true);
    if (!url) return null;
    const resposta = await fetch(url);
    return resposta.ok ? await resposta.blob() : null;
  } catch { return null; }
}

/** O arquivo guardado, como arquivo, para anexar em outro lugar (ex.: o comprovante do cartão que vai para a pasta do título). Nulo = não deu para ler. */
export async function lerArquivoComoFile(valor: string, nome: string): Promise<File | null> {
  const blob = await lerArquivo(valor);
  return blob ? new File([blob], nome, { type: blob.type }) : null;
}

function salvarNoComputador(blob: Blob, nome: string) {
  const endereco = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = endereco;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(endereco), 60000);
}

export async function baixarArquivo(valor: string, nome?: string | null): Promise<boolean> {
  const blob = await lerArquivo(valor);
  const final = nomeParaBaixar(nome, valor);
  if (!blob) { alert(`Não foi possível baixar "${final}" agora. Verifique a conexão e tente de novo; se continuar, avise a TI.`); return false; }
  salvarNoComputador(blob, final);
  return true;
}

/** Todos num ZIP só. O que não vier fica de fora e é dito pelo nome (nunca um ZIP incompleto em silêncio). */
export async function baixarVarios(itens: ArquivoParaBaixar[], nome: string, andamento?: (feitos: number) => void): Promise<boolean> {
  const nomes = semNomesRepetidos(itens.map(i => nomeParaBaixar(i.nome, i.valor)));
  const arquivos: Record<string, Uint8Array> = {};
  const falhas: string[] = [];
  let feitos = 0, proximo = 0;
  const buscar = async () => {
    while (proximo < itens.length) {
      const i = proximo++;
      const blob = await lerArquivo(itens[i].valor);
      if (blob) arquivos[nomes[i]] = new Uint8Array(await blob.arrayBuffer()); else falhas.push(nomes[i]);
      andamento?.(++feitos);
    }
  };
  await Promise.all([buscar(), buscar(), buscar()]);
  if (!Object.keys(arquivos).length) { alert('Não foi possível baixar os arquivos agora. Verifique a conexão e tente de novo.'); return false; }
  try {
    const { zipSync } = await import('fflate');   // só baixado quando alguém usa
    // sem compressão: PDF, foto e planilha já vêm comprimidos, e assim o ZIP sai na hora
    salvarNoComputador(new Blob([zipSync(arquivos, { level: 0 }) as BlobPart], { type: 'application/zip' }), nomeDoZip(nome));
  } catch {
    alert('Não foi possível montar o ZIP. Baixe os arquivos um a um.');
    return false;
  }
  if (falhas.length) alert(`O ZIP foi baixado SEM estes arquivos, que não foi possível ler: ${falhas.join('; ')}.`);
  return true;
}
