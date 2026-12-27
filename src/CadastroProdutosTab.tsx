import React, { useState, useEffect, useCallback, useRef } from 'react';
import { BotaoBaixarArquivo } from './ArquivoPrivadoTela';
import { confirmarRemocao } from './Feedback';
import { bancoCadastros as supabase } from './banco';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { normalizarBusca, buscarPorPalavras, combinaBusca } from './SearchUtils';
import { confirmar } from './Feedback';
import { marcarBlocoGravado, podeDescartarJanela } from './JanelaFecharFora';
import * as XLSX from 'xlsx';
import { linhasDoKitComErro, custoDoKitComErro, usosDoKitComErro } from './KitEstrutura';
import { anexarValoresAosItens, anexarValoresAoItemEmbutido } from './CadastroItensValores';
import { Faixa, Botao, BotaoTirar, Chips } from './Interface';
import Icone from './Icone';
import { AcoesVn, BarraVn, BuscaVn, DadosVn, LinhaVn, ParteVn, SeloVn, TelaVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { JanelaVn } from './VisualNovoJanela';
import { useListaOuTabela } from './VisualNovoUso';
import {
  mdiArrowDown, mdiArrowUp, mdiCancel, mdiClipboardTextOutline, mdiClose, mdiContentCopy, mdiDeleteOutline, mdiFilePdfBox, mdiFileTableOutline, mdiFileTreeOutline, mdiImageMultipleOutline,
  mdiLinkVariant, mdiMagnify, mdiPencilOutline, mdiPlus, mdiPuzzleOutline, mdiUnfoldMoreHorizontal,
} from '@mdi/js';
import './visual-novo-pcp.css';
import './visual-novo-cadastros.css';
import './visual-novo-itens.css';
import { ProdutoArquivos } from './ProdutoArquivos';
import { custoComImpostos, precoUnitario } from './FormacaoCalculo';
import { CampoMoeda } from './CampoMoeda';
import type { UsuarioLogado } from './UsuarioLogado';
import type { ItemCadastro } from './DominioTipos';
import type { Livre } from './LivreTipos';
import type { Database } from './banco/tipos.cadastros';

// Visual novo (etapa 19 do PLANO_VISUAL_NOVO.md, 26/12/2026): Lista com o produto e a estrutura ao lado, ou Tabela. Só aparência e organização: os campos, os filtros, as
// consultas e as gravações são os de antes.
type Produto = Database['public']['Tables']['cadastro_produtos']['Row'];
/** a linha gravada da estrutura, com o item do catálogo (e o custo dele) ou o kit vinculado */
type LinhaDoKit = Database['public']['Tables']['cadastro_produtos_itens']['Row'] & { cadastro_itens?: ItemCadastro | null; filho?: Partial<Produto> | null };
type ItemDoCusto = Pick<Partial<ItemCadastro>, 'nome' | 'custo_unit' | 'ipi_pct' | 'st_pct'>;
/** a linha da estrutura enquanto se edita */
type LinhaDaBom = Partial<Omit<LinhaDoKit, 'quantidade'>> & { _tmpId: string; item_nome: string; quantidade: number | string; _item: ItemDoCusto; _kit?: Partial<Produto> };
type ParaIncluir = { item: ItemCadastro; quantidade: number; observacoes?: string };
type Resumo = { novos: number; somados: number; falhou?: boolean };

// ─── Helpers ─────────────────────────────────────────────────────────────────
const CATEGORIAS_DEFAULT = [
  'Kit Instalação', 'Adaptação Veicular', 'Rastreamento', 'Comunicação',
  'Segurança', 'Câmera', 'Elétrico', 'Mecânico', 'Acessório', 'Serviço',
  // modelos fabricados internamente (a demanda do setor busca estes primeiro)
  'Chicote', 'Serralheria', 'Outro',
];

/** Percentual digitado: campo vazio vale o padrão; 0 vale 0 (antes `Number(x) || padrão` trocava o 0 digitado pelo padrão na gravação, enquanto a prévia do preço usava o 0). */
function numOuPadrao(v: unknown, padrao: number) {
  const t = String(v ?? '').trim().replace(',', '.');
  if (t === '') return padrao;
  const n = Number(t);
  return Number.isFinite(n) ? n : padrao;
}

function fmtR(v: number) {
  return `R$ ${Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
function fmtPct(v: number) {
  return `${Number(v || 0).toFixed(1)}%`;
}

/** Calcula custo total e preço de venda estimado do produto a partir do BOM
 *  (linha de sub-kit entra com o custo do kit todo, já calculado ao carregar) */
function calcProduto(linhas: LinhaDaBom[], markup_pct: number, difal_pct: number, imposto_pct: number, custo_fixo_pct: number) {
  const custoTotal = linhas.reduce((acc, l) => {
    const item = l._item || {};
    const qt   = Number(l.quantidade) || 1;
    // aplica IPI e ST do item
    return acc + custoComImpostos(item.custo_unit, item.ipi_pct, item.st_pct) * qt;
  }, 0);

  // Mesma conta da Formação de Preços (ver FormacaoCalculo.precoUnitario):
  // markup sobre o custo e DIFAL no denominador. Imposto e custo fixo ficam
  // fora do preço — descontam da margem, não encarecem o produto.
  const precoVenda = precoUnitario(custoTotal, markup_pct, difal_pct);

  return { custoTotal, precoVenda };
}

const SeloKit = () => <SeloVn tom="info" icone={mdiPuzzleOutline} title="Kit vinculado: a composição vem do cadastro dele e acompanha as mudanças">KIT</SeloVn>;

/** Botão que escolhe arquivo: soltar o arquivo em cima também vale (SoltarArquivos.ts). */
function Anexar({ rotulo, icone, accept, varios, ocupado, aoEscolher }: { rotulo: string; icone: string; accept: string; varios?: boolean; ocupado: boolean; aoEscolher: (arquivos: File[]) => Promise<void> }) {
  return (
    <label className="acn-pdt-anexar" data-ocupado={ocupado || undefined}>
      <input type="file" accept={accept} multiple={varios} disabled={ocupado}
        onChange={async e => { const campo = e.target; await aoEscolher(Array.from(campo.files || [])); campo.value = ''; }} />
      <Icone path={icone} size={18} />{rotulo}
    </label>
  );
}

// ─── Buscador de itens do catálogo ───────────────────────────────────────────
function ItemBuscador({ onSelect, excluirIds = [] }: { onSelect: (item: ItemCadastro) => void; excluirIds?: string[] }) {
  const [q, setQ]           = useState('');
  const [itens, setItens]   = useState<ItemCadastro[]>([]);
  const [open, setOpen]     = useState(false);
  const [erro, setErro]     = useState('');
  const seq                 = useRef(0);   // 7.x: a resposta de uma busca antiga não sobrescreve a da mais nova
  const ref                 = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const minha = ++seq.current;
    if (!q.trim()) { setItens([]); setErro(''); setOpen(false); return; }
    const t = setTimeout(async () => {
      const { data, error } = await buscarPorPalavras(supabase
        .from('cadastro_itens')
        .select('id, codigo, nome, marca, fornecedor, unidade, ipi_pct, st_pct, moeda')
        .eq('ativo', true), ['nome_norm', 'codigo_norm'], q).limit(20);
      if (minha !== seq.current) return;
      // o custo do item mora na tabela de valores (V1 do "ver valores no banco", 24/11/2026)
      const comValores = error ? { itens: [], erro: '' } : await anexarValoresAosItens(data || []);
      if (minha !== seq.current) return;
      setErro(error ? (error.message || 'falha na consulta') : (comValores.erro ? 'não foi possível ler os custos (' + comValores.erro + ')' : ''));
      setItens(error ? [] : (comValores.itens as ItemCadastro[]).filter(i => !excluirIds.includes(i.id)));
      setOpen(true);
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const fn = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', fn);
    return () => document.removeEventListener('mousedown', fn);
  }, []);

  return (
    <div ref={ref} className="acn-pdt-busca">
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar item do catálogo para adicionar..." aria-label="Buscar item do catálogo para adicionar" type="search"
        className="acn-input" onFocus={() => { if (itens.length) setOpen(true); }} />
      {open && (itens.length > 0 || erro) && (
        <div className="acn-cot-sug acn-cot-sug-prod">
          {erro && <div className="acn-ajuda acn-txt-erro acn-pdt-aviso">Não foi possível buscar os itens ({erro}). Isso não quer dizer que o item não exista.</div>}
          {itens.map(it => (
            <button key={it.id} type="button" className="acn-cot-sug-item" onClick={() => { onSelect(it); setQ(''); setOpen(false); }}>
              <span>{it.nome}<small>{[it.marca, it.fornecedor].filter(Boolean).join(' · ')} · {it.unidade}</small></span>
              <b className="acn-cot-sug-preco">{fmtR(it.custo_unit)}</b>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Adicionar vários itens ao kit ───────────────────────────────────────────
// Kit grande não se monta item por item: aqui dá para marcar vários na busca (por
// código ou nome), colar uma lista de códigos, importar uma planilha ou trazer os
// itens de outro kit já montado. Tudo cai na mesma estrutura (BOM) do produto.
const MODOS_ADICIONAR = [
  { id: 'buscar',   rotulo: 'Buscar e marcar', icone: mdiMagnify },
  { id: 'colar',    rotulo: 'Colar lista', icone: mdiClipboardTextOutline },
  { id: 'planilha', rotulo: 'Planilha', icone: mdiFileTableOutline },
  { id: 'kit',      rotulo: 'Outro kit', icone: mdiPuzzleOutline },
];

/** Itens do catálogo pelos códigos informados (em lotes, sem acento e sem caixa) */
async function itensPorCodigo(codigos: string[]) {
  const achados = new Map<string, ItemCadastro>();
  const unicos = [...new Set(codigos.map(c => normalizarBusca(String(c ?? '').trim())).filter(Boolean))];
  for (let i = 0; i < unicos.length; i += 150) {
    const lote = unicos.slice(i, i + 150);
    const { data, error } = await supabase.from('cadastro_itens').select('*').in('codigo_norm', lote);
    // 7.x (23/10/2026): leitura recusada valia como "esses códigos não existem" e o relatório listava todos como não encontrados
    if (error) { const e: Error & { daConsulta?: boolean } = new Error('Não foi possível consultar o catálogo (' + (error.message || 'falha na consulta') + ').'); e.daConsulta = true; throw e; }
    const comValores = await anexarValoresAosItens(data || []);
    if (comValores.erro) { const e: Error & { daConsulta?: boolean } = new Error('Não foi possível ler os custos do catálogo (' + comValores.erro + ').'); e.daConsulta = true; throw e; }
    comValores.itens.forEach((it) => achados.set(normalizarBusca(String(it.codigo || '').trim()), it));
  }
  return achados;
}

/** "1832" · "1832;2" · "1832 x 3" · "1832<tab>2,5" → { codigo, quantidade } */
function lerLinhaDaLista(linha: string) {
  const m = linha.match(/^(.*?)[\s;,\t]+x?\s*(\d+(?:[.,]\d+)?)$/i);
  if (m && m[1].trim()) return { codigo: m[1].trim(), quantidade: Number(m[2].replace(',', '.')) || 1 };
  return { codigo: linha.trim(), quantidade: 1 };
}

const CABECALHOS_CODIGO = ['codigo', 'código', 'cod', 'item', 'coditem', 'codigo do item', 'código do item'];
const CABECALHOS_QTD = ['quantidade', 'qtd', 'qtde', 'qt', 'quant'];
type KitDaLista = Pick<Produto, 'id' | 'codigo' | 'nome' | 'categoria'>;
const CABECALHOS_OBS = ['observacao', 'observação', 'obs', 'observacoes', 'observações'];

function ModalAdicionarItens({ produtoId, onAdicionar, onVincularKit, onClose }: {
  produtoId?: string | null; onAdicionar: (itens: ParaIncluir[]) => Resumo; onVincularKit: (kit: KitDaLista) => Promise<Resumo>; onClose: () => void;
}) {
  const [modo, setModo] = useState('buscar');
  const [q, setQ] = useState('');
  const [resultados, setResultados] = useState<ItemCadastro[]>([]);
  const [buscando, setBuscando] = useState(false);
  // 27/12/2026: guarda o item inteiro. Antes só a quantidade, e adicionar levava apenas os marcados que estavam na busca atual (os das buscas anteriores se perdiam)
  const [marcados, setMarcados] = useState<Record<string, { item: ItemCadastro; quantidade: number | string }>>({});   // a quantidade como foi digitada; vira número ao adicionar
  const topo = useRef<HTMLDivElement>(null);
  /** O que foi adicionado já está na estrutura do kit: fechar esta janela não tem mais o que perder. Menos se ficou algo marcado ou colado em OUTRO modo, que ainda não entrou. */
  const jaEstaNoKit = () => {
    if ((modo !== 'buscar' && Object.keys(marcados).length) || (modo !== 'colar' && texto.trim())) return;
    marcarBlocoGravado(topo.current?.parentElement ?? null);
  };
  const [texto, setTexto] = useState('');
  const [produtos, setProdutos] = useState<KitDaLista[]>([]);
  const [kitSel, setKitSel] = useState('');
  const [processando, setProcessando] = useState(false);
  const [relatorio, setRelatorio] = useState<{ adicionados: number; somados: number; naoEncontrados: string[]; kit?: string } | null>(null);
  const [erroBusca, setErroBusca] = useState('');
  const [erroKits, setErroKits] = useState('');
  const seqBusca = useRef(0);   // 7.x: a resposta de uma busca antiga não sobrescreve a da mais nova

  // busca por código ou nome, com bem mais resultados que o campo de um item só
  useEffect(() => {
    const minha = ++seqBusca.current;
    if (!q.trim()) { setResultados([]); setErroBusca(''); setBuscando(false); return; }
    setBuscando(true);
    const t = setTimeout(async () => {
      const { data, error } = await buscarPorPalavras(supabase.from('cadastro_itens')
        .select('id, codigo, nome, marca, fornecedor, unidade, ipi_pct, st_pct, moeda')
        .eq('ativo', true), ['nome_norm', 'codigo_norm'], q).order('nome').limit(200);
      if (minha !== seqBusca.current) return;
      const comValores = error ? { itens: [], erro: '' } : await anexarValoresAosItens(data || []);
      if (minha !== seqBusca.current) return;
      setErroBusca(error ? (error.message || 'falha na consulta') : (comValores.erro ? 'não foi possível ler os custos (' + comValores.erro + ')' : ''));
      setResultados(error ? [] : comValores.itens as ItemCadastro[]);
      setBuscando(false);
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    if (modo !== 'kit' || produtos.length) return;
    supabase.from('cadastro_produtos').select('id, codigo, nome, categoria').eq('ativo', true).order('nome')
      .then(({ data, error }) => {
        if (error) { setErroKits(error.message || 'falha na consulta'); return; }
        setErroKits('');
        setProdutos((data || []).filter((p) => p.id !== produtoId));
      });
  }, [modo, produtoId]);

  const marcar = (item: ItemCadastro) => setMarcados(m => {
    const novo = { ...m };
    if (novo[item.id]) delete novo[item.id]; else novo[item.id] = { item, quantidade: 1 };
    return novo;
  });

  const concluir = (itens: ParaIncluir[], naoEncontrados: string[] = []) => {
    const n = onAdicionar(itens);
    setRelatorio({ adicionados: n.novos, somados: n.somados, naoEncontrados });
    setProcessando(false);
    jaEstaNoKit();
  };

  const adicionarMarcados = () => {
    const semQuantidade = Object.values(marcados).filter(m => !(Number(m.quantidade) > 0)).map(m => m.item.nome);
    if (semQuantidade.length) { alert('Informe uma quantidade maior que zero, ou desmarque: ' + semQuantidade.join(', ') + '.'); return; }
    // o item como veio na busca mais nova, se ela trouxe o custo; senão, como estava quando foi marcado
    const itens = Object.values(marcados).map(m => { const atual = resultados.find(r => r.id === m.item.id); return { item: atual?.custo_unit != null ? atual : m.item, quantidade: Number(m.quantidade) }; });
    if (!itens.length) { alert('Marque pelo menos um item.'); return; }
    setMarcados({});
    concluir(itens);
  };

  const adicionarDaLista = async () => {
    const linhas = texto.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(lerLinhaDaLista);
    if (!linhas.length) { alert('Cole a lista de códigos (um por linha).'); return; }
    setProcessando(true);
    let achados: Map<string, ItemCadastro>;
    try { achados = await itensPorCodigo(linhas.map(l => l.codigo)); }
    // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
    catch (e: any) { alert(e.message + ' Nada foi adicionado.'); setProcessando(false); return; }   // a lista colada continua na caixa
    const itens: ParaIncluir[] = [];
    const faltando: string[] = [];
    linhas.forEach(l => {
      const item = achados.get(normalizarBusca(l.codigo));
      if (item) itens.push({ item, quantidade: l.quantidade });
      else faltando.push(l.codigo);
    });
    setTexto('');
    concluir(itens, faltando);
  };

  const importarPlanilha = async (file: File) => {
    setProcessando(true);
    try {
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      const aba = wb.Sheets[wb.SheetNames[0]];
      const linhas: Record<string, unknown>[] = aba ? XLSX.utils.sheet_to_json(aba, { defval: '' }) : [];
      if (!linhas.length) { alert('A planilha está vazia.'); setProcessando(false); return; }
      const chaves = Object.keys(linhas[0]);
      const achaCol = (nomes: string[]) => chaves.find(k => nomes.includes(normalizarBusca(k).trim()));
      const colCod = achaCol(CABECALHOS_CODIGO);
      const colQtd = achaCol(CABECALHOS_QTD);
      const colObs = achaCol(CABECALHOS_OBS);
      if (!colCod) {
        alert('A planilha precisa de uma coluna "Código" (aceita também Cod, Item ou CODITEM).');
        setProcessando(false);
        return;
      }
      const pedidos = linhas.map(l => ({
        codigo: String(l[colCod] ?? '').trim(),
        quantidade: Number(String(colQtd ? l[colQtd] : 1).replace(',', '.')) || 1,
        observacoes: colObs ? String(l[colObs] ?? '').trim() : '',
      })).filter(p => p.codigo);
      const achados = await itensPorCodigo(pedidos.map(p => p.codigo));
      const itens: ParaIncluir[] = [];
      const faltando: string[] = [];
      pedidos.forEach(p => {
        const item = achados.get(normalizarBusca(p.codigo));
        if (item) itens.push({ item, quantidade: p.quantidade, observacoes: p.observacoes });
        else faltando.push(p.codigo);
      });
      concluir(itens, faltando);
    // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
    } catch (e: any) {
      alert(e.daConsulta ? e.message + ' Nada foi adicionado.' : 'Não foi possível ler a planilha: ' + e.message);
      setProcessando(false);
    }
  };

  const vincularKit = async () => {
    if (!kitSel) { alert('Escolha o kit que vai dentro deste.'); return; }
    setProcessando(true);
    const kit = produtos.find((p) => p.id === kitSel)!;
    const r = await onVincularKit(kit);
    if (!r.falhou) jaEstaNoKit();
    if (!r.falhou) setRelatorio({ adicionados: r.novos, somados: r.somados, naoEncontrados: [], kit: kit.nome });
    setProcessando(false);
  };

  const trazerDoKit = async () => {
    if (!kitSel) { alert('Escolha o kit de onde vêm os itens.'); return; }
    setProcessando(true);
    const { data, error } = await supabase.from('cadastro_produtos_itens')
      .select('quantidade, observacoes, cadastro_itens(*)')
      .eq('produto_id', kitSel).order('ordem');
    // 7.x: leitura recusada valia como "esse kit não tem itens"
    if (error) { alert('Não foi possível ler os itens desse kit (' + (error.message || 'falha na consulta') + '). Nada foi copiado.'); setProcessando(false); return; }
    const comV = await anexarValoresAoItemEmbutido(data || []);
    if (comV.erro) { alert('Não foi possível ler os custos desse kit (' + comV.erro + '). Nada foi copiado.'); setProcessando(false); return; }
    const itens = comV.linhas.filter((l) => l.cadastro_itens)
      .map((l) => ({ item: l.cadastro_itens, quantidade: Number(l.quantidade) || 1, observacoes: l.observacoes || '' }));
    if (!itens.length) { alert('Esse kit não tem itens na estrutura.'); setProcessando(false); return; }
    concluir(itens);
  };


  const marcadosN = Object.keys(marcados).length;
  // os marcados em outra busca ficam à vista, em cima dos resultados: é dali que se confere a quantidade ou se desmarca
  const deOutraBusca = Object.values(marcados).map(m => m.item).filter(it => !resultados.some(r => r.id === it.id));
  const linha = (it: ItemCadastro) => {
    const marcado = marcados[it.id];
    return (
      <div key={it.id} className="acn-pdt-achado" data-marcado={!!marcado || undefined}>
        <label>
          <input type="checkbox" checked={!!marcado} onChange={() => marcar(it)} />
          <span>{it.nome}<small>{[it.codigo, it.marca, it.unidade].filter(Boolean).join(' · ')}</small></span>
        </label>
        {marcado && <input type="number" min={0.001} step="0.001" value={marcado.quantidade} aria-label={`Quantidade de ${it.nome}`} className="acn-input acn-pdt-qtd"
          onChange={e => { const quantidade = e.target.value; setMarcados(m => ({ ...m, [it.id]: { item: it, quantidade } })); }} />}
        <b className="acn-cot-sug-preco">{fmtR(it.custo_unit)}</b>
      </div>
    );
  };
  return (
    <JanelaVn tamanho="media" className="acn-pdt-varios" titulo="Adicionar vários itens" sub="Item repetido soma na quantidade que já está no kit" onFechar={onClose}
      rodape={<>
        {modo === 'buscar' && <Botao variante="primario" onClick={adicionarMarcados} disabled={!marcadosN}>Adicionar {marcadosN || ''} item(ns)</Botao>}
        {modo === 'colar' && <Botao variante="primario" onClick={adicionarDaLista} disabled={processando || !texto.trim()}>{processando ? 'Adicionando…' : 'Adicionar lista'}</Botao>}
        {modo === 'kit' && <>
          <Botao variante="primario" icone={mdiLinkVariant} onClick={vincularKit} disabled={processando || !kitSel}>{processando ? 'Vinculando…' : 'Vincular kit'}</Botao>
          <Botao icone={mdiContentCopy} onClick={trazerDoKit} disabled={processando || !kitSel}>{processando ? '…' : 'Copiar itens'}</Botao>
        </>}
        <Botao onClick={onClose}>Fechar</Botao>
      </>}>
      <div ref={topo} data-acn-nao-suja=""><Chips rotulo="Como adicionar" ativo={modo} onChange={m => { setModo(m); setRelatorio(null); }} itens={MODOS_ADICIONAR} /></div>

      {relatorio && (
        <div className="acn-pdt-relatorio">
          <Faixa tom={relatorio.naoEncontrados.length ? 'atencao' : 'ok'}>
            <b>{relatorio.kit
              ? (relatorio.adicionados ? `Kit "${relatorio.kit}" vinculado` : `O kit "${relatorio.kit}" já estava vinculado: somou 1 na quantidade`)
              : `${relatorio.adicionados} item(ns) adicionado(s)${relatorio.somados ? ` · ${relatorio.somados} já estavam no kit e tiveram a quantidade somada` : ''}`}</b>
            {relatorio.naoEncontrados.length > 0 && (
              <div>Não encontrados no catálogo ({relatorio.naoEncontrados.length}): {relatorio.naoEncontrados.slice(0, 30).join(', ')}{relatorio.naoEncontrados.length > 30 ? '…' : ''}</div>
            )}
          </Faixa>
        </div>
      )}

      {modo === 'buscar' && (
        <div className="acn-pdt-modo">
          <input value={q} onChange={e => setQ(e.target.value)} autoFocus type="search" className="acn-input" placeholder="Buscar por código ou nome (ex.: 1832, cabo, sirene)" aria-label="Buscar por código ou nome" />
          <div className="acn-ajuda" role="status">
            {buscando ? 'Buscando…' : `${resultados.length} item(ns) · ${marcadosN} marcado(s)`}{resultados.length === 200 && ' · mostrando os 200 primeiros, refine a busca'}
          </div>
          <div className="acn-pdt-achados">
            {deOutraBusca.length > 0 && <div data-teste="marcados-de-outra-busca"><p className="acn-ajuda">{deOutraBusca.length === 1 ? 'Marcado' : 'Marcados'} em outra busca:</p>{deOutraBusca.map(linha)}</div>}
            {resultados.map(linha)}
            {!buscando && !resultados.length && (erroBusca
              ? <Faixa tom="erro">Não foi possível buscar os itens ({erroBusca}). Isso não quer dizer que o item não exista.</Faixa>
              : <div className="acn-empty">{q.trim() ? 'Nenhum item encontrado.' : 'Digite parte do código ou do nome do item.'}</div>)}
          </div>
        </div>
      )}

      {modo === 'colar' && (
        <div className="acn-pdt-modo">
          <p className="acn-ajuda">
            Um código por linha. Para informar a quantidade, use espaço, ponto e vírgula ou tabulação: <b>1832 3</b> ou <b>1832;3</b>. Também funciona colando duas colunas do Excel.
          </p>
          <textarea value={texto} onChange={e => setTexto(e.target.value)} rows={12} autoFocus aria-label="Lista de códigos" placeholder={'1832\n1827 2\n1828;10'} className="acn-input" />
        </div>
      )}

      {modo === 'planilha' && (
        <div className="acn-pdt-modo">
          <p className="acn-ajuda">
            A planilha precisa de uma coluna <b>Código</b>. As colunas <b>Quantidade</b> e <b>Observação</b> são opcionais. Serve Excel (.xlsx, .xls), LibreOffice (.ods) e CSV.
          </p>
          <Anexar rotulo={processando ? 'Lendo a planilha…' : 'Escolher a planilha'} icone={mdiFileTableOutline} accept=".xlsx,.xlsm,.xlsb,.xls,.ods,.csv,text/csv" ocupado={processando}
            aoEscolher={async arquivos => { if (arquivos[0]) await importarPlanilha(arquivos[0]); }} />
        </div>
      )}

      {modo === 'kit' && (
        <div className="acn-pdt-modo">
          <p className="acn-ajuda">
            <b>Vincular</b> deixa o kit escolhido dentro deste: a composição continua sendo a do cadastro dele, então mudou lá, muda aqui e nas formações de preço feitas com este kit.
            <br /><b>Copiar itens</b> traz os itens de uma vez, e depois cada kit segue seu caminho.
          </p>
          {erroKits && <Faixa tom="erro">Não foi possível ler a lista de kits ({erroKits}).</Faixa>}
          <select value={kitSel} onChange={e => setKitSel(e.target.value)} className="acn-input" aria-label="Kit">
            <option value="">Escolha o kit…</option>
            {produtos.map(p => <option key={p.id} value={p.id}>{[p.codigo, p.nome].filter(Boolean).join(' — ')}</option>)}
          </select>
        </div>
      )}
    </JanelaVn>
  );
}

// ─── Modal de criação/edição de produto ──────────────────────────────────────
function ProdutoModal({ produto, onSave, onClose, currentUser, copiarBomDe }: { produto: Partial<Produto>; onSave: () => void; onClose: () => void; currentUser: UsuarioLogado; copiarBomDe: string | null }) {
  const isEdit = !!produto?.id;

  const corpo = useRef<HTMLDivElement>(null);
  /** o que entra na estrutura por outra janela, ou pela busca, também conta como mudança por salvar */
  const avisarMudanca = () => corpo.current?.dispatchEvent(new CustomEvent('acn:alterado', { bubbles: true, detail: { antes: '', agora: 'estrutura' } }));

  /** 27/12/2026: o X e o Cancelar perguntam antes de jogar fora o que foi mudado, como o clique fora */
  const fechar = async () => { if (!salvandoRef.current && await podeDescartarJanela(corpo.current)) onClose(); };

  const [form, setForm] = useState<Livre>({   // livre-ok: formulário mexido campo a campo por chave; número vira texto enquanto se digita
    codigo: '', nome: '', descricao: '', categoria: '', unidade: 'UN', ncm: '',
    markup_pct: 100, custo_fixo_pct: 3, imposto_pct: 16, difal_pct: 0,
    garantia_meses: 12,
    preco_manual: false, preco_venda: 0, observacoes: '', ativo: true,
    // campo nulo no banco vira texto vazio: input controlado não aceita null
    ...Object.fromEntries(Object.entries(produto || {}).map(([k, v]) => [k, v ?? ''])),
  });
  const [linhas, setLinhas]       = useState<LinhaDaBom[]>([]);
  const [salvando, setSalvando]   = useState(false);
  const [loadingBom, setLoadingBom] = useState(false);
  // A estrutura do kit só pode ser regravada se foi LIDA com sucesso (ou se o produto é novo, sem
  // estrutura). Antes, salvar com a estrutura ainda carregando — ou depois de uma falha de leitura,
  // que virava lista vazia — apagava a estrutura inteira do kit (achado em 29/09/2026, revisão dos
  // formulários de edição).
  const [bomCarregado, setBomCarregado] = useState(!(produto?.id || copiarBomDe));
  const [erroBom, setErroBom] = useState('');
  const [adicionarVarios, setAdicionarVarios] = useState(false);
  const salvandoRef = useRef(false);   // 7.x: clique duplo gravava duas vezes
  // Fotos e catálogo
  const [fotos, setFotos]         = useState<string[]>(produto?.fotos || []);
  const [catalogoUrl, setCatalogoUrl] = useState<string>(produto?.catalogo_url || '');
  const [uploadingFoto, setUploadingFoto] = useState(false);
  const [uploadingCatalogo, setUploadingCatalogo] = useState(false);

  // ID pré-gerado para novos produtos (permite upload antes do save)
  const [produtoIdLocal] = useState<string>(() => produto?.id || crypto.randomUUID());

  const uploadFoto = async (file: File) => {
    setUploadingFoto(true);
    const ext = file.name.split('.').pop() || 'jpg';
    const path = `produtos/${produtoIdLocal}/fotos/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('acn-media').upload(path, file, { upsert: false });
    if (!error) {
      const { data: urlData } = supabase.storage.from('acn-media').getPublicUrl(path);
      setFotos(prev => [...prev, urlData.publicUrl]);
    } else {
      alert('Não foi possível enviar a foto: ' + explicarErroDeEnvio(error, file));
    }
    setUploadingFoto(false);
  };

  const removeFoto = async (idx: number) => { if (!await confirmarRemocao('esta foto')) return; setFotos(prev => prev.filter((_, i) => i !== idx)); };

  const uploadCatalogo = async (file: File) => {
    setUploadingCatalogo(true);
    const ext = file.name.split('.').pop() || 'pdf';
    const path = `produtos/${produtoIdLocal}/catalogo/catalogo.${ext}`;
    const { error } = await supabase.storage.from('acn-media').upload(path, file, { upsert: true });
    if (!error) {
      const { data: urlData } = supabase.storage.from('acn-media').getPublicUrl(path);
      setCatalogoUrl(urlData.publicUrl);
    } else {
      alert('Não foi possível enviar o catálogo: ' + explicarErroDeEnvio(error, file));
    }
    setUploadingCatalogo(false);
  };

  const set = (k: string, v: unknown) => setForm((p: Livre) => ({ ...p, [k]: v }));

  // Carrega o BOM ao editar — e também ao duplicar, copiando a estrutura do outro kit
  const idDoBom = produto?.id || copiarBomDe;
  useEffect(() => {
    if (!idDoBom) return;
    setLoadingBom(true); setBomCarregado(false); setErroBom('');
    linhasDoKitComErro(idDoBom, true)
      .then(async ({ linhas: lidas, erro }) => {
        const linhasSalvas = lidas as LinhaDoKit[];
        if (erro) { setErroBom(erro); setLoadingBom(false); return; }
        const montadas: LinhaDaBom[] = [];
        let erroCusto = '';
        for (const l of linhasSalvas) {
          const base = { ...l, id: produto?.id ? l.id : undefined, _tmpId: Math.random().toString(36).slice(2) };
          if (l.produto_filho_id) {
            // sub-kit vinculado: custo é o do kit de origem, sempre o atual
            const { custo, erro: ec } = await custoDoKitComErro(l.produto_filho_id);
            if (ec) erroCusto = erroCusto || ec;
            montadas.push({ ...base, _kit: l.filho || { nome: l.item_nome }, _item: { nome: l.item_nome, custo_unit: custo, ipi_pct: 0, st_pct: 0 } });
          } else {
            montadas.push({ ...base, _item: l.cadastro_itens || { nome: l.item_nome, custo_unit: 0 } });
          }
        }
        // 7.x: com a leitura de um sub-kit recusada o custo saía menor e o preço sugerido era gravado assim; a estrutura só vale como lida com todos os custos
        if (erroCusto) { setErroBom('o custo de um kit vinculado não pôde ser lido: ' + erroCusto); setLoadingBom(false); return; }
        setLinhas(montadas);
        setBomCarregado(true);
        setLoadingBom(false);
      })
      .catch((e) => { setErroBom(e?.message || 'Falha ao ler a estrutura do kit.'); setLoadingBom(false); });
  }, [idDoBom]);

  // Um item ou uma leva inteira. Item que já está no kit soma na quantidade,
  // em vez de virar linha repetida.
  const adicionarItens = (novos: ParaIncluir[]) => {
    const resumo = { novos: 0, somados: 0 };
    setLinhas(prev => {
      const lista = [...prev];
      novos.forEach(({ item, quantidade, observacoes }) => {
        if (!item?.id) return;
        const qt = Number(quantidade) || 1;
        const i = lista.findIndex(l => l.item_id === item.id);
        if (i >= 0) {
          lista[i] = { ...lista[i], quantidade: (Number(lista[i].quantidade) || 0) + qt };
          resumo.somados++;
        } else {
          lista.push({
            _tmpId: Math.random().toString(36).slice(2),
            item_id: item.id,
            item_nome: item.nome,
            item_codigo: item.codigo,
            quantidade: qt,
            unidade: item.unidade || 'UN',
            observacoes: observacoes || '',
            ordem: lista.length,
            _item: item,
          });
          resumo.novos++;
        }
      });
      return lista;
    });
    avisarMudanca();
    return resumo;
  };
  const addItem = (item: ItemCadastro) => adicionarItens([{ item, quantidade: 1 }]);

  // Kit dentro de kit VINCULADO: guarda a referência, não os itens. A composição
  // do sub-kit é sempre lida do cadastro dele — mudou lá, muda aqui.
  const vincularKit = async (kit: KitDaLista, quantidade = 1): Promise<Resumo> => {
    if (produto?.id && kit.id === produto.id) { alert('Um kit não pode conter ele mesmo.'); return { novos: 0, somados: 0, falhou: true }; }
    const { custo, erro: erroCusto } = await custoDoKitComErro(kit.id);
    if (erroCusto) { alert('Não foi possível ler a composição do kit "' + (kit.nome || '') + '" (' + erroCusto + '). O kit não foi vinculado.'); return { novos: 0, somados: 0, falhou: true }; }
    let resumo = { novos: 0, somados: 0 };
    setLinhas(prev => {
      const i = prev.findIndex(l => l.produto_filho_id === kit.id);
      if (i >= 0) {
        resumo = { novos: 0, somados: 1 };
        return prev.map((l, j) => j === i ? { ...l, quantidade: (Number(l.quantidade) || 0) + quantidade } : l);
      }
      resumo = { novos: 1, somados: 0 };
      return [...prev, {
        _tmpId: Math.random().toString(36).slice(2),
        produto_filho_id: kit.id,
        item_id: null,
        item_nome: kit.nome,
        item_codigo: kit.codigo || null,
        quantidade,
        unidade: 'KIT',
        observacoes: '',
        ordem: prev.length,
        _kit: kit,
        _item: { nome: kit.nome, custo_unit: custo, ipi_pct: 0, st_pct: 0 },
      }];
    });
    avisarMudanca();
    return resumo;
  };

  const removeItem = async (idx: number) => { if (!await confirmarRemocao('este item do produto')) return; setLinhas(prev => prev.filter((_, i) => i !== idx)); };

  const setLinha = (idx: number, k: string, v: unknown) =>
    setLinhas(prev => prev.map((l, i) => i === idx ? { ...l, [k]: v } : l));

  const { custoTotal, precoVenda } = calcProduto(
    linhas, numOuPadrao(form.markup_pct, 100), numOuPadrao(form.difal_pct, 0), numOuPadrao(form.imposto_pct, 16), numOuPadrao(form.custo_fixo_pct, 3),
  );

  const handleSave = async () => {
    if (!form.nome?.trim() || salvandoRef.current) return;
    // 7.x: os campos de percentual declaram 0 a 200, mas o navegador só aplica isso nas setas
    for (const [k, rot] of [['markup_pct', 'Markup'], ['custo_fixo_pct', 'Custo fixo'], ['imposto_pct', 'Impostos s/ venda'], ['difal_pct', 'DIFAL']] as const) {
      const n = numOuPadrao(form[k], 0);
      if (n < 0 || n > 200) { alert(`O campo "${rot}" precisa estar entre 0 e 200.`); return; }
    }
    // sem a estrutura lida, salvar regravaria uma lista vazia por cima da que existe
    if (!bomCarregado) {
      alert(erroBom
        ? `Não foi possível ler a estrutura deste kit (${erroBom}).\n\nFeche e abra de novo o produto antes de salvar, para a estrutura não ser apagada.`
        : 'A estrutura do kit ainda está carregando. Aguarde um instante e salve de novo.');
      return;
    }
    salvandoRef.current = true;
    setSalvando(true);
    try { await gravarProduto(); } finally { salvandoRef.current = false; setSalvando(false); }
  };

  const gravarProduto = async () => {
    // 7.x (23/10/2026): lê a estrutura que já existe ANTES de gravar qualquer coisa (leitura recusada deixava de saber o que apagar e a estrutura nova ia somada à antiga) e pergunta antes de apagar tudo
    let idsAntigos: string[] = [];
    if (isEdit) {
      const { data: antigas, error: erroAntigas } = await supabase.from('cadastro_produtos_itens').select('id').eq('produto_id', produtoIdLocal);
      if (erroAntigas) { alert('Não foi possível ler a estrutura que o produto já tem (' + erroAntigas.message + '). Nada foi gravado.'); return; }
      idsAntigos = (antigas || []).map((a) => a.id);
      if (linhas.length === 0 && idsAntigos.length > 0
          && !await confirmar(`Este kit tem ${idsAntigos.length} item(ns) na estrutura e a lista está vazia.\n\nSalvar assim APAGA a estrutura inteira. Confirmar?`)) return;
    }

    const payload: Database['public']['Tables']['cadastro_produtos']['Insert'] = {
      codigo:        form.codigo?.trim() || null,
      nome:          form.nome.trim(),
      descricao:     form.descricao?.trim() || null,
      categoria:     form.categoria?.trim() || null,
      unidade:       form.unidade || 'UN',
      ncm:           form.ncm?.trim() || null,
      markup_pct:    numOuPadrao(form.markup_pct, 100),   // 7.x: o 0 digitado fica 0 (antes "|| 100" o trocava pelo padrão)
      custo_fixo_pct: numOuPadrao(form.custo_fixo_pct, 3),
      imposto_pct:   numOuPadrao(form.imposto_pct, 16),
      difal_pct:     numOuPadrao(form.difal_pct, 0),
      garantia_meses: Number(form.garantia_meses) || 12,
      fotos:         fotos,
      catalogo_url:  catalogoUrl || null,
      preco_manual:  !!form.preco_manual,
      preco_venda:   form.preco_manual ? (Number(form.preco_venda) || 0) : precoVenda,
      observacoes:   form.observacoes?.trim() || null,
      ativo:         form.ativo !== false,
    };

    let produtoId = produtoIdLocal;
    // 7.x: a gravação do produto recusada (ou que o banco não fez, 0 linhas) seguia como salva e a estrutura era regravada por cima
    if (isEdit) {
      const { data: atualizados, error: erroUpd } = await supabase.from('cadastro_produtos').update(payload).eq('id', produtoId).select('id');
      if (erroUpd || !(atualizados || []).length) { alert('Não foi possível salvar o produto: ' + (erroUpd?.message || 'o banco não atualizou nenhum produto (ele pode ter sido excluído por outra pessoa)') + '. A estrutura não foi mexida.'); return; }
    } else {
      payload.id = produtoIdLocal;
      payload.criado_por = currentUser?.email;
      const { error: erroIns } = await supabase.from('cadastro_produtos').insert([payload]);
      if (erroIns) { alert('Não foi possível cadastrar o produto: ' + erroIns.message); return; }
    }

    if (produtoId) {
      // Recria a estrutura: grava as linhas NOVAS primeiro e só então remove as ANTIGAS. Antes era apagar e
      // depois inserir — uma falha no meio deixava o kit sem estrutura.
      let novosIds: string[] = [];
      if (linhas.length > 0) {
        const { data: inseridas, error: erroInsert } = await supabase.from('cadastro_produtos_itens').insert(
          linhas.map((l, idx) => ({
            produto_id:  produtoId,
            item_id:     l.item_id || null,
            produto_filho_id: l.produto_filho_id || null,
            item_nome:   l.item_nome,
            item_codigo: l.item_codigo || null,
            quantidade:  Number(l.quantidade) || 1,
            unidade:     l.unidade || 'UN',
            observacoes: l.observacoes || null,
            ordem:       idx,
          }))
        ).select('id');
        if (erroInsert) {
          alert('Os dados do produto foram salvos, mas a estrutura NÃO foi gravada (a anterior continua como estava): ' + erroInsert.message);
          return;
        }
        novosIds = (inseridas || []).map((x) => x.id);
      }
      if (idsAntigos.length) {
        // 7.x: se as linhas antigas não saíram, a estrutura ficava em dobro sem aviso; desfaz as novas para a anterior continuar valendo
        const { error: erroApagar } = await supabase.from('cadastro_produtos_itens').delete().in('id', idsAntigos);
        if (erroApagar) {
          if (novosIds.length) await supabase.from('cadastro_produtos_itens').delete().in('id', novosIds);
          alert('Os dados do produto foram salvos, mas a estrutura NÃO foi trocada (a anterior continua como estava): ' + erroApagar.message);
          return;
        }
      }
    }

    onSave();
  };



  const campo = (k: 'codigo' | 'nome' | 'ncm', rotulo: string, dica: string, largo = false) => (
    <label className={largo ? 'acn-cad-largo' : undefined}><span className="acn-label">{rotulo}</span>
      <input className={'acn-input' + (k === 'nome' && !form.nome ? ' falta' : '')} value={form[k]} onChange={e => set(k, e.target.value)} placeholder={dica} /></label>
  );

  return (
    <>
      <JanelaVn className="acn-pdt-jan" titulo={isEdit ? 'Editar produto' : 'Novo produto'} sub={isEdit ? [produto?.codigo, produto?.nome].filter(Boolean).join(' · ') : 'Produto composto de itens do catálogo (BOM)'} onFechar={fechar}
        rodape={<>
          <Botao variante="primario" onClick={handleSave} disabled={salvando || loadingBom || !form.nome?.trim()}>
            {salvando ? 'Salvando...' : loadingBom ? 'Carregando estrutura...' : isEdit ? 'Salvar Produto' : 'Cadastrar Produto'}
          </Botao>
          <Botao onClick={fechar}>Cancelar</Botao>
        </>}>
        <div ref={corpo} className="acn-pdt-duas">
          <div className="acn-pdt-dados">
            <ParteVn titulo="Identificação">
              <div className="acn-cad-form">
                {campo('codigo', 'CODPRODUTO', 'Ex: PROD-001')}
                {campo('ncm', 'NCM', '0000.00.00')}
                {campo('nome', 'Nome do Produto *', 'Nome do produto final', true)}
                <label className="acn-cad-largo"><span className="acn-label">Descrição</span>
                  <textarea className="acn-input" rows={2} value={form.descricao} onChange={e => set('descricao', e.target.value)} placeholder="Especificações, observações..." /></label>
                <label><span className="acn-label">Categoria</span>
                  <select className="acn-input" value={form.categoria} onChange={e => set('categoria', e.target.value)}>
                    <option value="">— Selecionar —</option>
                    {CATEGORIAS_DEFAULT.map(c => <option key={c} value={c}>{c}</option>)}
                    {form.categoria && !CATEGORIAS_DEFAULT.includes(form.categoria) && <option value={form.categoria}>{form.categoria}</option>}
                  </select></label>
                <label><span className="acn-label">Unidade</span>
                  <select className="acn-input" value={form.unidade} onChange={e => set('unidade', e.target.value)}>
                    {['UN', 'PC', 'KG', 'M', 'KIT', 'JG', 'VB'].map(u => <option key={u} value={u}>{u}</option>)}
                  </select></label>
              </div>
            </ParteVn>

            <ParteVn titulo="Tributação e markup">
              <div className="acn-cad-form">
                {([['markup_pct', 'Markup (%)'], ['custo_fixo_pct', 'Custo Fixo (%)'], ['imposto_pct', 'Impostos s/Venda (%)'], ['difal_pct', 'DIFAL (%)']] as const).map(([k, r]) => (
                  <label key={k}><span className="acn-label">{r}</span><input className="acn-input" type="number" min={0} max={200} step="0.5" value={form[k]} onChange={e => set(k, e.target.value)} /></label>
                ))}
                <label className="acn-cad-largo"><span className="acn-label">Garantia Padrão</span>
                  <select className="acn-input" value={form.garantia_meses} onChange={e => set('garantia_meses', Number(e.target.value))}>
                    {[6, 12, 24, 60].map(m => <option key={m} value={m}>{m} meses</option>)}
                  </select></label>
              </div>
            </ParteVn>

            <ParteVn titulo="Resumo financeiro">
              <div className="acn-pcp-caixa">
                <LinhaVn nome="Custo total BOM">{fmtR(custoTotal)}</LinhaVn>
                <LinhaVn nome="Itens na estrutura">{linhas.length}</LinhaVn>
                <LinhaVn nome="Preço venda est."><b className="acn-pdt-preco">{fmtR(form.preco_manual ? form.preco_venda : precoVenda)}</b></LinhaVn>
              </div>
              <label className="acn-cit-marca"><input type="checkbox" checked={!!form.preco_manual} onChange={e => set('preco_manual', e.target.checked)} />Definir preço de venda manualmente</label>
              {form.preco_manual && (
                <label className="acn-pdt-manual"><span className="acn-label">Preço de Venda (R$)</span><CampoMoeda className="acn-input" value={form.preco_venda} onChange={reais => set('preco_venda', reais)} /></label>
              )}
              <label className="acn-cit-marca"><input type="checkbox" checked={form.ativo !== false} onChange={e => set('ativo', e.target.checked)} />Produto ativo</label>
              <label><span className="acn-label">Observações</span>
                <textarea className="acn-input" rows={2} value={form.observacoes} onChange={e => set('observacoes', e.target.value)} placeholder="Notas adicionais..." /></label>
            </ParteVn>

            <ParteVn titulo="Fotos e catálogo">
              <span className="acn-label">Fotos do Produto</span>
              <Anexar rotulo={uploadingFoto ? 'Enviando...' : 'Selecionar fotos (múltiplas)'} icone={mdiImageMultipleOutline} accept="image/*" varios ocupado={uploadingFoto}
                aoEscolher={async arquivos => { for (const f of arquivos) await uploadFoto(f); }} />
              {fotos.length > 0 && (
                <div className="acn-pdt-fotos">
                  {fotos.map((url, i) => <div key={i} className="acn-pdt-foto"><img src={url} alt={`Foto ${i + 1}`} /><Botao pequeno icone={mdiClose} title="Remover" aria-label={`Remover a foto ${i + 1}`} onClick={() => removeFoto(i)} /></div>)}
                </div>
              )}
              <span className="acn-label acn-pdt-rot">Catálogo PDF</span>
              <Anexar rotulo={uploadingCatalogo ? 'Enviando...' : 'Selecionar PDF'} icone={mdiFilePdfBox} accept=".pdf,application/pdf" ocupado={uploadingCatalogo}
                aoEscolher={async arquivos => { if (arquivos[0]) await uploadCatalogo(arquivos[0]); }} />
              {catalogoUrl && (
                <div className="acn-pdt-catalogo">
                  <a href={catalogoUrl} target="_blank" rel="noreferrer">Ver catálogo</a>
                  <BotaoBaixarArquivo valor={catalogoUrl} nome="Catalogo" />
                  <BotaoTirar rotulo="Remover o catálogo" onClick={() => setCatalogoUrl('')} />
                </div>
              )}
              {/* Arquivos de projeto da estrutura (desenho, esquema, DXF...) */}
              {/* gravam na hora: não são "algo por salvar" para quem fecha a janela */}
              {isEdit && produto?.id ? <div data-acn-nao-suja=""><ProdutoArquivos produtoId={produto.id} currentUser={currentUser} /></div>
                : <div className="acn-ajuda acn-pdt-rot">Arquivos de projeto: cadastre o produto para poder anexar.</div>}
            </ParteVn>
          </div>

          <ParteVn titulo={`Estrutura do produto (BOM — ${linhas.length} ${linhas.length === 1 ? 'item' : 'itens'})`}>
            <div className="acn-pdt-incluir">
              <ItemBuscador onSelect={addItem} />
              <Botao icone={mdiPlus} onClick={() => setAdicionarVarios(true)} title="Buscar e marcar vários, colar lista, importar planilha ou trazer de outro kit">Vários itens</Botao>
            </div>
            {erroBom && <Faixa tom="erro">Não foi possível ler a estrutura deste kit ({erroBom}). Feche e abra de novo o produto antes de salvar, para a estrutura não ser apagada.</Faixa>}
            {loadingBom ? <div className="acn-empty">Carregando estrutura...</div> : linhas.length === 0 ? (
              !erroBom && <div className="acn-empty">Nenhum item na estrutura.<br />Busque e adicione itens do catálogo acima.</div>
            ) : (
              <div className="acn-rolagem">
                <table className="acn-tabela acn-densa acn-pdt-bom">
                  <thead><tr><th>#</th><th>Item</th><th>Qtd</th><th>Un.</th><th className="num">Custo Unit.</th><th className="num">Total</th><th>Obs.</th><th>Ações</th></tr></thead>
                  <tbody>
                    {linhas.map((l, idx) => {
                      const cu = custoComImpostos(l._item.custo_unit, l._item.ipi_pct, l._item.st_pct);
                      return (
                        <tr key={l._tmpId}>
                          <td>{idx + 1}</td>
                          <td className="acn-pdt-item"><b>{l.item_nome}</b>{l.produto_filho_id && <SeloKit />}{l.item_codigo && <small>{l.item_codigo}</small>}</td>
                          <td><input type="number" min={0.001} step="0.001" value={l.quantidade} aria-label={`Quantidade de ${l.item_nome}`} onChange={e => setLinha(idx, 'quantidade', e.target.value)} className="acn-input acn-pdt-qtd" /></td>
                          <td>{l.unidade}</td>
                          <td className="num">{fmtR(cu)}</td>
                          <td className="num"><b>{fmtR(cu * (Number(l.quantidade) || 1))}</b></td>
                          <td><input value={l.observacoes || ''} aria-label={`Observação de ${l.item_nome}`} onChange={e => setLinha(idx, 'observacoes', e.target.value)} placeholder="obs." className="acn-input acn-pdt-obs" /></td>
                          <td><BotaoTirar rotulo={`Tirar ${l.item_nome}`} onClick={() => removeItem(idx)} /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <div className="acn-pdt-total"><span>Total custo BOM</span><b>{fmtR(custoTotal)}</b></div>
              </div>
            )}
          </ParteVn>
        </div>
      </JanelaVn>

      {adicionarVarios && <ModalAdicionarItens produtoId={produto?.id || copiarBomDe} onAdicionar={adicionarItens} onVincularKit={vincularKit} onClose={() => setAdicionarVarios(false)} />}
    </>
  );
}

// ─── A ficha, só para ler ──────────────────────────────────────
/** A composição do produto e os arquivos de projeto, só para ler: ao lado da Lista e na janela da Tabela. */
function EstruturaDoProduto({ produto }: { produto: Produto }) {
  const [linhas, setLinhas] = useState<LinhaDoKit[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [custosKit, setCustosKit] = useState<Record<string, number>>({});
  const [tentativa, setTentativa] = useState(0);

  // 7.x (23/10/2026): a leitura recusada dizia "Nenhum item na estrutura" e a linha de kit vinculado valia zero no total (o item vem do outro kit e a linha não tem item do catálogo)
  useEffect(() => {
    let vivo = true;
    setLoading(true); setErro('');
    (async () => {
      const { linhas: lidas, erro: e } = await linhasDoKitComErro(produto.id, true);
      if (!vivo) return;
      const salvas = lidas as LinhaDoKit[];
      if (e) { setErro(e); setLoading(false); return; }
      const custos: Record<string, number> = {};
      let erroCusto = '';
      for (const l of salvas) if (l.produto_filho_id) {
        const r = await custoDoKitComErro(l.produto_filho_id);
        if (r.erro) erroCusto = erroCusto || r.erro; else custos[l.produto_filho_id] = r.custo;
      }
      if (!vivo) return;
      setErro(erroCusto ? 'o custo de um kit vinculado não pôde ser lido: ' + erroCusto : '');
      setCustosKit(custos); setLinhas(salvas); setLoading(false);
    })();
    return () => { vivo = false; };
  }, [produto.id, tentativa]);

  const custoLinha = (l: LinhaDoKit) => {
    if (l.produto_filho_id) return custosKit[l.produto_filho_id] || 0;
    const item = l.cadastro_itens;
    return item ? custoComImpostos(item.custo_unit, item.ipi_pct, item.st_pct) : 0;
  };
  const custoTotal = linhas.reduce((acc, l) => acc + custoLinha(l) * (Number(l.quantidade) || 1), 0);

  return (
    <>
      <ParteVn titulo={`Estrutura${linhas.length ? ` · ${linhas.length} ${linhas.length === 1 ? 'item' : 'itens'}` : ''}`}>
        {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={() => setTentativa(n => n + 1)}>Tentar de novo</Botao>}>Não foi possível ler a estrutura ({erro}). {linhas.length ? 'O custo total abaixo está incompleto.' : 'Isso não quer dizer que o produto não tenha itens.'}</Faixa>}
        {loading ? <div className="acn-empty">Carregando...</div> : linhas.length === 0 ? (erro ? null : <div className="acn-empty">Nenhum item na estrutura.</div>) : (
          <div className="acn-rolagem">
            <table className="acn-tabela acn-densa acn-pdt-bom">
              <thead><tr><th>#</th><th>Item</th><th>Qtd</th><th>Un.</th><th className="num">Total</th><th>Obs.</th></tr></thead>
              <tbody>
                {linhas.map((l, idx) => (
                  <tr key={l.id}>
                    <td>{idx + 1}</td>
                    <td className="acn-pdt-item"><b>{l.item_nome}</b>{l.produto_filho_id && <SeloKit />}{l.item_codigo && <small>{l.item_codigo}</small>}</td>
                    <td>{l.quantidade}</td>
                    <td>{l.unidade}</td>
                    <td className="num">{fmtR(custoLinha(l) * (Number(l.quantidade) || 1))}</td>
                    <td>{l.observacoes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="acn-pdt-total"><span>Custo total BOM</span><b>{fmtR(custoTotal)}</b></div>
            <div className="acn-pdt-total"><span>Preço de venda ({produto.preco_manual ? 'manual' : 'calculado'})</span><b>{fmtR(produto.preco_venda || 0)}</b></div>
          </div>
        )}
      </ParteVn>
      <ProdutoArquivos produtoId={produto.id} somenteLeitura />
    </>
  );
}

const fotosDe = (p: Produto): string[] => (Array.isArray(p.fotos) ? p.fotos : []);

/** O que o cadastro diz do produto, só para ler. */
function DadosDoProduto({ p }: { p: Produto }) {
  const linhas: [string, React.ReactNode][] = [
    ['Categoria', p.categoria], ['NCM', p.ncm], ['Garantia padrão', p.garantia_meses ? `${p.garantia_meses} meses` : ''], ['Custo fixo', fmtPct(p.custo_fixo_pct)], ['Impostos sobre a venda', fmtPct(p.imposto_pct)], ['DIFAL', fmtPct(p.difal_pct)],
  ];
  const fotos = fotosDe(p);
  return (
    <>
      <ParteVn titulo="Dados do produto"><div className="acn-pcp-caixa">{linhas.map(([nome, valor]) => <LinhaVn key={nome} nome={nome}>{valor || '—'}</LinhaVn>)}</div></ParteVn>
      {p.observacoes && <ParteVn titulo="Observações"><div className="acn-pcp-caixa acn-cit-texto">{p.observacoes}</div></ParteVn>}
      {(fotos.length > 0 || p.catalogo_url) && (
        <ParteVn titulo="Fotos e catálogo">
          {fotos.length > 0 && <div className="acn-pdt-fotos">{fotos.map((url, i) => <a key={i} className="acn-pdt-foto" href={url} target="_blank" rel="noreferrer"><img src={url} alt={`Foto ${i + 1}`} /></a>)}</div>}
          {p.catalogo_url && <div className="acn-pdt-catalogo"><a href={p.catalogo_url} target="_blank" rel="noreferrer">Ver catálogo</a><BotaoBaixarArquivo valor={p.catalogo_url} nome="Catalogo" /></div>}
        </ParteVn>
      )}
    </>
  );
}

const ORDENS = [{ col: 'codigo', rotulo: 'Código' }, { col: 'nome', rotulo: 'Nome do Produto' }, { col: 'categoria', rotulo: 'Categoria' }, { col: 'preco_venda', rotulo: 'Preço Venda' }];
const SeloAtivo = ({ ativo }: { ativo: boolean }) => (ativo ? <SeloVn tom="bom">Ativo</SeloVn> : <SeloVn icone={mdiCancel}>Inativo</SeloVn>);

// ─── Componente principal ─────────────────────────────────────────────────────
export default function CadastroProdutosTab({ currentUser }: { currentUser: UsuarioLogado }) {
  const [produtos, setProdutos]       = useState<Produto[]>([]);
  const [loading, setLoading]         = useState(true);
  const [busca, setBusca]             = useState('');
  const [filtCat, setFiltCat]         = useState('');
  const [filtAtivo, setFiltAtivo]     = useState<'todos' | 'ativo' | 'inativo'>('ativo');
  const [modal, setModal]             = useState<Partial<Produto> | null>(null);   // {} = novo
  const [bomView, setBomView]         = useState<Produto | null>(null);
  const [duplicarDe, setDuplicarDe]   = useState<string | null>(null);
  const [deletando, setDeletando]     = useState<string | null>(null);
  const [ordenar, setOrdenar]         = useState<{ col: string; dir: 'asc' | 'desc' }>({ col: 'nome', dir: 'asc' });
  const [erroLista, setErroLista]     = useState('');
  const [listaLida, setListaLida]     = useState(false);   // 7.x: a leitura recusada não pode parecer "nenhum produto cadastrado"

  const [ver, trocaDeVisao] = useListaOuTabela('cadastro_produtos');
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [leitura, setLeitura] = useState(0);   // muda quando a edição fecha: a estrutura ao lado é relida

  const carregar = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('cadastro_produtos')
      .select('*')
      .order(ordenar.col, { ascending: ordenar.dir === 'asc' })
      .order('id');   // desempate: a ordem por marca/categoria repete valores
    if (error) setErroLista(error.message || 'falha na consulta');   // mantém a última lista lida
    else { setErroLista(''); setListaLida(true); setProdutos(data || []); }
    setLoading(false);
  }, [ordenar]);

  useEffect(() => { carregar(); }, [carregar]);

  const filtrados = produtos.filter(p => {
    if (filtAtivo === 'ativo'   && !p.ativo) return false;
    if (filtAtivo === 'inativo' &&  p.ativo) return false;
    if (filtCat && p.categoria !== filtCat) return false;
    if (busca.trim()) return combinaBusca([p.nome, p.codigo, p.categoria], busca);
    return true;
  });

  const categorias = [...new Set(produtos.map(p => p.categoria).filter((c): c is string => !!c))].sort();

  const sortBy = (col: string) =>
    setOrdenar(prev => ({ col, dir: prev.col === col && prev.dir === 'asc' ? 'desc' : 'asc' }));


  const excluir = async (id: string) => {
    setDeletando(id);
    // produto usado em outro kit ou numa formação de preço não pode sumir
    const { kits, formacoes, bloqueado, erro: erroUso } = await usosDoKitComErro(id);
    // 7.x: sem saber se o produto está em uso (leitura recusada) ele não é apagado — a ligação com a formação de preço o banco não impede
    if (erroUso) {
      setDeletando(null);
      alert('Não foi possível conferir se o produto está em uso (' + erroUso + '). Por segurança ele não foi excluído.');
      return;
    }
    if (bloqueado) {
      setDeletando(null);
      const partes = [
        kits.length ? `${kits.length} kit(s): ${kits.map((k) => k.nome).join(', ')}` : '',
        formacoes.length ? `${formacoes.length} formação(ões) de preço: ${formacoes.map((f) => f.nome || f.numero_cotacao).join(', ')}` : '',
      ].filter(Boolean);
      alert(`Este produto não pode ser excluído porque está em uso — ${partes.join(' e ')}. Tire o vínculo lá ou deixe o produto inativo.`);
      return;
    }
    if (!await confirmar('Excluir este produto? A estrutura BOM também será removida.')) { setDeletando(null); return; }
    const { data: apagados, error } = await supabase.from('cadastro_produtos').delete().eq('id', id).select('id');
    setDeletando(null);
    if (error || !(apagados || []).length) { alert('Não foi possível excluir: ' + (error?.message || 'o banco não apagou nada') + '.'); return; }
    setEscolhido(e => (e === id ? null : e));
    setProdutos(prev => prev.filter(p => p.id !== id));
  };

  const conta = (n: number) => (listaLida ? n : undefined);
  const ativos = produtos.filter(p => p.ativo).length;

  // Função de render (não componente): ver a mesma nota em CadastroItensTab.
  const cabecalho = (col: string, classe?: string) => {
    const ativa = ordenar.col === col;
    return (
      <th className={classe} aria-sort={ativa ? (ordenar.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
        <button type="button" className="acn-cit-ord" onClick={() => sortBy(col)}>
          {ORDENS.find(o => o.col === col)?.rotulo}<Icone path={ativa ? (ordenar.dir === 'asc' ? mdiArrowUp : mdiArrowDown) : mdiUnfoldMoreHorizontal} size={14} />
        </button>
      </th>
    );
  };

  const novo = () => { setDuplicarDe(null); setModal({}); };
  const editar = (p: Produto) => { setDuplicarDe(null); setModal(p); };
  const duplicar = (p: Produto) => { setDuplicarDe(p.id); setModal({ ...p, id: undefined, codigo: '', nome: `${p.nome} (cópia)` }); };
  const fechar = () => { setModal(null); setDuplicarDe(null); };

  const vazio = filtrados.length > 0 ? null
    : loading ? 'Carregando produtos...'
      : !listaLida ? 'Os produtos não foram lidos.'
        : produtos.length === 0 ? 'Nenhum produto cadastrado. Clique em "Novo Produto" para começar.' : 'Nenhum produto encontrado para os filtros aplicados.';

  const precoDe = (p: Produto) => (p.preco_venda ? fmtR(p.preco_venda) : '—');
  // relendo: a lista de antes fica à vista, mas não se mexe nela (editar o que está na tela gravaria por cima do que mudou)
  const sumiu = (id: string | null) => id !== null && !loading && !erroLista && !produtos.some(p => p.id === id);   // outra pessoa o excluiu
  const detalhe = (daLista: Produto) => {
    if (sumiu(daLista.id)) return <Faixa tom="erro">O produto "{daLista.nome}" não está mais no cadastro: foi excluído por outra pessoa.</Faixa>;
    const p = produtos.find(x => x.id === daLista.id) ?? daLista;   // o de agora, mesmo que o filtro o esconda
    return (
      <div className="acn-cit-ficha" data-teste="detalhe-do-produto">
        <TituloVn selos={<SeloAtivo ativo={p.ativo} />} sub={[p.codigo ? `Código ${p.codigo}` : 'Sem código', p.categoria].filter(Boolean).join(' · ')}>{p.nome}</TituloVn>
        <AcoesVn fim={<Botao variante="perigo-sec" icone={mdiDeleteOutline} disabled={loading || deletando === p.id} onClick={() => excluir(p.id)}>Excluir</Botao>}>
          <Botao variante="primario" icone={mdiPencilOutline} disabled={loading} onClick={() => editar(p)}>Editar</Botao>
          <Botao icone={mdiContentCopy} disabled={loading} title="Duplicar este kit como um novo produto" onClick={() => duplicar(p)}>Duplicar</Botao>
        </AcoesVn>
        <DadosVn dados={[{ rotulo: `Preço de venda (${p.preco_manual ? 'manual' : 'calculado'})`, valor: precoDe(p) }, { rotulo: 'Markup', valor: fmtPct(p.markup_pct) }, { rotulo: 'Unidade', valor: p.unidade || '—' }]} />
        {p.descricao && <ParteVn titulo="Descrição"><div className="acn-pcp-caixa acn-cit-texto">{p.descricao}</div></ParteVn>}
        <EstruturaDoProduto key={leitura} produto={p} />
        <DadosDoProduto p={p} />
      </div>
    );
  };

  return (
    <>
      <TelaVn className="acn-cad acn-pdt-tela" rola={ver === 'tabela'} barra={<>
        <div className="acn-pcp-topo" data-aberta={ver === 'lista' && escolhido ? '' : undefined}>
          <BarraVn direita={<>{trocaDeVisao}<Botao variante="primario" icone={mdiPlus} onClick={novo}>Novo Produto</Botao></>}>
            <BuscaVn valor={busca} onChange={setBusca} dica="Buscar por nome, código, categoria..." />
            <select className="acn-input" aria-label="Categoria" value={filtCat} onChange={e => setFiltCat(e.target.value)}>
              <option value="">Todas as categorias{listaLida ? ` (${categorias.length})` : ''}</option>
              {categorias.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <Chips rotulo="Situação" ativo={filtAtivo} onChange={v => setFiltAtivo(v as typeof filtAtivo)} itens={[
              { id: 'todos', rotulo: 'Todos', contagem: conta(produtos.length) }, { id: 'ativo', rotulo: 'Ativos', contagem: conta(ativos) }, { id: 'inativo', rotulo: 'Inativos', contagem: conta(produtos.length - ativos) },
            ]} />
            {ver === 'lista' && (
              <select className="acn-input" aria-label="Ordem da lista" value={`${ordenar.col}:${ordenar.dir}`} disabled={loading}
                onChange={e => { const [col, dir] = e.target.value.split(':'); setOrdenar({ col, dir: dir as 'asc' | 'desc' }); }}>
                {ORDENS.flatMap(o => [<option key={o.col} value={`${o.col}:asc`}>Ordem: {o.rotulo}</option>, <option key={o.col + 'd'} value={`${o.col}:desc`}>Ordem: {o.rotulo}, ao contrário</option>])}
              </select>
            )}
            <span className="acn-ajuda" role="status">{loading && produtos.length > 0 ? 'Atualizando…' : `${filtrados.length} produto${filtrados.length !== 1 ? 's' : ''}`}</span>
          </BarraVn>
        </div>
        <div className="acn-pcp-faixas acn-cad-faixas">
          {erroLista && (
            <Faixa tom="erro" acao={<Botao pequeno onClick={() => carregar()}>Tentar de novo</Botao>}>
              Não foi possível ler os produtos ({erroLista}). {listaLida ? 'A lista abaixo é a última que foi lida.' : 'Isso não quer dizer que não haja produtos cadastrados.'}
            </Faixa>
          )}
        </div>
      </>}>
        {ver === 'lista' ? (
          <ListaDetalhe<Produto> itens={filtrados} chave={p => p.id} escolhido={escolhido} onEscolher={setEscolhido} rotulo="lista de produtos"
            aviso={vazio ? <div className="acn-empty">{vazio}</div> : undefined} avisoFora={loading || erroLista || sumiu(escolhido) ? null : undefined} detalhe={detalhe}
            semEscolha="Escolha um produto da lista para ver a estrutura, o preço e os arquivos."
            linha={p => <ItemVn codigo={p.codigo || 'sem código'} selo={p.ativo ? undefined : <SeloVn icone={mdiCancel}>Inativo</SeloVn>} titulo={p.nome}
              sub={[p.categoria, p.unidade, p.preco_venda ? `${precoDe(p)}${p.preco_manual ? ' (manual)' : ''}` : 'sem preço'].filter(Boolean).join(' · ')} />} />
        ) : loading || vazio ? <div className="acn-empty">{vazio ?? 'Carregando produtos...'}</div> : (
          <div className="acn-rolagem">
            <table className="acn-tabela acn-densa acn-pdt-tabela">
              <thead>
                <tr>
                  {cabecalho('codigo')}{cabecalho('nome')}{cabecalho('categoria')}<th>Un.</th><th className="num">Custo BOM</th><th className="num">Markup%</th>{cabecalho('preco_venda', 'num')}<th>Ativo</th><th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map(p => (
                  <tr key={p.id} data-inativo={p.ativo ? undefined : ''}>
                    <td className="acn-cit-cod">{p.codigo || '—'}</td>
                    <td className="acn-cit-nome"><b>{p.nome}</b>{p.descricao && <small>{p.descricao}</small>}</td>
                    <td>{p.categoria || '—'}</td>
                    <td>{p.unidade}</td>
                    <td className="num" title="O custo aparece na estrutura do produto">—</td>
                    <td className="num">{fmtPct(p.markup_pct)}</td>
                    <td className="num"><b>{precoDe(p)}</b>{p.preco_manual && <span title="Preço definido manualmente"> (M)</span>}</td>
                    <td><SeloAtivo ativo={p.ativo} /></td>
                    <td>
                      <div className="acn-acoes-linha">
                        <Botao pequeno variante="discreto" icone={mdiFileTreeOutline} onClick={() => setBomView(p)} title="Ver estrutura BOM" aria-label={`Ver a estrutura de ${p.nome}`} />
                        <Botao pequeno variante="discreto" icone={mdiContentCopy} onClick={() => duplicar(p)} title="Duplicar este kit como um novo produto" aria-label={`Duplicar ${p.nome}`} />
                        <Botao pequeno variante="discreto" icone={mdiPencilOutline} onClick={() => editar(p)} title="Editar" aria-label={`Editar ${p.nome}`} />
                        <Botao pequeno variante="discreto" icone={mdiDeleteOutline} onClick={() => excluir(p.id)} disabled={deletando === p.id} title="Excluir" aria-label={`Excluir ${p.nome}`} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </TelaVn>

      {modal !== null && (
        <ProdutoModal produto={modal} copiarBomDe={duplicarDe} onSave={() => { fechar(); setLeitura(n => n + 1); carregar(); }} onClose={() => { fechar(); setLeitura(n => n + 1); }} currentUser={currentUser} />
      )}
      {bomView && (
        <JanelaVn className="acn-pdt-ver" titulo={`Estrutura: ${bomView.nome}`} sub={[bomView.categoria, bomView.unidade].filter(Boolean).join(' · ')} onFechar={() => setBomView(null)} rodape={<Botao onClick={() => setBomView(null)}>Fechar</Botao>}>
          <EstruturaDoProduto produto={bomView} />
        </JanelaVn>
      )}
    </>
  );
}
