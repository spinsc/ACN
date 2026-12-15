import type { Livre } from './LivreTipos';
// ─────────────────────────────────────────────────────────────────────────────
// VOLUMES DA EMBALAGEM (pedido do usuário em 03/11/2026)
//
// Antes, a janela de embalagem do Almoxarifado/Telecom tinha UM peso total, um número de volumes e UMA medida: com mais de uma caixa, a pessoa
// digitava a soma do peso e a medida de uma caixa só (ou escrevia as outras nas observações). Agora cada volume tem a sua linha (peso, altura,
// largura, comprimento). O que a Logística e o resto do sistema já liam continua igual e é calculado daqui: peso total = soma, volumes = quantas
// linhas, e as três medidas = as do MAIOR volume (a mesma escolha da venda composta, de 22/10/2026). Cada caixa vai descrita nas observações do
// pedido de frete, para a transportadora cotar com as medidas reais.
// ─────────────────────────────────────────────────────────────────────────────

export type Caixa = { peso: string; altura: string; largura: string; comprimento: string };

export const caixaVazia = (): Caixa => ({ peso: '', altura: '', largura: '', comprimento: '' });

const numero = (v: unknown): number => Number(String(v ?? '').replace(',', '.'));
const positivo = (v: unknown): boolean => numero(v) > 0;
const fmt = (v: unknown) => numero(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

/** Só as linhas que a pessoa começou a preencher valem como volume; sempre sobra pelo menos uma (a janela nunca fica sem volume). */
export const caixasDoForm = (f: Livre): Caixa[] => (Array.isArray(f?.caixas) && f.caixas.length ? f.caixas : [caixaVazia()]);

/** Soma o peso, conta os volumes e escolhe as medidas do maior volume (pelo volume em cm³). Devolve texto, como os campos antigos esperam. */
export function totaisDasCaixas(caixas: Caixa[]): { peso_total: string; volumes: string; altura: string; largura: string; comprimento: string } {
  const lista = caixas || [];
  const peso = lista.reduce((t, c) => t + (numero(c.peso) || 0), 0);
  const cm3 = (c: Caixa) => (numero(c.altura) || 0) * (numero(c.largura) || 0) * (numero(c.comprimento) || 0);
  const maior = [...lista].sort((a, b) => cm3(b) - cm3(a))[0] || caixaVazia();
  return {
    peso_total: lista.some(c => positivo(c.peso)) ? String(Math.round(peso * 1000) / 1000) : '',
    volumes: String(lista.length || 1),
    altura: String(maior.altura ?? ''), largura: String(maior.largura ?? ''), comprimento: String(maior.comprimento ?? ''),
  };
}

/** O formulário com os campos de total e de medida já preenchidos a partir das caixas — é o que o resto da gravação lê. */
export const formComTotais = <T extends Livre>(f: T) => ({ ...f, ...totaisDasCaixas(caixasDoForm(f)) });

/** Onde está o primeiro volume incompleto (15/12/2026, item 4.1): a janela de embalar leva a pessoa até o campo que falta. `mensagem` é a frase de sempre; `texto` é a forma curta da linha "Falta: …". */
export type FaltaDeVolume = { indice: number; campo: 'peso' | 'altura' | 'largura' | 'comprimento'; mensagem: string; texto: string };

export function faltaDeVolume(caixas: Caixa[]): FaltaDeVolume | null {
  const lista = caixas || [];
  if (!lista.length) return { indice: 0, campo: 'peso', mensagem: 'Informe pelo menos um volume.', texto: 'pelo menos um volume' };
  for (let i = 0; i < lista.length; i++) {
    const c = lista[i];
    const rotulo = lista.length > 1 ? `Volume ${i + 1}` : 'A embalagem';
    const de = lista.length > 1 ? ` do volume ${i + 1}` : '';
    if (!positivo(c.peso)) return { indice: i, campo: 'peso', mensagem: `${rotulo}: informe o peso (kg).`, texto: `peso${de}` };
    if (!(positivo(c.altura) && positivo(c.largura) && positivo(c.comprimento))) {
      const campo = !positivo(c.altura) ? 'altura' : !positivo(c.largura) ? 'largura' : 'comprimento';
      return { indice: i, campo, mensagem: `${rotulo}: informe as três medidas (altura, largura e comprimento, em cm): é com elas que a Logística cota o frete.`, texto: `medidas${de}` };
    }
  }
  return null;
}

/** Mensagem do que falta (vazia se está tudo certo). Cada volume pede o peso e as três medidas: é com elas que a Logística cota o frete. */
export const validarCaixas = (caixas: Caixa[]): string => faltaDeVolume(caixas)?.mensagem ?? '';

/** "Volume 1: 40 × 30 × 20 cm, 5 kg · Volume 2: …" — vazio quando há um volume só (as colunas do frete já dizem tudo). */
export function descricaoDasCaixas(caixas: Caixa[]): string {
  const lista = caixas || [];
  if (lista.length < 2) return '';
  return lista.map((c, i) => `Volume ${i + 1}: ${fmt(c.altura)} × ${fmt(c.largura)} × ${fmt(c.comprimento)} cm, ${fmt(c.peso)} kg`).join(' · ');
}
