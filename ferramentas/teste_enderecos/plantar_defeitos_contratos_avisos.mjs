// Prova que o teste das regras dos avisos das atas e dos contratos (`teste_contratos_avisos_regras.mjs`) não é de enfeite: planta, UM DE CADA VEZ, defeitos de propósito numa CÓPIA de
// src/ContratosAvisos.ts, de src/CalendarioAviso.ts ou de src/Rotas.ts e confere que o teste FALHA em cada um. A cópia fica em saida/copias_contratos/, nunca em src/: nada do código de verdade é tocado.
// Defeito que passa = teste fraco: reforce o teste, não apague o defeito.
// Como rodar: node plantar_defeitos_contratos_avisos.mjs   (não precisa de servidor nem de navegador; uma expressão como argumento roda só os defeitos cujo id casa, ex.: "^n")
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });

// o código de verdade de cada alvo, a variável que o teste lê para trocá-lo pela cópia e o nome da cópia
const ALVOS = {
  avisos: { original: path.resolve(AQUI, '../../src/ContratosAvisos.ts'), env: 'MODULO_CONTRATOS_AVISOS', nome: 'ContratosAvisos' },
  calendario: { original: path.resolve(AQUI, '../../src/CalendarioAviso.ts'), env: 'MODULO_CALENDARIO_AVISO', nome: 'CalendarioAviso' },
  rotas: { original: path.resolve(AQUI, '../../src/Rotas.ts'), env: 'MODULO_ROTAS', nome: 'Rotas' },
};
for (const a of Object.values(ALVOS)) a.fonte = fs.readFileSync(a.original, 'utf8').replace(/\r\n/g, '\n');

// id, alvo, o que o defeito faz (em português de processo), o trecho que precisa aparecer UMA vez e o que entra no lugar
const DEFEITOS = [
  // ── dizer os dias ──
  ['a01', 'avisos', 'dizer os dias passa a embaralhar a lista de origem', 'const l = [...dias].sort((a, b) => b - a).map(String);', 'const l = dias.sort((a, b) => b - a).map(String);'],
  ['a02', 'avisos', 'os dias passam a sair em ordem crescente', 'const l = [...dias].sort((a, b) => b - a).map(String);', 'const l = [...dias].sort((a, b) => a - b).map(String);'],
  ['a03', 'avisos', 'um dia só passa a sair com " e " na frente', "return l.length <= 1 ? l.join('') :", "return l.length <= 0 ? l.join('') :"],
  ['a04', 'avisos', 'a vírgula entre os dias vira espaço', "${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}", "${l.slice(0, -1).join(' ')} e ${l[l.length - 1]}"],
  ['a05', 'avisos', 'o "e" antes do último dia vira vírgula', "join(', ')} e ${l[l.length - 1]}`", "join(', ')}, ${l[l.length - 1]}`"],
  // ── ler os dias que a pessoa digita ──
  ['b01', 'avisos', 'a palavra "dias" deixa de ser ignorada', String.raw`.replace(/\bdias?\b/g, ' ').replace(/\be\b/g, ' ').split(`, String.raw`.replace(/\be\b/g, ' ').split(`],
  ['b02', 'avisos', 'a palavra "e" deixa de ser ignorada', String.raw`.replace(/\be\b/g, ' ').split(`, '.split('],
  ['b03', 'avisos', 'o ponto e vírgula deixa de separar os dias', String.raw`.split(/[\s,;]+/)`, String.raw`.split(/[\s,]+/)`],
  ['b04', 'avisos', 'a vírgula deixa de separar os dias', String.raw`.split(/[\s,;]+/)`, String.raw`.split(/[\s;]+/)`],
  ['b05', 'avisos', 'o texto em maiúsculas deixa de ser entendido', "const pedacos = String(texto ?? '').toLowerCase().replace(", "const pedacos = String(texto ?? '').replace("],
  ['b06', 'avisos', 'a lista vazia deixa de ser recusada', 'if (!pedacos.length) return', 'if (false) return'],
  ['b07', 'avisos', 'a frase da lista vazia muda', 'Diga pelo menos um dia para o aviso de ${rotulo} (por exemplo, 60, 30 e 7).', 'Diga um dia para o aviso de ${rotulo} (por exemplo, 60, 30 e 7).'],
  ['b08', 'avisos', 'quatro dias passam a ser demais', 'if (pedacos.length > LIMITES_DOS_AVISOS.maximoDeDias) return', 'if (pedacos.length >= LIMITES_DOS_AVISOS.maximoDeDias) return'],
  ['b09', 'avisos', 'cinco dias passam a valer', 'if (pedacos.length > LIMITES_DOS_AVISOS.maximoDeDias) return', 'if (pedacos.length > LIMITES_DOS_AVISOS.maximoDeDias + 1) return'],
  ['b10', 'avisos', 'a frase do excesso de dias muda', 'Use no máximo ${LIMITES_DOS_AVISOS.maximoDeDias} dias para o aviso de ${rotulo}.', 'Use no máximo 3 dias para o aviso de ${rotulo}.'],
  ['b11', 'avisos', 'o que não é número deixa de ser recusado', 'if (!RE_NUMERO.test(p)) return { dias: [], erro: `Os dias', 'if (false) return { dias: [], erro: `Os dias'],
  ['b12', 'avisos', 'quatro algarismos passam a valer como número', String.raw`const RE_NUMERO = /^\d{1,3}$/;`, String.raw`const RE_NUMERO = /^\d{1,4}$/;`],
  ['b13', 'avisos', 'o texto com letras no fim passa a valer como número', String.raw`const RE_NUMERO = /^\d{1,3}$/;`, String.raw`const RE_NUMERO = /^\d{1,3}/;`],
  ['b14', 'avisos', 'o zero passa a valer como dia', 'if (n < 1 || n > maximo) return', 'if (n < 0 || n > maximo) return'],
  ['b15', 'avisos', 'o dia do limite passa a ser recusado', 'if (n < 1 || n > maximo) return', 'if (n < 1 || n >= maximo) return'],
  ['b16', 'avisos', 'o dia acima do limite passa a valer', 'if (n < 1 || n > maximo) return', 'if (n < 1) return'],
  ['b17', 'avisos', 'o dia repetido deixa de ser recusado', 'if (dias.includes(n)) return', 'if (false) return'],
  ['b18', 'avisos', 'a frase do dia repetido perde o dia', 'O dia ${n} está repetido', 'O dia está repetido'],
  ['b19', 'avisos', 'os dias deixam de sair em ordem decrescente', "return { dias: dias.sort((a, b) => b - a), erro: '' };", "return { dias, erro: '' };"],
  ['b20', 'avisos', 'os dias saem em ordem crescente', "return { dias: dias.sort((a, b) => b - a), erro: '' };", "return { dias: dias.sort((a, b) => a - b), erro: '' };"],
  ['b21', 'avisos', 'a frase do limite perde o máximo', 'ficam entre 1 e ${maximo}.', 'ficam entre 1 e 365.'],
  // ── ler um número avulso ──
  ['c01', 'avisos', 'a palavra "dias" deixa de ser ignorada no número avulso', String.raw`const t = String(texto ?? '').toLowerCase().replace(/\bdias?\b/g, ' ').trim();`, "const t = String(texto ?? '').toLowerCase().trim();"],
  ['c02', 'avisos', 'o número avulso passa a aceitar fração e vazio', 'if (!RE_NUMERO.test(t) || Number(t) < minimo', 'if (Number.isNaN(Number(t)) || Number(t) < minimo'],
  ['c03', 'avisos', 'o limite de baixo passa a ser recusado', 'Number(t) < minimo ||', 'Number(t) <= minimo ||'],
  ['c04', 'avisos', 'o limite de cima passa a ser recusado', '|| Number(t) > maximo) return { valor: null', '|| Number(t) >= maximo) return { valor: null'],
  ['c05', 'avisos', 'o zero passa a virar nulo', "return { valor: Number(t), erro: '' };", "return { valor: Number(t) || null, erro: '' };"],
  ['c06', 'avisos', 'a frase do número avulso perde o intervalo', '${rotulo} tem de ser um número inteiro entre ${minimo} e ${maximo}.', '${rotulo} tem de ser um número inteiro.'],
  ['c07', 'avisos', 'o número avulso passa a sair como texto', "return { valor: Number(t), erro: '' };", "return { valor: t, erro: '' };"],
  // ── o formulário ──
  ['d01', 'avisos', 'os dias do formulário saem com vírgula e sem "e"', 'vigencia_ativo: c.vigencia_ativo, vigencia_dias: diasParaTexto(c.vigencia_dias),', "vigencia_ativo: c.vigencia_ativo, vigencia_dias: c.vigencia_dias.join(', '),"],
  ['d02', 'avisos', 'o número do formulário deixa de ser texto', 'dias_apos: String(c.dias_apos),', 'dias_apos: c.dias_apos,'],
  ['e01', 'avisos', 'a vigência deixa de ser conferida no formulário', "return lerDiasDoAviso(f.vigencia_dias, LIMITES_DOS_AVISOS.diasDaVigencia, 'vigência').erro\n    || lerDiasDoAviso(", 'return lerDiasDoAviso('],
  ['e02', 'avisos', 'a entrega deixa de ser conferida no formulário', "    || lerDiasDoAviso(f.entrega_dias, LIMITES_DOS_AVISOS.diasDaEntrega, 'entrega').erro\n", ''],
  ['e03', 'avisos', 'os dias depois da data deixam de ser conferidos', '    || lerInteiroDoAviso(f.dias_apos, LIMITES_DOS_AVISOS.diasApos.minimo, LIMITES_DOS_AVISOS.diasApos.maximo, ROTULO_DIAS_APOS).erro\n', ''],
  ['e04', 'avisos', 'os dias do "sem empenho" deixam de ser conferidos', '    || lerInteiroDoAviso(f.sem_empenho_dias, LIMITES_DOS_AVISOS.diasSemEmpenho.minimo, LIMITES_DOS_AVISOS.diasSemEmpenho.maximo, ROTULO_SEM_EMPENHO).erro\n', ''],
  ['e05', 'avisos', 'a tolerância do pagamento deixa de ser conferida', '\n    || lerInteiroDoAviso(f.pagamento_tolerancia_dias, LIMITES_DOS_AVISOS.tolerancia.minimo, LIMITES_DOS_AVISOS.tolerancia.maximo, ROTULO_TOLERANCIA).erro;', ';'],
  ['e06', 'avisos', 'o aviso desligado deixa de ter os dias da vigência conferidos', "return lerDiasDoAviso(f.vigencia_dias, LIMITES_DOS_AVISOS.diasDaVigencia, 'vigência').erro\n", "return (f.vigencia_ativo ? lerDiasDoAviso(f.vigencia_dias, LIMITES_DOS_AVISOS.diasDaVigencia, 'vigência').erro : '')\n"],
  ['e07', 'avisos', 'a entrega passa a usar o limite da vigência', "lerDiasDoAviso(f.entrega_dias, LIMITES_DOS_AVISOS.diasDaEntrega, 'entrega').erro", "lerDiasDoAviso(f.entrega_dias, LIMITES_DOS_AVISOS.diasDaVigencia, 'entrega').erro"],
  ['e08', 'avisos', 'o erro da entrega passa a falar em vigência', "lerDiasDoAviso(f.entrega_dias, LIMITES_DOS_AVISOS.diasDaEntrega, 'entrega').erro", "lerDiasDoAviso(f.entrega_dias, LIMITES_DOS_AVISOS.diasDaEntrega, 'vigência').erro"],
  ['e09', 'avisos', 'os dias do "sem empenho" passam a aceitar o zero', 'LIMITES_DOS_AVISOS.diasSemEmpenho.minimo, LIMITES_DOS_AVISOS.diasSemEmpenho.maximo, ROTULO_SEM_EMPENHO).erro', '0, LIMITES_DOS_AVISOS.diasSemEmpenho.maximo, ROTULO_SEM_EMPENHO).erro'],
  // ── só o que mudou ──
  ['g01', 'avisos', 'a lista de dias do mesmo tamanho passa a valer como igual', 'x.every((n, i) => n === y[i])', 'true'],
  ['g02', 'avisos', 'tirar um dia deixa de ser mudança', 'return x.length === y.length && x.every', 'return x.every'],
  ['g03', 'avisos', 'a chave dos dias do "sem empenho" erra o nome', 'p.sem_empenho_dias = se;', 'p.sem_empenho_dia = se;'],
  ['g04', 'avisos', 'os dias da vigência vão ao banco como texto', 'p.vigencia_dias = vd;', 'p.vigencia_dias = f.vigencia_dias;'],
  ['g05', 'avisos', 'os dias depois da data vão ao banco como texto', 'p.dias_apos = da;', 'p.dias_apos = f.dias_apos;'],
  ['g06', 'avisos', 'o zero dos dias depois da data deixa de ser mudança', 'if (da !== original.dias_apos)', 'if (da && da !== original.dias_apos)'],
  ['g07', 'avisos', 'a gravação deixa de passar o que mudou na entrega para número', 'p.entrega_dias = ed;', 'p.entrega_dias = ed.slice(0, 1);'],
  // ── o formulário mexido e nos padrões ──
  ['h01', 'avisos', 'só vale como mexido o formulário com tudo mexido', '.some(k => f[k] !== inicial[k])', '.every(k => f[k] !== inicial[k])'],
  ['h02', 'avisos', 'o formulário passa a contar como mexido sempre', '.some(k => f[k] !== inicial[k])', '.some(k => true)'],
  ['h03', 'avisos', 'basta um campo nos padrões para o botão "Voltar aos padrões" sumir', '.every(k => f[k] === p[k])', '.some(k => f[k] === p[k])'],
  ['h04', 'avisos', 'o botão "Voltar aos padrões" nunca some', '.every(k => f[k] === p[k])', '.every(k => false)'],
  // ── ler de novo ──
  ['i01', 'avisos', 'o aviso do banco para reler deixa de valer', "return codigo === 'LC002' || reler ? 'atualizar' : '';", "return codigo === 'LC002' ? 'atualizar' : '';"],
  ['i02', 'avisos', 'o código LC002 deixa de mandar reler', "return codigo === 'LC002' || reler ? 'atualizar' : '';", "return reler ? 'atualizar' : '';"],
  ['i03', 'avisos', 'todo erro passa a mandar reler', "return codigo === 'LC002' || reler ? 'atualizar' : '';", "return 'atualizar';"],
  // ── o resumo ──
  ['j01', 'avisos', 'o singular do "dia" depois da data some', "const dia = (n: number): string => (n === 1 ? 'dia' : 'dias');", "const dia = (n: number): string => 'dias';"],
  ['j02', 'avisos', 'o singular do "dia" antes da data some', "dias.length === 1 && dias[0] === 1 ? 'dia' : 'dias'", "'dias'"],
  ['j03', 'avisos', 'o zero passa a dizer "por mais 0 dias"', 'n > 0 ? ` e continua', 'n >= 0 ? ` e continua'],
  ['j04', 'avisos', 'a vigência desligada passa a ser descrita como ligada', 'texto: c.vigencia_ativo ? `Avisa', 'texto: true ? `Avisa'],
  ['j05', 'avisos', 'a entrega desligada passa a ser descrita como ligada', 'texto: c.entrega_ativo ? `Avisa', 'texto: true ? `Avisa'],
  ['j06', 'avisos', 'a ata sem empenho desligada passa a ser descrita como ligada', 'texto: c.sem_empenho_ativo ? `Avisa', 'texto: true ? `Avisa'],
  ['j07', 'avisos', 'o pagamento desligado passa a ser descrito como ligado', 'texto: c.pagamento_ativo\n        ? `Avisa', 'texto: true\n        ? `Avisa'],
  ['j08', 'avisos', 'a frase do aviso desligado muda', "const DESLIGADO = 'Desligado: este aviso não é enviado.';", "const DESLIGADO = 'Desligado.';"],
  ['j09', 'avisos', 'o texto da vigência deixa de falar do "Já cuidei" de cada etapa', '. Cada etapa tem o seu "Já cuidei".`', '.`'],
  ['j10', 'avisos', 'a tolerância deixa de aparecer no resumo', 'com ${c.pagamento_tolerancia_dias} ${dia(c.pagamento_tolerancia_dias)} de tolerância', 'sem tolerância'],
  ['j11', 'avisos', 'o título do primeiro aviso muda', "titulo: 'Fim da vigência'", "titulo: 'Vigência'"],
  ['j12', 'avisos', 'o resumo da vigência usa os dias da entrega', 'Avisa ${antesDe(c.vigencia_dias)} do fim da vigência', 'Avisa ${antesDe(c.entrega_dias)} do fim da vigência'],
  ['j13', 'avisos', 'o resumo da entrega usa os dias da vigência', 'Avisa ${antesDe(c.entrega_dias)} da data limite', 'Avisa ${antesDe(c.vigencia_dias)} da data limite'],
  ['j14', 'avisos', 'o resumo do "sem empenho" usa os dias da tolerância', 'chega a ${c.sem_empenho_dias} ${dia(c.sem_empenho_dias)} do fim', 'chega a ${c.pagamento_tolerancia_dias} ${dia(c.sem_empenho_dias)} do fim'],
  ['j15', 'avisos', 'o resumo do pagamento passa a falar em valor', 'num aviso só por ata ou contrato.`', 'num aviso só por ata ou contrato, com o valor das notas.`'],
  ['j16', 'avisos', 'o texto fixo deixa de dizer que o aviso não leva valores', 'Eles não mostram valores em reais. ', ''],
  ['j17', 'avisos', 'o texto fixo deixa de dizer quem recebe', 'Os avisos vão ao perfil Licitações, ao Gerente de Licitações e ao responsável pela ata ou pelo contrato', 'Os avisos vão ao perfil Licitações'],
  ['j18', 'avisos', 'o texto fixo troca o horário da rotina', 'de segunda a sexta às 8h. ', 'todos os dias às 8h. '],
  // ── a resposta do banco ──
  ['k01', 'avisos', 'a resposta nula passa a estourar', '  if (!o) return null;\n', ''],
  ['k02', 'avisos', 'um número escrito como texto passa a valer como dia', "typeof v === 'number' && Number.isInteger(v) ? v : null", 'Number.isInteger(Number(v)) ? Number(v) : null'],
  ['k03', 'avisos', 'a lista de dias vazia passa a valer', 'if (!Array.isArray(v) || !v.length) return null;', 'if (!Array.isArray(v)) return null;'],
  ['k04', 'avisos', 'a lista de dias da entrega deixa de ser conferida', '!vigenciaDias || !entregaDias ||', '!vigenciaDias ||'],
  ['k05', 'avisos', 'os dias depois da data deixam de ser conferidos', ' || diasApos === null ||', ' ||'],
  ['k06', 'avisos', 'os dias do "sem empenho" deixam de ser conferidos', ' || semEmpenhoDias === null ||', ' ||'],
  ['k07', 'avisos', 'a tolerância deixa de ser conferida', ' || tolerancia === null) return null;', ') return null;'],
  ['k08', 'avisos', 'a lista de dias da vigência deixa de ser conferida', 'if (!vigenciaDias || !entregaDias', 'if (!entregaDias'],
  ['k09', 'avisos', 'a caixa da vigência deixa de ser conferida', "typeof o.vigencia_ativo !== 'boolean' || ", ''],
  ['k10', 'avisos', 'a caixa da entrega deixa de ser conferida', "typeof o.entrega_ativo !== 'boolean' || ", ''],
  ['k11', 'avisos', 'a caixa do "sem empenho" deixa de ser conferida', "typeof o.sem_empenho_ativo !== 'boolean' || ", ''],
  ['k12', 'avisos', 'a caixa do pagamento deixa de ser conferida', " || typeof o.pagamento_ativo !== 'boolean') return null;", ') return null;'],
  ['k13', 'avisos', 'os dias da vigência chegam sem ordem', 'vigencia_dias: [...vigenciaDias].sort((a, b) => b - a),', 'vigencia_dias: [...vigenciaDias],'],
  ['k14', 'avisos', 'os dias da entrega chegam sem ordem', 'entrega_dias: [...entregaDias].sort((a, b) => b - a),', 'entrega_dias: [...entregaDias],'],
  // (o defeito k15, "ordenar a lista sem copiá-la", saiu: `listaDeDias` já devolve uma lista nova (`v.map`), então a cópia é só cinto e suspensório e o resultado é idêntico com ou sem ela; um defeito
  //  que não muda nada que se possa ver nunca será pego, e não é fraqueza do teste)
  ['k16', 'avisos', 'o autor vazio deixa de virar nulo', "typeof o.atualizado_por_nome === 'string' && o.atualizado_por_nome ? o.atualizado_por_nome : null", "typeof o.atualizado_por_nome === 'string' ? o.atualizado_por_nome : null"],
  ['k17', 'avisos', 'o carimbo ausente passa a virar "undefined"', "atualizado_em: String(o.atualizado_em ?? ''),", 'atualizado_em: String(o.atualizado_em),'],
  ['k18', 'avisos', 'o zero dos dias depois da data passa a valer como ausente', 'dias_apos: diasApos,', 'dias_apos: diasApos || 15,'],
  // ── os padrões e os limites ──
  ['m01', 'avisos', 'o padrão dos dias da vigência muda', 'vigencia_ativo: true, vigencia_dias: [60, 30, 7],', 'vigencia_ativo: true, vigencia_dias: [90, 60, 30],'],
  ['m02', 'avisos', 'o padrão dos dias da entrega muda', 'entrega_ativo: true, entrega_dias: [15, 5],', 'entrega_ativo: true, entrega_dias: [15, 7],'],
  ['m03', 'avisos', 'o padrão dos dias depois da data muda', '  dias_apos: 15,\n  sem_empenho_ativo: true, sem_empenho_dias: 60,', '  dias_apos: 10,\n  sem_empenho_ativo: true, sem_empenho_dias: 60,'],
  ['m04', 'avisos', 'o padrão do "sem empenho" muda', 'sem_empenho_ativo: true, sem_empenho_dias: 60,\n  pagamento_ativo', 'sem_empenho_ativo: true, sem_empenho_dias: 30,\n  pagamento_ativo'],
  ['m05', 'avisos', 'o padrão do pagamento passa a ter tolerância', 'pagamento_ativo: true, pagamento_tolerancia_dias: 0,\n};', 'pagamento_ativo: true, pagamento_tolerancia_dias: 2,\n};'],
  ['m06', 'avisos', 'o padrão da entrega nasce desligado', 'entrega_ativo: true, entrega_dias: [15, 5],', 'entrega_ativo: false, entrega_dias: [15, 5],'],
  ['m07', 'avisos', 'o limite dos dias da vigência muda', 'diasDaVigencia: 365,', 'diasDaVigencia: 366,'],
  ['m08', 'avisos', 'o limite dos dias da entrega muda', 'diasDaEntrega: 180,', 'diasDaEntrega: 365,'],
  ['m09', 'avisos', 'o máximo de dias por aviso muda', 'maximoDeDias: 4,', 'maximoDeDias: 5,'],
  ['m10', 'avisos', 'o limite dos dias depois da data muda', 'diasApos: { minimo: 0, maximo: 60 },', 'diasApos: { minimo: 0, maximo: 90 },'],
  ['m11', 'avisos', 'o mínimo dos dias do "sem empenho" muda', 'diasSemEmpenho: { minimo: 1, maximo: 365 },', 'diasSemEmpenho: { minimo: 0, maximo: 365 },'],
  ['m12', 'avisos', 'o limite da tolerância muda', 'tolerancia: { minimo: 0, maximo: 60 },', 'tolerancia: { minimo: 0, maximo: 30 },'],
  // ── o painel Avisos: a data e a situação ──
  ['n01', 'calendario', 'a contagem de dias troca o sinal', 'Math.round((Date.UTC(Number(b[1]), Number(b[2]) - 1, Number(b[3])) - Date.UTC(Number(a[1]), Number(a[2]) - 1, Number(a[3]))) / 86400000)', 'Math.round((Date.UTC(Number(a[1]), Number(a[2]) - 1, Number(a[3])) - Date.UTC(Number(b[1]), Number(b[2]) - 1, Number(b[3]))) / 86400000)'],
  ['n02', 'calendario', 'o mês da data do aviso conta errado', 'Date.UTC(Number(b[1]), Number(b[2]) - 1, Number(b[3]))', 'Date.UTC(Number(b[1]), Number(b[2]), Number(b[3]))'],
  ['n03', 'calendario', 'o mês de hoje conta errado', 'Date.UTC(Number(a[1]), Number(a[2]) - 1, Number(a[3]))', 'Date.UTC(Number(a[1]), Number(a[2]), Number(a[3]))'],
  ['n04', 'calendario', 'os dias passam a ser contados em horas', '/ 86400000)', '/ 3600000)'],
  ['n05', 'calendario', 'a data ilegível deixa de dar nulo', 'if (!a || !b) return null;', 'if (!a && !b) return null;'],
  ['n06', 'calendario', 'o aviso de pagamento deixa de ser sempre "atrasado"', "  if (fonte === 'contrato_pagamento') return { texto: 'Pagamento atrasado', tom: 'erro' };\n", ''],
  ['n07', 'calendario', 'o pagamento atrasado passa a ser âmbar', "{ texto: 'Pagamento atrasado', tom: 'erro' }", "{ texto: 'Pagamento atrasado', tom: 'atencao' }"],
  ['n08', 'calendario', 'a data ilegível deixa de valer como "Vence hoje"', "  if (dias === null) return { texto: 'Vence hoje', tom: 'atencao' };\n", ''],
  ['n09', 'calendario', 'o dia de hoje passa a valer como vencido', 'if (dias < 0) return', 'if (dias <= 0) return'],
  ['n10', 'calendario', 'o dia de ontem deixa de valer como vencido', 'if (dias < 0) return', 'if (dias < -1) return'],
  ['n11', 'calendario', 'a vigência vencida deixa de dizer "Vigência vencida"', "fonte === 'contrato_vigencia' || fonte === 'contrato_sem_empenho' ? 'Vigência vencida'", "fonte === 'contrato_vigencia' || fonte === 'contrato_sem_empenho' ? 'Data vencida'"],
  ['n12', 'calendario', 'a ata sem empenho vencida deixa de dizer "Vigência vencida"', "fonte === 'contrato_vigencia' || fonte === 'contrato_sem_empenho' ?", "fonte === 'contrato_vigencia' ?"],
  ['n13', 'calendario', 'a entrega vencida deixa de dizer "Entrega atrasada"', ": fonte === 'contrato_entrega' ? 'Entrega atrasada' :", ": fonte === 'contrato_entrega' ? 'Data vencida' :"],
  ['n14', 'calendario', 'a data vencida passa a ser âmbar', ": 'Data vencida', tom: 'erro' };", ": 'Data vencida', tom: 'atencao' };"],
  ['n15', 'calendario', 'o dia de hoje deixa de dizer "Vence hoje"', "  if (dias === 0) return { texto: 'Vence hoje', tom: 'atencao' };\n", ''],
  ['n16', 'calendario', 'o dia de amanhã deixa de dizer "Vence amanhã"', "dias === 1 ? 'Vence amanhã'", "dias === 2 ? 'Vence amanhã'"],
  ['n17', 'calendario', 'a frase dos dias futuros erra o número', '`Vence em ${dias} dias`', '`Vence em ${dias + 1} dias`'],
  ['n18', 'calendario', 'o aviso que ainda vai chegar passa a ser vermelho', "`Vence em ${dias} dias`, tom: 'atencao'", "`Vence em ${dias} dias`, tom: 'erro'"],
  ['n19', 'calendario', 'a ata sem empenho deixa de abrir a página', "  contrato_sem_empenho: 'contrato_sem_empenho',\n", ''],
  ['n20', 'calendario', 'o pagamento atrasado deixa de abrir a página', "  contrato_pagamento: 'contrato_pagamento',\n", ''],
  ['n21', 'calendario', 'o rótulo da ata sem empenho muda', "contrato_sem_empenho: 'Ata ou contrato sem empenho',", "contrato_sem_empenho: 'Sem empenho',"],
  ['n22', 'calendario', 'o rótulo do pagamento muda', "'Pagamento de nota fiscal (ata ou contrato)'", "'Pagamento'"],
  // ── o recado que abre a página da ata ──
  ['o01', 'rotas', 'o aviso de pagamento deixa de abrir na aba das notas', "contrato_pagamento: { tela: 'licitacoes', tipo: 'contrato', dica: 'notas' },", "contrato_pagamento: { tela: 'licitacoes', tipo: 'contrato' },"],
  ['o02', 'rotas', 'o aviso de pagamento abre em outra aba', "dica: 'notas' }", "dica: 'itens' }"],
  ['o03', 'rotas', 'o aviso de ata sem empenho passa a abrir na aba das notas', "contrato_sem_empenho: { tela: 'licitacoes', tipo: 'contrato', dica: 'empenhos' },", "contrato_sem_empenho: { tela: 'licitacoes', tipo: 'contrato', dica: 'notas' },"],
  ['o04', 'rotas', 'o aviso de ata sem empenho abre em outra tela', "contrato_sem_empenho: { tela: 'licitacoes', tipo: 'contrato', dica: 'empenhos' },", "contrato_sem_empenho: { tela: 'crm', tipo: 'contrato', dica: 'empenhos' },"],
  ['o05', 'rotas', 'o aviso de pagamento abre outro tipo de registro', "contrato_pagamento: { tela: 'licitacoes', tipo: 'contrato', dica: 'notas' },", "contrato_pagamento: { tela: 'licitacoes', tipo: 'licitacao', dica: 'notas' },"],
  ['o06', 'rotas', 'o aviso de pagamento deixa de existir', "  contrato_pagamento: { tela: 'licitacoes', tipo: 'contrato', dica: 'notas' },\n", ''],
];

// ── a gravação só leva o que mudou: para cada uma das nove chaves, um defeito que manda sempre e outro que nunca manda ──
const LINHAS_DA_GRAVACAO = [
  ['vigencia_ativo', 'if (f.vigencia_ativo !== original.vigencia_ativo)'],
  ['vigencia_dias', 'if (!mesmosDias(vd, original.vigencia_dias))'],
  ['entrega_ativo', 'if (f.entrega_ativo !== original.entrega_ativo)'],
  ['entrega_dias', 'if (!mesmosDias(ed, original.entrega_dias))'],
  ['dias_apos', 'if (da !== original.dias_apos)'],
  ['sem_empenho_ativo', 'if (f.sem_empenho_ativo !== original.sem_empenho_ativo)'],
  ['sem_empenho_dias', 'if (se !== original.sem_empenho_dias)'],
  ['pagamento_ativo', 'if (f.pagamento_ativo !== original.pagamento_ativo)'],
  ['pagamento_tolerancia_dias', 'if (pt !== original.pagamento_tolerancia_dias)'],
];
LINHAS_DA_GRAVACAO.forEach(([chave, condicao], n) => {
  DEFEITOS.push([`q${n + 1}a`, 'avisos', `a gravação manda ${chave} mesmo sem mudança`, condicao, 'if (true)']);
  DEFEITOS.push([`q${n + 1}b`, 'avisos', `a gravação nunca manda ${chave}`, condicao, 'if (false)']);
});

const rodar = (alvo, modulo) => spawnSync(process.execPath, [path.join(AQUI, 'teste_contratos_avisos_regras.mjs')], { env: { ...process.env, [alvo.env]: modulo }, encoding: 'utf8' });

// 1) sem defeito o teste tem de passar (senão a prova não vale)
const base = spawnSync(process.execPath, [path.join(AQUI, 'teste_contratos_avisos_regras.mjs')], { env: process.env, encoding: 'utf8' });
if (base.status !== 0) { console.error('O teste já FALHA sem defeito nenhum; arrume antes.\n' + base.stdout + base.stderr); process.exit(2); }
console.log('sem defeito: o teste passa (' + base.stdout.trim().split('\n').pop() + ')');

// 2) um defeito de cada vez
const filtro = process.argv[2] ? new RegExp(process.argv[2]) : null;
let naoPegos = 0, plantados = 0;
const ids = new Set();
for (const [id, nomeDoAlvo, nome, de, para] of DEFEITOS) {
  if (ids.has(id)) { console.error(`ID REPETIDO ${id}`); naoPegos++; continue; }
  ids.add(id);
  if (filtro && !filtro.test(id)) continue;
  const alvo = ALVOS[nomeDoAlvo];
  const n = alvo.fonte.split(de).length - 1;
  if (n !== 1) { console.error(`PULADO ${id}: o trecho aparece ${n} vez(es) em ${alvo.nome}.ts (precisa ser uma): ${de.slice(0, 70)}`); naoPegos++; continue; }
  const copia = path.join(COPIAS, `${alvo.nome}.${id}.ts`);
  fs.writeFileSync(copia, alvo.fonte.replace(de, () => para));
  const r = rodar(alvo, copia);
  plantados++;
  const falhas = (r.stderr.match(/^FALHOU:/gm) || []).length;
  const pego = r.status !== 0 && falhas > 0;
  console.log(`${pego ? 'PEGO    ' : 'NÃO PEGO'} ${id}  ${nome}${pego ? `  (${falhas} conferência(s) falharam)` : ''}`);
  if (!pego) naoPegos++;
}
console.log(`\n${plantados} defeitos plantados, ${plantados - naoPegos} pegos` + (naoPegos ? `, ${naoPegos} NÃO PEGOS ou pulados` : ''));
process.exit(naoPegos ? 1 : 0);
