// Formatos usados pelas telas da entrada de documentos (notas e fretes), num lugar só para uma não importar a outra.
export const dinheiro = (v: number | null | undefined) => (v == null || Number.isNaN(v) ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
export const dataCurta = (iso: string | null | undefined) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : (iso || '—'); };

export function baixarTexto(nome: string, texto: string) {
  const u = URL.createObjectURL(new Blob([texto], { type: 'application/xml' }));
  const a = document.createElement('a'); a.href = u; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 2000);
}
