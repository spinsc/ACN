// Serviços de terceiros: os arquivos que acompanham o pedido de pagamento (pedido do usuário em 01/12/2026: planilha de controle, nota fiscal…).
// Os arquivos vão para a MESMA demanda do Financeiro que o pedido abre (`demanda_avulsa_anexos`, pasta privada `demandas-avulsas/`), então o Financeiro os vê onde já olha os anexos de qualquer demanda.
// O pedido é gravado primeiro (é o banco que cria a demanda e dá o número dela); os arquivos sobem em seguida. Se algum falhar, o pedido FICA feito e a tela diz quais arquivos não subiram,
// para anexar na própria demanda do Financeiro: nunca se desfaz um pedido de pagamento por causa de um anexo.
import { bancoDemandas as supabase } from './banco';
import { enviarArquivoPrivado } from './ArquivoPrivado';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { nomeSeguroDeArquivo } from './FormatosArquivo';

export const LIMITE_DE_ARQUIVOS_DO_PEDIDO = 10;
export const LIMITE_DO_ARQUIVO_MB = 20;

/** O que impede de escolher estes arquivos (null = pode); o armazenamento aceita até 50 MB, mas 20 já cobre nota e planilha e segura o envio no celular. */
export function erroDosArquivosDoPedido(arquivos: File[]): string | null {
  if (arquivos.length > LIMITE_DE_ARQUIVOS_DO_PEDIDO) return `Anexe no máximo ${LIMITE_DE_ARQUIVOS_DO_PEDIDO} arquivos por pedido.`;
  const grande = arquivos.find(f => f.size > LIMITE_DO_ARQUIVO_MB * 1024 * 1024);
  if (grande) return `"${grande.name}" passou de ${LIMITE_DO_ARQUIVO_MB} MB. Reduza o arquivo ou mande-o por outro meio.`;
  return null;
}

/** Sobe cada arquivo e o registra na demanda do Financeiro; devolve os nomes que subiram e os que falharam, cada um com o motivo em português. */
export async function anexarArquivosAoPedido(demandaId: string, arquivos: File[], autor: string | null | undefined): Promise<{ enviados: string[]; falhas: string[] }> {
  const enviados: string[] = [];
  const falhas: string[] = [];
  for (const f of arquivos) {
    const caminho = `demandas-avulsas/${demandaId}/${Date.now()}_${nomeSeguroDeArquivo(f.name)}`;
    const { valor, erro } = await enviarArquivoPrivado(caminho, f, f.type || 'application/octet-stream');
    if (erro || !valor) { falhas.push(`${f.name} (${explicarErroDeEnvio(erro, f)})`); continue; }
    const { data, error } = await supabase.from('demanda_avulsa_anexos').insert([{
      demanda_id: demandaId, nome: f.name, url: valor, tipo: f.type.startsWith('image/') ? 'foto' : 'documento', criado_por: autor || null,
    }]).select('id');
    if (error || !data?.length) { falhas.push(`${f.name} (subiu, mas não ficou registrado na demanda: ${error?.message || 'o banco não confirmou'})`); continue; }
    enviados.push(f.name);
  }
  return { enviados, falhas };
}
