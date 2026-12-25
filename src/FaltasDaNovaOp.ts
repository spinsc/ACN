// Tudo o que falta na Nova OP / OS, de uma vez (PLANO_COMERCIAL 6.2, 25/12/2026): antes a janela dizia um erro por vez. Puro: as frases são as que a tela já dizia, na mesma ordem.
// O que só se sabe lendo o banco (itens sem código, perguntas do carro, CEP, número repetido) continua sendo conferido ao salvar.

export type FaltaDaNovaOp = { chave: string; curto: string; mensagem: string; releiaOVeiculo?: boolean };

export type EntradaDaNovaOp = {
  tipo: string;
  empresa: string; cliente: string; faltaDocumento: string | null;
  numeroDaOp: string; semPv: boolean;
  descricaoDoProblema: string; valorTotalInvalido: string | null;   // o texto digitado, quando não é número
  erroDosDias: string | null;                                       // só quando há unidade de adaptação
  faltaPrazoDeEnvio: boolean; fluxoMisto: boolean;
  erroDoServico: string | null;                                     // só "somente serviço de terceiro"
  responsavel: string; fluxo: string; erroDosGrupos: string | null; origemDaVenda: string;
  veiculo: {
    erroAoConferir: string; conferindo: boolean; radio: boolean;
    conferindoMisto: boolean; erroNoMisto: string; semNoMisto: string[];   // unidades (01, 02…) sem veículo obrigatório no lote misto
    faltaNoCarro: 'nao' | 'cabecalho' | 'unidade';
  };
  quantidade: string; valoresInvalidos: [string, string][];   // [rótulo, texto digitado]
  pv: { erro: string; conferindo: boolean };
  faltaQuemPagaOFrete: boolean; faltaSomarFrete: boolean;
  faltaNoEndereco: string[];
  semItens: boolean;
};

const listaEmTexto = (l: string[]) => (l.length <= 1 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}`);

export function faltasDaNovaOp(e: EntradaDaNovaOp): FaltaDaNovaOp[] {
  const faltas: FaltaDaNovaOp[] = [];
  const falta = (chave: string, curto: string, mensagem: string, extra?: Partial<FaltaDaNovaOp>) => faltas.push({ chave, curto, mensagem, ...extra });
  const op = e.tipo === 'OP';
  const os = e.tipo === 'OS';

  if (!e.empresa) falta('empresa', 'a empresa', 'Escolha a empresa (ACN ou Detech).');
  if (!e.cliente.trim()) falta('cliente', 'o cliente', 'Informe o cliente.');
  if (e.faltaDocumento) falta('documento', 'o CPF/CNPJ', e.faltaDocumento);
  if (op && !e.numeroDaOp.trim()) falta('numero', e.semPv ? 'o número da OP' : 'o pedido de venda', e.semPv ? 'Informe o número da OP.' : 'Informe o pedido de venda (4 dígitos) ou marque "OP sem pedido de venda".');
  if (os && !e.descricaoDoProblema.trim()) falta('problema', 'a descrição do problema', 'Descreva o problema/serviço.');
  if (os && e.valorTotalInvalido !== null) falta('valor', 'o valor total', `Valor Total inválido: "${e.valorTotalInvalido.trim()}". Use só números, por exemplo 450 ou 1.450,50.`);
  if (e.erroDosDias) falta('dias', 'os dias depois da chegada', e.erroDosDias);
  if (e.faltaPrazoDeEnvio) falta('prazo', 'o prazo de entrega', e.fluxoMisto ? 'Informe o prazo de entrega (data) das unidades de envio.' : 'Informe o prazo de entrega.');
  if (e.erroDoServico) falta('servico', 'o serviço de terceiro', e.erroDoServico);
  if (!e.responsavel.trim()) falta('responsavel', 'o responsável', 'Informe o responsável.');
  if (!op) return faltas;

  if (!e.fluxo && !e.fluxoMisto) falta('fluxo', 'o fluxo de entrega', 'Selecione o Fluxo de Entrega.');
  if (e.fluxoMisto && e.erroDosGrupos) falta('grupos', 'os fluxos dos grupos', e.erroDosGrupos);
  if (!e.origemDaVenda) falta('origem', 'a origem da venda', 'Informe a origem da venda: Licitação ou Venda direta.');
  const v = e.veiculo;
  if (v.erroAoConferir) falta('veiculo', 'conferir o veículo', `Não foi possível conferir se este tipo de venda exige o veículo (${v.erroAoConferir}). Toque em "Tentar de novo" antes de criar a OP.`);
  else if (!v.radio && v.conferindo) falta('veiculo', 'conferir o veículo', 'Aguarde um instante: conferindo se este tipo de venda exige o veículo.');
  if (e.fluxoMisto && !v.radio) {
    if (v.conferindoMisto) falta('veiculoMisto', 'conferir o veículo', 'Aguarde um instante: conferindo se este tipo de venda exige o veículo.');
    else if (v.erroNoMisto) falta('veiculoMisto', 'conferir o veículo', `Não foi possível conferir se este tipo de venda exige o veículo (${v.erroNoMisto}). Tente de novo em instantes.`, { releiaOVeiculo: true });
    else if (v.semNoMisto.length) falta('veiculoMisto', 'o veículo', `Este tipo de venda exige o veículo. Falta escolher o veículo da(s) unidade(s): ${v.semNoMisto.join(', ')}.`);
  }
  if (v.faltaNoCarro === 'cabecalho') falta('veiculo2', 'o veículo', 'Este tipo de venda exige o veículo. Escolha o veículo do catálogo (ou cadastre no "+ Novo").');
  else if (v.faltaNoCarro === 'unidade') falta('veiculo2', 'o veículo de cada carro', 'Há unidade do lote sem veículo. Escolha o veículo de cada carro.');
  if (!/^\d+$/.test(e.quantidade.trim()) || parseInt(e.quantidade) < 1) falta('quantidade', 'a quantidade', 'Informe a quantidade: um número inteiro, de 1 em diante.');
  for (const [rotulo, texto] of e.valoresInvalidos) falta(`valor:${rotulo}`, rotulo.toLowerCase(), `${rotulo} inválido: "${texto.trim()}". Use só números, por exemplo 45000 ou 45.000,50.`);
  if (e.pv.erro) falta('pv', 'conferir o pedido de venda', `Não foi possível conferir o pedido de venda no CRM (${e.pv.erro}). Toque em "Tentar de novo" antes de criar a OP.`);
  else if (e.pv.conferindo) falta('pv', 'conferir o pedido de venda', 'Aguarde um instante: conferindo o pedido de venda no CRM.');
  if (e.faltaQuemPagaOFrete) falta('frete', 'quem paga o frete', 'Informe quem paga o frete: CIF (empresa) ou FOB (cliente).');
  if (e.faltaSomarFrete) falta('somar', 'se o frete soma no valor', 'Responda se o frete cotado soma ao valor cobrado do cliente (Sim ou Não).');
  if (e.faltaNoEndereco.length) falta('endereco', 'o endereço de entrega', `Frete por conta da empresa: informe o endereço de entrega, é com ele que a Logística cota o frete. Falta: ${listaEmTexto(e.faltaNoEndereco)}.`);
  if (e.semItens) falta('itens', 'os itens vendidos', 'Informe pelo menos 1 item vendido (o que o PCP vai receber para esta OP).');
  return faltas;
}

/** A linha do rodapé: as primeiras e "e mais N" (frases repetidas contam uma vez). */
export function linhaDeFaltasDaNovaOp(faltas: FaltaDaNovaOp[], maximo = 4): { mostradas: string[]; restantes: number; total: number } {
  const unicas = [...new Set(faltas.map(f => f.curto))];
  return { mostradas: unicas.slice(0, maximo), restantes: Math.max(0, unicas.length - maximo), total: unicas.length };
}
