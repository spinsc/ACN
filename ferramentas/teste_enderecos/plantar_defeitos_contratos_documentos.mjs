// Prova que o teste das regras dos documentos das atas e contratos (`teste_contratos_documentos_regras.mjs`) não é de enfeite: planta, UM DE CADA VEZ, defeitos de propósito numa CÓPIA de
// src/ContratosDocumentos.ts e confere que o teste FALHA em cada um. A cópia fica em saida/copias_contratos/, nunca em src/: nada do código de verdade é tocado.
// Defeito que passa = teste fraco: reforce o teste, não apague o defeito.
// Como rodar: node plantar_defeitos_contratos_documentos.mjs   (não precisa de servidor nem de navegador; um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ORIGINAL = path.resolve(AQUI, '../../src/ContratosDocumentos.ts');
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const fonte = fs.readFileSync(ORIGINAL, 'utf8').replace(/\r\n/g, '\n');

// id, o que o defeito faz (em português de processo), o trecho que precisa aparecer UMA vez e o que entra no lugar
const DEFEITOS = [
  // ── os tipos ──
  ['da', 'a nota de empenho deixa de trazer valor', "rotulo: 'Nota de empenho (NE)', sempreComValor: true", "rotulo: 'Nota de empenho (NE)', sempreComValor: false"],
  ['db', 'a garantia deixa de trazer valor', "rotulo: 'Garantia contratual', sempreComValor: true", "rotulo: 'Garantia contratual', sempreComValor: false"],
  ['dc', 'o ofício passa a trazer valor sempre', "rotulo: 'Ofício ou autorização', sempreComValor: false", "rotulo: 'Ofício ou autorização', sempreComValor: true"],
  ['dd', 'o tipo "outro" passa a trazer valor sempre', "rotulo: 'Outro', sempreComValor: false", "rotulo: 'Outro', sempreComValor: true"],
  ['de', 'o tipo desconhecido deixa de virar "—"', "?.rotulo ?? '—'", "?.rotulo ?? ''"],
  ['df', 'quem não vê valores passa a poder anexar os sete tipos', '(veValores ? TIPOS_DE_DOCUMENTO : TIPOS_DE_DOCUMENTO.filter(x => !x.sempreComValor))', 'TIPOS_DE_DOCUMENTO'],
  ['dg', 'quem vê valores perde o primeiro tipo', '(veValores ? TIPOS_DE_DOCUMENTO : TIPOS_DE_DOCUMENTO.filter', '(veValores ? TIPOS_DE_DOCUMENTO.slice(1) : TIPOS_DE_DOCUMENTO.filter'],
  ['dh', 'o nome do primeiro tipo muda', "rotulo: 'Ata ou contrato assinado', sempreComValor: true", "rotulo: 'Ata ou contrato', sempreComValor: true"],
  ['di', 'a ordem dos tipos muda (o ofício passa a ser o primeiro)', "  { id: 'ata_contrato', rotulo: 'Ata ou contrato assinado'", "  { id: 'oficio', rotulo: 'Ofício ou autorização', sempreComValor: false, ajuda: 'Ofício, autorização ou resposta do órgão.' },\n  { id: 'ata_contrato', rotulo: 'Ata ou contrato assinado'"],
  // ── a ligação com um registro ──
  ['dj', 'a ligação sem código passa a valer', ") && id ? { tipo, id } : null;", ') ? { tipo, id } : null;'],
  ['dk', 'a ligação de um tipo desconhecido passa a valer', "(tipo === 'empenho' || tipo === 'entrega' || tipo === 'aditivo' || tipo === 'nota') && id", '(true) && id'],
  ['dm', 'a ligação com o empenho deixa de vir antes da entrega', "  if (d.empenho_id) return valorDaLigacao('empenho', d.empenho_id);\n  if (d.entrega_id) return valorDaLigacao('entrega', d.entrega_id);", "  if (d.entrega_id) return valorDaLigacao('entrega', d.entrega_id);\n  if (d.empenho_id) return valorDaLigacao('empenho', d.empenho_id);"],
  ['dn', 'a ligação com a nota deixa de ser lida', "  if (d.nota_id) return valorDaLigacao('nota', d.nota_id);\n", ''],
  ['do', 'a ligação com o aditivo deixa de ser lida', "  if (d.aditivo_id) return valorDaLigacao('aditivo', d.aditivo_id);\n", ''],
  ['dp', 'as entregas deixam de sair em ordem de número', 'for (const g of [...(e.entregas || [])].sort((a, b) => a.numero - b.numero)) {', 'for (const g of [...(e.entregas || [])]) {'],
  ['dq', 'ordenar as entregas passa a embaralhar a lista de origem', 'for (const g of [...(e.entregas || [])].sort(', 'for (const g of (e.entregas || []).sort('],
  ['dr', 'os aditivos deixam de sair em ordem de número', 'for (const a of [...r.aditivos].sort((x, y) => x.numero - y.numero))', 'for (const a of r.aditivos)'],
  ['ds', 'o empenho cancelado passa a valer como ativo', "ativo: e.situacao === 'ativo' }", 'ativo: true }'],
  ['dt', 'a entrega cancelada passa a valer como ativa', "ativo: g.situacao === 'ativa' }", 'ativo: true }'],
  ['du', 'o aditivo cancelado passa a valer como ativo', "ativo: a.situacao === 'ativo' }", 'ativo: true }'],
  ['dv', 'a nota cancelada passa a valer como ativa', "ativo: n.situacao === 'ativa' }", 'ativo: true }'],
  ['dw', 'o rótulo da entrega perde o empenho dela', ' (empenho ${e.numero_ne})`', '`'],
  ['dx', 'a lista de ligações deixa de oferecer o que está ativo', 'const lista = todas.filter(o => o.ativo || o.valor === atual);', 'const lista = todas.filter(o => o.valor === atual);'],
  ['dy', 'a ligação que já estava gravada some do campo quando está cancelada', 'const lista = todas.filter(o => o.ativo || o.valor === atual);', 'const lista = todas.filter(o => o.ativo);'],
  ['dz', 'a ligação com um registro que sumiu da leitura some do campo', 'if (atual && !lista.some(o => o.valor === atual)) {', 'if (false) {'],
  ['ea', 'o texto do registro que sumiu muda no campo', "if (l) lista.push({ valor: atual, rotulo: 'Registro que não está mais na lista'", "if (l) lista.push({ valor: atual, rotulo: 'Registro sumiu'"],
  ['eb', 'o texto do registro que sumiu deixa de aparecer na lista', "if (!o) return 'Registro que não está mais na lista';", "if (!o) return '';"],
  ['ec', 'o rótulo da ligação cancelada perde o sufixo', 'return o.ativo ? o.rotulo : `${o.rotulo} (cancelado)`;', 'return o.rotulo;'],
  ['ed', 'sem ligação o rótulo deixa de ser vazio', "if (!valor) return '';", "if (!valor) return '—';"],
  // ── os documentos juntos ──
  ['ee', 'os documentos passam do mais velho para o mais novo', '(a.criado_em < b.criado_em ? 1 : a.criado_em > b.criado_em ? -1 : 0)', '(a.criado_em < b.criado_em ? -1 : a.criado_em > b.criado_em ? 1 : 0)'],
  ['ef', 'o empate se resolve ao contrário', '|| (a.id < b.id ? -1 : 1));', '|| (a.id < b.id ? 1 : -1));'],
  ['eg', 'ordenar passa a embaralhar a lista de origem', 'export const ordenarDocumentos = (lista: DocumentoDaAta[]): DocumentoDaAta[] => [...lista].sort(', 'export const ordenarDocumentos = (lista: DocumentoDaAta[]): DocumentoDaAta[] => lista.sort('],
  ['eh', 'documentosAtivos passa a contar também os cancelados', "lista.filter(d => d.situacao === 'ativo').length", 'lista.length'],
  ['ei', 'a ata cancelada passa a valer como anexada', "const atasAtivas = ativos.filter(d => d.tipo === 'ata_contrato').length;", "const atasAtivas = docs.filter(d => d.tipo === 'ata_contrato').length;"],
  ['ej', 'sem ata à vista, mas com documentos ocultos, o resumo afirma que falta anexar', "ataAssinada: atasAtivas > 0 ? 'anexada' : escondidos > 0 ? 'incerta' : 'falta',", "ataAssinada: atasAtivas > 0 ? 'anexada' : 'falta',"],
  ['ek', 'com a ata à vista e documentos ocultos, o resumo passa a dizer "incerta"', "ataAssinada: atasAtivas > 0 ? 'anexada' : escondidos > 0 ? 'incerta' : 'falta',", "ataAssinada: escondidos > 0 ? 'incerta' : atasAtivas > 0 ? 'anexada' : 'falta',"],
  ['el', 'o número de ocultos aceita negativo', 'Math.max(0, Math.floor(Number(ocultos) || 0))', 'Math.floor(Number(ocultos) || 0)'],
  ['em', 'o número de ocultos aceita fração', 'Math.max(0, Math.floor(Number(ocultos) || 0))', 'Math.max(0, Number(ocultos) || 0)'],
  ['en', 'o último documento passa a ser o mais antigo', 'ultimo: ordenarDocumentos(ativos)[0] ?? null,', 'ultimo: ordenarDocumentos(ativos).reverse()[0] ?? null,'],
  ['eo', 'o último documento passa a poder ser um cancelado', 'ultimo: ordenarDocumentos(ativos)[0] ?? null,', 'ultimo: ordenarDocumentos(docs)[0] ?? null,'],
  ['ep', 'o total perde os cancelados', 'total: docs.length, ativos: ativos.length', 'total: ativos.length, ativos: ativos.length'],
  ['eq', 'a linha do alto some quando não há nada', "if (r.ativos <= 0 && r.ocultos <= 0) return 'Nenhum documento anexado';", "if (r.ativos <= 0 && r.ocultos <= 0) return '';"],
  ['er', 'a linha do alto perde o plural de documentos', "${r.ativos} ${r.ativos === 1 ? 'documento' : 'documentos'}", '${r.ativos} documentos'],
  ['es', 'a linha de quem só tem documentos ocultos muda', "'nenhum documento visível'", "'nenhum documento'"],
  ['et', 'a linha perde o singular de oculto', "r.ocultos === 1 ? '1 oculto (mostra valores)'", "r.ocultos === 1 ? '1 ocultos (mostra valores)'"],
  ['eu', 'a linha deixa de dizer que falta a ata', "else if (r.ataAssinada === 'falta') partes.push('falta anexar a ata ou o contrato assinado');", ''],
  ['ev', 'a linha deixa de dizer que a ata está anexada', "if (r.ataAssinada === 'anexada') partes.push('ata ou contrato assinado anexado');", "if (false) partes.push('ata ou contrato assinado anexado');"],
  // ── os filtros e a busca ──
  ['ew', '"Ativos" passa a deixar entrar o cancelado', "(mostrar === 'ativos' ? d.situacao !== 'ativo' : d.situacao !== 'cancelado')", "(mostrar === 'ativos' ? false : d.situacao !== 'cancelado')"],
  ['ex', '"Cancelados" passa a deixar entrar o ativo', "(mostrar === 'ativos' ? d.situacao !== 'ativo' : d.situacao !== 'cancelado')", "(mostrar === 'ativos' ? d.situacao !== 'ativo' : false)"],
  ['ey', 'o filtro por tipo deixa de valer', "return tipo === 'todos' || d.tipo === tipo;", 'return true;'],
  ['ez', 'a busca deixa de ignorar acento', 'const termos = semAcento(busca).split(', "const termos = String(busca ?? '').toLowerCase().split("],
  ['fa', 'a busca passa a aceitar o documento que tem QUALQUER das palavras', 'return termos.every(x => texto.includes(x));', 'return termos.some(x => texto.includes(x));'],
  ['fb', 'a busca deixa de olhar o nome do arquivo', 'd.arquivo_nome, d.observacao,', 'd.observacao,'],
  ['fc', 'a busca deixa de olhar o tipo', 'rotuloDoTipoDeDocumento(d.tipo), d.arquivo_nome', 'd.arquivo_nome'],
  ['fd', 'a busca deixa de olhar o registro ligado', 'rotuloDaLigacao(d, r), d.criado_por_nome', 'd.criado_por_nome'],
  ['fe', 'a busca deixa de olhar quem anexou', 'rotuloDaLigacao(d, r), d.criado_por_nome, d.criado_em', 'rotuloDaLigacao(d, r), d.criado_em'],
  ['ff', 'a busca deixa de olhar o dia', "d.criado_em ? dataBR(d.criado_em.slice(0, 10)) : ''", "''"],
  ['fg', 'a busca deixa de olhar o título', 'semAcento([d.titulo, rotuloDoTipoDeDocumento', 'semAcento([rotuloDoTipoDeDocumento'],
  ['fh', 'a busca em branco deixa de mostrar tudo', 'if (!termos.length) return true;', 'if (!termos.length) return false;'],
  // ── o formulário ──
  ['fi', 'o documento novo nasce com a marca "mostra valores" ligada', 'mostra_valores: false, ligacao: ligacaoInicial })', 'mostra_valores: true, ligacao: ligacaoInicial })'],
  ['fj', 'o documento novo nasce sem a ligação que o botão sabia', "mostra_valores: false, ligacao: ligacaoInicial })", "mostra_valores: false, ligacao: '' })"],
  ['fk', 'o formulário do documento perde a ligação gravada', 'mostra_valores: d.mostra_valores, ligacao: ligacaoDoDocumento(d) })', "mostra_valores: d.mostra_valores, ligacao: '' })"],
  ['fl', 'o formulário do documento perde a marca gravada', 'mostra_valores: d.mostra_valores, ligacao: ligacaoDoDocumento(d) })', 'mostra_valores: false, ligacao: ligacaoDoDocumento(d) })'],
  ['fm', 'o tipo que traz valor deixa de ligar a marca sozinho', 'if (tipoTrazValor(f.tipo)) return true;', 'if (false) return true;'],
  ['fn', 'quem não vê valores passa a poder marcar "mostra valores"', 'return veValores ? f.mostra_valores : false;', 'return f.mostra_valores;'],
  // ── o que impede de gravar ──
  ['fo', 'o tipo deixa de ser exigido', "if (!f.tipo || !definicaoDoTipo(f.tipo)) return 'Escolha o tipo do documento.';", "if (false) return 'Escolha o tipo do documento.';"],
  ['fp', 'um tipo desconhecido passa a valer', 'if (!f.tipo || !definicaoDoTipo(f.tipo))', 'if (!f.tipo)'],
  ['fq', 'o título deixa de ser exigido', "if (!titulo) return 'Dê um título ao documento.';", "if (false) return 'Dê um título ao documento.';"],
  ['fr', 'o título passa a valer até 121 letras', 'if (titulo.length > 120)', 'if (titulo.length > 121)'],
  ['fs', 'o título conta os espaços das pontas', 'const titulo = f.titulo.trim();', 'const titulo = f.titulo;'],
  ['ft', 'a observação passa a valer até 2.001 letras', 'if (f.observacao.trim().length > 2000)', 'if (f.observacao.trim().length > 2001)'],
  ['fu', 'quem não vê valores passa a anexar os tipos que trazem valor', 'if (!ctx.veValores && tipoTrazValor(f.tipo)) {', 'if (false) {'],
  ['fv', 'o documento novo deixa de exigir o arquivo', "if (!ctx.arquivo) return 'Anexe o arquivo do documento.';", "if (!ctx.arquivo) return '';"],
  ['fw', 'o arquivo escolhido deixa de ser conferido', 'if (falta) return falta;', "if (falta) return '';"],
  ['fx', 'a correção passa a exigir o arquivo', '  if (!ctx.original) {', '  if (true) {'],
  ['fy', 'a ligação mal escrita passa', 'if (!lerLigacao(ligacao)) return', 'if (false) return'],
  ['fz', 'a ligação com um registro que não existe passa na hora de anexar', "if (!o) return mudouALigacao ? 'Não achei este registro (talvez a lista esteja antiga). Releia e faça de novo.' : '';", "if (!o) return '';"],
  ['ga', 'a ligação com um registro que sumiu trava a correção que não mexeu nela', "if (!o) return mudouALigacao ? 'Não achei este registro (talvez a lista esteja antiga). Releia e faça de novo.' : '';", "if (!o) return 'Não achei este registro (talvez a lista esteja antiga). Releia e faça de novo.';"],
  ['gb', 'a ligação cancelada passa a valer', 'if (!o.ativo && mudouALigacao) return', 'if (false) return'],
  ['gc', 'a ligação cancelada que já estava gravada trava a correção', 'if (!o.ativo && mudouALigacao) return', 'if (!o.ativo) return'],
  ['gd', 'a mudança de ligação passa a ser medida contra o vazio na correção', "const mudouALigacao = ligacao !== (ctx.original ? ligacaoDoDocumento(ctx.original) : '');", "const mudouALigacao = ligacao !== '';"],
  ['ge', 'o aviso da ata repetida passa a contar a cancelada', "d.tipo === 'ata_contrato' && d.situacao === 'ativo' && d.id !== idAtual", "d.tipo === 'ata_contrato' && d.id !== idAtual"],
  ['gf', 'o aviso da ata repetida passa a contar o próprio documento', "&& d.id !== idAtual) ?? null", ') ?? null'],
  // ── o arquivo ──
  ['gg', 'o arquivo de qualquer tipo passa', 'if (!EXTENSOES_DO_DOCUMENTO.includes(ext))', 'if (false)'],
  ['gh', 'a extensão em maiúscula deixa de ser aceita', "?.[1] ?? '').toLowerCase();", "?.[1] ?? '');"],
  ['gi', 'o arquivo vazio passa', 'if (!(arquivo.size > 0))', 'if (false)'],
  ['gj', 'o arquivo de exatamente 20 MB deixa de passar', 'arquivo.size > LIMITE_DO_ARQUIVO_DO_DOCUMENTO_MB * 1024 * 1024', 'arquivo.size >= LIMITE_DO_ARQUIVO_DO_DOCUMENTO_MB * 1024 * 1024'],
  ['gk', 'o arquivo de 20 MB e um byte passa', 'arquivo.size > LIMITE_DO_ARQUIVO_DO_DOCUMENTO_MB * 1024 * 1024', 'arquivo.size > LIMITE_DO_ARQUIVO_DO_DOCUMENTO_MB * 1024 * 1024 + 1'],
  ['gl', 'o limite de tamanho muda para 25 MB', 'export const LIMITE_DO_ARQUIVO_DO_DOCUMENTO_MB = 20;', 'export const LIMITE_DO_ARQUIVO_DO_DOCUMENTO_MB = 25;'],
  ['gm', 'o nome com 201 letras passa', 'if (arquivo.name.length > 200)', 'if (arquivo.name.length > 201)'],
  ['gn', 'o PNG deixa de ser aceito', "['pdf', 'png', 'jpg',", "['pdf', 'jpg',"],
  ['go', 'o Excel novo (xlsx) deixa de ser aceito', "'xls', 'xlsx']", "'xls']"],
  ['gp', 'o seletor de arquivo perde o ponto das extensões', 'EXTENSOES_DO_DOCUMENTO.map(e => `.${e}`).join', 'EXTENSOES_DO_DOCUMENTO.map(e => `${e}`).join'],
  ['gq', 'o caminho sai da pasta de documentos da ata', 'instrumentos/${instrumentoId}/documentos/${agora}_', 'instrumentos/${instrumentoId}/${agora}_'],
  ['gr', 'o caminho perde a hora (dois arquivos de mesmo nome se pisam)', 'documentos/${agora}_${nomeSeguroDeArquivo(nomeOriginal)}', 'documentos/${nomeSeguroDeArquivo(nomeOriginal)}'],
  ['gs', 'o caminho deixa de usar o nome seguro', '${agora}_${nomeSeguroDeArquivo(nomeOriginal)}', '${agora}_${nomeOriginal}'],
  ['gt', 'o caminho sai da pasta da licitação', '`licitacoes/${licitacaoId}/instrumentos/', '`licitacoes/instrumentos/'],
  ['gu', 'o título sugerido deixa de tirar a extensão', "nome.replace(/\\.[a-z0-9]+$/i, '')", 'nome'],
  ['gv', 'o título sugerido deixa de trocar o traço baixo por espaço', ".replace(/[_]+/g, ' ')", ".replace(/[_]+/g, '_')"],
  ['gw', 'o título sugerido passa de 120 letras', '.trim().slice(0, 120)', '.trim().slice(0, 200)'],
  // ── o que vai ao banco ──
  ['gx', 'o documento novo deixa de levar a ata', '    p.instrumento_id = ctx.instrumentoId;\n', ''],
  ['gy', 'o documento novo deixa de levar a marca "mostra valores"', 'p.titulo = f.titulo.trim(); p.observacao = f.observacao.trim(); p.mostra_valores = mostra;', 'p.titulo = f.titulo.trim(); p.observacao = f.observacao.trim();'],
  ['gz', 'o documento novo deixa de limpar os espaços do título', 'p.tipo = f.tipo; p.titulo = f.titulo.trim();', 'p.tipo = f.tipo; p.titulo = f.titulo;'],
  ['ha', 'o documento novo deixa de levar o tipo de ligação', "p.ligacao_tipo = ligacao ? ligacao.tipo : ''; p.ligacao_id = ligacao ? ligacao.id : '';\n    if (ctx.arquivo)", "p.ligacao_id = ligacao ? ligacao.id : '';\n    if (ctx.arquivo)"],
  ['hb', 'o documento novo deixa de levar o nome do arquivo', 'p.arquivo = ctx.arquivo.valor; p.arquivo_nome = ctx.arquivo.nome; }', 'p.arquivo = ctx.arquivo.valor; }'],
  ['hc', 'o documento novo deixa de levar o arquivo', 'if (ctx.arquivo) { p.arquivo = ctx.arquivo.valor; p.arquivo_nome = ctx.arquivo.nome; }', ''],
  ['hd', 'a correção manda o título mesmo sem mudar', 'if (f.titulo.trim() !== antes.titulo.trim()) p.titulo = f.titulo.trim();', 'p.titulo = f.titulo.trim();'],
  ['he', 'a correção compara o título sem apará-lo', 'f.titulo.trim() !== antes.titulo.trim()', 'f.titulo !== antes.titulo'],
  ['hf', 'a correção manda o tipo mesmo sem mudar', 'if (f.tipo !== antes.tipo) p.tipo = f.tipo;', 'p.tipo = f.tipo;'],
  ['hg', 'a correção deixa de mandar o tipo', 'if (f.tipo !== antes.tipo) p.tipo = f.tipo;', ''],
  ['hh', 'a correção deixa de mandar a observação', 'if (f.observacao.trim() !== antes.observacao.trim()) p.observacao = f.observacao.trim();', ''],
  ['hi', 'a correção deixa de mandar a marca "mostra valores"', 'if (mostra !== (ctx.original as DocumentoDaAta).mostra_valores) p.mostra_valores = mostra;', ''],
  ['hj', 'a correção manda a marca mesmo sem mudar', 'if (mostra !== (ctx.original as DocumentoDaAta).mostra_valores) p.mostra_valores = mostra;', 'p.mostra_valores = mostra;'],
  ['hk', 'a correção deixa de mandar a ligação', 'if (f.ligacao.trim() !== antes.ligacao) {', 'if (false) {'],
  ['hl', 'a correção manda a ligação mesmo sem mudar', 'if (f.ligacao.trim() !== antes.ligacao) {', 'if (true) {'],
  ['hm', 'tirar a ligação manda só o tipo vazio e deixa o código', "if (f.ligacao.trim() !== antes.ligacao) { p.ligacao_tipo = ligacao ? ligacao.tipo : ''; p.ligacao_id = ligacao ? ligacao.id : ''; }", "if (f.ligacao.trim() !== antes.ligacao) { p.ligacao_tipo = ligacao ? ligacao.tipo : ''; }"],
  ['hn', 'a marca vai sempre ligada', 'const mostra = mostraValoresDeFato(f, ctx.veValores);', 'const mostra = true;'],
  // ── cancelar e ler de novo ──
  ['ho', 'o motivo do cancelamento passa a valer com 4 letras', 'motivo.trim().length < 5', 'motivo.trim().length < 4'],
  ['hp', 'o motivo do cancelamento conta os espaços das pontas', 'motivo.trim().length < 5', 'motivo.length < 5'],
  ['hq', 'o documento cancelado passa a poder ser cancelado de novo', "d.situacao === 'cancelado' ? 'Este documento já está cancelado.' : ''", "false ? 'Este documento já está cancelado.' : ''"],
  ['hr', 'o código LD021 deixa de atualizar sem fechar a janela', "['LD021', 'LD022'].includes(codigo)", "['LD022'].includes(codigo)"],
  ['hs', 'o código LD022 deixa de atualizar sem fechar a janela', "['LD021', 'LD022'].includes(codigo)", "['LD021'].includes(codigo)"],
  ['ht', 'o erro de digitação passa a mandar fechar a janela', "return reler ? 'fechar' : '';", "return 'fechar';"],
  ['hu', 'o aviso do banco para reler deixa de fechar a janela', "return reler ? 'fechar' : '';", "return '';"],
  ['hv', 'a frase de reserva do anexo some', "if (h.acao === 'anexado') return 'anexou o documento';", "if (h.acao === 'anexado') return '';"],
  ['hw', 'a frase do cancelamento deixa de dizer que não houve motivo', "(${h.motivo || 'sem motivo informado'})", '(${h.motivo})'],
  ['hx', 'o texto que o banco escreveu deixa de valer', 'if (h.texto) return h.texto;', 'if (false) return h.texto;'],
  ['hy', 'a frase da edição perde o "dados" de reserva', "(h.campos || []).join(', ') || 'dados'", "(h.campos || []).join(', ')"],
];

const rodar = (modulo) => spawnSync(process.execPath, [path.join(AQUI, 'teste_contratos_documentos_regras.mjs')], { env: { ...process.env, MODULO_CONTRATOS_DOCUMENTOS: modulo }, encoding: 'utf8' });

// 1) sem defeito o teste tem de passar (senão a prova não vale)
const base = rodar(ORIGINAL);
if (base.status !== 0) { console.error('O teste já FALHA sem defeito nenhum; arrume antes.\n' + base.stdout + base.stderr); process.exit(2); }
console.log('sem defeito: o teste passa (' + base.stdout.trim().split('\n').pop() + ')');

// 2) um defeito de cada vez
const filtro = process.argv[2] ? new RegExp(process.argv[2]) : null;
let naoPegos = 0, plantados = 0;
const ids = new Set();
for (const [id, nome, de, para] of DEFEITOS) {
  if (ids.has(id)) { console.error(`ID REPETIDO ${id}`); naoPegos++; continue; }
  ids.add(id);
  if (filtro && !filtro.test(id)) continue;
  const n = fonte.split(de).length - 1;
  if (n !== 1) { console.error(`PULADO ${id}: o trecho aparece ${n} vez(es) em ContratosDocumentos.ts (precisa ser uma): ${de.slice(0, 70)}`); naoPegos++; continue; }
  const copia = path.join(COPIAS, `ContratosDocumentos.${id}.ts`);
  fs.writeFileSync(copia, fonte.replace(de, () => para));
  const r = rodar(copia);
  plantados++;
  const falhas = (r.stderr.match(/^FALHOU:/gm) || []).length;
  const pego = r.status !== 0 && falhas > 0;
  console.log(`${pego ? 'PEGO    ' : 'NÃO PEGO'} ${id}  ${nome}${pego ? `  (${falhas} conferência(s) falharam)` : ''}`);
  if (!pego) naoPegos++;
}
console.log(`\n${plantados} defeitos plantados, ${plantados - naoPegos} pegos` + (naoPegos ? `, ${naoPegos} NÃO PEGOS ou pulados` : ''));
process.exit(naoPegos ? 1 : 0);
