// ─────────────────────────────────────────────────────────────────────────────
// DemandaItens — lista de itens e vínculos múltiplos da demanda avulsa
//
// Itens: cada linha tem nome, quantidade e descrição. O nome é digitado à mão ou
// escolhido do cadastro (produto ou item do catálogo). Produto com estrutura leva
// a estrutura junto, por unidade, e ela aparece multiplicada pela quantidade.
// A estrutura é gravada na demanda como estava na hora (foto do momento): mudar o
// produto depois não altera uma demanda já emitida.
//
// Vínculos: a demanda pode ficar ligada a várias OPs (ou ao lote inteiro) e a
// outros processos. O primeiro também vai para vinculo_tipo/id/descricao, que é
// onde as telas antigas procuram.
// ─────────────────────────────────────────────────────────────────────────────
import { BotaoPedirCadastro } from './PedirCadastroDoItem';
import React, { useState, useEffect, useRef } from 'react';
import { baseOplDe } from './BaseDoLote';
import { confirmarRemocao } from './Feedback';
import { bancoDemandas as supabase } from './banco';
import { buscarPorPalavras } from './SearchUtils';
import { estruturaDoKit } from './KitEstrutura';
import { VinculoPicker, abrirVinculo, TIPO_LABEL, TIPOS_DEMANDA_AVULSA } from './VinculoPicker';
import { ProdutoArquivos } from './ProdutoArquivos';
import type { VinculoValue } from './VinculoPicker';
import { Botao } from './Interface';
import Icone from './Icone';
import { mdiPuzzleOutline, mdiPackageVariantClosed, mdiCurrencyUsd, mdiCheck, mdiLinkVariant, mdiClose, mdiChevronUp, mdiChevronDown, mdiChevronRight, mdiPowerPlugOutline } from '@mdi/js';
import { CampoMoeda } from './CampoMoeda';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';
import { diaDoPrazo, temCarroOuPrazo } from './PedidoDaFaltaDaOp';
import { prazoAoMeioDia } from './PrazoDaDemanda';
import { indiceDoCodigo, moverMarcado, pareceCodigo } from './BomTeclado';

// Fabricação interna: cada setor fabricante tem a sua categoria de produto
// (os modelos ficam em Produtos e mercadorias, com a estrutura de cada um)
export const SETORES_FABRICACAO = ['Chicotes', 'Serralheria'];
export const CATEGORIA_DO_SETOR: Record<string, string> = { Chicotes: 'Chicote', Serralheria: 'Serralheria' };

export type ItemDemanda = {
  nome: string;
  quantidade: number | string;
  descricao: string;
  produto_id?: string | null;
  produto_codigo?: string | null;
  item_id?: string | null;           // item do catálogo (cadastro_itens)
  sem_estrutura?: boolean;           // linha vendida que NÃO usa a estrutura de instalação do carro (ex.: Interled2 fixado com ventosa), 29/10/2026
  da_formacao?: { total: number; carros: number; qtd: number } | null;   // Comercial, Onda 1: a linha veio da formação (só na tela; sai antes de gravar)
  // Telecom, fatia T2 (22/10/2026): quem separa esta linha numa venda de envio ('Almoxarifado' ou 'Telecom'). Ausente = o padrão da venda (SeparacaoEnvio.ts).
  setor?: string;
  valor_unitario?: number | string | null;  // Compras: quem pede ou o comprador informa
  // Pedido do usuário em 20/10/2026: na solicitação de compra o fornecedor e o link são POR ITEM (antes eram um só para a lista toda e o comprador não os via)
  fornecedor_sugerido?: string;
  link_url?: string;
  estrutura?: unknown[];                 // por unidade do produto
};

export const itemVazio = (): ItemDemanda => ({ nome: '', quantidade: 1, descricao: '' });
// aceita "1.234,56" e "1234.56"
const num = (v: unknown) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  let t = String(v ?? '').replace(/[R$\s]/g, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  const n = Number(t);
  return Number.isFinite(n) ? n : 0;
};
const fmtQ = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

/** Itens preenchidos (sem as linhas em branco), com a quantidade como número */
export function itensPreenchidos(itens: ItemDemanda[]) {
  return (itens || [])
    .filter(i => String(i.nome || '').trim())
    .map(i => ({
      ...i, nome: String(i.nome).trim(), descricao: String(i.descricao || '').trim(), quantidade: num(i.quantidade) || 1,
      ...(i.fornecedor_sugerido !== undefined ? { fornecedor_sugerido: String(i.fornecedor_sugerido || '').trim() } : {}),
      ...(i.link_url !== undefined ? { link_url: String(i.link_url || '').trim() } : {}),
      ...(i.valor_unitario !== undefined ? { valor_unitario: String(i.valor_unitario ?? '').trim() === '' ? null : num(i.valor_unitario) } : {}),
    }));
}
const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
/** O endereço de um link digitado à mão: aceita "www.site.com" (põe https://) e só devolve http(s); qualquer outra coisa (javascript:, por exemplo) não vira link. */
export function enderecoDoLink(texto: unknown): string | null {
  const t = String(texto || '').trim();
  if (!t) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(t)) return /^https?:\/\//i.test(t) ? t : null;
  return /^[^\s/]+\.[^\s]+$/.test(t) || /^[^\s/]+\.[^\s/]+\/\S*$/.test(t) ? 'https://' + t : null;
}
/** Total dos itens com valor (null se nenhum tem valor) */
export function totalDosItens(itens: ItemDemanda[]) {
  const comValor = (itens || []).filter(i => i.valor_unitario != null && i.valor_unitario !== '');
  if (!comValor.length) return null;
  return comValor.reduce((s, i) => s + num(i.valor_unitario) * (num(i.quantidade) || 1), 0);
}

/** Estrutura do produto (sub-kits abertos), por unidade, no formato gravado na demanda */
export async function estruturaParaDemanda(produtoId: string) {
  const linhas = await estruturaDoKit(produtoId);
  // junta o mesmo item que aparece em mais de um sub-kit
  const porItem = new Map<string, Livre>();
  for (const l of linhas) {
    const chave = l.item?.id || l.item?.nome;
    const atual = porItem.get(chave);
    if (atual) atual.quantidade += l.quantidade;
    else porItem.set(chave, { item_id: l.item?.id || null, codigo: l.item?.codigo || '', nome: l.item?.nome || '', unidade: l.item?.unidade || 'UN', quantidade: l.quantidade });
  }
  return [...porItem.values()];
}

// ── Busca no cadastro (produtos e itens do catálogo) ─────────────────────────
/** Uma sugestão da busca: item do cadastro ou produto/kit. */
export type SugestaoDoCadastro = {
  id: string; codigo: string | null; nome: string; unidade: string | null; tipo: "item" | "produto";
  categoria?: string | null; setor_separacao?: string | null; temEstrutura?: boolean;
};
type LinhaDoItem = Omit<SugestaoDoCadastro, "tipo">;
export function BuscaCadastro({ valor, onTexto, onEscolher, placeholder, categoriaPreferida = '' }: { valor?: string; onTexto: (v: string) => void; onEscolher?: (item: SugestaoDoCadastro, peloTeclado?: boolean) => void; placeholder?: string; categoriaPreferida?: unknown }) {
  const [sugestoes, setSugestoes] = useState<SugestaoDoCadastro[]>([]);
  const [aberto, setAberto] = useState(false);
  const [marcado, setMarcado] = useState(-1);   // PCP 2.4 (17/12/2026): a sugestão apontada pelo teclado
  const timer = useRef<ReturnType<typeof setTimeout>>(null!);
  const pedido = useRef(0);                     // resposta de uma busca antiga não toma o lugar da nova
  const pendente = useRef<string | null>(null); // o texto digitado cuja busca ainda não voltou
  const wrap = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const fora = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setAberto(false); };
    document.addEventListener('mousedown', fora);
    return () => document.removeEventListener('mousedown', fora);
  }, []);
  const buscar = async (q: string): Promise<SugestaoDoCadastro[] | null> => {
    const meu = ++pedido.current;
    if (q.trim().length < 2) { pendente.current = null; setSugestoes([]); setAberto(false); setMarcado(-1); return []; }
    const itensBase = () => supabase.from('cadastro_itens').select('id,codigo,nome,unidade,setor_separacao').neq('ativo', false);   // 16/12/2026: item desativado não se oferece (como o kit, acima)
    const [p, i, c] = await Promise.all([
      buscarPorPalavras(supabase.from('cadastro_produtos').select('id,codigo,nome,unidade,categoria').eq('ativo', true), ['nome_norm', 'codigo_norm'], q).limit(8),
      buscarPorPalavras(itensBase(), ['nome_norm', 'codigo_norm'], q).limit(6),
      // o item do código exato vem sempre, mesmo que seis outros códigos contenham o mesmo número
      pareceCodigo(q) ? itensBase().eq('codigo', q.trim()).limit(2) : Promise.resolve({ data: [] as LinhaDoItem[] }),
    ]);
    // modelos da categoria do setor (ex.: Chicote) aparecem primeiro
    const produtos = [...(p.data || [])].sort((a, b) =>
      Number(b.categoria === categoriaPreferida) - Number(a.categoria === categoriaPreferida));
    // quais produtos têm estrutura
    const ids = produtos.map((x) => x.id);
    let comEstrutura = new Set<string>();
    if (ids.length) {
      const { data } = await supabase.from('cadastro_produtos_itens').select('produto_id').in('produto_id', ids);
      comEstrutura = new Set((data || []).map((x) => x.produto_id));
    }
    if (meu !== pedido.current) return null;
    const exatos = (c.data || []) as LinhaDoItem[];
    const lista: SugestaoDoCadastro[] = [
      ...exatos.map((x) => ({ ...x, tipo: 'item' as const })),
      ...produtos.map((x) => ({ ...x, tipo: 'produto' as const, temEstrutura: comEstrutura.has(x.id) }) as SugestaoDoCadastro),
      ...((i.data || []) as LinhaDoItem[]).filter((x) => !exatos.some((e) => e.id === x.id)).map((x) => ({ ...x, tipo: 'item' as const })),
    ];
    pendente.current = null;
    setSugestoes(lista);
    setMarcado(indiceDoCodigo(lista, q));
    setAberto(true);
    return lista;
  };
  const escolher = (s: SugestaoDoCadastro, peloTeclado = false) => {
    clearTimeout(timer.current);
    pedido.current++;
    pendente.current = null;
    setAberto(false); setMarcado(-1);
    if (peloTeclado) {
      // sem clique não há sinal de que a janela mudou: avisa, para o clicar fora perguntar antes de fechar (JanelaFecharFora.ts)
      wrap.current?.dispatchEvent(new CustomEvent('acn:alterado', { bubbles: true, detail: { antes: '', agora: String(s.id) } }));
      setSugestoes([]);
    }
    onEscolher!(s, peloTeclado);
  };
  const escolherAgora = useRef(escolher);   // o Enter que espera a busca escolhe com o que a tela tem AGORA, não com o de quando a tecla foi apertada
  escolherAgora.current = escolher;
  const aoTeclar = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!sugestoes.length) return;
      e.preventDefault();
      if (!aberto) { setAberto(true); return; }
      setMarcado((m) => moverMarcado(m, sugestoes.length, e.key === 'ArrowDown' ? 1 : -1));
    } else if (e.key === 'Escape') {
      if (!aberto) return;
      e.preventDefault(); e.stopPropagation(); setAberto(false);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const texto = e.currentTarget.value;
      if (aberto && sugestoes[marcado]) { escolher(sugestoes[marcado], true); return; }
      if (pendente.current === texto) {
        // Enter antes de a busca voltar (código digitado depressa): busca já e só pega se o código bater exato
        clearTimeout(timer.current);
        void buscar(texto).then((lista) => {
          const n = lista ? indiceDoCodigo(lista, texto) : -1;
          if (n >= 0 && campo.current?.value === texto) escolherAgora.current(lista![n], true);
        });
      } else if (aberto && sugestoes.length) setMarcado(0);
    }
  };
  // 12e44 (09/10/2026): só a aparência (classes acn-dmi-* em design.css); a busca, as sugestões e o que cada escolha devolve são os de antes
  return (
    <div ref={wrap} className="acn-dmi-busca">
      <input ref={campo} value={valor} placeholder={placeholder} autoComplete="off" aria-label="Nome do item" className="acn-input" title="Setas escolhem na lista, Enter confirma"
        onChange={e => { onTexto(e.target.value); clearTimeout(timer.current); const v = e.target.value; pendente.current = v; setMarcado(-1); timer.current = setTimeout(() => buscar(v), 300); }}
        onKeyDown={aoTeclar}
        onFocus={() => sugestoes.length && setAberto(true)} />
      {aberto && sugestoes.length > 0 && (
        <div className="acn-dmi-sugestoes" role="listbox">
          {sugestoes.map((s, n) => (
            <div key={s.tipo + s.id} className={'acn-dmi-sug' + (n === marcado ? ' marcado' : '')} role="option" aria-selected={n === marcado}
              ref={n === marcado ? (el) => el?.scrollIntoView({ block: 'nearest' }) : undefined}
              onMouseDown={() => escolher(s)}>
              <span className={'acn-dmi-tipo ' + s.tipo}>
                {s.tipo === 'produto' ? (categoriaPreferida && s.categoria === categoriaPreferida ? <><Icone path={mdiPuzzleOutline} size={12} />MODELO</> : s.temEstrutura ? <><Icone path={mdiPuzzleOutline} size={12} />PRODUTO</> : 'PRODUTO') : 'ITEM'}
              </span>
              {s.codigo && <span className="acn-dmi-cod">{s.codigo}</span>}
              <span className="acn-dmi-nome">{s.nome}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Editor da lista de itens ─────────────────────────────────────────────────
export function ItensDemandaEditor({ itens, onChange, titulo = 'Itens', categoriaPreferida = '', dica = '', comValor = false, comFornecedor = false, comSetor = false, setorPadrao = 'Almoxarifado', semRemover = false, exigirCodigo = false }: { itens: ItemDemanda[]; onChange: (v: ItemDemanda[]) => void; titulo?: string; categoriaPreferida?: string; dica?: string; comValor?: boolean; comFornecedor?: boolean; comSetor?: boolean; setorPadrao?: string; semRemover?: boolean; exigirCodigo?: boolean }) {
  const [abertos, setAbertos] = useState<Record<number, boolean>>({});
  const set = (i: number, patch: Partial<ItemDemanda>) => onChange(itens.map((x, j) => j === i ? { ...x, ...patch } : x));
  // Telecom, T2 (22/10/2026): escolher um item do cadastro traz o "Quem separa" dele; sem marca no cadastro a linha volta a valer o padrão da venda (e some a marca do item anterior da linha)
  const marcaDoCadastro = (s: Livre) => (comSetor ? { setor: s.tipo === 'item' && s.setor_separacao ? s.setor_separacao : undefined } : {});
  const escolher = async (i: number, s: Livre) => {
    if (s.tipo === 'produto') {
      set(i, { nome: s.nome, produto_id: s.id, produto_codigo: s.codigo || null, item_id: null, estrutura: [], ...marcaDoCadastro(s) });
      const estrutura = s.temEstrutura ? await estruturaParaDemanda(s.id) : [];
      onChange(itens.map((x, j) => j === i ? { ...x, nome: s.nome, produto_id: s.id, produto_codigo: s.codigo || null, item_id: null as string | null, estrutura, ...marcaDoCadastro(s) } : x));
    } else {
      set(i, { nome: s.nome, item_id: s.id, produto_id: null, produto_codigo: s.codigo || null, estrutura: [], ...marcaDoCadastro(s) });
    }
  };
  // 07/10/2026: pergunta antes de tirar uma linha que já foi preenchida (linha em branco sai direto)
  const remover = async (i: number) => {
    const vazia = JSON.stringify({ ...itens[i], id: undefined, _id: undefined }) === JSON.stringify({ ...itemVazio(), id: undefined, _id: undefined });
    if (!await confirmarRemocao('este item da lista', vazia)) return;
    onChange(itens.length > 1 ? itens.filter((_, j) => j !== i) : [itemVazio()]);
  };
  return (
    <div>
      <label className="acn-label">{titulo}</label>
      {dica && <div className="acn-ajuda acn-dmi-dica">{dica}</div>}
      <div className="acn-dmi-lista">
        {itens.map((it, i) => (
          <div key={i} className="acn-dmi-item">
            <div className="acn-dmi-linha">
              <BuscaCadastro valor={it.nome} categoriaPreferida={categoriaPreferida}
                placeholder={categoriaPreferida ? `Modelo (${categoriaPreferida}) ou nome do item` : 'Nome do item — digite ou busque no cadastro'}
                onTexto={(v: string) => set(i, { nome: v, ...(it.produto_id || it.item_id ? { produto_id: null, item_id: null, produto_codigo: null, estrutura: [] } : {}) })}
                onEscolher={(s: Livre) => escolher(i, s)} />
              <input type="number" min="0" step="any" value={it.quantidade} aria-label="Quantidade" className="acn-input acn-dmi-qtd"
                onChange={e => set(i, { quantidade: e.target.value })} />
              {comSetor && (
                <select value={it.setor || setorPadrao} aria-label="Quem separa" className="acn-input acn-dmi-setor"
                  title="Quem separa esta linha (e, numa adaptação, também quem a instala): o Almoxarifado/Adaptação ou o Telecom. Numa venda de envio de material, quem a serializa e embala"
                  onChange={e => set(i, { setor: e.target.value })}>
                  <option value="Almoxarifado">Almoxarifado</option>
                  <option value="Telecom">Telecom</option>
                </select>
              )}
              {comValor && (
                <CampoMoeda value={it.valor_unitario ?? ''} placeholder="R$ un." aria-label="Valor unitário" className="acn-input acn-dmi-val"
                  onChange={reais => set(i, { valor_unitario: reais })} />
              )}
              {/* 02/12/2026: com as cotações já lançadas a posição do item é a chave delas; quem tira um item usa "Cancelar item", que renumera as cotações (ComprasDevolucao.ts) */}
              {!semRemover && <Botao variante="discreto" pequeno icone={mdiClose} onClick={() => remover(i)} title="Remover item" aria-label="Remover item" />}
            </div>
            <input value={it.descricao} onChange={e => set(i, { descricao: e.target.value })} placeholder="Descrição (opcional)" aria-label="Descrição do item"
              className="acn-input acn-dmi-desc" />
            {comFornecedor && (
              <div className="acn-dmi-forn">
                <input value={it.fornecedor_sugerido || ''} onChange={e => set(i, { fornecedor_sugerido: e.target.value })} placeholder="Fornecedor sugerido (opcional)" aria-label="Fornecedor sugerido do item" className="acn-input" />
                <input value={it.link_url || ''} onChange={e => set(i, { link_url: e.target.value })} placeholder="Link do produto (opcional)" aria-label="Link do item" className="acn-input" />
              </div>
            )}
            {/* 03/12/2026 (pedido do usuário): na OP o item vendido precisa de código no cadastro; a linha só com o nome digitado é marcada em vermelho (alerta é vermelho) até alguém escolher o item da lista */}
            {exigirCodigo && String(it.nome || '').trim() && !it.item_id && !it.produto_id && (
              <div className="acn-dmi-sem-codigo" role="alert" data-teste="item-sem-codigo">
                Sem código no cadastro: escolha o item na lista que aparece ao digitar (por nome ou código). Ao criar a OP, o nome digitado é procurado no cadastro; se não achar, a OP não é criada.{' '}
                <BotaoPedirCadastro nome={String(it.nome)} />
              </div>
            )}
            {(it.produto_codigo || it.estrutura?.length! > 0) && (
              <div className="acn-dmi-meta">
                {it.produto_codigo && <span>Cadastro: {it.produto_codigo}</span>}
                {it.estrutura?.length! > 0 && (
                  <Botao variante="discreto" pequeno icone={mdiPuzzleOutline} className="acn-dmi-estr-bt" onClick={() => setAbertos(a => ({ ...a, [i]: !a[i] }))}>
                    estrutura com {it.estrutura!.length} item(ns) <Icone path={abertos[i] ? mdiChevronUp : mdiChevronDown} size={12} />
                  </Botao>
                )}
              </div>
            )}
            {abertos[i] && <TabelaEstrutura estrutura={it.estrutura} quantidade={num(it.quantidade) || 1} />}
          </div>
        ))}
      </div>
      <Botao pequeno className="acn-dmi-mais" onClick={() => onChange([...itens, itemVazio()])}>+1 item</Botao>
    </div>
  );
}

function TabelaEstrutura({ estrutura, quantidade }: { estrutura?: Livre; quantidade: number }) {
  return (
    <table className="acn-dmi-estr">
      <thead>
        <tr>
          <th>Código</th>
          <th>Item da estrutura</th>
          <th className="dir">Por unidade</th>
          <th className="dir">Total</th>
        </tr>
      </thead>
      <tbody>
        {(estrutura || []).map((e: Livre, k: number) => (
          <tr key={k}>
            <td className="cod">{e.codigo || '—'}</td>
            <td>{e.nome}</td>
            <td className="dir">{fmtQ(num(e.quantidade))} {e.unidade}</td>
            <td className="dir forte">{fmtQ(num(e.quantidade) * quantidade)} {e.unidade}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// ── Leitura (detalhe da demanda) ─────────────────────────────────────────────
export function ItensDemandaView({ itens, mostrarValor = false, onSalvarValores }: {
  itens: ItemDemanda[]; mostrarValor?: boolean;
  // quando presente (comprador), permite preencher/ajustar o valor de cada item
  onSalvarValores?: (itens: ItemDemanda[]) => Promise<void>;
}) {
  const [abertos, setAbertos] = useState<Record<number, boolean>>({});
  const [editando, setEditando] = useState(false);
  const [valores, setValores] = useState<string[]>([]);
  const [salvando, setSalvando] = useState(false);
  if (!itens?.length) return null;
  const faltaValor = itens.some(i => i.valor_unitario == null || i.valor_unitario === '');
  const total = totalDosItens(itens);
  const comecar = () => { setValores(itens.map(i => i.valor_unitario == null ? '' : String(i.valor_unitario).replace('.', ','))); setEditando(true); };
  const salvar = async () => {
    setSalvando(true);
    await onSalvarValores!(itens.map((it, k) => ({ ...it, valor_unitario: valores[k]?.trim() ? num(valores[k]) : null })));
    setSalvando(false); setEditando(false);
  };
  return (
    // O flex-shrink: 0 da caixa (em design.css, .acn-dmi-view) não é enfeite. O overflow:hidden (que arredonda os cantos)
    // faz o flexbox considerar que esta caixa pode encolher até zero, e o corpo
    // do painel de demanda é um flex em coluna. Sem isso, com o painel cheio, a
    // lista era espremida e só sobrava o cabeçalho — o serralheiro via
    // "Itens (1)" sem saber qual peça fabricar (bug relatado em 25/09/2026).
    <div className="acn-dmi-view">
      <div className="acn-dmi-view-cab">
        <span className="acn-dmi-view-tit"><Icone path={mdiPackageVariantClosed} size={14} />Itens ({itens.length}){mostrarValor && total != null ? ` · total ${brl(total)}` : ''}</span>
        {onSalvarValores && !editando && (
          <Botao pequeno variante={faltaValor ? 'primario' : 'secundario'} icone={mdiCurrencyUsd} onClick={comecar}>
            {faltaValor ? 'Preencher valores' : 'Ajustar valores'}
          </Botao>
        )}
        {editando && (
          <>
            <Botao pequeno variante="primario" icone={salvando ? undefined : mdiCheck} onClick={salvar} disabled={salvando}>
              {salvando ? '...' : 'Salvar valores'}
            </Botao>
            <Botao pequeno onClick={() => setEditando(false)}>Cancelar</Botao>
          </>
        )}
      </div>
      {itens.map((it, i) => (
        <div key={i} className="acn-dmi-view-item">
          <div className="acn-dmi-view-linha">
            <strong className="acn-dmi-view-qtd">{fmtQ(num(it.quantidade))}×</strong>
            <span className="acn-dmi-view-nome">
              {it.nome}
              {it.produto_codigo && <span className="acn-dmi-view-cod">{it.produto_codigo}</span>}
            </span>
            {it.estrutura?.length! > 0 && (
              <Botao variante="discreto" pequeno icone={mdiPuzzleOutline} className="acn-dmi-estr-bt" onClick={() => setAbertos(a => ({ ...a, [i]: !a[i] }))}>
                estrutura <Icone path={abertos[i] ? mdiChevronUp : mdiChevronDown} size={12} />
              </Botao>
            )}
            {editando ? (
              <CampoMoeda value={valores[i] ?? ''} placeholder="R$ un." aria-label={`Valor unitário de ${it.nome}`} className="acn-input acn-dmi-valedit"
                onChange={reais => setValores(v => v.map((x, k) => k === i ? reais : x))} />
            ) : mostrarValor && (
              <span className={'acn-dmi-valor' + (it.valor_unitario != null && it.valor_unitario !== '' ? ' tem' : '')}>
                {it.valor_unitario != null && it.valor_unitario !== ''
                  ? `${brl(num(it.valor_unitario))} un. · ${brl(num(it.valor_unitario) * (num(it.quantidade) || 1))}`
                  : 'sem valor'}
              </span>
            )}
          </div>
          {it.descricao && <div className="acn-ajuda acn-dmi-view-desc">{it.descricao}</div>}
          {(it.fornecedor_sugerido || it.link_url) && (
            <div className="acn-dmi-view-forn" data-item-forn>
              {it.fornecedor_sugerido && <span>Fornecedor sugerido: <strong>{it.fornecedor_sugerido}</strong></span>}
              {it.link_url && (enderecoDoLink(it.link_url)
                ? <span>Link: <a href={enderecoDoLink(it.link_url)!} target="_blank" rel="noreferrer">{it.link_url}</a></span>
                : <span>Link: {it.link_url}</span>)}
            </div>
          )}
          {it.produto_id && <div className="acn-dmi-view-arqs"><ProdutoArquivos produtoId={it.produto_id} somenteLeitura compacto /></div>}
          {abertos[i] && <TabelaEstrutura estrutura={it.estrutura} quantidade={num(it.quantidade) || 1} />}
        </div>
      ))}
    </div>
  );
}

// ── Vínculos (várias OPs, lote, outros processos) ───────────────────────────
// descrição do vínculo de OP é "<opl> — <cliente>"; o lote é o número sem o "/NN" final
const baseDaOpl = (desc: string) => {
  const opl = String(desc || '').split(' — ')[0].trim();
  const m = opl.match(/^(.+)\/\d+$/);
  return m ? m[1] : null;
};

/** Vínculos da demanda: lista nova + o vínculo antigo de campo único */
export function vinculosDaDemanda(d: Livre): VinculoValue[] {
  const lista: VinculoValue[] = Array.isArray(d?.vinculos) ? [...d.vinculos] : [];
  if (d?.vinculo_tipo && d?.vinculo_id && !lista.some(v => v.tipo === d.vinculo_tipo && String(v.id) === String(d.vinculo_id))) {
    lista.unshift({ tipo: d.vinculo_tipo, id: d.vinculo_id, descricao: d.vinculo_descricao });
  }
  return lista;
}

/** Campos a gravar na demanda para uma lista de vínculos */
export function camposDosVinculos(vinculos: VinculoValue[]) {
  const v0 = vinculos[0];
  return {
    vinculos,
    vinculo_tipo: v0?.tipo || null,
    vinculo_id: v0?.id || null,
    vinculo_descricao: v0?.descricao || null,
  };
}

export function VinculosEditor({ vinculos, onChange, tipos = TIPOS_DEMANDA_AVULSA }: { vinculos: VinculoValue[]; onChange: (v: VinculoValue[]) => void; tipos?: string[] }) {
  const [lote, setLote] = useState<{ base: string; ops: Livre[] } | null>(null);
  const jaTem = (v: VinculoValue) => vinculos.some(x => x.tipo === v.tipo && String(x.id) === String(v.id));

  // escolheu uma OP de lote: oferece incluir as outras unidades
  useEffect(() => {
    const ultimaOp = [...vinculos].reverse().find(v => v.tipo === 'op');
    const base = ultimaOp ? baseDaOpl(ultimaOp.descricao) : null;
    if (!base) { setLote(null); return; }
    let vivo = true;
    supabase.from('oples').select('id,opl,cliente_nome,modelo').ilike('opl', `${base}/%`).order('opl').then(({ data }) => {
      if (!vivo) return;
      const faltam = (data || []).filter((o) => !vinculos.some(v => v.tipo === 'op' && String(v.id) === String(o.id)));
      setLote(faltam.length ? { base, ops: faltam } : null);
    });
    return () => { vivo = false; };
  }, [vinculos]);

  const adicionarLote = () => {
    if (!lote) return;
    onChange([...vinculos, ...lote.ops.map((o) => ({ tipo: 'op', id: String(o.id), descricao: `${o.opl} — ${o.cliente_nome || o.modelo || ''}`.replace(/ — $/, '') }))]);
  };

  return (
    <div>
      {vinculos.length > 0 && (
        <div className="acn-dmi-chips acn-dmi-chips-edit">
          {vinculos.map((v, i) => (
            <span key={v.tipo + v.id} className="acn-dmi-chip">
              <strong>{TIPO_LABEL[v.tipo] || v.tipo}</strong> {v.descricao}
              <Botao variante="discreto" pequeno icone={mdiClose} className="acn-dmi-chip-x" aria-label={`Remover vínculo ${v.descricao}`}
                onClick={async () => { if (!await confirmarRemocao('o vínculo "' + v.descricao + '"')) return; onChange(vinculos.filter((_, j) => j !== i)); }} />
            </span>
          ))}
        </div>
      )}
      {lote && (
        <Botao pequeno className="acn-dmi-lote" onClick={adicionarLote}>
          + Lote inteiro {lote.base} (mais {lote.ops.length} OP{lote.ops.length > 1 ? 's' : ''})
        </Botao>
      )}
      <VinculoPicker value={null} tipos={tipos} onSelect={v => { if (!jaTem(v)) onChange([...vinculos, v]); }} onClear={() => {}} />
    </div>
  );
}

/** Vínculos em leitura, clicáveis */
export function VinculosView({ vinculos }: { vinculos: VinculoValue[] }) {
  if (!vinculos.length) return null;
  return (
    <div className="acn-dmi-chips">
      {vinculos.map(v => (
        <span key={v.tipo + v.id} onClick={() => abrirVinculo(v)} role="link" tabIndex={0} className="acn-dmi-chip link"
          onKeyDown={e => { if (e.key === 'Enter') abrirVinculo(v); }}>
          <Icone path={mdiLinkVariant} size={12} /> <strong>{TIPO_LABEL[v.tipo] || v.tipo}</strong> <span className="acn-dmi-chip-desc">{v.descricao}</span>
        </span>
      ))}
    </div>
  );
}

// ── Fabricação interna na liberação de BOM / kiting ──────────────────────────
// Engenharia (ao liberar a BOM) ou PCP (ao liberar o kiting) indicam os modelos
// e quantidades de chicote e serralharia; o sistema abre a demanda avulsa de
// cada setor já com os itens, a estrutura e as OPs vinculadas.
export const fabricacaoVazia = () => Object.fromEntries(SETORES_FABRICACAO.map(s => [s, [itemVazio()]]));

// ─────────────────────────────────────────────────────────────────────────────
// SUGESTÃO AUTOMÁTICA DE FABRICAÇÃO
// A partir da BOM da OP (ou, sem BOM, do que foi vendido), separa o que é
// fabricado aqui dentro e por qual setor. Quem responde isso é o cadastro do
// item: `origem_producao = 'interna'` + `setor_fabricante` — os mesmos campos
// que o PCP já usa para rotear a reposição do Almoxarifado.
//
// Só entra item ligado ao catálogo (item_id). Linha digitada à mão fica de
// fora de propósito: adivinhar pelo nome abriria demanda errada.
//
// IMPORTANTE: isto é SUGESTÃO, não pedido. Nem todo chicote precisa ser
// fabricado — muitas vezes já tem no estoque. Quem decide o que vai virar
// demanda é o PCP, marcando item a item ao liberar o kiting; nada vem
// marcado. Quando o estoque estiver controlado (saldo e estoque mínimo), a
// conta passa a ser automática: só sugere/abre o que faltar para a OP.
// ─────────────────────────────────────────────────────────────────────────────
const semAcento = (t: unknown) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

export async function sugerirFabricacao(ops: Livre[]) {
  const vazio = { achados: [] as unknown[], origem: '' };
  const base = ops?.[0];
  if (!base) return vazio;
  const daBom = Array.isArray(base.bom_itens) && base.bom_itens.length;
  const linhas = daBom ? base.bom_itens : (Array.isArray(base.itens_vendidos) ? base.itens_vendidos : []);
  const ids = [...new Set(linhas.map((l: Livre) => l.item_id).filter(Boolean))];
  if (!ids.length) return vazio;

  const { data } = await supabase.from('cadastro_itens')
    .select('id,nome,origem_producao,setor_fabricante')
    .in('id', ids as string[]).eq('origem_producao', 'interna');
  const porId = new Map((data || []).map((i) => [i.id, i]));
  if (!porId.size) return vazio;

  const achados: unknown[] = [];
  for (const l of linhas) {
    const item: Livre | null | undefined = porId.get(l.item_id);
    if (!item?.setor_fabricante) continue;
    const setor = SETORES_FABRICACAO.find(s => semAcento(s) === semAcento(item.setor_fabricante));
    if (!setor) continue;                       // setor fabricante fora dos que abrem demanda
    achados.push({ setor, nome: l.nome, quantidade: num(l.quantidade) || 1,
      descricao: String(l.descricao || '').trim(), item_id: l.item_id });
  }
  return { achados, origem: daBom ? 'BOM da OP' : 'itens vendidos' };   // era "BOM da Engenharia"; desde a Etapa 18 (13/10/2026) quem fecha a BOM é o PCP
}
export const temFabricacao = (valor: Livre) => SETORES_FABRICACAO.some(s => itensPreenchidos(valor?.[s] || []).length > 0);

export function FabricacaoInternaEditor({ valor, onChange, qtdOps = 1, pinturaSlot = null }:
  { valor: Livre; onChange: (v: Livre) => void; qtdOps?: number;
    /** bloco de pintura da Serralheria, montado por quem usa o editor — fica
     *  aqui embaixo da lista de peças (ver PinturaSerralheria.tsx) */
    pinturaSlot?: React.ReactNode }) {
  const [aberto, setAberto] = useState(temFabricacao(valor));
  // A sugestão automática chega depois que o modal já abriu (é uma consulta):
  // quando ela preenche a lista, abre sozinha uma vez, para a pessoa conferir
  // o que vai ser aberto antes de liberar. Depois disso quem manda é o clique.
  const abriuSozinho = useRef(false);
  useEffect(() => {
    if (!abriuSozinho.current && temFabricacao(valor)) { abriuSozinho.current = true; setAberto(true); }
  }, [valor]);
  return (
    <div className="acn-quadro acn-dmi-fab">
      <Botao variante="discreto" pequeno className="acn-dmi-fab-bt" icone={aberto ? mdiChevronDown : mdiChevronRight} onClick={() => setAberto(a => !a)} aria-expanded={aberto}>
        <Icone path={mdiPowerPlugOutline} size={14} />Fabricação interna — chicotes e serralheria (opcional)
      </Botao>
      {aberto && (
        <div className="acn-dmi-fab-corpo">
          <div className="acn-ajuda">
            Escolha o modelo e a quantidade{qtdOps > 1 ? ` por OP (vale para as ${qtdOps} OPs)` : ''}. Cada setor recebe uma demanda com os itens,
            a estrutura do modelo e as OPs vinculadas.
          </div>
          {SETORES_FABRICACAO.map(setor => (
            <div key={setor}>
              <ItensDemandaEditor titulo={setor} categoriaPreferida={CATEGORIA_DO_SETOR[setor]}
                itens={valor?.[setor] || [itemVazio()]} onChange={v => onChange({ ...valor, [setor]: v })} />
              {/* peça de serralheria pode ir para pintura (serviço de terceiro) */}
              {setor === 'Serralheria' && pinturaSlot && itensPreenchidos(valor?.[setor] || []).length > 0 && pinturaSlot}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Abre uma demanda avulsa por setor com itens. Quantidade do editor é por OP. */
export async function gerarDemandasFabricacao({ valor, ops, origem, currentUser, obs = '', pintura = null }: {
  valor: Livre; ops: Livre[]; origem: string; currentUser: UsuarioLogado; obs?: string;
  /** Só para a Serralheria: { pintura, pintura_tipo } — ver PinturaSerralheria.tsx */
  pintura?: Livre | null;
}) {
  const agora = new Date().toISOString();
  const vinculos = ops.map(o => ({ tipo: 'op', id: String(o.id), descricao: `${o.opl} — ${o.cliente_nome || o.modelo || ''}`.replace(/ — $/, '') }));
  const base = ops.length > 1 ? baseOplDe(ops[0].opl) : ops[0]?.opl;
  const quem = origem.startsWith('engenharia') ? 'Engenharia' : 'PCP';
  // 5.2 (16/12/2026, D11): a fabricação leva o prazo mais próximo das OPs e sobe para "Alta" quando alguma tem carro ou prazo
  const prazoDaDemanda = ops.map(o => diaDoPrazo(o.data_prevista_entrega)).filter(Boolean).sort()[0] || null;
  const prioridadeDaDemanda = ops.some(o => temCarroOuPrazo(o)) ? 'Alta' : 'Média';
  const criadas: string[] = [];
  const falhas: string[] = [];
  for (const setor of SETORES_FABRICACAO) {
    const itens = itensPreenchidos(valor?.[setor] || []).map(i => ({
      ...i,
      descricao: [i.descricao, ops.length > 1 ? `${i.quantidade} por OP × ${ops.length} OPs` : ''].filter(Boolean).join(' · '),
      quantidade: Number(i.quantidade) * ops.length,
    }));
    if (!itens.length) continue;
    const titulo = `${setor === 'Chicotes' ? 'Chicotes' : 'Serralheria'} — ${base}${ops.length > 1 ? ` (${ops.length} OPs)` : ''}`;
    const { error } = await supabase.from('demandas_avulsas').insert([{
      setor, titulo, status: 'Pendente', prioridade: prioridadeDaDemanda,
      // 27/12/2026: ao meio-dia, como toda demanda. Só o dia virava 21h do dia ANTERIOR em Brasília, e a demanda aparecia com a data de véspera e vencida no próprio dia
      prazo: prazoAoMeioDia(prazoDaDemanda),
      descricao: `Aberta pela ${quem} ao ${origem.endsWith('kiting') ? 'liberar o kiting' : 'liberar a BOM'}.${obs ? ' ' + obs : ''}`,
      itens, informacoes: [], etapas: [], origem,
      // pintura é coisa de peça de serralheria; o Chicotes não usa
      ...(setor === 'Serralheria' && pintura?.pintura
        ? { pintura: true, pintura_tipo: String(pintura.pintura_tipo || '').trim() || null } : {}),
      ...camposDosVinculos(vinculos),
      criado_por: currentUser?.email, criado_por_nome: currentUser?.nome, criado_em: agora, atualizado_em: agora,
    }]);
    if (error) { falhas.push(`${setor}: ${error.message}`); continue; }
    criadas.push(setor);
  }
  return { criadas, falhas };
}
