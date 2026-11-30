// Prova que o teste das regras das atas e contratos (`teste_contratos_regras.mjs`) não é de enfeite: planta, UM DE CADA VEZ, defeitos de propósito numa CÓPIA de src/ContratosAtas.ts
// (a cópia fica em saida/copias_contratos/, nunca em src/: nada do código de verdade é tocado) e confere que o teste FALHA em cada um. Defeito que passa = teste fraco: reforce o teste, não apague o defeito.
// Como rodar: node plantar_defeitos_contratos.mjs   (não precisa de servidor nem de navegador)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ORIGINAL = path.resolve(AQUI, '../../src/ContratosAtas.ts');
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const fonte = fs.readFileSync(ORIGINAL, 'utf8');

// id, o que o defeito faz (em português de processo), o trecho que precisa aparecer UMA vez e o que entra no lugar
const DEFEITOS = [
  ['ca', 'o dia 30 deixa de ser "até 30 dias" (passa para "31 a 60")', "if (d <= 30) return 'ate30';", "if (d < 30) return 'ate30';"],
  ['cb', 'o instrumento que vence hoje passa a contar como já vencido', "if (d < 0) return 'vencido';", "if (d <= 0) return 'vencido';"],
  ['cc', 'o instrumento encerrado ou suspenso passa a ter faixa de vencimento', "if (i.situacao !== 'em_vigor') return null;", ''],
  ['cd', 'o selo deixa de dizer "vence hoje"', "if (dias === 0) return 'vence hoje';", ''],
  ['ce', 'o fim da vigência no mesmo dia do início passa a ser recusado', 'if (ini && fim && fim < ini) return', 'if (ini && fim && fim <= ini) return'],
  ['cf', 'o formulário deixa de exigir a empresa que fatura', "if (f.empresa !== 'ACN' && f.empresa !== 'Detech') return", 'if (false) return'],
  ['cg', 'o valor global vai ao banco mesmo para quem não vê valores', 'if (comValor) p.valor_global = f.valor_global.trim();', 'p.valor_global = f.valor_global.trim();'],
  ['ch', 'o contrato passa a poder "aceitar adesão" (só a ata aceita)', "aceita_adesao: f.aceita_adesao && f.tipo === 'ata_srp',", 'aceita_adesao: f.aceita_adesao,'],
  ['ci', '"ACN e Detech" da licitação vira empresa que fatura do instrumento (não diz qual)', "empresa: empresa === 'ACN' || empresa === 'Detech' ? empresa : '',", 'empresa: empresa,'],
  ['cj', 'o título do processo da licitação vira o número do instrumento', 'orgao_gerenciador: t(l?.nome_projeto),', 'numero: t(l?.numero), orgao_gerenciador: t(l?.nome_projeto),'],
  ['ck', 'o instrumento encerrado aparece no filtro padrão da lista', "f.situacao === 'ativos' ? i.situacao === 'encerrado' :", "f.situacao === 'ativos' ? false :"],
  ['cl', 'a licitação Finalizada entra na fila "A cadastrar"', "return licitacoes.filter(l => l.status === 'Vencida' && !comInstrumento.has(l.id))", "return licitacoes.filter(l => (l.status === 'Vencida' || l.status === 'Finalizada') && !comInstrumento.has(l.id))"],
  ['cm', 'a licitação sem nenhum instrumento passa a ficar travada', "if (qtd <= 0) return '';", "if (qtd < 0) return '';"],
  ['cn', 'a lista deixa de pôr o que está em vigor antes do suspenso e do encerrado', "(a.situacao === 'em_vigor' ? 0 : 1) - (b.situacao === 'em_vigor' ? 0 : 1) || ", ''],
  ['co', 'a busca passa a achar o que casa com QUALQUER palavra (e não com todas)', 'if (!termos.every(x => texto.includes(x))) return false;', 'if (!termos.some(x => texto.includes(x))) return false;'],
  // (tirar só a conferência do DIA não muda nada: o mês já a cobre, pois o dia que passa de fim de mês vira o mês seguinte; por isso o defeito é aceitar qualquer data no formato)
  ['cp', 'o dia 31 de fevereiro passa a existir (qualquer data no formato vale)', 'return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];', 'return Number.isFinite(d.getTime());'],
  ['cq', 'o prazo de entrega passa a aceitar vírgula e ponto (não é número inteiro)', '!/^\\d{1,5}$/.test(f.prazo_entrega_dias.trim())', '!/^[\\d.,]+$/.test(f.prazo_entrega_dias.trim())'],
  ['cr', 'a busca deixa de olhar o texto da licitação de origem', 'licitacao?.numero, licitacao?.nome_projeto, licitacao?.orgao,', ''],
  ['cs', 'o número do selo da aba deixa de contar o instrumento já vencido', 'return c.vencido + c.ate30;', 'return c.ate30;'],
  ['ct', 'o selo do vencimento em até 30 dias deixa de ser vermelho', "if (f === 'vencido' || f === 'ate30') return 'erro';", "if (f === 'vencido') return 'erro';"],
  ['cu', 'a janela da licitação passa a listar instrumentos de outras licitações', 'instrumentos.filter(i => i.licitacao_id === licitacaoId)', 'instrumentos'],
  ['cv', 'o histórico passa a ignorar o texto pronto que o banco escreve', 'if (h.texto) return h.texto;', ''],
  ['cw', 'a mudança de situação deixa de aparecer no histórico', 'return h.situacao_de && h.situacao_para && h.situacao_de !== h.situacao_para ? ', 'return false ? '],
  ['cx', 'o histórico do cadastro passa a dizer "alterou"', "if (h.acao === 'criado') return 'cadastrou o instrumento';", ''],
];

const rodar = (modulo) => spawnSync(process.execPath, [path.join(AQUI, 'teste_contratos_regras.mjs')], { env: { ...process.env, MODULO_CONTRATOS_ATAS: modulo }, encoding: 'utf8' });

// 1) sem defeito o teste tem de passar (senão a prova não vale)
const base = rodar(ORIGINAL);
if (base.status !== 0) { console.error('O teste já FALHA sem defeito nenhum; arrume antes.\n' + base.stdout + base.stderr); process.exit(2); }
console.log('sem defeito: o teste passa (' + base.stdout.trim().split('\n').pop() + ')');

// 2) um defeito de cada vez
const filtro = process.argv[2] ? new RegExp(process.argv[2]) : null;
let naoPegos = 0, plantados = 0;
for (const [id, nome, de, para] of DEFEITOS) {
  if (filtro && !filtro.test(id)) continue;
  const n = fonte.split(de).length - 1;
  if (n !== 1) { console.error(`PULADO ${id}: o trecho aparece ${n} vez(es) em ContratosAtas.ts (precisa ser uma): ${de.slice(0, 70)}`); naoPegos++; continue; }
  const copia = path.join(COPIAS, `ContratosAtas.${id}.ts`);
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
