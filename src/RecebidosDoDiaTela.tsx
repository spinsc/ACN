// A lista "Recebidos hoje" embaixo da fila de recebimento (11/12/2026, melhorias de média prioridade da aba, item 7; decisão do Matheus: só conferir).
// Lê sozinha ao abrir, ao trocar de dia e quando a fila pede (`versao`: depois de cada recebimento e a cada minuto, com a aba à vista).
// As regras estão em RecebidosDoDia.ts; o destino da etiqueta, em RecebimentoDestino.ts.
import { useEffect, useRef, useState } from 'react';
import { Botao, Faixa, Selo, hojeISO, type Familia } from './Interface';
import { BlocoVn } from './VisualNovoBloco';   // visual novo (etapa 12, 25/12/2026)
import { JanelaVn } from './VisualNovoJanela';
import { mdiEyeOutline, mdiPrinterOutline, mdiTagOutline, mdiImageMultipleOutline } from '@mdi/js';
import { LinkDeArquivo, ImagemPrivada, GrupoDeArquivos } from './ArquivoPrivadoTela';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { ROTULO_DA_SITUACAO, resumoDoDia, diaDoFiltro, diaDoFiltroValido, diaAnterior, imprimirRecebidos, type Recebido, type SituacaoDoRecebido } from './RecebidosDoDia';
import { lerRecebidosDoDia, lerSetoresDasOps, setoresDoPedido, type PedidoDoDestino } from './RecebimentoDestinoDados';
import { destinoDaCompra } from './RecebimentoDestino';
import { etiquetasDaEntrega, imprimirEtiquetas } from './RecebimentoEtiquetas';
import { rotuloDaNf } from './RecebimentoNf';

const FAMILIA_DA_SITUACAO: Record<SituacaoDoRecebido, Familia> = { confere: 'ok', divergencia: 'erro', parcial: 'atencao', avulso: 'info' };
const diaBr = (d: string) => /^\d{4}-\d{2}-\d{2}/.test(d) ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : d;
const JANELA_BLOQUEADA = 'O navegador bloqueou a janela de impressão. Permita janelas deste site e tente de novo.';

export function RecebidosDoDia({ versao, esperas, onVerPedido, aoContar }: {
  /** quantos registros há no dia, para o botão da visão (`null` = ainda não lido, ou a leitura falhou: `falhou`) */
  aoContar: (n: number | null, hoje: boolean, falhou: boolean) => void;
  versao: number;
  /** As demandas da Engenharia que esperam item de cada pedido (a etiqueta avisa para separar o item). */
  esperas: Map<string, { demanda: { titulo?: unknown }; item: { nome?: unknown } }[]>;
  onVerPedido: (pedidoId: string, numero: string) => void;
}) {
  const hoje = hojeISO();
  const [diaFiltro, setDiaFiltro] = useFiltroNoEndereco({ tela: 'logistica', aba: 'recebimento', chave: 'dia', padrao: 'hoje', validar: (v) => diaDoFiltroValido(v, hojeISO()) });
  const dia = diaDoFiltro(diaFiltro, hoje);
  const [lido, setLido] = useState<{ dia: string; lista: Recebido[]; pedidos: Map<string, PedidoDoDestino>; setores: Map<string, string[]>; erro: string; erroOps: string } | null>(null);
  const [lendo, setLendo] = useState(false);
  const [fotosDe, setFotosDe] = useState<Recebido | null>(null);
  const pedidoAtual = useRef(0);

  const ler = async () => {
    const meu = ++pedidoAtual.current;
    setLendo(true);
    const r = await lerRecebidosDoDia(dia);
    const ps = [...r.pedidos.values()];
    const ops = ps.length ? await lerSetoresDasOps(ps.filter((p) => p.vinculo_tipo === 'op').map((p) => String(p.vinculo_id || '')), ps.map((p) => String(p.opl || ''))) : { setores: new Map<string, string[]>(), erro: '' };
    if (meu !== pedidoAtual.current) return;   // uma leitura mais nova já começou (troca de dia): esta resposta é velha
    setLido({ dia, lista: r.lista, pedidos: r.pedidos, setores: ops.setores, erro: r.erro, erroOps: ops.erro });
    setLendo(false);
  };
  useEffect(() => { ler(); }, [dia, versao]);

  const lista = lido && lido.dia === dia ? lido.lista : [];
  const r = resumoDoDia(lista);
  const ehHoje = dia === hoje;
  const contagem = lido && lido.dia === dia && !lido.erro ? lista.length : null;
  const falhou = !!lido && lido.dia === dia && !!lido.erro;
  useEffect(() => { aoContar(contagem, ehHoje, falhou); }, [contagem, ehHoje, falhou, aoContar]);

  const etiquetaDe = (x: Recebido) => {
    const p = x.pedidoId ? lido?.pedidos.get(x.pedidoId) : undefined;
    const base = p
      ? destinoDaCompra({ vinculoTipo: p.vinculo_tipo, vinculoDescricao: p.vinculo_descricao, opl: p.opl, quemPediu: p.criado_por_nome, setoresDaOp: setoresDoPedido(p, lido?.setores || new Map()) })
      : { setor: 'A definir', detalhe: 'Registro sem pedido de compra: confira com quem registrou', certo: false };
    const daEngenharia = x.pedidoId ? (esperas.get(x.pedidoId) || []) : [];
    const destino = daEngenharia.length
      ? { ...base, detalhe: `${base.detalhe} · A Engenharia espera: ${[...new Set(daEngenharia.map((e) => String(e.item.nome || '')))].join('; ')} (separe para ela)`, certo: base.certo }
      : base;
    return etiquetasDaEntrega({
      pedido: x.numeroPedido || 'Sem pedido', oc: x.oc, fornecedor: x.fornecedor, nf: x.nf, dia: x.diaDaChegada, quemPediu: p?.criado_por_nome || '',
      itens: [], nomeDoPedido: x.descricao.replace(/^lote parcial:\s*/i, ''), quantidadeSemItens: '', destino,   // a descrição do comprovante já traz a quantidade de cada item
    });
  };

  return (
    <div className="acn-rec-dia" data-recebidos-do-dia>
      <BlocoVn titulo={`${ehHoje ? 'Recebidos hoje' : `Recebidos em ${diaBr(dia)}`} (${lista.length})`}>
        <div className="acn-rec-dia-barra">
          <div className="acn-rec-dias" role="group" aria-label="Dia">
            <Botao pequeno variante={ehHoje ? 'primario' : undefined} onClick={() => setDiaFiltro('hoje')}>Hoje</Botao>
            <Botao pequeno variante={dia === diaAnterior(hoje) ? 'primario' : undefined} onClick={() => setDiaFiltro(diaAnterior(hoje))}>Ontem</Botao>
            <input type="date" className="acn-input acn-rec-dia-campo" value={dia} max={hoje} aria-label="Escolher o dia"
              onChange={(e) => { const v = e.target.value; if (diaDoFiltroValido(v, hoje)) setDiaFiltro(v === hoje ? 'hoje' : v); }} />
          </div>
          <Botao pequeno icone={mdiPrinterOutline} disabled={!lista.length}
            title="Imprime a lista do dia, com uma coluna para marcar à mão cada nota do maço"
            onClick={() => { if (!imprimirRecebidos(lista, dia)) alert(JANELA_BLOQUEADA); }}>Imprimir a lista do dia</Botao>
          {lendo && <span className="acn-fraco">Atualizando…</span>}
        </div>
        {lido?.erro && (
          <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>
            {lido.lista.length ? `A lista está incompleta: ${lido.erro}.` : `Não foi possível ler o que foi recebido neste dia (${lido.erro}). Isto não quer dizer que nada foi recebido.`}
          </Faixa>
        )}
        {lido?.erroOps && <Faixa tom="erro">Não foi possível ler as OPs dos pedidos ({lido.erroOps}): a etiqueta das compras de OP sai com "Quem separa a OP — confira".</Faixa>}
        {lista.length > 0 && (
          <div className="acn-fraco acn-rec-dia-resumo" data-resumo-do-dia>
            {r.total} registro{r.total === 1 ? '' : 's'} · {r.notas} nota{r.notas === 1 ? '' : 's'} diferente{r.notas === 1 ? '' : 's'}
            {r.divergencias > 0 && <> · <span className="acn-txt-erro">{r.divergencias} com divergência</span></>}
            {r.parciais > 0 && <> · {r.parciais} lote{r.parciais === 1 ? '' : 's'} parcial{r.parciais === 1 ? '' : 'is'}</>}
            {r.semNf > 0 && <> · <span className="acn-txt-erro">{r.semNf} sem número de NF</span></>}
          </div>
        )}
        {!lido || lido.dia !== dia ? <div className="acn-empty">Carregando…</div> : !lista.length ? (
          lido.erro ? null : <div className="acn-empty" data-dia-vazio>Nada foi registrado {ehHoje ? 'hoje' : `em ${diaBr(dia)}`}.</div>
        ) : (
          <div className="acn-rolagem"><table className="acn-tabela">
            <thead><tr><th>Hora</th><th>Pedido</th><th>Fornecedor</th><th>NF</th><th>O que chegou</th><th>Situação</th><th>Quem registrou</th><th>Ação</th></tr></thead>
            <tbody>
              {lista.map((x) => (
                <tr key={x.id} data-recebido-pedido={x.numeroPedido || undefined} data-recebido-situacao={x.situacao}>
                  <td>{x.hora || '—'}</td>
                  <td>{x.numeroPedido || '—'}{x.oc && <div className="acn-fraco">{x.oc}</div>}</td>
                  <td>{x.fornecedor || '—'}</td>
                  <td className="acn-rec-nf">{x.nf || <span className="acn-txt-erro">sem NF</span>}</td>
                  <td className="acn-texto-longo">{x.descricao || '—'}{x.quantidade && <div className="acn-fraco">Qtd: {x.quantidade}</div>}
                    {x.diaDaChegada && x.diaDaChegada !== dia && <div className="acn-fraco">chegou em {diaBr(x.diaDaChegada)}</div>}</td>
                  <td><Selo familia={FAMILIA_DA_SITUACAO[x.situacao]} ponto={false}>{ROTULO_DA_SITUACAO[x.situacao]}</Selo></td>
                  <td>{x.quem || '—'}</td>
                  <td><div className="acn-dev-acoes">
                    {x.pedidoId && <Botao pequeno icone={mdiEyeOutline} onClick={() => onVerPedido(x.pedidoId!, x.numeroPedido)}>Ver pedido</Botao>}
                    <Botao pequeno icone={mdiTagOutline} title="Imprime a etiqueta para colar na caixa (para onde levar)" onClick={() => { if (!imprimirEtiquetas(etiquetaDe(x))) alert(JANELA_BLOQUEADA); }}>Etiqueta</Botao>
                    {x.fotos.length > 0 && <Botao pequeno icone={mdiImageMultipleOutline} onClick={() => setFotosDe(x)}>Fotos ({x.fotos.length})</Botao>}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
        <div className="acn-ajuda">Esta lista é só para conferir. Recebeu o pedido errado? O Compras volta o pedido para "Comprado" e ele reaparece na fila.</div>
      </BlocoVn>

      {fotosDe && (
        <JanelaVn tamanho="media" nome="Fotos do recebimento" titulo={`Fotos — ${fotosDe.numeroPedido || fotosDe.fornecedor} · ${rotuloDaNf(fotosDe.nf) || 'NF —'}`} onFechar={() => setFotosDe(null)}>
            <GrupoDeArquivos zip={`Fotos do recebimento ${fotosDe.numeroPedido || ''}`}>
              <div className="acn-fotos acn-fotos-centro">
                {fotosDe.fotos.map((url, i) => (
                  <LinkDeArquivo key={i} valor={url} nome={`foto ${i + 1}`} foto>
                    <ImagemPrivada valor={url} alt={`foto ${i + 1}`} className="acn-foto-grande" />
                  </LinkDeArquivo>
                ))}
              </div>
            </GrupoDeArquivos>
        </JanelaVn>
      )}
    </div>
  );
}
