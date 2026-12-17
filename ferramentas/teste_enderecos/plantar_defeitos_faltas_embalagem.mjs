// Prova que o teste das regras da 4.1 (`teste_faltas_da_embalagem_regras.mjs`, "o que falta para finalizar a embalagem", Onda 4 do Almoxarifado, 15/12/2026) não é de enfeite: planta, UM DE CADA VEZ,
// defeitos de propósito numa CÓPIA do módulo e confere que o teste FALHA em cada um. As cópias ficam em saida/copias_contratos/, nunca em src/. Defeito que passa = teste fraco.
// Como rodar: node plantar_defeitos_faltas_embalagem.mjs   (um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });

const TESTE = 'teste_faltas_da_embalagem_regras.mjs';
const MODULOS = {
  faltas: { arquivo: 'FaltasDaEmbalagem.ts', variavel: 'MODULO_FALTAS' },
  volumes: { arquivo: 'VolumesDaEmbalagem.ts', variavel: 'MODULO_VOLUMES' },
};

const DEFEITOS = [
  // ── a conta do que falta ──
  ['fa', 'faltas', 'a leitura das remessas que falhou deixa de travar', "if (e.vendaEnvio && e.erroRemessas) {", "if (false) {"],
  ['fb', 'faltas', 'o limite de unidades vira "menor que o saldo" (enviar tudo deixa de valer)', "e.unidades <= e.saldo", "e.unidades < e.saldo"],
  ['fc', 'faltas', 'zero unidades passa a valer', "e.unidades >= 1 &&", "e.unidades >= 0 &&"],
  ['fd', 'faltas', 'a recusa das unidades deixa de ser a caixa de aviso', "via: 'alert', alvo: 'alm-unidades',", "via: 'atencao', alvo: 'alm-unidades',"],
  ['fe', 'faltas', 'a data do envio passa a valer também na venda composta', "if (remessaDaOp && e.erroData)", "if (e.vendaEnvio && e.erroData)"],
  ['ff', 'faltas', 'os itens faltando passam a valer fora da venda para envio', "if (remessaDaOp && e.erroFaltando)", "if (e.erroFaltando)"],
  ['fg', 'faltas', 'serial sem produto deixa de ser recusado', "if (semProduto >= 0) poe(", "if (false) poe("],
  ['fh', 'faltas', 'a lista pronta volta a ser opcional na parte do Almoxarifado', "if (e.auto) {", "if (e.auto && e.serialObrigatorio) {"],
  ['fi', 'faltas', 'o texto da lista pronta não distingue 1 item de vários', "${vazias.length === 1 ? 'item' : 'itens'}", "itens"],
  ['fj', 'faltas', 'o campo do serial que falta é sempre o primeiro da lista', "alvo: `alm-serial-${vazias[0].i}`", "alvo: 'alm-serial-0'"],
  ['fk', 'faltas', 'um serial por unidade passa a aceitar um a menos... e um a mais (<=)', "comSerial.length < e.unidades", "comSerial.length <= e.unidades"],
  ['fl', 'faltas', 'o serial digitado à mão é exigido até onde não é obrigatório', "if (!e.auto && e.serialObrigatorio && comSerial.length < e.unidades)", "if (!e.auto && comSerial.length < e.unidades)"],
  ['fm', 'faltas', 'a frase do serial confunde remessa e venda inteira', "e.comRemessa ? `são ${e.unidades} unidade(s) nesta remessa`", "!e.comRemessa ? `são ${e.unidades} unidade(s) nesta remessa`"],
  ['fn', 'faltas', 'o serial da embalagem comum é exigido até onde não é obrigatório', "} else if (e.serialObrigatorio && vazio(e.seriaisTexto)) {", "} else if (vazio(e.seriaisTexto)) {"],
  ['fo', 'faltas', 'a frase do serial confunde quem tem lista de separação', "e.temConferencia ? 'Informe o número de série de pelo menos", "!e.temConferencia ? 'Informe o número de série de pelo menos"],
  ['fp', 'faltas', 'a explicação da separação deixa de travar', "if (e.erroConferencia) poe(", "if (false) poe("],
  ['fq', 'faltas', 'a pendência de fabricação deixa de ser um aviso vermelho', "via: 'erro', alvo: 'alm-bloco-separar'", "via: 'atencao', alvo: 'alm-bloco-separar'"],
  ['fr', 'faltas', 'a saída conjunta deixa de travar', "if (e.erroSaidaConjunta) poe(", "if (false) poe("],
  ['fs', 'faltas', 'o volume incompleto aparece no passo Separar', "poe({ chave: 'volume', bloco: 'embalar'", "poe({ chave: 'volume', bloco: 'separar'"],
  ['ft', 'faltas', 'o campo da altura rola para um id que não existe', "altura: 'alt'", "altura: 'altura'"],
  ['fu', 'faltas', 'o CEP e a cidade que faltam deixam de travar', "if (e.faltasCep.length) {", "if (false) {"],
  ['fv', 'faltas', 'o frete sem resposta deixa de travar', "if (!e.freteResponsavel) {", "if (false) {"],
  ['fw', 'faltas', 'o endereço completo é exigido também com frete do cliente', "if (e.exigeEndereco && e.faltasEndereco.length) {", "if (e.faltasEndereco.length) {"],
  ['fz', 'faltas', 'o endereço aparece duas vezes na linha', "(vistas.has(f.chave) ? false : (vistas.add(f.chave), true))", "true"],
  ['ga', 'faltas', 'as fotos nunca ficam "prontas"', "b.opcional ? (fotos > 0 ? 'pronto' : 'opcional')", "b.opcional ? 'opcional'"],
  ['gb', 'faltas', 'as fotos só ficam prontas com duas', "fotos > 0 ? 'pronto'", "fotos > 1 ? 'pronto'"],
  ['gd', 'faltas', 'a linha mostra duas faltas em vez de três', "maximo = 3", "maximo = 2"],
  ['ge', 'faltas', 'a linha esquece quantas ficaram de fora', "Math.max(0, unicas.length - maximo)", "0"],
  ['gf', 'faltas', 'a escolha da pessoa deixa de valer no destino', "if (escolhaDaPessoa !== null) return !escolhaDaPessoa;", ""],
  ['gg', 'faltas', 'o destino fica sempre recolhido', "return !(faltas || []).some(f => f.bloco === 'destino');", "return true;"],
  ['gh', 'faltas', 'o texto curto do endereço leva o parêntese comprido', ".map(semParenteses);", ";"],
  ['gi', 'faltas', 'o texto curto do endereço mostra só dois itens', "detalhe.slice(0, 3)", "detalhe.slice(0, 2)"],
  ['gj', 'faltas', 'a frase das unidades erra o saldo', "de 1 a ${e.saldo}.`", "de 1 a ${e.saldo + 1}.`"],
  ['gk', 'faltas', 'o produto sem serial continua valendo como linha de serial', "temSerialOuMotivo(x) && vazio(x?.produto)", "vazio(x?.produto)"],
  ['gl', 'faltas', 'a quantidade de seriais conta linha vazia', "const comSerial = (e.linhasSerial || []).filter(temSerialOuMotivo);", "const comSerial = (e.linhasSerial || []);"],
  ['go', 'faltas', 'o item marcado sem número deixa de travar a embalagem', "if (!e.vendaEnvio && e.faltaSerialMarcado) poe(", "if (false) poe("],
  ['gm', 'faltas', 'o passo "pronto" não exige zero faltas', "(faltam ? 'pendente' : 'pronto')", "'pronto'"],
  ['fx', 'faltas', 'o frete é conferido antes do volume (a ordem da tela se perde)', "  // ── Embalar ──", "  if (!e.freteResponsavel) poe({ chave: 'frete', bloco: 'destino', texto: 'quem paga o frete (CIF ou FOB)', via: 'alert', alvo: 'alm-frete', mensagem: 'x' });\n  // ── Embalar ──"],
  ['gn', 'faltas', 'o endereço conta duas vezes nos passos', "const unicas = faltasSemRepeticao(faltas);\n  return BLOCOS.map", "const unicas = faltas;\n  return BLOCOS.map"],
  // ── o volume incompleto ──
  ['va', 'volumes', 'peso zero em texto passa', "if (!positivo(c.peso)) return", "if (!c.peso) return"],
  ['vb', 'volumes', 'a medida que falta é sempre a altura', "!positivo(c.altura) ? 'altura' : !positivo(c.largura) ? 'largura' : 'comprimento'", "'altura'"],
  ['vc', 'volumes', 'o volume que falta é sempre o primeiro', "return { indice: i, campo: 'peso'", "return { indice: 0, campo: 'peso'"],
  ['vd', 'volumes', 'a mensagem do volume se perde', "faltaDeVolume(caixas)?.mensagem ?? ''", "''"],
  ['ve', 'volumes', 'a lista sem volume passa', "if (!lista.length) return {", "if (false) return {"],
  ['vf', 'volumes', 'o texto curto não diz de qual volume', "texto: `peso${de}` }", "texto: 'peso' }"],
  ['vg', 'volumes', 'só duas medidas bastam', "positivo(c.altura) && positivo(c.largura) && positivo(c.comprimento)", "positivo(c.altura) && positivo(c.largura)"],
  ['vh', 'volumes', 'o rótulo do volume único diz "Volume 1"', "lista.length > 1 ? `Volume ${i + 1}` : 'A embalagem'", "`Volume ${i + 1}`"],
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
for (const f of fs.readdirSync(COPIAS)) if (/^(FaltasDaEmbalagem|VolumesDaEmbalagem)\.[a-z]{2}\.ts$/.test(f)) fs.rmSync(path.join(COPIAS, f));
process.exit(naoPegos ? 1 : 0);
