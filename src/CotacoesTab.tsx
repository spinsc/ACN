import React, { useState, useEffect, useCallback, useRef } from 'react';
import { LETRA_DO_PAPEL } from './VisualNovoImpresso';
import { escDados } from './EscaparHtml';
import { confirmarRemocao } from './Feedback';
import { bancoCotacoes as supabase } from './banco';
import { useAbaNoEndereco } from './AbaNoEndereco';   // 26/11/2026 (Fase 5, parte 2): a visão tem endereço (#/<tela>/<visão>)
import { anexarValoresAoItemEmbutido } from './CadastroItensValores';
import Linkify from './Linkify';
import { logChange, useUnreadMap, useMarkAsRead } from './AuditSystem';
import { combinaBusca, buscarPorPalavras } from './SearchUtils';
import { estruturaFormacao } from './FormacaoCalculo';
import { pedirTexto } from './Feedback';
import { Faixa, Botao } from './Interface';
import Icone from './Icone';
import { AbasVn, AcoesVn, BarraVn, BuscaVn, DadosVn, LinhaVn, ParteVn, SeloVn, TelaVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { JanelaVn } from './VisualNovoJanela';
import { useListaOuTabela, useVistoAoSair } from './VisualNovoUso';
import { alternarMarcada, tomDaCotacao } from './CotacoesLista';
import './visual-novo-pcp.css';
import './visual-novo-cadastros.css';
import { mdiTimerSand, mdiLinkVariant, mdiFormatListBulleted, mdiChartBar, mdiPlus, mdiRefresh, mdiFolderOutline, mdiCashMultiple,
  mdiBankOutline, mdiClose, mdiCheckCircleOutline, mdiCloseCircleOutline, mdiCheck, mdiFileDocumentOutline, mdiSendOutline, mdiContentSaveOutline,
  mdiWeb, mdiPrinterOutline, mdiCameraOutline, mdiEmailOutline } from '@mdi/js';
import { perfilComPoderes, ehAdminOuGerente } from './utils/permissoes';
import { raizDaCotacao, idsQueNaoVieram, TEXTO_DE_OUTRO_SETOR } from './FormacaoFamilia';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';
import type { Formacao } from './DominioTipos';
import type { Livre } from './CotacoesFormularios';
import type { Database as BancoCot } from './banco/tipos.cotacoes';

type Proposta = BancoCot['public']['Tables']['cotacoes_propostas']['Row'];
type Aprovacao = BancoCot['public']['Tables']['cotacoes_aprovacoes']['Row'];

// ─── Constantes ──────────────────────────────────────────────────────────────
const SUPABASE_URL = 'https://qgemelnuqdilnggxmrdw.supabase.co';

const fmtR = (v: unknown) => {
  if (v == null || !isFinite(v as number) || isNaN(v as number)) return '—';
  return `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};
const fmtPct = (v: unknown) => {
  if (v == null || !isFinite(v as number) || isNaN(v as number)) return '—';
  return `${Number(v).toFixed(1)}%`;
};

function calcItem(item: Livre, params: Livre) {
  const qt             = Number(item.qt)             || 1;
  const custo_unit     = Number(item.custo_unit)     || 0;
  const ipi_pct        = Number(item.ipi_pct)        || 0;
  const st_pct         = Number(item.st_pct)         || 0;
  const markup_pct     = Number(item.markup_pct)     || 0;
  const difal_pct      = Number(item.difal_pct)      || 0;
  const imposto_pct    = Number(item.imposto_pct)    || 0;
  const custo_fixo_pct = Number(item.custo_fixo_pct) || 0;
  const fx = item.moeda === 'DOLAR' ? (Number(params.ptax_dolar) || 5.85)
           : item.moeda === 'EURO'  ? (Number(params.ptax_euro)  || 6.40)
           : 1;
  const custoUnitBrl = custo_unit * (1 + ipi_pct / 100) * (1 + st_pct / 100) * fx;
  const custoTotal   = custoUnitBrl * qt;
  const valorUnit    = difal_pct < 100
    ? custoUnitBrl * (1 + markup_pct / 100) / (1 - difal_pct / 100)
    : 0;
  const valorTotal   = valorUnit * qt;
  const totalDifal   = valorTotal * (difal_pct / 100);
  const receitaBruta = custoUnitBrl * (1 + markup_pct / 100) * qt;
  const totalImposto = receitaBruta * (imposto_pct / 100);
  const margem       = receitaBruta - totalImposto - (custo_fixo_pct / 100 * receitaBruta) - custoTotal;
  const lucroPct     = (valorTotal - totalDifal) > 0 ? (margem / (valorTotal - totalDifal)) * 100 : 0;
  return { custoUnitBrl, custoTotal, valorUnit, valorTotal, totalDifal, totalImposto, margem, lucroPct };
}

// ─── Visibilidade por setor (pedido do usuário em 24/09/2026) ─────────────────
// Etapa 17, onda 6e (25/12/2026): quem vê cada formação é regra do BANCO, não da tela: cada um vê as suas e as do setor, Admin e gerentes veem todas. Só eles marcam o setor.
// Setor marcado: 'Comercial' | 'Licitações' | RESERVADO (não abre pela ligação com card ou licitação) | null (vale o setor de quem criou a primeira versão). Vale para a formação inteira.
export const RESERVADO = 'reservado';
export const SETORES_COTACAO = ['Comercial', 'Licitações'];

const STATUS_CORES: Record<string, { label: string }> = {
  rascunho:          { label:'Rascunho' },
  ativa:             { label:'Ativa' },
  aprovada:          { label:'Aprovada' },
  proposta_gerada:   { label:'Proposta Gerada' },
  vinculada:         { label:'Vinculada' },
  cancelada:         { label:'Cancelada' },
};

function StatusBadge({ status }: { status?: string }) {
  const cfg = STATUS_CORES[status!] || { label: status || '—' };
  return <SeloVn tom={tomDaCotacao(status)}>{cfg.label}</SeloVn>;
}

// ─── Modal de Desconto / Proposta ────────────────────────────────────────────
// ─── GERADOR DE HTML DA PROPOSTA FINAL ───────────────────────────────────────
function gerarPropostaHTML(cotacao: Formacao, proposta: Proposta, { orgaoCliente, validade, refPv, formato, prazoEntrega, incluirFotos = true, descricaoServico }: Livre) {
  // a proposta é aberta como página do próprio sistema: tudo o que foi digitado entra como texto
  cotacao = escDados(cotacao); proposta = escDados(proposta);
  [orgaoCliente, validade, refPv, prazoEntrega, descricaoServico] = escDados([orgaoCliente, validade, refPv, prazoEntrega, descricaoServico]);
  const prms     = cotacao.parametros_globais || {};
  const itens    = cotacao.itens || [];
  const results  = itens.map((it: Livre) => calcItem(it, prms));
  // total já × quantidade do item/subgrupo (produto = 1 unidade) — FormacaoCalculo.ts
  const totalBruto = estruturaFormacao(itens, prms, calcItem).geral.totVendas;
  const descPct  = proposta?.desconto_pct || 0;
  // Sempre recalcula a partir dos itens ATUAIS da cotação (não confia no
  // valor_com_desconto salvo na proposta) — se a cotação foi corrigida depois
  // de gerar a proposta, o valor exibido/cobrado reflete o preço certo, com
  // o mesmo % de desconto que foi aprovado.
  const totalLiq = totalBruto * (1 - descPct/100);
  const descVal  = totalBruto - totalLiq;
  const dataHoje = new Date().toLocaleDateString('pt-BR');
  const empresa  = cotacao.empresa || 'ACN';
  const logoBase = 'https://spinsc.github.io/ACN/';
  const apl = window.location.hostname === 'localhost' ? '/' : logoBase;

  const fmtBRL = (v: unknown) => Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});

  // A proposta ao cliente mostra UMA linha consolidada (a descrição do
  // serviço/produto, editável pelo vendedor na emissão) em vez do
  // detalhamento interno de itens/insumos usado para compor o preço —
  // esse detalhamento é informação de custo interna, não deve ir ao cliente.
  const descricaoLinha = descricaoServico || cotacao.nome || 'Serviço/Produto proposto';
  const linhasItens = `
      <tr>
        <td>${descricaoLinha}</td>
        <td style="text-align:center">1</td>
        <td style="text-align:center">—</td>
        <td style="text-align:right">${fmtBRL(totalBruto)}</td>
        <td style="text-align:right"><strong>${fmtBRL(totalBruto)}</strong></td>
      </tr>`;

  // Fotos dos produtos — inclusão opcional, escolhida pelo vendedor na emissão
  const todasFotos = incluirFotos ? itens.flatMap((it: Livre) => Array.isArray(it.fotos) ? it.fotos : []).slice(0, 6) : [];
  const fotosHTML = todasFotos.length > 0 ? `
  <div class="bloco">
    <h2>&#128247; Fotos do Produto</h2>
    <div style="display:flex;flex-wrap:wrap;gap:12px">
      ${todasFotos.map((url: unknown) => `<img src="${url}" style="height:120px;object-fit:cover;border-radius:6px;border:1px solid #c5ced5" />`).join('')}
    </div>
    ${itens.some((it: Livre) => it.catalogo_url) ? `<p style="margin-top:8px;font-size:9pt"><a href="${itens.find((it: Livre)=>it.catalogo_url)?.catalogo_url}" target="_blank" style="color:#0f5f78">&#128196; Ver cat\u00e1logo completo do produto</a></p>` : ''}
  </div>` : '';

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Proposta Comercial — ${cotacao.numero_cotacao || ''}</title>
  <style>
    * { box-sizing:border-box; margin:0; padding:0; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
    body { font-family:${LETRA_DO_PAPEL}; color:#14222b; font-size:11pt; }
    .page { max-width:780px; margin:0 auto; padding:32px 28px; }
    .header { display:flex; justify-content:space-between; align-items:center; border-bottom:3px solid #0f5f78; padding-bottom:16px; margin-bottom:22px; }
    .logos { display:flex; align-items:center; gap:16px; }
    .logos img { height:44px; object-fit:contain; }
    .header-info { text-align:right; }
    .header-info h1 { font-size:17pt; font-weight:800; color:#0f5f78; }
    .header-info p { font-size:9pt; color:#52606b; }
    .bloco { background:#f7f9fa; border:1px solid #d8e0e5; border-radius:8px; padding:14px 18px; margin-bottom:16px; }
    .bloco h2 { font-size:9pt; font-weight:800; color:#52606b; text-transform:uppercase; letter-spacing:.5px; margin-bottom:10px; }
    .grade { display:grid; grid-template-columns:1fr 1fr 1fr; gap:10px; }
    .grade .campo label { font-size:8pt; color:#52606b; font-weight:700; }
    .grade .campo p { font-size:11pt; font-weight:600; color:#14222b; }
    table { width:100%; border-collapse:collapse; margin-bottom:16px; }
    thead { background:#e7f2f5; color:#0b3f50; border-bottom:2px solid #0f5f78; }
    thead th { padding:8px 10px; font-size:9pt; font-weight:600; }
    tbody tr:nth-child(even) { background:#f7f9fa; }
    tbody td { padding:7px 10px; font-size:10pt; border-bottom:1px solid #d8e0e5; }
    .total-row { background:#0f5f78 !important; color:#fff; }
    .total-row td { padding:9px 10px; font-weight:800; font-size:11pt; }
    .financeiro { display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-bottom:16px; }
    .fin-card { border:1px solid #d8e0e5; border-radius:8px; padding:12px 14px; text-align:center; }
    .fin-card.destaque { background:#0f5f78; color:#fff; border-color:#0f5f78; }
    .fin-card label { font-size:8pt; font-weight:700; display:block; margin-bottom:4px; }
    .fin-card span { font-size:16pt; font-weight:800; }
    .rodape { border-top:2px solid #d8e0e5; padding-top:16px; margin-top:8px; font-size:9pt; color:#52606b; display:flex; justify-content:space-between; align-items:flex-end; }
    .assinatura { border-top:1px solid #14222b; width:200px; text-align:center; padding-top:6px; font-size:9pt; }
    @media print {
      body { font-size:10pt; }
      .page { padding:18px 14px; }
      @page { size:A4; margin:15mm; }
    }
  </style>
</head>
<body>
<div class="page">
  <!-- HEADER -->
  <div class="header">
    <div class="logos">
      <img src="${apl}logo.svg" alt="${empresa}" onerror="this.style.display='none'" />
    </div>
    <div class="header-info">
      <h1>PROPOSTA COMERCIAL</h1>
      <p>Nº ${cotacao.numero_cotacao || '—'} · ${dataHoje}</p>
      <p>${empresa}</p>
    </div>
  </div>

  <!-- DADOS DO CLIENTE -->
  <div class="bloco">
    <h2>Dados do Cliente</h2>
    <div class="grade">
      <div class="campo">
        <label>ÓRGÃO / CLIENTE</label>
        <p>${orgaoCliente || cotacao.orgao_cliente || '—'}</p>
      </div>
      <div class="campo">
        <label>REFERÊNCIA</label>
        <p>${cotacao.opl_numero || refPv || '—'}</p>
      </div>
      <div class="campo">
        <label>VALIDADE DA PROPOSTA</label>
        <p>${validade || '30'} dias</p>
      </div>
      ${prazoEntrega ? `<div class="campo"><label>PRAZO DE ENTREGA</label><p>${prazoEntrega}</p></div>` : ''}
    </div>
  </div>

  <!-- PRODUTOS -->
  <div class="bloco">
    <h2>Produtos e Serviços</h2>
    <table>
      <thead>
        <tr>
          <th style="text-align:left">Descrição</th>
          <th style="text-align:center">Qtd</th>
          <th style="text-align:center">Unid.</th>
          <th style="text-align:right">Valor Unit.</th>
          <th style="text-align:right">Total</th>
        </tr>
      </thead>
      <tbody>
        ${linhasItens}
        ${descVal > 0.005 ? `
        <tr>
          <td colspan="4" style="text-align:right">Valor Total</td>
          <td style="text-align:right">${fmtBRL(totalBruto)}</td>
        </tr>
        <tr>
          <td colspan="4" style="text-align:right">Desconto</td>
          <td style="text-align:right;color:#9c1b18">- ${fmtBRL(descVal)}</td>
        </tr>
        <tr class="total-row">
          <td colspan="4" style="text-align:right">VALOR TOTAL COM DESCONTO</td>
          <td style="text-align:right">${fmtBRL(totalLiq)}</td>
        </tr>` : `
        <tr class="total-row">
          <td colspan="4" style="text-align:right">VALOR TOTAL</td>
          <td style="text-align:right">${fmtBRL(totalLiq)}</td>
        </tr>`}
      </tbody>
    </table>
  </div>

  <!-- FOTOS -->
  ${fotosHTML}

  <!-- VALOR FINAL -->
  <div class="financeiro">
    ${descVal > 0.005 ? `
    <div class="fin-card">
      <label>VALOR TOTAL</label>
      <span>${fmtBRL(totalBruto)}</span>
    </div>
    <div class="fin-card destaque">
      <label>VALOR COM DESCONTO</label>
      <span>${fmtBRL(totalLiq)}</span>
    </div>` : `
    <div class="fin-card destaque" style="grid-column:span 2">
      <label>VALOR DA PROPOSTA</label>
      <span>${fmtBRL(totalLiq)}</span>
    </div>`}
  </div>

  <!-- RODAPÉ -->
  <div class="rodape">
    <div>
      <p>Proposta válida por <strong>${validade || '30'} dias</strong> a partir de ${dataHoje}.</p>
      ${prazoEntrega ? `<p style="margin-top:4px">Prazo de entrega: <strong>${prazoEntrega}</strong>.</p>` : ''}
      <p style="margin-top:4px">Preços sujeitos a alteração após o prazo de validade.</p>
    </div>
    <div class="assinatura">
      <p>${cotacao.criado_por || ''}</p>
      <p>Responsável Comercial</p>
    </div>
  </div>
</div>
${formato === 'pdf' ? '<script>window.onload=()=>{window.print();}<\/script>' : ''}
</body>
</html>`;
}

// ─── Modal para emitir proposta final (HTML / PDF) ────────────────────────────
function ModalEmitirProposta({ cotacao, proposta, onClose, aoGravar }: { cotacao: Formacao; proposta: Proposta; onClose: () => void; /** o prazo novo foi gravado */ aoGravar: () => void }) {
  const [orgaoCliente, setOrgaoCliente] = useState(cotacao.orgao_cliente || '');
  const [validade,     setValidade]     = useState('30');
  const [refPv,        setRefPv]        = useState(cotacao.opl_numero || '');
  const [formato,      setFormato]      = useState<'html'|'pdf'>('html');
  const [prazoEntrega, setPrazoEntrega] = useState(proposta?.prazo_entrega || '');
  const [incluirFotos, setIncluirFotos] = useState(true);
  const [emailCliente, setEmailCliente] = useState('');
  // Descrição da linha do serviço/produto mostrada ao cliente — pré-preenchida
  // com o título da cotação, mas o vendedor pode renomear antes de emitir.
  const [descricaoServico, setDescricaoServico] = useState(cotacao.nome || '');

  const getHTML = (fmt = formato) =>
    gerarPropostaHTML(cotacao, proposta, { orgaoCliente, validade, refPv, formato: fmt, prazoEntrega, incluirFotos, descricaoServico });

  const emitir = () => {
    const html = getHTML();
    const win = window.open('', '_blank');
    if (!win) { alert('Permita pop-ups para gerar a proposta.'); return; }
    win.document.write(html);
    win.document.close();
    if (proposta?.id && prazoEntrega !== (proposta?.prazo_entrega || '')) {
      // Etapa 7.60 (07/10/2026): o erro era ignorado — a proposta saía com o prazo novo e o registro ficava com o antigo
      supabase.from('cotacoes_propostas').update({ prazo_entrega: prazoEntrega }).eq('id', proposta.id)
        .then(({ error }) => { if (error) alert('A proposta foi aberta, mas o novo prazo de entrega NÃO foi gravado (' + error.message + ').'); else aoGravar(); });
    }
    onClose();
  };

  const prms = cotacao.parametros_globais || {};
  const itens = cotacao.itens || [];
  // Sempre recalculado a partir dos itens atuais — ver mesmo comentário em gerarPropostaHTML.
  const totalLiq = estruturaFormacao(itens, prms, calcItem).geral.totVendas * (1 - (proposta?.desconto_pct || 0) / 100);

  const enviarEmail = () => {
    if (!emailCliente.trim()) { alert('Informe o e-mail do cliente.'); return; }
    const assunto = encodeURIComponent(`Proposta Comercial ${cotacao.numero_cotacao || ''} — ACN`);
    const corpo = encodeURIComponent(
      `Prezado(a),

Segue nossa proposta comercial.

Número: ${cotacao.numero_cotacao || ''}
Valor: ${Number(totalLiq).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}
Validade: ${validade} dias

Atenciosamente,
${cotacao.criado_por || 'ACN'}`
    );
    window.open(`mailto:${emailCliente.trim()}?subject=${assunto}&body=${corpo}`, '_blank');
  };

  return (
    <JanelaVn classeFundo="acn-cot-overlay acn-cot-ov-emitir" tamanho="media" titulo="Emitir proposta final ao cliente" nome="Emitir Proposta Final ao Cliente"
      sub={[cotacao.numero_cotacao, cotacao.nome].filter(Boolean).join(' · ')} onFechar={onClose}
      rodape={<>
        <Botao variante="primario" icone={formato === 'pdf' ? mdiPrinterOutline : mdiWeb} onClick={emitir}>{formato === 'pdf' ? 'Gerar PDF' : 'Gerar HTML'}</Botao>
        <Botao onClick={onClose}>Cancelar</Botao>
      </>}>
      <div className="acn-cad-form">
        <div className="acn-cad-largo">
          <label className="acn-label" htmlFor="cot-orgao">Órgão / cliente</label>
          <input id="cot-orgao" className="acn-input" value={orgaoCliente} onChange={e=>setOrgaoCliente(e.target.value)} placeholder="Nome do órgão ou cliente..." />
        </div>
        <div className="acn-cad-largo">
          <label className="acn-label" htmlFor="cot-descricao">Descrição do serviço/produto (como aparece na proposta)</label>
          <input id="cot-descricao" className="acn-input" value={descricaoServico} onChange={e=>setDescricaoServico(e.target.value)} placeholder="Ex: Reforma cela PCSC Palhoça" />
        </div>
        <div>
          <label className="acn-label" htmlFor="cot-validade">Validade (dias)</label>
          <input id="cot-validade" className="acn-input" type="number" min={1} value={validade} onChange={e=>setValidade(e.target.value)} />
        </div>
        <div>
          <label className="acn-label" htmlFor="cot-ref">Ref. OP/OS/PV</label>
          <input id="cot-ref" className="acn-input" value={refPv} onChange={e=>setRefPv(e.target.value)} placeholder="Número da OP, OS ou PV..." />
        </div>
        <div>
          <label className="acn-label" htmlFor="cot-prazo-final">Prazo de entrega</label>
          <input id="cot-prazo-final" className="acn-input" value={prazoEntrega} onChange={e=>setPrazoEntrega(e.target.value)} placeholder="Ex: 15 dias úteis" />
        </div>
        <fieldset className="acn-cad-largo acn-cad-grupo">
          <legend className="acn-label">Formato de saída</legend>
          <div className="acn-cot-formatos">
            {([['html','HTML', mdiWeb],['pdf','PDF', mdiPrinterOutline]] as const).map(([val,lbl,ic])=>(
              <label key={val} className={'acn-cot-formato' + (formato===val ? ' on' : '')}>
                <input type="radio" name="formato" value={val} checked={formato===val} onChange={()=>setFormato(val)} />
                <Icone path={ic} size={16} /> {lbl}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="acn-cot-check acn-cad-largo">
          <input type="checkbox" checked={incluirFotos} onChange={e=>setIncluirFotos(e.target.checked)} />
          <Icone path={mdiCameraOutline} size={16} /> Incluir fotos do produto e link do catálogo na proposta
        </label>
      </div>
      <ParteVn titulo="Enviar por e-mail">
        <div className="acn-pcp-caixa acn-cot-envio">
          <input className="acn-input" value={emailCliente} onChange={e=>setEmailCliente(e.target.value)} placeholder="email@cliente.com.br" aria-label="E-mail do cliente" type="email" />
          <Botao icone={mdiEmailOutline} onClick={enviarEmail}>Enviar</Botao>
        </div>
      </ParteVn>
    </JanelaVn>
  );
}

function ModalDesconto({ cotacao, currentUser, onClose, onSalvo, verCustos, verMarkup }: { cotacao: Formacao; currentUser: UsuarioLogado; onClose: () => void; onSalvo: (c?: Livre) => unknown; verCustos?: boolean; verMarkup?: boolean; pedirAprovacao?: boolean }) {
  const [desconto, setDesconto] = useState(0);
  const [obs,      setObs]      = useState('');
  const [prazoEntrega, setPrazoEntrega] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [modo, setModo]         = useState('proposta'); // 'proposta' | 'aprovacao'
  const emAcao = useRef(false);   // 7.60: o clique duplo gravava a proposta (ou o pedido de aprovação) duas vezes

  const prms      = cotacao.parametros_globais || {};
  const itens     = cotacao.itens || [];
  const { totVendas, totImposto } = estruturaFormacao(itens, prms, calcItem).geral;   // × quantidades
  const maxDesc    = Number(cotacao.desconto_maximo_pct) || 0;
  const valorDesc  = totVendas * desconto / 100;
  const valorFinal = totVendas - valorDesc;

  // Sem teto configurado (maxDesc <= 0) não significa "sem limite" — significa
  // que nenhum desconto tem aprovação automática, então qualquer desconto > 0
  // precisa passar por aprovação. Evita a brecha de dar até 50% de desconto
  // sem ninguém saber quando o campo "Desconto Máximo" nunca foi preenchido.
  const precisaAprovacao = desconto > 0 && (maxDesc <= 0 || desconto > maxDesc);

  const salvar = async () => {
    if (emAcao.current) return;
    emAcao.current = true;
    try { await salvarInterno(); } finally { emAcao.current = false; }
  };
  const salvarInterno = async () => {
    setSalvando(true);
    if (precisaAprovacao) {
      // Envia para aprovação
      const { error } = await supabase.from('cotacoes_aprovacoes').insert([{
        cotacao_id:          cotacao.id,
        cotacao_nome:        cotacao.nome,
        numero_cotacao:      cotacao.numero_cotacao,
        solicitado_por:      currentUser?.email,
        desconto_pct:        desconto,
        motivo:              obs,
        status:              'pendente',
        crm_oportunidade_id: cotacao.crm_oportunidade_id || null,
      }]);
      if (error) { alert('Erro: ' + error.message); setSalvando(false); return; }
      alert(`Solicitação de aprovação enviada! Desconto de ${desconto}% aguardando aprovação.`);
      onSalvo && onSalvo();
      onClose();
    } else {
      // Salva proposta diretamente
      const { error } = await supabase.from('cotacoes_propostas').insert([{
        cotacao_id:          cotacao.id,
        cotacao_nome:        cotacao.nome,
        opl_numero:          cotacao.opl_numero || null,
        desconto_pct:        desconto,
        valor_total:         totVendas,
        valor_com_desconto:  valorFinal,
        prazo_entrega:       prazoEntrega.trim() || null,
        criado_por:          currentUser?.email,
        observacoes:         obs,
      }]);
      if (error) { alert('Erro: ' + error.message); setSalvando(false); return; }
      // Atualiza status
      const { error: erroStatus } = await supabase.from('cotacoes_precos').update({ status: 'proposta_gerada' }).eq('id', cotacao.id);
      // 7.60: o erro era ignorado e o aviso dizia só "Proposta salva!" com a cotação ainda no status antigo
      alert(erroStatus ? 'Proposta salva, mas o status da cotação NÃO foi atualizado para "Proposta Gerada" (' + erroStatus.message + ').' : 'Proposta salva!');
      onSalvo && onSalvo();
      onClose();
    }
    setSalvando(false);
  };

  return (
    <JanelaVn classeFundo="acn-cot-overlay acn-cot-ov-desc" tamanho="pequena" titulo="Gerar proposta" nome="Gerar Proposta" sub={<>{cotacao.numero_cotacao} · {cotacao.nome}</>} onFechar={onClose}
      rodape={<>
        <Botao variante="primario" icone={precisaAprovacao ? mdiSendOutline : mdiContentSaveOutline} onClick={salvar} disabled={salvando || (precisaAprovacao && !obs.trim())}>
          {salvando ? 'Salvando...' : precisaAprovacao ? 'Enviar para Aprovação' : 'Gerar Proposta'}
        </Botao>
        <Botao onClick={onClose}>Cancelar</Botao>
      </>}>
      <div className="acn-cad-form acn-cad-uma">
        {/* valor de venda e impostos */}
        <div className="acn-pcp-caixa">
          <LinhaVn nome="Valor de Venda"><b className="acn-cad-valor">{fmtR(totVendas)}</b></LinhaVn>
          <LinhaVn nome="Impostos">{fmtR(totImposto)}</LinhaVn>
        </div>

        {/* o desconto vai até o limite configurado na formação */}
        <div>
          <div className="acn-cot-linha-val">
            <label className="acn-label" htmlFor="cot-desconto">Desconto (%)</label>
            <b className="acn-cad-valor">{desconto}%</b>
          </div>
          <input id="cot-desconto" type="range" min={0}
            max={maxDesc > 0 ? maxDesc : 50}
            step={maxDesc > 0 ? Math.min(0.5, maxDesc / 10) : 0.5}
            value={desconto}
            onChange={e => setDesconto(Number(e.target.value))}
            className="acn-cot-range" />
          <div className="acn-cot-escala">
            <span>0%</span>
            {maxDesc > 0
              ? <><span>{(maxDesc / 2).toFixed(1)}%</span><span>{maxDesc}%</span></>
              : <><span>25%</span><span>50%</span></>}
          </div>
        </div>

        <div className="acn-pcp-caixa">
          <LinhaVn nome="Desconto">- {fmtR(valorDesc)}</LinhaVn>
          <LinhaVn nome={<b>Valor Final</b>} tom={precisaAprovacao ? 'ruim' : undefined}><b className="acn-cad-valor">{fmtR(valorFinal)}</b></LinhaVn>
          {precisaAprovacao && (
            <Faixa tom="erro">
              Desconto acima do limite. Esta proposta precisará de <strong>aprovação do gestor</strong>.
            </Faixa>
          )}
        </div>

        <div>
          <label className="acn-label" htmlFor="cot-prazo">Prazo de Entrega</label>
          <input id="cot-prazo" className="acn-input" value={prazoEntrega} onChange={e => setPrazoEntrega(e.target.value)} placeholder="Ex: 15 dias úteis" />
        </div>
        <div>
          <label className="acn-label" htmlFor="cot-obs">{precisaAprovacao ? 'Justificativa (obrigatória)' : 'Observações (opcional)'}</label>
          <textarea id="cot-obs" className="acn-input acn-cot-obs" value={obs} onChange={e => setObs(e.target.value)}
            placeholder={precisaAprovacao ? 'Explique o motivo do desconto extra...' : 'Observações para o cliente...'}
            rows={3} />
        </div>
      </div>
    </JanelaVn>
  );
}

// ─── A cotação aberta: na janela (Ver, da Tabela) ou ao lado da Lista ─────────
function CotacaoAberta({ cotacao, currentUser, verCustos, verFornec, verMarkup, leitura, relendo = false, naoLida = false, quemVe,
  onClose, aoSairLida, onAbrirDesconto, onEmitir, onOpenCrm, recarregar }: { cotacao: Formacao; currentUser: UsuarioLogado; verCustos: boolean; verFornec: boolean; verMarkup: boolean;
  /** muda quando uma proposta ou uma aprovação foi gravada por outra janela: relê as duas listas */ leitura: number;
  /** a lista está sendo relida: os botões esperam a situação de agora */ relendo?: boolean; naoLida?: boolean;
  /** o campo que diz quem vê a formação, só para Admin e gerentes */ quemVe?: React.ReactNode;
  /** só na janela: fechar */ onClose?: () => void; /** só ao lado da Lista: sair dela depois de ver a novidade */ aoSairLida?: () => void;
  onAbrirDesconto: () => unknown; onEmitir: (proposta: Proposta) => void; onOpenCrm?: (opId: string) => unknown;
  /** relê a lista; `mudou` é o que acabou de ser gravado, para a ficha não depender de a releitura dar certo */ recarregar: (mudou?: Partial<Formacao>) => unknown }) {
  const [propostas,   setPropostas]   = useState<Proposta[]>([]);
  const [aprovacoes,  setAprovacoes]  = useState<Aprovacao[]>([]);
  const [opBusca,     setOpBusca]     = useState('');
  const [opOpts,      setOpOpts]      = useState<Opl[]>([]);
  const [buscandoOp,  setBuscandoOp]  = useState(false);
  const [vinculando,  setVinculando]  = useState(false);
  const [erroOp,      setErroOp]      = useState('');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [erroLeitura, setErroLeitura] = useState('');   // 7.60: leitura que falha não pode parecer "sem propostas"
  const emAcaoRef = useRef(false);   // 7.60: vincular, desvincular e responder uma vez só (o clique duplo gravava duas vezes)

  const isAdmin  = ['Admin','Gerente','Gerente Comercial'].includes(perfilComPoderes(currentUser));
  // Aprovar cotação: só gerentes de verdade (a equipe comercial não aprova)
  const podeAprovar = ['Admin','Gerente','Gerente Comercial'].includes(currentUser?.perfil);

  useVistoAoSair(naoLida && !!aoSairLida, () => aoSairLida?.());

  useEffect(() => {
    let vivo = true;
    setErroLeitura('');
    supabase.from('cotacoes_propostas').select('*')
      .eq('cotacao_id', cotacao.id).order('criado_em', { ascending: false })
      .then(({ data, error }) => { if (!vivo) return; if (error) setErroLeitura(error.message); else setPropostas(data || []); });
    supabase.from('cotacoes_aprovacoes').select('*')
      .eq('cotacao_id', cotacao.id).order('solicitado_em', { ascending: false })
      .then(({ data, error }) => { if (!vivo) return; if (error) setErroLeitura(error.message); else setAprovacoes(data || []); });
    return () => { vivo = false; };
  }, [cotacao.id, leitura]);

  const umaVezDetalhe = async (fn: () => Promise<unknown>) => {
    if (emAcaoRef.current) return;
    emAcaoRef.current = true;
    try { return await fn(); } finally { emAcaoRef.current = false; }
  };

  const vezDaBusca = useRef(0);   // a resposta de um texto que já mudou não vale
  const buscarOp = (texto: string) => {
    const minha = ++vezDaBusca.current;
    setOpBusca(texto);
    clearTimeout(timerRef.current!);
    if (!texto || texto.length < 2) { setOpOpts([]); setErroOp(''); setBuscandoOp(false); return; }
    timerRef.current = setTimeout(async () => {
      setBuscandoOp(true);
      const { data, error } = await supabase.from('oples')
        .select('id, opl, cliente_nome, status_geral')
        .ilike('opl', `%${texto}%`).limit(8);
      if (minha !== vezDaBusca.current) return;
      setErroOp(error ? error.message : '');
      setOpOpts(data || []);
      setBuscandoOp(false);
    }, 260);
  };

  const vincularOp = (op: Opl) => umaVezDetalhe(async () => {
    setVinculando(true);
    const novoRow = { opl_id: op.id, opl_numero: op.opl, status: 'vinculada' };
    const { error } = await supabase.from('cotacoes_precos').update(novoRow).eq('id', cotacao.id);
    // 7.60: o erro era ignorado — a janela fechava como se tivesse vinculado e o histórico de alterações registrava uma mudança que não houve
    if (error) { alert('Não foi possível vincular a OP: ' + error.message); setVinculando(false); return; }
    logChange({ module: 'cotacoes', entityType: 'cotacoes_precos', entityId: cotacao.id, changeType: 'UPDATE',
      oldRow: cotacao, newRow: { ...cotacao, ...novoRow }, user: currentUser });
    setOpBusca('');
    setOpOpts([]);
    setVinculando(false);
    recarregar && recarregar(novoRow);
    onClose?.();
  });

  const desvincularOp = () => umaVezDetalhe(async () => {
    const { error } = await supabase.from('cotacoes_precos').update({ opl_id: null, opl_numero: null }).eq('id', cotacao.id);
    if (error) { alert('Não foi possível desvincular a OP: ' + error.message); return; }   // 7.60: o erro era ignorado
    recarregar && recarregar({ opl_id: null, opl_numero: null });
    onClose?.();
  });

  // Decisão do usuário em 12/10/2026 (pergunta guardada de 07/10): o "Responder" do detalhe virou dois botões, "Aprovar" e "Rejeitar", como no painel de aprovações. Antes a decisão
  // saía do TEXTO digitado: qualquer resposta com "rej" dentro virava rejeição, até "aprovado, sem rejeições". Aprovar não pergunta nada (resposta fixa, como no painel); rejeitar
  // pede o motivo e, se a pessoa cancelar a janela, NÃO rejeita (no painel, cancelar rejeitava do mesmo jeito — corrigido junto, 13/10/2026).
  const responderSolicitacao = (aprov: Aprovacao, status: string) => umaVezDetalhe(async () => {
    if (!podeAprovar) return;
    let mudou: Partial<Formacao> | undefined;
    let resposta = 'Aprovado pelo gestor.';
    if (status === 'rejeitado') {
      const motivo = await pedirTexto('Motivo da rejeição:');
      if (motivo === null) return;
      resposta = motivo.trim() || 'Rejeitado.';
    }
    const { error: erroAprov } = await supabase.from('cotacoes_aprovacoes').update({
      status, aprovado_por: currentUser?.email, aprovado_em: new Date().toISOString(), resposta: resposta,
    }).eq('id', aprov.id);
    // 7.60: os dois passos ignoravam o erro — a tela seguia como se a resposta tivesse sido gravada
    if (erroAprov) { alert('Não foi possível registrar a resposta: ' + erroAprov.message); return; }
    if (status === 'aprovado') {
      const { error: erroCot } = await supabase.from('cotacoes_precos').update({ status: 'aprovada' }).eq('id', cotacao.id);
      if (erroCot) {
        // a aprovação não pode ficar "aprovada" com a cotação parada no status antigo: devolve a solicitação para pendente
        const { error: erroVolta } = await supabase.from('cotacoes_aprovacoes').update({ status: 'pendente', aprovado_por: null, aprovado_em: null, resposta: null }).eq('id', aprov.id);
        alert('Não foi possível aprovar a cotação (' + erroCot.message + ').' + (erroVolta
          ? '\n\nATENÇÃO: a solicitação ficou marcada como aprovada, mas a cotação não mudou de status. Avise o suporte para conferir.'
          : ' A solicitação voltou a ficar pendente.'));
      } else {
        mudou = { status: 'aprovada' };
        logChange({ module: 'cotacoes', entityType: 'cotacoes_precos', entityId: cotacao.id, changeType: 'UPDATE',
          oldRow: cotacao, newRow: { ...cotacao, status: 'aprovada' }, user: currentUser });
      }
    }
    const { data, error: erroRelida } = await supabase.from('cotacoes_aprovacoes').select('*')
      .eq('cotacao_id', cotacao.id).order('solicitado_em', { ascending: false });
    if (erroRelida) setErroLeitura(erroRelida.message); else setAprovacoes(data || []);
    recarregar && recarregar(mudou);
  });

  const prms      = cotacao.parametros_globais || {};
  const itens     = cotacao.itens || [];
  const results   = itens.map((it: Livre) => calcItem(it, prms));
  // Totais pela mesma estrutura da Formação de Preços (× quantidade do
  // item/subgrupo; produto = 1 unidade) — ver FormacaoCalculo.ts. A margem é a
  // real (já líquida de imposto e custo fixo), não apenas venda-custo.
  const geralF    = estruturaFormacao(itens, prms, calcItem).geral;
  const totVendas = geralF.totVendas;
  const totCusto  = geralF.totCustos;
  const margem    = geralF.totMargem;
  const margemPct = geralF.lucroPct;

  const impostoPct = totVendas > 0 ? (geralF.totImposto / totVendas * 100) : (prms.imposto_pct || 0);
  const parado = relendo || vinculando;

  const sub = (
    <span className="acn-cot-det-meta">
      <span>{cotacao.tipo} · {cotacao.empresa}</span>
      {cotacao.orgao_cliente && <span>{cotacao.orgao_cliente}</span>}
      {cotacao.opl_numero && <span><Icone path={mdiLinkVariant} size={14} /> OP: {cotacao.opl_numero}</span>}
    </span>
  );
  const botaoProposta = <Botao variante="primario" icone={mdiCashMultiple} onClick={() => onAbrirDesconto && onAbrirDesconto()}>Gerar Proposta / Desconto</Botao>;
  const botaoCrm = cotacao.crm_oportunidade_id && <Botao icone={mdiBankOutline} onClick={() => onOpenCrm && onOpenCrm(cotacao.crm_oportunidade_id!)}>Ver no CRM</Botao>;

  const corpo = (
    <>
      <DadosVn dados={[
        { rotulo: 'Preço de venda', valor: fmtR(totVendas) }, { rotulo: '% impostos', valor: impostoPct > 0 ? `${impostoPct.toFixed(1)}%` : '—' },
        ...(verCustos ? [{ rotulo: 'Custo total', valor: fmtR(totCusto) }, { rotulo: 'Margem', valor: <>{fmtR(margem)} ({fmtPct(margemPct)})</> }] : []),
      ]} />

      {erroLeitura && (
        <Faixa tom="erro">Não foi possível ler as propostas e as solicitações de aprovação desta cotação ({erroLeitura}). Isso não quer dizer que não existam — o que aparece abaixo pode estar incompleto.</Faixa>
      )}

      {aprovacoes.length > 0 && (
        <ParteVn titulo="Solicitações de aprovação">
          <div className="acn-cad-cartoes">
            {aprovacoes.map(a => (
              <div key={a.id} className="acn-cot-aprov" data-tom={a.status === 'pendente' ? 'atencao' : undefined}>
                <div className="acn-cot-aprov-topo">
                  <b>Desconto: {a.desconto_pct}%</b>
                  <SeloVn tom={a.status==='aprovado' ? 'bom' : a.status==='rejeitado' ? 'neutro' : 'atencao'} icone={a.status==='aprovado' ? mdiCheckCircleOutline : a.status==='rejeitado' ? mdiCloseCircleOutline : mdiTimerSand}>{a.status}</SeloVn>
                </div>
                <div className="acn-ajuda">Por: {a.solicitado_por} · {new Date(a.solicitado_em!).toLocaleString('pt-BR')}</div>
                {a.motivo && <div>Motivo: {a.motivo}</div>}
                {a.resposta && <div>Resposta: <Linkify text={a.resposta} /> (por {a.aprovado_por})</div>}
                {podeAprovar && a.status === 'pendente' && (
                  <div className="acn-cot-aprov-acoes">
                    <Botao variante="primario" icone={mdiCheck} disabled={parado} onClick={() => responderSolicitacao(a, 'aprovado')}>Aprovar</Botao>
                    <Botao variante="perigo-sec" icone={mdiClose} disabled={parado} onClick={() => responderSolicitacao(a, 'rejeitado')}>Rejeitar</Botao>
                  </div>
                )}
              </div>
            ))}
          </div>
        </ParteVn>
      )}

      {propostas.length > 0 && (
        <ParteVn titulo="Propostas geradas">
          <div className="acn-cad-cartoes">
            {propostas.map(p => (
              <div key={p.id} className="acn-cot-prop">
                <div className="acn-cot-prop-topo">
                  <div>
                    <b className="acn-cad-valor">{fmtR(p.valor_com_desconto)}</b>
                    {p.desconto_pct! > 0 && <span className="acn-ajuda"> ({p.desconto_pct}% de desconto)</span>}
                  </div>
                  <Botao pequeno icone={mdiFileDocumentOutline} onClick={() => onEmitir(p)}>Emitir</Botao>
                </div>
                <div className="acn-ajuda">
                  Total sem desconto: {fmtR(p.valor_total)} · por {p.criado_por} · {new Date(p.criado_em!).toLocaleString('pt-BR')}
                </div>
                {p.observacoes && <div>Obs: {p.observacoes}</div>}
              </div>
            ))}
          </div>
        </ParteVn>
      )}

      <ParteVn titulo={`Itens (${itens.length})`}>
        <div className="acn-rolagem">
          <table className="acn-tabela acn-densa acn-cot-itens">
            <thead>
              <tr>
                <th className="esq">Item</th>
                <th className="centro">Qt</th>
                {verFornec && <th className="esq">Fornecedor</th>}
                {verFornec && <th className="esq">Marca</th>}
                {verCustos && <th className="dir">Custo</th>}
                {verMarkup && <th className="dir">Markup</th>}
                <th className="dir">Preço Unit.</th>
                <th className="dir">Total</th>
              </tr>
            </thead>
            <tbody>
              {itens.map((it: Livre, i: number) => {
                const r = results[i];
                return (
                  <tr key={i}>
                    <td className="acn-cot-nome">
                      <b>{it.produto || '—'}</b>
                      {it.unidade && <small>{it.unidade}</small>}
                    </td>
                    <td className="centro">{it.qt || 1}</td>
                    {verFornec && <td>{it.fornecedor || '—'}</td>}
                    {verFornec && <td>{it.marca || '—'}</td>}
                    {verCustos && <td className="dir">{fmtR(r.custoTotal)}</td>}
                    {verMarkup && <td className="dir">{fmtPct(it.markup_pct)}</td>}
                    <td className="dir">{fmtR(r.valorUnit)}</td>
                    <td className="dir"><b>{fmtR(r.valorTotal)}</b></td>
                  </tr>
                );
              })}
              <tr className="acn-linha-total">
                <td colSpan={3 + (verFornec?2:0) + (verCustos?1:0) + (verMarkup?1:0)} className="dir">TOTAL</td>
                <td className="dir"><b>{fmtR(totVendas)}</b></td>
              </tr>
            </tbody>
          </table>
        </div>
      </ParteVn>

      {/* vincular grava na hora: não é mudança por salvar */}
      <div data-acn-nao-suja="" className="acn-pcp-duas">
        <ParteVn titulo="Vincular OP/OS">
          <div className="acn-pcp-caixa">
            {cotacao.opl_numero ? (
              <div className="acn-cot-opl-linha">
                <SeloVn tom="bom">OP Vinculada: {cotacao.opl_numero}</SeloVn>
                {isAdmin && <Botao variante="perigo-sec" pequeno disabled={parado} onClick={desvincularOp}>Desvincular</Botao>}
              </div>
            ) : (
              <div className="acn-cot-busca-op">
                <input className="acn-input" value={opBusca} disabled={parado} onChange={e => buscarOp(e.target.value)} placeholder="Buscar OP pelo número..." aria-label="Buscar OP pelo número" />
                {buscandoOp && <div className="acn-ajuda">Buscando...</div>}
                {erroOp && <Faixa tom="erro">Não foi possível buscar as OPs ({erroOp}).</Faixa>}
                {opOpts.length > 0 && (
                  <div className="acn-cot-sug">
                    {opOpts.map(op => (
                      <button type="button" key={op.id} className="acn-cot-sug-item" disabled={parado} onClick={() => vincularOp(op)}>
                        <b>{op.opl}</b>
                        <span>{op.cliente_nome}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </ParteVn>
        {quemVe && <ParteVn titulo="Quem vê esta formação"><div className="acn-pcp-caixa">{quemVe}<p className="acn-ajuda">Vale para todas as versões. Admin e gerentes veem sempre.</p></div></ParteVn>}
      </div>
    </>
  );

  if (onClose) return (
    <JanelaVn classeFundo="acn-cot-overlay acn-cot-ov-det" nome="Detalhe da cotação" titulo={cotacao.nome} selos={<StatusBadge status={cotacao.status!} />}
      sub={<>Cotação {cotacao.numero_cotacao || '—'}{sub}</>} acoes={botaoCrm} onFechar={onClose} rodape={<>{botaoProposta}<Botao onClick={onClose}>Fechar</Botao></>}>
      {corpo}
    </JanelaVn>
  );
  return (
    <div className="acn-cot-detalhe" data-teste="detalhe-da-cotacao">
      <TituloVn selos={<StatusBadge status={cotacao.status!} />} sub={<>Cotação {cotacao.numero_cotacao || '—'}{cotacao.criado_por && <> · por {cotacao.criado_por}</>}{cotacao.criado_em && <> · {new Date(cotacao.criado_em).toLocaleString('pt-BR')}</>}{sub}</>}>{cotacao.nome}</TituloVn>
      <AcoesVn fim={botaoCrm}>{botaoProposta}</AcoesVn>
      {corpo}
    </div>
  );
}

// ─── Painel de Aprovações Pendentes (para Admin/Gestor) ───────────────────────
function PainelAprovacoes({ currentUser, onClose }: { currentUser: UsuarioLogado; onClose: () => void }) {
  const [lista, setLista]   = useState<Aprovacao[]>([]);
  const [loading, setLoading] = useState(true);
  const [erroLeitura, setErroLeitura] = useState('');   // 7.60: leitura que falha não pode parecer "nenhuma aprovação pendente"
  const emAcaoRef = useRef(false);   // 7.60: aprovar/rejeitar uma vez só (o clique duplo gravava duas vezes)

  const carregar = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from('cotacoes_aprovacoes').select('*')
      .eq('status', 'pendente').order('solicitado_em', { ascending: false });
    if (error) { setErroLeitura(error.message); setLoading(false); return; }
    setErroLeitura('');
    setLista(data || []);
    setLoading(false);
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  const responder = async (aprov: Aprovacao, decisao: string) => {
    if (emAcaoRef.current) return;
    emAcaoRef.current = true;
    try {
      let resposta = 'Aprovado pelo gestor.';
      if (decisao === 'rejeitado') {
        // 13/10/2026: cancelar a janela do motivo não rejeita mais (antes rejeitava como "Rejeitado."); só rejeita quem confirma
        const motivo = await pedirTexto('Motivo da rejeição:');
        if (motivo === null) return;
        resposta = motivo.trim() || 'Rejeitado.';
      }
      const { error: erroAprov } = await supabase.from('cotacoes_aprovacoes').update({
        status: decisao, aprovado_por: currentUser?.email,
        aprovado_em: new Date().toISOString(), resposta,
      }).eq('id', aprov.id);
      // 7.60: os dois passos ignoravam o erro — a lista só relia e a solicitação parecia nunca ter sido respondida
      if (erroAprov) { alert('Não foi possível registrar a resposta: ' + erroAprov.message); return; }
      if (decisao === 'aprovado') {
        const { error: erroCot } = await supabase.from('cotacoes_precos').update({ status: 'aprovada' }).eq('id', aprov.cotacao_id);
        if (erroCot) {
          const { error: erroVolta } = await supabase.from('cotacoes_aprovacoes').update({ status: 'pendente', aprovado_por: null, aprovado_em: null, resposta: null }).eq('id', aprov.id);
          alert('Não foi possível aprovar a cotação (' + erroCot.message + ').' + (erroVolta
            ? '\n\nATENÇÃO: a solicitação ficou marcada como aprovada, mas a cotação não mudou de status. Avise o suporte para conferir.'
            : ' A solicitação voltou a ficar pendente.'));
        } else {
          logChange({ module: 'cotacoes', entityType: 'cotacoes_precos', entityId: aprov.cotacao_id, changeType: 'UPDATE',
            oldRow: { status: 'pendente_aprovacao' }, newRow: { status: 'aprovada' }, user: currentUser });
        }
      }
      carregar();
    } finally { emAcaoRef.current = false; }
  };

  return (
    <JanelaVn classeFundo="acn-cot-overlay acn-cot-ov-aprov" tamanho="media" titulo="Aprovações pendentes" nome="Aprovações Pendentes" onFechar={onClose}>
      {erroLeitura && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível ler as aprovações pendentes ({erroLeitura}). Isso não quer dizer que não haja nenhuma{lista.length ? '; a lista abaixo é a da última leitura que deu certo' : ''}.</Faixa>
      )}
      {loading && <div className="acn-cot-vazio">Carregando...</div>}
      {!loading && lista.length === 0 && !erroLeitura && (
        <div className="acn-cot-vazio"><Icone path={mdiCheckCircleOutline} size={16} /> Nenhuma aprovação pendente.</div>
      )}
      <div className="acn-cad-cartoes">
        {lista.map(a => (
          <div key={a.id} className="acn-cot-aprov" data-tom="atencao">
            <b>{a.cotacao_nome || a.numero_cotacao || a.cotacao_id}</b>
            <div>
              Desconto solicitado: <strong>{a.desconto_pct}%</strong>
              {' '}por <strong>{a.solicitado_por}</strong>
              {' '}· {new Date(a.solicitado_em!).toLocaleString('pt-BR')}
            </div>
            {a.motivo && <div>Motivo: {a.motivo}</div>}
            <div className="acn-cot-aprov-acoes">
              <Botao variante="primario" icone={mdiCheck} onClick={() => responder(a, 'aprovado')}>Aprovar</Botao>
              <Botao variante="perigo-sec" icone={mdiClose} onClick={() => responder(a, 'rejeitado')}>Rejeitar</Botao>
            </div>
          </div>
        ))}
      </div>
    </JanelaVn>
  );
}

// ─── MODAL: Combinar múltiplas formações em uma proposta ─────────────────────
function ModalCombinarPropostas({ cotacoes, currentUser, onClose, onSalvo }: { cotacoes: Formacao[]; currentUser: UsuarioLogado; onClose: () => void; onSalvo?: () => unknown }) {
  const [nome,     setNome]     = useState(`Proposta Combinada — ${new Date().toLocaleDateString('pt-BR')}`);
  const [desconto, setDesconto] = useState(0);
  const [salvando, setSalvando] = useState(false);
  const emAcao = useRef(false);   // 7.60: o clique duplo gravava a proposta combinada duas vezes

  // Etapa 7.60 (07/10/2026): somava o valor de cada produto SEM as quantidades do item e do subgrupo (nem o "dividir por"),
  // e o total gravado na proposta saía diferente do da Formação de Preços — a regra do projeto é uma conta só (FormacaoCalculo.ts)
  const geraisCot = cotacoes.map(c => estruturaFormacao(c.itens || [], c.parametros_globais || {}, calcItem).geral);
  const totalBruto = geraisCot.reduce((s, gg) => s + gg.totVendas, 0);
  const totalImpostos = geraisCot.reduce((s, gg) => s + gg.totImposto, 0);
  const descVal = totalBruto * (desconto / 100);
  const totalLiquido = totalBruto - descVal;

  const salvar = async () => {
    if (!nome.trim()) { alert('Informe o nome da proposta.'); return; }
    if (emAcao.current) return;
    emAcao.current = true;
    setSalvando(true);
    // Salva proposta combinada no primeiro cotação como referência, ou como avulsa
    const { error } = await supabase.from('cotacoes_propostas').insert([{
      cotacao_id:          cotacoes[0].id,
      nome_proposta:       nome.trim(),
      desconto_pct:        desconto,
      valor_total:         totalBruto,
      valor_com_desconto:  totalLiquido,
      criado_por:          currentUser?.email,
      observacoes:         `Proposta combinada de ${cotacoes.length} formações: ${cotacoes.map(c=>c.numero_cotacao||c.nome).join(', ')}`,
    }]);
    setSalvando(false);
    emAcao.current = false;
    if (error) { alert('Erro ao salvar: ' + error.message); return; }
    alert('Proposta combinada salva!');
    onSalvo!();
    onClose();
  };

  return (
    <JanelaVn classeFundo="acn-cot-overlay acn-cot-ov-comb" tamanho="media" titulo="Combinar formações em proposta" nome="Combinar Formações em Proposta" sub={<>{cotacoes.length} formações selecionadas (apenas produtos)</>} onFechar={onClose}
      rodape={<>
        <Botao variante="primario" icone={mdiContentSaveOutline} onClick={salvar} disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar Proposta Combinada'}</Botao>
        <Botao onClick={onClose}>Cancelar</Botao>
      </>}>
      <DadosVn dados={[
        { rotulo: 'Total bruto', valor: fmtR(totalBruto) },
        { rotulo: `Impostos (${((totalImpostos/totalBruto)*100||0).toFixed(1)}%)`, valor: fmtR(totalImpostos) },
        { rotulo: `Líquido c/ ${desconto}% desc.`, valor: fmtR(totalLiquido) },
      ]} />
      <div className="acn-cad-form">
        <div>
          <label className="acn-label" htmlFor="cot-comb-nome">Nome da proposta combinada</label>
          <input id="cot-comb-nome" className="acn-input" value={nome} onChange={e=>setNome(e.target.value)} />
        </div>
        <div>
          <label className="acn-label" htmlFor="cot-comb-desc">Desconto global %</label>
          <input id="cot-comb-desc" className="acn-input" type="number" min={0} max={100} step="0.5" value={desconto} onChange={e=>setDesconto(parseFloat(e.target.value)||0)} />
        </div>
      </div>
      <ParteVn titulo="Formações incluídas">
        <div className="acn-pcp-caixa">
          {cotacoes.map(c => (
            <LinhaVn key={c.id} nome={<>{c.numero_cotacao || '—'} · {c.nome}</>}><b>{fmtR(estruturaFormacao(c.itens || [], c.parametros_globais || {}, calcItem).geral.totVendas)}</b></LinhaVn>
          ))}
        </div>
      </ParteVn>
    </JanelaVn>
  );
}

// ─── Modal: Nova Cotação a partir do Catálogo de Produtos ────────────────────
function ModalNovaCotacao({ currentUser, onClose, onSalvo }: { currentUser: UsuarioLogado; onClose: () => void; onSalvo?: () => unknown }) {
  const [nomeCliente,  setNomeCliente]  = useState('');
  const [opNumero,     setOpNumero]     = useState('');
  const [busca,        setBusca]        = useState('');
  const [resultados,   setResultados]   = useState<Livre[]>([]);
  const [selecionados, setSelecionados] = useState<Livre[]>([]); // {produto, qt}
  const [salvando,     setSalvando]     = useState(false);
  const [erroBusca,    setErroBusca]    = useState('');   // 7.60: busca que falha não pode parecer "nenhum produto"
  const emAcao = useRef(false);   // 7.60: o clique duplo criava duas cotações iguais
  const busRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!busca.trim()) { setResultados([]); return; }
    clearTimeout(busRef.current!);
    busRef.current = setTimeout(async () => {
      const { data, error } = await buscarPorPalavras(supabase.from('cadastro_produtos')
        .select('id,codigo,nome,unidade,preco_venda,markup_pct,difal_pct,imposto_pct,custo_fixo_pct,fotos,catalogo_url,garantia_meses')
        .eq('ativo', true), ['nome_norm', 'codigo_norm'], busca).limit(10);
      setErroBusca(error ? error.message : '');
      setResultados(data || []);
    }, 250);
    return () => clearTimeout(busRef.current!);
  }, [busca]);

  const addProduto = (prod: Livre) => {
    if (selecionados.find(s => s.produto.id === prod.id)) return;
    setSelecionados(prev => [...prev, { produto: prod, qt: 1 }]);
    setBusca('');
    setResultados([]);
  };

  const removeItem = async (id: string) => { if (!await confirmarRemocao('este produto da cotação')) return; setSelecionados(prev => prev.filter(s => s.produto.id !== id)); };
  const setQt = (id: string, qt: unknown) =>
    setSelecionados(prev => prev.map(s => s.produto.id === id ? { ...s, qt: Math.max(1, Number(qt)||1) } : s));

  const salvar = async () => {
    if (!nomeCliente.trim() || selecionados.length === 0) return;
    if (emAcao.current) return;
    emAcao.current = true;
    setSalvando(true);

    // Para cada produto, busca custo do BOM
    const falhasBom: string[] = [];
    const itensComCusto = await Promise.all(selecionados.map(async ({ produto, qt }) => {
      const { data: bom, error: erroBom } = await supabase
        .from('cadastro_produtos_itens')
        .select('quantidade, cadastro_itens(id, ipi_pct, st_pct)')
        .eq('produto_id', produto.id);
      // 7.60: a leitura que falhava virava custo ZERO — a cotação saía com preço de venda zero, sem aviso
      if (erroBom) falhasBom.push(produto.nome + ' (' + erroBom.message + ')');
      // o custo do item mora na tabela de valores (V1 do "ver valores no banco", 24/11/2026)
      const comValores = await anexarValoresAoItemEmbutido(bom || []);
      if (comValores.erro) falhasBom.push(produto.nome + ' (custos: ' + comValores.erro + ')');
      const custoUnit = comValores.linhas.reduce((acc, l) => {
        const item = l.cadastro_itens || {};
        const cu = Number(item.custo_unit) || 0;
        const cu_c = cu * (1 + (Number(item.ipi_pct)||0)/100) * (1 + (Number(item.st_pct)||0)/100);
        return acc + cu_c * (Number(l.quantidade)||1);
      }, 0);
      return {
        produto:        produto.nome,
        produto_id:     produto.id,
        codigo:         produto.codigo || '',
        qt,
        unidade:        produto.unidade || 'UN',
        custo_unit:     custoUnit,
        ipi_pct:        0,
        st_pct:         0,
        markup_pct:     Number(produto.markup_pct) || 30,
        difal_pct:      Number(produto.difal_pct) || 16,
        imposto_pct:    Number(produto.imposto_pct) || 16,
        custo_fixo_pct: Number(produto.custo_fixo_pct) || 3,
        moeda:          'REAL',
        fotos:          produto.fotos || [],
        catalogo_url:   produto.catalogo_url || null,
        garantia_meses: produto.garantia_meses || 12,
      };
    }));

    if (falhasBom.length) {
      setSalvando(false); emAcao.current = false;
      alert('Não foi possível ler a composição de: ' + falhasBom.join('; ') + '.\n\nA cotação NÃO foi criada, para não sair com custo zero. Tente de novo.');
      return;
    }

    // Decisão do usuário em 12/10/2026 (pergunta guardada de 07/10): o número da cotação vem em sequência, do banco. Aqui ele era SORTEADO (COT-AAMM- + 4 dígitos ao acaso) e podia
    // repetir; sem mandar o número, o gatilho gerar_numero_cotacao (cotacao_seq) dá o próximo — COT-AAAA-NNNN, igual ao de todas as outras 110 cotações (medido em 13/10/2026: 110 de
    // 110 já eram do banco e nenhuma tinha vindo deste sorteio).
    const { error } = await supabase.from('cotacoes_precos').insert([{
      nome:               `${nomeCliente.trim()} — ${selecionados.map(s=>s.produto.nome).join(', ')}`,
      tipo:               'Produto',
      empresa:            'ACN',
      status:             'rascunho',
      itens:              itensComCusto,
      parametros_globais: { ptax_dolar: 5.85, ptax_euro: 6.40 },
      desconto_maximo_pct: 10,
      opl_numero:         opNumero.trim() || null,
      orgao_cliente:      nomeCliente.trim(),
      criado_por:         currentUser?.nome || currentUser?.email,   // o nome, como as outras telas gravam; quem é a pessoa e o setor de origem é o banco que acha
    }]);

    setSalvando(false);
    emAcao.current = false;
    if (error) { alert('Erro ao salvar: ' + error.message); return; }
    onSalvo!();
    onClose();
  };

  return (
    <JanelaVn classeFundo="acn-cot-overlay acn-cot-ov-nova" tamanho="media" titulo="Nova cotação" nome="Nova Cotação — Catálogo de Produtos" sub="Selecione produtos do catálogo configurado" onFechar={onClose}
      rodape={<>
        <Botao variante="primario" icone={mdiCheck} onClick={salvar} disabled={salvando || !nomeCliente.trim() || selecionados.length === 0}>{salvando ? 'Criando...' : 'Criar Cotação'}</Botao>
        <Botao onClick={onClose}>Cancelar</Botao>
      </>}>
      <div className="acn-cad-form">
        <div>
          <label className="acn-label" htmlFor="cot-cliente">Cliente / órgão *</label>
          <input id="cot-cliente" className="acn-input" value={nomeCliente} onChange={e=>setNomeCliente(e.target.value)} placeholder="Nome do cliente..." />
        </div>
        <div>
          <label className="acn-label" htmlFor="cot-op">OP/OS (opcional)</label>
          <input id="cot-op" className="acn-input" value={opNumero} onChange={e=>setOpNumero(e.target.value)} placeholder="Ex: 1212.2608" />
        </div>
        <div className="acn-cot-busca-op acn-cad-largo">
          <label className="acn-label" htmlFor="cot-produto">Buscar produto do catálogo</label>
          <input id="cot-produto" className="acn-input" value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Digite o nome do produto..." />
          {erroBusca && <Faixa tom="erro">Não foi possível buscar no catálogo ({erroBusca}). Isso não quer dizer que o produto não exista.</Faixa>}
          {resultados.length > 0 && (
            <div className="acn-cot-sug acn-cot-sug-prod">
              {resultados.map(p => (
                <button type="button" key={p.id} className="acn-cot-sug-item" data-acn-altera="" onClick={() => addProduto(p)}>
                  <span>
                    <b>{p.nome}</b>
                    <small>{p.codigo ? `${p.codigo} · ` : ''}{p.unidade} · Garantia: {p.garantia_meses}m</small>
                  </span>
                  <b className="acn-cot-sug-preco">{p.preco_venda ? `R$ ${Number(p.preco_venda).toLocaleString('pt-BR',{minimumFractionDigits:2})}` : '—'}</b>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {selecionados.length > 0 ? (
        <ParteVn titulo={`Produtos selecionados (${selecionados.length})`}>
          <div className="acn-pcp-caixa acn-cot-selec">
            {selecionados.map(({ produto, qt }) => (
              <div key={produto.id} className="acn-cot-selec-linha">
                <div className="acn-cot-selec-txt">
                  <b>{produto.nome}</b>
                  <div className="acn-ajuda">
                    {produto.unidade} · markup {produto.markup_pct}% · garantia {produto.garantia_meses}m
                    {Array.isArray(produto.fotos) && produto.fotos.length > 0 && ` · ${produto.fotos.length} foto(s)`}
                    {produto.catalogo_url && ' · catálogo'}
                  </div>
                </div>
                <label className="acn-cot-selec-qtd">Qtd: <input type="number" min={1} value={qt} onChange={e=>setQt(produto.id, e.target.value)} className="acn-input acn-cot-qtd" /></label>
                <b className="acn-cot-selec-total">
                  {produto.preco_venda ? `R$ ${(Number(produto.preco_venda)*qt).toLocaleString('pt-BR',{minimumFractionDigits:2})}` : '—'}
                </b>
                <Botao variante="perigo-sec" pequeno icone={mdiClose} title="Remover produto" aria-label="Remover produto" onClick={() => removeItem(produto.id)} />
              </div>
            ))}
            <div className="acn-cot-selec-rodape">
              Total estimado: R$ {selecionados.reduce((acc, {produto, qt}) => acc + (Number(produto.preco_venda)||0)*qt, 0)
                .toLocaleString('pt-BR',{minimumFractionDigits:2})}
            </div>
          </div>
        </ParteVn>
      ) : <div className="acn-cot-vazio tracejado">Nenhum produto selecionado. Busque acima para adicionar.</div>}
    </JanelaVn>
  );
}

// ─── MAIN: CotacoesTab ────────────────────────────────────────────────────────
export default function CotacoesTab({ currentUser, onAbrirCrmCard }: { currentUser: UsuarioLogado; onAbrirCrmCard?: (id: string) => unknown }) {
  const [cotacoes,    setCotacoes]    = useState<Formacao[]>([]);
  const [carregando,  setCarregando]  = useState(true);
  const [busca,       setBusca]       = useState('');
  const [filtroStatus,setFiltroStatus]= useState('');
  const [abaLista,    setAbaLista]    = useAbaNoEndereco({ tela: 'cotacoes' }); // 'todas' | 'avulsas': #/cotacoes/avulsas
  const [modalDetalhe,setModalDetalhe]= useState<Formacao | null>(null);
  const [modalDesc,   setModalDesc]   = useState<Formacao | null>(null);
  const [modalAprovs, setModalAprovs] = useState(false);
  const [pendCount,   setPendCount]   = useState(0);
  const [simplificada, setSimplificada] = useState(false);
  const [selecionadas,  setSelecionadas]  = useState<string[]>([]);
  const [modalCombinar, setModalCombinar] = useState(false);
  const [modalNovaCotacao, setModalNovaCotacao] = useState(false);
  const [erroLista, setErroLista] = useState('');   // 7.60: leitura que falha não pode parecer "nenhuma cotação"
  const [erroPendentes, setErroPendentes] = useState('');
  const [erroConfig, setErroConfig] = useState('');

  // Visibilidade controlada pelo admin
  const [cfg, setCfg] = useState({
    verCustos:  false,
    verFornec:  false,
    verMarkup:  false,
  });

  const isAdmin = ['Admin','Gerente','Gerente Comercial'].includes(perfilComPoderes(currentUser));
  const isVendedor = !isAdmin;
  const podeAprovar = ['Admin','Gerente','Gerente Comercial'].includes(currentUser?.perfil);
  const { naoLidoSet: cotacoesNaoLidas, marcarLidoLocal: marcarCotacaoLidaLocal } = useUnreadMap('cotacoes_precos', cotacoes.map(c => c.id), currentUser);
  const [ver, trocaDeVisao] = useListaOuTabela('cotacoes');
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const [emitindo, setEmitindo] = useState<{ cotacao: Formacao; proposta: Proposta } | null>(null);
  const [leitura, setLeitura] = useState(0);   // proposta ou aprovação gravada: o detalhe ao lado relê as duas listas
  const marcarCotacaoLida = useMarkAsRead('cotacoes_precos', modalDetalhe?.id ?? escolhida, currentUser);

  // Carregar configurações de visibilidade
  const carregarConfig = useCallback(async () => {
    const { data, error } = await supabase.from('configuracoes_sistema')
      .select('chave,valor')
      .in('chave', ['cotacoes_ver_custos_margens','cotacoes_ver_fornecedores','cotacoes_ver_markup']);
    setErroConfig(error ? error.message : '');   // 7.60: sem ler a configuração os campos sensíveis ficam ocultos (o lado seguro) — agora a tela diz por quê
    if (data) {
      const m = Object.fromEntries(data.map(r => [r.chave, r.valor === 'true']));
      // Respeita o config para TODOS — admin controla via painel, não por perfil
      setCfg({
        verCustos: m['cotacoes_ver_custos_margens'] || false,
        verFornec: m['cotacoes_ver_fornecedores']   || false,
        verMarkup: m['cotacoes_ver_markup']         || false,
      });
    } else {
      // Se tabela não existe ainda, ninguém vê dados sensíveis
      setCfg({ verCustos: false, verFornec: false, verMarkup: false });
    }
  }, [isAdmin]);

  const carregarCotacoes = useCallback(async () => {
    setCarregando(true);
    let q = supabase.from('cotacoes_precos').select('*').order('criado_em', { ascending: false });
    // Vendedores só veem cotações ativas ou acima de rascunho
    if (isVendedor) {
      q = q.neq('status', 'rascunho');   // o setor não se filtra aqui: é regra do banco (onda 6e)
    }
    const { data, error } = await q;
    if (error) { setErroLista(error.message); setCarregando(false); return; }   // mantém a lista que já estava na tela
    setErroLista('');
    setCotacoes(data || []);
    setCarregando(false);
  }, [isVendedor]);

  // Admin/Gerente decide quem vê a cotação: um setor, "reservada" ou o setor de quem criou (pedido do usuário em 24/09/2026). A equipe do Comercial, que nesta tela vale como gerente, não marca:
  // esconderia a de um colega, e o banco não aceitaria.
  const podeMarcarSetor = ehAdminOuGerente(currentUser);
  // A marca vale para a formação inteira: grava em todas as versões, porque a regra do banco lê a da primeira.
  const setorMarcado = (c: Formacao) => { const raiz = raizDaCotacao(c); return (cotacoes.find(x => x.id === raiz) || c).setor || ''; };
  const liberarSetor = async (cotacao: Formacao, novoSetor: string | null) => {
    const raiz = raizDaCotacao(cotacao);
    const { data: mudou, error } = await supabase.from('cotacoes_precos').update({ setor: novoSetor }).or(`id.eq.${raiz},versao_raiz_id.eq.${raiz}`).select('id');
    if (error || !mudou?.length) { alert('Não foi possível alterar o setor: ' + (error?.message || 'nenhuma formação foi alterada. Atualize a tela e tente de novo.')); return; }
    logChange({ module: 'cotacoes', entityType: 'cotacoes_precos', entityId: cotacao.id, changeType: 'UPDATE',
      oldRow: { setor: setorMarcado(cotacao) || null }, newRow: { setor: novoSetor }, user: currentUser });
    setCotacoes(prev => prev.map(c => raizDaCotacao(c) === raiz ? { ...c, setor: novoSetor } : c));
  };

  const carregarPendentes = useCallback(async () => {
    if (!podeAprovar) return;
    const { count, error } = await supabase.from('cotacoes_aprovacoes')
      .select('id', { count: 'exact', head: true }).eq('status', 'pendente');
    if (error) { setErroPendentes(error.message); return; }   // 7.60: contava 0 e o aviso de aprovação esperando sumia para o gerente
    setErroPendentes('');
    setPendCount(count || 0);
  }, [podeAprovar]);

  useEffect(() => {
    carregarConfig();
    carregarCotacoes();
    carregarPendentes();
  }, [carregarConfig, carregarCotacoes, carregarPendentes]);

  const cotacoesFiltradas = cotacoes.filter(c => {
    const ok_busca = combinaBusca([c.nome, c.numero_cotacao, c.opl_numero, c.criado_por], busca);
    const ok_status = !filtroStatus || c.status === filtroStatus;
    const ok_aba    = abaLista === 'todas' || !c.crm_oportunidade_id;
    return ok_busca && ok_status && ok_aba;
  });

  const qtdAvulsas = cotacoes.filter(c => !c.crm_oportunidade_id).length;

  const statusOpcoes = [...new Set(cotacoes.map(c => c.status).filter(Boolean))];

  // a formação de agora, mesmo que o filtro a esconda: o detalhe nunca oferece o passo de uma situação que já mudou
  const agora = (c: Formacao) => cotacoes.find(x => x.id === c.id) ?? c;
  const valorDe = (c: Formacao) => {
    const prms = c.parametros_globais || {};
    const { totVendas, totImposto } = estruturaFormacao(c.itens || [], prms, calcItem).geral;
    return { totVendas, impostoPct: totVendas > 0 ? (totImposto / totVendas * 100) : (prms.imposto_pct || 0) };
  };
  const marcar = (id: string, sim: boolean) => setSelecionadas(p => alternarMarcada(p, id, sim));
  const campoQuemVe = (c: Formacao) => (
    <select value={setorMarcado(c)} onChange={e => liberarSetor(c, e.target.value || null)} aria-label="Quem vê esta formação"
      title="Quem vê esta formação (vale para todas as versões). Admin e gerentes veem sempre"
      className={'acn-input acn-cot-setor' + (setorMarcado(c) === RESERVADO ? ' reservado' : '')}>
      <option value="">— setor de quem criou —</option>
      <option value={RESERVADO}>Reservada (Admin, gerentes e quem criou)</option>
      {SETORES_COTACAO.map(s => <option key={s} value={s}>{s}</option>)}
    </select>
  );
  const vazio = cotacoesFiltradas.length > 0 ? null
    : carregando ? <div className="acn-cot-vazio">Carregando...</div>
      : erroLista ? null : <div className="acn-cot-vazio">{cotacoes.length ? 'Nenhuma cotação encontrada.' : 'Nenhuma cotação sua ou do seu setor.'}</div>;
  const comum = {
    currentUser, verCustos: cfg.verCustos, verFornec: cfg.verFornec, verMarkup: cfg.verMarkup, leitura,
    onEmitir: (cotacao: Formacao) => (proposta: Proposta) => setEmitindo({ cotacao, proposta }),
  };
  const recarregar = (id: string) => (mudou?: Partial<Formacao>) => { if (mudou) setCotacoes(l => l.map(c => (c.id === id ? { ...c, ...mudou } as Formacao : c))); return carregarCotacoes(); };
  const abrirCrm = (opId: string) => { setModalDetalhe(null); onAbrirCrmCard && onAbrirCrmCard(opId); };

  return (
    <>
      <TelaVn className="acn-cad acn-cot-tela" rola={ver === 'tabela'}
        abas={
          <AbasVn ativa={abaLista} onChange={setAbaLista} itens={[
            { id:'todas',   rotulo:'Todas',   icone: mdiFormatListBulleted, contagem: cotacoes.length },
            { id:'avulsas', rotulo:'Avulsas', icone: mdiFolderOutline, contagem: qtdAvulsas,
              titulo:'Cotações sem vínculo com oportunidade CRM' },
          ]} />
        }
        barra={<>
          <div className="acn-pcp-topo" data-aberta={ver === 'lista' && escolhida ? '' : undefined}>
            <BarraVn direita={<>
              {podeAprovar && pendCount > 0 && (
                <Botao icone={mdiTimerSand} onClick={() => setModalAprovs(true)}>Aprovações Pendentes<span className="acn-cot-pend">{pendCount}</span></Botao>
              )}
              {selecionadas.length >= 2 && (
                <Botao icone={mdiLinkVariant} onClick={() => setModalCombinar(true)}>Combinar em Proposta ({selecionadas.length})</Botao>
              )}
              {ver === 'tabela' && (
                <Botao variante="discreto" icone={simplificada ? mdiFormatListBulleted : mdiChartBar} onClick={() => setSimplificada(v => !v)}>{simplificada ? 'Completo' : 'Simplificado'}</Botao>
              )}
              {trocaDeVisao}
              <Botao variante="discreto" icone={mdiRefresh} title="Atualizar" aria-label="Atualizar" onClick={() => { carregarCotacoes(); carregarPendentes(); setLeitura(n => n + 1); }} />
              <Botao variante="primario" icone={mdiPlus} onClick={() => setModalNovaCotacao(true)}>Nova Cotação</Botao>
            </>}>
              <BuscaVn valor={busca} onChange={setBusca} dica="Buscar por nome, número, OP..." />
              <select className="acn-input" value={filtroStatus} aria-label="Status" onChange={e => setFiltroStatus(e.target.value)}>
                <option value="">Todos os status</option>
                {Object.entries(STATUS_CORES).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
              <span className="acn-ajuda">{cotacoesFiltradas.length} cotação(ões) · {cotacoes.filter(c=>c.status==='ativa').length} ativas</span>
            </BarraVn>
          </div>
          <div className="acn-pcp-faixas acn-cad-faixas">
            {erroLista && (
              <Faixa tom="erro" acao={<Botao pequeno onClick={() => carregarCotacoes()}>Tentar de novo</Botao>}>Não foi possível ler as cotações ({erroLista}). Isso não quer dizer que não haja cotação{cotacoes.length ? '; a lista abaixo é a da última leitura que deu certo' : ''}.</Faixa>
            )}
            {erroPendentes && (
              <Faixa tom="atencao">Não foi possível ler as aprovações pendentes ({erroPendentes}). O número de aprovações esperando pode estar desatualizado.</Faixa>
            )}
            {erroConfig && (
              <Faixa tom="atencao">Não foi possível ler a configuração de visibilidade ({erroConfig}). Custos, fornecedores e markup ficam ocultos até a leitura dar certo.</Faixa>
            )}
            {isVendedor && (!cfg.verCustos || !cfg.verFornec || !cfg.verMarkup) && (
              <Faixa tom="info">Alguns campos desta cotação estão ocultos por configuração do administrador.</Faixa>
            )}
          </div>
        </>}>
        {ver === 'lista' ? (
          <ListaDetalhe<Formacao> itens={cotacoesFiltradas} chave={c => c.id} escolhido={escolhida} onEscolher={setEscolhida} rotulo="lista de cotações"
            aviso={vazio ?? undefined} avisoFora={carregando || erroLista ? null : undefined}
            semEscolha="Escolha uma cotação da lista para ver os itens, as propostas e as aprovações."
            linha={c => {
              const { totVendas } = valorDe(c);
              return (
                <ItemVn codigo={c.numero_cotacao || '—'} selo={<StatusBadge status={c.status!} />} titulo={c.nome}
                  sub={[totVendas > 0 && fmtR(totVendas), c.opl_numero && `OP ${c.opl_numero}`, c.criado_por, c.criado_em && new Date(c.criado_em).toLocaleDateString('pt-BR')].filter(Boolean).join(' · ')}
                  extra={cotacoesNaoLidas.has(String(c.id)) && <small className="acn-cad-novidade">Alterada desde a última vez que você viu</small>} />
              );
            }}
            ladoDaLinha={c => <label className="acn-cad-marcar" title="Marcar para combinar em proposta"><input type="checkbox" aria-label={`Marcar ${c.numero_cotacao || c.nome} para combinar`} checked={selecionadas.includes(c.id)} onChange={e => marcar(c.id, e.target.checked)} /></label>}
            detalhe={daLista => {
              const c = agora(daLista);
              return <CotacaoAberta {...comum} cotacao={c} relendo={carregando} naoLida={cotacoesNaoLidas.has(String(c.id))} aoSairLida={() => { marcarCotacaoLida(); marcarCotacaoLidaLocal(c.id); }}
                quemVe={podeMarcarSetor ? campoQuemVe(c) : undefined} onEmitir={comum.onEmitir(c)} onAbrirDesconto={() => setModalDesc(c)} onOpenCrm={abrirCrm} recarregar={recarregar(c.id)} />;
            }} />
        ) : vazio ?? (
          <div className="acn-rolagem acn-cot-tabela">
            <table className="acn-tabela acn-densa">
              <thead>
                <tr>
                  <th className="acn-cot-col-sel">
                    <input type="checkbox" aria-label="Marcar todas"
                      checked={selecionadas.length === cotacoesFiltradas.length && cotacoesFiltradas.length > 0}
                      onChange={e => setSelecionadas(e.target.checked ? cotacoesFiltradas.map(c=>c.id) : [])} />
                  </th>
                  <th className="esq">Número</th>
                  <th className="esq">Nome</th>
                  <th className="esq">Status</th>
                  {podeMarcarSetor && <th className="esq">Setor</th>}
                  {!simplificada && <th className="esq">Tipo</th>}
                  {!simplificada && <th className="esq">Empresa</th>}
                  {!simplificada && <th className="esq">OP</th>}
                  <th className="dir">Valor Total</th>
                  <th className="dir">% Impostos</th>
                  {!simplificada && <th className="esq">Criado em</th>}
                  <th className="centro">Ação</th>
                </tr>
              </thead>
              <tbody>
                {cotacoesFiltradas.map(c => {
                  const { totVendas, impostoPct } = valorDe(c);
                  const sel = selecionadas.includes(c.id);
                  const naoLida = cotacoesNaoLidas.has(String(c.id));
                  return (
                    <tr key={c.id} className={'acn-cot-linha' + (naoLida ? ' nao-lida' : sel ? ' sel' : '')}>
                      <td className="centro">
                        <input type="checkbox" aria-label={`Marcar ${c.numero_cotacao || c.nome}`} checked={sel} onChange={e => marcar(c.id, e.target.checked)} />
                      </td>
                      <td className="acn-cot-num">
                        {c.crm_oportunidade_id && onAbrirCrmCard ? (
                          <Botao variante="discreto" pequeno className="acn-cot-link" title="Ver no CRM" onClick={() => onAbrirCrmCard(c.crm_oportunidade_id!)}>
                            {c.numero_cotacao || '—'}
                          </Botao>
                        ) : (
                          <span>{c.numero_cotacao || '—'}</span>
                        )}
                      </td>
                      <td className="acn-cot-nome">
                        <b>{c.nome}</b>
                        {!simplificada && c.criado_por && <small>{c.criado_por}</small>}
                      </td>
                      <td><StatusBadge status={c.status!} /></td>
                      {podeMarcarSetor && <td>{campoQuemVe(c)}</td>}
                      {!simplificada && <td>{c.tipo || '—'}</td>}
                      {!simplificada && <td>{c.empresa || '—'}</td>}
                      {!simplificada && <td>{c.opl_numero ? <span className="acn-cot-opl"><Icone path={mdiLinkVariant} size={14} /> {c.opl_numero}</span> : '—'}</td>}
                      <td className="dir"><b>{totVendas > 0 ? fmtR(totVendas) : '—'}</b></td>
                      <td className="dir">{impostoPct > 0 ? `${impostoPct.toFixed(1)}%` : '—'}</td>
                      {!simplificada && <td>{c.criado_em ? new Date(c.criado_em).toLocaleString('pt-BR') : '—'}</td>}
                      <td className="centro"><Botao pequeno onClick={() => setModalDetalhe(c)}>Ver</Botao></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </TelaVn>

      {/* janelas */}
      {modalDetalhe && (
        <CotacaoAberta {...comum} cotacao={modalDetalhe} onEmitir={comum.onEmitir(modalDetalhe)}
          onClose={() => { marcarCotacaoLida(); if (modalDetalhe?.id) marcarCotacaoLidaLocal(modalDetalhe.id); setModalDetalhe(null); }}
          onAbrirDesconto={() => { setModalDesc(modalDetalhe); setModalDetalhe(null); }}
          onOpenCrm={abrirCrm}
          recarregar={recarregar(modalDetalhe.id)}
        />
      )}

      {emitindo && <ModalEmitirProposta cotacao={emitindo.cotacao} proposta={emitindo.proposta} onClose={() => setEmitindo(null)} aoGravar={() => setLeitura(n => n + 1)} />}

      {modalDesc && (
        <ModalDesconto
          cotacao={modalDesc}
          currentUser={currentUser}
          verCustos={cfg.verCustos}
          verMarkup={cfg.verMarkup}
          onClose={() => setModalDesc(null)}
          onSalvo={() => { carregarCotacoes(); carregarPendentes(); setLeitura(n => n + 1); }}
        />
      )}

      {modalAprovs && (
        <PainelAprovacoes
          currentUser={currentUser}
          onClose={() => { setModalAprovs(false); carregarPendentes(); carregarCotacoes(); setLeitura(n => n + 1); }}
        />
      )}

      {modalCombinar && selecionadas.length >= 2 && (
        <ModalCombinarPropostas
          cotacoes={cotacoes.filter(c => selecionadas.includes(c.id))}
          currentUser={currentUser}
          onClose={() => setModalCombinar(false)}
          onSalvo={() => { setSelecionadas([]); carregarCotacoes(); setLeitura(n => n + 1); }}
        />
      )}

      {modalNovaCotacao && (
        <ModalNovaCotacao
          currentUser={currentUser}
          onClose={() => setModalNovaCotacao(false)}
          onSalvo={() => { setModalNovaCotacao(false); carregarCotacoes(); }}
        />
      )}
    </>
  );
}

// ─── Componente embutido para uso dentro do card CRM ─────────────────────────
export function CotacoesCrmPanel({ oportunidadeId, currentUser, verCustos, verFornec, verMarkup }: { oportunidadeId?: string; currentUser: UsuarioLogado; verCustos?: boolean; verFornec?: boolean; verMarkup?: boolean }) {
  const [cotacoes,   setCotacoes]   = useState<Formacao[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [modalDesc,  setModalDesc]  = useState<Formacao | null>(null);
  const [erroLeitura, setErroLeitura] = useState('');   // 7.60: leitura que falha não pode parecer "nenhuma cotação vinculada"
  const [deOutroSetor, setDeOutroSetor] = useState(0);   // onda 6e: formações ligadas ao card que a pessoa não vê (nunca viram "nenhuma")

  const isAdmin = ['Admin','Gerente','Gerente Comercial'].includes(perfilComPoderes(currentUser));

  const carregar = useCallback(async () => {
    setLoading(true);
    const [{ data, error }, { data: ligadas, error: erroLigadas }] = await Promise.all([
      supabase.from('cotacoes_precos').select('*').eq('crm_oportunidade_id', oportunidadeId!).order('criado_em', { ascending: false }),
      supabase.from('cotacoes_precos_vinculos').select('cotacao_id').eq('tipo', 'crm').eq('processo_id', oportunidadeId!),
    ]);
    if (error || erroLigadas) { setErroLeitura((error || erroLigadas)!.message); setLoading(false); return; }
    // a ligada só pela tabela de vínculos (importada de outro processo) também entra na lista; a que o banco não entrega é de outro setor ou reservada
    const faltam = idsQueNaoVieram((ligadas || []).map(l => l.cotacao_id), data || []);
    const { data: vejo, error: erroVejo } = faltam.length ? await supabase.from('cotacoes_precos').select('*').in('id', faltam) : { data: [], error: null };
    if (erroVejo) { setErroLeitura(erroVejo.message); setLoading(false); return; }
    setErroLeitura('');
    setDeOutroSetor(idsQueNaoVieram(faltam, vejo || []).length);
    setCotacoes([...(data || []), ...(vejo || [])]);
    setLoading(false);
  }, [oportunidadeId]);

  useEffect(() => { carregar(); }, [carregar]);

  if (loading) return <div className="acn-ajuda acn-cot-carregando">Carregando cotações...</div>;

  if (cotacoes.length === 0) return (
    erroLeitura
      ? <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível ler as cotações deste card ({erroLeitura}). Isso não quer dizer que não haja cotação vinculada.</Faixa>
      : <div className="acn-cot-vazio">
      {deOutroSetor ? TEXTO_DE_OUTRO_SETOR : 'Nenhuma cotação vinculada a este card.'}
    </div>
  );

  return (
    <div>
      {erroLeitura && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível reler as cotações deste card ({erroLeitura}); a lista abaixo é a da última leitura que deu certo.</Faixa>
      )}
      {deOutroSetor > 0 && <div className="acn-ajuda" data-teste="cotacoes-outro-setor">Além destas: {TEXTO_DE_OUTRO_SETOR}</div>}
      {cotacoes.map(c => {
        const itens = c.itens || [];
        const prms  = c.parametros_globais || {};
        const results = itens.map((it: Livre) => calcItem(it, prms));
        // 7.60: somava o valor de cada produto sem as quantidades do item e do subgrupo — o total do card saía diferente do da Formação de Preços e da lista de Cotações
        const geralCot = estruturaFormacao(itens, prms, calcItem).geral;
        const totVendas = geralCot.totVendas;
        const totCusto  = geralCot.totCustos;
        return (
          <div key={c.id} className="acn-cot-cartao">
            <div className="acn-cot-cartao-cab">
              <div>
                <div className="acn-vn-titulo-linha"><b className="acn-cot-cartao-num">{c.numero_cotacao || '—'}</b><StatusBadge status={c.status!} /></div>
                <b className="acn-cot-cartao-nome">{c.nome}</b>
                <div className="acn-ajuda">
                  {c.tipo} · {c.empresa}
                  {c.opl_numero ? ` · OP: ${c.opl_numero}` : ''}
                  {` · Criado: ${c.criado_em ? new Date(c.criado_em).toLocaleDateString('pt-BR') : '—'}`}
                </div>
              </div>
              <div className="acn-cot-cartao-val">
                <b className="acn-cad-valor">{fmtR(totVendas)}</b>
                {verCustos && <div className="acn-ajuda">Custo: {fmtR(totCusto)}</div>}
              </div>
            </div>

            {/* Itens resumidos */}
            {itens.length > 0 && (
              <div className="acn-cot-mini-wrap">
                <table className="acn-cot-mini">
                  <thead>
                    <tr>
                      <th className="esq">Item</th>
                      <th className="centro">Qt</th>
                      {verFornec && <th className="esq">Fornecedor</th>}
                      {verMarkup && <th className="dir">Markup</th>}
                      {verCustos && <th className="dir">Custo</th>}
                      <th className="dir">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {itens.slice(0, 5).map((it: Livre, i: number) => {
                      const r = results[i] || {};
                      return (
                        <tr key={i}>
                          <td>{it.produto || '—'}</td>
                          <td className="centro">{it.qt || 1}</td>
                          {verFornec && <td>{it.fornecedor||'—'}</td>}
                          {verMarkup && <td className="dir">{fmtPct(it.markup_pct)}</td>}
                          {verCustos && <td className="dir">{fmtR(r.custoTotal)}</td>}
                          <td className="dir"><b>{fmtR(r.valorTotal)}</b></td>
                        </tr>
                      );
                    })}
                    {itens.length > 5 && (
                      <tr><td colSpan={5} className="acn-fraco acn-cot-mais">
                        + {itens.length - 5} itens adicionais...
                      </td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            <Botao variante="primario" pequeno icone={mdiCashMultiple} onClick={() => setModalDesc(c)}>
              Gerar Proposta
            </Botao>
          </div>
        );
      })}

      {modalDesc && (
        <ModalDesconto
          cotacao={modalDesc}
          currentUser={currentUser}
          verCustos={verCustos}
          verMarkup={verMarkup}
          onClose={() => setModalDesc(null)}
          onSalvo={() => carregar()}
        />
      )}
    </div>
  );
}
