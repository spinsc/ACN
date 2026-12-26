// A conferência "nota de entrada × pedido de compra × recebimento" (09/12/2026, E7 de MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md). Três peças:
//  • a visão "Pedidos" da aba Notas de entrada (Fiscal, Compras e Financeiro): cada fornecedor de cada pedido comprado ou recebido, com a nota ligada e o veredito (valor dentro ou fora da tolerância);
//  • a janela "Notas deste pedido": liga uma nota guardada ao fornecedor do pedido ou desliga (com motivo);
//  • o quadro das notas já guardadas dentro do recebimento da Logística: quem recebe pode usar o número de uma nota que já chegou.
// O banco faz a conta (regras e textos em ComprasConferencia.ts). A conferência SÓ AVISA: nada aqui trava o recebimento nem o pagamento (decidido em 09/12/2026).
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { mdiRefresh, mdiDownload, mdiLinkVariant, mdiLinkVariantOff, mdiAutoFix, mdiCog } from '@mdi/js';
import { Botao, Chips, Faixa, Selo, type Familia, type Tom } from './Interface';
import { JanelaVn } from './VisualNovoJanela';
import { BarraVn, BuscaVn, DadosVn, SeloVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import type { TomVn } from './VisualNovoRegras';
import { AbaFis, SobreFis, type MolduraFis } from './FiscalPecasVn';
import { baixarPlanilha } from './ExportarPlanilha';
import { pedirTexto } from './Feedback';
import { dinheiro, dataCurta } from './FiscalEntradaComum';
import { OPCOES_DO_FILTRO_DE_EMPRESA, passaNoFiltroDeEmpresa, rotuloDaEmpresa, TODAS_AS_EMPRESAS, type FiltroDeEmpresa } from './Empresas';
import { podeConferirNotasDoPedido, podeMudarToleranciaDaConferencia } from './utils/permissoes';
import {
  chaveDaLinha, erroDaTolerancia, filtrarLinhas, fraseDaDiferenca, fraseDaQuantidade, fraseDoVeredito, frasePct, lerTolerancia as lerToleranciaDigitada, MOTIVO_MINIMO_DE_LETRAS, ordenarParaOlhar,
  resumoDaConferencia, ROTULO_DA_SITUACAO, FILTRO_DE_PARTIDA, type Candidata, type Candidatas, type FiltroDaConferencia, type LinhaDaConferencia, type SituacaoDaConferencia,
} from './ComprasConferencia';
import {
  desligarNotaDoPedido, gravarTolerancia, lerConferenciaDosPedidos, lerNotasCandidatas, lerTolerancia, ligarNotaAoPedido, ligarNotasSozinho, type ConferenciaLida, type ToleranciaLida,
} from './ComprasConferenciaDados';
import type { UsuarioLogado } from './UsuarioLogado';
import './fiscal.css';

// visual novo: as janelas na etapa 10 (25/12/2026); a visão "Pedidos", Lista com o pedido ao lado ou Tabela, na etapa 21 (26/12/2026)
function Janela({ titulo, sub, onClose, pequena = false, gravando = false, children, rodape }: { titulo: string; sub?: string; onClose: () => void; pequena?: boolean; gravando?: boolean; children?: React.ReactNode; rodape?: React.ReactNode }) {
  return <JanelaVn titulo={titulo} nome={titulo} sub={sub} tamanho={pequena ? 'pequena' : 'media'} className={`acn-cnf-jan ${pequena ? 'acn-fcad-box-p' : 'acn-fcad-box'}`} onFechar={() => { if (!gravando) onClose(); }} rodape={rodape}>{children}</JanelaVn>;
}

const LIMITE_NA_TELA = 200;
const FAMILIA: Record<SituacaoDaConferencia, Familia> = { sem_nota: 'neutro', dentro: 'ok', fora: 'erro', atencao: 'erro', nao_conferivel: 'atencao', nota_cancelada: 'erro' };
const TOM: Record<SituacaoDaConferencia, TomVn> = { sem_nota: 'neutro', dentro: 'bom', fora: 'ruim', atencao: 'ruim', nao_conferivel: 'atencao', nota_cancelada: 'ruim' };
const nomeDaNota = (n: { numero: number | null; serie: number | null }) => `${n.numero ?? '—'}${n.serie != null ? `/${n.serie}` : ''}`;

// Rótulo curto na tabela (a frase inteira vai no balão do selo e na janela da nota): "Fora da tolerância (−9,41%)" fazia a coluna passar de 190 px e a tabela perdia a coluna "Ações" até 768 px.
const ROTULO_CURTO: Record<SituacaoDaConferencia, string> = { sem_nota: 'Sem nota', dentro: 'Dentro', fora: 'Fora', atencao: 'Atenção', nao_conferivel: 'Não conferível', nota_cancelada: 'Nota cancelada' };
const rotuloDoSelo = (l: LinhaDaConferencia) => (l.situacao === 'fora' || l.situacao === 'dentro' ? `${ROTULO_CURTO[l.situacao]}${l.diferenca_pct != null ? ` ${frasePct(l.diferenca_pct)}` : ''}` : ROTULO_CURTO[l.situacao]);
export function SeloDaConferencia({ l }: { l: LinhaDaConferencia }) {
  return <Selo familia={FAMILIA[l.situacao]} ponto={false} title={fraseDoVeredito(l)}>{rotuloDoSelo(l)}</Selo>;
}

// ═══ Uma entrega, com as notas ligadas e as que podem ser ligadas: a mesma ficha ao lado da lista e na janela ═══
type PropsDaEntrega = { linha: LinhaDaConferencia; currentUser: UsuarioLogado; verValores: boolean; onMudou: (texto: string, tom: Tom) => void };
/** `onReler`: outra pessoa mexeu antes; fechar a janela (ou reler a lista) e ver o de agora. */
function NotasDaEntrega({ linha, currentUser, verValores, onMudou, onReler, rotuloDoReler }: PropsDaEntrega & { onReler: () => void; rotuloDoReler: string }) {
  const podeLigar = podeConferirNotasDoPedido(currentUser);
  const [lidas, setLidas] = useState<{ candidatas: Candidatas | null; erro: string } | null>(null);
  const [erro, setErro] = useState('');
  const [reler, setReler] = useState(false);
  const [ocupado, setOcupado] = useState('');   // depois de gravar fica ocupado: quem chama fecha a janela ou monta a ficha de novo
  const contexto = { numeroPedido: linha.numero_pedido, fornecedor: linha.fornecedor };

  const ler = useCallback(async () => { setLidas(null); setLidas(await lerNotasCandidatas(linha.pedido_id, linha.cotacao_id)); }, [linha.pedido_id, linha.cotacao_id]);
  useEffect(() => { ler(); }, [ler]);

  const ligar = async (c: Candidata) => {
    if (ocupado) return;
    setErro(''); setReler(false); setOcupado(c.chave);
    const r = await ligarNotaAoPedido(linha.pedido_id, linha.cotacao_id, c.chave, currentUser, { ...contexto, numeroNota: c.numero });
    if (!r.ok) { setOcupado(''); setErro(r.erro); setReler(r.reler); return; }
    onMudou(`Nota ${nomeDaNota(c)} ligada ao pedido ${linha.numero_pedido || ''} (${linha.fornecedor}).${r.avisos.length ? ' Atenção: ' + r.avisos.join(' ') : ''}`, r.avisos.length || r.situacao === 'fora' || r.situacao === 'atencao' ? 'atencao' : 'ok');
  };
  const desligar = async (n: LinhaDaConferencia['notas'][number]) => {
    if (ocupado) return;
    const motivo = await pedirTexto(`Por que a nota ${nomeDaNota(n)} não é deste fornecedor do pedido? (${MOTIVO_MINIMO_DE_LETRAS} letras ou mais; fica no histórico e o sistema não a liga de novo sozinho)`);
    if (motivo == null) return;
    if (motivo.trim().length < MOTIVO_MINIMO_DE_LETRAS) { setErro(`Diga o motivo (${MOTIVO_MINIMO_DE_LETRAS} letras ou mais). Nada foi desligado.`); return; }
    setErro(''); setReler(false); setOcupado(n.chave);
    const r = await desligarNotaDoPedido(linha.pedido_id, linha.cotacao_id, n.chave, motivo.trim(), currentUser, { ...contexto, numeroNota: n.numero });
    if (!r.ok) { setOcupado(''); setErro(r.erro); setReler(r.reler); return; }
    onMudou(`Nota ${nomeDaNota(n)} desligada do pedido ${linha.numero_pedido || ''} (${linha.fornecedor}).`, 'ok');
  };

  const candidatas = lidas?.candidatas?.candidatas.filter(c => !linha.notas.some(n => n.chave === c.chave)) ?? [];
  return (
    <>
      <dl className="acn-fcad-dados acn-pcp-caixa">
        <div><dt>Pedido</dt><dd><strong>{linha.numero_pedido || '—'}</strong>{linha.numero_oc ? ` · ${linha.numero_oc}` : ''} · {linha.status_compra}</dd></div>
        <div><dt>Fornecedor</dt><dd>{linha.fornecedor}{linha.empresa ? ` · ${rotuloDaEmpresa(linha.empresa)}` : ''}</dd></div>
        <div><dt>Recebimento</dt><dd>{linha.data_recebimento ? dataCurta(linha.data_recebimento) : 'ainda não recebido'}{linha.nf_digitada ? ` · NF digitada: ${linha.nf_digitada}` : ''}</dd></div>
        {verValores && <div><dt>Valor do pedido (sem frete cobrado à parte)</dt><dd>{dinheiro(linha.valor_pedido)}</dd></div>}
      </dl>
      <Faixa tom={linha.situacao === 'dentro' ? 'ok' : linha.situacao === 'sem_nota' || linha.situacao === 'nao_conferivel' ? 'atencao' : 'erro'}>{fraseDoVeredito(linha)}{linha.notas.length > 0 && linha.situacao !== 'nota_cancelada' && linha.situacao !== 'nao_conferivel' && linha.situacao !== 'sem_nota' ? ` (${fraseDaQuantidade(linha)}.)` : ''}</Faixa>
      {linha.empresa_diferente && <Faixa tom="atencao">A nota ligada é de outra empresa que a do pedido: confira se não foi ligada ao pedido errado.</Faixa>}
      {erro && <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={onReler}>{rotuloDoReler}</Botao> : undefined}>{erro}</Faixa>}

      <h3 className="acn-fcad-secao-tit">Notas ligadas a este fornecedor</h3>
      {!linha.notas.length && <p className="acn-fcad-dica">Nenhuma nota ligada ainda.</p>}
      <ul className="acn-fent-sugs">
        {linha.notas.map(n => (
          <li key={n.chave}>
            <div className="acn-fent-sug">
              <span className="acn-fent-sug-nome">Nota {nomeDaNota(n)}{n.emissao_dia ? ` · ${dataCurta(n.emissao_dia)}` : ''}</span>
              <span className="acn-fent-sug-info">
                <span>{n.emitente_nome || '—'}{n.empresa ? ` · ${rotuloDaEmpresa(n.empresa)}` : ''}</span>
                {verValores && n.valor_nf != null && <span>valor sem frete: {dinheiro(n.valor_nf)}</span>}
                <Selo familia={n.origem === 'manual' ? 'info' : 'neutro'} ponto={false}>{n.origem === 'manual' ? `ligada à mão${n.ligada_por ? ` por ${n.ligada_por}` : ''}` : 'ligada pelo sistema'}</Selo>
                {n.cancelada && <Selo familia="erro" ponto={false}>cancelada</Selo>}
                {n.compartilhada && <Selo familia="atencao" ponto={false} title="A mesma nota está ligada a mais de um fornecedor ou pedido">também em outro pedido</Selo>}
              </span>
              {podeLigar && <div className="acn-fcad-acoes"><Botao pequeno variante="discreto" icone={mdiLinkVariantOff} disabled={!!ocupado} onClick={() => desligar(n)}>Desligar</Botao></div>}
            </div>
          </li>
        ))}
      </ul>

      <h3 className="acn-fcad-secao-tit">Notas guardadas que podem ser deste fornecedor</h3>
      {!lidas && <p className="acn-fcad-dica">Procurando as notas guardadas…</p>}
      {lidas?.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>Não foi possível procurar as notas ({lidas.erro}).</Faixa>}
      {lidas && !lidas.erro && !candidatas.length && <p className="acn-fcad-dica">Nenhuma outra nota guardada se parece com este pedido. Se a nota ainda não foi guardada, solte o XML dela na visão "Notas": o sistema a liga sozinho quando o número digitado no recebimento bater.</p>}
      <ul className="acn-fent-sugs">
        {candidatas.map(c => (
          <li key={c.chave}>
            <div className="acn-fent-sug">
              <span className="acn-fent-sug-nome">Nota {nomeDaNota(c)}{c.emissao_dia ? ` · ${dataCurta(c.emissao_dia)}` : ''}</span>
              <span className="acn-fent-sug-info">
                <span>{c.emitente_nome || '—'}{c.empresa ? ` · ${rotuloDaEmpresa(c.empresa)}` : ''}</span>
                {verValores && c.valor_nf != null && <span>valor sem frete: {dinheiro(c.valor_nf)}</span>}
                {c.pelo_numero && <Selo familia="info" ponto={false}>é o número digitado no recebimento</Selo>}
                {!c.prova_do_fornecedor && <Selo familia="atencao" ponto={false} title="O fornecedor da nota não é o do pedido (nem pelo cadastro nem pelo CNPJ)">fornecedor diferente</Selo>}
                {c.diferenca_pct != null && <span>{fraseDaDiferenca({ diferenca_pct: c.diferenca_pct })}</span>}
                {c.situacao_se_ligar && <Selo familia={FAMILIA[c.situacao_se_ligar]} ponto={false}>se ligar: {ROTULO_DA_SITUACAO[c.situacao_se_ligar].toLowerCase()}</Selo>}
                {c.ja_ligada_em.length > 0 && <Selo familia="atencao" ponto={false}>já ligada a {c.ja_ligada_em.join(', ')}</Selo>}
              </span>
              {podeLigar && <div className="acn-fcad-acoes"><Botao pequeno icone={mdiLinkVariant} disabled={!!ocupado} onClick={() => ligar(c)}>{ocupado === c.chave ? 'Ligando…' : 'Ligar esta nota'}</Botao></div>}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

function NotasDaEntregaModal({ onClose, ...props }: PropsDaEntrega & { onClose: () => void }) {
  return (
    <Janela titulo={`Notas do pedido ${props.linha.numero_pedido || ''} — ${props.linha.fornecedor}`} onClose={onClose} rodape={<Botao onClick={onClose}>Fechar</Botao>}>
      <NotasDaEntrega {...props} onReler={onClose} rotuloDoReler="Fechar e ler de novo" />
    </Janela>
  );
}

// ═══ A tolerância ═════════════════════════════════════════════════════════════════════════════
function ToleranciaModal({ currentUser, onClose, onMudou }: { currentUser: UsuarioLogado; onClose: () => void; onMudou: (pct: number) => void }) {
  const [lida, setLida] = useState<ToleranciaLida | null>(null);
  const [pct, setPct] = useState('');
  const [motivo, setMotivo] = useState('');
  const [gravando, setGravando] = useState(false);
  const [erro, setErro] = useState('');
  const ler = useCallback(async () => { setLida(null); const r = await lerTolerancia(); setLida(r); if (r.atual) setPct(String(r.atual.pct).replace('.', ',')); }, []);
  useEffect(() => { ler(); }, [ler]);
  const pode = podeMudarToleranciaDaConferencia(currentUser) && !!lida?.podeAlterar;
  const impedimento = erroDaTolerancia(pct, motivo, lida?.atual?.pct ?? null);
  const gravar = async () => {
    const v = lerToleranciaDigitada(pct);
    if (gravando || impedimento || v == null) return;
    setGravando(true); setErro('');
    const r = await gravarTolerancia(v, motivo.trim(), currentUser);
    setGravando(false);
    if (!r.ok) { setErro(r.erro); return; }
    onMudou(v); onClose();
  };
  const quando = (iso: string | null) => (iso ? dataCurta(iso.slice(0, 10)) : '—');
  return (
    <Janela titulo="Tolerância da conferência" onClose={onClose} pequena gravando={gravando}
      rodape={<>{pode && <Botao variante="primario" disabled={gravando || !!impedimento} onClick={gravar}>{gravando ? 'Gravando…' : 'Mudar a tolerância'}</Botao>}<Botao onClick={onClose} disabled={gravando}>Fechar</Botao></>}>
      <p className="acn-fcad-dica">A tolerância é a diferença aceita entre o valor do pedido e o valor da nota (os dois sem o frete cobrado à parte), para mais ou para menos. Dentro dela a nota fica "dentro da tolerância"; fora, aparece como aviso para o Financeiro. Ela só avisa: não trava o recebimento nem o pagamento.</p>
      {!lida && <p className="acn-fcad-dica">Lendo…</p>}
      {lida?.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>Não foi possível ler a tolerância ({lida.erro}).</Faixa>}
      {lida?.atual && (
        <>
          <dl className="acn-fcad-dados">
            <div><dt>Tolerância de agora</dt><dd><strong>{lida.atual.pct.toLocaleString('pt-BR')}%</strong> (para mais ou para menos)</dd></div>
            <div><dt>Definida por</dt><dd>{lida.atual.por || '—'} em {quando(lida.atual.em)}</dd></div>
            <div><dt>Motivo</dt><dd>{lida.atual.motivo || '—'}</dd></div>
          </dl>
          {pode ? (
            <div className="acn-fent-novo">
              <label className="acn-fpro-fator">Nova tolerância, em por cento (entre 0 e 50)
                <input className="acn-input" inputMode="decimal" value={pct} onChange={e => { setPct(e.target.value); setErro(''); }} aria-label="Nova tolerância" />
              </label>
              <label className="acn-fpro-fator">Motivo da mudança ({MOTIVO_MINIMO_DE_LETRAS} letras ou mais)
                <input className="acn-input" value={motivo} onChange={e => { setMotivo(e.target.value); setErro(''); }} aria-label="Motivo da mudança" />
              </label>
              {impedimento && (pct !== String(lida.atual.pct).replace('.', ',') || motivo) && <p className="acn-fcad-dica">{impedimento}</p>}
            </div>
          ) : <p className="acn-fcad-dica">Só o Admin e o gerente do Financeiro mudam a tolerância.</p>}
          {erro && <Faixa tom="erro">{erro}</Faixa>}
          {lida.historico.length > 1 && (
            <>
              <h3 className="acn-fcad-secao-tit">Histórico</h3>
              <ul className="acn-fent-sugs">{lida.historico.map((h, i) => <li key={i}><div className="acn-fent-sug"><span className="acn-fent-sug-nome">{h.pct.toLocaleString('pt-BR')}%</span><span className="acn-fent-sug-info"><span>{h.por || '—'} · {quando(h.em)}</span><span>{h.motivo || ''}</span></span></div></li>)}</ul>
            </>
          )}
        </>
      )}
    </Janela>
  );
}

// ═══ A visão "Pedidos" ═══════════════════════════════════════════════════════════════════════
export function ConferenciaDosPedidos({ moldura, currentUser, verValores }: { moldura: MolduraFis; currentUser: UsuarioLogado; verValores: boolean }) {
  const podeLigar = podeConferirNotasDoPedido(currentUser);
  const [lida, setLida] = useState<ConferenciaLida | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [filtro, setFiltro] = useState<FiltroDaConferencia>(FILTRO_DE_PARTIDA);
  const [empresa, setEmpresa] = useState<FiltroDeEmpresa>(TODAS_AS_EMPRESAS);
  const [aberta, setAberta] = useState<string | null>(null);
  const [escolhida, setEscolhida] = useState<string | null>(null);   // o pedido ao lado da lista
  const [versao, setVersao] = useState(0);                           // sobe depois de ligar ou desligar: a ficha ao lado procura as notas de novo
  const [tolerancia, setTolerancia] = useState(false);
  const [resultado, setResultado] = useState<{ tom: Tom; texto: string } | null>(null);
  const [procurando, setProcurando] = useState(false);
  const set = (p: Partial<FiltroDaConferencia>) => setFiltro(f => ({ ...f, ...p }));

  const carregar = useCallback(async () => { setCarregando(true); const r = await lerConferenciaDosPedidos(); setLida(r); setCarregando(false); return !r.erro; }, []);
  useEffect(() => { carregar(); }, [carregar]);

  const linhas = useMemo(() => lida?.conferencia?.linhas ?? [], [lida]);
  const daEmpresa = useMemo(() => linhas.filter(l => passaNoFiltroDeEmpresa(l.empresa, empresa)), [linhas, empresa]);
  const resumo = useMemo(() => resumoDaConferencia(daEmpresa), [daEmpresa]);
  const filtradas = useMemo(() => ordenarParaOlhar(filtrarLinhas(daEmpresa, filtro)), [daEmpresa, filtro]);
  const semLeitura = !lida?.conferencia;
  const abertaLinha = aberta ? linhas.find(l => chaveDaLinha(l) === aberta) || null : null;
  const tol = lida?.conferencia?.tolerancia_pct ?? null;

  const procurar = async () => {
    if (procurando) return;
    setProcurando(true); setResultado(null);
    const r = await ligarNotasSozinho();
    setProcurando(false);
    if (!r.ok) { setResultado({ tom: 'erro', texto: `Não foi possível procurar as notas: ${r.erro}` }); return; }
    setResultado({
      tom: 'ok',
      texto: r.ligadas ? `${r.ligadas} nota(s) ligada(s) sozinhas (o número digitado no recebimento bate com uma só nota do mesmo fornecedor).${r.ambiguas ? ` ${r.ambiguas} ficou(aram) sem ligar porque mais de uma nota tem o número: ligue à mão.` : ''}`
        : r.ambiguas ? `Nenhuma ligada sozinha: em ${r.ambiguas} pedido(s) mais de uma nota tem o número digitado. Ligue à mão.` : `Nada novo para ligar sozinho (${r.avaliadas} pedido(s) com nota digitada conferidos).`,
    });
    await carregar();
  };

  const exportar = async () => {
    await baixarPlanilha('Conferencia_nota_x_pedido', [{
      nome: 'Conferência', colunas: [{ rotulo: 'Pedido' }, { rotulo: 'OC' }, { rotulo: 'Fornecedor', largura: 32 }, { rotulo: 'Empresa' }, { rotulo: 'Situação do pedido' }, { rotulo: 'Recebido em', largura: 12 }, { rotulo: 'NF digitada', largura: 16 },
        { rotulo: 'Notas ligadas', largura: 22 }, ...(verValores ? [{ rotulo: 'Valor do pedido', formato: 'moeda' as const }, { rotulo: 'Valor da nota', formato: 'moeda' as const }] : []),
        { rotulo: 'Diferença %' }, { rotulo: 'Conferência', largura: 20 }, { rotulo: 'Quantidade', largura: 30 }],
      linhas: filtradas.map(l => [l.numero_pedido || '', l.numero_oc || '', l.fornecedor, l.empresa ? rotuloDaEmpresa(l.empresa) : '', l.status_compra, dataCurta(l.data_recebimento), l.nf_digitada || '',
        l.notas.map(nomeDaNota).join(', '), ...(verValores ? [l.valor_pedido ?? '', l.valor_nota ?? ''] : []), l.diferenca_pct ?? '', ROTULO_DA_SITUACAO[l.situacao], fraseDaQuantidade(l)]),
    }]);
  };

  const { ver, troca, visoes, embutida } = moldura;
  const naLista = ver === 'lista';
  const lerDeNovo = async () => { setResultado(null); if (await carregar()) setResultado({ tom: 'info', texto: 'Lista lida de novo.' }); setVersao(v => v + 1); };
  const depoisDeMudar = async (texto: string, tom: Tom) => { setResultado({ tom, texto }); await carregar(); setVersao(v => v + 1); };
  const notasDe = (l: LinhaDaConferencia) => l.notas.map(n => <div key={n.chave}>{nomeDaNota(n)}{n.cancelada ? ' (cancelada)' : ''}{n.compartilhada ? ' (dividida)' : ''}<span className="acn-fraco"> · {n.origem === 'manual' ? 'à mão' : 'sozinho'}</span></div>);
  const vazia = carregando ? 'Lendo os pedidos…' : semLeitura ? 'Os pedidos não foram lidos.' : !linhas.length ? 'Nenhum pedido comprado ou recebido neste período.' : filtro.situacao === 'olhar' && !filtro.busca ? 'Nada fora da tolerância, com quantidade diferente ou com nota cancelada. Veja "Sem nota" para o que ainda falta ligar.' : 'Nenhum pedido com esse filtro.';
  const ajuda = <p className="acn-ajuda">Cada fornecedor de cada pedido <strong>comprado ou recebido</strong>, com a nota de entrada ligada a ele e a conferência do valor: a nota, sem o frete que ela traz, contra o pedido, sem o frete cobrado à parte. {podeLigar
    ? <>A Logística continua digitando a NF no recebimento; quando a nota guardada tem o mesmo número e o mesmo fornecedor o sistema a liga sozinho, e o que ele não souber ligar você liga aqui. <strong>A conferência só avisa: não trava o recebimento nem o pagamento.</strong></>
    : <>Você pode consultar.</>}</p>;
  const numeros = <DadosVn dados={[
    { rotulo: 'Para olhar', tom: !semLeitura && resumo.olhar ? 'ruim' : undefined, valor: <>{semLeitura ? '—' : resumo.olhar}<small>{semLeitura ? 'sem leitura' : `${resumo.porSituacao.fora} fora da tolerância · ${resumo.porSituacao.atencao} com quantidade diferente · ${resumo.porSituacao.nota_cancelada} com nota cancelada`}</small></> },
    { rotulo: 'Sem nota', valor: <>{semLeitura ? '—' : resumo.porSituacao.sem_nota}<small>{semLeitura ? 'sem leitura' : 'ainda sem nota ligada'}</small></> },
    { rotulo: 'Dentro da tolerância', valor: <>{semLeitura ? '—' : resumo.porSituacao.dentro}<small>{semLeitura ? 'sem leitura' : `de ${resumo.total} fornecedor(es) de pedido`}</small></> },
    { rotulo: 'Tolerância', valor: <>{tol == null ? '—' : `${tol.toLocaleString('pt-BR')}%`}<small>para mais ou para menos</small></> },
  ]} />;
  const limite = filtradas.length > LIMITE_NA_TELA && <Faixa tom="atencao">Mostrando os {LIMITE_NA_TELA} primeiros de {filtradas.length}. Use a busca; a planilha leva todos.</Faixa>;

  return (
    <AbaFis className="acn-fis-entrada" visoes={visoes} embutida={embutida} rola={!naLista} aberta={!!escolhida}
      barra={(
        <BarraVn direita={<>
          <Botao pequeno icone={mdiRefresh} onClick={carregar} disabled={carregando}>Atualizar</Botao>
          {podeLigar && <Botao pequeno icone={mdiAutoFix} onClick={procurar} disabled={procurando || carregando || semLeitura} title="Liga sozinho as notas guardadas cujo número bate com o digitado no recebimento (mesmo fornecedor, uma nota só)">{procurando ? 'Procurando…' : 'Ligar as que batem'}</Botao>}
          <Botao pequeno icone={mdiCog} onClick={() => setTolerancia(true)}>Tolerância</Botao>
          <Botao pequeno icone={mdiDownload} onClick={exportar} disabled={carregando || !filtradas.length}>Baixar planilha</Botao>
          {!embutida && troca}
        </>}>
          <BuscaVn valor={filtro.busca} onChange={v => set({ busca: v })} aria-label="Buscar pedido" dica="Pedido, OC, fornecedor, nota…" />
          <select className="acn-input acn-select-mini" value={filtro.momento} onChange={e => set({ momento: e.target.value as FiltroDaConferencia['momento'] })} aria-label="Situação do pedido">
            <option value="todos">Comprados e recebidos</option><option value="Comprado">Só comprados (ainda não recebidos)</option><option value="Recebido">Só recebidos</option>
          </select>
          <Chips rotulo="Mostrar" ativo={filtro.situacao} onChange={v => set({ situacao: v as FiltroDaConferencia['situacao'] })} itens={[
            { id: 'olhar', rotulo: 'Para olhar', contagem: semLeitura ? null : resumo.olhar || null, titulo: 'Fora da tolerância, quantidade diferente ou nota cancelada' },
            { id: 'sem_nota', rotulo: 'Sem nota' }, { id: 'nao_conferivel', rotulo: 'Não conferível' }, { id: 'dentro', rotulo: 'Dentro da tolerância' }, { id: 'todas', rotulo: 'Todos' },
          ]} />
          <Chips rotulo="Empresa do pedido" ativo={empresa} onChange={v => setEmpresa(v as FiltroDeEmpresa)} itens={OPCOES_DO_FILTRO_DE_EMPRESA.map(o => ({ id: o.id, rotulo: o.rotulo }))} />
          {naLista && !semLeitura && <p className="acn-fis-resumo">{resumo.olhar} para olhar · {resumo.porSituacao.sem_nota} sem nota · {resumo.porSituacao.dentro} dentro da tolerância{tol != null && ` de ${tol.toLocaleString('pt-BR')}%`}</p>}
        </BarraVn>
      )}
      faixas={<>
        {moldura.avisos}
        {lida?.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível ler a conferência ({lida.erro}).</Faixa>}
        {resultado && <Faixa tom={resultado.tom}>{resultado.texto}</Faixa>}
      </>}>
      {naLista ? (
        <ListaDetalhe<LinhaDaConferencia> itens={filtradas.slice(0, LIMITE_NA_TELA)} avisoFora={semLeitura ? null : undefined} chave={chaveDaLinha} escolhido={escolhida} onEscolher={id => { setResultado(null); setEscolhida(id); }} rotulo="lista de pedidos"
          linha={l => <ItemVn codigo={<>{l.numero_pedido || '—'}{l.empresa ? ` · ${rotuloDaEmpresa(l.empresa)}` : ''}</>} selo={<SeloVn tom={TOM[l.situacao]} title={fraseDoVeredito(l)}>{rotuloDoSelo(l)}</SeloVn>} titulo={l.fornecedor || '—'}
            sub={[l.status_compra, l.data_recebimento ? dataCurta(l.data_recebimento) : '', l.notas.length ? `nota ${l.notas.map(nomeDaNota).join(', ')}` : l.nf_digitada ? `NF digitada: ${l.nf_digitada}` : 'sem NF digitada', verValores && l.valor_pedido != null ? dinheiro(l.valor_pedido) : ''].filter(Boolean).join(' · ')}
            extra={l.qtd_situacao === 'diferente' && <span className="acn-fis-selos"><Selo familia="erro" ponto={false}>{fraseDaQuantidade(l)}</Selo></span>} />}
          detalhe={visto => { const l = linhas.find(x => chaveDaLinha(x) === chaveDaLinha(visto)) ?? visto; return (<>
            <TituloVn selos={<SeloVn tom={TOM[l.situacao]}>{rotuloDoSelo(l)}</SeloVn>} sub={`${l.descricao || '—'}${l.tem_cadastro ? '' : ' · sem cadastro de fornecedor'}`}>{l.numero_pedido || '—'} · {l.fornecedor || '—'}</TituloVn>
            {verValores && <DadosVn dados={[{ rotulo: 'Valor do pedido', valor: l.valor_pedido != null ? dinheiro(l.valor_pedido) : '—' }, { rotulo: 'Valor da nota', valor: l.valor_nota != null ? dinheiro(l.valor_nota) : '—' }]} />}
            <div className="acn-fis-ficha acn-fis-jan"><NotasDaEntrega key={versao} linha={l} currentUser={currentUser} verValores={verValores} onMudou={(t, tom) => void depoisDeMudar(t, tom)} onReler={() => void lerDeNovo()} rotuloDoReler="Ler de novo" /></div>
          </>); }}
          aviso={!filtradas.length ? <div className="acn-empty">{vazia}</div> : limite}
          semEscolha={<div className="acn-pcp-inicio">{ajuda}{numeros}</div>}
          ferramentas={<SobreFis>{ajuda}{numeros}</SobreFis>} />
      ) : (<>
        {ajuda}{numeros}{limite}
        <div className="acn-rolagem">
          <table className="acn-tabela acn-densa acn-fpro-tabela acn-fcnf-tabela">
            <thead><tr><th>Pedido</th><th>Fornecedor</th><th>Notas</th>{verValores && <th>Pedido × nota</th>}<th>Conferência</th><th>Ações</th></tr></thead>
            <tbody>
              {filtradas.slice(0, LIMITE_NA_TELA).map(l => (
                <tr key={chaveDaLinha(l)}>
                  <td className="acn-fpro-desc"><strong>{l.numero_pedido || '—'}</strong>{l.empresa ? <> <Selo familia="neutro" ponto={false}>{rotuloDaEmpresa(l.empresa)}</Selo></> : null}<div className="acn-fraco">{l.numero_oc ? `${l.numero_oc} · ` : ''}{l.descricao || '—'}</div></td>
                  <td className="acn-fpro-desc">{l.fornecedor || '—'}{!l.tem_cadastro && <div className="acn-fraco" title="Sem cadastro no Compras: a ligação por fornecedor usa o nome">sem cadastro de fornecedor</div>}<div className="acn-fraco">{l.status_compra}{l.data_recebimento ? ` · ${dataCurta(l.data_recebimento)}` : ''} · {l.nf_digitada ? `NF digitada: ${l.nf_digitada}` : 'sem NF digitada'}</div></td>
                  <td className="acn-fcnf-curta">{l.notas.length ? notasDe(l) : <span className="acn-fraco">—</span>}</td>
                  {verValores && <td className="acn-fcad-num">{l.valor_pedido != null ? dinheiro(l.valor_pedido) : '—'}<div className="acn-fraco">{l.valor_nota != null ? dinheiro(l.valor_nota) : '—'}</div></td>}
                  <td><SeloDaConferencia l={l} />{l.qtd_situacao === 'diferente' && <div className="acn-fcad-achado-b">{fraseDaQuantidade(l)}</div>}</td>
                  <td><div className="acn-fcad-acoes"><Botao pequeno icone={mdiLinkVariant} onClick={() => { setResultado(null); setAberta(chaveDaLinha(l)); }}>{l.notas.length ? 'Notas…' : podeLigar ? 'Ligar…' : 'Ver…'}</Botao></div></td>
                </tr>
              ))}
              {!filtradas.length && <tr><td colSpan={verValores ? 6 : 5} className="acn-centro acn-fraco">{vazia}</td></tr>}
            </tbody>
          </table>
        </div>
      </>)}

      {abertaLinha && <NotasDaEntregaModal key={aberta || ''} linha={abertaLinha} currentUser={currentUser} verValores={verValores} onClose={() => { setAberta(null); void carregar(); }}
        onMudou={(texto, tom) => { setAberta(null); setResultado({ tom, texto }); void carregar(); }} />}
      {tolerancia && <ToleranciaModal currentUser={currentUser} onClose={() => setTolerancia(false)} onMudou={pct => { setResultado({ tom: 'ok', texto: `Tolerância mudada para ${pct.toLocaleString('pt-BR')}%.` }); void carregar(); }} />}
    </AbaFis>
  );
}

// ═══ Dentro do recebimento da Logística ══════════════════════════════════════════════════════
/**
 * As notas já guardadas deste fornecedor, para quem recebe usar o número de uma delas em vez de digitar. É só um atalho: a Logística pode digitar o número como sempre; se a nota ainda não chegou, o
 * recebimento segue normal e o sistema a liga sozinho quando ela for guardada. Quem escolhe aqui tem a nota ligada ao confirmar o recebimento (feito pela janela de recebimento).
 */
export function NotasDoRecebimento({ pedidoId, cotacaoId, escolhida, onEscolher }: { pedidoId: string; cotacaoId: string | null; escolhida: string | null; onEscolher: (nota: Candidata | null) => void }) {
  const [lidas, setLidas] = useState<{ candidatas: Candidatas | null; erro: string } | null>(null);
  const [todas, setTodas] = useState(false);
  const ler = useCallback(async () => { setLidas(null); setLidas(await lerNotasCandidatas(pedidoId, cotacaoId)); }, [pedidoId, cotacaoId]);
  useEffect(() => { ler(); }, [ler]);
  if (!lidas) return <div className="acn-ajuda">Procurando notas deste fornecedor já guardadas…</div>;
  // quem não pode usar a conferência (o banco responde "sem permissão") não vê o quadro: o recebimento segue como sempre foi
  if (lidas.erro) return <div className="acn-ajuda">Não foi possível procurar as notas já guardadas ({lidas.erro}). O recebimento segue normal: digite o número da NF.</div>;
  const lista = (lidas.candidatas?.candidatas ?? []).filter(c => c.prova_do_fornecedor && !c.ja_ligada_em.length);
  if (!lista.length) return <div className="acn-ajuda">Nenhuma nota deste fornecedor guardada e livre. Digite o número da NF: quando a nota for guardada, o sistema a liga sozinho.</div>;
  const mostradas = todas ? lista : lista.slice(0, 5);
  return (
    <div className="acn-quadro" data-notas-do-recebimento="1">
      <div className="acn-quadro-titulo">Notas deste fornecedor já guardadas</div>
      <div className="acn-ajuda">Escolha a nota que chegou com a mercadoria para usar o número dela (opcional). As que vêm primeiro são as de valor mais perto do pedido.</div>
      <ul className="acn-fent-sugs">
        {mostradas.map(c => (
          <li key={c.chave}>
            <button type="button" className="acn-fent-sug" aria-pressed={escolhida === c.chave} onClick={() => onEscolher(escolhida === c.chave ? null : c)}>
              <span className="acn-fent-sug-nome">Nota {nomeDaNota(c)}{c.emissao_dia ? ` · ${dataCurta(c.emissao_dia)}` : ''}</span>
              <span className="acn-fent-sug-info">{c.diferenca_pct != null && <span>{fraseDaDiferenca({ diferenca_pct: c.diferenca_pct })}</span>}{c.situacao_se_ligar === 'fora' && <Selo familia="erro" ponto={false}>fora da tolerância</Selo>}</span>
            </button>
          </li>
        ))}
      </ul>
      {lista.length > mostradas.length && <Botao pequeno variante="discreto" onClick={() => setTodas(true)}>Ver as outras {lista.length - mostradas.length}</Botao>}
    </div>
  );
}

// ═══ No Resumo do pedido do Compras ═════════════════════════════════════════════════════════
/**
 * Uma linha por fornecedor do pedido, com a nota ligada e o veredito (selo vermelho quando o valor está fora da tolerância). Lê uma vez ao abrir o Resumo. Só aparece para quem usa a conferência e
 * quando faz sentido (pedido já recebido, ou com alguma nota ligada): num pedido só comprado e sem nota seria ruído. Só AVISA: nada aqui trava o pedido nem o pagamento.
 */
export function ConferenciaDaNotaNoPedido({ pedidoId, status, currentUser, verValores }: { pedidoId: string; status: string; currentUser: UsuarioLogado; verValores: boolean }) {
  const pode = podeConferirNotasDoPedido(currentUser) && (status === 'Comprado' || status === 'Recebido');
  const [lida, setLida] = useState<ConferenciaLida | null>(null);
  const [aberta, setAberta] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ tom: Tom; texto: string } | null>(null);
  const ler = useCallback(async () => { setLida(null); setLida(await lerConferenciaDosPedidos([pedidoId])); }, [pedidoId]);
  useEffect(() => { if (pode) void ler(); }, [pode, ler]);
  if (!pode) return null;
  if (!lida) return <div className="acn-ajuda">Conferindo a nota deste pedido…</div>;
  if (lida.erro) return <Faixa tom="atencao" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>Não foi possível conferir a nota deste pedido ({lida.erro}).</Faixa>;
  const linhas = lida.conferencia?.linhas ?? [];
  if (!linhas.length || (status !== 'Recebido' && !linhas.some(l => l.notas.length))) return null;
  const aberto = aberta ? linhas.find(l => chaveDaLinha(l) === aberta) || null : null;
  return (
    <div className="acn-quadro" data-conferencia-da-nota="1">
      <div className="acn-quadro-titulo">Nota de entrada × pedido</div>
      {aviso && <Faixa tom={aviso.tom}>{aviso.texto}</Faixa>}
      {linhas.map(l => (
        <div key={chaveDaLinha(l)} className="acn-fcnf-linha" data-linha-da-conferencia={l.fornecedor}>
          <div className="acn-fcnf-texto">
            <strong>{l.fornecedor || '—'}</strong> <SeloDaConferencia l={l} />
            <div className="acn-fraco">{fraseDoVeredito(l)}{l.notas.length ? ` Nota ${l.notas.map(nomeDaNota).join(', ')}.` : ''}</div>
          </div>
          <Botao pequeno variante="discreto" icone={mdiLinkVariant} onClick={() => { setAviso(null); setAberta(chaveDaLinha(l)); }}>{l.notas.length ? 'Notas…' : 'Ligar…'}</Botao>
        </div>
      ))}
      {aberto && <NotasDaEntregaModal key={aberta || ''} linha={aberto} currentUser={currentUser} verValores={verValores} onClose={() => { setAberta(null); void ler(); }}
        onMudou={(texto, tom) => { setAberta(null); setAviso({ tom, texto }); void ler(); }} />}
    </div>
  );
}

/** "Ligar a nota" fora da conferência (a previsão de pagamento das contas a pagar, P3a, 10/12/2026): lê a conferência SÓ deste pedido, acha o fornecedor e abre a mesma
 *  janela "Notas deste pedido" (ligar uma nota guardada ou desligar com motivo). Leitura recusada avisa e nunca abre a janela vazia. */
export function LigarNotaDoPedido({ pedidoId, cotacaoId, rotulo, currentUser, verValores, onClose, onMudou }: {
  pedidoId: string; cotacaoId: string | null; rotulo: string; currentUser: UsuarioLogado; verValores: boolean; onClose: () => void; onMudou: (texto: string, tom: Tom) => void;
}) {
  const [lida, setLida] = useState<ConferenciaLida | null>(null);
  const ler = useCallback(async () => { setLida(null); setLida(await lerConferenciaDosPedidos([pedidoId])); }, [pedidoId]);
  useEffect(() => { void ler(); }, [ler]);
  const linha = lida?.conferencia?.linhas.find(l => (l.cotacao_id || null) === (cotacaoId || null)) || null;
  if (linha) return <NotasDaEntregaModal linha={linha} currentUser={currentUser} verValores={verValores} onClose={onClose} onMudou={onMudou} />;
  return (
    <Janela titulo={`Notas do pedido — ${rotulo}`} onClose={onClose} pequena rodape={<Botao onClick={onClose}>Fechar</Botao>}>
      {!lida ? <div className="acn-ajuda">Lendo o pedido…</div>
        : lida.erro ? <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>Não foi possível ler o pedido ({lida.erro}).</Faixa>
          : <Faixa tom="erro">A conferência não trouxe este fornecedor do pedido (o pedido pode ter mudado). Feche e leia a lista de novo.</Faixa>}
    </Janela>
  );
}
