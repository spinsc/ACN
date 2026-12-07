// Fotos e vídeos de um compromisso do Calendário (pedido do usuário em 07/12/2026). Regras puras, sem imports: dá para testar com `node`
// (ferramentas/teste_enderecos/teste_agenda_anexos_regras.mjs). A lista fica em `agenda_compromissos.anexos`; os arquivos, no bucket privado, pasta `agenda/`.

// `type` (e não `interface`) para caber na coluna jsonb sem conversão.
export type AnexoDaAgenda = { nome: string; arquivo: string; tipo: string; tamanho: number };

/** Limite do próprio armazenamento (bucket `acn-privado`): um vídeo de celular passa disso em cerca de um minuto de gravação. */
export const LIMITE_POR_ARQUIVO = 50 * 1024 * 1024;
export const MAXIMO_DE_ANEXOS = 10;
export const ACEITA_NO_CAMPO = 'image/*,video/*';
/** Todo anexo de compromisso começa assim; o que não começa é ignorado (a tela nunca abre um endereço qualquer gravado na lista). */
export const PREFIXO_DOS_ANEXOS = 'privado:agenda/';

const EXT_FOTO = /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i;
const EXT_VIDEO = /\.(mp4|mov|m4v|webm|3gp|avi|mkv)$/i;
// O navegador desenha estes como miniatura. HEIC (foto de iPhone) é foto, mas o Chrome não a desenha: aparece pelo nome.
const EXT_COM_MINIATURA = /\.(jpe?g|png|webp|gif|bmp)$/i;

/** Foto, vídeo ou nenhum dos dois. O tipo informado pelo navegador manda; vazio (comum em HEIC e MKV) vale pela extensão. */
export function especieDoAnexo(a: { nome?: string; tipo?: string }): 'foto' | 'video' | null {
  const tipo = (a.tipo || '').toLowerCase();
  const nome = a.nome || '';
  if (tipo === 'image/svg+xml' || /\.svg$/i.test(nome)) return null;   // SVG é desenho com código dentro, não é foto
  if (tipo.startsWith('image/')) return 'foto';
  if (tipo.startsWith('video/')) return 'video';
  if (tipo && tipo !== 'application/octet-stream') return null;
  if (EXT_FOTO.test(nome)) return 'foto';
  if (EXT_VIDEO.test(nome)) return 'video';
  return null;
}

export function temMiniatura(a: AnexoDaAgenda): boolean {
  return especieDoAnexo(a) === 'foto' && EXT_COM_MINIATURA.test(a.arquivo);
}

export function tamanhoBR(bytes: number): string {
  return bytes >= 1024 * 1024 ? (bytes / 1024 / 1024).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(bytes / 1024)) + ' KB';
}

/** Separa o que pode entrar do que não pode, dizendo o motivo de cada recusa. `jaTem` = quantos anexos o compromisso já tem na tela. */
export function conferirEscolha<T extends { name: string; size: number; type: string }>(jaTem: number, escolhidos: T[]): { aceitos: T[]; recusas: string[] } {
  const aceitos: T[] = [];
  const recusas: string[] = [];
  for (const f of escolhidos) {
    if (!especieDoAnexo({ nome: f.name, tipo: f.type })) recusas.push(`"${f.name}" não é foto nem vídeo.`);
    else if (!f.size) recusas.push(`"${f.name}" está vazio.`);
    else if (f.size > LIMITE_POR_ARQUIVO) recusas.push(`"${f.name}" tem ${tamanhoBR(f.size)} e o limite é 50 MB por arquivo. Grave um vídeo mais curto ou reduza a qualidade.`);
    else if (jaTem + aceitos.length >= MAXIMO_DE_ANEXOS) recusas.push(`"${f.name}" ficou de fora: o limite é de ${MAXIMO_DE_ANEXOS} arquivos por compromisso.`);
    else aceitos.push(f);
  }
  return { aceitos, recusas };
}

/** A lista gravada no compromisso, só com o que está inteiro. */
export function lerAnexos(valor: unknown): AnexoDaAgenda[] {
  if (!Array.isArray(valor)) return [];
  const lista: AnexoDaAgenda[] = [];
  for (const item of valor as unknown[]) {
    if (!item || typeof item !== 'object') continue;
    const a = item as Record<string, unknown>;
    if (typeof a.arquivo !== 'string' || !a.arquivo.startsWith(PREFIXO_DOS_ANEXOS) || a.arquivo.includes('..')) continue;
    lista.push({
      arquivo: a.arquivo,
      nome: typeof a.nome === 'string' && a.nome ? a.nome : 'arquivo',
      tipo: typeof a.tipo === 'string' ? a.tipo : '',
      tamanho: typeof a.tamanho === 'number' ? a.tamanho : 0,
    });
  }
  return lista;
}
