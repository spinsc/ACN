// Formatos usados pelas telas da entrada de documentos (notas e fretes), num lugar só para uma não importar a outra.
export const dinheiro = (v: number | null | undefined) => (v == null || Number.isNaN(v) ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
export const dataCurta = (iso: string | null | undefined) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : (iso || '—'); };

/** Os arquivos soltos na área, abrindo as PASTAS (no servidor cada nota tem a sua). Chame direto no evento: depois de um `await` o navegador esquece o que foi solto. */
export async function arquivosSoltos(dt: DataTransfer): Promise<File[]> {
  const entradas = [...(dt.items || [])].map(i => i.webkitGetAsEntry?.()).filter((e): e is FileSystemEntry => !!e);
  const soltos = [...dt.files];
  if (!entradas.some(e => e.isDirectory)) return soltos;
  const saida: File[] = [];
  const andar = async (e: FileSystemEntry): Promise<void> => {
    if (e.isFile) { saida.push(await new Promise<File>((ok, falha) => (e as FileSystemFileEntry).file(ok, falha))); return; }
    const leitor = (e as FileSystemDirectoryEntry).createReader();
    for (;;) {   // a leitura de uma pasta vem em blocos de até 100
      const bloco = await new Promise<FileSystemEntry[]>((ok, falha) => leitor.readEntries(ok, falha));
      if (!bloco.length) break;
      for (const x of bloco) await andar(x);
    }
  };
  for (const e of entradas) await andar(e);
  return saida;
}

export function baixarTexto(nome: string, texto: string) {
  const u = URL.createObjectURL(new Blob([texto], { type: 'application/xml' }));
  const a = document.createElement('a'); a.href = u; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 2000);
}
