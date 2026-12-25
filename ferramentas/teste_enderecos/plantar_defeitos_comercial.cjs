// Planta defeitos nas regras das Ondas 0 a 4 do PLANO_COMERCIAL.md (portas do funil, venda ganha, desmembrar, devolução do Fiscal, avisos, e-mail e gravações conferidas), um de cada vez,
// roda o teste de regra (Vitest) e confere que cada um é pego. Os arquivos voltam ao normal no fim, aconteça o que acontecer.
// Da raiz do projeto: node ferramentas/teste_enderecos/plantar_defeitos_comercial.cjs [parte do nome do arquivo, para rodar só ele]
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const raiz = path.resolve(__dirname, '..', '..');

const casos = [
  ['src/PortasDoFunil.ts', 'portas_do_funil', [
    ['perder passa a pedir contato', "if (!isPerdido(destino) && !isDesistencia(destino) && !contatoOk) return 'contato';", "if (!contatoOk) return 'contato';"],
    ['enviado sem janela', "if (destino?.tipo === 'enviado') return 'enviado';", "if (false) return 'enviado';"],
    ['ganho sem perguntar a empresa', "if (isGanho(destino)) return 'empresa';", "if (false) return 'empresa';"],
    ['perda sem motivo', "if (isPerdido(destino)) return 'perda';", "if (false) return 'perda';"],
    ['checklist não segura', "return temObrigatorioPendente ? 'checklist' : 'livre';", "return 'livre';"],
    ['card novo não passa pela porta', "return portaDaMudanca({ destino, contatoOk: true, temObrigatorioPendente: false });", "return 'livre';"],
    ['item opcional segura', "return itens.some(i => !!i.obrigatorio && !feitos", "return itens.some(i => !feitos"],
  ]],
  ['src/VendaGanha.ts', 'venda_ganha', [
    ['PV vazio passa', "if (!t) return 'Informe o número do PV (até 4 dígitos).';", "if (!t) return '';"],
    ['PV zero passa', "if (/^0+$/.test(t)) return", "if (false) return"],
    ['não soma o mesmo item', "atual.quantidade = Math.round((atual.quantidade + qtdDe(i.quantidade)) * 1000) / 1000;", ""],
    ['soma o que outro setor separa', "}|${i.setor || ''}`;", "}`;"],
    ['divide o que não dá exato', "(carros > 1 && Number.isInteger(total / carros) ? total / carros : total);", "(carros > 1 ? total / carros : total);"],
    ['não divide nada', "(carros > 1 && Number.isInteger(total / carros) ? total / carros : total);", "(total);"],
    ['o aviso do que não divide não fica vermelho', "erro: naoDividem.length > 0 || !!f.erroSetor };", "erro: !!f.erroSetor };"],
    ['o aviso do setor não lido some', "if (f.erroSetor) texto +=", "if (false) texto +="],
    ['refaz a quantidade que a pessoa digitou', "m.carros === Math.max(1, carros) || qtdDe(i.quantidade) !== m.qtd) return i;", "m.carros === Math.max(1, carros)) return i;"],
    ['não refaz ao mudar os carros', "    mudou = true;\n    return comMarca(i, m.total, carros);", "    return i;"],
    ['lista nova mesmo sem mudar', "return mudou ? saida : itens;", "return saida;"],
    ['o que já foi dividido é acusado', "return !!m && m.carros > 1 && qtdDe(i.quantidade) === m.qtd && Number.isInteger(m.total / m.carros);", "return false;"],
    ['o total que não dividiu passa por dividido', "qtdDe(i.quantidade) === m.qtd && Number.isInteger(m.total / m.carros);", "qtdDe(i.quantidade) === m.qtd;"],
    ['o que não dividiu some do aviso', "qtdDe(i.quantidade) === m.qtd && !Number.isInteger(m.total / m.carros); })", "false; })"],
    ['a marca vai ao banco', "const { da_formacao: _marca, ...resto } = i;", "const resto = i;"],
    ['carregar de novo repete o digitado à mão', "daFormacao.filter(i => !tem.has(chaveDoItemVendido(i)))", "daFormacao"],
    ['OP da licitação não conta', "|| (!!card.licitacao_processo_id && chaves.has(`lic:${card.licitacao_processo_id}`));", ";"],
    ['o selo aparece sem a leitura', "ganho && lidas && !temOpOuOs;", "ganho && !temOpOuOs;"],
  ]],
  ['src/MudancaDeVenda.ts', 'mudanca_de_venda', [
    ['chassi trava', "'quantidade', 'tipo_projeto', 'frete_responsavel'];", "'quantidade', 'tipo_projeto', 'frete_responsavel', 'chassi'];"],
    ['CIF/FOB não trava', "'quantidade', 'tipo_projeto', 'frete_responsavel'];", "'quantidade', 'tipo_projeto'];"],
    ['parte embalada não fecha o kit', "return !!partes && typeof partes === 'object' && Object.keys(partes).length > 0;", "return false;"],
    ['devolvida ao Comercial conta como fechada', "'Devolvida PCP', 'Devolvida Comercial',", "'Devolvida PCP',"],
    ['gerente é barrado', "if (ehGerente || !travados.length || !kitFechado(op)) return '';", "if (!travados.length || !kitFechado(op)) return '';"],
    ['motivo até antes do kit', "ehGerente && camposTravados(mudados).length > 0 && kitFechado(op);", "ehGerente && camposTravados(mudados).length > 0;"],
    ['avisa a OP encerrada', "return !!s && s !== 'Devolvida Comercial' && !ETAPAS_ENCERRADAS.includes(s);", "return !!s;"],
    ['PCP não sabe da lista liberada', "if (String(op.status_bom || '') === 'BOM Liberado' && !setores.some(x => x.aba === 'pcp')) setores.push(PCP);", ""],
    ['Fiscal não é avisado', "if (ETAPAS_NO_FISCAL.includes(s)) setores.push(FISCAL);\n  else if", "if"],
    ['data fica em inglês', "return dia && campo !== 'quantidade' ? `${dia[3]}/${dia[2]}/${dia[1]}` : t;", "return t;"],
    ['código do veículo no histórico', ".filter(k => !(k === 'veiculo_id' && 'modelo' in mudados))", ".filter(k => !!k)"],
    ['frete sem número novo não acusa', "return !!linha(frete.destino_endereco) && linha(frete.destino_endereco) !== linha(destinoDoFrete(op).destino_endereco);", "return false;"],
    ['frete sem CEP acusa', "if (!cepFrete || !cepOp) return false;", "if (!cepOp) return false;"],
    ['pedido respondido segue aberto', "if (texto.startsWith(corrigido)) return null;", ""],
  ]],
  ['src/CancelamentoVenda.ts', 'cancelamento_venda', [
    ['OP faturada vai ao cancelamento', "['Faturado', 'Faturado e Disponivel para Entrega', 'Cancelado'];", "['Cancelado'];"],
    ['pede duas vezes', "&& !o.cancel_pedido_em);", ");"],
    ['a janela fica calada', "if (!ops.length) return '';", "return '';"],
    ['lista sem cortar', "return n.length <= 6 ? n.join(', ')", "return true ? n.join(', ')"],
  ]],
  ['src/PausaDaOpRegras.ts', 'mudanca_de_venda', [
    ['o autor se avisa', "&& String(u.id) !== String(d.autorId) && (", "&& ("],
    ['a conta de teste recebe', "&& !/^zzteste/i.test(String(u.nome || ''))", ""],
    ['Admin sem responsabilidade recebe', "u.perfil !== 'Admin' && Array.isArray", "Array.isArray"],
  ]],
  ['src/VendasEsperando.ts', 'vendas_esperando', [
    ['o card não é a venda', "String(op.crm_oportunidade_id || '') || baseOplDe(op.opl || '')", "baseOplDe(op.opl || '')"],
    ['o vendedor não conta', "|| ehEu(usuario, op, 'vendedor');", ";"],
    ['quem abriu conta mesmo com responsável', "if (String(op.responsavel_comercial || '').trim() || String(op.vendedor || '').trim()) return", "if (false) return"],
    ['o gerente vê só as dele', "ehAdminOuGerente(usuario);", "false;"],
    ['conta fim de semana', "semana !== 0 && semana !== 6 && !ehFeriado(dia)", "!ehFeriado(dia)"],
    ['conta feriado', "semana !== 0 && semana !== 6 && !ehFeriado(dia)", "semana !== 0 && semana !== 6"],
    ['conta o dia da entrada', "dia.setDate(dia.getDate() + 1); dia <= fim;", "; dia <= fim;"],
    ['sem data vira zero', "dias: idades.length ? Math.max(...idades) : null", "dias: idades.length ? Math.max(...idades) : 0"],
    ['a mais nova no lugar da mais antiga', "Math.max(...idades)", "Math.min(...idades)"],
    ['frase sem as minhas', "${todas ? '' : (r.vendas === 1 ? ' sua' : ' suas')}", ""],
  ]],
  ['src/LiberarFiscalVenda.ts', 'liberar_fiscal_venda', [
    ["documento vazio se espalha", "return (doc.length === 11 || doc.length === 14) && documentoValido(doc);", "return true;"],
    ["documento inválido se espalha", "&& documentoValido(doc);", ";"],
    ["sem nome também vale", "if (!f || !f.cliente_nome.trim()) return false;", "if (!f) return false;"],
    ["a ligação vazia apaga a das outras", "if (f.cliente_id) c.cliente_id = f.cliente_id;", "c.cliente_id = f.cliente_id;"],
    ["a razão social vazia apaga a das outras", "if (f.razao_social_faturamento.trim()) c.razao_social_faturamento", "c.razao_social_faturamento"],
    ["o CNPJ da nota vazio ou errado se espalha", "if (soDigitos(f.cnpj_faturamento) && documentoValido(soDigitos(f.cnpj_faturamento))) c.cnpj_faturamento", "c.cnpj_faturamento"],
    ["documento com pontos vai ao banco", "k === 'cliente_documento' || k === 'cnpj_faturamento' ? soDigitos(v) : String(v).trim()", "String(v).trim()"],
    ["leva a quem já tem nota", "!o.numero_nf && !o.numero_nf_servico && !o.data_emissao_nf &&", ""],
    ["leva a cancelada", "'Faturado e Disponivel para Entrega', 'Cancelado']", "'Faturado e Disponivel para Entrega']"],
    ["ela mesma entra", "o.id === origem.id || ", ""],
    ["a de outro card entra", "if (card && outro) return outro === card;", "if (card && outro === card) return true;"],
    ["o card não casa", "if (card && outro) return outro === card;", "if (card && outro && outro !== card) return false;"],
    ["o número não casa", "return chaveDaVenda({ opl: o.opl }) === numero;", "return false;"],
  ]],
  ['src/DesmembrarOp.ts', 'desmembrar_op', [
    ['desmembra depois do PCP', "if (!ETAPAS_QUE_DESMEMBRAM.includes(String(status || ''))) {", "if (false) {"],
    ['desmembra sem ver valores', "if (!veValores) return", "if (false) return"],
    ['unidade de lote desmembra de novo', "if (/\\/\\d+$/.test(String(numero || '').trim())) return", "if (false) return"],
    ['unidade nova com o chassi da original', "chassi: null as string | null,", "chassi: undefined,"],
    ['unidade devolvida volta ao PCP', "const status = incompleta ? 'Devolvida Comercial' : String(original.status_geral || 'Em Espera PCP');", "const status = incompleta ? 'Devolvida Comercial' : 'Em Espera PCP';"],
    ['incompleta vai ao PCP', "const incompleta = faltam.length > 0;", "const incompleta = false;"],
    ['o valor não é dividido', "const total = dividirValorEmUnidades(valores.valor_total, quantidade);", "const total = Array(quantidade).fill(valores.valor_total);"],
  ]],
  ['src/VoltaAoComercial.ts', 'volta_ao_comercial', [
    ['o gerente fica de fora', "for (const u of [...donos, ...gerentes]) {", "for (const u of donos) {"],
    ['avisa a própria pessoa', "|| (autorId && id === String(autorId))", ""],
    ['conta de teste recebe', "&& !ehContaDeTeste(u)", ""],
  ]],
  ['src/Devolucao.ts', 'volta_ao_comercial', [
    ['o Fiscal usa as categorias de sempre', "destino !== 'comercial' ? null : setorOrigem === 'PCP' ? CATEGORIAS_DO_COMERCIAL : setorOrigem === 'Fiscal' ? CATEGORIAS_DO_FISCAL : null;", "destino !== 'comercial' ? null : setorOrigem === 'PCP' ? CATEGORIAS_DO_COMERCIAL : null;"],
  ]],
  ['src/EmailAoFiscalTexto.ts', 'email_ao_fiscal', [
    ['o texto digitado vira código', "<td>${escHtml(o.cliente_nome || '—')}</td>", "<td>${o.cliente_nome || '—'}</td>"],
    ['só a primeira OP no e-mail', "const linhas = ops.map(", "const linhas = ops.slice(0, 1).map("],
    ['o reenvio sai como liberação', "return reenvio ? `${quais}", "return false ? `${quais}"],
  ]],
  ['src/GravarDoComercial.ts', 'gravar_do_comercial', [
    ['o card muda mesmo movido por outro', "consulta = card.estagio_id ? consulta.eq('estagio_id', card.estagio_id) : consulta.is('estagio_id', null);", ""],
    ['"0 linhas" vale como gravado', "return { erro: data?.length ? '' : FRASE_CARD_MUDOU };", "return { erro: '' };"],
    ['os itens se regravam sem conferir', "if (!itensIguais(atual.itens_vendidos, antes)) return { erro: FRASE_ITENS_MUDARAM };", ""],
    ['leitura recusada grava assim mesmo', "if (erroLer) return { erro:", "if (false) return { erro:"],
  ]],
  ['src/DataPrometida.ts', 'data_prometida', [
    ['vence no próprio dia', "data < hoje ? 'vencida'", "data <= hoje ? 'vencida'"],
    ['previsão igual avisa', "previsao && previsao > data ?", "previsao && previsao >= data ?"],
    ['entregue continua em risco', "encerrada ? null : data < hoje", "false ? null : data < hoje"],
    ['referência passada avisa', "referencia > hoje && previsao > referencia", "previsao > referencia"],
    ['carro que chegou ainda usa a previsão', "op.veiculo_chegou_em ? null : diaDe(op.data_chegada_veiculo)", "diaDe(op.data_chegada_veiculo)"],
    ['o vendedor não muda', " || ehEu(usuario, op, 'vendedor')", ""],
    ['dias onde não há carro', "op.tipo_projeto !== TIPO_VENDA_ENVIO && !soEnvio(op.fluxo_entrega || '');", "true;"],
    ['motivo de uma letra passa', "f.motivo.trim().length < 5", "f.motivo.trim().length < 1"],
    ['grava a mesma data', "if (igual) return 'Essa já é a data prometida da OP.';", ""],
    ['não manda o que a tela viu', "p_data_vista: (diaDe(op.data_prometida) as unknown) as string,", "p_data_vista: null as unknown as string,"],
    ['dias pelo fuso errado', "{ timeZone: 'America/Sao_Paulo' }", "{ timeZone: 'UTC' }"],
    ['pergunta sem dia parado', "temPrometida(o) && diasParados(o.pausa_comercial_em, hoje) > 0", "temPrometida(o)"],
    ['card sem risco vira risco', "o.crm_oportunidade_id && emRisco(o, hoje)", "o.crm_oportunidade_id"],
    ['fábrica pronta continua em risco', "!pronta && previsao && previsao > data", "previsao && previsao > data"],
    ['a pergunta diz só o maior número', "? String(parados[0]) :", "? String(Math.max(...parados)) : String(Math.max(...parados)) ||"],
    ['lote traz quem já chegou', "return (lista || []).filter(u => motivoQueNaoAciona(u) === null);", "return lista || [];"],
  ]],
];

const SO = process.argv[2] || '';
let pegos = 0, semAlvo = 0, total = 0;
for (const [arquivo, teste, lista] of casos.filter(c => c[0].includes(SO))) {
  const alvo = path.join(raiz, arquivo);
  const guardado = fs.readFileSync(alvo);
  const limpo = guardado.toString('utf8').replace(/\r\n/g, '\n');
  total += lista.length;
  try {
    for (const [nome, de, para] of lista) {
      const partes = limpo.split(de);
      if (partes.length !== 2) { semAlvo++; console.log('NÃO APLICÁVEL (' + (partes.length - 1) + '): ' + nome); continue; }
      fs.writeFileSync(alvo, partes.join(para));
      const r = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', `src/__tests__/regras/${teste}.test.ts`], { cwd: raiz, encoding: 'utf8', timeout: 180000 });
      if (r.status !== 0) pegos++; else console.log('ESCAPOU — ' + nome);
    }
  } finally {
    fs.writeFileSync(alvo, guardado);
  }
}
console.log(`\n${pegos} de ${total} defeitos pegos${semAlvo ? ` (${semAlvo} sem alvo)` : ''}`);
process.exit(pegos === total ? 0 : 1);
