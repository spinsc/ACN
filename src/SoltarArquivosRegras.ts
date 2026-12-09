// ─────────────────────────────────────────────────────────────────────────────
// SOLTAR ARQUIVOS — as regras (puras, sem tela) de qual campo de anexo recebe cada arquivo arrastado
// (pedido do usuário em 09/12/2026: "em todos os lugares que se pode anexar arquivos, disponibilize a opção de arrastar").
//
// O sistema tem ~70 campos de anexo (`<input type="file">`), cada um com a sua validação de tipo e de tamanho. Em vez de
// refazer um a um, a peça `SoltarArquivos.ts` faz o arrastar valer para TODOS: o arquivo solto entra no campo exatamente como se
// tivesse sido escolhido pelo seletor, então a validação, o envio e as mensagens de cada tela continuam sendo os da própria tela.
// Aqui ficam só as contas: o que o campo aceita (`accept`), para qual campo vai cada arquivo quando há mais de um no mesmo bloco
// e o que fica de fora (com o motivo em português).
// ─────────────────────────────────────────────────────────────────────────────

export interface ArquivoSolto { name: string; type: string; size: number }

export interface CampoDeArquivo {
  /** o `accept` do campo, como está na tela (vazio = aceita tudo) */
  accept: string;
  /** o campo aceita vários arquivos (`multiple`) */
  multiple: boolean;
  /** o campo está desligado (enviando, por exemplo) */
  desligado: boolean;
  /** o campo foi marcado como o principal do bloco (`data-soltar="principal"`) */
  principal?: boolean;
}

export interface Recusado { arquivo: string; motivo: string }
export interface Distribuicao {
  /** para cada campo (pela posição na lista recebida), os arquivos que ele recebe */
  entregas: { campo: number; arquivos: number[] }[];
  recusados: Recusado[];
}

/** O `accept` em pedaços ("image/*,.pdf" → ["image/*", ".pdf"]), em minúsculas e sem vazios. */
export function pedacosDoAccept(accept: string): string[] {
  return String(accept || '').split(',').map(p => p.trim().toLowerCase()).filter(Boolean);
}

/** O arquivo cabe no `accept`? Vazio aceita tudo. Compara por extensão, por tipo exato e por tipo curinga (image/*). */
export function arquivoCabe(arquivo: ArquivoSolto, accept: string): boolean {
  const pedacos = pedacosDoAccept(accept);
  if (!pedacos.length) return true;
  const nome = String(arquivo.name || '').toLowerCase();
  const tipo = String(arquivo.type || '').toLowerCase();
  return pedacos.some(p => {
    if (p.startsWith('.')) return nome.endsWith(p);
    if (p.endsWith('/*')) return tipo.startsWith(p.slice(0, -1));
    return tipo === p;
  });
}

/** Pasta solta no lugar de arquivo: o navegador entrega um "arquivo" de tamanho zero, sem tipo e sem extensão. */
export function pareceUmaPasta(arquivo: ArquivoSolto): boolean {
  const nome = String(arquivo.name || '');
  return arquivo.size === 0 && !arquivo.type && !/\.[^./\\]+$/.test(nome);
}

/** "Este campo aceita: PDF, imagem" — para a mensagem de recusa. */
export function descricaoDoAccept(accept: string): string {
  const nomes = pedacosDoAccept(accept).map(p => {
    if (p === 'image/*') return 'imagem';
    if (p === 'video/*') return 'vídeo';
    if (p === 'audio/*') return 'áudio';
    if (p === 'application/pdf') return 'PDF';
    if (p.startsWith('.')) return p.slice(1).toUpperCase();
    return p;
  });
  return Array.from(new Set(nomes)).join(', ');
}

/**
 * Reparte os arquivos soltos entre os campos de um mesmo bloco da tela.
 * - Campo desligado não recebe (e, se é o único, tudo é recusado com o motivo).
 * - Com mais de um campo no bloco, só valem os que têm `accept`; o que aceita qualquer arquivo recebe apenas quando é o único do bloco.
 * - Cada arquivo vai para o campo que o aceita.
 * - Dois campos com o mesmo `accept` no mesmo bloco são ambíguos: só vale o marcado como principal; sem marca, nenhum dos dois recebe.
 * - Campo sem `multiple` recebe só um arquivo; os outros são recusados.
 */
export function distribuir(arquivos: ArquivoSolto[], campos: CampoDeArquivo[]): Distribuicao {
  const recusados: Recusado[] = [];
  const entregas = new Map<number, number[]>();
  // Com mais de um campo por perto, o que aceita QUALQUER arquivo fica de fora: o arquivo solto num ponto qualquer do bloco não pode ir parar num
  // campo de outra parte da tela. Quem quer esse campo solta em cima dele (aí ele é o único do bloco e vale). Decisão minha em 09/12/2026.
  const varios = campos.length > 1;
  const ativos = campos.map((c, i) => ({ c, i })).filter(x => !x.c.desligado && !(varios && !x.c.principal && !pedacosDoAccept(x.c.accept).length));
  if (!ativos.length) {
    const ocupado = campos.some(c => c.desligado);
    return { entregas: [], recusados: arquivos.map(a => ({ arquivo: a.name, motivo: ocupado && !varios ? 'o campo de anexo está ocupado agora; aguarde o envio terminar' : 'há mais de um campo de anexo aqui; solte o arquivo em cima do campo certo' })) };
  }
  // ambiguidade: mesmo accept em mais de um campo, sem principal
  const porAccept = new Map<string, { c: CampoDeArquivo; i: number }[]>();
  for (const x of ativos) {
    const chave = pedacosDoAccept(x.c.accept).sort().join(',');
    porAccept.set(chave, [...(porAccept.get(chave) || []), x]);
  }
  const validos: { c: CampoDeArquivo; i: number }[] = [];
  for (const grupo of porAccept.values()) {
    if (grupo.length === 1) validos.push(grupo[0]);
    else { const p = grupo.find(g => g.c.principal); if (p) validos.push(p); }
  }
  if (!validos.length) {
    return { entregas: [], recusados: arquivos.map(a => ({ arquivo: a.name, motivo: 'há mais de um campo de anexo aqui; solte o arquivo em cima do campo certo' })) };
  }
  // o mais específico primeiro: quem tem accept vem antes de quem aceita tudo
  validos.sort((a, b) => (pedacosDoAccept(a.c.accept).length ? 0 : 1) - (pedacosDoAccept(b.c.accept).length ? 0 : 1) || a.i - b.i);
  arquivos.forEach((a, n) => {
    if (pareceUmaPasta(a)) { recusados.push({ arquivo: a.name, motivo: 'pasta não pode ser anexada; solte os arquivos de dentro dela' }); return; }
    const destino = validos.find(v => arquivoCabe(a, v.c.accept));
    if (!destino) {
      if (varios) { recusados.push({ arquivo: a.name, motivo: 'aqui não há campo para esse tipo de arquivo; solte-o em cima do campo certo' }); return; }
      const aceitos = validos.map(v => descricaoDoAccept(v.c.accept)).filter(Boolean).join(' ou ');
      recusados.push({ arquivo: a.name, motivo: aceitos ? `este campo aceita só ${aceitos}` : 'este campo não aceita esse tipo de arquivo' });
      return;
    }
    const ja = entregas.get(destino.i) || [];
    if (!destino.c.multiple && ja.length >= 1) { recusados.push({ arquivo: a.name, motivo: 'este campo recebe um arquivo só' }); return; }
    entregas.set(destino.i, [...ja, n]);
  });
  return { entregas: [...entregas.entries()].map(([campo, arqs]) => ({ campo, arquivos: arqs })), recusados };
}

/** A frase única que resume o que foi recusado (para o aviso vermelho). */
export function fraseDosRecusados(recusados: Recusado[]): string {
  if (!recusados.length) return '';
  const nomes = recusados.map(r => r.arquivo);
  const lista = nomes.length > 3 ? `${nomes.slice(0, 3).join(', ')} e mais ${nomes.length - 3}` : nomes.join(', ');
  const motivos = Array.from(new Set(recusados.map(r => r.motivo)));
  return `Não foi possível anexar ${lista}: ${motivos.join('; ')}.`;
}
