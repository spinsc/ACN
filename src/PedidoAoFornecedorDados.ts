// Manda o pedido ao fornecedor marcado, na confirmação da compra (26/12/2026). Nunca desfaz a compra e nunca falha calado: o que não saiu volta em frases,
// e cada envio (ou tentativa) fica no histórico do pedido.
import { bancoCompras as supabase } from './banco';
import { lerPerfisDasEmpresas } from './EmpresasDados';
import { perfilDaEmpresa } from './Empresas';
import {
  assuntoDoPedido, corpoDoPedido, enviosDoPedido, jaEnviadoA, textoDoEnvio, vencedorasParaEnviar, type CotacaoVencedora, type DataCombinada, type FornecedorParaEnviar,
} from './PedidoAoFornecedor';

export type ResultadoDoEnvio = { enviados: string[]; falhas: string[] };

export async function enviarPedidoAosFornecedores({ pedidoId, datas, quem, registrar }: {
  pedidoId: string; datas?: DataCombinada[]; quem: { nome?: string | null; email?: string | null }; registrar: (texto: string) => Promise<unknown>;
}): Promise<ResultadoDoEnvio> {
  const r: ResultadoDoEnvio = { enviados: [], falhas: [] };
  try {
    // relido do banco: o número da OC nasce no banco, na própria confirmação, e a lista é a que foi comprada
    const { data: pedido, error: e0 } = await supabase.from('pcp_pedidos_compra')
      .select('numero_pedido,numero_oc,empresa,descricao_material,quantidade,quantidade_comprada,itens,vencedoras,vencedora_id,forma_recebimento,data_prevista_recebimento').eq('id', pedidoId).single();
    if (e0 || !pedido) { r.falhas.push(`Não foi possível reler o pedido (${e0?.message || 'não encontrado'}): nenhum pedido foi enviado por e-mail.`); return r; }
    const ids = vencedorasParaEnviar(pedido).map(v => v.cotacao_id);
    if (!ids.length) return r;
    const { data: cot, error: e1 } = await supabase.from('pcp_cotacoes_fornecedores').select('*').in('id', ids);
    if (e1) { r.falhas.push(`Não foi possível ler as cotações (${e1.message}): nenhum pedido foi enviado por e-mail.`); return r; }
    const cotacoes = (cot || []) as unknown as CotacaoVencedora[];
    const fornecedorIds = [...new Set(cotacoes.map(c => c.fornecedor_id).filter((x): x is string => !!x))];
    if (!fornecedorIds.length) return r;
    const { data: forn, error: e2 } = await supabase.from('compras_fornecedores').select('id,nome,email,recebe_pedido_automatico').in('id', fornecedorIds);
    // banco sem a marca ainda (SQL não aplicado): o recurso não existe, e isso não é falha
    if (e2) { if (e2.code !== '42703') r.falhas.push(`Não foi possível ler o cadastro do fornecedor (${e2.message}): nenhum pedido foi enviado por e-mail.`); return r; }
    const { envios, semEmail, semItens } = enviosDoPedido(pedido, cotacoes, (forn || []) as unknown as FornecedorParaEnviar[], datas);
    for (const n of semEmail) r.falhas.push(`${n}: está marcado para receber o pedido, mas não tem e-mail válido no cadastro.`);
    for (const n of semItens) r.falhas.push(`${n}: não foi possível montar os itens dele; o pedido não foi enviado.`);
    if (!envios.length) return r;
    const perfis = await lerPerfisDasEmpresas();
    const perfil = perfilDaEmpresa(pedido.empresa, perfis.perfis);
    if (!perfil) { r.falhas.push(`Não foi possível ler os dados da empresa que compra${perfis.erro ? ` (${perfis.erro})` : ''}: nenhum pedido foi enviado.`); return r; }
    // o fornecedor que já recebeu este pedido (compra desfeita e confirmada de novo) é avisado de que esta versão substitui a anterior
    const { data: antes, error: e3 } = await supabase.from('pcp_pedidos_compra_historico').select('motivo').eq('pedido_id', pedidoId).eq('tipo', 'envio_fornecedor');
    if (e3) { r.falhas.push(`Não foi possível conferir se o pedido já tinha sido enviado (${e3.message}): nenhum pedido foi enviado por e-mail.`); return r; }
    for (const e of envios) {
      const substitui = jaEnviadoA(antes || [], e.fornecedor.nome);
      let erro = '';
      try {
        const { data, error } = await supabase.functions.invoke('send-email', { body: { to: e.email, subject: assuntoDoPedido(pedido, substitui), html: corpoDoPedido(pedido, e, perfil, quem, substitui) } });
        if (error || data?.error) erro = String(data?.error || error?.message);
      // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
      } catch (x: any) { erro = String(x?.message || x); }
      if (erro) r.falhas.push(`${e.fornecedor.nome}: o e-mail NÃO saiu (${erro}).`);
      else r.enviados.push(`${e.fornecedor.nome} (${e.email})`);
      await registrar(erro ? `FALHA ao enviar o pedido por e-mail a ${e.fornecedor.nome} (${e.email}): ${erro}` : textoDoEnvio(e.fornecedor.nome, e.email));
    }
  // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
  } catch (x: any) {
    r.falhas.push(`Não foi possível enviar o pedido por e-mail (${String(x?.message || x)}).`);
  }
  return r;
}
