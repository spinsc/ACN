// "Pedir cadastro do item" (PLANO_COMERCIAL 6.4, 25/12/2026): na linha do item vendido sem código, quem não pode cadastrar pede aos Admins pela caixa de Menções.
// Decisão do Matheus: vai para os Admins; quem cadastra não muda (continua sendo só o Admin). O pedido não sai duas vezes para o mesmo item enquanto o Admin não o leu (mencoes_ja_pendente).
import { createContext, useContext, useState } from 'react';
import { mdiSendOutline } from '@mdi/js';
import { bancoMencoes as supabase } from './banco';
import { Botao } from './Interface';
import { mostrarAviso } from './Feedback';
import { explicarErroDoBanco } from './ErroDoBanco';
import { podeCadastrarItens } from './utils/permissoes';
import { alvosDoPedidoDeCadastro, chaveDoPedido, textoDoPedidoDeCadastro } from './PedidoDeCadastroRegras';

/** De onde vem o pedido (ex.: "OP A1.2612 — Cliente"), para o Admin saber o que está esperando. */
export const OndeDoPedido = createContext('');

function usuarioDaSessao(): { id?: string; nome?: string; perfil?: string } | null {
  try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; }
}

export async function pedirCadastro(nome: string, onde: string, usuario: { id?: string; nome?: string } | null): Promise<{ avisados: string[]; jaPedido: boolean; erro?: string }> {
  const { data: pessoas, error } = await supabase.from('auth_usuarios').select('id,nome,perfil,ativo').eq('ativo', true).eq('perfil', 'Admin');
  if (error) return { avisados: [], jaPedido: false, erro: `Não consegui ler os Admins: ${explicarErroDoBanco(error)}` };
  const alvos = alvosDoPedidoDeCadastro(pessoas || [], usuario?.id || null);
  if (!alvos.length) return { avisados: [], jaPedido: false, erro: 'Não achei nenhum Admin ativo para avisar.' };
  const chave = chaveDoPedido(nome);
  const novos: typeof alvos = [];
  for (const a of alvos) {
    const { data: jaTem, error: erroJa } = await supabase.rpc('mencoes_ja_pendente', { p_mencionado: a.id, p_contexto_id: chave, p_campo: 'pedido_cadastro' });
    if (erroJa) return { avisados: [], jaPedido: false, erro: `Não consegui conferir se o pedido já foi feito: ${explicarErroDoBanco(erroJa)}` };
    if (jaTem !== true) novos.push(a);
  }
  if (!novos.length) return { avisados: [], jaPedido: true };
  const quando = new Date().toISOString();
  const { error: erroMenc } = await supabase.from('mencoes').insert(novos.map((a) => ({
    mencionado_id: a.id, mencionado_nome: a.nome, mencionante_id: String(usuario?.id || ''), mencionante_nome: usuario?.nome || 'Comercial',
    contexto: 'item_cadastro', contexto_id: chave, contexto_descricao: `Cadastrar item: ${nome}`, campo: 'pedido_cadastro',
    texto_trecho: textoDoPedidoDeCadastro(nome, onde, usuario?.nome || ''), aba_destino: 'cadastro_itens', lida: false, criado_em: quando,
  })));
  if (erroMenc) return { avisados: [], jaPedido: false, erro: `Não foi possível avisar: ${explicarErroDoBanco(erroMenc)}` };
  return { avisados: novos.map((a) => a.nome), jaPedido: false };
}

export function BotaoPedirCadastro({ nome }: { nome: string }) {
  const onde = useContext(OndeDoPedido);
  const [enviando, setEnviando] = useState(false);
  const [pedido, setPedido] = useState('');   // o nome já pedido nesta janela
  const usuario = usuarioDaSessao();
  if (!usuario || podeCadastrarItens(usuario as Parameters<typeof podeCadastrarItens>[0])) return null;
  const pedir = async () => {
    if (enviando) return;
    setEnviando(true);
    try {
      const r = await pedirCadastro(nome.trim(), onde, usuario);
      if (r.erro) mostrarAviso(r.erro, 'erro');
      else { setPedido(nome.trim()); mostrarAviso(r.jaPedido ? 'O cadastro deste item já foi pedido e o Admin ainda não leu o aviso.' : `Pedido enviado a ${r.avisados.join(', ')}.`, 'ok'); }
    } finally { setEnviando(false); }
  };
  return (
    <Botao pequeno icone={mdiSendOutline} disabled={enviando || pedido === nome.trim()} data-teste="pedir-cadastro" onClick={() => void pedir()}>
      {pedido === nome.trim() ? 'Cadastro pedido' : enviando ? 'Enviando...' : 'Pedir cadastro do item'}
    </Botao>
  );
}
