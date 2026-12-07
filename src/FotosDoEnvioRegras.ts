// Fotos da mercadoria enviada (pedido do Almoxarifado, 07/12/2026). Regras puras, sem imports: testáveis com `node`
// (ferramentas/teste_enderecos/teste_fotos_do_envio_regras.mjs). Decidido com o usuário: a foto é OPCIONAL (o envio nunca trava por falta dela),
// dá para anexar na embalagem e depois, abrindo a OP, e são só fotos (sem vídeo), até 10 por envio.

/** O tipo do anexo da OP (`opl_anexos.tipo`). A cópia de OP não o leva e o quadro "Fotos do envio" da OP é montado por ele. */
export const TIPO_FOTO_ENVIO = 'foto_envio';
export const MAXIMO_DE_FOTOS = 10;
export const LIMITE_DA_FOTO = 20 * 1024 * 1024;

const EXT_FOTO = /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i;

export function ehFoto(f: { name: string; type: string }): boolean {
  const tipo = (f.type || '').toLowerCase();
  if (tipo === 'image/svg+xml' || /\.svg$/i.test(f.name)) return false;
  if (tipo.startsWith('image/')) return true;
  return (!tipo || tipo === 'application/octet-stream') && EXT_FOTO.test(f.name);
}

/** Separa o que pode entrar do que não pode, com o motivo de cada recusa. `jaTem` = quantas já estão escolhidas. */
export function conferirFotos<T extends { name: string; size: number; type: string }>(jaTem: number, escolhidas: T[]): { aceitas: T[]; recusas: string[] } {
  const aceitas: T[] = [];
  const recusas: string[] = [];
  for (const f of escolhidas) {
    if (!ehFoto(f)) recusas.push(`"${f.name}" não é uma foto.`);
    else if (!f.size) recusas.push(`"${f.name}" está vazio.`);
    else if (f.size > LIMITE_DA_FOTO) recusas.push(`"${f.name}" tem ${(f.size / 1048576).toFixed(1).replace('.', ',')} MB e o limite é 20 MB por foto.`);
    else if (jaTem + aceitas.length >= MAXIMO_DE_FOTOS) recusas.push(`"${f.name}" ficou de fora: são até ${MAXIMO_DE_FOTOS} fotos por vez.`);
    else aceitas.push(f);
  }
  return { aceitas, recusas };
}

/** O nome que aparece na lista de arquivos da OP: diz de qual envio é a foto quando há mais de um (remessa, complemento). */
export function nomeDaFoto(arquivo: string, rotulo?: string): string {
  return rotulo ? `${rotulo} — ${arquivo}` : arquivo;
}
