// A mesma OP em duas comissões aprovadas (ComissaoEmDobro.ts, 27/12/2026). Dados inventados; dezembro/2026 é o mês calculado.
import { describe, expect, it } from 'vitest';
import { aprovadosSemItem, frasesDasRepetidas, itensJaPagos, type Aprovada } from '../../ComissaoEmDobro';
import { emitirDocumento, montarModeloTecnicos } from '../../ComissaoDocumento';
import type { ItemDaComissao } from '../../ComissaoCalculo';

const DEZ = { mes: 12, ano: 2026 };
const op = (id: string, papel = 'responsavel'): ItemDaComissao => ({ tipo: 'OP', id, numero: 'A9' + id + '.2612', cliente: null, papel, base: 1000 });
const tec = (tecnicoId: string, ...ops: ItemDaComissao[]) => ({ tecnicoId, ops, oss: [] as ItemDaComissao[] });
/** "ana:responsavel bia:apoio" = a equipe da OP no dia em que a comissão foi aprovada */
const equipe = (s: string) => s.split(' ').map(x => ({ id: x.split(':')[0], papel: x.split(':')[1] || 'responsavel' }));
const aprovada = (id: string, tecnico: string, mes: number, itens: string[], naquele = tecnico, ano = 2026) => ({ id, mes, ano, tecnico_id: tecnico, tecnico_nome: 'Nome ' + tecnico,
  detalhes: itens.map(x => ({ id: x, papel: equipe(naquele).find(e => e.id === tecnico)?.papel, equipe: equipe(naquele) })) }) as unknown as Aprovada;
const quemRepete = (hoje: ReturnType<typeof tec>[], ...antes: Aprovada[]) => Object.entries(itensJaPagos(hoje, antes, DEZ)).map(([k, l]) => k + ': ' + l.map(r => r.quem).join());

describe('a OP que já está em outra comissão aprovada', () => {
  it('da mesma pessoa, em outro mês: o Fiscal corrigiu a data da nota depois da aprovação', () => {
    expect(itensJaPagos([tec('ana', op('1'), op('2'))], [aprovada('f1', 'ana', 11, ['1'])], DEZ)).toEqual({ ana: [{ itemId: '1', numero: 'A91.2612', de: 'Nome ana', mes: 11, ano: 2026, quem: 'a própria' }] });
    expect(itensJaPagos([tec('ana', op('1'))], [aprovada('f1', 'ana', 12, ['1'], 'ana', 2025)], DEZ).ana).toHaveLength(1);   // dezembro do ano passado não é o mês do cálculo
  });
  it('de quem ela substituiu, no mesmo mês ou em outro', () => {
    expect(quemRepete([tec('caio', op('1'))], aprovada('f1', 'bia', 12, ['1']))).toEqual(['caio: saiu da equipe']);
    expect(quemRepete([tec('caio', op('1'))], aprovada('f1', 'bia', 10, ['1']))).toEqual(['caio: saiu da equipe']);
  });
  it('quem sempre esteve na OP não é acusado quando o colega sai ou é trocado', () => {
    const dupla = [aprovada('f1', 'ana', 12, ['1'], 'ana bia'), aprovada('f2', 'bia', 12, ['1'], 'ana bia')];
    expect(quemRepete([tec('ana', op('1'))], ...dupla)).toEqual([]);   // a bia saiu e ninguém entrou
    expect(quemRepete([tec('ana', op('1')), tec('caio', op('1'))], ...dupla)).toEqual(['caio: saiu da equipe']);   // só quem entrou, e uma vez: a ana segue na OP
    expect(quemRepete([tec('ana', op('1'))], aprovada('f3', 'paulo', 12, ['1'], 'ana paulo:apoio'))).toEqual([]);   // o apoio (0,1%) que saiu não é a comissão do responsável
    expect(quemRepete([tec('ana', op('1')), tec('rui', op('1', 'apoio'))], aprovada('f3', 'paulo', 12, ['1'], 'ana paulo:apoio'))).toEqual(['rui: saiu da equipe']);   // o apoio que entrou no lugar dele, sim
  });
  it('quem recebeu como responsável e virou apoio não esconde o novo responsável', () => {
    expect(quemRepete([tec('caio', op('1')), tec('ana', op('1', 'apoio'))], aprovada('f1', 'ana', 12, ['1']))).toEqual(['caio: mudou de função']);
    expect(quemRepete([tec('caio', op('1')), tec('ana', op('1', 'serralheria'))], aprovada('f1', 'ana', 12, ['1']))).toEqual(['caio: mudou de função']);
  });
  it('dupla, equipe e apoio que dividem a OP não são repetição, nem quem entra ao lado', () => {
    expect(quemRepete([tec('ana', op('1')), tec('bia', op('1', 'apoio'))], aprovada('f1', 'bia', 12, ['1'], 'ana bia:apoio'))).toEqual([]);
    expect(quemRepete([tec('ana', op('1')), tec('caio', op('1'))], aprovada('f1', 'ana', 12, ['1']))).toEqual([]);
    expect(quemRepete([tec('ana', op('1')), tec('bia', op('1'))], aprovada('f1', 'bia', 11, ['1'], 'ana bia'))).toEqual(['bia: a própria']);   // a colega já recebeu em novembro: a repetida é a dela
  });
  it('a aprovação deste mês para a própria pessoa não é repetição, nem a OP que ninguém aprovou', () => {
    expect(quemRepete([tec('ana', op('1'), op('2'))], aprovada('f1', 'ana', 12, ['1', '2']), aprovada('f2', 'bia', 11, ['9']))).toEqual([]);
  });
  it('o mês já aprovado sem a OP não a pagou: a nota que chegou depois não é repetição', () => {
    const X = tec('ana', op('1'), op('x')), mes = (itens: string[] | null, status = 'aprovado') => [{ tecnico_id: 'ana', status, detalhes: itens && itens.map(id => ({ id })) }] as never[];
    const outroMes = [aprovada('f1', 'ana', 11, ['x'])];
    expect(itensJaPagos([X], outroMes, DEZ, mes(['1']))).toEqual({});   // dezembro foi aprovado só com a 1; a x foi paga só em novembro
    expect(itensJaPagos([X], outroMes, DEZ, mes(['1', 'x'])).ana).toHaveLength(1);   // paga nos dois
    expect(itensJaPagos([X], outroMes, DEZ, []).ana).toHaveLength(1);   // dezembro ainda não aprovado: vai pagar de novo
    expect(itensJaPagos([X], outroMes, DEZ, mes(['1'], 'pendente')).ana).toHaveLength(1);
    expect(itensJaPagos([X], outroMes, DEZ, mes(null)).ana).toHaveLength(1);   // sem a lista gravada não se cala o aviso
  });
  it('já aprovada no mês como apoio, e hoje no lugar do responsável: não recebeu a parte dele', () => {
    const bia = aprovada('f1', 'bia', 12, ['1'], 'bia ana:apoio'), dezDaAna = (papel?: string) => [{ tecnico_id: 'ana', status: 'aprovado', detalhes: [{ id: '1', papel }] }] as never[];
    expect(itensJaPagos([tec('ana', op('1'))], [bia], DEZ, dezDaAna('apoio'))).toEqual({});
    expect(itensJaPagos([tec('ana', op('1'))], [bia], DEZ, dezDaAna('responsavel')).ana).toHaveLength(1);
    expect(itensJaPagos([tec('ana', op('1'))], [bia], DEZ, dezDaAna()).ana).toHaveLength(1);   // sem a função gravada não se cala o aviso
    // a mesma pessoa paga em dois meses continua avisada, mesmo que a função dela tenha mudado
    expect(itensJaPagos([tec('ana', op('1', 'apoio'))], [aprovada('f2', 'ana', 11, ['1'])], DEZ, dezDaAna('responsavel')).ana).toHaveLength(1);
  });
  it('duas funções na mesma OP contam uma vez; fechamento sem a lista, ou sem a equipe gravada, não derruba nem cala', () => {
    expect(itensJaPagos([tec('ana', op('1'), op('1', 'apoio'))], [aprovada('f1', 'ana', 11, ['1']), { ...aprovada('f2', 'ana', 10, []), detalhes: null }], DEZ).ana).toHaveLength(1);
    expect(quemRepete([tec('caio', op('1'))], { ...aprovada('f1', 'bia', 12, []), detalhes: [{ id: '1' }, null] } as unknown as Aprovada)).toEqual(['caio: saiu da equipe']);
    expect(quemRepete([tec('ana', op('1')), tec('bia', op('1', 'apoio'))], { ...aprovada('f1', 'ana', 11, []), detalhes: [{ id: '1' }] } as unknown as Aprovada)).toEqual(['ana: a própria']);   // sem a função gravada, basta a pessoa ainda estar na OP
  });
});

describe('o que a tela e o documento dizem', () => {
  const lista = itensJaPagos([tec('ana', op('1'), op('2'), op('3'))], [aprovada('f1', 'ana', 11, ['1', '2']), aprovada('f2', 'bia', 12, ['3'])], DEZ).ana;
  it('uma frase por comissão, com os números e de quem é', () => {
    expect(frasesDasRepetidas(lista)).toEqual(['A91.2612, A92.2612 já entraram na comissão de Nome ana aprovada em Nov/2026', 'A93.2612 já entrou na comissão de Nome bia aprovada em Dez/2026 (que saiu da equipe)']);
    const muitas = itensJaPagos([tec('ana', ...Array.from({ length: 9 }, (_, i) => op(String(i))))], [aprovada('f1', 'ana', 11, Array.from({ length: 9 }, (_, i) => String(i)))], DEZ).ana;
    expect(frasesDasRepetidas(muitas)[0]).toMatch(/A95\.2612 e mais 3 já entraram/);
  });
  it('quem foi aprovado e hoje não tem nada no mês', () => {
    const f = [{ tecnico_id: 'ana', status: 'aprovado' }, { tecnico_id: 'bia', status: 'aprovado' }, { tecnico_id: 'caio', status: 'pendente' }];
    expect(aprovadosSemItem([tec('ana', op('1'))], f)).toEqual([f[1]]);
  });
  it('o documento avisa a repetição e não diz "Em cálculo" quando quem emite não vê as aprovadas', () => {
    const tecnicos = [{ tecnicoId: 'ana', tecnicoNome: 'Ana', func: null, incideEm: 'Faturamento', percentual: 2, ops: [op('1')], oss: [], totalBase: 1000, totalComissao: 20 }];
    const doc = (x: object) => montarModeloTecnicos({ periodo: 'dez/2026', situacao: 'faturadas', origem: 'todas', tecnicos, ...x });
    expect(doc({ jaPagas: { ana: lista } }).avisos[0]).toMatch(/^COMISSÃO EM DOBRO — Ana: A91\.2612, A92\.2612 já entraram/);
    expect(doc({}).avisos).toEqual([]);
    expect(JSON.stringify(doc({}).resumo.body)).toMatch(/Em cálculo/);
    expect(doc({ semItem: { ...DEZ, lista: [{ tecnico_nome: 'Bia Inventada', total_comissao: 500 }] } }).avisos[0].replace(/\u00a0/g, ' ')).toMatch(/^Aprovado em Dez\/2026 e hoje sem nenhuma OP ou OS no mês: Bia Inventada \(R\$ 500,00\)\. A equipe ou a data/);
    const porDatas = doc({ semAprovacoes: 'periodo' });
    expect(JSON.stringify(porDatas.resumo.body)).toMatch(/Aprovação não conferida/); expect(porDatas.avisos.join()).toMatch(/Cálculo por datas/); expect(porDatas.avisos.join()).not.toMatch(/não tem acesso/);
    const sem = doc({ semAprovacoes: 'acesso' });
    expect(JSON.stringify(sem.resumo.body)).toMatch(/Aprovação não conferida/); expect(JSON.stringify(sem.resumo.body)).not.toMatch(/Em cálculo/);
    expect(sem.avisos.join()).toMatch(/não tem acesso às comissões aprovadas/);
  });
  // o desenho usava sinais que a letra do PDF não tem (⚠, 👥): a linha inteira saía com as letras espaçadas e passava da borda, levando embora de quem era a outra comissão
  it('no papel o aviso sai inteiro', async () => {
    const tecnicos = [{ tecnicoId: 'ana', tecnicoNome: 'Fulano Inventado de Exemplo', func: null, incideEm: 'Faturamento', percentual: 0, ops: [op('1')], oss: [], totalBase: 1000, totalComissao: 0 }];
    const nove = itensJaPagos([tec('ana', ...Array.from({ length: 9 }, (_, i) => op(String(i))))], [{ ...aprovada('f1', 'bia', 11, Array.from({ length: 9 }, (_, i) => String(i))), tecnico_nome: 'Beltrana Inventada da Silva Exemplo' }], DEZ);
    const modelo = montarModeloTecnicos({ periodo: 'dez/2026', situacao: 'faturadas', origem: 'todas', tecnicos, jaPagas: nove, semAprovacoes: 'acesso', semTecnico: [{ tipo: 'OP', numero: 'A9999.2612', valor_total: 10 }] });
    const pdf = (await emitirDocumento(modelo, { salvar: false })).doc.output();
    expect(pdf).toMatch(/ATEN..O: COMISS.O EM DOBRO/); expect(pdf).toMatch(/Beltrana Inventada/);
    expect(pdf).not.toMatch(/(\0[ -~]){4}/);   // nenhuma linha gravada em dois bytes por letra
  });
});
