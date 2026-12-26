// ─────────────────────────────────────────────────────────────────────────────
// ConciliacaoBancaria — extrato do banco x o que o sistema registrou
//
// Importa o extrato (OFX, o arquivo que todo banco exporta, ou CSV/planilha) e
// cada lançamento é conciliado com o que o sistema já tem:
//   • entradas → contas a receber (26/12/2026: confirmar registra o recebimento) e OPs faturadas
//   • saídas   → contas a pagar (26/12/2026: confirmar dá a baixa), faturamento de compras (NF do fornecedor), pedidos de compra
//                e despesas avulsas por centro de custo
// O sistema sugere pelo valor e pela data; o que não tiver par vira
// classificação por centro de custo, ou é ignorado (tarifa, transferência
// entre contas...). Importar o mesmo extrato de novo não duplica nada: cada
// lançamento tem uma chave (FITID do OFX, ou data+valor+descrição no CSV).
// ─────────────────────────────────────────────────────────────────────────────
import { lerTudo } from './LerPaginado';
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { bancoFinanceiro as supabase } from './banco';
import { anexarValoresDasOps } from './OpValores';
import { anexarValoresDosPedidos } from './PedidoValores';
import { anexarValoresDoFaturamento } from './FreteValores';
import { CentroCustoSelect, fetchCentrosCusto } from './CentroCustoShared';
import { combinaBusca } from './SearchUtils';
import { confirmar } from './Feedback';
import { diaISO, Faixa, Botao, Selo } from './Interface';
import { marcarDetalheGravado, podeSairDoDetalhe } from './JanelaFecharFora';
import { AcoesVn, BarraVn, BuscaVn, DadosVn, ParteVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import type { GrupoVn } from './VisualNovoRegras';
import { useListaOuTabela } from './VisualNovoUso';
import { AbaFis, JanelaFis, SobreFis } from './FiscalPecasVn';
import './contasapagar.css';
import './visual-novo-financeiro.css';
import { lerEntregasDosPedidos, entregasDoPedido } from './ComprasEntregas';
import Icone from './Icone';
import { mdiBankOutline, mdiTrayArrowDown, mdiTagOutline } from '@mdi/js';
import type { Database } from './banco/tipos.financeiro';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';
import { OPCOES_DO_FILTRO_DE_EMPRESA, TODAS_AS_EMPRESAS, filtroDeEmpresaValido, passaNoFiltroDeEmpresa } from './Empresas';
import type { FiltroDeEmpresa } from './Empresas';
import { contaDoArquivo, contasParaImportar, rotuloDaConta } from './ContasBancarias';
import type { ContaBancaria } from './ContasBancarias';
import { lerContasBancarias } from './ContasBancariasDados';
import { ModalContasBancarias } from './ContasBancariasTela';
import { lerTitulosDoBanco } from './ContasAPagarDados';
import { lerReceberDoBanco } from './ContasAReceberDados';
import type { PoderNasContas } from './ContasAPagar';
import { SEM_AJUSTE, ajusteDePartida, candidatosDoReceber, candidatosDosTitulos, erroDoAjuste, motivoQueNaoBaixa, sugerirDoFinanceiro } from './ConciliacaoTitulos';
import type { Ajuste, CandidatoDoFinanceiro, ModoDoQueFalta, Sugestao } from './ConciliacaoTitulos';
import { explicarErroDoBanco } from './ErroDoBanco';
import CampoMoeda from './CampoMoeda';

// Etapa 12e3 (04/10/2026): a parte visual desta tela passou para as peças do design system (Botao, Selo, Faixa e as
// classes acn-kpi / acn-filtros / acn-tabela / acn-quadro), no lugar do estilo pintado à mão em cada elemento. Só aparência:
// os cliques, as gravações, as leituras, os textos e as regras são os de antes.

// 26/12/2026 (visual novo, etapa 20): Lista (o lançamento com o que conciliar ao lado) ou Tabela, como era. As leituras, as gravações e as regras são as de antes.

/** Um lançamento do extrato, como está no banco. */
type Lancamento = Database['public']['Tables']['conciliacao_lancamentos']['Row'];

const brl = (v: number) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dataBr = (d: string) => d ? new Date(String(d).slice(0, 10) + 'T12:00:00').toLocaleDateString('pt-BR') : '—';
const numBr = (v: unknown) => {
  let t = String(v ?? '').replace(/[R$\s]/g, '');
  if (!t) return NaN;
  const neg = /^\(.*\)$/.test(t) || /-$/.test(t);
  t = t.replace(/[()]/g, '').replace(/-$/, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  const n = Number(t);
  return neg ? -Math.abs(n) : n;
};
const diasEntre = (a: string, b: string) => Math.abs((new Date(a.slice(0, 10)).getTime() - new Date(b.slice(0, 10)).getTime()) / 86400000);

// Em que dia um registro do sistema entra, para casar com a linha do extrato.
//
// Corrigido em 25/09/2026: antes a conciliação cortava os 10 primeiros
// caracteres de qualquer campo, o que devolve o dia de Londres. Uma NF emitida
// às 22h daqui já é o dia seguinte lá, e o lançamento não casava com o extrato.
//
// Os campos são de duas naturezas e cada uma pede um tratamento:
//   • só o dia (coluna date, ou data escolhida num calendário, que o sistema
//     guarda à meia-noite de Londres) — vale o próprio dia, sem conversão;
//   • instante de verdade (emissão da NF, criação do pedido) — vale o dia de
//     quem está aqui.
const diaDoRegistro = (v: unknown): string => {
  const s = String(v ?? '').trim();
  if (!s) return '';
  if (s.length <= 10) return s.slice(0, 10);
  if (/T00:00:00(\.0+)?(Z|\+00:?00)$/.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  return isNaN(d.getTime()) ? s.slice(0, 10) : diaISO(d);
};

// ── Leitura do arquivo ───────────────────────────────────────────────────────
function lerOfx(texto: string) {
  const tag = (bloco: string, nome: string) => {
    const m = bloco.match(new RegExp(`<${nome}>([^<\\r\\n]*)`, 'i'));
    return m ? m[1].trim() : '';
  };
  const blocos = texto.split(/<STMTTRN>/i).slice(1).map(b => b.split(/<\/STMTTRN>/i)[0]);
  const lancamentos = blocos.map(b => {
    const d = tag(b, 'DTPOSTED');
    return {
      data: d ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}` : '',
      valor: numBr(tag(b, 'TRNAMT').replace(',', '.')),
      descricao: [tag(b, 'NAME'), tag(b, 'MEMO')].filter(Boolean).join(' — '),
      documento: tag(b, 'CHECKNUM') || tag(b, 'REFNUM') || null,
      chave: tag(b, 'FITID'),
    };
  }).filter(l => l.data && Number.isFinite(l.valor));
  const saldoTxt = (texto.match(/<LEDGERBAL>[\s\S]*?<BALAMT>([^<\r\n]*)/i) || [])[1];
  return { conta: tag(texto, 'ACCTID'), lancamentos, saldoFinal: saldoTxt ? numBr(saldoTxt.replace(',', '.')) : null };
}

function lerCsv(texto: string) {
  const linhas = texto.split(/\r?\n/).filter(l => l.trim());
  if (!linhas.length) return { conta: '', lancamentos: [], saldoFinal: null };
  const sep = (linhas[0].match(/;/g) || []).length >= (linhas[0].match(/,/g) || []).length ? ';' : ',';
  const partir = (l: string) => {
    const out: string[] = []; let atual = ''; let aspas = false;
    for (const ch of l) {
      if (ch === '"') aspas = !aspas;
      else if (ch === sep && !aspas) { out.push(atual.trim()); atual = ''; }
      else atual += ch;
    }
    out.push(atual.trim());
    return out;
  };
  // procura a linha de cabeçalho (primeira com "data")
  const iCab = linhas.findIndex(l => /data/i.test(l));
  const cab = partir(linhas[Math.max(0, iCab)]).map(c => c.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''));
  const col = (...nomes: string[]) => cab.findIndex(c => nomes.some(n => c.includes(n)));
  const cData = col('data'), cDesc = col('hist', 'descri', 'lanc', 'memo'), cDoc = col('doc', 'numero');
  const cValor = col('valor'), cCred = col('credito', 'entrada'), cDeb = col('debito', 'saida');
  const vistos: Record<string, number> = {};
  const lancamentos = linhas.slice(iCab + 1).map(l => {
    const c = partir(l);
    const d = c[cData] || '';
    const m = d.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
    const data = m ? `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : (/^\d{4}-\d{2}-\d{2}/.test(d) ? d.slice(0, 10) : '');
    let valor = cValor >= 0 ? numBr(c[cValor]) : NaN;
    if (!Number.isFinite(valor) && (cCred >= 0 || cDeb >= 0)) {
      const cr = numBr(c[cCred]); const db = numBr(c[cDeb]);
      valor = (Number.isFinite(cr) ? Math.abs(cr) : 0) - (Number.isFinite(db) ? Math.abs(db) : 0);
    }
    const descricao = cDesc >= 0 ? c[cDesc] : '';
    const base = `${data}|${valor}|${descricao}`;
    vistos[base] = (vistos[base] || 0) + 1;
    return { data, valor, descricao, documento: cDoc >= 0 ? c[cDoc] || null : null, chave: `${base}|${vistos[base]}` };
  }).filter(l => l.data && Number.isFinite(l.valor) && l.valor !== 0 && !/saldo/i.test(l.descricao || ''));
  return { conta: '', lancamentos, saldoFinal: null as number | null };
}

// ── Candidatos do sistema para conciliar ─────────────────────────────────────
async function carregarCandidatos() {
  // E4 (17/11/2026): o pagamento de uma compra de vários fornecedores costuma sair POR FORNECEDOR; além do pedido inteiro, cada fornecedor vira um candidato com o valor e a data da entrega dele
  const [titulos, receber] = await Promise.all([lerTitulosDoBanco(), lerReceberDoBanco()]);
  const financeiro = [...candidatosDosTitulos(titulos.lidos?.titulos || []), ...candidatosDoReceber(receber.lido?.titulos || [])];
  const [ops, fats, compras, despesas] = await Promise.all([
    lerTudo(() => supabase.from('oples').select('id,opl,cliente_nome,numero_nf,numero_nf_servico,data_emissao_nf,data_nf,status_geral')
      .or('numero_nf.not.is.null,status_geral.ilike.Faturado%').order('id')),
    supabase.from('pcp_pedidos_faturamento').select('id,numero_pedido,numero_oc,fornecedor,valor,data_pagamento,recebimento_confirmado_em,criado_em,nf_fornecedor_numero'),
    supabase.from('pcp_pedidos_compra').select('id,numero_pedido,numero_oc,fornecedor,valor_compra,data_prevista_recebimento,data_criacao,status_compra,vencedoras,vencedora_id,tem_divergencia'),
    supabase.from('centro_custo_despesas').select('id,descricao,valor,data'),
  ]);
  // Etapa 7.36 (04/10/2026): leitura que falha não pode virar "nada no sistema com este valor". Antes o erro era
  // ignorado e a lista de candidatos saía vazia, sem nenhum aviso; agora a tela diz o que não conseguiu ler.
  const entregasDasCompras = await lerEntregasDosPedidos(compras.data || []);
  // o valor da OP mora em `oples_valores` (V2b do "ver valores no banco", 24/11/2026): o filtro "tem valor" passou do banco para cá
  const opsComValor = await anexarValoresDasOps(ops.data || []);
  const opsFaturadas = opsComValor.ops.filter((o) => o.valor_total != null);
  // idem o pedido de compra (V3b, 24/11/2026): o valor e o de cada vencedora moram em `pcp_pedidos_compra_valores`, então o filtro "tem valor" também passou para cá
  const comprasComValor = await anexarValoresDosPedidos(compras.data || []);
  const comprasLidas = comprasComValor.pedidos.filter((p) => p.valor_compra != null);
  // idem o pagamento da compra (V4b, 26/11/2026): o valor mora em `pcp_pedidos_faturamento_valores`, então o filtro "tem valor" também passa para cá
  const fatsComValor = await anexarValoresDoFaturamento(fats.data || [], true);
  const fatsLidas = fatsComValor.faturamentos.filter((f) => f.valor != null);
  const falhas = ([['as OPs faturadas', ops], ['os faturamentos de compra', fats], ['os pedidos de compra', compras], ['as despesas', despesas], ['os valores das OPs', { error: opsComValor.erro ? { message: opsComValor.erro } : null }], ['os valores das compras', { error: comprasComValor.erro ? { message: comprasComValor.erro } : null }], ['os valores dos pagamentos', { error: fatsComValor.erro ? { message: fatsComValor.erro } : null }], ['as datas de cada fornecedor', { error: entregasDasCompras.erro ? { message: entregasDasCompras.erro } : null }], ['as contas a pagar', { error: titulos.erro ? { message: titulos.erro } : null }], ['as contas a receber', { error: receber.erro ? { message: receber.erro } : null }]] as [string, Livre][])
    .filter(([, r]) => r.error).map(([nome, r]) => `${nome} (${r.error.message})`);
  const lista = [
    ...opsFaturadas.map((o) => ({ sentido: 1, tipo: 'opl', id: String(o.id), valor: Number(o.valor_total), data: diaDoRegistro(o.data_emissao_nf || o.data_nf),
      descricao: `OP ${o.opl} — ${o.cliente_nome || ''}${o.numero_nf ? ` · NF ${o.numero_nf}` : ''}${o.numero_nf_servico ? ` · NFS-e ${o.numero_nf_servico}` : ''}` })),
    ...fatsLidas.map((f) => ({ sentido: -1, tipo: 'faturamento_compra', id: String(f.id), valor: Number(f.valor), data: diaDoRegistro(f.data_pagamento || f.recebimento_confirmado_em || f.criado_em),
      descricao: `Faturamento ${f.numero_oc || f.numero_pedido || ''} — ${f.fornecedor || ''}${f.nf_fornecedor_numero ? ` · NF ${f.nf_fornecedor_numero}` : ''}` })),
    ...comprasLidas.map((p) => ({ sentido: -1, tipo: 'compra', id: String(p.id), valor: Number(p.valor_compra), data: diaDoRegistro(p.data_prevista_recebimento || p.data_criacao),
      descricao: `Compra ${p.numero_oc || p.numero_pedido || ''} — ${p.fornecedor || ''} (${p.status_compra || ''})` })),
    // um candidato por fornecedor dos pedidos com mais de um (id composto "pedido#cotação"; some quando o pedido inteiro já foi conciliado: ver `sugestoes`)
    ...comprasLidas.flatMap((p) => {
      const entregas = entregasDoPedido(p, entregasDasCompras.linhas);
      if (entregas.length < 2 || entregasDasCompras.erro) return [];
      return entregas.map((e) => {
        const venc = (p.vencedoras || []).find((v: Livre) => String(v.cotacao_id) === String(e.cotacao_id));
        return { sentido: -1, tipo: 'compra', id: `${p.id}#${e.cotacao_id || e.fornecedor}`, grupo: String(p.id), valor: Number(venc?.valor), data: diaDoRegistro(e.data_prevista || p.data_criacao),
          descricao: `Compra ${p.numero_oc || p.numero_pedido || ''} — ${e.fornecedor} (parte do pedido, ${p.status_compra || ''})` };
      });
    }),
    ...(despesas.data || []).map((d) => ({ sentido: -1, tipo: 'despesa', id: String(d.id), valor: Number(d.valor), data: diaDoRegistro(d.data),
      descricao: `Despesa — ${d.descricao || ''}` })),
  ].filter(c => Number.isFinite(c.valor) && c.valor > 0);
  return { lista, financeiro, poder: titulos.lidos?.eu ?? null, erro: falhas.length ? `Não foi possível ler ${falhas.join('; ')}. As sugestões de conciliação podem estar incompletas.` : '' };
}
const ROTULO_TIPO: Record<string, string> = { titulo: 'Conta a pagar', receber: 'Conta a receber', opl: 'OP faturada', faturamento_compra: 'Faturamento de compra', compra: 'Pedido de compra', despesa: 'Despesa', centro_custo: 'Centro de custo' };

function sugestoes(l: Lancamento, candidatos: Livre[], jaUsados: Set<string>) {
  const alvo = Math.abs(Number(l.valor));
  const sentido = l.valor > 0 ? 1 : -1;
  return candidatos
    .filter(c => c.sentido === sentido && !jaUsados.has(c.tipo + ':' + c.id) && !(c.grupo && jaUsados.has('compra:' + c.grupo)))
    .map((c): Livre => ({ ...c, difValor: Math.abs(c.valor - alvo), difDias: c.data ? diasEntre(c.data, l.data) : 999 }))
    .filter(c => c.difValor <= Math.max(0.05, alvo * 0.02))
    .sort((a, b) => a.difValor - b.difValor || a.difDias - b.difDias)
    .slice(0, 5);
}

// Cartão de resumo do topo: a cor mora no ponto do rótulo (família do design system); o número fica na cor do texto.
function Kpi({ rotulo, valor, tom, sub = '' }: { rotulo?: string; valor?: string; tom?: unknown; sub?: string }) {
  return (
    <div className="acn-kpi">
      <span className="rot"><i data-acn-familia={tom} />{rotulo}</span>
      <span className="val acn-num">{valor}</span>
      {sub && <span className="sub">{sub}</span>}
    </div>
  );
}

// ── Importação ──────────────────────────────────────────────────────────────
// 04/12/2026 ("Uma operação, dois CNPJ"): a conta do extrato é ESCOLHIDA do cadastro de contas bancárias, e é ela que diz de qual CNPJ é cada lançamento. O texto `conta`
// continua gravado (o nome da conta), porque a chave que evita repetir lançamento é conta + chave; o banco troca o texto se a conta for renomeada.
function ModalImportar({ currentUser, contas, contaPadrao, onClose, onImportado, aoAbrirContas }: { currentUser: UsuarioLogado; contas: ContaBancaria[]; contaPadrao?: string; onClose: () => void; onImportado: (c: string) => void; aoAbrirContas: () => void }) {
  const [lido, setLido] = useState<Livre | null>(null);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const ativas = contasParaImportar(contas);
  const [contaId, setContaId] = useState(() => ativas.find(c => c.id === contaPadrao)?.id || '');
  const escolhida = ativas.find(c => c.id === contaId) || null;
  // Enquanto a pessoa não escolheu: uma conta só = é ela; senão, o número que o arquivo traz escolhe quando UMA conta cadastrada bate. É um efeito (e não uma conta feita ao ler o
  // arquivo) porque as contas podem chegar do banco depois de o arquivo já ter sido escolhido.
  useEffect(() => {
    if (contaId) return;
    const sugerida = ativas.length === 1 ? ativas[0] : contaDoArquivo(lido?.conta, ativas);
    if (sugerida) setContaId(sugerida.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contas, lido, contaId]);
  const [salvando, setSalvando] = useState(false);
  const ler = async (f: File) => {
    const buf = await f.arrayBuffer();
    // OFX de banco brasileiro costuma vir em Latin-1; CSV pode vir em UTF-8
    let texto = new TextDecoder('utf-8').decode(buf);
    if (texto.includes('�')) texto = new TextDecoder('windows-1252').decode(buf);
    const ofx = /<OFX>|OFXHEADER/i.test(texto);
    const r = ofx ? lerOfx(texto) : lerCsv(texto);
    setArquivo(f);
    setLido({ ...r, formato: ofx ? 'OFX' : 'CSV' });
  };
  const importar = async () => {
    if (!escolhida) { alert('Escolha a conta bancária deste extrato. É ela que diz de qual empresa (ACN ou DETECH) são os lançamentos.'); return; }
    const conta = escolhida.apelido;
    setSalvando(true);
    const datas = lido!.lancamentos.map((l: Livre) => l.data).sort();
    const { data: ext, error: e1 } = await supabase.from('conciliacao_extratos').insert([{
      conta: conta.trim(), conta_id: escolhida.id, arquivo_nome: arquivo?.name, formato: lido!.formato,
      periodo_inicio: datas[0] || null, periodo_fim: datas[datas.length - 1] || null, saldo_final: lido!.saldoFinal,
      qtd_lancamentos: lido!.lancamentos.length, importado_por: currentUser?.nome || null,
    }]).select('id').single();
    if (e1) { setSalvando(false); alert('Não foi possível importar: ' + e1.message); return; }
    const linhas = lido!.lancamentos.map((l: Livre) => ({ ...l, conta: conta.trim(), conta_id: escolhida.id, extrato_id: ext.id, chave: String(l.chave || `${l.data}|${l.valor}|${l.descricao}`) }));
    const { data: novos, error: e2 } = await supabase.from('conciliacao_lancamentos')
      .upsert(linhas, { onConflict: 'conta,chave', ignoreDuplicates: true }).select('id');
    setSalvando(false);
    if (e2) { alert('Erro ao gravar os lançamentos: ' + e2.message); return; }
    const n = (novos || []).length;
    alert(`${n} lançamento(s) novo(s) importado(s)${linhas.length - n ? `; ${linhas.length - n} já estava(m) no sistema` : ''}.`);
    onImportado(conta.trim());
  };
  const entradas = lido ? lido.lancamentos.filter((l: Livre) => l.valor > 0).reduce((s: number, l: Livre) => s + l.valor, 0) : 0;
  const saidas = lido ? lido.lancamentos.filter((l: Livre) => l.valor < 0).reduce((s: number, l: Livre) => s + l.valor, 0) : 0;
  return (
    <JanelaFis pequena titulo="Importar extrato bancário" onClose={() => { if (!salvando) onClose(); }} rodape={<>
          <Botao variante="primario" disabled={salvando || !lido?.lancamentos?.length || !escolhida} onClick={importar}>
            {salvando ? 'Importando...' : 'Importar'}
          </Botao>
          <Botao disabled={salvando} onClick={onClose}>Cancelar</Botao>
    </>}>
        <div className="acn-fin-corpo">
          <div className="acn-ajuda">
            OFX (no internet banking: "exportar extrato" → OFX/Money) ou planilha CSV com colunas de data, histórico e valor
            (ou crédito e débito). Lançamentos já importados não se repetem.
          </div>
          <input type="file" accept=".ofx,.OFX,.csv,.txt" aria-label="Arquivo do extrato"
            onChange={e => { const f = e.target.files?.[0]; if (f) ler(f); }} />
          {lido && (lido.lancamentos.length === 0 ? (
            <Faixa tom="erro">Nenhum lançamento reconhecido neste arquivo. Confira se é OFX ou CSV com data e valor.</Faixa>
          ) : (
            <div className="acn-quadro">
              <div>
                <strong className="acn-forte">{lido.formato}: {lido.lancamentos.length} lançamentos</strong>
                {' · '}{dataBr(lido.lancamentos.map((l: Livre) => l.data).sort()[0])} a {dataBr(lido.lancamentos.map((l: Livre) => l.data).sort().pop())}
              </div>
              <div>
                <span className="acn-txt-ok">Entradas {brl(entradas)}</span> · <span className="acn-txt-erro">Saídas {brl(saidas)}</span>
                {lido.saldoFinal != null && <> · Saldo final {brl(lido.saldoFinal)}</>}
              </div>
            </div>
          ))}
          {ativas.length === 0 ? (
            <Faixa tom="erro" acao={<Botao pequeno onClick={aoAbrirContas}>Cadastrar conta</Botao>}>Nenhuma conta bancária cadastrada. Cadastre a conta (com a empresa dona dela) antes de importar o extrato.</Faixa>
          ) : (
            <div className="form-group">
              <label className="acn-label" htmlFor="cb-importar-conta">Conta bancária *</label>
              <select id="cb-importar-conta" className="acn-input" value={contaId} onChange={e => setContaId(e.target.value)} aria-label="Conta bancária do extrato">
                <option value="">— escolher a conta —</option>
                {ativas.map(c => <option key={c.id} value={c.id}>{rotuloDaConta(c)}</option>)}
              </select>
              <span className="acn-ajuda">{escolhida ? `Os lançamentos deste extrato ficam como da ${escolhida.empresa}.` : 'A conta diz de qual empresa (ACN ou DETECH) são os lançamentos.'} <button type="button" className="acn-link-b" onClick={aoAbrirContas}>Cadastrar ou corrigir contas</button></span>
            </div>
          )}
        </div>
    </JanelaFis>
  );
}

// ── Conciliar um lançamento ─────────────────────────────────────────────────
type PropsDoPainel = { l: Lancamento; candidatos: Livre[]; financeiro: CandidatoDoFinanceiro[]; poder: PoderNasContas | null; empresa: string; jaUsados: Set<string>; leituraFalhou?: unknown; currentUser: UsuarioLogado; onFeito: () => void; onFechar: () => void;
  /** ao lado da Lista: os assuntos são partes da ficha, sem o quadro em volta */
  naFicha?: boolean };
function PainelConciliar({ l, candidatos, financeiro, poder, empresa, jaUsados, leituraFalhou, currentUser, onFeito, onFechar, naFicha }: PropsDoPainel) {
  const [busca, setBusca] = useState('');
  const [centro, setCentro] = useState<string | null>(l.centro_custo_id || null);
  const [obs, setObs] = useState(l.observacao || '');
  const [escolhida, setEscolhida] = useState<string | null>(null);   // a conta com diferença de valor, esperando a explicação
  const [modo, setModo] = useState<ModoDoQueFalta>('parcial');
  const [ajuste, setAjuste] = useState<Ajuste>(SEM_AJUSTE);
  const [ocupado, setOcupado] = useState(false);
  const sug = useMemo(() => sugestoes(l, candidatos, jaUsados), [l, candidatos, jaUsados]);
  const lancamento = { valor: Number(l.valor), data: String(l.data), descricao: l.descricao || null, documento: l.documento || null, conta_id: l.conta_id || null };
  const doFinanceiro = sugerirDoFinanceiro(lancamento, financeiro, empresa, jaUsados);
  const saiu = Math.abs(Number(l.valor));
  const sentido = l.valor > 0 ? 1 : -1;
  const achados = busca.trim().length >= 2
    ? candidatos.filter((c: Livre) => c.sentido === sentido && combinaBusca(`${c.descricao} ${c.valor}`, busca)).slice(0, 8) : [];
  const achadosDoFinanceiro = busca.trim().length >= 2
    ? financeiro.filter(c => c.sentido === sentido && !(c.quitado && c.conta_id !== lancamento.conta_id) && !(empresa && c.empresa !== empresa) && combinaBusca(`${c.descricao} ${c.valor}`, busca))
      .slice(0, 8).map((c): Sugestao => ({ ...c, difValor: Math.round(Math.abs(c.valor - saiu) * 100) / 100, difDias: 0, nomeOk: false })) : [];
  const gravar = async (patch: Livre) => {
    if (ocupado) return;
    setOcupado(true);
    const { error } = await supabase.from('conciliacao_lancamentos').update({
      ...patch, observacao: obs.trim() || null, conciliado_por: currentUser?.nome || null, conciliado_em: new Date().toISOString(),
    }).eq('id', l.id);
    setOcupado(false);
    if (error) { alert('Não foi possível salvar: ' + error.message); return; }
    onFeito();
  };
  const vincular = (c: Livre) => gravar({ status: 'conciliado', vinculo_tipo: c.tipo, vinculo_id: c.id, vinculo_descricao: c.descricao, centro_custo_id: centro });
  // conta a pagar ou a receber: quem grava (a baixa e o lançamento, tudo ou nada) é o banco
  const conciliarConta = async (c: Sugestao) => {
    if (ocupado) return;
    if (!lancamento.conta_id) { alert('Este lançamento foi importado sem conta cadastrada. Importe o extrato de novo escolhendo a conta.'); return; }
    const precisaExplicar = !c.quitado && c.difValor > 0.005;
    if (precisaExplicar && escolhida !== c.tipo + c.id) { setEscolhida(c.tipo + c.id); setModo('parcial'); setAjuste(ajusteDePartida(c.tipo, c.valor, saiu, 'parcial')); return; }
    const a = precisaExplicar ? ajuste : SEM_AJUSTE;
    if (precisaExplicar) { const erro = erroDoAjuste(c.tipo, c.valor, saiu, a); if (erro) { alert(erro); return; } }
    const semAprovacao = c.tipo === 'titulo' && !c.quitado && !c.aprovado;
    const pergunta = c.quitado ? `Ligar este lançamento a ${c.descricao}, já baixado no sistema?`
      : `${c.tipo === 'titulo' ? 'Dar a baixa' : 'Registrar o recebimento'} de ${brl(saiu)} em ${dataBr(l.data)} — ${c.descricao}?${semAprovacao ? '\n\nEste título NÃO foi aprovado: ele fica marcado em vermelho como pago sem aprovação.' : ''}`;
    if (!await confirmar(pergunta)) return;
    setOcupado(true);
    const { error } = await supabase.rpc('financeiro_conciliar', { p: { lancamento_id: l.id, tipo: c.tipo, alvo_id: c.id, atualizado_em: c.atualizado_em, juros: a.juros, multa: a.multa, desconto: a.desconto, retido: a.retido, centro_custo_id: centro, observacao: obs.trim() } });
    setOcupado(false);
    if (error) { alert('Não foi possível conciliar: ' + explicarErroDoBanco(error)); return; }
    onFeito();
  };
  const campo = (rotulo: string, chave: keyof Ajuste) => (
    <label className="acn-conc-ajuste-campo"><span className="acn-label">{rotulo}</span>
      <CampoMoeda className="acn-input" aria-label={rotulo} value={ajuste[chave] ? String(ajuste[chave]) : ''} onChange={v => setAjuste(x => ({ ...x, [chave]: Number(v) || 0 }))} /></label>
  );
  // função de desenho, não componente: um componente criado aqui dentro remontaria a cada tecla e os campos da diferença perderiam o foco
  const linhaDaConta = (c: Sugestao, chave: string) => {
    const motivo = motivoQueNaoBaixa(c, poder);
    const explicando = escolhida === c.tipo + c.id;
    return (
      <div key={chave} data-candidato={c.tipo}>
        <div className="acn-conc-linha">
          <span className="acn-conc-tipo">{ROTULO_TIPO[c.tipo]}</span>
          <span className="acn-conc-registro">{c.descricao}
            {c.quitado && <> <Selo familia="ok">Já baixado</Selo></>}
            {c.tipo === 'titulo' && !c.quitado && !c.aprovado && <> <Selo familia="erro">Não aprovado</Selo></>}
            {c.difValor > 0.005 && <> <Selo familia="atencao">Diferença {brl(c.difValor)}</Selo></>}
          </span>
          <span className="acn-fraco acn-nowrap">{c.data ? dataBr(c.data) : ''}</span>
          <strong className="acn-conc-valor acn-num">{brl(c.valor)}</strong>
          <Botao pequeno variante="primario" disabled={!!motivo || ocupado} title={motivo || ''} onClick={() => conciliarConta(c)}>{c.quitado ? 'Ligar' : explicando ? 'Confirmar' : 'Conciliar'}</Botao>
        </div>
        {motivo && <div className="acn-ajuda acn-conc-motivo">{motivo}</div>}
        {explicando && (
          <div className="acn-conc-ajuste">
            {c.tipo === 'titulo' ? (<>
              <div className="acn-ajuda">O banco mostra {brl(saiu)} e a conta é de {brl(c.valor)}. Diga o que é a diferença:</div>
              <div className="acn-conc-ajuste-campos">{campo('Juros', 'juros')}{campo('Multa', 'multa')}{campo('Desconto', 'desconto')}</div>
            </>) : saiu < c.valor ? (<>
              <div className="acn-ajuda">Faltava receber {brl(c.valor)} e entrou {brl(saiu)}. A diferença:</div>
              <div className="acn-conc-ajuste-campos">
                {([['parcial', 'fica em aberto (recebimento em parte)'], ['retido', 'foi imposto retido'], ['desconto', 'foi desconto']] as [ModoDoQueFalta, string][]).map(([id, rotulo]) => (
                  <label key={id}><input type="radio" name={`modo-${c.id}`} checked={modo === id} onChange={() => { setModo(id); setAjuste(ajusteDePartida('receber', c.valor, saiu, id)); }} /> {rotulo}</label>
                ))}
              </div>
            </>) : <div className="acn-ajuda">Entrou {brl(saiu)} e faltava receber {brl(c.valor)}: a diferença entra como juros.</div>}
          </div>
        )}
      </div>
    );
  };
  const Linha = ({ c }: { c: Livre }) => (
    <div className="acn-conc-linha">
      <span className="acn-conc-tipo">{ROTULO_TIPO[c.tipo]}</span>
      <span className="acn-conc-registro">{c.descricao}</span>
      <span className="acn-fraco acn-nowrap">{c.data ? dataBr(c.data) : ''}</span>
      <strong className="acn-conc-valor acn-num">{brl(c.valor)}</strong>
      <Botao pequeno variante="primario" disabled={ocupado} onClick={() => vincular(c)}>Conciliar</Botao>
    </div>
  );
  return (
    <div className={naFicha ? 'acn-conc-painel acn-conc-naficha' : 'acn-quadro acn-conc-painel'}>
      <div className="acn-quadro-titulo">{sentido > 0 ? 'Contas a receber' : 'Contas a pagar'}</div>
      {doFinanceiro.map(c => linhaDaConta(c, c.tipo + c.id + c.valor))}
      {!doFinanceiro.length && <div className="acn-ajuda">Nenhuma {sentido > 0 ? 'conta a receber' : 'conta a pagar'} com este valor nesta conta bancária. Procure abaixo.</div>}
      <div className="acn-quadro-titulo">Outros registros do sistema</div>
      {sug.length ? sug.map(c => <Linha key={c.tipo + c.id} c={c} />) : leituraFalhou ? (
        <div className="acn-ajuda">Não foi possível ler os registros do sistema para sugerir (veja o aviso no topo da tela). Tente de novo mais tarde ou classifique por centro de custo.</div>
      ) : (
        <div className="acn-ajuda">Nada no sistema com este valor. Procure abaixo ou classifique por centro de custo.</div>
      )}
      <input className="acn-input" value={busca} onChange={e => setBusca(e.target.value)}
        placeholder={sentido > 0 ? 'Procurar conta a receber, OP, cliente, NF...' : 'Procurar conta a pagar, fornecedor, OC, NF, despesa...'} aria-label="Procurar registro para conciliar" />
      {achadosDoFinanceiro.map(c => linhaDaConta(c, 'bf' + c.tipo + c.id + c.valor))}
      {achados.map((c: Livre) => <Linha key={'b' + c.tipo + c.id} c={c} />)}
      <div className="acn-conc-centro">
        <span className="acn-label">Centro de custo</span>
        <CentroCustoSelect value={centro} onChange={setCentro} className="acn-input acn-conc-sel" />
        <input className="acn-input acn-conc-obs" value={obs} onChange={e => setObs(e.target.value)} placeholder="Observação (opcional)" aria-label="Observação" />
      </div>
      <div className="acn-acoes-linha quebra">
        <Botao pequeno variante="primario" disabled={!centro || ocupado}
          title={centro ? '' : 'Escolha o centro de custo'}
          onClick={() => gravar({ status: 'conciliado', vinculo_tipo: 'centro_custo', vinculo_id: centro, vinculo_descricao: null, centro_custo_id: centro })}>
          Conciliar só com o centro de custo
        </Botao>
        <Botao pequeno disabled={ocupado}
          onClick={() => gravar({ status: 'ignorado', vinculo_tipo: null, vinculo_id: null, vinculo_descricao: null, centro_custo_id: centro })}>
          Ignorar (tarifa, transferência entre contas...)
        </Botao>
        <Botao pequeno variante="discreto" onClick={onFechar}>Fechar</Botao>
      </div>
    </div>
  );
}

/** Os grupos da Lista: primeiro o que o sistema já achou com quem ligar. */
const GRUPOS_DO_EXTRATO: GrupoVn[] = [{ id: 'fora', rotulo: 'Aberto agora, fora do filtro' }, { id: 'sugestao', rotulo: 'Pendentes com sugestão', tom: 'atencao' }, { id: 'pendente', rotulo: 'Pendentes' }, { id: 'conciliado', rotulo: 'Conciliados' }, { id: 'ignorado', rotulo: 'Ignorados' }];
const seloDoLancamento = (l: Lancamento) => (
  <Selo familia={l.status === 'conciliado' ? 'ok' : l.status === 'ignorado' ? 'neutro' : 'atencao'}>
    {l.status === 'conciliado' ? 'Conciliado' : l.status === 'ignorado' ? 'Ignorado' : 'Pendente'}
  </Selo>
);

// ── Tela ─────────────────────────────────────────────────────────────────────
export default function ConciliacaoBancaria({ currentUser }: { currentUser: UsuarioLogado }) {
  const hoje = new Date();
  const [mes, setMes] = useState(String(hoje.getMonth() + 1).padStart(2, '0'));
  const [ano, setAno] = useState(String(hoje.getFullYear()));
  const [conta, setConta] = useState('');
  const [contas, setContas] = useState<string[]>([]);
  // 04/12/2026: as contas cadastradas (cada uma de um CNPJ) e o filtro por empresa. O lançamento é da empresa da CONTA dele; o importado antes do cadastro (sem conta ligada) só aparece em "Todas".
  const [contasCad, setContasCad] = useState<ContaBancaria[]>([]);
  const [erroContasCad, setErroContasCad] = useState('');
  const [verContas, setVerContas] = useState(false);
  const [empresa, setEmpresa] = useState<FiltroDeEmpresa>(TODAS_AS_EMPRESAS);
  const [status, setStatus] = useState('pendente');
  const [busca, setBusca] = useState('');
  const [lancs, setLancs] = useState<Lancamento[]>([]);
  const [candidatos, setCandidatos] = useState<Livre[]>([]);
  const [financeiro, setFinanceiro] = useState<CandidatoDoFinanceiro[]>([]);
  const [poder, setPoder] = useState<PoderNasContas | null>(null);
  const [centros, setCentros] = useState<Livre[]>([]);
  const [usados, setUsados] = useState<Set<string>>(new Set());
  const [carregando, setCarregando] = useState(true);
  const [importar, setImportar] = useState(false);
  const [aberto, setAberto] = useState<string | null>(null);   // na Tabela, a linha com o painel aberto embaixo
  const [escolhido, setEscolhido] = useState<string | null>(null);   // na Lista, o lançamento ao lado
  const [ver, troca] = useListaOuTabela('financeiro', 'conciliacao');
  const naLista = ver === 'lista';
  const naFrente = useRef(escolhido);   // quem está ao lado agora: a gravação que termina depois de a pessoa passar a outro não mexe no que ela digita
  useEffect(() => { naFrente.current = escolhido; }, [escolhido]);
  const [lidoDe, setLidoDe] = useState('');   // de que mês e conta são os lançamentos que estão na tela
  const leitura = useRef(0);
  // Etapa 7.36 (04/10/2026): o que a tela não conseguiu ler. `erroLista` é a leitura dos lançamentos do mês (sem ela a
  // tela não pode dizer "nenhum lançamento"); `erroApoio` são as leituras de apoio (contas, o que já foi conciliado e os
  // registros do sistema para sugerir), que deixam as sugestões incompletas.
  const [erroLista, setErroLista] = useState('');
  const [erroApoio, setErroApoio] = useState('');
  const [sugestoesIncompletas, setSugestoesIncompletas] = useState(false);

  const carregar = useCallback(async () => {
    const esta = ++leitura.current;
    setCarregando(true);
    const ini = `${ano}-${mes}-01`;
    const fim = diaISO(new Date(Number(ano), Number(mes), 0));
    let q = supabase.from('conciliacao_lancamentos').select('*').gte('data', ini).lte('data', fim).order('data', { ascending: false });
    if (conta) q = q.eq('conta', conta);
    const [{ data, error: errLanc }, { data: todasContas, error: errContas }, { data: conciliados, error: errUsados }, cand, cadastradas] = await Promise.all([
      q,
      supabase.from('conciliacao_extratos').select('conta').order('importado_em', { ascending: false }),
      supabase.from('conciliacao_lancamentos').select('vinculo_tipo,vinculo_id').eq('status', 'conciliado').not('vinculo_id', 'is', null),
      carregarCandidatos(),
      lerContasBancarias(),
    ]);
    if (esta !== leitura.current) return;   // já se pediu outro mês ou outra conta: a resposta velha não entra na tela
    if (!cadastradas.erro) setContasCad(cadastradas.contas);
    setErroContasCad(cadastradas.erro ? 'Não foi possível ler as contas bancárias cadastradas (o filtro por empresa fica incompleto): ' + cadastradas.erro : '');
    setLancs(data || []);
    setLidoDe(`${ano}-${mes}-${conta}`);
    setContas([...new Set((todasContas || []).map((x) => x.conta))]);
    setUsados(new Set((conciliados || []).filter((x) => x.vinculo_tipo !== 'centro_custo').map((x) => x.vinculo_tipo + ':' + x.vinculo_id)));
    setCandidatos(cand.lista);
    setFinanceiro(cand.financeiro);
    setPoder(cand.poder);
    setErroLista(errLanc ? 'Não foi possível ler os lançamentos do extrato: ' + errLanc.message : '');
    setErroApoio([
      errContas && 'Não foi possível ler a lista de contas: ' + errContas.message,
      errUsados && 'Não foi possível ler o que já foi conciliado (a sugestão pode repetir um registro já usado): ' + errUsados.message,
      cand.erro,
    ].filter(Boolean).join(' · '));
    setSugestoesIncompletas(!!(errUsados || cand.erro));
    setCarregando(false);
  }, [mes, ano, conta]);
  useEffect(() => { carregar(); }, [carregar]);
  useEffect(() => { fetchCentrosCusto().then(setCentros); }, []);

  const desfazer = async (l: Lancamento) => {
    const pergunta = l.gerou_baixa
      ? 'Este lançamento deu a baixa. Desfazer aqui só desliga o lançamento: a baixa continua na conta a pagar ou a receber. Para desfazer a baixa, estorne na conta (o lançamento volta a pendente sozinho). Desligar mesmo assim?'
      : 'Desfazer a conciliação deste lançamento? Ele volta para pendente.';
    if (!await confirmar(pergunta)) return;
    const { error } = await supabase.from('conciliacao_lancamentos').update({ status: 'pendente', vinculo_tipo: null, vinculo_id: null, vinculo_descricao: null, conciliado_por: null, conciliado_em: null, ...(l.gerou_baixa ? { gerou_baixa: false } : {}) }).eq('id', l.id);
    // Etapa 7.36 (04/10/2026): antes o resultado não era conferido e a lista recarregava como se tivesse desfeito.
    if (error) { alert('Não foi possível desfazer a conciliação: ' + error.message); return; }
    carregar();
  };

  // a empresa de cada lançamento vem da conta cadastrada dele; os números do topo e a lista seguem o filtro de empresa
  const empresaDaConta = useMemo(() => new Map(contasCad.map(c => [c.id, c.empresa])), [contasCad]);
  const empresaDoLanc = (l: Lancamento): string => (l.conta_id ? empresaDaConta.get(l.conta_id) || '' : '');
  const doPedido = lidoDe === `${ano}-${mes}-${conta}`;   // falso enquanto o mês ou a conta que se escolheu ainda não chegou
  const lancsDoMes = doPedido ? lancs : [];
  const semEmpresa = lancsDoMes.filter(l => !empresaDoLanc(l)).length;
  const lancsDaEmpresa = lancsDoMes.filter(l => passaNoFiltroDeEmpresa(empresaDoLanc(l), empresa));
  const entradas = lancsDaEmpresa.filter(l => l.valor > 0).reduce((s, l) => s + Number(l.valor), 0);
  const saidas = lancsDaEmpresa.filter(l => l.valor < 0).reduce((s, l) => s + Number(l.valor), 0);
  const pendentes = lancsDaEmpresa.filter(l => l.status === 'pendente');
  const resolvidos = lancsDaEmpresa.length - pendentes.length;
  const nomeCentro = (id: string) => { const c = centros.find((x) => x.id === id); return c ? `${c.codigo} — ${c.nome}` : ''; };
  const lista = lancsDaEmpresa.filter(l => (!status || l.status === status) && (!busca.trim() || combinaBusca(`${l.descricao} ${l.documento || ''} ${l.valor} ${l.vinculo_descricao || ''}`, busca)));
  const anos = Array.from({ length: 4 }, (_, i) => String(hoje.getFullYear() - i));
  const temSugestao = (l: Lancamento) => sugestoes(l, candidatos, usados).length > 0
    || sugerirDoFinanceiro({ valor: Number(l.valor), data: String(l.data), descricao: l.descricao || null, documento: l.documento || null, conta_id: l.conta_id || null }, financeiro, empresaDoLanc(l), usados).length > 0;

  const semNumeros = !doPedido || !!erroLista;
  const comSugestao = useMemo(() => new Set(pendentes.filter(temSugestao).map(l => l.id)), [lancs, doPedido, empresa, candidatos, financeiro, usados, empresaDaConta]);   // eslint-disable-line react-hooks/exhaustive-deps
  // o lançamento aberto que o filtro não traz (ou que acabou de ser conciliado) continua na Lista, num grupo à parte
  const abertoFora = escolhido && !lista.some(l => l.id === escolhido) ? lancsDoMes.find(l => l.id === escolhido) : undefined;
  const itensDaLista = abertoFora ? [abertoFora, ...lista] : lista;
  // trocar o mês ou a conta tira o lançamento da tela: com algo digitado nele, pergunta antes (R15)
  const trocarLeitura = (mudar: () => void) => { void podeSairDoDetalhe().then(pode => { if (pode) { setEscolhido(null); setAberto(null); mudar(); } }); };

  // ── o que a Lista e a Tabela mostram igual
  const numeros = (<>
    <div className="acn-cap-numeros">
        <Kpi rotulo="Entradas" valor={semNumeros ? '—' : brl(entradas)} tom="ok" />
        <Kpi rotulo="Saídas" valor={semNumeros ? '—' : brl(Math.abs(saidas))} tom="erro" />
        <Kpi rotulo="Resultado do mês" valor={semNumeros ? '—' : brl(entradas + saidas)} tom={entradas + saidas >= 0 ? 'marca' : 'erro'} />
        <Kpi rotulo="Pendentes" valor={semNumeros ? '—' : String(pendentes.length)} tom="atencao" sub={erroLista ? 'leitura falhou' : semNumeros ? 'lendo' : pendentes.length ? brl(pendentes.reduce((s, l) => s + Math.abs(Number(l.valor)), 0)) + ' a conciliar' : 'tudo conciliado'} />
        <Kpi rotulo="Conciliados" valor={!semNumeros && lancsDaEmpresa.length ? `${Math.round(resolvidos / lancsDaEmpresa.length * 100)}%` : '—'} tom="info" sub={semNumeros ? '' : `${resolvidos} de ${lancsDaEmpresa.length}`} />
    </div>
    <div className="acn-ajuda acn-conc-nota">
      <strong>Tem sugestão</strong> = o sistema achou registro com o mesmo valor. Entradas são comparadas com as contas a receber e as OPs faturadas; saídas com as contas a pagar, o faturamento de compras, os pedidos e as despesas. Confirmar uma conta a pagar ou a receber dá a baixa.
    </div>
  </>);
  const vazio = !doPedido || (carregando && !lancs.length) ? <div className="acn-empty">Carregando...</div> : erroLista ? null : (
    <div className="acn-empty">
      {lancs.length === 0 ? 'Nenhum lançamento neste mês. Importe o extrato do banco (OFX ou CSV).' : 'Nada nesta situação.'}
    </div>
  );
  const ligadoA = (l: Lancamento) => (<>
                          {l.vinculo_tipo && l.vinculo_tipo !== 'centro_custo' && <div><strong className="acn-forte">{ROTULO_TIPO[l.vinculo_tipo]}:</strong> {l.vinculo_descricao}</div>}
                          {l.centro_custo_id && <div className="acn-conc-centro-nome"><Icone path={mdiTagOutline} size={14} /> {nomeCentro(l.centro_custo_id)}</div>}
                          {l.observacao && <div className="acn-fraco">{l.observacao}</div>}
                          {l.conciliado_por && <div className="acn-fraco">{l.conciliado_por}</div>}
  </>);
  const painel = (l: Lancamento, fechar: () => void, naFicha = false) => (
    <PainelConciliar l={l} candidatos={candidatos} financeiro={financeiro} poder={poder} empresa={empresaDoLanc(l)} jaUsados={usados} leituraFalhou={sugestoesIncompletas} currentUser={currentUser} naFicha={naFicha}
      onFeito={() => { if (!naFicha) fechar(); else if (naFrente.current === l.id) marcarDetalheGravado(); void carregar(); }} onFechar={fechar} />
  );
  const fecharFicha = () => { void podeSairDoDetalhe().then(pode => { if (pode) setEscolhido(null); }); };
  const ficha = (doItem: Lancamento) => {
    const l = lancsDoMes.find(x => x.id === doItem.id) ?? doItem;
    return (
      <fieldset className="acn-cap-ficha acn-fin-corpo acn-conc-ficha" disabled={carregando || !!erroLista} data-lancamento={l.id}>
        <TituloVn selos={seloDoLancamento(l)} sub={[l.conta, empresaDoLanc(l), l.documento && `doc ${l.documento}`].filter(Boolean).join(' · ')}>{l.descricao || '—'}</TituloVn>
        <DadosVn dados={[{ rotulo: l.valor >= 0 ? 'Entrou' : 'Saiu', valor: brl(Math.abs(l.valor)) }, { rotulo: 'Data', valor: dataBr(l.data) }, { rotulo: 'Empresa', valor: empresaDoLanc(l) || 'não informada', titulo: 'A empresa vem da conta bancária do lançamento' }]} />
        {l.status === 'pendente' ? painel(l, fecharFicha, true) : (<>
          <ParteVn titulo={l.status === 'ignorado' ? 'Ignorado' : 'Conciliado com'}><div className="acn-conc-ligado">{ligadoA(l)}</div></ParteVn>
          <AcoesVn><Botao onClick={() => desfazer(l)}>Desfazer</Botao></AcoesVn>
        </>)}
      </fieldset>
    );
  };

  return (<>
    <AbaFis className="acn-cap-aba acn-conc" rola={!naLista} aberta={!!escolhido} barra={(
      <BarraVn direita={<>
        <Botao pequeno icone={mdiBankOutline} onClick={() => setVerContas(true)}>Contas bancárias</Botao>
        <Botao pequeno variante="primario" icone={mdiTrayArrowDown} onClick={() => setImportar(true)}>Importar extrato</Botao>
        {troca}
      </>}>
        <BuscaVn valor={busca} onChange={setBusca} aria-label="Buscar no extrato" dica="Buscar no extrato" />
          <select className="acn-input" value={mes} onChange={e => { const m = e.target.value; trocarLeitura(() => setMes(m)); }} aria-label="Mês">
            {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map(m => (
              <option key={m} value={m}>{new Date(2000, Number(m) - 1, 1).toLocaleDateString('pt-BR', { month: 'long' })}</option>
            ))}
          </select>
          <select className="acn-input" value={ano} onChange={e => { const a = e.target.value; trocarLeitura(() => setAno(a)); }} aria-label="Ano">
            {anos.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
          <select className="acn-input" value={empresa} onChange={e => setEmpresa(filtroDeEmpresaValido(e.target.value) ? e.target.value : TODAS_AS_EMPRESAS)} aria-label="Empresa">
            {OPCOES_DO_FILTRO_DE_EMPRESA.map(o => <option key={o.id} value={o.id}>{o.id === TODAS_AS_EMPRESAS ? 'Todas as empresas' : o.rotulo}</option>)}
          </select>
          <select className="acn-input" value={conta} onChange={e => { const c = e.target.value; trocarLeitura(() => setConta(c)); }} aria-label="Conta">
            <option value="">Todas as contas</option>
            {[...new Set([...contasCad.map(c => c.apelido), ...contas])].map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="acn-input" value={status} onChange={e => setStatus(e.target.value)} aria-label="Situação">
            <option value="pendente">Pendentes</option>
            <option value="conciliado">Conciliados</option>
            <option value="ignorado">Ignorados</option>
            <option value="">Todos</option>
          </select>
      </BarraVn>
    )} faixas={<>
          {erroLista && <Faixa tom="erro" acao={<Botao pequeno onClick={() => void carregar()}>Tentar de novo</Botao>}>{erroLista}</Faixa>}
          {erroApoio && <Faixa tom="erro">{erroApoio}</Faixa>}
          {erroContasCad && <Faixa tom="erro">{erroContasCad}</Faixa>}
          {!erroLista && semEmpresa > 0 && <div className="acn-cap-espera"><Faixa tom="atencao">{semEmpresa} lançamento(s) deste mês não dizem de qual empresa são (importados sem conta cadastrada): só aparecem em "Todas as empresas" e não entram no total da ACN nem da DETECH.</Faixa></div>}
    </>}>
      {naLista ? (
        <ListaDetalhe<Lancamento> itens={itensDaLista} chave={l => l.id} escolhido={escolhido} onEscolher={setEscolhido} rotulo="lista do extrato" avisoFora={null}
          grupos={GRUPOS_DO_EXTRATO} grupoDe={l => (l === abertoFora ? 'fora' : l.status === 'pendente' && comSugestao.has(l.id) ? 'sugestao' : l.status)}
          ferramentas={<>
            {!semNumeros && <div className="acn-cap-total"><span data-total-da-lista="1">{lista.length} lançamento(s) · <strong className="acn-num">{brl(lista.reduce((s, l) => s + Number(l.valor), 0))}</strong></span></div>}
            <SobreFis><div className="acn-cap">{numeros}</div></SobreFis>
          </>}
          linha={l => <ItemVn codigo={dataBr(l.data)} selo={l.status === 'pendente' && comSugestao.has(l.id) ? <Selo familia="info" ponto={false}>Tem sugestão</Selo> : l.status === 'pendente' ? undefined : seloDoLancamento(l)} titulo={l.descricao || '—'}
            sub={[l.conta, empresaDoLanc(l), l.documento && `doc ${l.documento}`].filter(Boolean).join(' · ')}
            extra={<span className="acn-cap-item"><strong className="acn-num" data-entra={l.valor >= 0 ? '' : undefined}>{brl(l.valor)}</strong>{l.status !== 'pendente' && l.vinculo_descricao && <span>{l.vinculo_descricao}</span>}</span>} />}
          aviso={!lista.length && vazio}
          detalhe={ficha}
          semEscolha={<div className="acn-pcp-inicio acn-cap-inicio"><p>Escolha um lançamento do extrato para ligá-lo a uma conta, a uma venda ou a um centro de custo.</p><div className="acn-cap">{numeros}</div></div>} />
      ) : (
        <div className="acn-cap">
          {numeros}
          {!lista.length ? vazio : (
            <div className="acn-rolagem">
              <table className="acn-tabela acn-compacta">
                <thead><tr><th>Data</th><th>Descrição</th><th className="acn-dir">Valor</th><th>Situação</th><th>Conciliado com</th><th></th></tr></thead>
                <tbody>
                  {lista.map(l => (
                    <React.Fragment key={l.id}>
                      <tr>
                        <td className="acn-nowrap">{dataBr(l.data)}</td>
                        <td className="acn-conc-descricao">
                          <div className="acn-duas">
                            <span>{l.descricao || '—'}</span>
                            <small>{l.conta}{empresaDoLanc(l) ? ` · ${empresaDoLanc(l)}` : ''}{l.documento ? ` · doc ${l.documento}` : ''}</small>
                          </div>
                        </td>
                        <td className="acn-dir acn-nowrap acn-num"><span className={l.valor >= 0 ? 'acn-txt-ok' : 'acn-txt-erro'}>{brl(l.valor)}</span></td>
                        <td>
                          {seloDoLancamento(l)}{comSugestao.has(l.id) && <div><Selo familia="info" ponto={false}>Tem sugestão</Selo></div>}
                        </td>
                        <td className="acn-conc-vinculo">
                          {ligadoA(l)}
                        </td>
                        <td>
                          <div className="acn-acoes-linha">
                            {l.status === 'pendente' ? (
                              <Botao pequeno disabled={carregando} variante={aberto === l.id ? 'secundario' : 'primario'}
                                onClick={() => setAberto(a => a === l.id ? null : l.id)}>
                                {aberto === l.id ? 'Fechar' : 'Conciliar'}
                              </Botao>
                            ) : (
                              <Botao pequeno disabled={carregando} onClick={() => desfazer(l)}>Desfazer</Botao>
                            )}
                          </div>
                        </td>
                      </tr>
                      {aberto === l.id && (
                        <tr><td colSpan={6}>
                          <fieldset className="acn-conc-naTabela" disabled={carregando}>{painel(l, () => setAberto(null))}</fieldset>
                        </td></tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </AbaFis>
      {importar && (
        <ModalImportar currentUser={currentUser} contas={contasCad} contaPadrao={contasCad.find(c => c.apelido === conta)?.id || ''} onClose={() => setImportar(false)} aoAbrirContas={() => setVerContas(true)}
          onImportado={(c: string) => { setImportar(false); trocarLeitura(() => { setConta(c); setStatus('pendente'); }); void carregar(); }} />
      )}
      {/* depois da janela de importar, de propósito: aberta por ela, fica por cima */}
      {verContas && <ModalContasBancarias currentUser={currentUser} onClose={() => setVerContas(false)} aoMudar={() => { void carregar(); }} />}
  </>);
}
