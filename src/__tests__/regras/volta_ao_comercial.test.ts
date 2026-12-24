import { describe, it, expect } from 'vitest';
import { quemAvisarDaVolta, type UsuarioDaVolta } from '../../VoltaAoComercial';
import { categoriasDaDevolucao, erroDaDevolucao, textoDaDevolucao, rotuloDaCategoria, TODAS_AS_CATEGORIAS } from '../../Devolucao';

const usuarios: UsuarioDaVolta[] = [
  { id: '1', nome: 'ZZ Abriu', email: 'abriu@x.invalid', perfil: 'Comercial' },
  { id: '2', nome: 'ZZ Vendedor', perfil: 'Comercial' },
  { id: '3', nome: 'ZZ Gerente', perfil: 'Gerente Comercial' },
  { id: '4', nome: 'ZZ Gerente Producao', perfil: 'Gerente Produção' },
  { id: '5', nome: 'ZZ Fiscal', perfil: 'Fiscal' },
  { id: '6', nome: 'ZZ Inativo', perfil: 'Gerente Comercial', ativo: false },
  { id: '7', nome: 'ZZTESTE conta', perfil: 'Gerente Comercial' },
];
const op = { criado_por: 'abriu@x.invalid', responsavel_comercial: 'zz vendedor' };
const ids = (autorId?: string) => quemAvisarDaVolta({ op, usuarios, autorId }).map(a => a.id);

describe('quem é avisado quando a OP volta ao Comercial', () => {
  it('quem abriu, o responsável e o gerente deles (não o gerente de outro setor, inativo nem conta de teste)', () => {
    expect(ids()).toEqual(['1', '2', '3']);
  });
  it('ninguém avisa a si mesmo', () => {
    expect(ids('2')).toEqual(['1', '3']);
  });
  it('o nome do vendedor também vale, e sem acento', () => {
    expect(quemAvisarDaVolta({ op: { vendedor: 'ZZ VENDEDOR' }, usuarios }).map(a => a.id)).toEqual(['2', '3']);
  });
});

describe('devolução do Fiscal ao Comercial', () => {
  it('tem as cinco categorias dele, e não as do PCP', () => {
    expect(categoriasDaDevolucao('Aguarda Emissao NF', false, 'Fiscal', 'comercial').map(c => c.id)).toEqual(['dados_cliente', 'valor_frete', 'empresa_nota', 'itens_venda', 'outro']);
    expect(categoriasDaDevolucao('Em Espera PCP', false, 'PCP', 'comercial').map(c => c.id)).toEqual(['venda_errada', 'falta_veiculo', 'falta_prazo', 'outro']);
  });
  it('exige a categoria da lista e o motivo', () => {
    const erro = (categoria: string, motivo = 'CNPJ errado') => erroDaDevolucao({ setorOrigem: 'Fiscal', destino: 'comercial', categoria, motivo });
    expect(erro('')).toContain('categoria');
    expect(erro('quantidade')).toContain('categoria');
    expect(erro('dados_cliente')).toBe('');
    expect(erro('outro', 'ab')).toContain('5 letras');
  });
  it('o texto e o relatório dizem o nome da categoria', () => {
    expect(textoDaDevolucao('valor_frete', 'frete errado')).toBe('[Valor ou frete] frete errado');
    expect(rotuloDaCategoria('empresa_nota')).toBe('Empresa da nota');
    expect(TODAS_AS_CATEGORIAS.filter(c => c.id === 'outro')).toHaveLength(1);
  });
});
