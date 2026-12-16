// Prova que o teste das regras da 4.5 (`teste_frete_prazo_e_aviso_regras.mjs`, fretes da Logística, Onda 4 do Almoxarifado, 15/12/2026) não é de enfeite: planta, UM DE CADA VEZ, defeitos de propósito numa
// CÓPIA do módulo e confere que o teste FALHA em cada um. As cópias ficam em saida/copias_contratos/, nunca em src/. Defeito que passa = teste fraco.
// Como rodar: node plantar_defeitos_frete_prazo_e_aviso.mjs   (um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });

const TESTE = 'teste_frete_prazo_e_aviso_regras.mjs';
const MODULOS = {
  prazo: { arquivo: 'FretePrazoDaCotacao.ts', variavel: 'MODULO_PRAZO' },
  aviso: { arquivo: 'FreteNovoAviso.ts', variavel: 'MODULO_AVISO' },
  quadro: { arquivo: 'FretesQuadro.ts', variavel: 'MODULO_QUADRO' },
};

const DEFEITOS = [
  // ── ler o prazo ──
  ['pa', 'prazo', 'uma data inteira passa a valer como prazo', "if (/\\d{1,2}\\/\\d{1,2}\\/\\d{2,4}/.test(t)) return null;", "if (false) return null;"],
  ['pb', 'prazo', '"5/12" (uma data) vira faixa de dias', "if (!(a < b && b <= 10)) return null;", "if (false) return null;"],
  ['pc', 'prazo', 'a faixa vale pelo menor número', "const maior = Math.max(...numeros);", "const maior = Math.min(...numeros);"],
  ['pd', 'prazo', 'zero dias passa a valer', "if (!(dias >= 1 && dias <= MAXIMO_DE_DIAS_DO_PRAZO)) return null;", "if (!(dias >= 0 && dias <= MAXIMO_DE_DIAS_DO_PRAZO)) return null;"],
  ['pe', 'prazo', 'o limite de 90 dias some', "dias <= MAXIMO_DE_DIAS_DO_PRAZO", "dias <= 99999"],
  ['pf', 'prazo', 'horas viram dias (48 horas = 48 dias)', "horas ? Math.ceil(maior / 24)", "horas ? maior"],
  ['pg', 'prazo', 'horas arredondam para baixo', "Math.ceil(maior / 24)", "Math.floor(maior / 24)"],
  ['ph', 'prazo', 'a palavra "horas" não é reconhecida', "const horas = /\\d\\s*(h|hs|hr|hrs|hora|horas)\\b/.test(t);", "const horas = false;"],
  ['pi', 'prazo', 'semanas viram dias (2 semanas = 2 dias)', "semanas ? maior * 7", "semanas ? maior"],
  ['pj', 'prazo', 'semana passa a contar como dia útil', "uteis: semanas ? false : !/corrid/.test(t)", "uteis: !/corrid/.test(t)"],
  ['pk', 'prazo', 'dias corridos viram dias úteis', "!/corrid/.test(t)", "true"],
  // ── a conta dos dias úteis ──
  ['pl', 'prazo', 'sábado conta como dia útil', "semana !== 0 && semana !== 6 &&", "semana !== 0 &&"],
  ['pm', 'prazo', 'domingo conta como dia útil', "semana !== 0 && semana !== 6 &&", "semana !== 6 &&"],
  ['pn', 'prazo', 'feriado nacional conta como dia útil', "semana !== 6 && !ehFeriadoNacional(atual)) falta--;", "semana !== 6) falta--;"],
  ['po', 'prazo', 'o próprio dia da saída conta', "let atual = dia, falta = n;", "let atual = dia, falta = n - 1;"],
  ['pp', 'prazo', 'zero dias úteis devolve vazio', "n < 0 || n > 3650", "n < 1 || n > 3650"],
  ['pq', 'prazo', 'data que não existe passa', "if (!diaValido(dia) || !Number.isInteger(n)", "if (!Number.isInteger(n)"],
  // ── a previsão ──
  ['pr', 'prazo', 'cotação sem prazo diz que não conseguiu ler (e não que não tem)', "if (!texto) return { ok: false, motivo: 'A cotação vencedora não tem prazo de entrega.' };", "if (false) return { ok: false, motivo: 'A cotação vencedora não tem prazo de entrega.' };"],
  ['ps', 'prazo', 'o dia da saída inválido não é visto', "if (!diaValido(aPartirDe)) return { ok: false, motivo: 'Não consegui saber o dia da saída para contar o prazo.' };", "if (false) return { ok: false, motivo: 'Não consegui saber o dia da saída para contar o prazo.' };"],
  ['pt', 'prazo', 'dias corridos são contados como úteis', "lido.uteis ? somarDiasUteis(aPartirDe, lido.dias) : somarDias(aPartirDe, lido.dias)", "somarDiasUteis(aPartirDe, lido.dias)"],
  ['pu', 'prazo', 'a frase não distingue 1 dia de vários (úteis)', "lido.dias === 1 ? 'dia útil' : 'dias úteis'", "'dias úteis'"],
  ['pv', 'prazo', 'a frase diz o dia errado de partida', "a partir de ${br(aPartirDe)}", "a partir de ${br(data)}"],
  ['pw', 'prazo', 'a frase mostra o dia de partida no lugar da data prevista', "frase: `${br(data)} (", "frase: `${br(aPartirDe)} ("],
  // ── o rastreio ──
  ['ra', 'prazo', 'link que não é endereço de internet passa', "if (l && !/^https?:\\/\\/\\S+$/i.test(l))", "if (false)"],
  ['rb', 'prazo', 'link com espaço passa', "https?:\\/\\/\\S+$", "https?:\\/\\/.+$"],
  ['rc', 'prazo', 'só http é aceito (https cai fora)', "/^https?:\\/\\/\\S+$/i", "/^http:\\/\\/\\S+$/i"],
  ['rd', 'prazo', 'código vazio apaga o que o frete já tem', "...(c ? { codigo_rastreio: c } : {})", "codigo_rastreio: c"],
  ['re', 'prazo', 'link vazio apaga o que o frete já tem', "...(l ? { url_rastreio: l } : {})", "url_rastreio: l"],
  ['rf', 'prazo', 'o código não é aparado', "const c = String(codigo ?? '').trim();", "const c = String(codigo ?? '');"],
  ['rg', 'prazo', 'o link recusado ainda leva o código para gravar', "e não pode ter espaços.', patch: {} };", "e não pode ter espaços.', patch: { codigo_rastreio: c } };"],
  // ── quem é avisado ──
  ['aa', 'aviso', 'quem abriu o frete também é avisado', " && !(autorId && String(u.id) === String(autorId)));", ");"],
  ['ab', 'aviso', 'a conta de teste é avisada', " && !ehContaDeTeste(u) &&", " &&"],
  ['ac', 'aviso', 'usuário desativado é avisado', "u && u.ativo !== false &&", "u &&"],
  ['ad', 'aviso', 'responsável de outro perfil (PCP) entra como Logística', "String(r.perfil) === PERFIL_DA_LOGISTICA &&", "true &&"],
  ['ae', 'aviso', 'com responsável cadastrado, quem cotou também recebe', "  if (saida.size) return [...saida.values()];\n", ""],
  ['af', 'aviso', 'o nome de quem cotou é comparado com acento', ".normalize('NFD')", ""],
  ['ag', 'aviso', 'o nome de quem cotou é comparado com maiúscula', ".toLowerCase()", ""],
  // ── o texto do aviso ──
  ['ah', 'aviso', 'a remessa some do texto', "? ` (remessa ${String(remessa).trim()})`", "? ''"],
  ['ai', 'aviso', '1 volume sai no plural', "v === 1 ? '' : 's'", "'s'"],
  ['aj', 'aviso', 'volume zero aparece no texto', "v != null && v > 0 ?", "v != null ?"],
  ['ak', 'aviso', 'o texto diz outra coisa da data', "`entrega desejada até ${diaBR(dataPrevista)}`", "`entrega até ${diaBR(dataPrevista)}`"],
  ['al', 'aviso', 'destino vazio aparece no texto', "String(destino ?? '').trim() ? `destino ${String(destino).trim()}` : ''", "`destino ${String(destino ?? '').trim()}`"],
  ['am', 'aviso', 'sem nada para dizer, sobram os dois pontos', "${partes.length ? ': ' + partes.join(', ') : ''}", ": ${partes.join(', ')}"],
  // ── o contador ──
  ['ba', 'quadro', 'o "mais antigo" vira o mais novo', "idade.dias > r.maisAntigoEmCotacao", "idade.dias < r.maisAntigoEmCotacao"],
  ['bb', 'quadro', 'o frete aberto hoje não conta como mais antigo', "r.maisAntigoEmCotacao == null || ", ""],
  ['bc', 'quadro', 'a frase do zero diz "há 0 dias"', "dias <= 0 ? 'aberto hoje'", "dias < 0 ? 'aberto hoje'"],
  ['bd', 'quadro', 'o limite do vermelho passa para 30 dias', "PRAZO_COTACAO_LONGA_DIAS = 3;", "PRAZO_COTACAO_LONGA_DIAS = 30;"],
  // ── os volumes no pedido de cotação ──
  ['ca', 'quadro', 'um volume só também ganha o detalhe', "return linhas.length >= 2 ? linhas : [];", "return linhas.length >= 1 ? linhas : [];"],
  ['cb', 'quadro', 'os volumes não são renumerados', "`Volume ${++k}: ${m[1].trim()}`", "`Volume ${k}: ${m[1].trim()}`"],
  ['cc', 'quadro', 'observação que só parece caixa vira volume', ":\\s*(?=[\\d.,]+\\s*×)([^·]+?)", ":\\s*([^·]+?)"],
  ['cd', 'quadro', 'o pedido de cotação perde o detalhe dos volumes', "if (volumes.length) {", "if (false) {"],
  ['ce', 'quadro', 'as medidas não dizem que são as do maior volume', "${volumes.length ? 'do maior volume ' : ''}", "${''}"],
  ['cf', 'quadro', 'um volume só também diz "do maior volume"', "${volumes.length ? 'do maior volume ' : ''}", "${'do maior volume '}"],
];

const rodar = (m, copia) => spawnSync(process.execPath, [path.join(AQUI, TESTE)], { env: { ...process.env, [MODULOS[m].variavel]: copia }, encoding: 'utf8' });
const originais = {}, fontes = {};
for (const m of Object.keys(MODULOS)) {
  originais[m] = path.resolve(AQUI, '../../src', MODULOS[m].arquivo);
  fontes[m] = fs.readFileSync(originais[m], 'utf8').replace(/\r\n/g, '\n');
}
const base = spawnSync(process.execPath, [path.join(AQUI, TESTE)], { encoding: 'utf8' });
if (base.status !== 0) { console.error('O teste já FALHA sem defeito nenhum; arrume antes.\n' + base.stdout + base.stderr); process.exit(2); }
console.log(`sem defeito o teste passa (${base.stdout.trim().split('\n').pop()})`);

const filtro = process.argv[2] ? new RegExp(process.argv[2]) : null;
let naoPegos = 0, plantados = 0;
const ids = new Set();
for (const [id, m, nome, de, para] of DEFEITOS) {
  if (ids.has(id)) { console.error(`ID REPETIDO ${id}`); naoPegos++; continue; }
  ids.add(id);
  if (filtro && !filtro.test(id)) continue;
  const n = fontes[m].split(de).length - 1;
  if (n !== 1) { console.error(`PULADO ${id}: o trecho aparece ${n} vez(es) (precisa ser uma): ${de.slice(0, 70)}`); naoPegos++; continue; }
  const copia = path.join(COPIAS, `${MODULOS[m].arquivo.replace('.ts', '')}.${id}.ts`);
  fs.writeFileSync(copia, fontes[m].replace(de, () => para));
  const r = rodar(m, copia);
  plantados++;
  const falhas = (r.stderr.match(/^FALHOU:/gm) || []).length;
  const pego = r.status !== 0 && falhas > 0;
  console.log(`${pego ? 'PEGO    ' : 'NÃO PEGO'} ${id}  ${nome}${pego ? `  (${falhas} conferência(s) falharam)` : ''}`);
  if (!pego) naoPegos++;
}
console.log(`\n${plantados} defeitos plantados, ${plantados - naoPegos} pegos` + (naoPegos ? `, ${naoPegos} NÃO PEGOS ou pulados` : ''));
// as cópias são só deste plantador: saem daqui para nada ficar solto
for (const f of fs.readdirSync(COPIAS)) if (/^(FretePrazoDaCotacao|FreteNovoAviso|FretesQuadro)\.[a-z]{2}\.ts$/.test(f)) fs.rmSync(path.join(COPIAS, f));
process.exit(naoPegos ? 1 : 0);
