// Prova que o teste das regras da Onda 0 do PCP (`teste_pcp_seguro_regras.mjs`) não é de enfeite: planta, UM DE CADA VEZ, defeitos de propósito numa CÓPIA de src/PcpSeguro.ts (e dos
// textos das telas que a fiação confere) e confere que o teste FALHA em cada um. As cópias ficam em saida/copias_contratos/, nunca em src/. Defeito que passa = teste fraco: reforce o teste, não apague o defeito.
// Como rodar: node plantar_defeitos_pcp_seguro.mjs   (um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(AQUI, '../../src');
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const ler = (arq) => fs.readFileSync(path.join(SRC, arq), 'utf8').replace(/\r\n/g, '\n');
const fonte = ler('PcpSeguro.ts');

// id, o que o defeito faz, o trecho que precisa aparecer UMA vez e o que entra no lugar
const DEFEITOS = [
  ['ra', 'o erro do banco não conta como erro', "  if (erro) return 'erro';\n", ''],
  ['rb', 'lista vazia vale como gravada (a OP movida seguia como "liberada")', "Array.isArray(gravadas) && gravadas.length > 0 ? 'gravou' : 'mudou'", "Array.isArray(gravadas) ? 'gravou' : 'mudou'"],
  ['rc', 'resposta fora do formato vale como gravada', "Array.isArray(gravadas) && gravadas.length > 0 ? 'gravou' : 'mudou'", "(gravadas as unknown[] | null)?.length !== 0 ? 'gravou' : 'mudou'"],
  ['rd', 'a OP que mudou não tem a frase própria', "  if (resultado === 'mudou') return FRASE_OP_MUDOU(numero);\n", ''],
  ['re', 'a frase de erro deixa de ser vermelha (sem "Não foi possível")', "return `Não foi possível ${descricao}:", "return `Falha ao ${descricao}:"],
  ['rf', 'erro vazio na frase de gravação sai sem texto', "${descricao}: ${erro || 'o banco recusou a gravação'}", "${descricao}: ${erro}"],
  ['rg', 'erro vazio na frase do lote sai sem texto', ": (erro || 'o banco recusou a gravação');", ": (erro);"],
  ['rh', 'o recado do lote não diz que o resto ficou como estava', "e as demais continuam como estavam. ", ". "],
  ['ri', 'o recado do lote não diz em que OP parou', "parou na OP ${numero} (${motivo})", "parou (${motivo})"],
  ['rj', 'o lote que parou por OP movida mostra o erro vazio', "const motivo = resultado === 'mudou' ?", "const motivo = false ?"],
  ['rk', 'uma etapa da triagem muda de grafia', "'Aguardando Almox', 'Kit OK - Aguardando PCP', 'Devolvida PCP'", "'Aguardando Almox', 'Kit OK - Aguardando PCP', 'Devolvida PCP', 'Devolvida Comercial'"],
  ['rl', 'OP de envio passa a poder ir à produção', "  if (ehEnvio) return false;\n", ''],
  ['rm', 'a marca de pendência libera em qualquer etapa (o defeito antigo)', "return o.status_geral === ETAPA_NA_FILA_DO_ALMOX && o.status_almox === KIT_COM_PENDENCIA;", "return o.status_almox === KIT_COM_PENDENCIA;"],
  ['rn', 'a OP na fila do Almoxarifado libera sem a pendência', "return o.status_geral === ETAPA_NA_FILA_DO_ALMOX && o.status_almox === KIT_COM_PENDENCIA;", "return o.status_geral === ETAPA_NA_FILA_DO_ALMOX;"],
  ['ro', 'o kit 100% deixa de liberar', "  if (o.status_geral === ETAPA_KIT_PRONTO) return true;\n", ''],
  ['rp', 'a embalagem libera OP que não é de envio', "=> ehEnvio && o.status_geral === ETAPA_KIT_PRONTO;", "=> o.status_geral === ETAPA_KIT_PRONTO;"],
  ['rq', 'a embalagem libera a OP de envio em qualquer etapa', "=> ehEnvio && o.status_geral === ETAPA_KIT_PRONTO;", "=> ehEnvio;"],
  ['rr', 'a OP nova da triagem deixa de pedir ação', "o.status_geral === ETAPA_DA_TRIAGEM_NOVA || podeLiberarProducao(o, ehEnvio)", "podeLiberarProducao(o, ehEnvio)"],
  ['rs', 'a embalagem deixa de pedir ação', "|| prontoParaEmbalagem(o, ehEnvio);", ";"],
  ['rt', 'o id da OP é comparado como veio (1 e "1" viram duas OPs)', "const ids = new Set(liberadas.map(o => String(o.id)));\n  return ops.filter(o => !ids.has(String(o.id)));", "const ids = new Set(liberadas.map(o => o.id));\n  return ops.filter(o => !ids.has(o.id));"],
  ['ru', 'a janela do kiting fecha mesmo com o lote parado no meio', "fechar: (liberadas.length > 0 || puladas.length > 0) && restantes.length === 0", "fechar: liberadas.length > 0 || puladas.length > 0"],
  ['rv', 'as unidades puladas continuam segurando a janela', "restantesDoLote(restantesDoLote(ops, liberadas), puladas)", "restantesDoLote(ops, liberadas)"],
  ['rw', 'só puladas e nenhuma liberada não fecha a janela', "(liberadas.length > 0 || puladas.length > 0) && restantes.length === 0", "liberadas.length > 0 && restantes.length === 0"],
  ['rx', 'a soma muda a lista da janela (muta a entrada)', "else mapa.set(k, { ...l });", "else mapa.set(k, l);"],
  ['ry', 'a linha do mesmo item com outro pai vira a mesma linha', "`${l?.pai_item_id || ''}|${l?.item_id", "`|${l?.item_id"],
  ['rz', 'o Conjunto Elétrico fica na lista depois da soma', "temConteudo(l) && !idsConjunto.includes(String(l?.item_id))), ...novas]", "temConteudo(l)), ...novas]"],
  ['sa', 'a soma troca a quantidade em vez de somar', "ja.quantidade = Number(ja.quantidade || 0) + Number(l.quantidade || 0);", "ja.quantidade = Number(l.quantidade || 0);"],
  ['sb', 'a mesma linha repetida na entrada conta duas vezes no aviso', "return new Set((novas || []).filter(l => temConteudo(l)).map(chaveLinha).filter(k => jaTem.has(k))).size;", "return (novas || []).filter(l => temConteudo(l)).map(chaveLinha).filter(k => jaTem.has(k)).length;"],
  ['sc', 'o aviso de soma conta o Conjunto Elétrico', "const jaTem = new Set((atuais || []).filter(l => temConteudo(l) && !idsConjunto.includes(String(l?.item_id))).map(chaveLinha));", "const jaTem = new Set((atuais || []).filter(l => temConteudo(l)).map(chaveLinha));"],
  ['sd', 'o aviso de soma conta a linha vazia', "const jaTem = new Set((atuais || []).filter(l => temConteudo(l) && !idsConjunto.includes(String(l?.item_id))).map(chaveLinha));\n  return new Set((novas || []).filter(l => temConteudo(l)).map(chaveLinha)", "const jaTem = new Set((atuais || []).filter(l => !idsConjunto.includes(String(l?.item_id))).map(chaveLinha));\n  return new Set((novas || []).map(chaveLinha)"],
  ['se', 'o retrato conta a linha vazia', "lista.filter(l => l && typeof l === 'object' && temConteudo(l))", "lista.filter(l => l && typeof l === 'object')"],
  ['sf', 'o retrato ignora a quantidade', "Number(l.quantidade) || 0]", "0]"],
  ['sg', 'o retrato ignora a descrição', "String(l.descricao ?? '').trim(), ", "'', "],
  ['sh', 'o retrato ignora a observação para o Almoxarifado', "o: String(obs ?? '').trim() }", "o: '' }"],
  ['si', 'o retrato conta o espaço em branco da observação', "o: String(obs ?? '').trim() }", "o: String(obs ?? '') }"],
  ['sj', 'o retrato quebra com o que o banco devolve (nulo)', "const lista = Array.isArray(linhas) ? (linhas as Livre[]) : [];", "const lista = (linhas as Livre[]);"],
  ['sk', 'a BOM conta como mexida antes de ficar pronta', "retratoDeQuandoAbriu != null && retratoDeQuandoAbriu !== retratoDaBom(linhas, obs)", "retratoDeQuandoAbriu !== retratoDaBom(linhas, obs)"],
  ['sl', 'a conferência com o banco vira do avesso', "retratoDeQuandoAbriu != null && retratoDeQuandoAbriu !== retratoDasLinhas(bomDoBancoAgora)", "retratoDeQuandoAbriu != null && retratoDeQuandoAbriu === retratoDasLinhas(bomDoBancoAgora)"],
  ['sm', 'sem ponto de partida afirma que a BOM mudou no banco', "retratoDeQuandoAbriu != null && retratoDeQuandoAbriu !== retratoDasLinhas(bomDoBancoAgora)", "retratoDeQuandoAbriu !== retratoDasLinhas(bomDoBancoAgora)"],
  ['sn', 'a frase da BOM que mudou não diz que substitui', "Gravar agora SUBSTITUI o que está lá", "Gravar agora muda o que está lá"],
  ['so', 'a frase da BOM que mudou não pergunta', "\\n\\nGravar mesmo assim?`;", "`;"],
  ['sp', 'a frase de várias OPs não corta a lista', "${numeros.length > 5 ? ', …' : ''}", "''"],
  ['sq', 'a frase da soma não diz quantas linhas', "já tem ${repetidas} linha(s)", "já tem linha(s)"],
  ['sr', 'a frase da BOM não salva não pergunta', "Fechar sem salvar?'", "Fechar.'"],
  ['ss', 'a etapa da fila do Almoxarifado muda de nome', "export const ETAPA_NA_FILA_DO_ALMOX = 'Aguardando Almox';", "export const ETAPA_NA_FILA_DO_ALMOX = 'Aguardando Almoxarifado';"],
  ['st', 'a etapa do kit pronto muda de nome', "export const ETAPA_KIT_PRONTO = 'Kit OK - Aguardando PCP';", "export const ETAPA_KIT_PRONTO = 'Kit OK';"],
  ['su', 'a marca da pendência ganha acento (deixa de ser o valor do banco)', "export const KIT_COM_PENDENCIA = 'Liberado com Pendencia';", "export const KIT_COM_PENDENCIA = 'Liberado com Pendência';"],
];

// defeitos nos textos das telas (a fiação): id, o que faz, arquivo, o trecho (uma vez) e o que entra no lugar
const DEFEITOS_DE_TELA = [
  ['ta', 'volta um alert() na tela do PCP', 'PCPTab.tsx', "mostrarAviso('Nenhuma unidade de envio deste lote está pronta para embalagem.', 'atencao');", "alert('Nenhuma unidade de envio deste lote está pronta para embalagem.');"],
  ['tb', 'o lote de produção perde a trava de uma ação por vez', 'PCPTab.tsx', "umaVez('lote-producao-' + ", "umaVez('lote-prod-' + "],
  ['tc', 'a reposição do Almoxarifado perde a trava', 'PCPTab.tsx', "umaVez('solicitacao-' + sol.id", "umaVez('solic-' + sol.id"],
  ['td', 'o botão de liberar volta à regra antiga (a marca vale em qualquer etapa)', 'PCPTab.tsx', "const podeLiberar = (o: Opl) => podeLiberarProducao(o, ehEnvio(o));", "const podeLiberar = (o: Opl) => !ehEnvio(o) && (o.status_geral === 'Kit OK - Aguardando PCP' || o.status_almox === 'Liberado com Pendencia');"],
  ['te', 'a demanda de fabricação volta a nascer para todas as unidades', 'PCPTab.tsx', "ops: liberadas, origem:", "ops, origem:"],
  ['tf', 'o Almoxarifado é avisado e o material reservado sem conferir a gravação', 'PCPTab.tsx', "if (r.resultado !== 'gravou') { avisarFalhaDaGravacao(r, opl, `liberar a OP ${opl.opl} para o Kiting`); return false; }", ""],
  ['tg', 'o lote do kiting reserva sem conferir se a OP ainda estava lá', 'PCPTab.tsx', "if (r.resultado === 'mudou') { puladas.push(opl); continue; }", ""],
  ['th', 'o aviso ao Almoxarifado deixa de conferir a linha devolvida', 'PCPTab.tsx', ".in('status_almox', PENDENCIAS_DO_KIT).select('id')", ".in('status_almox', PENDENCIAS_DO_KIT).select('opl')"],
  ['ti', 'a leitura da triagem perde etapas', 'PCPTab.tsx', "[...ETAPAS_DA_TRIAGEM]", "['Em Espera PCP']"],
  ['tj', 'a janela do kiting ignora as unidades puladas', 'PCPTab.tsx', "desfechoDoKiting(ops, liberadas, puladas)", "desfechoDoKiting(ops, liberadas)"],
  ['tk', 'o Cancelar da Configurar OP não pergunta', 'ConfigurarOp.tsx', "onClick={cancelar}", "onClick={onClose}"],
  ['tl', 'o salvar da BOM grava sem conferir a etapa e a linha', 'ConfigurarOp.tsx', "gravarSeAindaEstiver(o,", "gravarSemConferir(o,"],
  ['tm', 'o "Jogar na BOM" soma sem avisar que dobra', 'ConfigurarOp.tsx', "somarNaBom(novas, idsConj)", "setLinhas(atuais => somarLinhas(atuais, novas, idsConj))"],
  ['tn', 'o salvar da BOM não confere o que mudou no banco', 'ConfigurarOp.tsx', "bomMudouNoBanco(bomDasOpsAoAbrir", "bomMudouNoBancoX(bomDasOpsAoAbrir"],
  ['to', 'volta um alert() na Configurar OP', 'ConfigurarOp.tsx', "mostrarAviso('Selecione ao menos uma OP.', 'atencao')", "alert('Selecione ao menos uma OP.')"],
  ['tp', 'a devolução ao PCP deixa a marca do kit antigo', 'DevolverOp.tsx', "status_bom: null, status_almox: null, obs_almox: null,", "status_bom: null,"],
  ['tq', 'a devolução ao PCP apaga a conferência salva do kit', 'DevolverOp.tsx', "status_bom: null, status_almox: null, obs_almox: null,", "status_bom: null, status_almox: null, obs_almox: null, kit_conferencia: null,"],
  ['tr', 'o "Limpar a BOM" deixa de contar como mexida no clicar fora', 'OpItens.tsx', "data-acn-altera icone={mdiDeleteSweepOutline}", "icone={mdiDeleteSweepOutline}"],
  ['ts', 'o "Jogar na BOM" deixa de contar como mexido no clicar fora', 'AplicarEstrutura.tsx', 'className="acn-aep-bom" data-acn-altera', 'className="acn-aep-bom"'],
  ['tt', 'a Serralheria volta a sanar sem conferir a situação', 'PCPTab.tsx', "const r = await gravarSeAindaEstiver(opl, 'serralheria_status'", "const r = await gravarSemConferir(opl, 'serralheria_status'"],
];

const rodar = (extra) => spawnSync(process.execPath, [path.join(AQUI, 'teste_pcp_seguro_regras.mjs')], { env: { ...process.env, ...extra }, encoding: 'utf8' });

const base = rodar({});
if (base.status !== 0) { console.error('O teste já FALHA sem defeito nenhum; arrume antes.\n' + base.stdout + base.stderr); process.exit(2); }
console.log('sem defeito: o teste passa (' + base.stdout.trim().split('\n').pop() + ')');

const filtro = process.argv[2] ? new RegExp(process.argv[2]) : null;
let naoPegos = 0, plantados = 0;
const ids = new Set();
const relatar = (id, nome, r) => {
  plantados++;
  const falhas = (r.stderr.match(/^FALHOU:/gm) || []).length;
  const pego = r.status !== 0 && falhas > 0;
  console.log(`${pego ? 'PEGO    ' : 'NÃO PEGO'} ${id}  ${nome}${pego ? `  (${falhas} conferência(s) falharam)` : ''}`);
  if (!pego) naoPegos++;
};

for (const [id, nome, de, para] of DEFEITOS) {
  if (ids.has(id)) { console.error(`ID REPETIDO ${id}`); naoPegos++; continue; }
  ids.add(id);
  if (filtro && !filtro.test(id)) continue;
  const n = fonte.split(de).length - 1;
  if (n !== 1) { console.error(`PULADO ${id}: o trecho aparece ${n} vez(es) (precisa ser uma): ${de.slice(0, 70)}`); naoPegos++; continue; }
  const copia = path.join(COPIAS, `PcpSeguro.${id}.ts`);
  fs.writeFileSync(copia, fonte.replace(de, () => para));
  relatar(id, nome, rodar({ MODULO_PCP: copia }));
}
for (const [id, nome, arquivo, de, para] of DEFEITOS_DE_TELA) {
  if (ids.has(id)) { console.error(`ID REPETIDO ${id}`); naoPegos++; continue; }
  ids.add(id);
  if (filtro && !filtro.test(id)) continue;
  const texto = ler(arquivo);
  const n = texto.split(de).length - 1;
  if (n !== 1) { console.error(`PULADO ${id}: o trecho aparece ${n} vez(es) em ${arquivo} (precisa ser uma): ${de.slice(0, 70)}`); naoPegos++; continue; }
  const copia = path.join(COPIAS, `${arquivo}.${id}.txt`);
  fs.writeFileSync(copia, texto.replace(de, () => para));
  relatar(id, nome, rodar({ TELA_NOME: arquivo, TELA_ALTERNATIVA: copia }));
}
console.log(`\n${plantados} defeitos plantados, ${plantados - naoPegos} pegos` + (naoPegos ? `, ${naoPegos} NÃO PEGOS ou pulados` : ''));
process.exit(naoPegos ? 1 : 0);
