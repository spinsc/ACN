// VISUAL NOVO — dois usos que se repetem nas telas de lista e detalhe (etapa 17 do PLANO_VISUAL_NOVO.md, 26/12/2026).
import React, { useEffect, useRef } from 'react';
import { VisaoVn } from './VisualNovo';
import { useFiltroNoEndereco } from './FiltroNoEndereco';

const VISOES = [{ id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }];
const ehVisao = (v: string) => VISOES.some(x => x.id === v);
const lembrada = (chave: string) => { try { return localStorage.getItem(chave) === 'tabela' ? 'tabela' : 'lista'; } catch { return 'lista'; } };

/** Lista ou Tabela (R4): a escolha fica no endereço (`?ver=tabela`; na aba que já usa `ver` para outra coisa, passe outra `noEndereco`) e é lembrada neste navegador. Devolve a visão de agora e os botões que a trocam. */
export function useListaOuTabela(tela: string, aba?: string, noEndereco = 'ver'): ['lista' | 'tabela', React.ReactNode] {
  const chave = `acn:${tela}${aba ? '-' + aba : ''}-visao`;
  const [ver, setVer] = useFiltroNoEndereco({ tela, aba, chave: noEndereco, padrao: useRef(lembrada(chave)).current, validar: ehVisao });
  const mudar = (v: string) => { try { localStorage.setItem(chave, v); } catch { /* sem armazenamento: vale só agora */ } setVer(v); };
  return [ver === 'tabela' ? 'tabela' : 'lista', <VisaoVn key="visao" ativo={ver} onChange={mudar} itens={VISOES} />];
}

/**
 * Sair do detalhe conta a novidade como vista, como fechar a janela. Só se havia novidade: percorrer a lista não grava nada.
 * Passar pelo registro num instante não conta (e a montagem dupla do modo de desenvolvimento também não).
 */
export function useVistoAoSair(naoLida: boolean, marcar: () => void) {
  const agora = useRef({ naoLida, marcar });
  useEffect(() => { agora.current = { naoLida, marcar }; });
  useEffect(() => { const abriu = Date.now(); return () => { if (agora.current.naoLida && Date.now() - abriu > 250) agora.current.marcar(); }; }, []);
}
