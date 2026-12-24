// PCP D12: o aviso à Engenharia, pela caixa de Menções, quando o PCP muda a estrutura do veículo (as regras e a fila estão em EstruturaAviso.ts).
// Devolve a frase do que não saiu, ou '' quando tudo certo. Falha é sempre dita, nunca calada, e nunca desfaz a mudança, que já está gravada.
// Uma Menção por pessoa da Engenharia (a mesma conta do pedido de desenvolvimento, `lerPessoasDaEngenharia`); o clique leva a Engenharia › Estruturas, já no veículo.
import { bancoLogistica as supabase } from './banco';
import { lerPessoasDaEngenharia } from './PedidoDevAvisos';
import { destinatarios, textoDoAviso } from './EstruturaAviso';
import { explicarErroDoBanco } from './ErroDoBanco';
import type { UsuarioLogado } from './UsuarioLogado';

export async function avisarEngenhariaDaEstrutura({ usuario, mudancas, afetadas, veiculoId, veiculoNome }: {
  usuario: UsuarioLogado; mudancas: readonly string[]; afetadas?: string | null; veiculoId?: string | null; veiculoNome?: string | null;
}): Promise<string> {
  if (!mudancas.length) return '';
  const { pessoas, erro } = await lerPessoasDaEngenharia();
  if (erro) return `Não consegui ler quem é da Engenharia para avisar da mudança na estrutura (${erro}).`;
  const alvos = destinatarios(pessoas, usuario?.id);
  if (!alvos.length) return 'Não achei quem avisar na Engenharia da mudança na estrutura (nenhum usuário do perfil ou com a aba).';
  const texto = textoDoAviso({ quem: usuario?.nome || '', veiculo: veiculoNome, mudancas, afetadas });
  const agora = new Date().toISOString();
  const { error } = await supabase.from('mencoes').insert(alvos.map((a) => ({
    mencionado_id: a.id, mencionado_nome: a.nome, mencionante_id: String(usuario?.id || ''), mencionante_nome: usuario?.nome || 'PCP',
    contexto: 'estrutura', contexto_id: veiculoId || null, contexto_descricao: `Estrutura${veiculoNome ? `: ${veiculoNome}` : ''}`, campo: 'estrutura',
    texto_trecho: texto, aba_destino: 'engenharia', lida: false, criado_em: agora,
  })));
  return error ? `Não foi possível avisar a Engenharia da mudança na estrutura (${explicarErroDoBanco(error)}).` : '';
}
