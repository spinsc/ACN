// Carga do saldo inicial por planilha: leitura do cadastro pelo código e gravação (regras em CargaDeSaldo.ts).
// A gravação é SÓ pela função do banco estoque_carregar_saldo (tudo ou nada por bloco; recusa se o saldo mudou depois da conferência).
import { bancoAlmoxarifado as supabase } from './banco';
import type { Database } from './banco/tipos.almoxarifado';
import { blocosParaGravar, type ItemDaCarga, type LinhaGravada, type LinhaPronta } from './CargaDeSaldo';
import type { UsuarioLogado } from './UsuarioLogado';

const CODIGOS_POR_LEITURA = 200;
type ArgsDaCarga = Database['public']['Functions']['estoque_carregar_saldo']['Args'];

/** Leitura recusada devolve `erro`, nunca "código não encontrado". */
export async function lerItensDaCarga(codigos: string[]): Promise<{ itens: ItemDaCarga[]; erro: string }> {
  const unicos = [...new Set(codigos.filter(Boolean))];
  const itens: ItemDaCarga[] = [];
  for (let i = 0; i < unicos.length; i += CODIGOS_POR_LEITURA) {
    const { data, error } = await supabase.from('cadastro_itens')
      .select('id,codigo,nome,unidade,categoria,ativo,controla_estoque,estoque_atual,local_estoque,tem_inacabado,eh_conjunto_instalacao')
      .in('codigo', unicos.slice(i, i + CODIGOS_POR_LEITURA));
    if (error) return { itens: [], erro: error.message };
    itens.push(...((data || []) as ItemDaCarga[]));
  }
  return { itens, erro: '' };
}

/** Grava bloco a bloco e para no primeiro erro. `gravadas` é só o que o banco confirmou. */
export async function gravarCarga(prontas: LinhaPronta[], currentUser: UsuarioLogado | null | undefined): Promise<{ gravadas: LinhaGravada[]; erro: string }> {
  const gravadas: LinhaGravada[] = [];
  for (const bloco of blocosParaGravar(prontas)) {
    const { data, error } = await supabase.rpc('estoque_carregar_saldo', {
      p_linhas: bloco as unknown as ArgsDaCarga['p_linhas'],
      p_criado_por: currentUser?.email || undefined,
      p_criado_por_nome: currentUser?.nome || undefined,
    });
    if (error) return { gravadas, erro: error.message };
    const r = data as unknown as { ok?: boolean; erro?: string; linhas?: LinhaGravada[] } | null;
    if (!r?.ok || !r.linhas) return { gravadas, erro: r?.erro || 'O banco não respondeu o que era esperado.' };
    gravadas.push(...r.linhas);
  }
  return { gravadas, erro: '' };
}
