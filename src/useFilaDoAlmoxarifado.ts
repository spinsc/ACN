// A fila do Almoxarifado e do Telecom que a tela mostra (plano do Almoxarifado, 6.7, oitava parte, 18/12/2026): o que foi lido, quando reler e o que fazer quando uma leitura falha.
// Antes era um trecho dentro de AlmoxarifadoTab.tsx; a ordem das leituras, o intervalo de 1 minuto e o que cada falha deixa na tela são os mesmos. As consultas estão em FilaDoAlmoxarifadoDados.ts.
import { useEffect, useRef, useState } from 'react';
import { separarOpsNovas, type medianaDosKits } from './AlmoxFila';
import { lerBaixasPendentes, lerFilaDoSetor, lerOpsComPendencia, lerSanadasForaDaFila, lerTempoDoKit } from './FilaDoAlmoxarifadoDados';
import type { capacidadesDoSetor } from './CapacidadesDoSetor';
import { explicarErroDoBanco } from './ErroDoBanco';
import type { Guardadas } from './FilaLeve';
import { hojeISO } from './Interface';
import { intervaloVisivel } from './IntervaloVisivel';
import { indicePendencias, travaRecebimento } from './OpPendencias';
import { chaveDoUsuario, lerVistos, pendenciasSanadas, type PendenciaSanada } from './PendenciasSanadas';
import { lerAguardandoDasOps } from './PedidoDaFaltaDaOpDados';
import type { Aguardando } from './PedidoDaFaltaDaOp';
import { lerComplementosAtivosDe, lerRemessasAtivasDe } from './Remessas';
import { aguardaOutroSetor, estaNaFilaDe } from './SeparacaoEnvio';
import { lerSinaisDeEstoque } from './SinalDeEstoqueDados';
import type { FaltaNoEstoque } from './SinalDeEstoque';
import { TIPO_VENDA_ENVIO } from './FluxoEntrega';
import type { Opl } from './OpTipo';
import type { UsuarioLogado } from './UsuarioLogado';

type Indice = Awaited<ReturnType<typeof indicePendencias>>;
type PorOp<F extends (ids: string[]) => Promise<{ porOp: unknown }>> = Awaited<ReturnType<F>>['porOp'];

export function useFilaDoAlmoxarifado({ setor, cap, currentUser }: { setor: string; cap: ReturnType<typeof capacidadesDoSetor>; currentUser: UsuarioLogado }) {
  // 0.6 (decisão D1): OPs cujo kit fechou com a baixa do estoque falhando (a marca mora em kit_conferencia.baixa_pendente); ficam em vermelho no topo até alguém "refazer a baixa"
  const [baixasAFazer, setBaixasAFazer] = useState<Opl[]>([]);
  const [erroBaixas, setErroBaixas] = useState('');
  // Onda 2, 2.4 (15/12/2026): OP → o que o estoque não cobre da lista de material (lido junto da atualização da fila, uma vez por ciclo)
  const [sinaisEstoque, setSinaisEstoque] = useState<Map<string, FaltaNoEstoque[]>>(new Map());
  const [erroSinalEstoque, setErroSinalEstoque] = useState('');
  // Onda 2, 2.3 (15/12/2026): número da OP → o que ela espera do Compras (pedido da falta de material, com a previsão de chegada)
  const [aguardandoPorOp, setAguardandoPorOp] = useState<Map<string, Aguardando[]>>(new Map());
  const [erroAguardando, setErroAguardando] = useState('');
  const [cicloDaFila, setCicloDaFila] = useState(0);   // sobe a cada leitura da fila: a faixa do frete sem pedido relê junto
  const [opls, setOpls] = useState<Opl[]>([]);
  // vendas compostas em que este setor já embalou a sua parte e o outro ainda não (Telecom, T3, 22/10/2026)
  const [aguardandoOutro, setAguardandoOutro] = useState<Opl[]>([]);
  const [loading, setLoading] = useState(false);
  // Onda 3 (14/12/2026): o tempo do kit para o painel do dia
  const [kitEmHoras, setKitEmHoras] = useState<ReturnType<typeof medianaDosKits> | null>(null);
  // item 1.6: a atualização de 1 minuto não mexe na lista debaixo do mouse; a OP que chegou é avisada e entra quando a pessoa clica
  const idsNaTela = useRef<Set<string>>(new Set());
  const [opsNovas, setOpsNovas] = useState<Opl[]>([]);
  // Remessas (envio parcial de Venda para Envio, 14/10/2026) e os complementos (03/11/2026) das OPs da fila: a linha mostra "enviadas 2 de 5" e o que falta enviar
  const [remessasPorOp, setRemessasPorOp] = useState<PorOp<typeof lerRemessasAtivasDe>>(new Map());
  const [complementosPorOp, setComplementosPorOp] = useState<PorOp<typeof lerComplementosAtivosDe>>(new Map());
  // Etapa 7.50: leitura que falha não pode parecer "nenhuma OP aguardando"
  const [erroLeitura, setErroLeitura] = useState('');
  // Quais OPs têm demanda de Serralheria/Chicotes/Compras pendurada (o kit 100% fica barrado). 12e80 (25/11/2026): `pendNaoLidas` = o que o banco recusou ler; recusa não vale como "sem pendência"
  const [pendPorOp, setPendPorOp] = useState<Indice>(new Map() as Indice);
  const [pendNaoLidas, setPendNaoLidas] = useState<string[]>([]);
  // Pendências que fecharam no setor DEPOIS que a OP já saiu do Almoxarifado: sem esta lista à parte, essas OPs somem da tela e a pendência trava a Produção para sempre (OPs 1653.2609, 23/09/2026)
  const [oplsPendenciaAlmox, setOplsPendenciaAlmox] = useState<Opl[]>([]);
  const [oplsSanadas, setOplsSanadas] = useState<Opl[]>([]);   // o PCP avisou e a OP já saiu da fila (14/12/2026)
  const [erroSanadas, setErroSanadas] = useState('');
  // O aviso grande de pendência sanada (27/10/2026): compra recebida ou fabricação concluída de OP que está com este setor; cada pessoa vê até clicar "Entendi" (PendenciasSanadas.ts)
  const [avisosSanados, setAvisosSanados] = useState<PendenciaSanada[]>([]);
  const filaGuardada = useRef<Guardadas<Opl>>(new Map());   // as OPs da fila já baixadas, com a impressão digital de cada uma

  const fetchAll = async (silent=false, segurarNovas=false) => {
    if (!silent) filaGuardada.current = new Map();   // "Tentar de novo" e a primeira leitura trazem tudo
    if (!silent && cap.temPainelDoDia) void lerTempoDoKit().then(setKitEmHoras);
    if (!silent) setLoading(true);
    const mapa = await indicePendencias();
    setPendPorOp(mapa);
    setPendNaoLidas(mapa.falhas || []);
    const { linhas: data, erro: erroOpls } = await lerFilaDoSetor(filaGuardada);
    // se a leitura falhou, fica a lista que já estava na tela (em vez de esvaziar e dizer "nenhuma OP aguardando")
    if (erroOpls) { setErroLeitura(erroOpls); if (!silent) setLoading(false); return; }
    setErroLeitura('');
    setCicloDaFila(n => n + 1);
    // cada setor vê só as OPs que são dele (22/10/2026): rádio em envio é do Telecom, o resto do Almoxarifado (SeparacaoEnvio.ts)
    // (venda composta, T3, 22/10/2026: a OP entra na fila dos dois setores até cada um embalar a sua parte; quem já embalou a dele vê a OP no painel "aguardando o outro setor")
    const daFila = (data || []).filter(o => estaNaFilaDe(o, setor));
    const { mostrar, novas } = separarOpsNovas(daFila, idsNaTela.current, segurarNovas);
    idsNaTela.current = new Set(mostrar.map(o => String(o.id)));
    setOpls(mostrar);
    setOpsNovas(novas);
    // sinal de estoque: leitura recusada deixa o que já estava na tela e avisa que não conferiu (nunca vale como "o estoque cobre")
    if (cap.temEstoque) { const sinal = await lerSinaisDeEstoque(mostrar, !cap.temEstoque); if (sinal.erro) setErroSinalEstoque(explicarErroDoBanco({ message: sinal.erro })); else { setErroSinalEstoque(''); setSinaisEstoque(sinal.mapa); } }
    // 2.3: o pedido de compra que já saiu pela falta de cada OP (uma leitura para a tela toda); leitura recusada deixa o que estava e a faixa diz que não conferiu
    if (cap.temEstoque) { const ag = await lerAguardandoDasOps(mostrar, hojeISO()); if (ag.erro) setErroAguardando(explicarErroDoBanco({ message: ag.erro })); else { setErroAguardando(''); setAguardandoPorOp(ag.mapa); } }
    setAguardandoOutro((data || []).filter(o => aguardaOutroSetor(o, setor)));
    // remessas ativas das Vendas para Envio da fila; leitura que falha deixa a que já estava na tela (a lista de OPs não depende disto)
    const rem = await lerRemessasAtivasDe(daFila.filter(o => o.tipo_projeto === TIPO_VENDA_ENVIO).map(o => o.id));
    if (!rem.erro) setRemessasPorOp(rem.porOp);
    // leitura de complementos que falha deixa o que já estava na tela (sem eles o "falta enviar" ficaria maior do que é)
    const comp = await lerComplementosAtivosDe(daFila.filter(o => o.tipo_projeto === TIPO_VENDA_ENVIO).map(o => o.id));
    if (!comp.erro) setComplementosPorOp(comp.porOp);

    // O painel de recebimento lista TODA OP com material esperando conferência, inclusive as que ainda estão na fila de kiting.
    // Antes ele excluía quem estava na fila, para não repetir a OP na tela. Só que isso criava um beco sem saída (A1656.2609, 24/09/2026): a OP em "Aguardando Almox" ficava de fora
    // do painel, e o único lugar de confirmar o recebimento era o checklist dentro da janela do kit, que não abre porque o KITING 100% fica desligado enquanto o material não é recebido.
    // Aparecer nos dois lugares é de propósito: em cima é a fila de separar, embaixo é o que dá para resolver agora.
    // leitura recusada dos avisos do PCP não vale como "nenhum aviso": fica a lista de antes e a faixa vermelha diz que não conferiu
    const sanadas = await lerSanadasForaDaFila(setor);
    if (sanadas.erro) setErroSanadas(sanadas.erro);
    else { setErroSanadas(''); setOplsSanadas(sanadas.ops); }

    let pendAlmox: Opl[] = [];
    const ids = !cap.cuidaDoMaterial ? [] : [...mapa.keys()];   // o painel de recebimento de pendência (fabricação/compra) é do Almoxarifado
    if (ids.length) {
      const pend = await lerOpsComPendencia(ids);
      if (pend.erro) { setErroLeitura(pend.erro); if (!silent) setLoading(false); return; }
      pendAlmox = pend.ops.filter(o => travaRecebimento(mapa.get(String(o.id)) || [], o).length);
      setOplsPendenciaAlmox(pendAlmox);
    } else {
      setOplsPendenciaAlmox([]);
    }
    // Onda 0, item 0.6 (11/12/2026): leitura recusada das baixas NÃO vale como "nenhuma": a faixa diz que não conseguiu conferir. O Telecom não tem estoque.
    if (cap.temEstoque) {
      const baixas = await lerBaixasPendentes();
      if (baixas.erro) setErroBaixas(baixas.erro);
      else { setErroBaixas(''); setBaixasAFazer(baixas.ops); }
    }
    // o aviso vale para as OPs que estão com este setor (a fila, as que esperam o outro setor e as que já saíram mas ainda pedem o "Recebi"); leitura que falha não mostra nada
    // (melhor calar que repetir o mesmo aviso a cada abertura), e a pessoa continua vendo a pendência na própria linha da OP
    try {
      const doSetor = [...daFila, ...(data || []).filter(o => aguardaOutroSetor(o, setor)), ...(!cap.cuidaDoMaterial ? [] : pendAlmox)];
      const unicas = [...new Map(doSetor.map(o => [String(o.id), o])).values()];
      const vistos = await lerVistos(chaveDoUsuario(currentUser));
      if (vistos.erro) console.error('Avisos de pendência sanada (leitura dos já vistos):', vistos.erro);
      else if (!document.querySelector('.modal-overlay')) setAvisosSanados(pendenciasSanadas(mapa, unicas, vistos.ids));   // com janela aberta, espera a próxima atualização (item 1.6)
    } catch (e) { console.error('Avisos de pendência sanada:', e); }
    if (!silent) setLoading(false);
  };

  // 6.1 (14/12/2026, escolha do Matheus): a cada 1 minuto (era 30 s; há uma pessoa só no Almoxarifado, e cada ação relê na hora) e só as OPs que mudaram (FilaLeve.ts)
  useEffect(() => { fetchAll(); const t = intervaloVisivel(()=>fetchAll(true, true),60000); return ()=>clearInterval(t); }, []);

  const mostrarOpsNovas = () => {
    opsNovas.forEach(o => idsNaTela.current.add(String(o.id)));
    setOpls(atual => [...atual, ...opsNovas]);
    setOpsNovas([]);
  };

  return {
    fetchAll, mostrarOpsNovas,
    opls, aguardandoOutro, opsNovas, loading, erroLeitura, cicloDaFila,
    pendPorOp, pendNaoLidas, sinaisEstoque, erroSinalEstoque, aguardandoPorOp, erroAguardando, remessasPorOp, complementosPorOp, kitEmHoras,
    oplsPendenciaAlmox, oplsSanadas, erroSanadas, avisosSanados, setAvisosSanados, baixasAFazer, erroBaixas,
  };
}
