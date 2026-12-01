// Os documentos da ata ou do contrato (L4c, 01/12/2026, PLANO_LICITACOES_CONTRATOS.md): as regras, todas puras (sem banco e sem tela).
// O documento é um arquivo (PDF assinado, nota de empenho, termo aditivo, garantia, ofício, comprovante de entrega…) com TIPO (lista fixa de sete), título, observação e, de forma opcional, a ligação
// com UM registro da própria ata: um empenho, uma entrega, um aditivo ou uma nota fiscal. Decisões do usuário em 01/12/2026: tipo de lista fixa; ligação opcional; e quem não tem a caixa "Ver valores"
// NÃO vê o documento que mostra valores em reais (os quatro primeiros tipos sempre; "ofício", "comprovante" e "outro" quando quem anexa marca "mostra valores"): o banco nem o entrega e a tela diz só
// "N documentos ocultos". As regras de gravação repetem as das funções do banco `licitacao_documento_gravar` (códigos LD010 a LD024 e LD031) e `licitacao_documento_cancelar` (LD040 e LD041): o banco não
// confia na tela, e a tela avisa antes de ir ao banco. O que a tela mostra pode estar velho; quem decide é o banco, que trava a ata e confere de verdade.
// Nada se apaga: o documento errado se cancela, com motivo, e o arquivo continua guardado. O ARQUIVO nunca se troca (anexa-se o novo e cancela-se o antigo): o histórico do documento fica inteiro.
import { dataBR } from './ContratosAtas';
import { nomeDoAditivo, type Aditivo } from './ContratosAditivos';
import { nomeDaNota, type Nota } from './ContratosNotas';
import type { Empenho } from './ContratosItens';
import { nomeSeguroDeArquivo } from './FormatosArquivo';

const t = (v: unknown): string => (v === null || v === undefined ? '' : String(v));
const semAcento = (s: unknown): string => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// ── os tipos ──
export type TipoDeDocumento = 'ata_contrato' | 'nota_empenho' | 'termo_aditivo' | 'garantia' | 'oficio' | 'comprovante_entrega' | 'outro';
export type DefinicaoDoTipoDeDocumento = {
  id: TipoDeDocumento; rotulo: string;
  /** Os quatro primeiros sempre trazem valor em reais: nascem escondidos de quem não vê valores e a marca não se desliga (o banco repete a regra). */
  sempreComValor: boolean;
  ajuda: string;
};
export const TIPOS_DE_DOCUMENTO: DefinicaoDoTipoDeDocumento[] = [
  { id: 'ata_contrato', rotulo: 'Ata ou contrato assinado', sempreComValor: true, ajuda: 'O PDF da ata ou do contrato com as assinaturas. É o documento mais importante da ata.' },
  { id: 'nota_empenho', rotulo: 'Nota de empenho (NE)', sempreComValor: true, ajuda: 'A nota de empenho que o órgão mandou.' },
  { id: 'termo_aditivo', rotulo: 'Termo aditivo', sempreComValor: true, ajuda: 'O termo aditivo assinado (de prazo ou de quantidade).' },
  { id: 'garantia', rotulo: 'Garantia contratual', sempreComValor: true, ajuda: 'A apólice do seguro-garantia, a carta de fiança ou o comprovante da caução.' },
  { id: 'oficio', rotulo: 'Ofício ou autorização', sempreComValor: false, ajuda: 'Ofício, autorização ou resposta do órgão.' },
  { id: 'comprovante_entrega', rotulo: 'Comprovante de entrega ou recebimento', sempreComValor: false, ajuda: 'O canhoto, o termo de recebimento ou o aceite do órgão.' },
  { id: 'outro', rotulo: 'Outro', sempreComValor: false, ajuda: 'Qualquer outro documento desta ata ou deste contrato.' },
];
export const definicaoDoTipo = (tipo: string | null | undefined): DefinicaoDoTipoDeDocumento | undefined => TIPOS_DE_DOCUMENTO.find(x => x.id === tipo);
export const rotuloDoTipoDeDocumento = (tipo: string | null | undefined): string => definicaoDoTipo(tipo)?.rotulo ?? '—';
export const tipoTrazValor = (tipo: string | null | undefined): boolean => definicaoDoTipo(tipo)?.sempreComValor === true;
/** Os tipos que a pessoa pode anexar: quem não vê valores fica só com os três que não trazem valor (o banco recusa o resto, LD031). */
export const tiposParaAnexar = (veValores: boolean): DefinicaoDoTipoDeDocumento[] => (veValores ? TIPOS_DE_DOCUMENTO : TIPOS_DE_DOCUMENTO.filter(x => !x.sempreComValor));

export type SituacaoDoDocumento = 'ativo' | 'cancelado';
export type EntradaDoHistoricoDoDocumento = { em: string; por: string; acao: 'anexado' | 'editado' | 'cancelado'; campos?: string[]; motivo?: string; texto?: string };
export type DocumentoDaAta = {
  id: string; instrumento_id: string;
  tipo: TipoDeDocumento; titulo: string; observacao: string | null;
  /** "Mostra valores em reais": só quem tem a caixa "Ver valores" lê o documento (o banco o esconde dos outros). */
  mostra_valores: boolean;
  /** A ligação opcional: no máximo UMA destas quatro, sempre da mesma ata. */
  empenho_id: string | null; entrega_id: string | null; aditivo_id: string | null; nota_id: string | null;
  /** "privado:licitacoes/…": o arquivo mora no bucket privado e se abre pelo `LinkDeArquivo` / `abrirArquivo`. O nome é o que a pessoa enviou. */
  arquivo: string; arquivo_nome: string;
  situacao: SituacaoDoDocumento; motivo_cancelamento: string | null; cancelado_em: string | null; cancelado_por_nome: string | null;
  historico: EntradaDoHistoricoDoDocumento[] | null;
  criado_por_nome: string | null; criado_em: string; atualizado_por_nome: string | null; atualizado_em: string;
};
/** O que a pessoa precisa ver depois que o banco gravou (outro documento ativo do tipo "ata ou contrato assinado"): avisa e não impede. */
export type AvisoDoDocumento = { codigo: string; texto: string };

// ── a ligação com um registro da ata ──
export type TipoDeLigacao = 'empenho' | 'entrega' | 'aditivo' | 'nota';
export const GRUPO_DA_LIGACAO: Record<TipoDeLigacao, string> = { empenho: 'Empenhos', entrega: 'Entregas', aditivo: 'Aditivos', nota: 'Notas fiscais' };
/** O que a ata tem para um documento apontar: só o que a tela já leu. */
export type RegistrosDaAta = {
  empenhos: Pick<Empenho, 'id' | 'numero_ne' | 'situacao' | 'entregas'>[];
  aditivos: Pick<Aditivo, 'id' | 'numero' | 'identificacao' | 'situacao'>[];
  notas: Pick<Nota, 'id' | 'numero' | 'serie' | 'situacao'>[];
};
export type OpcaoDeLigacao = { valor: string; rotulo: string; grupo: string; tipo: TipoDeLigacao; ativo: boolean };

/** A ligação como o campo da tela a guarda: "tipo:id" (vazio = sem ligação). */
export const valorDaLigacao = (tipo: TipoDeLigacao, id: string): string => `${tipo}:${id}`;
export function lerLigacao(valor: string): { tipo: TipoDeLigacao; id: string } | null {
  const i = valor.indexOf(':');
  if (i <= 0) return null;
  const tipo = valor.slice(0, i);
  const id = valor.slice(i + 1).trim();
  return (tipo === 'empenho' || tipo === 'entrega' || tipo === 'aditivo' || tipo === 'nota') && id ? { tipo, id } : null;
}
/** A ligação que o documento tem hoje, no formato do campo ("empenho:<id>"); vazio se não tem. */
export function ligacaoDoDocumento(d: Pick<DocumentoDaAta, 'empenho_id' | 'entrega_id' | 'aditivo_id' | 'nota_id'>): string {
  if (d.empenho_id) return valorDaLigacao('empenho', d.empenho_id);
  if (d.entrega_id) return valorDaLigacao('entrega', d.entrega_id);
  if (d.aditivo_id) return valorDaLigacao('aditivo', d.aditivo_id);
  if (d.nota_id) return valorDaLigacao('nota', d.nota_id);
  return '';
}

/** Todas as opções de ligação que a ata tem (ativas ou não), na ordem: empenhos, entregas, aditivos e notas. `ativo` falso = cancelado: só se oferece quando é a ligação que o documento já tem. */
export function todasAsLigacoes(r: RegistrosDaAta): OpcaoDeLigacao[] {
  const lista: OpcaoDeLigacao[] = [];
  for (const e of r.empenhos) lista.push({ valor: valorDaLigacao('empenho', e.id), rotulo: `Empenho ${e.numero_ne}`, grupo: GRUPO_DA_LIGACAO.empenho, tipo: 'empenho', ativo: e.situacao === 'ativo' });
  for (const e of r.empenhos) {
    for (const g of [...(e.entregas || [])].sort((a, b) => a.numero - b.numero)) {
      lista.push({ valor: valorDaLigacao('entrega', g.id), rotulo: `Entrega ${g.numero} · ${dataBR(g.data_entrega)} (empenho ${e.numero_ne})`, grupo: GRUPO_DA_LIGACAO.entrega, tipo: 'entrega', ativo: g.situacao === 'ativa' });
    }
  }
  for (const a of [...r.aditivos].sort((x, y) => x.numero - y.numero)) lista.push({ valor: valorDaLigacao('aditivo', a.id), rotulo: nomeDoAditivo(a), grupo: GRUPO_DA_LIGACAO.aditivo, tipo: 'aditivo', ativo: a.situacao === 'ativo' });
  for (const n of r.notas) lista.push({ valor: valorDaLigacao('nota', n.id), rotulo: nomeDaNota(n), grupo: GRUPO_DA_LIGACAO.nota, tipo: 'nota', ativo: n.situacao === 'ativa' });
  return lista;
}
/**
 * O que o campo "Ligado a" oferece: tudo o que está ativo e, se o documento já tinha uma ligação, essa mesma (mesmo cancelada, ou até sumida da leitura: o campo não pode esconder a ligação que existe).
 */
export function opcoesDeLigacao(r: RegistrosDaAta, atual: string): OpcaoDeLigacao[] {
  const todas = todasAsLigacoes(r);
  const lista = todas.filter(o => o.ativo || o.valor === atual);
  if (atual && !lista.some(o => o.valor === atual)) {
    const l = lerLigacao(atual);
    if (l) lista.push({ valor: atual, rotulo: 'Registro que não está mais na lista', grupo: GRUPO_DA_LIGACAO[l.tipo], tipo: l.tipo, ativo: false });
  }
  return lista;
}
/** Como a tela diz a ligação do documento ("Empenho 2026NE000001", "Entrega 2 · 12/11/2026 (empenho …)", "Nota 1234"): vazio se o documento não está ligado a nada; cancelado ganha o sufixo. */
export function rotuloDaLigacao(d: Pick<DocumentoDaAta, 'empenho_id' | 'entrega_id' | 'aditivo_id' | 'nota_id'>, r: RegistrosDaAta): string {
  const valor = ligacaoDoDocumento(d);
  if (!valor) return '';
  const o = todasAsLigacoes(r).find(x => x.valor === valor);
  if (!o) return 'Registro que não está mais na lista';
  return o.ativo ? o.rotulo : `${o.rotulo} (cancelado)`;
}

// ── o documento, em lista ──
/** O documento mais novo primeiro (o dia em que foi anexado e, no mesmo instante, a ordem fixa pelo código). */
export const ordenarDocumentos = (lista: DocumentoDaAta[]): DocumentoDaAta[] => [...lista].sort((a, b) =>
  (a.criado_em < b.criado_em ? 1 : a.criado_em > b.criado_em ? -1 : 0) || (a.id < b.id ? -1 : 1));
export const documentosAtivos = (lista: Pick<DocumentoDaAta, 'situacao'>[]): number => lista.filter(d => d.situacao === 'ativo').length;

export type ResumoDosDocumentos = {
  total: number; ativos: number; cancelados: number;
  /** Quantos documentos "Ata ou contrato assinado" ativos a pessoa vê. */
  atasAtivas: number;
  /** Os que a pessoa não vê (mostram valores e ela não tem a caixa "Ver valores"): só o número. */
  ocultos: number;
  /** `anexada` = há; `falta` = não há e nenhum documento escondido pode ser ela; `incerta` = a pessoa não vê os documentos que mostram valores e há algum escondido: pode estar entre eles. */
  ataAssinada: 'anexada' | 'falta' | 'incerta';
  /** O documento ativo anexado mais recentemente; `null` se não há. */
  ultimo: DocumentoDaAta | null;
};
export function resumoDosDocumentos(docs: DocumentoDaAta[], ocultos: number): ResumoDosDocumentos {
  const ativos = docs.filter(d => d.situacao === 'ativo');
  const atasAtivas = ativos.filter(d => d.tipo === 'ata_contrato').length;
  const escondidos = Math.max(0, Math.floor(Number(ocultos) || 0));
  return {
    total: docs.length, ativos: ativos.length, cancelados: docs.length - ativos.length, atasAtivas, ocultos: escondidos,
    ataAssinada: atasAtivas > 0 ? 'anexada' : escondidos > 0 ? 'incerta' : 'falta',
    ultimo: ordenarDocumentos(ativos)[0] ?? null,
  };
}
/** "3 documentos · ata ou contrato assinado anexado" (e "+ 2 ocultos" para quem não vê todos): a linha do alto da página. */
export function textoDoResumoDeDocumentos(r: ResumoDosDocumentos): string {
  if (r.ativos <= 0 && r.ocultos <= 0) return 'Nenhum documento anexado';
  const partes: string[] = [];
  partes.push(r.ativos > 0 ? `${r.ativos} ${r.ativos === 1 ? 'documento' : 'documentos'}` : 'nenhum documento visível');
  if (r.ocultos > 0) partes.push(r.ocultos === 1 ? '1 oculto (mostra valores)' : `${r.ocultos} ocultos (mostram valores)`);
  if (r.ataAssinada === 'anexada') partes.push('ata ou contrato assinado anexado');
  else if (r.ataAssinada === 'falta') partes.push('falta anexar a ata ou o contrato assinado');
  return partes.join(' · ');
}

// ── os filtros e a busca da lista ──
export type MostrarDocumentos = 'ativos' | 'cancelados' | 'todos';
export function passaNoFiltroDeDocumentos(d: Pick<DocumentoDaAta, 'situacao' | 'tipo'>, mostrar: MostrarDocumentos, tipo: 'todos' | TipoDeDocumento): boolean {
  if (mostrar !== 'todos' && (mostrar === 'ativos' ? d.situacao !== 'ativo' : d.situacao !== 'cancelado')) return false;
  return tipo === 'todos' || d.tipo === tipo;
}
/** Procura no título, no tipo, no nome do arquivo, na observação, na ligação, em quem anexou e no dia; sem acento nem maiúscula, todas as palavras têm de aparecer. */
export function documentoCombinaComABusca(d: DocumentoDaAta, busca: string, r: RegistrosDaAta): boolean {
  const termos = semAcento(busca).split(/\s+/).filter(Boolean);
  if (!termos.length) return true;
  const texto = semAcento([d.titulo, rotuloDoTipoDeDocumento(d.tipo), d.arquivo_nome, d.observacao, rotuloDaLigacao(d, r), d.criado_por_nome, d.criado_em ? dataBR(d.criado_em.slice(0, 10)) : ''].filter(Boolean).join(' '));
  return termos.every(x => texto.includes(x));
}

// ── o documento (o formulário) ──
/** Tudo como a tela digita; `payloadDoDocumento` converte. O arquivo mora na janela (o `File` não cabe aqui). */
export type FormDocumento = { tipo: '' | TipoDeDocumento; titulo: string; observacao: string; mostra_valores: boolean; ligacao: string };
/** O documento novo: sem tipo (a pessoa escolhe), sem a marca "mostra valores" (quem anexa a marca quando vale) e, se o botão já sabia o registro, com a ligação pronta. */
export const formDoNovoDocumento = (ligacaoInicial = ''): FormDocumento => ({ tipo: '', titulo: '', observacao: '', mostra_valores: false, ligacao: ligacaoInicial });
export const formDoDocumento = (d: DocumentoDaAta): FormDocumento => ({ tipo: d.tipo, titulo: t(d.titulo), observacao: t(d.observacao), mostra_valores: d.mostra_valores, ligacao: ligacaoDoDocumento(d) });
export const formDoDocumentoMudou = (a: FormDocumento, b: FormDocumento): boolean => JSON.stringify(a) !== JSON.stringify(b);
/** O documento mostra valores de verdade? Os quatro primeiros tipos sempre; os outros, só se quem anexa marcou (e quem não vê valores nunca marca: o banco recusa, LD031). */
export function mostraValoresDeFato(f: Pick<FormDocumento, 'tipo' | 'mostra_valores'>, veValores: boolean): boolean {
  if (tipoTrazValor(f.tipo)) return true;
  return veValores ? f.mostra_valores : false;
}

export type ContextoDoDocumento = {
  /** O documento que está sendo corrigido; `null` = documento novo. */
  original: DocumentoDaAta | null;
  veValores: boolean;
  registros: RegistrosDaAta;
  /** O arquivo escolhido (documento novo): sem ele não se anexa. Na correção o arquivo não muda. */
  arquivo: { name: string; size: number } | null;
};

/**
 * O que impede de gravar o documento (a primeira coisa, em português); vazio = pode ir ao banco. Espelha, na mesma ordem, LD012, LD010, LD011, LD013, LD031, LD024, LD014, LD020 a LD022.
 * Na correção só a ligação que MUDOU precisa estar ativa (a que o documento já tinha pode continuar mesmo cancelada).
 */
export function erroDoDocumento(f: FormDocumento, ctx: ContextoDoDocumento): string {
  if (!f.tipo || !definicaoDoTipo(f.tipo)) return 'Escolha o tipo do documento.';
  const titulo = f.titulo.trim();
  if (!titulo) return 'Dê um título ao documento.';
  if (titulo.length > 120) return 'O título do documento aceita até 120 letras.';
  if (f.observacao.trim().length > 2000) return 'A observação aceita até 2.000 letras.';
  // quem não vê valores só anexa os tipos que não trazem valor (a marca "mostra valores" nem aparece para ela: o banco recusa o resto, LD031)
  if (!ctx.veValores && tipoTrazValor(f.tipo)) {
    return 'Este documento mostra valores em reais: só quem tem a caixa "Ver valores" o anexa ou o altera. Você pode anexar ofício, comprovante e outros documentos que não mostram valores.';
  }
  if (!ctx.original) {
    if (!ctx.arquivo) return 'Anexe o arquivo do documento.';
    const falta = erroDoArquivoDoDocumento(ctx.arquivo);
    if (falta) return falta;
  }
  const ligacao = f.ligacao.trim();
  if (ligacao) {
    if (!lerLigacao(ligacao)) return 'Escolha o registro a que o documento se liga (empenho, entrega, aditivo ou nota), ou deixe sem ligação.';
    const o = todasAsLigacoes(ctx.registros).find(x => x.valor === ligacao);
    const mudouALigacao = ligacao !== (ctx.original ? ligacaoDoDocumento(ctx.original) : '');
    if (!o) return mudouALigacao ? 'Não achei este registro (talvez a lista esteja antiga). Releia e faça de novo.' : '';
    if (!o.ativo && mudouALigacao) return `O registro "${o.rotulo}" está cancelado: escolha outro ou deixe o documento sem ligação.`;
  }
  return '';
}

/** Há outro documento ativo do tipo "Ata ou contrato assinado" nesta ata? (a tela avisa antes de gravar; o banco registra e avisa de novo, nunca impede). */
export function haOutraAtaAtiva(docs: Pick<DocumentoDaAta, 'id' | 'tipo' | 'situacao' | 'titulo'>[], idAtual: string | null): Pick<DocumentoDaAta, 'id' | 'tipo' | 'situacao' | 'titulo'> | null {
  return docs.find(d => d.tipo === 'ata_contrato' && d.situacao === 'ativo' && d.id !== idAtual) ?? null;
}

// ── o arquivo do documento ──
export const LIMITE_DO_ARQUIVO_DO_DOCUMENTO_MB = 20;
/** O que o seletor de arquivo aceita: PDF, imagem, Word e Excel (escolha do usuário em 01/12/2026). O armazenamento aceita mais; a tela é quem limita. */
export const EXTENSOES_DO_DOCUMENTO = ['pdf', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'doc', 'docx', 'xls', 'xlsx'];
export const ACEITA_DO_DOCUMENTO = EXTENSOES_DO_DOCUMENTO.map(e => `.${e}`).join(',');
/** O que impede de enviar o arquivo escolhido (o tipo, o tamanho e o tamanho do nome, que o banco guarda até 200 letras); vazio = pode. O limite de 20 MB é meu (o do armazenamento é 50). */
export function erroDoArquivoDoDocumento(arquivo: { name: string; size: number }): string {
  const ext = (/\.([a-z0-9]+)$/i.exec(arquivo.name)?.[1] ?? '').toLowerCase();
  if (!EXTENSOES_DO_DOCUMENTO.includes(ext)) return `O arquivo "${arquivo.name}" não é de um tipo aceito. Anexe um PDF, uma imagem (PNG, JPG, WEBP ou GIF), um documento do Word (DOC ou DOCX) ou uma planilha do Excel (XLS ou XLSX).`;
  if (!(arquivo.size > 0)) return `O arquivo "${arquivo.name}" está vazio.`;
  if (arquivo.size > LIMITE_DO_ARQUIVO_DO_DOCUMENTO_MB * 1024 * 1024) return `O arquivo tem mais de ${LIMITE_DO_ARQUIVO_DO_DOCUMENTO_MB} MB. Reduza o arquivo.`;
  if (arquivo.name.length > 200) return 'O nome do arquivo aceita até 200 letras.';
  return '';
}
/**
 * Onde o arquivo do documento é guardado: na pasta DESTA ata (o banco só aceita o caminho que começa por ela e recusa o resto, LD023). `agora` entra no nome para dois arquivos de mesmo nome nunca se
 * pisarem (o envio não sobrescreve), e o nome seguro tira acento e símbolo, que o armazenamento recusa; o nome que a pessoa deu é guardado à parte (`arquivo_nome`).
 */
export function caminhoDoArquivoDoDocumento(licitacaoId: string, instrumentoId: string, nomeOriginal: string, agora: number): string {
  return `licitacoes/${licitacaoId}/instrumentos/${instrumentoId}/documentos/${agora}_${nomeSeguroDeArquivo(nomeOriginal)}`;
}
/** O título que a tela sugere quando a pessoa escolhe o arquivo e ainda não escreveu nenhum: o nome do arquivo, sem a extensão e com os traços trocados por espaço. */
export function tituloSugeridoDoArquivo(nome: string): string {
  const semExtensao = nome.replace(/\.[a-z0-9]+$/i, '');
  return semExtensao.replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
}

/** O que o documento enviado devolve para a gravação: o valor guardado ("privado:…") e o nome que a pessoa deu ao arquivo. */
export type ArquivoEnviado = { valor: string; nome: string };

/**
 * O documento como a função do banco o recebe. Documento NOVO leva tudo (e o arquivo já enviado); na CORREÇÃO vai só o que mudou (o banco só mexe no que vem na chave) e o arquivo nunca vai:
 * o banco recusa a troca (LD026). A ligação vai sempre em par (tipo e código); tirar a ligação é mandar os dois vazios.
 */
export function payloadDoDocumento(f: FormDocumento, ctx: { original: DocumentoDaAta | null; veValores: boolean; instrumentoId: string; arquivo?: ArquivoEnviado }): Record<string, unknown> {
  const p: Record<string, unknown> = {};
  const antes = ctx.original ? formDoDocumento(ctx.original) : null;
  const mostra = mostraValoresDeFato(f, ctx.veValores);
  const ligacao = lerLigacao(f.ligacao.trim());
  if (!antes) {
    p.instrumento_id = ctx.instrumentoId;
    p.tipo = f.tipo; p.titulo = f.titulo.trim(); p.observacao = f.observacao.trim(); p.mostra_valores = mostra;
    p.ligacao_tipo = ligacao ? ligacao.tipo : ''; p.ligacao_id = ligacao ? ligacao.id : '';
    if (ctx.arquivo) { p.arquivo = ctx.arquivo.valor; p.arquivo_nome = ctx.arquivo.nome; }
    return p;
  }
  if (f.tipo !== antes.tipo) p.tipo = f.tipo;
  if (f.titulo.trim() !== antes.titulo.trim()) p.titulo = f.titulo.trim();
  if (f.observacao.trim() !== antes.observacao.trim()) p.observacao = f.observacao.trim();
  if (mostra !== (ctx.original as DocumentoDaAta).mostra_valores) p.mostra_valores = mostra;
  if (f.ligacao.trim() !== antes.ligacao) { p.ligacao_tipo = ligacao ? ligacao.tipo : ''; p.ligacao_id = ligacao ? ligacao.id : ''; }
  return p;
}

// ── cancelar e ler de novo ──
/** O motivo do cancelamento: 5 letras ou mais (LD040). */
export const erroDoMotivoDoCancelamentoDoDocumento = (motivo: string): string => (motivo.trim().length < 5 ? 'Diga o motivo do cancelamento (5 letras ou mais).' : '');
/** Por que o documento não se cancela agora (a mesma conta do banco, LD041, para o botão dizer o porquê antes do clique); vazio = pode ir ao banco, que confere de novo. */
export const motivoQueNaoCancelaODocumento = (d: Pick<DocumentoDaAta, 'situacao'>): string => (d.situacao === 'cancelado' ? 'Este documento já está cancelado.' : '');
/**
 * O que fazer com a tela quando o banco recusa: `atualizar` = a tela estava velha (o empenho, a entrega, o aditivo ou a nota a que o documento se liga mudou ou foi cancelado) mas o que foi digitado vale,
 * então a janela fica aberta e a página é lida de novo; `fechar` = o documento em si mudou (ou sumiu, ou foi cancelado) e a janela tem de fechar para ler de novo; vazio = o erro é do que foi digitado.
 */
export function modoDeReleituraDoDocumento(codigo: string | undefined, reler: boolean | undefined): '' | 'atualizar' | 'fechar' {
  if (codigo && ['LD021', 'LD022'].includes(codigo)) return 'atualizar';
  return reler ? 'fechar' : '';
}

/** A frase de uma entrada do histórico do próprio documento (o banco já a escreve em `texto`; as outras são reserva). */
export function textoDaEntradaDoDocumento(h: EntradaDoHistoricoDoDocumento): string {
  if (h.texto) return h.texto;
  if (h.acao === 'anexado') return 'anexou o documento';
  if (h.acao === 'cancelado') return `cancelou o documento (${h.motivo || 'sem motivo informado'})`;
  return `editou o documento: ${(h.campos || []).join(', ') || 'dados'}`;
}
