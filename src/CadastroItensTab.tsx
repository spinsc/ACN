import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { Database as BancoItens } from './banco/tipos.cadastros';
type ItemNovo = BancoItens['public']['Tables']['cadastro_itens']['Insert'];
import * as XLSX from 'xlsx';
import { bancoCadastros as supabase } from './banco';
import { combinaBusca } from './SearchUtils';
import { custoComImpostos, precoUnitario } from './FormacaoCalculo';
import { lerPlanilha, primeiraAbaComDados } from './LerPlanilha';
import { EXT_PLANILHAS_IMPORTACAO } from './FormatosArquivo';
import { confirmar } from './Feedback';
import { CamposEstoqueItem, CamposEstruturaChicote } from './Estoque';
import { normalizarLocal, TAMANHO_DO_LOCAL } from './LocalDeEstoque';   // 14/12/2026: endereço de prateleira
import { hojeISO, Faixa, Botao, Chips } from './Interface';
import Icone from './Icone';
import { AcoesVn, BarraVn, BuscaVn, DadosVn, LinhaVn, ParteVn, SeloVn, TelaVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { JanelaVn } from './VisualNovoJanela';
import { useListaOuTabela } from './VisualNovoUso';
import {
  mdiArrowDown, mdiArrowUp, mdiBarcode, mdiCancel, mdiCheck, mdiChevronLeft, mdiChevronRight, mdiClose, mdiDeleteOutline, mdiFileDownloadOutline, mdiPageFirst, mdiPageLast,
  mdiPencilOutline, mdiPlus, mdiRadioHandheld, mdiTrayArrowDown, mdiTrayArrowUp, mdiUnfoldMoreHorizontal,
} from '@mdi/js';
import './visual-novo-pcp.css';
import './visual-novo-cadastros.css';
import './visual-novo-itens.css';
import { lerPaginado } from './LerPaginado';
import { CampoMoeda } from './CampoMoeda';
import { anexarValoresAosItens, gravarValoresDoItem, gravarValoresPorCodigo, separarValores } from './CadastroItensValores';
import FiscalItemCampos from './FiscalItemCampos';
import CustoDasEntradasDoItem from './FiscalCustoTela';
import { podeEditarCadastroFiscal, podeCadastrarItens } from './utils/permissoes';
import type { UsuarioLogado } from './UsuarioLogado';
import type { ItemCadastro } from './DominioTipos';
import type { Livre } from './LivreTipos';

// Visual novo (etapa 19 do PLANO_VISUAL_NOVO.md, 26/12/2026): Lista com o item ao lado ou Tabela. Só aparência e organização: os campos, os filtros, as consultas, as
// gravações e a regra de que só o Admin cadastra são os de antes.

// ─── Constantes ──────────────────────────────────────────────────────────────
const MOEDAS   = ['REAL', 'USD', 'EUR'];
const POR_PAG  = 50;
const UNIDADES = ['UN', 'PC', 'KG', 'M', 'M²', 'M³', 'L', 'CX', 'RL', 'PR', 'JG', 'KIT', 'VB'];
const CATEGORIAS_DEFAULT = [
  'Elétrico', 'Eletrônico', 'Mecânico', 'Hidráulico', 'Pneumático',
  'Estrutural', 'Chicote', 'Acessório', 'Consumível', 'Serviço', 'Outro',
];

const ITEM_VAZIO: Record<string, unknown> = {
  codigo: '', nome: '', descricao: '', unidade: 'UN', categoria: '',
  ncm: '', marca: '', fornecedor: '', moeda: 'REAL', custo_unit: 0, compra_multiplo: 1, custo_embalagem: null,
  ipi_pct: 0, st_pct: 0, difal_pct: 0, imposto_pct: 16,   // DIFAL começa zerado (depende do destino da venda)
  markup_pct: 30, custo_fixo_pct: 3, ativo: true,
  // Fabricação interna: é o que faz o PCP abrir a demanda do setor sozinho ao
  // liberar o kiting, e o que já roteia a reposição do Almoxarifado.
  origem_producao: 'externa', setor_fabricante: '',
  // Telecom, fatia T2 (pedido do usuário em 22/10/2026): quem separa e embala este item numa venda de envio. Vazio = Almoxarifado (o padrão da venda).
  setor_separacao: '',
  // Número de série (pedido do usuário em 27/10/2026): o item entra sozinho na lista de seriais da Venda para Envio no Almoxarifado
  tem_serial: false,
  // Controle de estoque é opt-in (ver Estoque.tsx): item nasce sem controle e
  // só passa a dar baixa, conferir mínimo e travar liberação quando alguém do
  // Almoxarifado ligar o checkbox — decidido com o usuário em 24/09/2026.
  controla_estoque: false, estoque_atual: 0, estoque_minimo: null, estoque_ideal: null, local_estoque: '',
  tem_inacabado: false, estoque_inacabado: 0, inacabado_minimo: null, inacabado_ideal: null,
  servico_acabamento: '', servico_bruto: '',
};

/** Setores que fabricam item aqui dentro (mesma lista das demandas) */
const SETORES_FABRICANTES = ['Chicotes', 'Serralheria'];

function moedaSimbolo(m: string) {
  if (m === 'USD') return '$';
  if (m === 'EUR') return '€';
  return 'R$';
}

function fmtMoeda(v: number, moeda = 'REAL') {
  const s = moedaSimbolo(moeda);
  return `${s} ${Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtPct(v: number) {
  return `${Number(v || 0).toFixed(2)}%`;
}

// ─── Import/Export XLSX ────────────────────────────────────────────────────────
// Template único: exportar sempre gera essas colunas, importar sempre espera essas colunas.
const TEMPLATE_COLS: { label: string; key: string }[] = [
  { label: 'Código',          key: 'codigo' },
  { label: 'Nome',            key: 'nome' },
  { label: 'Descrição',       key: 'descricao' },
  { label: 'Unidade',         key: 'unidade' },
  { label: 'Categoria',       key: 'categoria' },
  { label: 'NCM',             key: 'ncm' },
  { label: 'Marca',           key: 'marca' },
  { label: 'Fornecedor',      key: 'fornecedor' },
  { label: 'Moeda',           key: 'moeda' },
  { label: 'Custo Unitário',  key: 'custo_unit' },
  { label: 'IPI %',           key: 'ipi_pct' },
  { label: 'ST %',            key: 'st_pct' },
  { label: 'DIFAL %',         key: 'difal_pct' },
  { label: 'Impostos %',      key: 'imposto_pct' },
  { label: 'Markup %',        key: 'markup_pct' },
  { label: 'Custo Fixo %',    key: 'custo_fixo_pct' },
  { label: 'Ativo',           key: 'ativo' },
];

function normalizarCabecalho(s: string) {
  return String(s || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // remove acentos (marcas diacriticas combinantes pos-NFD)
    .toLowerCase().replace(/[^a-z0-9]/g, ''); // remove espaços, %, etc.
}

// mapa "cabecalhonormalizado" -> chave do campo, construído a partir do template
const MAPA_IMPORT: Record<string, string> = {};
TEMPLATE_COLS.forEach(c => { MAPA_IMPORT[normalizarCabecalho(c.label)] = c.key; });
// aliases adicionais aceitos na importação
MAPA_IMPORT[normalizarCabecalho('CODITEM')]      = 'codigo';
MAPA_IMPORT[normalizarCabecalho('Cod Item')]     = 'codigo';
MAPA_IMPORT[normalizarCabecalho('Nome/Produto')] = 'nome';
MAPA_IMPORT[normalizarCabecalho('Custo Unit.')]  = 'custo_unit';
MAPA_IMPORT[normalizarCabecalho('Custo Unitario')] = 'custo_unit';

function itemParaLinhaExport(it: Livre) {
  const linha: Record<string, string> = {};
  TEMPLATE_COLS.forEach(c => {
    if (c.key === 'ativo') { linha[c.label] = it.ativo ? 'Sim' : 'Não'; return; }
    linha[c.label] = it[c.key] ?? '';
  });
  return linha;
}

function exportarItens(itens: Livre[], nomeArquivo: string) {
  const linhas = itens.map(itemParaLinhaExport);
  const ws = XLSX.utils.json_to_sheet(linhas, { header: TEMPLATE_COLS.map(c => c.label) });
  ws['!cols'] = TEMPLATE_COLS.map(() => ({ wch: 16 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Itens');
  XLSX.writeFile(wb, nomeArquivo);
}

// "CONJUNTO ELETRICO PV 747", "CONJUNTO ELETRICO OPL A0690", "COPIA DE CONJUNTO ELETRICO PV 67" — os criados por pedido.
// O item "CONJUNTO ELETRICO" puro (código 1687, o gatilho) NÃO casa: exige algo depois do nome.
const CONJUNTO_POR_PEDIDO = /^(copia de\s+)?conjunto\s+el[eé]trico\s+\S/i;

function parseValorBool(v: unknown) {
  const s = String(v ?? '').trim().toLowerCase();
  return !(s === 'não' || s === 'nao' || s === 'n' || s === 'false' || s === '0' || s === 'inativo');
}

function parseNumero(v: unknown) {
  if (v === '' || v == null) return 0;
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  // Texto (CSV/TXT, célula formatada como texto): aceita "R$ 1.234,56", "16%",
  // "10,5" e também o americano "1,234.56" — o separador que aparece por
  // último é o decimal; o outro é de milhar.
  let s = String(v).replace(/[R$%\s]/g, '');
  const virgula = s.lastIndexOf(','), ponto = s.lastIndexOf('.');
  if (virgula > ponto) s = s.replace(/\./g, '').replace(',', '.');
  else if (virgula >= 0) s = s.replace(/,/g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

// Lê a planilha (qualquer formato — ver LerPlanilha.ts) e retorna os itens já
// mapeados para o schema de cadastro_itens
async function lerArquivoItens(file: File): Promise<Livre[]> {
  const wb = await lerPlanilha(file);
  const aba = primeiraAbaComDados(wb);
  const linhas: Livre[] = aba ? XLSX.utils.sheet_to_json(aba, { defval: '' }) : [];

  return linhas.map(linha => {
    const item: Livre = { codigo: null, nome: '', unidade: 'UN', moeda: 'REAL', ativo: true };
    for (const [cabecalho, valor] of Object.entries(linha)) {
      const chave = MAPA_IMPORT[normalizarCabecalho(cabecalho)];
      if (!chave) continue;
      if (chave === 'ativo') item[chave] = parseValorBool(valor);
      else if (['custo_unit', 'ipi_pct', 'st_pct', 'difal_pct', 'imposto_pct', 'markup_pct', 'custo_fixo_pct'].includes(chave)) {
        item[chave] = parseNumero(valor);
      } else if (chave === 'codigo') {
        item.codigo = String(valor ?? '').trim() || null; // '' vira null (índice único não aceita duplicar '')
      } else {
        item[chave] = String(valor ?? '').trim();
      }
    }
    return item;
  }).filter(it => it.nome); // ignora linhas sem nome (obrigatório)
}

// ─── A janela do item (criar e editar) ────────────────────────────────────────
// Campo fica em escopo de MÓDULO de propósito: declarado dentro da janela, cada render criaria um componente novo, o React remontaria os campos e o foco se
// perderia a cada tecla. Não mover isto de volta para dentro do componente.
/** `tam`: quantas colunas o campo ocupa (2, ou 'todas'). `solto` = o conteúdo já traz o próprio rótulo clicável (caixa de marcar). */
const Campo = ({ rotulo, tam, ajuda, solto, children }: { rotulo: string; tam?: 2 | 'todas'; ajuda?: React.ReactNode; solto?: boolean; children: React.ReactNode }) => {
  const Caixa = solto ? 'div' : 'label';
  return (
    <div className="acn-cit-celula" data-tam={tam}>
      <Caixa className="acn-cit-campo"><span className="acn-label acn-cit-lbl">{rotulo}</span>{children}</Caixa>
      {ajuda && <div className="acn-ajuda">{ajuda}</div>}
    </div>
  );
};

function ItemModal({
  item, onSave, onClose, categorias, currentUser, onAplicado,
}: {
  item: Partial<ItemCadastro>; onClose: () => void;
  onSave: (data: Livre) => void;   // livre-ok: o que se grava é montado em tempo de execução
  categorias: string[]; currentUser: UsuarioLogado; onAplicado?: () => void;
}) {
  const [form, setForm] = useState<Livre>({ ...ITEM_VAZIO, ...item });   // livre-ok: formulário mexido campo a campo por chave; número vira texto enquanto se digita
  const [salvando, setSalvando] = useState(false);
  const [alterado, setAlterado] = useState(false);
  // E6 (09/12/2026): depois de aplicar uma nota ao cadastro, o bloco fiscal da ficha lê de novo (a chave muda) e o custo, o IPI, o ST e o NCM da ficha passam a ser os aplicados, sem contar como alteração por salvar
  const [versaoFiscal, setVersaoFiscal] = useState(0);
  const isEdit = !!item?.id;

  const set = (k: string, v: unknown) => { setAlterado(true); setForm((p: Livre) => ({ ...p, [k]: v })); };
  const aoAplicarNota = (depois: Record<string, unknown>) => {
    setForm((p: Livre) => ({
      ...p,
      ...(depois.custo_unit != null ? { custo_unit: depois.custo_unit, ipi_pct: depois.ipi_pct, st_pct: depois.st_pct } : {}),
      ...(depois.ncm != null ? { ncm: depois.ncm } : {}),
    }));
    setVersaoFiscal(v => v + 1);
    onAplicado?.();
  };

  // fechar sem salvar: com alteração pendente, pergunta antes de descartar
  const fechar = async () => {
    if (alterado && !await confirmar('Fechar sem salvar? As alterações deste item serão perdidas.')) return;
    onClose();
  };

  const handleSave = async () => {
    if (!form.nome?.trim()) return;
    // 7.x (22/10/2026): os campos já declaram o limite (mínimo 0, porcentagem até 100, markup até 1000), mas o navegador só o aplica nas setas — digitado, "-5" passava e ia gravado
    // (um custo negativo desce o preço; um IPI negativo desconta do custo). Agora recusa dizendo qual campo.
    const LIMITES = [
      { k: 'custo_unit', r: 'Custo unitário', max: Infinity }, { k: 'custo_embalagem', r: 'Custo da embalagem', max: Infinity },
      { k: 'ipi_pct', r: 'IPI (%)', max: 100 }, { k: 'st_pct', r: 'ST (%)', max: 100 }, { k: 'difal_pct', r: 'DIFAL (%)', max: 100 },
      { k: 'imposto_pct', r: 'Impostos s/Venda (%)', max: 100 }, { k: 'custo_fixo_pct', r: 'Custo Fixo (%)', max: 100 }, { k: 'markup_pct', r: 'Markup sugerido (%)', max: 1000 },
    ];
    const fora = LIMITES.find(l => form[l.k] !== '' && form[l.k] != null && (Number(form[l.k]) < 0 || Number(form[l.k]) > l.max));
    if (fora) { alert(`"${fora.r}" está fora do limite (de 0 a ${fora.max === Infinity ? 'sem teto' : fora.max}). Corrija antes de salvar.`); return; }
    setSalvando(true);
    const payload = {
      codigo:        form.codigo?.trim() || null,
      nome:          form.nome.trim(),
      descricao:     form.descricao?.trim() || null,
      unidade:       form.unidade || 'UN',
      categoria:     form.categoria?.trim() || null,
      ncm:           form.ncm?.trim() || null,
      marca:         form.marca?.trim() || '',
      fornecedor:    form.fornecedor?.trim() || '',
      moeda:         form.moeda || 'REAL',
      // `custo_unit` continua sendo o custo de UMA unidade — é o que toda a
      // conta de preço usa. Quando o item vem em embalagem, ele é derivado.
      compra_multiplo: Math.max(1, Number(form.compra_multiplo) || 1),
      custo_embalagem: Number(form.compra_multiplo) > 1 ? (Number(form.custo_embalagem) || 0) : null,
      custo_unit:    Number(form.compra_multiplo) > 1
        ? (Number(form.custo_embalagem) || 0) / Math.max(1, Number(form.compra_multiplo) || 1)
        : (Number(form.custo_unit) || 0),
      ipi_pct:       Number(form.ipi_pct) || 0,
      st_pct:        Number(form.st_pct) || 0,
      difal_pct:     Number(form.difal_pct) || 0,
      imposto_pct:   Number(form.imposto_pct) || 0,
      markup_pct:    Number(form.markup_pct) || 0,
      custo_fixo_pct: Number(form.custo_fixo_pct) || 0,
      origem_producao: form.origem_producao === 'interna' ? 'interna' : 'externa',
      setor_fabricante: form.origem_producao === 'interna' ? (form.setor_fabricante || null) : null,
      // só o Telecom precisa ser dito; vazio (null) é o Almoxarifado, que é o padrão da venda (SeparacaoEnvio.ts)
      setor_separacao: form.setor_separacao === 'Telecom' ? 'Telecom' : null,
      // o Conjunto Elétrico (gatilho da estrutura) nunca tem serial, mesmo que alguém marque
      tem_serial: !!form.tem_serial && !form.eh_conjunto_instalacao,
      local_estoque: normalizarLocal(form.local_estoque),
      // `estoque_atual` de propósito fora daqui: saldo só muda por contagem,
      // baixa ou entrada, pela função do banco (ver Estoque.tsx). Se saísse
      // neste payload, salvar o cadastro sobrescreveria o saldo real.
      controla_estoque: !!form.controla_estoque,
      estoque_minimo: form.controla_estoque && form.estoque_minimo !== '' && form.estoque_minimo != null
        ? Number(form.estoque_minimo) : null,
      estoque_ideal:  form.controla_estoque && form.estoque_ideal !== '' && form.estoque_ideal != null
        ? Number(form.estoque_ideal) : null,
      // dois estados: peça pronta e peça só cortada e dobrada (28/09/2026).
      // `estoque_inacabado` fica de fora pelo mesmo motivo do saldo: quem mexe
      // nele é o movimento, não o cadastro.
      tem_inacabado: !!form.controla_estoque && !!form.tem_inacabado,
      inacabado_minimo: form.controla_estoque && form.tem_inacabado && form.inacabado_minimo !== '' && form.inacabado_minimo != null
        ? Number(form.inacabado_minimo) : null,
      inacabado_ideal: form.controla_estoque && form.tem_inacabado && form.inacabado_ideal !== '' && form.inacabado_ideal != null
        ? Number(form.inacabado_ideal) : null,
      servico_acabamento: form.tem_inacabado ? (String(form.servico_acabamento || '').trim() || null) : null,
      servico_bruto:      form.tem_inacabado ? (String(form.servico_bruto || '').trim() || null) : null,
      ativo:         form.ativo !== false,
      criado_por:    form.criado_por || currentUser?.email || '',
    };
    await onSave({ id: form.id, ...payload });
    setSalvando(false);
  };

  // Preço de referência — mesma conta da Formação de Preços
  // (FormacaoCalculo.precoUnitario): markup sobre o custo e DIFAL no
  // denominador. Aqui é só uma estimativa: quem manda no preço de cada venda
  // é a formação, onde markup, custo e DIFAL são livres por proposta.
  // comprado em embalagem: o custo que vale para o preço é o da unidade
  const emEmbalagem = Number(form.compra_multiplo) > 1;
  const custoPorUnidade = emEmbalagem
    ? (Number(form.custo_embalagem) || 0) / Math.max(1, Number(form.compra_multiplo) || 1)
    : Number(form.custo_unit) || 0;
  const custoCImp  = custoComImpostos(custoPorUnidade, form.ipi_pct, form.st_pct);
  const precoFinal = precoUnitario(custoCImp, form.markup_pct, form.difal_pct);


  return (
    <JanelaVn className="acn-cit-jan" titulo={isEdit ? 'Editar item' : 'Novo item'} sub={isEdit ? [item?.codigo, item?.nome].filter(Boolean).join(' · ') : 'Cadastro de itens: a base das cotações e das compras'} onFechar={fechar}
      rodape={<>
        <Botao variante="primario" onClick={handleSave} disabled={salvando || !form.nome?.trim()}>{salvando ? 'Salvando...' : isEdit ? 'Salvar Alterações' : 'Cadastrar Item'}</Botao>
        <Botao onClick={fechar}>Cancelar</Botao>
      </>}>

      <ParteVn titulo="Identificação">
        <div className="acn-cit-form">
          {/* Decisão do usuário em 29/09/2026: os itens deixam de vir do ERP e passam a ser criados aqui, com o código gerado pelo sistema (o banco dá o próximo
              número ao gravar). Por isso não se digita código em item novo; item que já existe mantém o dele. */}
          <Campo rotulo="CODITEM">
            {isEdit
              ? <input className="acn-input" value={form.codigo ?? ''} onChange={e => set('codigo', e.target.value)} placeholder="Ex: ELT-001" />
              : <input className="acn-input" value="" disabled placeholder="Gerado ao salvar" title="O sistema dá o próximo código ao salvar o item" />}
          </Campo>
          <Campo rotulo="Nome / Produto *" tam={2}>
            <input className={'acn-input' + (!form.nome ? ' falta' : '')} value={form.nome ?? ''} onChange={e => set('nome', e.target.value)} placeholder="Descrição do item" />
          </Campo>
          <Campo rotulo="Ativo" solto>
            <label className="acn-cit-marca"><input type="checkbox" checked={!!form.ativo} onChange={e => set('ativo', e.target.checked)} />Sim</label>
          </Campo>
          <Campo rotulo="Descrição completa" tam="todas">
            <textarea className="acn-input" rows={2} value={form.descricao ?? ''} onChange={e => set('descricao', e.target.value)} placeholder="Especificações, referências, observações..." />
          </Campo>
          <Campo rotulo="Categoria" tam={2}>
            <select className="acn-input" value={form.categoria ?? ''} onChange={e => set('categoria', e.target.value)}>
              <option value="">— Selecionar —</option>
              {categorias.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </Campo>
          <Campo rotulo="Unidade">
            <select className="acn-input" value={form.unidade ?? ''} onChange={e => set('unidade', e.target.value)}>
              {UNIDADES.map(u => <option key={u} value={u}>{u}</option>)}
            </select>
          </Campo>
          <Campo rotulo="NCM"><input className="acn-input" value={form.ncm ?? ''} onChange={e => set('ncm', e.target.value)} placeholder="0000.00.00" /></Campo>
        </div>
      </ParteVn>

      <ParteVn titulo="Fornecedor e fabricante">
        <div className="acn-cit-form">
          <Campo rotulo="Marca" tam={2}><input className="acn-input" value={form.marca ?? ''} onChange={e => set('marca', e.target.value)} placeholder="Ex: Schneider" /></Campo>
          <Campo rotulo="Fornecedor preferencial" tam={2}><input className="acn-input" value={form.fornecedor ?? ''} onChange={e => set('fornecedor', e.target.value)} placeholder="Ex: Distribuidora ABC" /></Campo>
        </div>
      </ParteVn>

      <ParteVn titulo="Custo e moeda">
        <div className="acn-cit-form">
          <Campo rotulo="Moeda">
            <select className="acn-input" value={form.moeda ?? ''} onChange={e => set('moeda', e.target.value)}>
              {MOEDAS.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </Campo>
          <Campo rotulo={`Custo Unitário (${moedaSimbolo(form.moeda)})`}>
            <CampoMoeda className="acn-input" casas={4} value={form.custo_unit} onChange={reais => set('custo_unit', reais)}
              placeholder="0,00" disabled={emEmbalagem} title={emEmbalagem ? 'Calculado a partir do custo da embalagem' : ''} />
          </Campo>
        </div>
        {/* COMPRADO EM EMBALAGEM, VENDIDO POR UNIDADE (28/09/2026): o caso do rádio. O fornecedor vende o par, a nota vem com o preço do par, mas a fábrica vende a
            unidade. Quem digitava o preço do par no custo unitário fazia a formação calcular o preço de venda em cima do dobro do custo. */}
        <div className="acn-pcp-caixa acn-cit-embal" data-ligado={emEmbalagem || undefined}>
          <label className="acn-cit-marca">
            <input type="checkbox" checked={emEmbalagem}
              onChange={e => {
                const liga = e.target.checked;
                // desligando, o custo por unidade que já vale continua valendo
                set('compra_multiplo', liga ? 2 : 1);
                if (!liga) set('custo_embalagem', null);
                else if (!form.custo_embalagem) set('custo_embalagem', Number(form.custo_unit) * 2 || '');
              }} />
            Este item é comprado em embalagem com mais de uma unidade
          </label>
          <div className="acn-ajuda">
            {emEmbalagem
              ? 'O custo unitário passa a ser calculado: é o custo da embalagem dividido pelas unidades que vêm nela. É esse valor que a Formação de Preços usa.'
              : 'É o caso do rádio, que o fornecedor vende em par. Ligue e informe o preço da embalagem como vem na nota.'}
          </div>
          {emEmbalagem && (
            <div className="acn-cit-form">
              <Campo rotulo="Unidades por embalagem">
                <input className="acn-input" type="number" min={1} step="1" value={form.compra_multiplo ?? 2}
                  onChange={e => set('compra_multiplo', Math.max(1, parseInt(e.target.value, 10) || 1))} />
              </Campo>
              <Campo rotulo={`Custo da embalagem (${moedaSimbolo(form.moeda)})`}>
                <CampoMoeda className="acn-input" casas={4} value={form.custo_embalagem ?? ''} onChange={reais => set('custo_embalagem', reais)} placeholder="como vem na nota" />
              </Campo>
              <Campo rotulo="Custo por unidade" solto>
                <div className="acn-cit-calc">{moedaSimbolo(form.moeda)} {custoPorUnidade.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
              </Campo>
            </div>
          )}
        </div>
      </ParteVn>

      <ParteVn titulo="Estoque">
        {/* endereço de prateleira (14/12/2026): vale com ou sem controle de estoque */}
        <div className="acn-cit-form">
          <Campo rotulo="Local na prateleira" tam={2} ajuda="Aparece na conferência do kit, e a lista de separação sai na ordem do caminho. Vazio = ninguém anotou.">
            <input className="acn-input" value={form.local_estoque || ''} maxLength={TAMANHO_DO_LOCAL} placeholder="ex.: A-03-02" aria-label="Local na prateleira"
              onChange={e => set('local_estoque', e.target.value.toUpperCase())} />
          </Campo>
        </div>
        <CamposEstoqueItem form={form as ItemCadastro} set={set} currentUser={currentUser} />
      </ParteVn>

      <ParteVn titulo="Origem do item">
        <div className="acn-cit-form">
          <Campo rotulo="Como este item chega" tam={2} ajuda={form.origem_producao === 'interna'
            ? (form.setor_fabricante
              ? `Ao liberar o kiting de uma OP com este item, o PCP vê a sugestão de mandar fabricar em ${form.setor_fabricante} — e decide, porque pode já ter no estoque.`
              : 'Escolha o setor: é ele que vai receber a demanda automaticamente.')
            : 'Item comprado: entra no kit pelo estoque ou por pedido de compra.'}>
            <select className="acn-input" value={form.origem_producao || 'externa'}
              onChange={e => { const v = e.target.value; set('origem_producao', v); if (v !== 'interna') set('setor_fabricante', ''); }}>
              <option value="externa">Comprado de fornecedor</option>
              <option value="interna">Fabricado aqui dentro</option>
            </select>
          </Campo>
          {form.origem_producao === 'interna' && (
            <Campo rotulo="Setor que fabrica" tam={2}>
              <select className="acn-input" value={form.setor_fabricante || ''} onChange={e => set('setor_fabricante', e.target.value)}>
                <option value="">— escolha o setor —</option>
                {SETORES_FABRICANTES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </Campo>
          )}
        </div>
      </ParteVn>

      {form.origem_producao === 'interna' && form.setor_fabricante === 'Chicotes' && (
        <ParteVn titulo="Estrutura do chicote"><CamposEstruturaChicote item={form as ItemCadastro} currentUser={currentUser} /></ParteVn>
      )}

      <div className="acn-pcp-duas">
        <ParteVn titulo="Quem separa numa venda de envio">
          <Campo rotulo="Separa, serializa e embala" ajuda={form.setor_separacao === 'Telecom'
            ? 'Numa venda de envio de material, a linha deste item é separada, serializada e embalada pelo Telecom (rádio e acessórios de rádio). O vendedor ainda pode trocar na venda.'
            : 'Padrão: o Almoxarifado separa e embala. Marque Telecom para rádio e acessórios de rádio.'}>
            <select className="acn-input" value={form.setor_separacao || ''} onChange={e => set('setor_separacao', e.target.value)}>
              <option value="">Almoxarifado</option>
              <option value="Telecom">Telecom</option>
            </select>
          </Campo>
        </ParteVn>
        <ParteVn titulo="Número de série">
          <Campo rotulo="Tem número de série" solto ajuda={form.eh_conjunto_instalacao
            ? 'O Conjunto Elétrico nunca tem número de série.'
            : form.tem_serial
              ? 'O Almoxarifado é obrigado a informar o número de série de cada peça separada deste item (ou marcar "sem número" com o motivo). Numa Venda para Envio a lista já vem pronta.'
              : 'Marque nos itens que recebem número de série (controlador, sirene, amplificador...): o Almoxarifado passa a ser obrigado a informá-lo. Frete e serviço não têm.'}>
            <label className="acn-cit-marca">
              <input type="checkbox" checked={!!form.tem_serial && !form.eh_conjunto_instalacao} disabled={!!form.eh_conjunto_instalacao}
                onChange={e => set('tem_serial', e.target.checked)} aria-label="Tem número de série" />Sim
            </label>
          </Campo>
        </ParteVn>
      </div>

      <ParteVn titulo="Impostos e markup (sugestão de partida)">
        <p className="acn-ajuda acn-cit-taxas">
          Estes percentuais são só o ponto de partida do catálogo. O preço de cada venda é fechado na <strong>Formação de Preços</strong>, onde markup, custo e DIFAL são
          livres — global ou item a item — e mexer numa proposta não altera as outras nem este cadastro.
        </p>
        <div className="acn-cit-form">
          {([['ipi_pct', 'IPI (%)'], ['st_pct', 'ST (%)'], ['difal_pct', 'DIFAL (%) — 0 dentro do estado'], ['imposto_pct', 'Impostos s/Venda (%)']] as const).map(([k, r]) => (
            <Campo key={k} rotulo={r}><input className="acn-input" type="number" min={0} max={100} step="0.01" value={form[k] ?? ''} onChange={e => set(k, e.target.value)} /></Campo>
          ))}
          <Campo rotulo="Markup sugerido (%)"><input className="acn-input" type="number" min={0} max={1000} step="1" value={form.markup_pct ?? ''} onChange={e => set('markup_pct', e.target.value)} /></Campo>
          <Campo rotulo="Custo Fixo (%)"><input className="acn-input" type="number" min={0} max={100} step="0.5" value={form.custo_fixo_pct ?? ''} onChange={e => set('custo_fixo_pct', e.target.value)} /></Campo>
          <Campo rotulo="Preço de referência (a formação decide)" tam={2} solto><div className="acn-cit-calc acn-cit-ref">{fmtMoeda(precoFinal, form.moeda)}</div></Campo>
        </div>
      </ParteVn>

      {/* Dados fiscais (26/11/2026, preparação do módulo fiscal): peça própria, grava em fiscal_itens com o botão dela; só no item já salvo. O NCM e o IPI vêm dos campos acima */}
      <FiscalItemCampos key={versaoFiscal} itemId={item.id ?? null} ncm={form.ncm} ipiPct={form.ipi_pct} currentUser={currentUser} podeEditar={podeEditarCadastroFiscal(currentUser)} />
      {/* Custo pelas notas de entrada (09/12/2026, E5): só consulta, lê sozinha e só aparece para quem é do Fiscal, Financeiro ou Compras e vê valores. Compara com o custo da unidade que vale para o preço */}
      <CustoDasEntradasDoItem itemId={item.id ?? null} custoUnit={custoPorUnidade} ipiPct={form.ipi_pct} stPct={form.st_pct} moeda={form.moeda} ncm={form.ncm}
        currentUser={currentUser} aoAplicar={aoAplicarNota}
        bloqueio={alterado ? 'A ficha tem alteração por salvar: salve ou descarte antes de aplicar uma nota ao cadastro (o que fosse aplicado agora seria desfeito ao salvar).' : ''} />
    </JanelaVn>
  );
}

// ─── A página da lista (50 itens por vez, na Lista e na Tabela) ───────────────
function Paginas({ pagina, paginas, total, onIr }: { pagina: number; paginas: number; total: number; onIr: (p: number) => void }) {
  if (paginas <= 1) return null;
  const numeros = Array.from({ length: Math.min(paginas, 7) }, (_, i) => (paginas <= 7 ? i : Math.max(0, Math.min(paginas - 7, pagina - 3)) + i));
  return (
    <nav className="acn-cit-pags" aria-label="Páginas" data-acn-nao-suja="">
      <span className="acn-ajuda">{pagina * POR_PAG + 1}–{Math.min((pagina + 1) * POR_PAG, total)} de {total}</span>
      <Botao pequeno variante="discreto" icone={mdiPageFirst} aria-label="Primeira página" title="Primeira página" onClick={() => onIr(0)} disabled={pagina === 0} />
      <Botao pequeno variante="discreto" icone={mdiChevronLeft} aria-label="Página anterior" title="Página anterior" onClick={() => onIr(pagina - 1)} disabled={pagina === 0} />
      {numeros.map(p => <Botao key={p} pequeno className="acn-cit-num" variante={p === pagina ? 'primario' : 'discreto'} aria-current={p === pagina ? 'page' : undefined} aria-label={`Página ${p + 1}`} onClick={() => onIr(p)}>{p + 1}</Botao>)}
      <Botao pequeno variante="discreto" icone={mdiChevronRight} aria-label="Próxima página" title="Próxima página" onClick={() => onIr(pagina + 1)} disabled={pagina >= paginas - 1} />
      <Botao pequeno variante="discreto" icone={mdiPageLast} aria-label="Última página" title="Última página" onClick={() => onIr(paginas - 1)} disabled={pagina >= paginas - 1} />
    </nav>
  );
}

// ─── O item ao lado da Lista, só para ler ─────────────────────────────────────
const qtd = (v: unknown) => (v == null || v === '' ? '—' : Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 3 }));
const custoNaTela = (it: ItemCadastro) => (it._valoresIlegiveis ? 'não lido' : fmtMoeda(it.custo_unit, it.moeda || 'REAL'));
const markupNaTela = (it: ItemCadastro) => (it._valoresIlegiveis ? 'não lido' : fmtPct(it.markup_pct));

function SelosDoItem({ it }: { it: ItemCadastro }) {
  return <>
    {it.tem_serial && !it.eh_conjunto_instalacao && <SeloVn tom="info" icone={mdiBarcode} title="Numa Venda para Envio, entra sozinho na lista de seriais do Almoxarifado">Tem serial</SeloVn>}
    {it.setor_separacao === 'Telecom' && <SeloVn tom="info" icone={mdiRadioHandheld} title="Numa venda de envio, quem separa e embala este item é o Telecom">Telecom separa</SeloVn>}
  </>;
}

function FichaDoItem({ it }: { it: ItemCadastro }) {
  const linhas = (l: [string, React.ReactNode][]) => <div className="acn-pcp-caixa">{l.map(([nome, valor]) => <LinhaVn key={nome} nome={nome}>{valor || '—'}</LinhaVn>)}</div>;
  const embalagem = Number(it.compra_multiplo) > 1;
  const interna = it.origem_producao === 'interna';
  return (
    <>
      <DadosVn dados={[
        { rotulo: 'Custo unitário', valor: custoNaTela(it) }, { rotulo: 'Markup sugerido', valor: markupNaTela(it) }, { rotulo: 'Unidade', valor: it.unidade || '—' },
        { rotulo: 'Saldo em estoque', valor: it.controla_estoque ? `${qtd(it.estoque_atual)} ${it.unidade || 'UN'}` : 'sem controle' },
      ]} />
      {it.descricao && <ParteVn titulo="Descrição"><div className="acn-pcp-caixa acn-cit-texto">{it.descricao}</div></ParteVn>}
      <div className="acn-pcp-duas">
        <ParteVn titulo="Identificação">{linhas([['Categoria', it.categoria], ['NCM', it.ncm], ['Marca', it.marca], ['Fornecedor preferencial', it.fornecedor]])}</ParteVn>
        <ParteVn titulo="Custo e impostos">{linhas([
          ['Moeda', it.moeda],
          ...(embalagem ? [['Comprado em embalagem', `${it.compra_multiplo} por embalagem${it._valoresIlegiveis ? '' : ` · ${fmtMoeda(Number(it.custo_embalagem), it.moeda || 'REAL')}`}`]] as [string, React.ReactNode][] : []),
          ['IPI', fmtPct(it.ipi_pct)], ['ST', fmtPct(it.st_pct)], ['DIFAL', fmtPct(it.difal_pct)], ['Impostos sobre a venda', fmtPct(it.imposto_pct)], ['Custo fixo', it._valoresIlegiveis ? 'não lido' : fmtPct(it.custo_fixo_pct)],
        ])}</ParteVn>
        <ParteVn titulo="Origem e separação">{linhas([
          ['Como chega', interna ? `Fabricado aqui${it.setor_fabricante ? ` · ${it.setor_fabricante}` : ''}` : 'Comprado de fornecedor'],
          ['Quem separa numa venda de envio', it.setor_separacao === 'Telecom' ? 'Telecom' : 'Almoxarifado'],
          ['Número de série', it.tem_serial && !it.eh_conjunto_instalacao ? 'Sim' : 'Não'],
        ])}</ParteVn>
        <ParteVn titulo="Estoque">{linhas([
          ['Local na prateleira', it.local_estoque], ['Controle de estoque', it.controla_estoque ? 'Ligado' : 'Desligado'],
          ...(it.controla_estoque ? [['Mínimo', qtd(it.estoque_minimo)], ['Ideal', qtd(it.estoque_ideal)]] as [string, React.ReactNode][] : []),
          ...(it.controla_estoque && it.tem_inacabado ? [['Sem acabamento', `${qtd(it.estoque_inacabado)} (mínimo ${qtd(it.inacabado_minimo)}, ideal ${qtd(it.inacabado_ideal)})`]] as [string, React.ReactNode][] : []),
        ])}</ParteVn>
      </div>
    </>
  );
}

// as colunas que ordenam: na Tabela pelo título, na Lista pelo seletor
const ORDENS = [
  { col: 'codigo', rotulo: 'Código' }, { col: 'nome', rotulo: 'Nome / Produto' }, { col: 'categoria', rotulo: 'Categoria' }, { col: 'marca', rotulo: 'Marca' },
  { col: 'fornecedor', rotulo: 'Fornecedor' }, { col: 'custo_unit', rotulo: 'Custo Unit.' },
];

// ─── Componente principal ─────────────────────────────────────────────────────
export default function CadastroItensTab({ currentUser }: { currentUser: UsuarioLogado }) {
  const [itens, setItens]           = useState<ItemCadastro[]>([]);
  const [loading, setLoading]       = useState(true);
  const [busca, setBusca]           = useState('');
  const [filtCat, setFiltCat]       = useState('');
  const [filtAtivo, setFiltAtivo]   = useState<'todos' | 'ativo' | 'inativo'>('ativo');
  const [modal, setModal]           = useState<Partial<ItemCadastro> | null>(null); // null | {} (novo) | item
  const [deletando, setDeletando]   = useState<string | null>(null);
  const [categorias, setCategorias] = useState<string[]>([...CATEGORIAS_DEFAULT]);
  const [ordenar, setOrdenar]       = useState<{ col: string; dir: 'asc' | 'desc' }>({ col: 'nome', dir: 'asc' });
  const [pagina, setPagina]         = useState(0);
  const [importando, setImportando] = useState(false);
  const [resultadoImport, setResultadoImport] = useState<{ novos: number; atualizados: number; ignorados: number; mantidosInativos?: number; conjuntosInativos?: number; erro?: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // 7.x do Cadastro de itens (22/10/2026): leitura recusada não pode virar "Nenhum item cadastrado" (a pessoa cadastraria de novo o que já existe): fica a faixa de erro e a última lista lida
  const [erroLeitura, setErroLeitura] = useState('');

  const [ver, trocaDeVisao] = useListaOuTabela('cadastro_itens');
  const [escolhido, setEscolhido] = useState<string | null>(null);

  // ── Carregar itens ──────────────────────────────────────────────────────────
  const carregar = useCallback(async () => {
    setLoading(true);
    // Supabase limita a 1000 linhas por requisição — pagina até esgotar (necessário desde a importação em massa que passou de 4.000 itens).
    // 7.x (22/10/2026): a ordem leva o `id` como desempate — ordenando por marca, categoria ou fornecedor (milhares de linhas iguais) um item podia aparecer em
    // dois blocos de 1.000 ou em nenhum — e a leitura recusada deixou de valer como "acabou a lista".
    let lista: ItemCadastro[];
    try {
      lista = await lerPaginado<ItemCadastro>(() => supabase.from('cadastro_itens').select('*')
        .order(ordenar.col, { ascending: ordenar.dir === 'asc' }).order('id'));
    // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
    } catch (e: any) {
      setErroLeitura(e?.message || 'sem resposta');
      setLoading(false);
      return;
    }
    // custo, custo da embalagem, custo fixo e markup moram em `cadastro_itens_valores` (V1 do "ver valores no banco", 24/11/2026)
    const comValores = await anexarValoresAosItens(lista, true);
    lista = comValores.erro ? lista.map((i) => ({ ...i, _valoresIlegiveis: true })) : comValores.itens;
    setErroLeitura(comValores.erro ? 'Os custos e markups não puderam ser lidos (' + comValores.erro + '); a lista está sem eles e o custo dos itens não será alterado ao salvar.' : '');
    setItens(lista);

    // Extrair categorias únicas (merge com default)
    const cats = [...new Set([
      ...CATEGORIAS_DEFAULT,
      ...lista.map((i) => i.categoria).filter((c): c is string => !!c),
    ])].sort();
    setCategorias(cats);
    setLoading(false);
  }, [ordenar]);

  useEffect(() => { carregar(); }, [carregar]);

  // ── Filtros aplicados ───────────────────────────────────────────────────────
  const filtrados = itens.filter(it => {
    if (filtAtivo === 'ativo'   && !it.ativo) return false;
    if (filtAtivo === 'inativo' &&  it.ativo) return false;
    if (filtCat && it.categoria !== filtCat) return false;
    if (busca.trim()) return combinaBusca([it.nome, it.codigo, it.marca, it.fornecedor, it.ncm], busca);
    return true;
  });

  const total = filtrados.length;
  const paginas = Math.ceil(total / POR_PAG);
  const aPagina = Math.min(pagina, Math.max(0, paginas - 1));   // desativar ou excluir o último item da última página não pode deixar a tela numa página que não existe mais
  const visiveis = filtrados.slice(aPagina * POR_PAG, (aPagina + 1) * POR_PAG);

  // ── CRUD ────────────────────────────────────────────────────────────────────
  // O banco recusa com mensagem clara o que fere as regras do catálogo (um Conjunto Elétrico só, o 1687; ver a migração
  // catalogo_codigo_automatico_e_conjunto_eletrico_unico). Antes o resultado da gravação nem era lido: a recusa passava
  // calada e a janela fechava como se tivesse salvo.
  // 03/12/2026: só o Admin cadastra e altera item (a tela esconde os botões; as funções abaixo também recusam, para um atalho esquecido não furar a regra)
  const podeCadastrar = podeCadastrarItens(currentUser);
  const salvarItem = async (data: Livre) => {
    if (!podeCadastrar) { alert('Por enquanto só o Admin cadastra e altera itens. Peça o cadastro ao Admin.'); return; }
    let error: Livre | null = null;
    let codigoNovo = '';
    const { resto, valores } = separarValores<ItemNovo>(data);
    if (data.id) {
      const { id, ...payload } = resto;
      ({ error } = await supabase.from('cadastro_itens').update(payload).eq('id', id!));
      // com a leitura dos valores recusada a janela abriu com zeros: gravar por cima apagaria o custo de verdade
      if (!error && !itens.find((i) => i.id === id)?._valoresIlegiveis) {
        const gv = await gravarValoresDoItem(id!, valores);
        if (gv.erro) error = { message: 'os dados do item foram salvos, mas o custo e o markup não (' + gv.erro + ')' };
      }
    } else {
      const r = await supabase.from('cadastro_itens').insert([{ ...resto, criado_por: currentUser?.email }]).select('id,codigo').maybeSingle();
      error = r.error; codigoNovo = r.data?.codigo || '';
      if (!error && r.data?.id) {
        const gv = await gravarValoresDoItem(r.data.id, valores);
        if (gv.erro) error = { message: 'o item foi criado, mas o custo e o markup não puderam ser gravados (' + gv.erro + '). Abra o item e informe o custo' };
      }
    }
    if (error) { alert('Não foi possível salvar o item: ' + error.message); return; }
    if (codigoNovo) alert(`Item cadastrado com o código ${codigoNovo}.`);
    setModal(null);
    await carregar();
  };

  const toggleAtivo = async (item: ItemCadastro) => {
    if (!podeCadastrar) return;
    const { error } = await supabase.from('cadastro_itens').update({ ativo: !item.ativo }).eq('id', item.id);
    if (error) { alert('Não foi possível alterar o item: ' + error.message); return; }
    setItens(prev => prev.map(i => i.id === item.id ? { ...i, ativo: !i.ativo } : i));
  };

  const excluirItem = async (id: string) => {
    if (!podeCadastrar) return;
    if (!await confirmar('Excluir este item permanentemente?')) return;
    setDeletando(id);
    const { error } = await supabase.from('cadastro_itens').delete().eq('id', id);
    setDeletando(null);
    if (error) { alert('Não foi possível excluir o item: ' + error.message); return; }
    setEscolhido(e => (e === id ? null : e));
    setItens(prev => prev.filter(i => i.id !== id));
  };

  // ── Import/Export ──────────────────────────────────────────────────────────
  const handleExportar = () => {
    const nomeArquivo = `cadastro_itens_${hojeISO()}.xlsx`;
    exportarItens(filtrados, nomeArquivo);
  };

  const handleBaixarModelo = () => {
    exportarItens([], 'modelo_cadastro_itens.xlsx');
  };

  const handleArquivoSelecionado = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!podeCadastrar) return;
    const file = e.target.files?.[0];
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (!file) return;

    setImportando(true);
    setResultadoImport(null);
    let atualizados = 0, novos = 0;   // fora do try: se a importação parar no meio, a mensagem diz o que já estava gravado
    try {
      const linhas = await lerArquivoItens(file);
      if (linhas.length === 0) {
        setResultadoImport({ novos: 0, atualizados: 0, ignorados: 0, erro: 'Nenhuma linha válida encontrada (verifique se a coluna "Nome" está preenchida).' });
        return;
      }

      const comCodigo = linhas.filter(l => l.codigo);
      const semCodigo = linhas.filter(l => !l.codigo);
      const TAM_LOTE = 500;

      // Itens com código: upsert (atualiza se já existir, cria se não existir)
      let mantidosInativos = 0, conjuntosInativos = 0;
      for (let i = 0; i < comCodigo.length; i += TAM_LOTE) {
        const codigosLote = comCodigo.slice(i, i + TAM_LOTE).map(it => it.codigo);
        // 7.x (22/10/2026): estas duas conferências recusadas valiam como "nenhum existe" e "nenhum foi unificado" — o item que já existia era contado como novo, o "Conjunto Elétrico PV …"
        // que já estava no catálogo ativo entrava INATIVO e o item unificado voltava ativo. Agora a importação PARA antes de gravar o bloco e diz por quê.
        const { data: existentes, error: erroExistentes } = await supabase
          .from('cadastro_itens').select('codigo').in('codigo', codigosLote);
        if (erroExistentes) throw new Error(`Não foi possível conferir quais itens já estão cadastrados (${erroExistentes.message}); a importação parou antes de gravar este bloco.`);
        const codigosExistentes = new Set((existentes || []).map((e) => e.codigo));
        // Unificação de itens repetidos (pedido do usuário em 29/09/2026): o item unificado fica inativo e a
        // planilha do ERP, que traz "Ativo = Sim", não pode reativá-lo — senão o repetido volta a cada importação.
        const { data: unificados, error: erroUnificados } = await supabase
          .from('itens_unificacoes').select('codigo_duplicado').in('codigo_duplicado', codigosLote);
        if (erroUnificados) throw new Error(`Não foi possível conferir os itens já unificados (${erroUnificados.message}); a importação parou antes de gravar este bloco, para não reativar item repetido.`);
        const jaUnificados = new Set((unificados || []).map((u) => u.codigo_duplicado));
        const lote = comCodigo.slice(i, i + TAM_LOTE).map((it): Livre => {
          const base = { ...it, criado_por: currentUser?.email || '' };
          if (jaUnificados.has(it.codigo)) { mantidosInativos++; return { ...base, ativo: false }; }
          // O ERP cria um "CONJUNTO ELETRICO PV ..." novo a cada pedido. O gatilho do Conjunto Elétrico é UM item só
          // (o de código 1687, decisão do usuário em 29/09/2026): os novos entram inativos, sem sujar o catálogo.
          if (!codigosExistentes.has(it.codigo) && CONJUNTO_POR_PEDIDO.test(it.nome || '')) { conjuntosInativos++; return { ...base, ativo: false }; }
          return base;
        });
        const { error } = await supabase.from('cadastro_itens').upsert(lote.map((l) => separarValores<ItemNovo>(l).resto), { onConflict: 'codigo' });
        if (error) throw error;
        const gv = await gravarValoresPorCodigo(lote);
        if (gv.erro) throw new Error('Os itens deste bloco foram gravados, mas os custos e markups não (' + gv.erro + ').');
        lote.forEach(it => codigosExistentes.has(it.codigo) ? atualizados++ : novos++);
      }

      // Itens sem código: sempre insert (não há como identificar duplicata)
      for (let i = 0; i < semCodigo.length; i += TAM_LOTE) {
        const lote = semCodigo.slice(i, i + TAM_LOTE).map(it => ({ ...it, criado_por: currentUser?.email || '' }));
        const sep = lote.map((l) => separarValores<ItemNovo>(l));
        const { data: criados, error } = await supabase.from('cadastro_itens').insert(sep.map((s) => s.resto)).select('id');
        if (error) throw error;
        novos += lote.length;
        // os itens sem código voltam na ordem em que foram enviados
        for (let k = 0; k < sep.length; k++) {
          if (!criados?.[k]?.id) continue;
          const gv = await gravarValoresDoItem(criados[k].id, sep[k].valores);
          if (gv.erro) throw new Error('Os itens deste bloco foram criados, mas os custos e markups não (' + gv.erro + ').');
        }
      }

      setResultadoImport({ novos, atualizados, ignorados: 0, mantidosInativos, conjuntosInativos });
      await carregar();
    // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
    } catch (err: any) {
      // 7.x: o erro vinha sem dizer que os blocos anteriores JÁ estavam gravados (e o resumo mostrava 0 novos, 0 atualizados)
      const jaGravado = novos + atualizados > 0
        ? ` Antes de parar já estavam gravados ${novos} novo(s) e ${atualizados} atualizado(s); confira a lista antes de importar de novo.`
        : ' Nada foi gravado.';
      setResultadoImport({ novos, atualizados, ignorados: 0, erro: (err?.message || 'Erro ao importar arquivo.') + jaGravado });
    } finally {
      setImportando(false);
    }
  };

  // ── Ordenação ───────────────────────────────────────────────────────────────
  const sortBy = (col: string) => {
    setOrdenar(prev => ({
      col,
      dir: prev.col === col && prev.dir === 'asc' ? 'desc' : 'asc',
    }));
    setPagina(0);
  };

  // Função de render (não componente): declarada aqui dentro, viraria um tipo novo a cada render e o React remontaria o título em vez de atualizá-lo.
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

  // ── Números ─────────────────────────────────────────────────────────────────
  const ativos = itens.filter(i => i.ativo).length;
  const totalDeCategorias = new Set(itens.filter(i => i.categoria).map(i => i.categoria)).size;
  const conta = (n: number) => (itens.length ? n : undefined);

  // relendo: a lista de antes fica à vista, mas não se mexe nela (editar o que está na tela gravaria por cima do que mudou)
  const vazio = visiveis.length > 0 ? null
    : loading ? 'Carregando itens...'
      : erroLeitura && itens.length === 0 ? 'Os itens não foram lidos.'   // 7.x: com a leitura recusada e nenhuma lista anterior, não se diz "Nenhum item cadastrado" (a faixa explica)
        : itens.length === 0 ? 'Nenhum item cadastrado. Clique em "Novo Item" para começar.' : 'Nenhum item encontrado para os filtros aplicados.';

  const sumiu = (id: string | null) => id !== null && !loading && !erroLeitura && !itens.some(i => i.id === id);   // outra pessoa o excluiu
  const detalhe = (daLista: ItemCadastro) => {
    if (sumiu(daLista.id)) return <Faixa tom="erro">O item "{daLista.nome}" não está mais no cadastro: foi excluído por outra pessoa.</Faixa>;
    const it = itens.find(i => i.id === daLista.id) ?? daLista;   // o item de agora, mesmo que o filtro ou a página o esconda
    return (
      <div className="acn-cit-ficha" data-teste="detalhe-do-item">
        <TituloVn selos={<>{it.ativo ? <SeloVn tom="bom">Ativo</SeloVn> : <SeloVn icone={mdiCancel}>Inativo</SeloVn>}<SelosDoItem it={it} /></>}
          sub={[it.codigo ? `Código ${it.codigo}` : 'Sem código', it.categoria].filter(Boolean).join(' · ')}>{it.nome}</TituloVn>
        {podeCadastrar && (
          <AcoesVn fim={<>
            <Botao disabled={loading} title={it.ativo ? 'Desativar item' : 'Reativar item'} onClick={() => toggleAtivo(it)}>{it.ativo ? 'Desativar' : 'Reativar'}</Botao>
            <Botao variante="perigo-sec" icone={mdiDeleteOutline} disabled={loading || deletando === it.id} onClick={() => excluirItem(it.id)}>Excluir</Botao>
          </>}>
            <Botao variante="primario" icone={mdiPencilOutline} disabled={loading} onClick={() => setModal(it)}>Editar</Botao>
          </AcoesVn>
        )}
        <FichaDoItem it={it} />
      </div>
    );
  };
  const paginacao = <Paginas pagina={aPagina} paginas={paginas} total={total} onIr={setPagina} />;

  return (
    <>
      <TelaVn className="acn-cad acn-cit-vn" rola={ver === 'tabela'} barra={<>
        <div className="acn-pcp-topo" data-aberta={ver === 'lista' && escolhido ? '' : undefined}>
          <BarraVn direita={<div className="acn-cit-acoes">
            {trocaDeVisao}
            <input ref={fileInputRef} type="file" accept={EXT_PLANILHAS_IMPORTACAO} onChange={handleArquivoSelecionado} hidden />
            <Botao variante="discreto" icone={mdiFileDownloadOutline} onClick={handleBaixarModelo} title="Baixar planilha modelo com as colunas esperadas na importação">Baixar modelo</Botao>
            {podeCadastrar && (
              <Botao icone={mdiTrayArrowUp} onClick={() => fileInputRef.current?.click()} disabled={importando}
                title="Importar itens de planilha (Excel .xlsx/.xlsm/.xlsb/.xls, LibreOffice .ods, Numbers, CSV...)">{importando ? 'Importando...' : 'Importar'}</Botao>
            )}
            <Botao icone={mdiTrayArrowDown} onClick={handleExportar} title="Exportar itens filtrados para Excel (.xlsx)">Exportar ({filtrados.length})</Botao>
            {podeCadastrar && <Botao variante="primario" icone={mdiPlus} onClick={() => setModal({})}>Novo Item</Botao>}
          </div>}>
            <BuscaVn valor={busca} onChange={v => { setBusca(v); setPagina(0); }} dica="Buscar por nome, código, marca, fornecedor, NCM..." />
            <select className="acn-input" aria-label="Categoria" value={filtCat} onChange={e => { setFiltCat(e.target.value); setPagina(0); }}>
              <option value="">Todas as categorias{itens.length ? ` (${totalDeCategorias})` : ''}</option>
              {categorias.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <Chips rotulo="Situação" ativo={filtAtivo} onChange={v => { setFiltAtivo(v as typeof filtAtivo); setPagina(0); }} itens={[
              { id: 'todos', rotulo: 'Todos', contagem: conta(itens.length) }, { id: 'ativo', rotulo: 'Ativos', contagem: conta(ativos) }, { id: 'inativo', rotulo: 'Inativos', contagem: conta(itens.length - ativos) },
            ]} />
            {ver === 'lista' && (
              <select className="acn-input" aria-label="Ordem da lista" value={`${ordenar.col}:${ordenar.dir}`} disabled={loading}
                onChange={e => { const [col, dir] = e.target.value.split(':'); setOrdenar({ col, dir: dir as 'asc' | 'desc' }); setPagina(0); }}>
                {ORDENS.flatMap(o => [<option key={o.col} value={`${o.col}:asc`}>Ordem: {o.rotulo}</option>, <option key={o.col + 'd'} value={`${o.col}:desc`}>Ordem: {o.rotulo}, ao contrário</option>])}
              </select>
            )}
            {(busca || filtCat || filtAtivo !== 'ativo') && (
              <Botao variante="discreto" icone={mdiClose} onClick={() => { setBusca(''); setFiltCat(''); setFiltAtivo('ativo'); setPagina(0); }}>Limpar</Botao>
            )}
            <span className="acn-ajuda" role="status">{loading && itens.length > 0 ? 'Atualizando…' : `${total} ${total !== 1 ? 'itens' : 'item'}`}</span>
          </BarraVn>
        </div>
        <div className="acn-pcp-faixas acn-cad-faixas acn-cit-faixa">
          {/* 03/12/2026: o cadastro de item é só do Admin por enquanto (até deixarmos o Focco); os outros perfis consultam */}
          {!podeCadastrar && <Faixa tom="info">Por enquanto só o Admin cadastra e altera itens (até deixarmos o Focco). Você pode consultar. Faltou um item? Peça o cadastro ao Admin.</Faixa>}
          {/* leitura recusada (7.x): a lista abaixo é a última que deu certo */}
          {erroLeitura && (
            <Faixa tom="erro" acao={<Botao pequeno onClick={() => carregar()}>Tentar de novo</Botao>}>
              Não foi possível ler o Cadastro de itens ({erroLeitura}). Isso não quer dizer que não haja item cadastrado{itens.length ? '; a lista abaixo é a da última leitura que deu certo' : ''}.
            </Faixa>
          )}
          {resultadoImport && (
            <Faixa tom={resultadoImport.erro ? 'erro' : 'ok'} acao={<Botao pequeno onClick={() => setResultadoImport(null)}>Fechar aviso</Botao>}>
              {resultadoImport.erro
                || `Importação concluída — ${resultadoImport.novos} novo(s), ${resultadoImport.atualizados} atualizado(s).`
                  + (resultadoImport.conjuntosInativos ? ` ${resultadoImport.conjuntosInativos} "Conjunto Elétrico PV …" entraram inativos (o Conjunto Elétrico é um item só).` : '')
                  + (resultadoImport.mantidosInativos ? ` ${resultadoImport.mantidosInativos} item(ns) já unificado(s) continuaram inativos.` : '')}
            </Faixa>
          )}
        </div>
      </>}>
        {ver === 'lista' ? (
          <ListaDetalhe<ItemCadastro> itens={visiveis} chave={i => i.id} escolhido={escolhido} onEscolher={setEscolhido} rotulo="lista de itens"
            ferramentas={paginas > 1 ? paginacao : undefined} aviso={vazio ? <div className="acn-empty">{vazio}</div> : undefined} detalhe={detalhe}
            avisoFora={loading || erroLeitura || sumiu(escolhido) ? null : <>Este item não aparece na lista ao lado: está em outra página ou o filtro o esconde.</>}
            semEscolha="Escolha um item da lista para ver custo, impostos, origem e estoque."
            linha={i => <ItemVn codigo={i.codigo || 'sem código'} selo={i.ativo ? undefined : <SeloVn icone={mdiCancel}>Inativo</SeloVn>} titulo={i.nome}
              sub={[i.categoria, i.marca, i.fornecedor, `${custoNaTela(i)} / ${i.unidade || 'UN'}`].filter(Boolean).join(' · ')} />} />
        ) : loading || vazio ? <div className="acn-empty">{vazio ?? 'Carregando itens...'}</div> : (
          <>
            <div className="acn-rolagem">
              <table className="acn-tabela acn-densa acn-cit-tabela">
                <thead>
                  <tr>
                    {cabecalho('codigo')}{cabecalho('nome')}{cabecalho('categoria')}{cabecalho('marca')}{cabecalho('fornecedor')}
                    <th>Un.</th><th>Moeda</th>{cabecalho('custo_unit', 'num')}<th className="num">IPI%</th><th className="num">ST%</th><th className="num">Markup%</th><th>NCM</th><th>Ativo</th><th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {visiveis.map(it => (
                    <tr key={it.id} data-inativo={it.ativo ? undefined : ''}>
                      <td className="acn-cit-cod">{it.codigo || '—'}</td>
                      <td className="acn-cit-nome"><b>{it.nome}</b>{it.descricao && <small>{it.descricao}</small>}</td>
                      <td>{it.categoria || '—'}<div className="acn-cit-selos"><SelosDoItem it={it} /></div></td>
                      <td>{it.marca || '—'}</td>
                      <td>{it.fornecedor || '—'}</td>
                      <td>{it.unidade}</td>
                      <td>{it.moeda !== 'REAL' ? <b>{it.moeda}</b> : it.moeda}</td>
                      <td className="num"><b>{custoNaTela(it)}</b></td>
                      <td className="num">{fmtPct(it.ipi_pct)}</td>
                      <td className="num">{fmtPct(it.st_pct)}</td>
                      <td className="num">{markupNaTela(it)}</td>
                      <td>{it.ncm || '—'}</td>
                      <td>
                        {podeCadastrar
                          ? <Botao pequeno variante="discreto" className="acn-cit-tog" icone={it.ativo ? mdiCheck : mdiCancel} onClick={() => toggleAtivo(it)} title={it.ativo ? 'Desativar item' : 'Reativar item'}>{it.ativo ? 'Ativo' : 'Inativo'}</Botao>
                          : it.ativo ? <SeloVn tom="bom">Ativo</SeloVn> : <SeloVn icone={mdiCancel}>Inativo</SeloVn>}
                      </td>
                      <td>
                        {podeCadastrar ? (
                          <div className="acn-acoes-linha">
                            <Botao pequeno variante="discreto" className="acn-cit-ed" icone={mdiPencilOutline} onClick={() => setModal(it)} title="Editar" aria-label={`Editar ${it.nome}`} />
                            <Botao pequeno variante="discreto" className="acn-cit-ex" icone={mdiDeleteOutline} onClick={() => excluirItem(it.id)} disabled={deletando === it.id} title="Excluir" aria-label={`Excluir ${it.nome}`} />
                          </div>
                        ) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {paginacao}
          </>
        )}
      </TelaVn>

      {modal !== null && (
        <ItemModal item={modal} onSave={salvarItem} onClose={() => setModal(null)} categorias={categorias} currentUser={currentUser} onAplicado={carregar} />
      )}
    </>
  );
}
