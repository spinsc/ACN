import { faltaDeVolume, type Caixa } from './VolumesDaEmbalagem';
import { temSerialOuMotivo } from './SerialObrigatorio';

// ─────────────────────────────────────────────────────────────────────────────
// O QUE FALTA PARA FINALIZAR A EMBALAGEM (Almoxarifado, Onda 4, item 4.1, 15/12/2026)
//
// A janela de embalar tem quatro passos (Separar, Embalar, Fotos, Destino e frete) e uma linha "Falta: …" ao lado do botão Finalizar. A conta do que falta mora AQUI, num lugar só:
// é a mesma que o botão Finalizar usa para recusar a gravação (`confirmarEmbalagem`), então a linha da tela e a recusa nunca divergem. Cada falta diz em que passo está, a frase de sempre
// (`mensagem`, a que a pessoa já via), a forma curta da linha (`texto`) e o campo para onde a tela rola (`alvo`).
// As conferências que dependem de rede ou do estado da OP na hora de gravar (OP pausada, CEP que não existe, OP que mudou de etapa) continuam em `confirmarEmbalagem`: não cabem numa regra pura.
// ─────────────────────────────────────────────────────────────────────────────

export type BlocoDaEmbalagem = 'separar' | 'embalar' | 'fotos' | 'destino';

/** Os passos, na ordem em que aparecem na janela. As fotos nunca travam (são opcionais). */
export const BLOCOS: { id: BlocoDaEmbalagem; rotulo: string; opcional: boolean }[] = [
  { id: 'separar', rotulo: 'Separar', opcional: false },
  { id: 'embalar', rotulo: 'Embalar', opcional: false },
  { id: 'fotos', rotulo: 'Fotos', opcional: true },
  { id: 'destino', rotulo: 'Destino e frete', opcional: false },
];

/** Como a recusa é dita à pessoa: `alert` (caixa de aviso do navegador), `atencao` (aviso âmbar) ou `erro` (aviso vermelho). Cada falta mantém o jeito que já tinha. */
export type ViaDoAviso = 'alert' | 'atencao' | 'erro';

export type FaltaDaEmbalagem = {
  /** identifica o assunto: duas faltas do mesmo assunto (endereço) aparecem uma vez só na linha */
  chave: string;
  bloco: BlocoDaEmbalagem;
  /** a forma curta, para a linha "Falta: …" */
  texto: string;
  /** a frase completa que a recusa mostra */
  mensagem: string;
  via: ViaDoAviso;
  /** o `id` do campo da janela para onde a tela rola */
  alvo: string;
};

/** Uma linha de serial da venda para envio: o produto e o serial, como estão digitados (`sem_serial` = o motivo de a peça não ter número). */
export type LinhaDeSerial = { produto?: unknown; serial?: unknown; sem_serial?: unknown };

/** Tudo o que a conta precisa. A tela monta isto com as mesmas funções de sempre (as que leem o banco ficam de fora desta regra, por isso chegam já calculadas). */
export type EntradaDaEmbalagem = {
  vendaEnvio: boolean;
  /** venda composta: cada setor embala a sua parte, sem remessa */
  composta: boolean;
  /** a regra "pelo menos um, um por unidade": do Telecom, ou de venda para envio com item marcado (16/12/2026: no Almoxarifado quem manda é a marca do PCP) */
  serialObrigatorio: boolean;
  /** quando não é venda para envio: a frase dos itens marcados pelo PCP que estão sem o número (vazio = nenhum), ou a falha ao conferir a marca */
  faltaSerialMarcado?: string;
  /** o que a leitura das remessas da OP recusou (vazio = leu) */
  erroRemessas: string;
  /** unidades que ainda faltam sair (venda para envio) */
  saldo: number;
  /** unidades desta remessa, como a pessoa digitou (NaN = inválido) */
  unidades: number;
  erroData: string;
  erroFaltando: string;
  /** lista de seriais pronta (só o serial é digitado) */
  auto: boolean;
  /** as linhas de serial da venda para envio, na ordem da tela */
  linhasSerial: LinhaDeSerial[];
  /** a venda vira remessa (parcial, itens faltando, já saiu, rastreio ou remessa anterior) */
  comRemessa: boolean;
  /** quando não é venda para envio: o texto dos seriais da embalagem (itens da separação + "outros") */
  seriaisTexto: string;
  temConferencia: boolean;
  caixas: Caixa[];
  /** a explicação que falta na separação (vazio = tudo explicado) */
  erroConferencia: string;
  faltasCep: string[];
  faltasEndereco: string[];
  exigeEndereco: boolean;
  /** 'CIF', 'FOB' ou vazio */
  freteResponsavel: string;
  /** a frase pronta da pendência de fabricação ou compra (vazio = nenhuma) */
  mensagemPendencia: string;
  /** a recusa da saída conjunta (vazio = nenhuma) */
  erroSaidaConjunta: string;
};

const vazio = (v: unknown) => !String(v ?? '').trim();

/** "CEP de entrega inválido (precisa de 8 dígitos e não vale só zeros)" → "CEP de entrega inválido" */
const semParenteses = (t: string) => String(t).replace(/\s*\(.*\)\s*$/, '').trim();

/** O que falta, na ordem da tela. Lista vazia = pode finalizar (do ponto de vista desta conta). */
export function faltasDaEmbalagem(e: EntradaDaEmbalagem): FaltaDaEmbalagem[] {
  const lista: FaltaDaEmbalagem[] = [];
  const poe = (f: FaltaDaEmbalagem) => { lista.push(f); };

  // ── Separar ──────────────────────────────────────────────────────────────
  if (e.vendaEnvio && e.erroRemessas) {
    poe({ chave: 'remessas', bloco: 'separar', texto: 'ler as remessas da OP', via: 'atencao', alvo: 'alm-quadro-remessa',
      mensagem: `Não consegui ler as remessas desta OP (${e.erroRemessas}). Sem isso não dá para saber o que já foi enviado — feche a janela e tente de novo.` });
  }
  if (e.vendaEnvio && !(e.unidades >= 1 && e.unidades <= e.saldo)) {
    poe({ chave: 'unidades', bloco: 'separar', texto: `quantas unidades vão (de 1 a ${e.saldo})`, via: 'alert', alvo: 'alm-unidades',
      mensagem: `Informe quantas unidades vão nesta remessa: de 1 a ${e.saldo}.` });
  }
  const remessaDaOp = e.vendaEnvio && !e.composta;
  if (remessaDaOp && e.erroData) poe({ chave: 'data', bloco: 'separar', texto: 'dia de envio válido', via: 'atencao', alvo: 'alm-data-envio', mensagem: e.erroData });
  if (remessaDaOp && e.erroFaltando) poe({ chave: 'faltando', bloco: 'separar', texto: 'itens que ficaram faltando', via: 'atencao', alvo: 'alm-quadro-faltando', mensagem: e.erroFaltando });

  if (e.vendaEnvio) {
    const comSerial = (e.linhasSerial || []).filter(temSerialOuMotivo);
    const semProduto = (e.linhasSerial || []).findIndex(x => temSerialOuMotivo(x) && vazio(x?.produto));
    if (semProduto >= 0) poe({ chave: 'produto', bloco: 'separar', texto: 'produto de cada serial', via: 'alert', alvo: `alm-produto-${semProduto}`, mensagem: 'Informe o produto de cada serial.' });
    if (e.auto) {   // a lista pronta só tem item marcado pelo PCP: cada linha pede o número, ou "sem número" com o motivo
      const vazias = (e.linhasSerial || []).map((x, i) => ({ x, i })).filter(({ x }) => !temSerialOuMotivo(x));
      if (vazias.length) {
        const produtos = [...new Set(vazias.map(({ x }) => String(x?.produto ?? '')))];
        poe({ chave: 'serial', bloco: 'separar', texto: `serial de ${vazias.length} ${vazias.length === 1 ? 'item' : 'itens'}`, via: 'alert', alvo: `alm-serial-${vazias[0].i}`,
          mensagem: `Falta o serial de ${vazias.length} item(ns) da lista:\n${produtos.map(p => '• ' + p + ' (' + vazias.filter(({ x }) => String(x?.produto ?? '') === p).length + ')').join('\n')}` });
      }
    }
    if (!e.auto && e.serialObrigatorio && comSerial.length < e.unidades) {
      const primeira = (e.linhasSerial || []).findIndex(x => !temSerialOuMotivo(x));
      poe({ chave: 'serial', bloco: 'separar', texto: `serial de cada produto (${comSerial.length} de ${e.unidades})`, via: 'alert', alvo: `alm-serial-${Math.max(0, primeira)}`,
        mensagem: `Informe o serial ACN de cada produto: ${e.comRemessa ? `são ${e.unidades} unidade(s) nesta remessa` : `são ${e.unidades} unidade(s) vendida(s)`} e há ${comSerial.length} serial(is).` });
    }
  } else if (e.serialObrigatorio && vazio(e.seriaisTexto)) {
    poe({ chave: 'serial', bloco: 'separar', texto: 'número de série', via: 'alert', alvo: 'alm-seriais',
      mensagem: e.temConferencia ? 'Informe o número de série de pelo menos um item da lista de separação (coluna Serial) ou em "Outros números de série".' : 'Informe os números de série dos equipamentos.' });
  }
  if (!e.vendaEnvio && e.faltaSerialMarcado) poe({ chave: 'marcados', bloco: 'separar', texto: 'serial dos itens marcados', via: 'alert', alvo: 'alm-bloco-separacao', mensagem: e.faltaSerialMarcado });
  if (e.erroConferencia) poe({ chave: 'separacao', bloco: 'separar', texto: 'explicar a diferença na separação', via: 'atencao', alvo: 'alm-bloco-separacao', mensagem: e.erroConferencia });
  if (e.mensagemPendencia) poe({ chave: 'pendencia', bloco: 'separar', texto: 'pendência de fabricação ou compra', via: 'erro', alvo: 'alm-bloco-separar', mensagem: e.mensagemPendencia });
  if (e.erroSaidaConjunta) poe({ chave: 'saida', bloco: 'separar', texto: 'sair inteira (saída conjunta)', via: 'atencao', alvo: 'alm-quadro-remessa', mensagem: e.erroSaidaConjunta });

  // ── Embalar ──────────────────────────────────────────────────────────────
  // Peso e medidas obrigatórios (pedido do usuário em 15/10/2026): o frete nasce desta janela e a transportadora cota pelas medidas; uma embalagem foi gravada só com o peso
  // e o frete seguiu para cotação sem as três medidas. Desde 03/11/2026 vale para CADA volume (uma linha por volume).
  const volume = faltaDeVolume(e.caixas);
  if (volume) poe({ chave: 'volume', bloco: 'embalar', texto: volume.texto, via: 'atencao', alvo: `alm-${{ peso: 'peso', altura: 'alt', largura: 'larg', comprimento: 'comp' }[volume.campo]}-${volume.indice}`, mensagem: volume.mensagem });

  // ── Destino e frete ──────────────────────────────────────────────────────
  const detalhe = (e.faltasEndereco.length ? e.faltasEndereco : e.faltasCep).map(semParenteses);
  const textoEndereco = detalhe.length ? `endereço de entrega: ${detalhe.slice(0, 3).join(', ')}${detalhe.length > 3 ? ` e mais ${detalhe.length - 3}` : ''}` : 'endereço de entrega';
  if (e.faltasCep.length) {
    poe({ chave: 'endereco', bloco: 'destino', texto: textoEndereco, via: 'atencao', alvo: 'alm-bloco-destino',
      mensagem: `O endereço de entrega é preenchido pelo Comercial e esta OP está com pendência: ${e.faltasCep.join('; ')}. Use "Avisar o Comercial" na janela e embale depois que corrigirem.` });
  }
  // Sem CIF/FOB não dá para saber se a Logística precisa cotar. Em vez de seguir como CIF calada (como era até 24/09/2026), a resposta é pedida aqui, e fica gravada na OP.
  if (!e.freteResponsavel) {   // só o vazio de verdade, como o botão sempre conferiu (o campo guarda CIF, FOB ou nada)
    poe({ chave: 'frete', bloco: 'destino', texto: 'quem paga o frete (CIF ou FOB)', via: 'alert', alvo: 'alm-frete',
      mensagem: 'Informe quem paga o frete desta OP: CIF (a empresa) ou FOB (o cliente).\n\nÉ isso que decide se a Logística vai cotar o frete ou se a OP segue direto para a liberação comercial.' });
  }
  if (e.exigeEndereco && e.faltasEndereco.length) {
    poe({ chave: 'endereco', bloco: 'destino', texto: textoEndereco, via: 'atencao', alvo: 'alm-bloco-destino',
      mensagem: `Frete por conta da empresa: a Logística cota o frete pelo endereço de entrega, e quem o preenche é o Comercial. Falta: ${e.faltasEndereco.join('; ')}. Use "Avisar o Comercial" na janela.` });
  }

  // a ordem em que as faltas foram postas acima já é a da tela (Separar, Embalar, Destino e frete) e, dentro do passo, a em que o botão sempre conferiu: o teste da ordem guarda isso
  return lista;
}

/** Cada assunto uma vez só (o endereço pode vir de duas conferências). */
export function faltasSemRepeticao(faltas: FaltaDaEmbalagem[]): FaltaDaEmbalagem[] {
  const vistas = new Set<string>();
  return (faltas || []).filter(f => (vistas.has(f.chave) ? false : (vistas.add(f.chave), true)));
}

export type EstadoDoPasso = 'pronto' | 'pendente' | 'opcional';
export type PassoDaEmbalagem = { id: BlocoDaEmbalagem; rotulo: string; numero: number; faltam: number; estado: EstadoDoPasso };

/** A faixa de passos: quantas coisas faltam em cada um. As fotos são opcionais: "pronto" com pelo menos uma foto, "opcional" sem nenhuma — nunca "pendente". */
export function passosDaEmbalagem(faltas: FaltaDaEmbalagem[], fotos: number): PassoDaEmbalagem[] {
  const unicas = faltasSemRepeticao(faltas);
  return BLOCOS.map((b, i) => {
    const faltam = unicas.filter(f => f.bloco === b.id).length;
    const estado: EstadoDoPasso = b.opcional ? (fotos > 0 ? 'pronto' : 'opcional') : (faltam ? 'pendente' : 'pronto');
    return { id: b.id, rotulo: b.rotulo, numero: i + 1, faltam, estado };
  });
}

/** A linha "Falta: a · b · c e mais N": as primeiras faltas e quantas ficaram de fora. */
export function linhaDeFaltas(faltas: FaltaDaEmbalagem[], maximo = 3): { mostradas: FaltaDaEmbalagem[]; restantes: number; total: number } {
  const unicas = faltasSemRepeticao(faltas);
  return { mostradas: unicas.slice(0, maximo), restantes: Math.max(0, unicas.length - maximo), total: unicas.length };
}

/** O passo do endereço fica recolhido quando está completo; aberto quando falta algo, ou quando a pessoa o abriu. */
export const destinoRecolhido = (faltas: FaltaDaEmbalagem[], escolhaDaPessoa: boolean | null): boolean => {
  if (escolhaDaPessoa !== null) return !escolhaDaPessoa;
  return !(faltas || []).some(f => f.bloco === 'destino');
};
