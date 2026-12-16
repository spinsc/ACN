import { describe, expect, it } from 'vitest';
import {
  destinoNaOp, eventoDoEnderecoAjustado, juntarPartes, linhaDaRemessa, pedidoDeFrete, pedidoDeFreteDaVendaComposta,
  recadoDaEmbalagem, recadoDaUltimaParte, statusDepoisDaEmbalagem, parteDaEmbalagem, textoDaPrimeiraParte, textoDoFrete, type FormDaEmbalagem,
} from '../../PlanoDaEmbalagem';
import type { Opl } from '../../OpTipo';
import type { UsuarioLogado } from '../../UsuarioLogado';

// O que a janela "Embalar e enviar" grava (plano do Almoxarifado, 6.7). Dados inventados; as contas estão feitas à mão.
const op: Opl = {
  id: 'op-1', opl: 'A9901.2612', status_geral: 'Aguardando Embalagem', cliente_nome: 'ZZ CLIENTE', fluxo_entrega: 'envio_material',
  tipo_projeto: 'Radio', quantidade: 5, data_prevista_entrega: '2027-01-05',
  destino_cep: '88130-000', destino_cidade: 'Cidade Um', destino_uf: 'SC', destino_logradouro: 'Rua A', destino_numero: '10',
};
const usuario = { nome: 'ZZ PESSOA', email: 'zz@teste.acn.invalid' } as UsuarioLogado;
const form: FormDaEmbalagem = {
  destino_cidade: ' Cidade Um ', destino_uf: 'SC', destino_cep: '88130000', destino_logradouro: ' Rua A ', destino_numero: '10',
  frete_responsavel: 'CIF', observacoes: 'frágil', peso_total: '12,5', volumes: '2', altura: '20', largura: '30', comprimento: '50',
  caixas: [{ peso: '10', altura: '20', largura: '30', comprimento: '50' }, { peso: '2,5', altura: '10', largura: '10', comprimento: '10' }],
};
const base = { seguraNoGrupo: false, comRemessa: false, segura: false, semPedidoDeFrete: false, fretesAbertos: 0 };

describe('para onde a OP vai depois de embalada', () => {
  it('a empresa paga o frete: cotação; o cliente paga: liberação comercial', () => {
    expect(statusDepoisDaEmbalagem(op, base)).toBe('Aguardando Cotacao Frete');
    expect(statusDepoisDaEmbalagem(op, { ...base, semPedidoDeFrete: true })).toBe('Aguardando Liberacao Comercial');
  });
  it('saída conjunta com frete do cliente: a etapa não muda', () => {
    expect(statusDepoisDaEmbalagem(op, { ...base, seguraNoGrupo: true, semPedidoDeFrete: true })).toBe('Aguardando Embalagem');
  });
  it('última remessa sem pedido de frete novo, mas com frete anterior ainda por sair: espera na cotação', () => {
    expect(statusDepoisDaEmbalagem(op, { ...base, comRemessa: true, semPedidoDeFrete: true, fretesAbertos: 1 })).toBe('Aguardando Cotacao Frete');
    expect(statusDepoisDaEmbalagem(op, { ...base, comRemessa: true, semPedidoDeFrete: true })).toBe('Aguardando Liberacao Comercial');
  });
});

describe('o pedido de frete e a remessa', () => {
  it('leva o peso com vírgula como número, cada volume descrito e o endereço sem espaços sobrando', () => {
    const p = pedidoDeFrete({ op, f: form, usuario, remessa: null });
    expect(p).toMatchObject({
      direcao: 'outbound', descricao: 'OP A9901.2612 — ZZ CLIENTE (Envio de material)', destino: 'Cidade Um / SC', cep_destino: '88130-000',
      destino_endereco: 'Rua A, 10', peso_total: 12.5, quantidade_volumes: 2, medida_altura: 20, data_prevista: '2027-01-05',
      vinculo_tipo: 'op_os', vinculo_id: 'op-1', vinculo_desc: 'OP A9901.2612', criado_por: 'zz@teste.acn.invalid', criado_por_nome: 'ZZ PESSOA',
      observacoes: 'frágil · Volume 1: 20 × 30 × 50 cm, 10 kg · Volume 2: 10 × 10 × 10 cm, 2,5 kg',
    });
  });
  it('OP de garantia diz GARANTIA, e a remessa entra na descrição e no vínculo', () => {
    const p = pedidoDeFrete({ op: { ...op, tipo_projeto: 'Garantia' }, f: form, usuario, remessa: { numero: 2, unidades: 3 } });
    expect(p.descricao).toBe('GARANTIA — OP A9901.2612 — ZZ CLIENTE (Envio de material) — remessa 2 (3 de 5 un.)');
    expect(p.vinculo_desc).toBe('OP A9901.2612 · remessa 2');
  });
  it('a linha da remessa guarda o dia do envio, o rastreio vazio como nulo e o que faltou', () => {
    const faltando = [{ item_id: null, nome: 'Cabo', codigo: null, por_kit: 1, unidades: 3 }];
    const l = linhaDaRemessa({ op, f: form, usuario, numero: 1, unidades: 3, itens: [{ produto: 'RÁDIO', serial: 'S1' }], dataEnvio: '2026-12-16', rastreio: '', faltando });
    expect(l).toMatchObject({ opl_id: 'op-1', numero: 1, unidades: 3, volumes: 2, peso_total: 12.5, destino_cidade: 'Cidade Um', data_envio: '2026-12-16', rastreio: null, faltando });
  });
});

describe('o endereço ajustado na embalagem', () => {
  it('sem diferença (só a máscara do CEP e os espaços) não registra nada', () => {
    expect(eventoDoEnderecoAjustado(op, form, 'ZZ PESSOA')).toBe('');
  });
  it('com diferença, diz o campo, o de antes e o de agora', () => {
    expect(eventoDoEnderecoAjustado(op, { ...form, destino_numero: '12', destino_cidade: 'Dois' }, 'ZZ PESSOA'))
      .toBe('Endereço de entrega conferido/ajustado na embalagem por ZZ PESSOA — cidade: Cidade Um → Dois; número: 10 → 12');
  });
  it('a OP recebe o destino limpo e a resposta de quem paga o frete', () => {
    expect(destinoNaOp(form)).toMatchObject({ destino_cidade: 'Cidade Um', destino_cep: '88130-000', destino_logradouro: 'Rua A', destino_bairro: null, frete_responsavel: 'CIF' });
  });
});

describe('o recado no andamento da venda simples', () => {
  const d = { op, f: form, setor: 'Telecom', freteComCliente: false, jaSaiuEm: '', seguraNoGrupo: false, remessa: null };
  it('frete da empresa e frete do cliente', () => {
    expect(recadoDaEmbalagem(d)).toBe('Embalado: 2 volume(s), 12,5 kg, destino  Cidade Um /SC. Solicitação de frete aberta para a Logística cotar.');
    expect(recadoDaEmbalagem({ ...d, freteComCliente: true })).toContain('Frete por conta do cliente (FOB) — liberado direto para o Comercial.');
  });
  it('remessa parcial: quantas faltam, o rastreio e o que faltou em cada kit', () => {
    const texto = recadoDaEmbalagem({ ...d, remessa: { numero: 1, unidades: 3, saldo: 5, parcial: true, segura: true, rastreio: 'BR1', faltando: [{ item_id: null, nome: 'Cabo', codigo: null, por_kit: 1, unidades: 3 }], pendenteAntes: [] } });
    expect(texto).toContain('Remessa 1 embalada (3 de 5 unidade(s))');
    expect(texto).toContain('Faltam 2 unidade(s): a OP continua no Telecom.');
    expect(texto).toContain(' Rastreio: BR1.');
    expect(texto).toContain('Faltam em cada kit: 3 × Cabo (1 por kit).');
  });
  it('remessa que já saiu não fala em cotação', () => {
    expect(textoDoFrete({ jaSaiuEm: '10/12/2026', freteComCliente: false })).toBe('Remessa que já saiu em 10/12/2026: sem pedido de frete à Logística.');
  });
});

describe('a venda composta (duas partes, um frete)', () => {
  const almox = parteDaEmbalagem({ f: form, usuario, agora: '2026-12-16T12:00:00.000Z', vendaEnvio: false, itens: [], seriaisDigitados: 'SN-A' });
  const telecom = parteDaEmbalagem({ f: { peso_total: '1,5', volumes: '1', altura: '40', largura: '40', comprimento: '40', observacoes: null, caixas: [{ peso: '1,5', altura: '40', largura: '40', comprimento: '40' }] }, usuario, agora: '2026-12-16T13:00:00.000Z', vendaEnvio: true, itens: [{ produto: 'RÁDIO', serial: 'R1' }], seriaisDigitados: '' });
  const carga = juntarPartes({ Telecom: telecom, Almoxarifado: almox });

  it('soma peso e volumes e usa as medidas da caixa maior', () => {
    expect([carga.pesoTotal, carga.volumesTotal]).toEqual([14, 3]);
    expect(carga.maior).toBe(telecom);   // 40³ = 64.000 cm³ passa de 20×30×50 = 30.000 cm³
    expect(carga.seriaisTexto).toBe('SN-A\nRÁDIO: R1');
    expect(carga.seriaisItens).toEqual([{ produto: 'RÁDIO', serial: 'R1' }]);
  });
  it('o frete único descreve as caixas de cada setor', () => {
    const p = pedidoDeFreteDaVendaComposta({ op, f: form, usuario, carga });
    expect(p.descricao).toBe('OP A9901.2612 — ZZ CLIENTE (Envio de material) — venda composta: Almoxarifado + Telecom');
    expect([p.quantidade_volumes, p.peso_total, p.medida_altura]).toEqual([3, 14, 40]);
    expect(p.observacoes).toBe('Caixas Almoxarifado (2 volumes): Volume 1: 20 × 30 × 50 cm, 10 kg · Volume 2: 10 × 10 × 10 cm, 2,5 kg · Caixa Telecom: 40 × 40 × 40 cm, 1,5 kg, 1 volume(s) · Almoxarifado: frágil');
  });
  it('os recados da primeira e da última parte', () => {
    expect(textoDaPrimeiraParte('Almoxarifado', 'Telecom', form).recado).toBe('Parte do Almoxarifado embalada: 2 volume(s), 12,5 kg. A OP espera o Telecom para abrir o frete único.');
    expect(recadoDaUltimaParte({ setor: 'Telecom', f: form, carga, freteComCliente: false })).toContain('3 volume(s) no total, 14 kg');
  });
});
