// Leitura e gravação do endereço de prateleira (plano do Almoxarifado, 5.2; 14/12/2026). Leitura recusada devolve `erro`, nunca "sem endereço".
import { useEffect, useState } from 'react';
import { bancoAlmoxarifado as supabase } from './banco';
import { normalizarLocal } from './LocalDeEstoque';

export type Locais = Record<string, string>;

/** Os endereços dos itens pedidos (só os que têm endereço anotado). */
export async function lerLocais(ids: readonly string[]): Promise<{ locais: Locais; erro: string }> {
  const locais: Locais = {};
  // em blocos, para o endereço do pedido não passar do tamanho que o servidor aceita
  for (let i = 0; i < ids.length; i += 100) {
    const { data, error } = await supabase.from('cadastro_itens').select('id,local_estoque').in('id', ids.slice(i, i + 100)).not('local_estoque', 'is', null);
    if (error) return { locais: {}, erro: error.message };
    for (const l of data || []) if (l.local_estoque) locais[String(l.id)] = l.local_estoque;
  }
  return { locais, erro: '' };
}

/** Os endereços dos itens das linhas de uma lista (lê de novo quando muda o conjunto de itens). `ativo` = falso não lê nada. */
export function useLocaisDosItens(ids: readonly (string | null | undefined)[], ativo: boolean): { locais: Locais; erro: string } {
  const chave = ativo ? [...new Set(ids.filter((x): x is string => !!x).map(String))].sort().join(',') : '';
  const [lido, setLido] = useState<{ chave: string; locais: Locais; erro: string }>({ chave: '', locais: {}, erro: '' });
  useEffect(() => {
    if (!chave) return;
    let vale = true;   // a resposta de um conjunto antigo não pode sobrescrever a do novo
    void lerLocais(chave.split(',')).then(r => { if (vale) setLido({ chave, ...r }); });
    return () => { vale = false; };
  }, [chave]);
  return lido.chave === chave ? { locais: lido.locais, erro: lido.erro } : { locais: {}, erro: '' };
}

/** Grava (ou apaga, com texto vazio) o endereço de um item. Só vale se o banco devolver a linha gravada. */
export async function gravarLocal(itemId: string, texto: string): Promise<{ local: string | null; erro: string }> {
  const local = normalizarLocal(texto);
  const { data, error } = await supabase.from('cadastro_itens').update({ local_estoque: local }).eq('id', itemId).select('id');
  if (error) return { local: null, erro: error.message };
  if (!data?.length) return { local: null, erro: 'o banco não gravou nenhuma linha' };
  return { local, erro: '' };
}
