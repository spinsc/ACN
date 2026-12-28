// O que está digitado ou escolhido e ainda não foi salvo numa janela grande, em que cada parte grava pelo seu botão: o card do Comercial e a licitação (27/12/2026, pedido do Matheus).
// O ✕ das duas fechava sem perguntar. Aqui cada PARTE declara o que tem por salvar (`usePorGravar`), e quem fecha pergunta dizendo o quê (`podeSairSemGravar`): ✕, Fechar, Esc, Voltar do
// navegador, trocar de aba (só o que mora na aba e sai com ela, `DentroDaAba`) e ir para outra tela com a janela minimizada. Não se vigia campo por campo (JanelaFecharFora.ts) porque o campo que
// já gravou e saiu da tela contaria como mudado.
import React, { createContext, useContext, useId, useLayoutEffect, useRef } from 'react';
import { confirmar, perguntarSaida } from './Feedback';
import { guardarSaida } from './EnderecoDoNavegador';
import { mesmaChave, montarEnderecoDoRegistroDaTela, registroDaTelaNoEndereco, registroDoEndereco, type TipoDeRegistroDaTela } from './Rotas';
import { janelaDaOpEstaAberta } from './OpNoEndereco';
import { janelaDaDemandaEstaAberta } from './DemandaNoEndereco';
import { janelaDaViagemEstaAberta } from './ViagemNoEndereco';

type Parte = { rotulo: string; aba: boolean; mudou: () => boolean; /** está sendo gravado agora */ indo: () => boolean };
type Janela = { tela: string; tipo: TipoDeRegistroDaTela; id: string };
const partes = new Map<string, Parte>();
const janelas = new Map<Janela, () => void>();   // a janela e como restaurá-la (minimizada)
let perguntando = false, respondido = false;

const Aba = createContext(false);
/** O que está aqui dentro sai da tela ao trocar de aba: a troca pergunta antes. */
export const DentroDaAba = ({ children }: { children: React.ReactNode }) => <Aba.Provider value={true}>{children}</Aba.Provider>;

/** Esta parte tem algo por salvar? `mudou` pode ser uma função, conferida só na hora de sair (texto formatado, formulário grande). `indo` = a gravação está em curso. */
export function usePorGravar(rotulo: string, mudou: boolean | (() => boolean), indo = false) {
  const id = useId(), aba = useContext(Aba), agora = useRef({ mudou, indo });
  agora.current = { mudou, indo };
  useLayoutEffect(() => {
    partes.set(id, { rotulo, aba, mudou: () => (typeof agora.current.mudou === 'function' ? agora.current.mudou() : agora.current.mudou), indo: () => agora.current.indo });
    return () => { partes.delete(id); };
  }, [id, rotulo, aba]);
}

/** Um formulário que abre e fecha: `aberto` = qual (nulo = fechado). Compara com o que ele tinha ao abrir, então abrir e não mexer não conta. */
export function useFormularioPorGravar(rotulo: string, aberto: string | null, valor: unknown) {
  const foto = useRef<{ aberto: string | null; de: string }>({ aberto: null, de: '' }), agora = JSON.stringify(valor ?? null);
  if (foto.current.aberto !== aberto) foto.current = { aberto, de: agora };
  usePorGravar(rotulo, aberto !== null && agora !== foto.current.de);
}

// as mesmas coisas como peça, para quem monta a janela fora de um componente (CrmJanelaDoCard)
export const PorGravar = ({ rotulo, mudou, indo }: { rotulo: string; mudou: boolean | (() => boolean); indo?: boolean }) => { usePorGravar(rotulo, mudou, indo); return null; };
export const FormularioPorGravar = ({ rotulo, aberto, valor }: { rotulo: string; aberto: string | null; valor: unknown }) => { useFormularioPorGravar(rotulo, aberto, valor); return null; };

/** A janela com endereço próprio: o Voltar do navegador que a tiraria da tela pergunta antes. `restaurar` = tira do minimizado, quando alguém pede o registro que já está aberto. */
export function JanelaPorGravar({ tela, tipo, id, restaurar }: Janela & { restaurar: () => void }) {
  const agora = useRef(restaurar);
  agora.current = restaurar;
  useLayoutEffect(() => {
    const j = { tela, tipo, id };
    janelas.set(j, () => agora.current());
    return () => { janelas.delete(j); };
  }, [tela, tipo, id]);
  return null;
}
/** Pediram (busca geral, Menção, lista) o registro que já está aberto, talvez minimizado: a janela dele volta à tela. */
export function restaurarJanela(tela: string, tipo: TipoDeRegistroDaTela, id: string) {
  janelas.forEach((restaurar, j) => { if (j.tela === tela && j.tipo === tipo && mesmaChave(j.id, id)) restaurar(); });
}

type Saida = { /** só o que sai ao trocar de aba */ aba?: boolean; /** o que está sendo salvo agora, ou não conta */ menos?: string; /** por que a janela vai fechar */ motivo?: string };

const abertas = ({ aba, menos }: Saida) => respondido ? [] : [...partes.values()].filter(p => (!aba || p.aba) && p.rotulo !== menos && p.mudou());
const nomes = (lista: Parte[]) => [...new Set(lista.map(p => p.rotulo))];
/** O nome de cada parte com algo por salvar. */
export const porGravar = (o: Saida = {}): string[] => nomes(abertas(o));

/** `true` = pode sair: não havia nada por salvar, ou a pessoa escolheu perder. */
export async function podeSairSemGravar(o: Saida = {}): Promise<boolean> {
  const lista = abertas(o), itens = nomes(lista.filter(p => !p.indo()));
  if (!lista.length) return true;
  if (perguntando) return false;
  perguntando = true;
  try {
    // o que está sendo gravado agora não se perde ao sair: só se a gravação falhar
    if (!itens.length) return await confirmar(`Ainda está sendo salvo: ${nomes(lista).join(', ')}. Sair assim mesmo? A gravação continua, mas se ela falhar o que você escreveu se perde.`);
    return await perguntarSaida({ podeSalvar: false, salvarDesligado: false, itens, aba: o.aba, motivo: o.motivo }) === 'descartar';
  } finally { perguntando = false; }
}

/** Já respondido: faz a navegação sem perguntar de novo. */
export function sairJaRespondido(seguir: () => void) {
  respondido = true;
  try { seguir(); } finally { respondido = false; }
}

/** A janela continua na tela com este endereço? (é o dela, ou o de uma OP aberta por cima) */
export function continuaNaTela(hash: string, j: Janela): boolean {
  if (registroDoEndereco(hash)) return true;
  const r = registroDaTelaNoEndereco(hash, j.tela);
  return !!r && r.tipo === j.tipo && mesmaChave(r.chave, j.id);
}
/** Ir para este endereço tira da tela uma janela com algo por salvar? */
export const perdeAoIr = (hash: string): boolean => (!janelas.size || [...janelas.keys()].some(j => !continuaNaTela(hash, j))) && porGravar().length > 0;
const ABERTA = { op: janelaDaOpEstaAberta, demanda: janelaDaDemandaEstaAberta, viagem: janelaDaViagemEstaAberta };
const daJanela = (j?: Janela) => (j ? montarEnderecoDoRegistroDaTela(j.tela, j.tipo, j.id) : null);
guardarSaida((hash, de) => {
  if (!janelas.size || !perdeAoIr(hash)) return null;
  // a OP (viagem, demanda) que estava por cima acabou de fechar: ficando, a barra é a da janela de baixo
  const cima = registroDoEndereco(de), fechou = !!cima && !ABERTA[cima.registro](cima.chave);
  return { pergunta: podeSairSemGravar(), endereco: (fechou && daJanela([...janelas.keys()].find(x => !continuaNaTela(hash, x)))) || de };
}, () => daJanela([...janelas.keys()].pop()));

// ── texto formatado ──
/** O editor troca espaço por &nbsp; e deixa <br> e <div> vazios: isso não é mudança. */
const semQuebras = (html: string | null | undefined) => String(html || '').replace(/<br\s*\/?>|<\/?(div|p)\b[^>]*>|&nbsp;|\s+/gi, '');
export const mesmoTextoRico = (a: string | null | undefined, b: string | null | undefined): boolean => semQuebras(a) === semQuebras(b);
export const temTextoRico = (html: string | null | undefined): boolean => semQuebras(html).replace(/<(?!img)[^>]+>/gi, '') !== '';
