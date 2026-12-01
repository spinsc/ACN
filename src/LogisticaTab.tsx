import { bancoLogistica as supabase } from './banco';
import type { FreteLog, CotacaoFrete, AlcadaFrete, AprovacaoFrete, ManifestoLog, Livre } from './LogisticaTipos';
import type { Entrega } from './ComprasEntregas';
import type { ResultadoDoRecebimentoNaTela } from './ComprasTipos';
import { anexarValoresDosPedidos } from './PedidoValores';
import { anexarValoresDosFretes, anexarValoresDoFrete, anexarValoresDasCotacoesDeFrete, anexarValoresDasAprovacoesDeFrete, valorDaCotacaoOuNulo, AVISO_SEM_VALOR_DO_FRETE } from './FreteValores';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { enviarArquivoPrivado, urlDoArquivo } from './ArquivoPrivado';
import { LinkDeArquivo, ImagemPrivada } from './ArquivoPrivadoTela';
import { confirmarRemocao } from './Feedback';
import { acharAproveitamentos } from './AproveitamentoFrete';
import React, { useState, useEffect, useRef } from 'react';
import { OplMovimentadas, DemandaFooter } from './AcnTabShared';
import { logChange, useUnreadMap, useMarkAsRead } from './AuditSystem';
import { resolverMencoesRespondidas } from './MencaoTextarea';
import { confirmar, pedirTexto, mostrarAviso } from './Feedback';
import { creditarCompraRecebida, fmtQtd, avisosDaReposicao } from './Estoque';
import { nomeDoPedido } from './NomeDoPedido';
import { lerEntregas, entregasDoPedido, abertasDoPedido, chaveDaEntrega, itensComPosicao, esperadoDaEntrega, receberEntrega, atualizarPedidoAposRecebimento, dataBr, dataCurta, diaDe, lerEntregasDosPedidos, frasePorFornecedor } from './ComprasEntregas';
import { hojeISO, diaISO, Botao, Abas, Chips, Selo, Faixa, Tag, type Familia } from './Interface';
import Icone from './Icone';
import { mdiPackageDown, mdiClipboardTextClockOutline, mdiChartBar, mdiTruckOutline, mdiTrayArrowDown, mdiCheck, mdiAlertOutline, mdiPlus, mdiEyeOutline, mdiFilePdfBox, mdiImagePlusOutline, mdiClose, mdiTrashCanOutline, mdiContentSaveOutline, mdiLinkVariant, mdiLightbulbOnOutline, mdiMapMarkerOutline, mdiTruckFastOutline, mdiTrayArrowUp, mdiTagOutline, mdiPaperclip, mdiClockOutline, mdiPencilOutline } from '@mdi/js';
import { liberarOpQuandoOFreteSai, freteSemEntrega, rotuloSemEntrega, explicacaoSemEntrega } from './FreteDaOp';
import QuadroRetornosDePatio from './RetornosDePatio';
import ModalChegadaDeItens from './ChegadaDeItens';
import { lerDemandasQueEsperam } from './EsperaDeMaterial';
import { podeVerValores, ehAdminOuGerente } from './utils/permissoes';
import { CampoCep } from './CampoCep';
import { conferirCepAntesDeSalvar, cepParaGravar } from './Cep';
import { CampoMoeda } from './CampoMoeda';
import { numeroOuNulo } from './LerValor';
import { useAbaNoEndereco } from './AbaNoEndereco';
import { anexarValoresDaOp } from './OpValores';
import { documentoDaOp, valorDaNfDaOp, formatarDocumento, erroDoDocumentoDoCliente, RODAPE_DA_ORIGEM } from './ClienteDocumentoOp';
import { lerClientesDasOps, gravarDocumentoDaOp, pedirDocumentoAoVendedor } from './ClienteDocumentoOpDados';   // 27/11/2026: CPF/CNPJ do cliente e valor da NF-e na janela do frete
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';
import type { PedidoCompra } from './PedidoCompraTipo';


const TIPOS_MANIFESTO = ['Recebimento','Envio','Transferencia'];
const TIPOS_MERCADORIA = ['Equipamento','Pecas','Materiais','Documentos','Outros'];

const FORM_VAZIO = {
  tipo: 'Recebimento', data: hojeISO(),
  remetente: '', destinatario: '', tipo_mercadoria: 'Equipamento',
  descricao: '', quantidade: '', peso: '', nf_referencia: '', veiculo_placa: '', observacoes: '',
  pedido_compra_id: '',
  seriais: '', volume: '', nf_conferida: false,
};

// ─── Peças visuais da Logística (Etapa 12b1, 30/09/2026) ─────────────────────
// Só aparência: o filtro, as contas e o que cada tabela mostra são os de antes. Os cartões de resumo viram `acn-kpi` e o
// tipo do manifesto vira `Selo` (uma cor por família, igual às outras telas: recebimento verde, envio azul, transferência âmbar).
const TOM_KPI: Record<string, string> = { neutro: 'var(--acn-neutral)', atencao: 'var(--acn-warn)', info: 'var(--acn-info)', ok: 'var(--acn-ok)', erro: 'var(--acn-bad)' };
function Indicadores({ itens, carregando = false }: { itens?: Livre[]; carregando?: boolean }) {
  return (
    <div className="acn-kpis">
      {itens!.map((k) => (
        <div key={k.l} className="acn-kpi">
          <span className="rot"><i style={{ background: TOM_KPI[k.tom || 'neutro'] }} />{k.l}</span>
          <span className="val acn-num">{carregando ? '...' : k.v}</span>
          {k.sub && <span className="sub">{k.sub}</span>}
        </div>
      ))}
    </div>
  );
}
const FAMILIA_TIPO: Record<string, Familia> = { Recebimento: 'ok', Envio: 'info', Transferencia: 'atencao' };
const SeloTipo = ({ tipo }: { tipo?: string | null }) => <Selo familia={FAMILIA_TIPO[tipo!] || 'neutro'} ponto={false}>{tipo}</Selo>;

// ─── Relatório de Movimentação (IN/OUT) por Período e Tipo ───────────────────
function RelatorioLogistica() {
  const [de, setDe]     = useState(() => { const d = new Date(); d.setDate(d.getDate()-30); return diaISO(d); });
  const [ate, setAte]   = useState(() => hojeISO());
  const [tipo, setTipo] = useState('Todos');
  const [dados, setDados] = useState<Livre[]>([]);
  const [carregando, setCarregando] = useState(false);

  useEffect(() => { buscar(); }, []);

  const buscar = async () => {
    setCarregando(true);
    let q = supabase.from('logistica_manifestos').select('*')
      .gte('data', de).lte('data', ate).order('data', { ascending: false });
    if (tipo !== 'Todos') q = q.eq('tipo', tipo);
    const { data } = await q;
    setDados(data || []);
    setCarregando(false);
  };

  const fmtDt = (d: unknown) => d ? String(d).slice(0, 10).split('-').reverse().join('/') : '—';   // o dia do texto AAAA-MM-DD: new Date() jogava para o dia anterior (fuso)

  const recebimentos   = dados.filter(m => m.tipo === 'Recebimento');
  const envios         = dados.filter(m => m.tipo === 'Envio');
  const transferencias = dados.filter(m => m.tipo === 'Transferencia');
  const somaQtd  = (lista: Livre[]) => lista.reduce((a: number,m)=>a+(Number(m.quantidade)||0),0);
  const somaPeso = (lista: Livre[]) => lista.reduce((a: number,m)=>a+(Number(m.peso)||0),0);
  const saldoQtd = somaQtd(recebimentos) - somaQtd(envios);

  // Agrupado por tipo de mercadoria
  const porMercadoria: Record<string, Livre> = dados.reduce((acc: Record<string, Livre>, m) => {
    const k = m.tipo_mercadoria || 'Outros';
    if (!acc[k]) acc[k] = { in:0, out:0, transf:0, qtdIn:0, qtdOut:0 };
    if (m.tipo === 'Recebimento')       { acc[k].in++;    acc[k].qtdIn  += Number(m.quantidade)||0; }
    else if (m.tipo === 'Envio')        { acc[k].out++;   acc[k].qtdOut += Number(m.quantidade)||0; }
    else if (m.tipo === 'Transferencia') acc[k].transf++;
    return acc;
  }, {});

  return (
    <div>
      <div className="sec-card">
        <div className="sec-hdr"><span>Filtros do Relatório</span></div>
        <div className="sec-body">
          <div className="acn-filtros acn-filtros-campos">
            <div className="form-group">
              <label className="acn-label">De</label>
              <input type="date" className="acn-input" value={de} onChange={e=>setDe(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="acn-label">Até</label>
              <input type="date" className="acn-input" value={ate} onChange={e=>setAte(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="acn-label">Tipo</label>
              <select className="acn-input" value={tipo} onChange={e=>setTipo(e.target.value)}>
                <option value="Todos">Todos</option>
                {TIPOS_MANIFESTO.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <Botao variante="primario" onClick={buscar}>Filtrar</Botao>
          </div>
        </div>
      </div>

      <div className="sec-card">
        <div className="sec-hdr"><span>Totais do Período</span></div>
        <div className="sec-body">
          <Indicadores carregando={carregando} itens={[
            { l: 'Recebimentos (IN)',   v: recebimentos.length,   sub: `${somaQtd(recebimentos)} un. · ${somaPeso(recebimentos).toFixed(1)} kg`, tom: 'ok' },
            { l: 'Envios (OUT)',        v: envios.length,         sub: `${somaQtd(envios)} un. · ${somaPeso(envios).toFixed(1)} kg`,             tom: 'info' },
            { l: 'Transferências',      v: transferencias.length, sub: `${somaQtd(transferencias)} un.`,                                         tom: 'atencao' },
            { l: 'Saldo (IN − OUT)',    v: `${saldoQtd>=0?'+':''}${saldoQtd}`, sub: 'unidades',                                                 tom: saldoQtd>=0 ? 'ok' : 'erro' },
            { l: 'Total de Movimentos', v: dados.length,          sub: `${de.split('-').reverse().join('/')} a ${ate.split('-').reverse().join('/')}`, tom: 'neutro' },
          ]} />
        </div>
      </div>

      <div className="sec-card">
        <div className="sec-hdr"><span>Por Tipo de Mercadoria</span></div>
        <div className="sec-body acn-rolagem">
          {carregando ? <div className="acn-empty">Carregando...</div> : Object.keys(porMercadoria).length === 0 ? (
            <div className="acn-empty">Nenhuma movimentação no período.</div>
          ) : (
            <table className="acn-tabela">
              <thead><tr><th>Mercadoria</th><th>Recebimentos</th><th>Qtd. Recebida</th><th>Envios</th><th>Qtd. Enviada</th><th>Transferências</th></tr></thead>
              <tbody>
                {Object.entries(porMercadoria).map(([k,v]) => (
                  <tr key={k}>
                    <td>{k}</td>
                    <td className="acn-num acn-forte">{v.in}</td>
                    <td className="acn-num">{v.qtdIn} un.</td>
                    <td className="acn-num acn-forte">{v.out}</td>
                    <td className="acn-num">{v.qtdOut} un.</td>
                    <td className="acn-num acn-forte">{v.transf}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="sec-card">
        <div className="sec-hdr"><span>Movimentos do Período ({dados.length})</span></div>
        <div className="sec-body acn-rolagem">
          {carregando ? <div className="acn-empty">Carregando...</div> : dados.length === 0 ? (
            <div className="acn-empty">Nenhuma movimentação no período.</div>
          ) : (
            <table className="acn-tabela acn-densa">
              <thead><tr><th>Data</th><th>Tipo</th><th>Remetente</th><th>Destinatário</th><th>Mercadoria</th><th>Qtd</th></tr></thead>
              <tbody>
                {dados.map(m => (
                  <tr key={m.id}>
                    <td className="acn-num">{fmtDt(m.data)}</td>
                    <td><SeloTipo tipo={m.tipo} /></td>
                    <td>{m.remetente}</td>
                    <td>{m.destinatario || '—'}</td>
                    <td className="acn-texto-longo acn-texto-medio">{m.tipo_mercadoria}: {m.descricao}</td>
                    <td className="acn-num">{m.quantidade || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Fretes (Fase 4) — cotação de transportadoras + linha do tempo até Entregue ──
const VAZIO_FRETE = {
  direcao: 'inbound', descricao: '', origem: '', destino: '', data_prevista: '', pedido_compra_id: '',
  // Dados fiscais/logísticos do transporte
  cnpj_cpf_pagador: '', cep_origem: '', cep_destino: '',
  cnpj_cpf_remetente: '', cnpj_cpf_destinatario: '',
  valor_nota: '', quantidade_volumes: '', peso_total: '',
  medida_altura: '', medida_largura: '', medida_comprimento: '',
  // Vínculo a processo (OP/OS ou Licitação) — null = motivo só em texto livre (descricao)
  vinculo_tipo: null as string | null, vinculo_id: null as string | null, vinculo_desc: '',
};
const VAZIO_COTACAO_FRETE = { transportadora_nome: '', valor: '', condicao_pagamento: '', prazo_entrega: '' };

async function uploadArquivoFrete(file: File, pasta: string): Promise<{ url: string; nome: string; error?: string }> {
  const nomeLimpo = file.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9.\-_]/g, '_');
  const path = `${pasta}/${Date.now()}_${nomeLimpo}`;
  // bucket privado (plano do bucket privado, B1, 26/11/2026): o banco guarda "privado:<caminho>"
  const { valor, erro } = await enviarArquivoPrivado(path, file, file.type || undefined);
  if (erro || !valor) return { url: '', nome: '', error: explicarErroDeEnvio(erro, file) };
  return { url: valor, nome: file.name };
}

// Etapa 12b3 (01/10/2026): a cor do status do frete vem do Selo (uma cor por família, igual às outras telas); o objeto de cores
// à mão e o estilo dos botões da tabela saíram.

// ─── Autocomplete de OP/OS — vínculo do frete a um processo (mesmo padrão de
// OplAutocomplete em FormacaoPrecosTab.tsx) ──────────────────────────────────
function OplAutocompleteFrete({ value, onSelect }: { value?: string; onSelect: (o: Livre | null) => void }) {
  const [query, setQuery]       = useState(value || '');
  const [resultados, setRes]    = useState<Opl[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [aberto, setAberto]     = useState(false);
  const timerRef                = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { setQuery(value || ''); }, [value]);

  const buscar = (texto: string) => {
    setQuery(texto);
    clearTimeout(timerRef.current!);
    if (!texto || texto.length < 2) { setRes([]); setAberto(false); return; }
    timerRef.current = setTimeout(async () => {
      setBuscando(true);
      const { data } = await supabase.from('oples')
        .select('id, opl, cliente_nome, status_geral')
        .or(`opl.ilike.%${texto}%,cliente_nome.ilike.%${texto}%`)
        .limit(8);
      setRes(data || []);
      setBuscando(false);
      setAberto(true);
    }, 300);
  };

  const selecionar = (op: Opl) => {
    setQuery(op.opl);
    setAberto(false);
    setRes([]);
    onSelect(op);
  };

  return (
    <div className="acn-sugestao">
      <input className="acn-input"
        placeholder="Buscar OP/OS por número ou cliente..."
        value={query}
        onChange={e => buscar(e.target.value)}
        onFocus={() => resultados.length > 0 && setAberto(true)}
        onBlur={() => setTimeout(() => setAberto(false), 180)} />
      {aberto && (
        <div className="acn-sugestao-lista">
          {buscando && <div className="acn-sugestao-vazio">Buscando...</div>}
          {!buscando && resultados.length === 0 && <div className="acn-sugestao-vazio">Nada encontrado.</div>}
          {resultados.map(o => (
            <div key={o.id} className="acn-sugestao-item" onMouseDown={() => selecionar(o)}>
              <strong>{o.opl}</strong> — {o.cliente_nome} <span className="acn-fraco">({o.status_geral})</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Autocomplete de Licitação — vínculo do frete a um processo ──────────────
function LicitacaoAutocompleteFrete({ value, onSelect }: { value?: string; onSelect: (l: Livre | null) => void }) {
  const [query, setQuery]       = useState(value || '');
  const [resultados, setRes]    = useState<Livre[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [aberto, setAberto]     = useState(false);
  const timerRef                = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { setQuery(value || ''); }, [value]);

  const buscar = (texto: string) => {
    setQuery(texto);
    clearTimeout(timerRef.current!);
    if (!texto || texto.length < 2) { setRes([]); setAberto(false); return; }
    timerRef.current = setTimeout(async () => {
      setBuscando(true);
      const { data } = await supabase.from('licitacoes_basico')
        .select('id, numero, nome_projeto, orgao')
        .or(`numero.ilike.%${texto}%,nome_projeto.ilike.%${texto}%`)
        .limit(8);
      setRes(data || []);
      setBuscando(false);
      setAberto(true);
    }, 300);
  };

  const selecionar = (l: Livre) => {
    setQuery(`${l.numero} — ${l.nome_projeto}`);
    setAberto(false);
    setRes([]);
    onSelect(l);
  };

  return (
    <div className="acn-sugestao">
      <input className="acn-input"
        placeholder="Buscar licitação por número ou nome do projeto..."
        value={query}
        onChange={e => buscar(e.target.value)}
        onFocus={() => resultados.length > 0 && setAberto(true)}
        onBlur={() => setTimeout(() => setAberto(false), 180)} />
      {aberto && (
        <div className="acn-sugestao-lista">
          {buscando && <div className="acn-sugestao-vazio">Buscando...</div>}
          {!buscando && resultados.length === 0 && <div className="acn-sugestao-vazio">Nada encontrado.</div>}
          {resultados.map(l => (
            <div key={l.id} className="acn-sugestao-item" onMouseDown={() => selecionar(l)}>
              <strong>{l.numero}</strong> — {l.nome_projeto} <span className="acn-fraco">({l.orgao})</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function FretesPanel({ currentUser }: { currentUser: UsuarioLogado }) {
  const [fretes, setFretes] = useState<FreteLog[]>([]);
  const { naoLidoSet: fretesNaoLidos } = useUnreadMap('pcp_fretes', fretes.map((f)=>f.id), currentUser);
  const [pedidosCompra, setPedidosCompra] = useState<Livre[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...VAZIO_FRETE });
  const [salvandoFrete, setSalvandoFrete] = useState(false);

  const [modalFrete, setModalFrete] = useState<FreteLog | null>(null);
  const marcarComoLidoFrete = useMarkAsRead('pcp_fretes', modalFrete?.id, currentUser);
  const fecharModalFrete = () => { marcarComoLidoFrete(); setModalFrete(null); setEditEmb(null); };
  // Edição da embalagem do frete (pedido do usuário em 15/10/2026): o Almoxarifado grava volumes, peso e medidas ao embalar,
  // e quando uma medida ficava em branco não havia onde corrigir depois. null = não está editando.
  const [editEmb, setEditEmb] = useState<Livre | null>(null);
  const [opDoFrete, setOpDoFrete] = useState<Opl | null>(null);   // a OP ligada ao frete aberto (para avisar se ela é FOB)
  // 27/11/2026 (pedido do Financeiro): a cotação precisa do CPF/CNPJ do cliente e do valor da NF-e; saem da OP ligada ao frete (valor da NF-e = valor total da OP)
  const [clientesDaOp, setClientesDaOp] = useState<Livre[]>([]);
  const [erroDadosDaOp, setErroDadosDaOp] = useState('');
  const [docDigitado, setDocDigitado] = useState('');
  const [ocupadoDoc, setOcupadoDoc] = useState('');
  const docDaOp = opDoFrete ? documentoDaOp(opDoFrete, clientesDaOp) : null;
  const valorNfDaOp = opDoFrete ? valorDaNfDaOp(opDoFrete) : null;
  const [salvandoEmb, setSalvandoEmb] = useState(false);
  const [cotacoes, setCotacoes] = useState<CotacaoFrete[]>([]);
  const [loadingCotacoes, setLoadingCotacoes] = useState(false);
  const [novaCotacao, setNovaCotacao] = useState({ ...VAZIO_COTACAO_FRETE });
  const [novoAnexoCotacao, setNovoAnexoCotacao] = useState<File|null>(null);
  const [enviandoCotacao, setEnviandoCotacao] = useState(false);
  const [vencedoraId, setVencedoraId] = useState<string|null>(null);
  const [justificativa, setJustificativa] = useState('');
  const [confirmando, setConfirmando] = useState(false);
  const [canhotoFile, setCanhotoFile] = useState<File|null>(null);
  const [enviandoCanhoto, setEnviandoCanhoto] = useState(false);
  // CT-e / rastreio — preenchidos depois que a transportadora coleta a carga
  const [numeroCte, setNumeroCte] = useState('');
  const [codigoRastreio, setCodigoRastreio] = useState('');
  const [urlRastreio, setUrlRastreio] = useState('');
  const [salvandoRastreio, setSalvandoRastreio] = useState(false);

  // ── Fluxo de aprovação por alçada (Fase 4 — espelha ComprasTab.tsx) ──────
  const [alcadasFrete, setAlcadasFrete]         = useState<AlcadaFrete[]>([]);
  const [aprovacoesFrete, setAprovacoesFrete]   = useState<AprovacaoFrete[]>([]);
  const [respondendoAprovacao, setRespondendoAprovacao] = useState(false);

  // ── Aproveitamento de frete ───────────────────────────────────────────────
  // Sugere juntar envios da mesma região com entrega no mesmo período (ex:
  // várias carretinhas pra mesma região na mesma semana cabem num caminhão só).
  // Só sugere — juntar é decisão do usuário.
  const [janelaDias, setJanelaDias] = useState(7);
  const [juntando, setJuntando] = useState<string|null>(null);
  const aproveitamentos = acharAproveitamentos(fretes, janelaDias);

  const juntarGrupo = async (g: Livre) => {
    if (!await confirmar(
      `Juntar ${g.fretes.length} envios para ${g.regiao} numa carga só?

` +
      `Entregas entre ${g.dataMin.split('-').reverse().join('/')} e ${g.dataMax.split('-').reverse().join('/')}.
` +
      `Peso somado: ${g.pesoTotal} kg · ${g.volumesTotal} volume(s).

` +
      `Eles continuam como solicitações separadas, mas ficam marcados como a mesma carga para cotar juntos.`
    )) return;
    setJuntando(g.chave);
    const grupoId = crypto.randomUUID();
    const obs = `Carga agrupada: ${g.fretes.length} envios para ${g.regiao}`;
    const { error } = await supabase.from('pcp_fretes')
      .update({ grupo_envio_id: grupoId, grupo_envio_obs: obs })
      .in('id', g.fretes.map((f: FreteLog) => f.id));
    setJuntando(null);
    if (error) { alert('Erro ao agrupar: ' + error.message); return; }
    alert(`${g.fretes.length} envios agrupados. Cote uma vez só para a carga inteira.`);
    fetchAll();
  };

  const desfazerGrupo = async (grupoId: string) => {
    if (!await confirmar('Desfazer este agrupamento? Os envios voltam a ser cotados separadamente.')) return;
    await supabase.from('pcp_fretes')
      .update({ grupo_envio_id: null, grupo_envio_obs: null }).eq('grupo_envio_id', grupoId);
    fetchAll();
  };

  const fetchAll = async () => {
    setLoading(true);
    const [{ data: fData }, { data: pData }, { data: aData }] = await Promise.all([
      supabase.from('pcp_fretes').select('*').order('criado_em', { ascending: false }),
      supabase.from('pcp_pedidos_compra').select('id, numero_pedido, descricao_material').eq('status_compra', 'Comprado'),
      supabase.from('fretes_alcadas_aprovacao').select('*').eq('ativo', true).order('nivel'),
    ]);
    // V4b do "ver valores no banco" (26/11/2026): o valor do frete e o da nota moram em `pcp_fretes_valores`; quem não pode ver recebe nulo
    const comValor = await anexarValoresDosFretes(fData || []);
    if (comValor.erro) mostrarAviso('Não foi possível ler os valores dos fretes (' + comValor.erro + '). Os valores podem aparecer vazios; atualize a tela.', 'erro');
    setFretes(comValor.fretes);
    setPedidosCompra(pData || []);
    setAlcadasFrete(aData || []);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  // Deep-link vindo do painel de Menções ("Frete X" clicável, contexto
  // 'frete_aprovacao') — abre o detalhe do frete em vez de só cair na
  // aba de Logística genérica.
  useEffect(() => {
    const tentarAbrir = () => {
      const pend = (window as Livre).__acnDeepLink;
      if (!pend || pend.contexto !== 'frete_aprovacao') return;
      (window as Livre).__acnDeepLink = null;
      supabase.from('pcp_fretes').select('*').eq('id', pend.contextoId).maybeSingle()
        .then(async ({ data }) => { if (data) setModalFrete((await anexarValoresDoFrete(data)).frete); });
    };
    tentarAbrir();
    window.addEventListener('acn:abrir-registro', tentarAbrir);
    return () => window.removeEventListener('acn:abrir-registro', tentarAbrir);
  }, []);

  const criarFrete = async () => {
    if (!form.descricao.trim()) { alert('Descreva o frete.'); return; }
    // R17 (13/10/2026): os CEPs, quando informados, precisam ser válidos (a conferência da embalagem); continuam opcionais neste formulário
    const recusaCep = (await conferirCepAntesDeSalvar(form.cep_origem, 'CEP de origem')) || (await conferirCepAntesDeSalvar(form.cep_destino, 'CEP de destino'));
    if (recusaCep) { alert(recusaCep); return; }
    setSalvandoFrete(true);
    const numOrNull = (v: unknown) => v === '' || v == null ? null : parseFloat(String(v).replace(',', '.'));
    const { error } = await supabase.from('pcp_fretes').insert([{
      direcao: form.direcao,
      descricao: form.descricao.trim(),
      origem: form.origem.trim() || null,
      destino: form.destino.trim() || null,
      data_prevista: form.data_prevista || null,
      pedido_compra_id: form.pedido_compra_id || null,
      // Dados fiscais/logísticos
      cnpj_cpf_pagador:      form.cnpj_cpf_pagador.trim()      || null,
      cep_origem:            cepParaGravar(form.cep_origem),
      cep_destino:           cepParaGravar(form.cep_destino),
      cnpj_cpf_remetente:    form.cnpj_cpf_remetente.trim()    || null,
      cnpj_cpf_destinatario: form.cnpj_cpf_destinatario.trim() || null,
      valor_nota:            numOrNull(form.valor_nota),
      quantidade_volumes:    form.quantidade_volumes === '' ? null : parseInt(form.quantidade_volumes, 10),
      peso_total:            numOrNull(form.peso_total),
      medida_altura:         numOrNull(form.medida_altura),
      medida_largura:        numOrNull(form.medida_largura),
      medida_comprimento:    numOrNull(form.medida_comprimento),
      // Vínculo a processo
      vinculo_tipo: form.vinculo_tipo || null,
      vinculo_id:   form.vinculo_id   || null,
      vinculo_desc: form.vinculo_desc || null,
      criado_por: currentUser?.email,
      criado_por_nome: currentUser?.nome,
    }]);
    setSalvandoFrete(false);
    if (error) { alert('Erro: ' + error.message); return; }
    setForm({ ...VAZIO_FRETE }); setShowForm(false); fetchAll();
  };

  // Quem corrige a embalagem: Admin e Gerente (decidido com o usuário em 15/10/2026), até o frete ser entregue.
  // Cancelado também trava: não há mais o que cotar nem transportar.
  const podeEditarEmbalagem = (f: FreteLog) =>
    ehAdminOuGerente(currentUser) && !!f && f.status !== 'Entregue' && f.status !== 'Cancelado';

  const abrirEdicaoEmbalagem = () => {
    const txt = (v: unknown) => (v == null ? '' : String(v).replace('.', ','));
    setEditEmb({
      volumes: txt(modalFrete!.quantidade_volumes), peso: txt(modalFrete!.peso_total),
      altura: txt(modalFrete!.medida_altura), largura: txt(modalFrete!.medida_largura), comprimento: txt(modalFrete!.medida_comprimento),
    });
  };

  const salvarEmbalagem = async () => {
    if (!modalFrete || !editEmb) return;
    const n = (v: unknown) => { const x = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(x) ? x : 0; };
    const volumes = parseInt(String(editEmb.volumes), 10);
    // as três medidas e o peso são obrigatórios, como na embalagem do Almoxarifado: é por elas que a transportadora cota
    if (!(volumes >= 1)) { mostrarAviso('Informe a quantidade de volumes (pelo menos 1).', 'atencao'); return; }
    if (!(n(editEmb.peso) > 0)) { mostrarAviso('Informe o peso total (kg).', 'atencao'); return; }
    if (!(n(editEmb.altura) > 0 && n(editEmb.largura) > 0 && n(editEmb.comprimento) > 0)) {
      mostrarAviso('Informe as três medidas da embalagem (altura, largura e comprimento, em cm).', 'atencao'); return;
    }
    setSalvandoEmb(true);
    const novo = {
      quantidade_volumes: volumes, peso_total: n(editEmb.peso),
      medida_altura: n(editEmb.altura), medida_largura: n(editEmb.largura), medida_comprimento: n(editEmb.comprimento),
    };
    const { error } = await supabase.from('pcp_fretes').update(novo).eq('id', modalFrete.id);
    if (error) { setSalvandoEmb(false); mostrarAviso('Não foi possível salvar a embalagem: ' + error.message, 'erro'); return; }
    // a remessa parcial guarda uma cópia desses números (op_remessas): mantém as duas iguais
    const { error: erroRem } = await supabase.from('op_remessas').update({
      volumes: novo.quantidade_volumes, peso_total: novo.peso_total,
      medida_altura: novo.medida_altura, medida_largura: novo.medida_largura, medida_comprimento: novo.medida_comprimento,
    }).eq('frete_id', modalFrete.id);
    logChange({ module: 'logistica', entityType: 'pcp_fretes', entityId: modalFrete.id, changeType: 'UPDATE',
      oldRow: modalFrete, newRow: { ...modalFrete, ...novo }, user: currentUser });
    setSalvandoEmb(false);
    setModalFrete((m) => ({ ...m!, ...novo }));
    setEditEmb(null);
    fetchAll();
    if (erroRem) mostrarAviso('A embalagem do frete foi salva, mas a cópia na remessa da OP não: ' + erroRem.message, 'atencao');
    else mostrarAviso('Embalagem do frete atualizada.', 'ok');
  };

  // 27/11/2026: grava o CPF/CNPJ do cliente na OP (a Logística pode completar; o vendedor também corrige pela edição da OP)
  const gravarDocumentoNaOp = async (valor: unknown) => {
    if (!opDoFrete || ocupadoDoc) return;
    setOcupadoDoc('gravar');
    const r = await gravarDocumentoDaOp({ op: opDoFrete, valor, usuario: currentUser });
    setOcupadoDoc('');
    if (!r.ok) { mostrarAviso(r.erro || 'Não foi possível gravar o CPF/CNPJ.', 'erro'); return; }
    setOpDoFrete((o) => ({ ...o!, cliente_documento: String(valor).replace(/\D/g, '') }));
    setDocDigitado('');
    mostrarAviso(r.semHistorico ? 'CPF/CNPJ gravado na OP, mas o histórico da OP não foi atualizado: ' + r.semHistorico : 'CPF/CNPJ do cliente gravado na OP.', r.semHistorico ? 'atencao' : 'ok');
  };
  const pedirDocumentoAoComercial = async () => {
    if (!opDoFrete || ocupadoDoc) return;
    setOcupadoDoc('pedir');
    const r = await pedirDocumentoAoVendedor({ op: opDoFrete, usuario: currentUser, setor: 'Logística' });
    setOcupadoDoc('');
    if (!r.ok) { mostrarAviso(r.erro || 'Não foi possível avisar o vendedor.', 'erro'); return; }
    mostrarAviso(`Pedido enviado na caixa de Menções de ${(r.avisados || []).join(', ')}.` + (r.semHistorico ? ' (o andamento da OP não foi atualizado)' : ''), r.semHistorico ? 'atencao' : 'ok');
  };

  const abrirModalFrete = async (f: FreteLog) => {
    setEditEmb(null);
    setOpDoFrete(null);
    if (f.vinculo_tipo === 'op_os' && f.vinculo_id) {
      setClientesDaOp([]); setErroDadosDaOp(''); setDocDigitado('');
      supabase.from('oples').select('id,opl,frete_responsavel,status_geral,cliente_id,cliente_nome,cliente_documento,cnpj_faturamento,responsavel_comercial,vendedor,criado_por,criado_por_nome').eq('id', f.vinculo_id).maybeSingle().then(async ({ data, error }) => {
        if (error) { setErroDadosDaOp(`Não foi possível ler os dados da OP (${error.message}).`); return; }
        if (!data) { setOpDoFrete(null); return; }
        // o valor total da OP mora em outra tabela (quem não vê valores recebe nulo)
        const comValor = await anexarValoresDaOp(data);
        const lidos = await lerClientesDasOps([comValor.op]);
        const falhas = [comValor.erro && `o valor da OP (${comValor.erro})`, lidos.erro && `o cadastro do cliente (${lidos.erro})`].filter(Boolean);
        setClientesDaOp(lidos.clientes);
        setErroDadosDaOp(falhas.length ? `Não foi possível ler ${falhas.join(' e ')}.` : '');
        setOpDoFrete(comValor.op);
      });
    }
    setModalFrete(f);
    setNovaCotacao({ ...VAZIO_COTACAO_FRETE });
    setNovoAnexoCotacao(null);
    setVencedoraId(f.vencedora_id || null);
    setJustificativa(f.justificativa_vencedora || '');
    setCanhotoFile(null);
    setNumeroCte(f.numero_cte || '');
    setCodigoRastreio(f.codigo_rastreio || '');
    setUrlRastreio(f.url_rastreio || '');
    setLoadingCotacoes(true);
    const { data } = await supabase.from('pcp_cotacoes_fretes')
      .select('*').eq('frete_id', f.id).order('criado_em', { ascending: true });
    // V4b (26/11/2026): o valor de cada cotação e o da aprovação moram em tabelas à parte; quem não pode ver recebe nulo
    const cotComValor = await anexarValoresDasCotacoesDeFrete(data || []);
    if (cotComValor.erro) mostrarAviso('Não foi possível ler os valores das cotações (' + cotComValor.erro + ').', 'erro');
    setCotacoes(cotComValor.cotacoes);
    if (f.status === 'Aguardando Aprovação') {
      const { data: aprov } = await supabase.from('pcp_aprovacoes_fretes')
        .select('*').eq('frete_id', f.id).order('nivel', { ascending: true });
      const aprovComValor = await anexarValoresDasAprovacoesDeFrete(aprov || []);
      setAprovacoesFrete(aprovComValor.aprovacoes);
    } else {
      setAprovacoesFrete([]);
    }
    setLoadingCotacoes(false);
  };

  const adicionarCotacao = async () => {
    if (!modalFrete) return;
    if (!novaCotacao.transportadora_nome.trim() || !novaCotacao.valor) {
      alert('Informe ao menos o nome da transportadora e o valor.'); return;
    }
    if (novoAnexoCotacao && novoAnexoCotacao.size > 10 * 1024 * 1024) {
      alert(`Anexo muito grande (${(novoAnexoCotacao.size/1024/1024).toFixed(1)} MB). O limite é 10 MB.`);
      return;
    }
    setEnviandoCotacao(true);
    let anexo: { url:string; nome:string } | null = null;
    if (novoAnexoCotacao) {
      const res = await uploadArquivoFrete(novoAnexoCotacao, 'pcp-fretes-cotacoes');
      if (res.error) { alert('Erro ao enviar anexo: ' + res.error); setEnviandoCotacao(false); return; }
      anexo = res;
    }
    const { error } = await supabase.from('pcp_cotacoes_fretes').insert([{
      frete_id: modalFrete.id,
      transportadora_nome: novaCotacao.transportadora_nome.trim(),
      valor: numeroOuNulo(novaCotacao.valor) || null,
      condicao_pagamento: novaCotacao.condicao_pagamento.trim() || null,
      prazo_entrega: novaCotacao.prazo_entrega.trim() || null,
      anexo_url: anexo?.url || null,
      anexo_nome: anexo?.nome || null,
      criado_por: currentUser?.email,
      criado_por_nome: currentUser?.nome,
    }]);
    setEnviandoCotacao(false);
    if (error) { alert('Erro ao salvar cotação: ' + error.message); return; }
    setNovaCotacao({ ...VAZIO_COTACAO_FRETE });
    setNovoAnexoCotacao(null);
    abrirModalFrete(modalFrete);
  };

  const excluirCotacao = async (id: string) => {
    if (!await confirmar('Remover esta cotação?')) return;
    await supabase.from('pcp_cotacoes_fretes').delete().eq('id', id);
    if (vencedoraId === id) setVencedoraId(null);
    abrirModalFrete(modalFrete!);
  };

  // ── Notificações do fluxo de aprovação de Fretes (mesmo padrão de
  // notificarAprovadoresNivel/notificarCriadorPedido em ComprasTab.tsx) ──────
  const notificarAprovadoresNivelFrete = async (frete: FreteLog, nivelRow: Livre) => {
    try {
      const perfis = nivelRow.perfis_aprovadores || [];
      if (perfis.length === 0) return;
      const { data: aprovadores } = await supabase.from('auth_usuarios')
        .select('id, nome, email').in('perfil', perfis).eq('ativo', true);
      if (!aprovadores || aprovadores.length === 0) return;
      // V4c (26/11/2026): quem aprova o nível anterior pode não ver valores e então o frete chega aqui sem o valor (nulo): o aviso diz que o valor está no frete
      // em vez de mandar "—" ao próximo aprovador como se o frete fosse de graça.
      const temValor = frete.valor_frete != null;
      const valorFmt = temValor ? fmtReal(frete.valor_frete) : 'valor no frete (Logística › Fretes)';
      const texto = `Aprovação de frete necessária (Nível ${nivelRow.nivel} — ${nivelRow.nome}): ${frete.descricao} — ${valorFmt}`;
      for (const ap of aprovadores) {
        await supabase.from('mencoes').insert({
          mencionado_id: String(ap.id), mencionado_nome: ap.nome,
          mencionante_id: String(currentUser?.id || ''), mencionante_nome: currentUser?.nome || '',
          contexto: 'frete_aprovacao', contexto_id: String(frete.id),
          contexto_descricao: frete.descricao,
          campo: 'aprovacao_nivel', texto_trecho: texto,
          aba_destino: 'logistica', lida: false, criado_em: new Date().toISOString(),
        });
      }
      const emails = aprovadores.map((a) => a.email).filter(Boolean);
      if (emails.length > 0) {
        const html = `<h3>Aprovação de frete necessária</h3>
          <p><strong>Nível ${nivelRow.nivel} — ${nivelRow.nome}</strong></p>
          <p>Frete: ${frete.descricao}<br>Transportadora: ${frete.transportadora}<br>Valor: ${valorFmt}</p>
          <p>Acesse o sistema (aba Logística → Fretes) para aprovar ou rejeitar.</p>`;
        await supabase.functions.invoke('send-email', {
          body: { to: emails, subject: `Aprovação necessária — Frete ${frete.descricao}`, html },
        });
      }
    } catch (e) { console.warn('Falha ao notificar aprovadores do frete:', e); }
  };

  const notificarCriadorFrete = async (frete: FreteLog, mensagem: string) => {
    try {
      if (!frete.criado_por) return;
      const { data: criador } = await supabase.from('auth_usuarios')
        .select('id, nome').eq('email', frete.criado_por).maybeSingle();
      if (!criador) return;
      await supabase.from('mencoes').insert({
        mencionado_id: String(criador.id), mencionado_nome: criador.nome,
        mencionante_id: String(currentUser?.id || ''), mencionante_nome: currentUser?.nome || '',
        contexto: 'frete_aprovacao', contexto_id: String(frete.id),
        contexto_descricao: frete.descricao,
        campo: 'resultado_aprovacao', texto_trecho: mensagem,
        aba_destino: 'logistica', lida: false, criado_em: new Date().toISOString(),
      });
    } catch (e) { console.warn('Falha ao notificar criador do frete:', e); }
  };

  // O frete saiu ("Em Trânsito"): a OP não espera mais o canhoto, segue para a liberação comercial (pedido do usuário em 29/10/2026; regra e porquê em FreteDaOp.ts).
  // Quem está na tela vê o que aconteceu; o histórico da OP e o recado no acompanhamento ficam gravados. Frete de OS, de licitação ou de OP que não esperava o frete não muda nada.
  const liberarOpAoSairOFrete = async (frete: FreteLog) => {
    const r = await liberarOpQuandoOFreteSai({ frete, quando: 'saida', usuario: currentUser });
    if (r.erro) { mostrarAviso(`O frete saiu, mas não foi possível liberar a OP ${r.opl || ''} para o Comercial: ${r.erro}\nA OP continua em "Aguardando Cotação Frete".`, 'erro'); return; }
    if (!r.opl || (!r.avancou && r.motivo !== 'outros')) return;
    const texto = r.avancou
      ? `🚚 Frete em trânsito — ${frete.descricao}\nTransportadora: ${frete.transportadora || '—'}. A OP segue para a liberação comercial sem esperar a entrega.`
      : `🚚 Frete em trânsito — ${frete.descricao}\nAinda há ${r.abertos} frete(s) desta OP sem sair: ela segue para a liberação comercial quando todos saírem.`;
    try {
      await supabase.from('op_acompanhamentos').insert({
        referencia_id: r.opl, referencia_tipo: 'op', referencia_desc: frete.vinculo_desc, setor: 'Logística', texto,
        usuario_id: String(currentUser?.id || ''), usuario_nome: currentUser?.nome || 'Sistema', criado_em: new Date().toISOString(),
      });
    } catch (e) { console.warn('Falha ao postar o recado de saída do frete:', e); }
    mostrarAviso(r.avancou ? `Frete em trânsito: a OP ${r.opl} seguiu para a liberação comercial.` : `Frete em trânsito. A OP ${r.opl} ainda tem ${r.abertos} frete(s) sem sair e segue quando todos saírem.`, r.avancou ? 'ok' : 'atencao');
  };

  const confirmarFreteComVencedora = async () => {
    if (!modalFrete) return;
    // 3 cotações é o recomendado, não mais obrigatório — nem sempre dá pra
    // conseguir 3 transportadoras pro mesmo frete.
    if (!vencedoraId) { alert('Selecione a cotação vencedora.'); return; }
    if (!justificativa.trim()) { alert('Informe a justificativa da cotação vencedora.'); return; }
    const vencedora = cotacoes.find(c => c.id === vencedoraId);
    if (!vencedora) { alert('Cotação vencedora inválida.'); return; }
    // V4b (26/11/2026): quem não vê valores recebe a cotação sem valor, e gravar daqui apagaria o valor do frete e escolheria a alçada errada (a conta sairia com zero).
    // Só para a ação, até as telas de gravação passarem pelas tabelas novas (V4c).
    // (quem vê valores e tem uma cotação antiga sem valor segue como sempre: o valor do frete fica vazio)
    if (valorDaCotacaoOuNulo(vencedora) == null && !podeVerValores(currentUser)) { alert(AVISO_SEM_VALOR_DO_FRETE); return; }
    setConfirmando(true);

    const niveis = alcadasFrete
      .filter(a => Number(a.valor_minimo) <= Number(vencedora.valor || 0))
      .sort((a,b) => a.nivel - b.nivel);

    if (niveis.length === 0) {
      // Sem alçada aplicável — comportamento de sempre, vai direto pra Em Trânsito.
      const novoRow = {
        transportadora: vencedora.transportadora_nome,
        valor_frete: vencedora.valor,
        vencedora_id: vencedoraId,
        justificativa_vencedora: justificativa.trim(),
        status: 'Em Trânsito',
        data_coleta: new Date().toISOString(),
      };
      const { error } = await supabase.from('pcp_fretes').update(novoRow).eq('id', modalFrete.id);
      setConfirmando(false);
      if (error) { alert('Erro: ' + error.message); return; }
      logChange({ module: 'logistica', entityType: 'pcp_fretes', entityId: modalFrete.id, changeType: 'UPDATE',
        oldRow: modalFrete, newRow: { ...modalFrete, ...novoRow }, user: currentUser });
      await liberarOpAoSairOFrete({ ...modalFrete, ...novoRow });
      fecharModalFrete();
      fetchAll();
      return;
    }

    // Alçada aplicável — vai pra Aguardando Aprovação e cria as pendências,
    // uma por nível, todas com status 'pendente' (resolvidas em ordem).
    const novoRowAprov = {
      transportadora: vencedora.transportadora_nome,
      valor_frete: vencedora.valor,
      vencedora_id: vencedoraId,
      justificativa_vencedora: justificativa.trim(),
      status: 'Aguardando Aprovação',
    };
    const { error } = await supabase.from('pcp_fretes').update(novoRowAprov).eq('id', modalFrete.id);
    if (error) { setConfirmando(false); alert('Erro: ' + error.message); return; }
    logChange({ module: 'logistica', entityType: 'pcp_fretes', entityId: modalFrete.id, changeType: 'UPDATE',
      oldRow: modalFrete, newRow: { ...modalFrete, ...novoRowAprov }, user: currentUser });
    await supabase.from('pcp_aprovacoes_fretes').insert(niveis.map(n => ({
      frete_id: modalFrete.id, nivel: n.nivel, nivel_nome: n.nome, valor_no_momento: vencedora.valor,
      status: 'pendente', solicitado_por: currentUser?.email, solicitado_por_nome: currentUser?.nome,
    })));
    const freteAtualizado = { ...modalFrete, transportadora: vencedora.transportadora_nome, valor_frete: vencedora.valor };
    await notificarAprovadoresNivelFrete(freteAtualizado, niveis[0]);
    setConfirmando(false);
    fecharModalFrete();
    fetchAll();
  };

  // Marca o nível pendente de menor número como aprovado e resolve em cascata —
  // notifica o próximo nível se sobrar alçada, ou libera pra "Em Trânsito" se
  // não sobrar nada (mesmo padrão de resolverPendenciaComoAprovada em ComprasTab.tsx).
  const souAprovadorParaFrete = (pendencia: AprovacaoFrete) => {
    if (!pendencia) return true;
    const alcada = alcadasFrete.find(a => a.nivel === pendencia.nivel);
    return !!(alcada && (alcada.perfis_aprovadores||[]).includes(currentUser?.perfil)) || currentUser?.perfil === 'Admin';
  };

  const aprovarNivelFreteAtivo = async () => {
    if (!modalFrete) return;
    const nivelAtivo = aprovacoesFrete.find(a => a.status === 'pendente');
    if (!nivelAtivo) return;
    if (!souAprovadorParaFrete(nivelAtivo)) {
      const quem = (alcadasFrete.find(a=>a.nivel===nivelAtivo.nivel)?.perfis_aprovadores||[]).join(', ');
      alert('Você não tem autorização para aprovar este frete. Aguardando: ' + (quem || '—'));
      return;
    }
    setRespondendoAprovacao(true);
    await supabase.from('pcp_aprovacoes_fretes').update({
      status: 'aprovado', respondido_por: currentUser?.email, respondido_por_nome: currentUser?.nome,
      respondido_em: new Date().toISOString(),
    }).eq('id', nivelAtivo.id);
    resolverMencoesRespondidas({ contexto: 'frete_aprovacao', contextoId: modalFrete.id, autorId: currentUser?.id, autorNome: currentUser?.nome });
    const { data: restantes } = await supabase.from('pcp_aprovacoes_fretes')
      .select('*').eq('frete_id', modalFrete.id).eq('status', 'pendente').order('nivel', { ascending: true });
    if (restantes && restantes.length > 0) {
      const proximaAlcada = alcadasFrete.find(a => a.nivel === restantes[0].nivel);
      if (proximaAlcada) await notificarAprovadoresNivelFrete(modalFrete, proximaAlcada);
    } else {
      const novoRow = { status: 'Em Trânsito', data_coleta: new Date().toISOString() };
      await supabase.from('pcp_fretes').update(novoRow).eq('id', modalFrete.id);
      logChange({ module: 'logistica', entityType: 'pcp_fretes', entityId: modalFrete.id, changeType: 'UPDATE',
        oldRow: modalFrete, newRow: { ...modalFrete, ...novoRow }, user: currentUser });
      await notificarCriadorFrete(modalFrete, `Frete aprovado e liberado — ${modalFrete.descricao}.`);
      await liberarOpAoSairOFrete({ ...modalFrete, ...novoRow });
    }
    setRespondendoAprovacao(false);
    fecharModalFrete();
    fetchAll();
  };

  const rejeitarNivelFreteAtivo = async () => {
    if (!modalFrete) return;
    const nivelAtivo = aprovacoesFrete.find(a => a.status === 'pendente');
    if (!nivelAtivo) return;
    if (!souAprovadorParaFrete(nivelAtivo)) {
      const quem = (alcadasFrete.find(a=>a.nivel===nivelAtivo.nivel)?.perfis_aprovadores||[]).join(', ');
      alert('Você não tem autorização para rejeitar este frete. Aguardando: ' + (quem || '—'));
      return;
    }
    const motivo = await pedirTexto('Motivo da rejeição:');
    if (motivo === null) return;
    if (!motivo.trim()) { alert('Informe o motivo.'); return; }
    setRespondendoAprovacao(true);
    await supabase.from('pcp_aprovacoes_fretes').update({
      status: 'rejeitado', respondido_por: currentUser?.email, respondido_por_nome: currentUser?.nome,
      respondido_em: new Date().toISOString(), resposta: motivo.trim(),
    }).eq('id', nivelAtivo.id);
    resolverMencoesRespondidas({ contexto: 'frete_aprovacao', contextoId: modalFrete.id, autorId: currentUser?.id, autorNome: currentUser?.nome });
    await supabase.from('pcp_aprovacoes_fretes').update({ status: 'cancelado' })
      .eq('frete_id', modalFrete.id).eq('status', 'pendente');
    const novoRowRej = { status: 'Cotação', vencedora_id: null as string | null, justificativa_vencedora: null as string | null };
    await supabase.from('pcp_fretes').update(novoRowRej).eq('id', modalFrete.id);
    logChange({ module: 'logistica', entityType: 'pcp_fretes', entityId: modalFrete.id, changeType: 'UPDATE',
      oldRow: modalFrete, newRow: { ...modalFrete, ...novoRowRej }, user: currentUser,
      metadata: { motivo_rejeicao: motivo.trim() } });
    await notificarCriadorFrete(modalFrete, `Frete rejeitado (Nível ${nivelAtivo.nivel} — ${nivelAtivo.nivel_nome}). Motivo: ${motivo.trim()}`);
    setRespondendoAprovacao(false);
    setVencedoraId(null);
    fecharModalFrete();
    fetchAll();
  };

  const salvarRastreio = async () => {
    if (!modalFrete) return;
    setSalvandoRastreio(true);
    const { error } = await supabase.from('pcp_fretes').update({
      numero_cte: numeroCte.trim() || null,
      codigo_rastreio: codigoRastreio.trim() || null,
      url_rastreio: urlRastreio.trim() || null,
    }).eq('id', modalFrete.id);
    setSalvandoRastreio(false);
    if (error) { alert('Erro: ' + error.message); return; }
    setModalFrete((f) => ({ ...f!, numero_cte: numeroCte.trim() || null, codigo_rastreio: codigoRastreio.trim() || null, url_rastreio: urlRastreio.trim() || null }));
    fetchAll();
  };

  // Ao finalizar o frete (Entregue), se ele estiver vinculado a um processo,
  // anexa automaticamente um registro no "andamento" daquele processo — mesmo
  // padrão que CRM (crm_historico) e Licitações (licitacao_documentos categoria
  // 'andamento') já usam pra timeline; pra OP/OS reaproveita op_acompanhamentos
  // (o mesmo que OplAcompModal.tsx grava).
  //
  // Achado na varredura de UX de 29/09/2026: a OP que sai por frete CIF
  // (embalagem → Aguardando Cotacao Frete, ver AlmoxarifadoTab.tsx) ficava
  // presa nesse status pra sempre — nada aqui avançava o status_geral dela
  // quando o frete chegava, então alguém precisava editar a OP na mão pra
  // destravar. Entregando um frete ligado a uma OP que ainda está
  // "Aguardando Cotacao Frete", ela segue sozinha pra liberação comercial —
  // o mesmo destino que o caminho FOB (sem frete a cotar) já usa. Desde 29/10/2026 ela segue
  // antes, quando o frete SAI (ver `liberarOpAoSairOFrete`); a entrega só alcança a OP que ainda esperava.
  const postarAndamentoVinculo = async (frete: FreteLog) => {
    if (!frete.vinculo_tipo || !frete.vinculo_id) return;
    // V4c (26/11/2026): o valor do frete saiu do texto do andamento. O andamento da OP é lido por qualquer pessoa da OP, e o valor agora é dado
    // protegido por "Ver valores" no banco; gravar o dinheiro aqui o devolveria, em texto solto, a quem não pode vê-lo. O andamento já gravado não foi mexido.
    const texto = `🚚 Frete entregue — ${frete.descricao}\nTransportadora: ${frete.transportadora || '—'}\nEntregue em: ${new Date().toLocaleString('pt-BR')}`;
    try {
      // Achado em 30/09/2026 (Etapa 7.11): os 5 fretes que já estavam em cotação foram criados ANTES da Etapa 1, quando o
      // Almoxarifado gravava 'opl' em vez de 'op_os'. Sem aceitar o valor antigo, a entrega deles seguiria sem avisar a OP
      // nem tirá-la de "Aguardando Cotacao Frete" — o mesmo travamento que a Etapa 1 corrigiu para os fretes novos.
      // Nenhum dado foi alterado: a leitura é que passou a reconhecer os dois nomes.
      if (frete.vinculo_tipo === 'op_os' || frete.vinculo_tipo === 'opl') {
        // 29/10/2026: a OP já segue para a liberação comercial quando o frete SAI (liberarOpAoSairOFrete). Este é o caminho de quem ainda estava esperando: o frete anterior a essa regra, ou o de uma
        // remessa que só pôde liberar a OP quando o último frete saísse. Fatia 5 das remessas (14/10/2026): OP com envio parcial tem um frete por remessa e só segue quando nenhum outro estiver sem sair.
        const lib = await liberarOpQuandoOFreteSai({ frete, quando: 'entrega', usuario: currentUser });
        if (lib.erro) console.warn('Falha ao liberar a OP pela entrega do frete:', lib.erro);
        // referencia_id do acompanhamento é o NÚMERO da OP (numero_opl), não o
        // UUID — é assim que OplAcompModal.tsx busca (AcnTabShared.tsx:1612,
        // `modalAcomp.numero_opl || String(modalAcomp.id)`). Bug irmão achado
        // na mesma varredura de 29/09/2026: com o UUID aqui, o recado nunca
        // aparecia na aba de Acompanhamento de ninguém, mesmo sendo gravado.
        await supabase.from('op_acompanhamentos').insert({
          referencia_id: lib.opl || frete.vinculo_id, referencia_tipo: 'op', referencia_desc: frete.vinculo_desc,
          setor: 'Logística', texto,
          usuario_id: String(currentUser?.id || ''), usuario_nome: currentUser?.nome || 'Sistema',
          criado_em: new Date().toISOString(),
        });
        if (lib.motivo === 'outros') {
          await supabase.from('op_acompanhamentos').insert({
            referencia_id: lib.opl!, referencia_tipo: 'op', referencia_desc: frete.vinculo_desc, setor: 'Logística',
            texto: `Este frete foi entregue, mas ainda há ${lib.abertos} frete(s) de outras remessas sem sair: a OP segue para a liberação comercial quando todos saírem.`,
            usuario_id: String(currentUser?.id || ''), usuario_nome: currentUser?.nome || 'Sistema', criado_em: new Date().toISOString(),
          });
        }
      } else if (frete.vinculo_tipo === 'licitacao') {
        await supabase.from('licitacao_documentos').insert({
          licitacao_id: frete.vinculo_id, categoria: 'andamento', nome: 'Andamento', conteudo: texto,
          criado_por: currentUser?.email, criado_por_nome: currentUser?.nome, criado_em: new Date().toISOString(),
        });
      }
    } catch (e) { console.warn('Falha ao postar andamento do frete:', e); }
  };

  const marcarEntregue = async () => {
    if (!modalFrete || !canhotoFile) return;
    if (canhotoFile.size > 10 * 1024 * 1024) {
      alert(`Canhoto muito grande (${(canhotoFile.size/1024/1024).toFixed(1)} MB). O limite é 10 MB.`);
      return;
    }
    setEnviandoCanhoto(true);
    const res = await uploadArquivoFrete(canhotoFile, 'pcp-fretes-canhotos');
    if (res.error) { alert('Erro ao enviar canhoto: ' + res.error); setEnviandoCanhoto(false); return; }
    const novoRow = {
      status: 'Entregue',
      data_entrega: new Date().toISOString(),
      canhoto_url: res.url,
      canhoto_nome: res.nome,
    };
    const { error } = await supabase.from('pcp_fretes').update(novoRow).eq('id', modalFrete.id);
    setEnviandoCanhoto(false);
    if (error) { alert('Erro: ' + error.message); return; }
    logChange({ module: 'logistica', entityType: 'pcp_fretes', entityId: modalFrete.id, changeType: 'UPDATE',
      oldRow: modalFrete, newRow: { ...modalFrete, ...novoRow }, user: currentUser });
    await postarAndamentoVinculo(modalFrete);
    fecharModalFrete();
    fetchAll();
  };

  const cancelarFrete = async (f: FreteLog) => {
    const motivo = await pedirTexto('Motivo do cancelamento:');
    if (motivo === null) return;
    const novoRow = {
      status: 'Cancelado',
      observacoes: [f.observacoes, `Cancelado: ${motivo}`].filter(Boolean).join(' · '),
    };
    await supabase.from('pcp_fretes').update(novoRow).eq('id', f.id);
    logChange({ module: 'logistica', entityType: 'pcp_fretes', entityId: f.id, changeType: 'UPDATE',
      oldRow: f, newRow: { ...f, ...novoRow }, user: currentUser });
    fetchAll();
  };

  // R7 (13/10/2026): `fmt` é o que aparece NA TELA e respeita a marca "ver valores" (desligada = ***); `fmtReal` é o valor de verdade, para os textos que vão para OUTRAS pessoas
  // (a menção de aprovação de frete precisa do valor mesmo quando quem pediu a aprovação não o vê)
  const fmtReal = (v: number | null | undefined) => v
    ? new Intl.NumberFormat('pt-BR', { style:'currency', currency:'BRL' }).format(v) : '—';
  const fmt = (v: number | null | undefined) => (v && !podeVerValores(currentUser)) ? '***' : fmtReal(v);
  const fmtDt = (d: string) => d ? new Date(d.slice(0,10) + 'T12:00:00').toLocaleDateString('pt-BR') : '—';
  const fmtDtHr = (d: string) => d ? new Date(d).toLocaleString('pt-BR') : '—';

  const fmtBR = (d: string) => d ? d.split('-').reverse().join('/') : '—';

  return (
    <>
    {/* ── APROVEITAMENTO DE FRETE ──
        Aparece só quando existe oportunidade real. Envio sem data prevista fica
        de fora de propósito: sem data não dá pra afirmar que é o mesmo período,
        e sugerir junção errada sai mais caro que não sugerir. */}
    {aproveitamentos.length > 0 && (
      <div className="sec-card acn-aprov">
        <div className="sec-hdr">
          <span className="acn-aprov-titulo-cab">
            <Icone path={mdiLightbulbOnOutline} size={16} /> Aproveitamento de frete — {aproveitamentos.length} oportunidade(s)
          </span>
          <span className="acn-aprov-janela">
            Mesma região, entrega em até{' '}
            <select className="acn-input acn-select-mini" value={janelaDias} onChange={e=>setJanelaDias(Number(e.target.value))}>
              <option value={7}>7 dias (mesma semana)</option>
              <option value={15}>15 dias</option>
              <option value={30}>30 dias</option>
            </select>
          </span>
        </div>
        <div className="sec-body acn-aprov-corpo">
          {aproveitamentos.map(g => (
            <div key={g.chave} className="acn-aprov-grupo">
              <div className="acn-aprov-topo">
                <div>
                  <div className="acn-aprov-titulo">
                    <Icone path={mdiMapMarkerOutline} size={16} /> {g.regiao} — {g.fretes.length} envios
                  </div>
                  <div className="acn-aprov-sub">
                    Entregas entre {fmtBR(g.dataMin)} e {fmtBR(g.dataMax)} · {g.pesoTotal} kg · {g.volumesTotal} volume(s)
                  </div>
                </div>
                <Botao variante="primario" pequeno icone={mdiTruckFastOutline}
                  disabled={juntando === g.chave} onClick={()=>juntarGrupo(g)}>
                  {juntando === g.chave ? 'Agrupando...' : 'Juntar numa carga'}
                </Botao>
              </div>
              <div className="acn-aprov-itens">
                {g.fretes.map((f) => (
                  <div key={f.id} className="acn-aprov-item">
                    {f.descricao} · prev. {fmtBR(f.data_prevista)}
                    {f.peso_total ? ` · ${f.peso_total} kg` : ''}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    )}

    <div className="sec-card">
      <div className="sec-hdr">
        <span>Fretes — Cotação de Transportadoras e Acompanhamento até Entrega</span>
        {!showForm && (
          <Botao variante="primario" icone={mdiPlus} onClick={()=>{setForm({...VAZIO_FRETE});setShowForm(true);}}>
            Novo Frete
          </Botao>
        )}
      </div>

      {showForm && (
        <div className="sec-body acn-form-cheio">
          <div className="form-row">
            <div className="form-group">
              <label className="acn-label">Direção</label>
              <select className="acn-input" value={form.direcao}
                onChange={e=>setForm({...form,direcao:e.target.value})}>
                <option value="inbound">Inbound (chegando na ACN)</option>
                <option value="outbound">Outbound (saindo da ACN)</option>
              </select>
            </div>
            <div className="form-group acn-campo-largo">
              <label className="acn-label">Descrição *</label>
              <input className="acn-input" value={form.descricao}
                onChange={e=>setForm({...form,descricao:e.target.value})} placeholder="O que está sendo transportado" />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="acn-label">Origem</label>
              <input className="acn-input" value={form.origem}
                onChange={e=>setForm({...form,origem:e.target.value})} />
            </div>
            <div className="form-group">
              <label className="acn-label">Destino</label>
              <input className="acn-input" value={form.destino}
                onChange={e=>setForm({...form,destino:e.target.value})} />
            </div>
            <div className="form-group">
              <label className="acn-label">Data Prevista</label>
              <input type="date" className="acn-input" value={form.data_prevista}
                onChange={e=>setForm({...form,data_prevista:e.target.value})} />
            </div>
          </div>
          {pedidosCompra.length > 0 && (
            <div className="form-row">
              <div className="form-group">
                <label className="acn-label">Vincular Pedido de Compra (opcional)</label>
                <select className="acn-input" value={form.pedido_compra_id}
                  onChange={e=>setForm({...form,pedido_compra_id:e.target.value})}>
                  <option value="">— Não vincular —</option>
                  {pedidosCompra.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.numero_pedido ? `#${p.numero_pedido} — ` : ''}{p.descricao_material || '(sem descrição)'}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* ── MOTIVO DA COTAÇÃO — texto livre (Descrição acima) ou vínculo a um processo ── */}
          <div className="acn-quadro">
            <div className="acn-quadro-titulo">Motivo da Cotação — vincular a um processo (opcional)</div>
            <Chips rotulo="Vínculo da cotação" ativo={form.vinculo_tipo || 'livre'}
              onChange={id => setForm({...form, vinculo_tipo: id === 'livre' ? null : id, vinculo_id:null, vinculo_desc:''})}
              itens={[
                { id: 'livre',     rotulo: 'Só texto livre' },
                { id: 'op_os',     rotulo: 'Vincular a OP/OS',       icone: mdiLinkVariant },
                { id: 'licitacao', rotulo: 'Vincular a Licitação',   icone: mdiLinkVariant },
              ]} />
            {form.vinculo_tipo === 'op_os' && (
              <OplAutocompleteFrete value={form.vinculo_desc}
                onSelect={(o)=> o
                  ? setForm({...form, vinculo_id:o.id, vinculo_desc:`${o.opl} — ${o.cliente_nome}`})
                  : setForm({...form, vinculo_id:null, vinculo_desc:''})} />
            )}
            {form.vinculo_tipo === 'licitacao' && (
              <LicitacaoAutocompleteFrete value={form.vinculo_desc}
                onSelect={(l)=> l
                  ? setForm({...form, vinculo_id:l.id, vinculo_desc:`${l.numero} — ${l.nome_projeto}`})
                  : setForm({...form, vinculo_id:null, vinculo_desc:''})} />
            )}
            {form.vinculo_id && (
              <div className="acn-vinculado"><Icone path={mdiCheck} size={14} /> Vinculado: {form.vinculo_desc}</div>
            )}
          </div>

          {/* ── DADOS DO TRANSPORTE ── */}
          <div className="acn-quadro">
            <div className="acn-quadro-titulo">Dados do Transporte</div>
            <div className="form-row">
              <div className="form-group">
                <label className="acn-label">CNPJ/CPF Pagador</label>
                <input className="acn-input" value={form.cnpj_cpf_pagador}
                  onChange={e=>setForm({...form,cnpj_cpf_pagador:e.target.value})} />
              </div>
              <div className="form-group">
                <label className="acn-label">CEP Origem</label>
                <CampoCep valor={form.cep_origem} onChange={v=>setForm({...form,cep_origem:v})} rotulo="CEP Origem" />
              </div>
              <div className="form-group">
                <label className="acn-label">CEP Destino</label>
                <CampoCep valor={form.cep_destino} onChange={v=>setForm({...form,cep_destino:v})} rotulo="CEP Destino" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="acn-label">CNPJ/CPF Remetente</label>
                <input className="acn-input" value={form.cnpj_cpf_remetente}
                  onChange={e=>setForm({...form,cnpj_cpf_remetente:e.target.value})} />
              </div>
              <div className="form-group">
                <label className="acn-label">CNPJ/CPF Destinatário</label>
                <input className="acn-input" value={form.cnpj_cpf_destinatario}
                  onChange={e=>setForm({...form,cnpj_cpf_destinatario:e.target.value})} />
              </div>
              <div className="form-group">
                <label className="acn-label">Valor da Nota (R$)</label>
                <CampoMoeda className="acn-input" value={form.valor_nota}
                  onChange={reais =>setForm({...form,valor_nota:reais})} placeholder="Ex: 1500,00" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="acn-label">Quant. de Volumes</label>
                <input type="number" className="acn-input" value={form.quantidade_volumes}
                  onChange={e=>setForm({...form,quantidade_volumes:e.target.value})} />
              </div>
              <div className="form-group">
                <label className="acn-label">Peso Total (kg)</label>
                <input className="acn-input" value={form.peso_total}
                  onChange={e=>setForm({...form,peso_total:e.target.value})} placeholder="Ex: 12,5" />
              </div>
              <div className="form-group">
                <label className="acn-label">Altura (cm)</label>
                <input className="acn-input" value={form.medida_altura}
                  onChange={e=>setForm({...form,medida_altura:e.target.value})} />
              </div>
              <div className="form-group">
                <label className="acn-label">Largura (cm)</label>
                <input className="acn-input" value={form.medida_largura}
                  onChange={e=>setForm({...form,medida_largura:e.target.value})} />
              </div>
              <div className="form-group">
                <label className="acn-label">Comprimento (cm)</label>
                <input className="acn-input" value={form.medida_comprimento}
                  onChange={e=>setForm({...form,medida_comprimento:e.target.value})} />
              </div>
            </div>
          </div>

          <div className="acn-modal-acoes">
            <Botao variante="primario" className="cresce" icone={mdiContentSaveOutline} onClick={criarFrete} disabled={salvandoFrete}>
              {salvandoFrete?'Salvando...':'Registrar Frete'}
            </Botao>
            <Botao onClick={()=>setShowForm(false)}>Cancelar</Botao>
          </div>
        </div>
      )}

      {/* Frete que saiu e cuja entrega ninguém confirmou (pedido do usuário em 29/10/2026): 5 dias desde a coleta ou a data prevista já passada. A mesma conta avisa o vendedor da OP nas Menções (função do banco). */}
      {!loading && (() => {
        const semEntrega = fretes.map((f) => ({ f, a: freteSemEntrega(f) })).filter(x => x.a);
        if (!semEntrega.length) return null;
        const maisAntigo = semEntrega.reduce((m, x) => ((x.a!.dias ?? 0) > (m.a!.dias ?? 0) ? x : m), semEntrega[0]);
        return (
          <div className="sec-body">
            <Faixa tom="erro" icone={mdiAlertOutline}>
              <strong>{semEntrega.length} frete{semEntrega.length === 1 ? '' : 's'} em trânsito sem entrega confirmada.</strong>{' '}
              O mais antigo é {maisAntigo.f.descricao}{maisAntigo.a!.dias != null ? `, que saiu há ${maisAntigo.a!.dias} dia${maisAntigo.a!.dias === 1 ? '' : 's'}` : ''}.
              Confirme a chegada e anexe o canhoto (botão "Canhoto"), ou cancele o frete se ele não saiu. O vendedor da OP também é avisado, pelas Menções.
            </Faixa>
          </div>
        );
      })()}

      {loading ? <div className="acn-empty">Carregando...</div>
        : fretes.length===0 ? <div className="acn-empty">Nenhum frete registrado.</div>
        : (
        <div className="sec-body acn-rolagem">
          <table className="acn-tabela acn-densa">
            <thead>
              <tr>
                {['Direção','Descrição','Transportadora','Valor','Status','Datas','Ações'].map(h=>(
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {fretes.map((f) => { const semEntrega = freteSemEntrega(f); return (
                <tr key={f.id} className={fretesNaoLidos.has(String(f.id)) ? 'acn-linha-nova' : semEntrega ? 'acn-linha-alerta' : undefined}>
                  <td>
                    <span className="acn-direcao">
                      <Icone path={f.direcao==='outbound' ? mdiTrayArrowUp : mdiTrayArrowDown} size={15} />
                      {f.direcao==='outbound' ? 'Outbound' : 'Inbound'}
                    </span>
                  </td>
                  <td className="acn-texto-longo acn-texto-medio">
                    {f.descricao}
                    {/* quem for cotar precisa saber que este envio vai junto com outros */}
                    {f.grupo_envio_id && (
                      <div className="acn-selos acn-agrupado">
                        <Tag title={f.grupo_envio_obs || 'Agrupado com outros envios'}>Carga agrupada</Tag>
                        <Botao pequeno variante="discreto" title="Desfazer agrupamento" onClick={()=>desfazerGrupo(f.grupo_envio_id!)}>
                          desfazer
                        </Botao>
                      </div>
                    )}
                  </td>
                  <td>
                    {f.transportadora || '—'}
                    {f.transportadora && (f.numero_cte || f.codigo_rastreio) && (
                      <div className="acn-sub-info">
                        {f.numero_cte && 'CT-e'}{f.numero_cte && f.codigo_rastreio && ' · '}{f.codigo_rastreio && 'rastreio'}
                      </div>
                    )}
                  </td>
                  <td className="acn-num">{fmt(f.valor_frete)}</td>
                  <td>
                    <Selo status={f.status} />
                    {semEntrega && <div className="acn-selos"><Selo familia="erro" ponto={false} title={explicacaoSemEntrega(semEntrega)}>{rotuloSemEntrega(semEntrega)}</Selo></div>}
                  </td>
                  <td className="acn-fraco">
                    {f.data_prevista && <div>Prev: {fmtDt(f.data_prevista)}</div>}
                    {f.data_coleta && <div>Coleta: {fmtDtHr(f.data_coleta)}</div>}
                    {f.data_entrega && <div>Entrega: {fmtDtHr(f.data_entrega)}</div>}
                  </td>
                  <td>
                    <div className="acn-acoes-linha quebra">
                      <Botao pequeno variante={f.status==='Cotação' ? 'primario' : 'secundario'}
                        icone={f.status==='Cotação' ? mdiTagOutline : f.status==='Em Trânsito' ? mdiPaperclip : mdiEyeOutline}
                        onClick={()=>abrirModalFrete(f)}>
                        {f.status==='Cotação' ? 'Cotações' : f.status==='Em Trânsito' ? 'Canhoto' : 'Ver'}
                      </Botao>
                      {(f.status==='Cotação' || f.status==='Em Trânsito') && (
                        <Botao pequeno variante="perigo-sec" icone={mdiClose} title="Cancelar frete" aria-label="Cancelar frete"
                          onClick={()=>cancelarFrete(f)} />
                      )}
                    </div>
                  </td>
                </tr>
              ); })}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL GERENCIAR FRETE */}
      {modalFrete && (
        <div className="modal-overlay" onClick={e=>{if(e.target===e.currentTarget)fecharModalFrete();}}>
          <div className="modal-box acn-modal-frete acn-form-cheio">
            <div className="modal-title">Frete — {modalFrete.descricao}</div>
            <div className="acn-modal-sub">
              {modalFrete.origem || '—'} → {modalFrete.destino || '—'}
              {modalFrete.status==='Cotação' && ' · recomendado 3 cotações, mas pode confirmar com menos quando não houver 3 transportadoras disponíveis.'}
            </div>

            {modalFrete.vinculo_desc && (
              <Faixa tom="info" icone={mdiLinkVariant}>
                Vinculado a {modalFrete.vinculo_tipo==='licitacao'?'Licitação':'OP/OS'}: {modalFrete.vinculo_desc}
              </Faixa>
            )}

            {/* OP FOB (o cliente paga o frete) não passa pela cotação: se um frete foi ligado a ela por outro caminho, a Logística precisa saber antes de cotar (15/10/2026) */}
            {opDoFrete?.frete_responsavel === 'FOB' && (
              <Faixa tom="atencao" icone={mdiAlertOutline}>
                A OP {opDoFrete.opl} está marcada como <strong>FOB — frete por conta do cliente</strong>. Em geral ela não passa por cotação: confirme com o Comercial antes de cotar.
              </Faixa>
            )}

            {(opDoFrete || modalFrete.cnpj_cpf_pagador || modalFrete.cep_origem || modalFrete.cep_destino || modalFrete.cnpj_cpf_remetente ||
              modalFrete.cnpj_cpf_destinatario || modalFrete.valor_nota || modalFrete.quantidade_volumes || modalFrete.peso_total ||
              modalFrete.medida_altura || modalFrete.medida_largura || modalFrete.medida_comprimento || modalFrete.destino_endereco) && (
              <div className="acn-quadro acn-dados-grade">
                {modalFrete.cnpj_cpf_pagador && <div><strong>Pagador:</strong> {modalFrete.cnpj_cpf_pagador}</div>}
                {(modalFrete.cep_origem || modalFrete.cep_destino) && <div><strong>CEP:</strong> {modalFrete.cep_origem||'—'} → {modalFrete.cep_destino||'—'}</div>}
                {/* endereço completo que o vendedor informou ao gerar a OP, copiado na embalagem (15/10/2026) */}
                {modalFrete.destino_endereco
                  ? <div><strong>Endereço de entrega:</strong> {modalFrete.destino_endereco}{modalFrete.destino && ` — ${modalFrete.destino}`}</div>
                  : modalFrete.vinculo_tipo === 'op_os' && <div><strong>Endereço de entrega:</strong> <span className="acn-fraco">completo não informado (só CEP, cidade e UF) — peça ao vendedor</span></div>}
                {(modalFrete.destino_destinatario || modalFrete.destino_telefone) && (
                  <div><strong>Quem recebe:</strong> {[modalFrete.destino_destinatario, modalFrete.destino_telefone].filter(Boolean).join(' · ')}</div>
                )}
                {modalFrete.cnpj_cpf_remetente && <div><strong>Remetente:</strong> {modalFrete.cnpj_cpf_remetente}</div>}
                {modalFrete.cnpj_cpf_destinatario && <div><strong>Destinatário:</strong> {modalFrete.cnpj_cpf_destinatario}</div>}
                {/* 27/11/2026: frete sem o CPF/CNPJ digitado mostra o do cliente da OP ligada (digitado na OP, do cadastro ou, por último, o de faturamento, sempre dizendo de onde veio) */}
                {!modalFrete.cnpj_cpf_destinatario && docDaOp && (
                  <div><strong>CPF/CNPJ do cliente:</strong> {formatarDocumento(docDaOp.documento)}{RODAPE_DA_ORIGEM[docDaOp.origem] && <span className="acn-fraco"> ({RODAPE_DA_ORIGEM[docDaOp.origem]})</span>}</div>
                )}
                {modalFrete.valor_nota && <div><strong>Valor NF:</strong> {fmt(modalFrete.valor_nota)}</div>}
                {!modalFrete.valor_nota && opDoFrete && podeVerValores(currentUser) && (
                  valorNfDaOp != null
                    ? <div><strong>Valor da NF-e:</strong> {fmt(valorNfDaOp)} <span className="acn-fraco">(valor total da OP)</span></div>
                    : <div><strong>Valor da NF-e:</strong> <span className="acn-fraco">a OP não tem valor total lançado</span></div>
                )}
                {modalFrete.quantidade_volumes && <div><strong>Volumes:</strong> {modalFrete.quantidade_volumes}</div>}
                {modalFrete.peso_total && <div><strong>Peso:</strong> {modalFrete.peso_total} kg</div>}
                {/* em cm: é a unidade que a embalagem do Almoxarifado grava (os fretes reais têm de 10 a 100); aqui estava escrito "m" */}
                {(modalFrete.medida_altura || modalFrete.medida_largura || modalFrete.medida_comprimento) ? (
                  <div><strong>Medidas (AxLxC):</strong> {modalFrete.medida_altura||'—'} x {modalFrete.medida_largura||'—'} x {modalFrete.medida_comprimento||'—'} cm</div>
                ) : (
                  <div><strong>Medidas (AxLxC):</strong> <span className="acn-fraco">não informadas</span></div>
                )}
              </div>
            )}

            {erroDadosDaOp && <Faixa tom="atencao" icone={mdiAlertOutline}>{erroDadosDaOp} O CPF/CNPJ e o valor da NF-e podem estar incompletos aqui; feche e abra o frete de novo.</Faixa>}
            {opDoFrete && !modalFrete.cnpj_cpf_destinatario && (!docDaOp || docDaOp.origem !== 'op') && !erroDadosDaOp && (
              <div className="acn-quadro acn-log-doc">
                {docDaOp
                  ? <div><strong>Confirmar o CPF/CNPJ do cliente na OP {opDoFrete.opl}?</strong> <span className="acn-fraco">O número acima {RODAPE_DA_ORIGEM[docDaOp.origem]}.</span></div>
                  : <Faixa tom="erro" icone={mdiAlertOutline}>A OP {opDoFrete.opl} não tem o <strong>CPF/CNPJ do cliente</strong> (ele é pedido na abertura da OP de envio de material). Informe aqui ou peça ao vendedor da OP.</Faixa>}
                <div className="acn-acoes-linha quebra">
                  {docDaOp
                    ? <Botao pequeno variante="primario" disabled={!!ocupadoDoc} onClick={() => gravarDocumentoNaOp(docDaOp.documento)}>Gravar na OP</Botao>
                    : (
                      <>
                        <input className="acn-input acn-log-doc-campo" inputMode="numeric" placeholder="CPF ou CNPJ do cliente" value={docDigitado}
                          onChange={e => setDocDigitado(formatarDocumento(e.target.value))} aria-label="CPF ou CNPJ do cliente" />
                        <Botao pequeno variante="primario" disabled={!!ocupadoDoc || !docDigitado} onClick={() => {
                          const falha = erroDoDocumentoDoCliente(docDigitado, true);
                          if (falha) { mostrarAviso(falha, 'atencao'); return; }
                          gravarDocumentoNaOp(docDigitado);
                        }}>Salvar na OP</Botao>
                      </>
                    )}
                  {!docDaOp && <Botao pequeno disabled={!!ocupadoDoc} onClick={pedirDocumentoAoComercial}>Pedir ao vendedor</Botao>}
                </div>
              </div>
            )}

            {podeEditarEmbalagem(modalFrete) && !editEmb && (
              <div className="acn-acoes-linha">
                <Botao pequeno icone={mdiPencilOutline} onClick={abrirEdicaoEmbalagem}>Editar embalagem</Botao>
              </div>
            )}

            {editEmb && (
              <div className="acn-quadro">
                <div className="acn-label">Embalagem do frete — volumes, peso e medidas (todos obrigatórios)</div>
                {cotacoes.length > 0 && (
                  <Faixa tom="atencao" icone={mdiAlertOutline}>
                    Já há {cotacoes.length} cotação(ões) neste frete: as transportadoras cotaram com as medidas antigas. Avise-as ou refaça a cotação.
                  </Faixa>
                )}
                <div className="form-row">
                  <div className="form-group">
                    <label className="acn-label" htmlFor="emb-vol">Volumes *</label>
                    <input id="emb-vol" type="number" min={1} className="acn-input" value={editEmb.volumes}
                      onChange={e=>setEditEmb({...editEmb, volumes:e.target.value})} />
                  </div>
                  <div className="form-group">
                    <label className="acn-label" htmlFor="emb-peso">Peso total (kg) *</label>
                    <input id="emb-peso" className="acn-input" value={editEmb.peso} placeholder="Ex: 12,5"
                      onChange={e=>setEditEmb({...editEmb, peso:e.target.value})} />
                  </div>
                  <div className="form-group">
                    <label className="acn-label" htmlFor="emb-alt">Altura (cm) *</label>
                    <input id="emb-alt" className="acn-input" value={editEmb.altura}
                      onChange={e=>setEditEmb({...editEmb, altura:e.target.value})} />
                  </div>
                  <div className="form-group">
                    <label className="acn-label" htmlFor="emb-larg">Largura (cm) *</label>
                    <input id="emb-larg" className="acn-input" value={editEmb.largura}
                      onChange={e=>setEditEmb({...editEmb, largura:e.target.value})} />
                  </div>
                  <div className="form-group">
                    <label className="acn-label" htmlFor="emb-comp">Comprimento (cm) *</label>
                    <input id="emb-comp" className="acn-input" value={editEmb.comprimento}
                      onChange={e=>setEditEmb({...editEmb, comprimento:e.target.value})} />
                  </div>
                </div>
                <div className="acn-acoes-linha">
                  <Botao pequeno variante="primario" icone={mdiContentSaveOutline} onClick={salvarEmbalagem} disabled={salvandoEmb}>
                    {salvandoEmb ? 'Salvando...' : 'Salvar embalagem'}
                  </Botao>
                  <Botao pequeno onClick={()=>setEditEmb(null)} disabled={salvandoEmb}>Cancelar</Botao>
                </div>
              </div>
            )}

            {modalFrete.status === 'Cotação' && (<>
              {loadingCotacoes ? (
                <div className="acn-empty">Carregando...</div>
              ) : (
                <div className="acn-cotacoes">
                  {cotacoes.length===0 && (
                    <div className="acn-empty">Nenhuma cotação registrada ainda.</div>
                  )}
                  {cotacoes.map((c) => (
                    <label key={c.id} className={'acn-cotacao' + (vencedoraId===c.id ? ' on' : '')}>
                      <input type="radio" name="vencedoraFrete" checked={vencedoraId===c.id} onChange={()=>setVencedoraId(c.id)} />
                      <div className="acn-cotacao-corpo">
                        <div className="acn-cotacao-nome">
                          {c.transportadora_nome}
                          {vencedoraId===c.id && <Selo familia="ok" ponto={false}>Vencedora</Selo>}
                        </div>
                        <div className="acn-cotacao-sub">
                          {c.valor ? fmt(c.valor) : '—'}
                          {c.condicao_pagamento ? ` · ${c.condicao_pagamento}` : ''}
                          {c.prazo_entrega ? ` · prazo: ${c.prazo_entrega}` : ''}
                        </div>
                        {c.anexo_url && (
                          <LinkDeArquivo valor={c.anexo_url} className="acn-link-icone"><Icone path={mdiPaperclip} size={13} /> {c.anexo_nome}</LinkDeArquivo>
                        )}
                      </div>
                      <Botao pequeno variante="perigo-sec" icone={mdiTrashCanOutline} title="Remover" aria-label="Remover cotação"
                        onClick={(e)=>{e.preventDefault();excluirCotacao(c.id);}} />
                    </label>
                  ))}
                </div>
              )}

              <div className="acn-quadro">
                <div className="acn-quadro-titulo">Nova Cotação de Transportadora</div>
                <div className="acn-grade-2">
                  <div>
                    <label className="acn-label">Transportadora *</label>
                    <input className="acn-input" value={novaCotacao.transportadora_nome}
                      onChange={e=>setNovaCotacao(f=>({...f,transportadora_nome:e.target.value}))} />
                  </div>
                  <div>
                    <label className="acn-label">Valor (R$) *</label>
                    <CampoMoeda className="acn-input" value={novaCotacao.valor}
                      placeholder="Ex: 350,00"
                      onChange={reais =>setNovaCotacao(f=>({...f,valor:reais}))} />
                  </div>
                  <div>
                    <label className="acn-label">Condição de Pagamento</label>
                    <input className="acn-input" value={novaCotacao.condicao_pagamento}
                      onChange={e=>setNovaCotacao(f=>({...f,condicao_pagamento:e.target.value}))} />
                  </div>
                  <div>
                    <label className="acn-label">Prazo de Entrega</label>
                    <input className="acn-input" value={novaCotacao.prazo_entrega}
                      placeholder="Ex: 3 dias úteis"
                      onChange={e=>setNovaCotacao(f=>({...f,prazo_entrega:e.target.value}))} />
                  </div>
                </div>
                <div>
                  <label className="acn-label">Anexo (PDF ou imagem)</label>
                  <input type="file" accept=".pdf,.png,.jpg,.jpeg"
                    onChange={e=>setNovoAnexoCotacao(e.target.files?.[0]||null)} />
                </div>
                <Botao variante="primario" icone={mdiPlus} className="acn-botao-cheio" onClick={adicionarCotacao} disabled={enviandoCotacao}>
                  {enviandoCotacao?'Enviando...':'Adicionar Cotação'}
                </Botao>
              </div>

              {cotacoes.length >= 1 && (
                <div className="acn-modal-campo">
                  <label className="acn-label">Justificativa da cotação vencedora *</label>
                  <textarea className="acn-input" rows={2}
                    value={justificativa} onChange={e=>setJustificativa(e.target.value)}
                    placeholder="Ex: Melhor prazo, apesar de não ser o menor valor..." />
                </div>
              )}

              <div className="acn-modal-acoes">
                <Botao variante="primario" className="cresce" icone={mdiCheck} onClick={confirmarFreteComVencedora} disabled={confirmando}>
                  {confirmando?'Confirmando...':'Confirmar Transportadora'}
                </Botao>
                <Botao onClick={()=>fecharModalFrete()}>Fechar</Botao>
              </div>
            </>)}

            {modalFrete.status === 'Aguardando Aprovação' && (() => {
              const nivelAtivo = aprovacoesFrete.find(a => a.status === 'pendente');
              const historico  = aprovacoesFrete.filter(a => a.status !== 'pendente');
              return (<>
                <div className="acn-quadro tom-atencao acn-resumo">
                  <div><strong>Transportadora:</strong> {modalFrete.transportadora}</div>
                  <div><strong>Valor:</strong> {fmt(modalFrete.valor_frete)}</div>
                  <div><strong>Justificativa:</strong> {modalFrete.justificativa_vencedora}</div>
                </div>
                <div className="acn-quadro-titulo acn-titulo-solto">Níveis de Aprovação</div>
                <div className="acn-lista-niveis">
                  {historico.map(a => (
                    <div key={a.id} className={'acn-nivel ' + (a.status==='aprovado' ? 'tom-ok' : 'tom-erro')}>
                      <strong>Nível {a.nivel} — {a.nivel_nome}</strong>: {a.status==='aprovado' ? <Selo familia="ok">Aprovado</Selo> : a.status==='rejeitado' ? <Selo familia="erro">Rejeitado</Selo> : a.status}
                      {a.respondido_por_nome && <span className="acn-fraco"> por {a.respondido_por_nome}</span>}
                      {a.resposta && <div className="acn-fraco">Motivo: {a.resposta}</div>}
                    </div>
                  ))}
                  {nivelAtivo && (
                    <Faixa tom="atencao" icone={mdiClockOutline}>
                      <strong>Nível {nivelAtivo.nivel} — {nivelAtivo.nivel_nome}</strong>: Aguardando aprovação de{' '}
                      {(alcadasFrete.find(a=>a.nivel===nivelAtivo.nivel)?.perfis_aprovadores||[]).join(', ') || '—'}
                    </Faixa>
                  )}
                </div>
                {nivelAtivo && (
                  <div className="acn-modal-acoes">
                    <Botao variante="primario" className="cresce" icone={mdiCheck} onClick={aprovarNivelFreteAtivo} disabled={respondendoAprovacao}>
                      {respondendoAprovacao?'Processando...':'Aprovar'}
                    </Botao>
                    <Botao variante="perigo" className="cresce" icone={mdiClose} onClick={rejeitarNivelFreteAtivo} disabled={respondendoAprovacao}>
                      Rejeitar
                    </Botao>
                    <Botao onClick={()=>fecharModalFrete()}>Fechar</Botao>
                  </div>
                )}
              </>);
            })()}

            {modalFrete.status === 'Em Trânsito' && (<>
              <div className="acn-quadro tom-info acn-resumo">
                <div><strong>Transportadora:</strong> {modalFrete.transportadora}</div>
                <div><strong>Valor:</strong> {fmt(modalFrete.valor_frete)}</div>
                <div><strong>Coletado em:</strong> {fmtDtHr(modalFrete.data_coleta!)}</div>
              </div>
              <div className="acn-quadro">
                <div className="acn-quadro-titulo">CT-e e Rastreio</div>
                <div className="acn-grade-2">
                  <div>
                    <label className="acn-label">Número do CT-e</label>
                    <input className="acn-input" value={numeroCte}
                      onChange={e=>setNumeroCte(e.target.value)} placeholder="Ex: 35260812345678000199570010000012341234567890" />
                  </div>
                  <div>
                    <label className="acn-label">Código de Rastreio</label>
                    <input className="acn-input" value={codigoRastreio}
                      onChange={e=>setCodigoRastreio(e.target.value)} placeholder="Ex: BR123456789BR" />
                  </div>
                </div>
                <div>
                  <label className="acn-label">Link de Rastreio</label>
                  <input className="acn-input" value={urlRastreio}
                    onChange={e=>setUrlRastreio(e.target.value)} placeholder="https://..." />
                </div>
                <Botao icone={mdiContentSaveOutline} onClick={salvarRastreio} disabled={salvandoRastreio}>
                  {salvandoRastreio?'Salvando...':'Salvar CT-e/Rastreio'}
                </Botao>
              </div>
              <div className="acn-quadro tom-atencao">
                <div className="acn-quadro-titulo">Canhoto obrigatório pra marcar como Entregue</div>
                <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={e=>setCanhotoFile(e.target.files?.[0]||null)} />
              </div>
              <div className="acn-modal-acoes">
                <Botao variante="primario" className="cresce" icone={mdiCheck} onClick={marcarEntregue} disabled={!canhotoFile || enviandoCanhoto}>
                  {enviandoCanhoto?'Enviando...':!canhotoFile?'Marcar como Entregue (anexe o canhoto)':'Marcar como Entregue'}
                </Botao>
                <Botao onClick={()=>fecharModalFrete()}>Fechar</Botao>
              </div>
            </>)}

            {modalFrete.status === 'Entregue' && (
              <div className="acn-quadro tom-ok acn-resumo">
                <div><strong>Transportadora:</strong> {modalFrete.transportadora}</div>
                <div><strong>Valor:</strong> {fmt(modalFrete.valor_frete)}</div>
                <div><strong>Entregue em:</strong> {fmtDtHr(modalFrete.data_entrega!)}</div>
                {modalFrete.numero_cte && <div><strong>CT-e:</strong> {modalFrete.numero_cte}</div>}
                {modalFrete.codigo_rastreio && <div><strong>Rastreio:</strong> {modalFrete.codigo_rastreio}</div>}
                {modalFrete.url_rastreio && (
                  <div><a className="acn-link-icone" href={modalFrete.url_rastreio} target="_blank" rel="noreferrer"><Icone path={mdiLinkVariant} size={14} /> Ver rastreio</a></div>
                )}
                {modalFrete.canhoto_url && (
                  <div><LinkDeArquivo valor={modalFrete.canhoto_url} className="acn-link-icone"><Icone path={mdiPaperclip} size={14} /> Ver canhoto ({modalFrete.canhoto_nome})</LinkDeArquivo></div>
                )}
                <Botao className="acn-botao-cheio" onClick={()=>fecharModalFrete()}>Fechar</Botao>
              </div>
            )}

            {modalFrete.status === 'Cancelado' && (
              <div className="acn-quadro tom-erro acn-resumo">
                <div>{modalFrete.observacoes || 'Frete cancelado.'}</div>
                <Botao className="acn-botao-cheio" onClick={()=>fecharModalFrete()}>Fechar</Botao>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
    </>
  );
}

// ─── Recebimento de Compras — pedidos com status_compra='Comprado' aguardando
// chegada física. O comprador já preencheu fornecedor/valor/prazo lá em
// ComprasTab; aqui a Logística preenche o que só se sabe ao receber (NF real,
// data de chegada, quantidade recebida, divergência) — usa os campos
// numero_nf/data_recebimento_real/quantidade_recebida/tem_divergencia que já
// existiam em pcp_pedidos_compra mas nunca eram gravados por nenhuma tela.
// 17/11/2026 (entrega por fornecedor, etapa E2; decidido com o usuário): o pedido com mais de um fornecedor vencedor é recebido
// UM FORNECEDOR POR VEZ — cada um com a sua NF, o seu dia e a sua quantidade — e só vira "Recebido" quando todos foram recebidos
// (ComprasEntregas.ts: receberEntrega / atualizarPedidoAposRecebimento). Pedido de um fornecedor só: igual a antes. ──
const VAZIO_RECEBIMENTO = {
  numero_nf: '', data_recebimento_real: hojeISO(),
  quantidade_recebida: '', confere: true, observacoes: '', seriais: '', volume: '',
};

// Janela de recebimento de um pedido de compra (NF, data, quantidade, seriais,
// volume e conferência). Usada no painel "Aguardando Recebimento" daqui e ao
// arrastar um card para "Recebido" no kanban de Compras — o mesmo registro
// (manifesto + fechamento + liberação do faturamento) nos dois caminhos.
// `entrega` (opcional): o fornecedor da linha clicada na Logística; sem ela, e com mais de um fornecedor a receber, a janela pergunta qual (arrastar do Compras).
export function ModalReceberPedido({ pedido: pedidoRecebido, entrega: entregaInicial, currentUser, onClose, onFeito }: { pedido: PedidoCompra; entrega?: Entrega | null; currentUser: UsuarioLogado; onClose: () => void; onFeito?: (r: ResultadoDoRecebimentoNaTela) => void | Promise<void> }) {
  // O pedido que chega aqui pode ser uma linha PARCIAL de uma lista: a tela "Aguardando Recebimento" lia só
  // algumas colunas, sem o vínculo com o item de estoque e sem a quantidade comprada. Resultado (pedido PC-FU6DS9,
  // 29/09/2026): a janela abria com a quantidade PEDIDA (9) em vez da COMPRADA (10) e, ao confirmar, o crédito no
  // estoque saía em silêncio ("não se aplica") — o pedido ficava Recebido e o saldo, parado. Por isso a janela
  // lê o pedido inteiro ao abrir e de novo ao confirmar, qualquer que seja quem a chamou.
  const [pedido, setPedido] = useState(pedidoRecebido);
  const tocouQtd = useRef(false);
  // as entregas de cada fornecedor (compras_entregas): leitura recusada trava a confirmação, nunca vale como "sem entregas" (o pedido cairia como um fornecedor só)
  const [linhas, setLinhas] = useState<Livre[]>([]);
  const [erroEntregas, setErroEntregas] = useState('');
  const [carregou, setCarregou] = useState(false);
  const [chave, setChave] = useState<string | null>(entregaInicial ? chaveDaEntrega(entregaInicial) : null);
  // vem preenchido com o que o Compras COMPROU (caixa fechada, lote mínimo),
  // não com o que a requisição pediu — é o que se espera ver chegar. Pedido
  // antigo, sem quantidade_comprada, cai no pedido como antes (25/09/2026).
  const esperadoDoPedido = pedido?.quantidade_comprada ?? pedido?.quantidade;
  const [form, setForm] = useState({ ...VAZIO_RECEBIMENTO, quantidade_recebida: esperadoDoPedido != null ? String(esperadoDoPedido) : '' });
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!pedidoRecebido?.id) return;
    let vivo = true;
    (async () => {
      const [{ data }, ent] = await Promise.all([
        supabase.from('pcp_pedidos_compra').select('*').eq('id', pedidoRecebido.id).maybeSingle(),
        lerEntregas([pedidoRecebido.id]),
      ]);
      if (!vivo) return;
      if (data) setPedido(data);
      if (ent.erro) setErroEntregas(ent.erro); else setLinhas(ent.linhas);
      setCarregou(true);
    })();
    return () => { vivo = false; };
  }, [pedidoRecebido?.id]);

  const todas = entregasDoPedido(pedido, linhas);
  const abertas = abertasDoPedido(todas);
  const varias = carregou && todas.length > 1;
  const escolhida = (chave && abertas.find((e) => chaveDaEntrega(e) === chave)) || (abertas.length === 1 ? abertas[0] : null);
  const itensDela = varias && escolhida?.itens?.length ? itensComPosicao(pedido).filter((i) => escolhida.itens!.includes(i.indice)) : [];
  const jaRecebidas = varias ? todas.filter((e) => e.situacao === 'recebida') : [];
  const outrasAbertas = varias && escolhida ? abertas.filter((e) => chaveDaEntrega(e) !== chaveDaEntrega(escolhida)) : [];
  // com vários fornecedores, o esperado é o do fornecedor escolhido; com um só, o do pedido, como sempre foi
  const esperado = (varias ? (escolhida ? esperadoDaEntrega(pedido, escolhida) : null) : esperadoDoPedido) as number | string | null | undefined;

  // só troca o número se a pessoa ainda não digitou nada
  useEffect(() => {
    if (!carregou || tocouQtd.current) return;
    setForm(f => ({ ...f, quantidade_recebida: esperado != null && esperado !== '' && !(varias && Number(esperado) <= 0) ? String(esperado) : '' }));
  }, [carregou, pedido?.id, esperado, varias, escolhida ? chaveDaEntrega(escolhida) : '']);

  // Mesmo padrão de notificarCriadorPedido (ComprasTab.tsx) / notificarCriadorFrete
  // (FretesPanel acima) — avisa quem fez a compra que a divergência precisa ser resolvida.
  const notificarComprador = async (pedido: PedidoCompra, mensagem: string) => {
    try {
      if (!pedido.criado_por) return;
      const { data: criador } = await supabase.from('auth_usuarios').select('id, nome').eq('email', pedido.criado_por).maybeSingle();
      if (!criador) return;
      await supabase.from('mencoes').insert({
        mencionado_id: String(criador.id), mencionado_nome: criador.nome,
        mencionante_id: String(currentUser?.id || ''), mencionante_nome: currentUser?.nome || '',
        contexto: 'compra_aprovacao', contexto_id: String(pedido.id),
        contexto_descricao: `Pedido ${pedido.numero_pedido}`,
        campo: 'recebimento', texto_trecho: mensagem,
        aba_destino: 'compras', lida: false, criado_em: new Date().toISOString(),
      });
    } catch (e) { console.warn('Falha ao notificar comprador:', e); }
  };

  const numOrNull = (v: unknown) => v === '' || v == null ? null : parseFloat(String(v).replace(',', '.'));

  const confirmarRecebimento = async () => {
    if (!form.numero_nf.trim()) { alert('Informe o número da NF.'); return; }
    if (!form.confere && !form.observacoes.trim()) { alert('Descreva a divergência.'); return; }
    if (erroEntregas) { alert('Não foi possível ler o fornecedor de cada entrega (' + erroEntregas + '). Feche a janela e tente de novo.'); return; }
    if (varias && !escolhida) { alert('Escolha o fornecedor que está sendo recebido.'); return; }
    setSalvando(true);
    const agora = new Date().toISOString();
    const nomeDoFornecedor = varias && escolhida ? escolhida.fornecedor : (pedido.fornecedor || 'Fornecedor');
    const quantidade = numOrNull(form.quantidade_recebida);

    // lê as entregas de novo: outra pessoa pode ter recebido este fornecedor desde que a janela abriu (nada é gravado antes desta conferência)
    const fresco = await lerEntregas([pedido.id]);
    if (fresco.erro) { alert('Não foi possível conferir o fornecedor antes de gravar (' + fresco.erro + '). Nada foi salvo.'); setSalvando(false); return; }
    const abertasAgora = abertasDoPedido(entregasDoPedido(pedido, fresco.linhas));
    const alvo = varias ? abertasAgora.find((e) => escolhida && chaveDaEntrega(e) === chaveDaEntrega(escolhida)) : (abertasAgora[0] || null);
    if (varias && !alvo) { alert(`O recebimento de ${nomeDoFornecedor} já foi registrado por outra pessoa. Atualize a tela. Nada foi salvo.`); setSalvando(false); return; }

    // Registra o recebimento como manifesto de Logística também — mesma tabela/
    // fluxo do "+ Novo Registro", garante que ele apareça no Histórico e possa
    // gerar o PDF de comprovante como qualquer outro manifesto.
    const { error: errManifesto } = await supabase.from('logistica_manifestos').insert([{
      tipo: 'Recebimento', data: form.data_recebimento_real,
      remetente: nomeDoFornecedor, destinatario: 'ACN Sinal Verde',
      tipo_mercadoria: 'Materiais', descricao: (varias && itensDela.length ? itensDela.map((i) => i.nome).join(', ') : pedido.descricao_material) || '',
      quantidade,
      nf_referencia: form.numero_nf.trim(),
      observacoes: form.observacoes.trim() || null,
      pedido_compra_id: pedido.id,
      seriais: form.seriais.trim() || null,
      volume: numOrNull(form.volume),
      nf_conferida: form.confere,
      criado_por: currentUser?.email, criado_por_nome: currentUser?.nome,
    }]);
    if (errManifesto) { alert('Erro ao registrar manifesto: ' + errManifesto.message); setSalvando(false); return; }

    // 17/11/2026 (E2): marca o recebimento DESTE fornecedor; quem diz se o pedido está completo é o banco, relido logo depois
    const res = await receberEntrega(pedido, alvo || { id: null, cotacao_id: pedido.vencedora_id || null, fornecedor: nomeDoFornecedor },
      { confere: form.confere, numero_nf: form.numero_nf.trim(), data_recebimento_real: form.data_recebimento_real, quantidade_recebida: quantidade, observacoes: form.observacoes.trim() || null, user: currentUser });
    if (res.erro) {
      alert(`O comprovante (manifesto) foi salvo, mas o recebimento de ${nomeDoFornecedor} NÃO foi registrado no pedido: ${res.erro}. Não repita o recebimento; avise o Compras.`);
      setSalvando(false); onFeito?.({ confere: false, fechou: false, erro: true }); return;
    }
    const atualizado = await atualizarPedidoAposRecebimento(pedido, res, form.observacoes.trim() || null);
    if (atualizado.erro) { alert('Recebimento registrado, mas houve erro ao atualizar o pedido de compra: ' + atualizado.erro); setSalvando(false); return; }

    const doFornecedor = varias ? ` — ${nomeDoFornecedor}` : '';
    if (res.fechouPedido) {
      // Mesmo gate de fechamento/liberação de pagamento já usado no fluxo antigo
      // de "+ Novo Registro" (Fase 3) — sem divergência, libera o faturamento (só quando TODOS os fornecedores foram recebidos).
      const { error: errFat } = await supabase.from('pcp_pedidos_faturamento').update({
        recebimento_confirmado: true, recebimento_confirmado_em: agora, status_faturamento: 'liberado',
      }).eq('pedido_id', pedido.id);
      if (errFat) console.warn('Falha ao atualizar faturamento:', errFat.message);
    } else if (form.confere) {
    } else {
      await supabase.from('demandas_setoriais').insert([{
        setor_destino: 'Compras', numero_opl: pedido.opl || null,
        descricao: `[DIVERGÊNCIA NO RECEBIMENTO] Pedido ${pedido.numero_pedido}${pedido.numero_oc ? ` (${pedido.numero_oc})` : ''} — ${pedido.descricao_material || ''} — Fornecedor: ${nomeDoFornecedor} — NF ${form.numero_nf.trim()}: ${form.observacoes.trim()}`,
        status: 'Pendente', tipo_solicitacao: 'divergencia_recebimento',
        criado_por: currentUser?.email, criado_por_nome: currentUser?.nome, data_abertura: agora,
        logs_demanda: [{ texto: `Divergência no recebimento${varias ? ` (${nomeDoFornecedor})` : ''}: ${form.observacoes.trim()}`, usuario: currentUser?.nome, hora: agora }],
      }]);
      await notificarComprador(pedido, `⚠️ Divergência no recebimento do pedido ${pedido.numero_pedido}${doFornecedor}: ${form.observacoes.trim()}`);
    }

    // Compra de reposição de estoque: o material entra no saldo pela quantidade
    // REALMENTE recebida (o pedido podia ser de 100 e ter chegado 50). Só com a
    // NF conferida: com divergência o material pode não ser o que se pediu, e
    // aí o certo é o Almoxarifado contar a prateleira (24/09/2026).
    if (form.confere) {
      // lê o pedido de novo: o crédito depende do vínculo com o item, e uma linha parcial não o traz
      const { data: pedidoInteiro } = await supabase.from('pcp_pedidos_compra').select('*').eq('id', pedido.id).maybeSingle();
      const doEstoque = String((pedidoInteiro || pedido)?.vinculo_tipo || '').startsWith('estoque');
      // com vários fornecedores a nota do extrato compara com o que ESTE fornecedor devia entregar, não com o pedido todo
      const paraCredito = varias && alvo ? { ...(pedidoInteiro || pedido), quantidade: esperadoDaEntrega(pedidoInteiro || pedido, alvo) } : (pedidoInteiro || pedido);
      const credito = await creditarCompraRecebida({
        pedido: paraCredito, quantidade, currentUser,
      });
      if (credito?.erro) {
        alert('Recebimento registrado, mas não foi possível creditar o estoque: ' + credito.erro);
      } else if (doEstoque && credito?.naoSeAplica) {
        // antes isto passava em silêncio: a compra ficava Recebida e o estoque, sem a entrada
        alert('Recebimento registrado, mas NADA entrou no estoque: ' + (credito.motivo || 'não foi possível identificar o item.') + ' Faça a entrada pela tela do Estoque.');
      } else if (credito?.ok) {
        const novo = `Estoque atualizado: entraram ${fmtQtd(quantidade)}, saldo agora ${fmtQtd(credito.saldo_depois)}.`;
        const aindaFalta = credito.requisicao?.criada
          ? `\n\nO saldo continua no mínimo, então uma nova reposição de ${fmtQtd(credito.requisicao.quantidade)} foi pedida ao Compras (${credito.requisicao.numero_pedido}).`
          : '';
        // 7.x do Estoque (15/10/2026): a reposição automática que não pôde ser aberta também é dita (antes só se dizia a que nasceu)
        const semReposicao = avisosDaReposicao(credito).map(a => `\n\n⚠️ ${a}`).join('');
        alert(novo + aindaFalta + semReposicao);
      }
    }

    setSalvando(false);
    onFeito?.({ confere: form.confere, fechou: res.fechouPedido, fornecedor: nomeDoFornecedor, varias, faltam: res.faltam });
  };


  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget && !salvando) onClose(); }}>
      <div className="modal-box acn-modal-larga acn-form-cheio">
        <div className="modal-title">Receber Pedido — {pedido.numero_pedido || pedido.numero_oc || '—'}{varias && escolhida ? ` · ${escolhida.fornecedor}` : ''}</div>
        <p className="acn-modal-sub">
          {(varias ? nomeDoPedido(pedido) : pedido.descricao_material) || '—'} · Fornecedor: {varias && escolhida ? escolhida.fornecedor : (pedido.fornecedor || '—')} · Qtd pedida: {pedido.quantidade ?? '—'}
          {pedido.quantidade_comprada != null && Number(pedido.quantidade_comprada) !== Number(pedido.quantidade) && (
            <> · <strong className="acn-forte">comprada: {pedido.quantidade_comprada}</strong></>
          )}
        </p>
        {erroEntregas && (
          <Faixa tom="erro">Não foi possível ler o fornecedor de cada entrega ({erroEntregas}). Sem isso o recebimento não pode ser gravado: feche a janela e tente de novo.</Faixa>
        )}
        {!carregou && <div className="acn-ajuda">Carregando as entregas do pedido…</div>}
        {/* 17/11/2026 (E2): vários fornecedores — cada um é recebido separado, com a sua NF, o seu dia e a sua quantidade */}
        {varias && abertas.length > 1 && !entregaInicial && (
          <div className="form-group">
            <label className="acn-label">Qual fornecedor está sendo recebido? *</label>
            <select className="acn-input" value={escolhida ? chaveDaEntrega(escolhida) : ''}
              onChange={e => { tocouQtd.current = false; setChave(e.target.value || null); }}>
              <option value="">Escolha o fornecedor…</option>
              {abertas.map((e) => <option key={chaveDaEntrega(e)} value={chaveDaEntrega(e)}>{e.fornecedor} — prevista {dataBr(e.data_prevista)}{e.situacao === 'divergencia' ? ' (com divergência)' : ''}</option>)}
            </select>
          </div>
        )}
        {varias && escolhida && (
          <div className="acn-quadro" data-recebimento-fornecedor={escolhida.fornecedor}>
            <div className="acn-quadro-titulo">Recebimento de um fornecedor do pedido</div>
            <div><strong>{escolhida.fornecedor}</strong> · entrega prevista em {dataBr(escolhida.data_prevista)}</div>
            {itensDela.length > 0 && <div className="acn-ajuda">Itens dele: {itensDela.map((i) => i.nome).join(' · ')}</div>}
            {jaRecebidas.length > 0 && <div className="acn-ajuda">Já recebidos: {jaRecebidas.map((e) => `${e.fornecedor}${e.data_recebimento_real ? ` (${dataBr(e.data_recebimento_real)})` : ''}`).join(' · ')}</div>}
            {outrasAbertas.length > 0
              ? <div className="acn-ajuda">Depois deste ainda faltam: {outrasAbertas.map((e) => `${e.fornecedor} (${dataBr(e.data_prevista)})`).join(' · ')}. O pedido só vira "Recebido" quando todos forem recebidos.</div>
              : <div className="acn-ajuda">É o último fornecedor a receber: ao confirmar, o pedido vira "Recebido".</div>}
          </div>
        )}
        {/* reposição de estoque: a quantidade abaixo vira saldo na prateleira,
            então vale avisar antes de digitar (ver Estoque.tsx) */}
        {pedido.vinculo_tipo === 'estoque' && (
          <Faixa tom="ok">
            <strong>Reposição de estoque</strong> — {pedido.vinculo_descricao || ''}. A quantidade recebida informada abaixo
            entra no saldo do item. Se chegou menos do que foi pedido, informe o que realmente chegou:
            o sistema pede o restante sozinho.
          </Faixa>
        )}
        <div className="form-row">
          <div className="form-group">
            <label className="acn-label">Número da NF *</label>
            <input className="acn-input" value={form.numero_nf}
              onChange={e => setForm(f => ({ ...f, numero_nf: e.target.value }))} placeholder="Ex: 004821" />
          </div>
          <div className="form-group">
            <label className="acn-label">Data de Recebimento</label>
            <input type="date" className="acn-input" value={form.data_recebimento_real}
              onChange={e => setForm(f => ({ ...f, data_recebimento_real: e.target.value }))} />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="acn-label">Quantidade Recebida</label>
            <input type="number" className="acn-input" value={form.quantidade_recebida}
              onChange={e => { tocouQtd.current = true; setForm(f => ({ ...f, quantidade_recebida: e.target.value })); }} />
          </div>
          <div className="form-group">
            <label className="acn-label">Volume (embalagens)</label>
            <input type="number" className="acn-input" value={form.volume}
              onChange={e => setForm(f => ({ ...f, volume: e.target.value }))} />
          </div>
        </div>
        <div className="form-group">
          <label className="acn-label">Números de Série (opcional)</label>
          <input className="acn-input" value={form.seriais}
            placeholder="Ex: SN12345, SN12346..."
            onChange={e => setForm(f => ({ ...f, seriais: e.target.value }))} />
        </div>

        <Chips rotulo="Conferência do recebimento" ativo={form.confere ? 'confere' : 'diverge'}
          onChange={id => setForm(f => ({ ...f, confere: id === 'confere' }))}
          itens={[
            { id: 'confere', rotulo: 'Confere com o pedido', icone: mdiCheck },
            { id: 'diverge', rotulo: 'Tem divergência', icone: mdiAlertOutline },
          ]} />
        {!form.confere && (
          <div className="acn-modal-campo">
            <textarea className="acn-input" rows={2}
              value={form.observacoes} onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))}
              placeholder="Descreva a divergência (qtd errada, item trocado, avaria...)" />
            <Faixa tom="atencao">
              {varias
                ? 'Com divergência, a entrega deste fornecedor fica aberta, o pedido continua "Comprado" e uma pendência é aberta para o Comprador resolver.'
                : 'Com divergência, o pedido continua "Comprado" e uma pendência é aberta para o Comprador resolver.'}
            </Faixa>
          </div>
        )}

        <div className="acn-modal-acoes">
          <Botao className="cresce" variante={form.confere ? 'primario' : 'perigo'} icone={form.confere ? mdiCheck : mdiAlertOutline}
            onClick={confirmarRecebimento} disabled={salvando || !carregou || !!erroEntregas || (varias && !escolhida)}>
            {salvando ? 'Salvando...' : form.confere ? 'Confirmar Recebimento' : 'Registrar Divergência'}
          </Botao>
          <Botao variante="secundario" onClick={() => onClose()} disabled={salvando}>Cancelar</Botao>
        </div>
      </div>
    </div>
  );
}

function PainelRecebimento({ currentUser }: { currentUser: UsuarioLogado }) {
  const [pedidos, setPedidos] = useState<PedidoCompra[]>([]);
  // as entregas de cada fornecedor (compras_entregas): a lista tem UMA LINHA POR FORNECEDOR a receber (17/11/2026, E2)
  const [linhasEntregas, setLinhasEntregas] = useState<Livre[]>([]);
  const [erroEntregas, setErroEntregas] = useState('');
  const [loading, setLoading] = useState(false);
  const [modalReceber, setModalReceber] = useState<{ pedido: PedidoCompra; entrega?: Entrega | null } | null>(null);   // { pedido, entrega }
  const [modalChegada, setModalChegada] = useState<Livre | null>(null);   // chegada de UM item da OC: o desenvolvimento da Engenharia que espera o item é liberado e avisado (28/10/2026)
  const [esperas, setEsperas] = useState<Map<string, Livre[]>>(new Map());

  const fetchAll = async () => {
    setLoading(true);
    const { data } = await supabase.from('pcp_pedidos_compra')
      // vinculo_* e quantidade_comprada TÊM de vir: sem eles a janela de recebimento não sabe que é reposição de
      // estoque e não credita nada (pedido PC-FU6DS9, 29/09/2026). itens, vencedoras e as colunas do recebimento vêm para montar a entrega de cada fornecedor.
      .select('id, numero_pedido, numero_oc, descricao_material, fornecedor, quantidade, quantidade_comprada, valor_compra, data_prevista_recebimento, opl, criado_por, criado_por_nome, vinculo_tipo, vinculo_id, vinculo_descricao, forma_recebimento, coletado_em, coletado_por_nome, status_compra, itens, vencedoras, vencedora_id, tem_divergencia, numero_nf, data_recebimento_real, quantidade_recebida, alerta_entrega_mencionado_em')
      .eq('status_compra', 'Comprado')
      // coleta marcada e ainda não feita não é recebimento: o Compras busca a mercadoria e registra a coleta (20/10/2026)
      .or('forma_recebimento.is.null,forma_recebimento.eq.envio,coletado_em.not.is.null')
      .order('data_prevista_recebimento', { ascending: true, nullsFirst: false });
    const comValor = await anexarValoresDosPedidos(data || []);   // V3b (24/11/2026): o valor da compra mora em `pcp_pedidos_compra_valores`; sem direito, vem nulo
    setPedidos(comValor.pedidos);
    const ent = await lerEntregas((data || []).map((p) => p.id));
    setErroEntregas(ent.erro || ''); setLinhasEntregas(ent.linhas);
    // leitura recusada aqui só tira o selo "Engenharia espera": a lista de recebimento segue igual
    const e = await lerDemandasQueEsperam();
    setEsperas(e.mapa);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const abrirReceber = (p: PedidoCompra, entrega: Entrega | null) => setModalReceber({ pedido: p, entrega });

  // R7 (13/10/2026): na tela, o valor respeita a marca "ver valores" (desligada = ***)
  const fmt = (v: number | null | undefined) => v != null ? (podeVerValores(currentUser) ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v) : '***') : '—';
  const fmtDt = (d: string | null | undefined) => d ? new Date(d.slice(0, 10) + 'T12:00:00').toLocaleDateString('pt-BR') : '—';
  // mercadoria coletada pelo Compras já está aqui: não está "atrasada", espera a conferência
  const atrasado = (p: PedidoCompra, e: Entrega | null) => { const dia = diaDe(e?.data_prevista ?? p.data_prevista_recebimento); return !p.coletado_em && !!dia && dia < hojeISO(); };

  // uma linha por fornecedor a receber (pedido de um fornecedor só = uma linha, como sempre foi). Pedido "Comprado" sem entrega aberta (estado de antes da E2) volta como linha do pedido.
  const linhasDaLista = pedidos.flatMap((p): { p: PedidoCompra; e: Entrega | null; chave: string; varias: boolean; recebidas: Entrega[] }[] => {
    const todas = entregasDoPedido(p, linhasEntregas);
    const abertas = abertasDoPedido(todas);
    const recebidas = todas.filter((e) => e.situacao === 'recebida');
    if (!abertas.length) return [{ p, e: null, chave: String(p.id), varias: false, recebidas }];
    return abertas.map((e) => ({ p, e, chave: `${p.id}:${chaveDaEntrega(e)}`, varias: todas.length > 1, recebidas }));
  });
  const nomesDosItens = (p: PedidoCompra, e: Entrega | null) => (e?.itens?.length ? itensComPosicao(p).filter((i) => e.itens!.includes(i.indice)) : []).map((i) => String(i.nome));
  const valorDaEntrega = (p: PedidoCompra, e: Entrega | null) => (p.vencedoras || []).find((v: Livre) => String(v.cotacao_id) === String(e?.cotacao_id))?.valor;

  return (
    <div className="sec-card">
      <div className="sec-hdr"><span>Pedidos Aguardando Recebimento ({pedidos.length}{linhasDaLista.length > pedidos.length ? ` · ${linhasDaLista.length} entregas de fornecedores` : ''})</span></div>
      <div className="sec-body acn-rolagem">
        {erroEntregas && (
          <Faixa tom="erro" acao={<Botao pequeno onClick={fetchAll}>Tentar de novo</Botao>}>
            Não foi possível ler o fornecedor de cada entrega ({erroEntregas}). Sem isso o recebimento fica desligado, para não gravar o fornecedor errado.
          </Faixa>
        )}
        {loading ? <div className="acn-empty">Carregando...</div> : pedidos.length === 0 ? (
          <div className="acn-empty">Nenhum pedido comprado aguardando recebimento.</div>
        ) : (
          <table className="acn-tabela">
            <thead><tr><th>Pedido / OC</th><th>Material</th><th>Fornecedor</th><th>Qtd</th><th>Valor</th><th>Previsão</th><th>Ação</th></tr></thead>
            <tbody>
              {linhasDaLista.map(({ p, e, chave, varias, recebidas }) => {
                const itensDele = varias ? nomesDosItens(p, e) : [];
                const atr = atrasado(p, e);
                return (
                <tr key={chave} className={atr ? 'acn-linha-alerta' : undefined} data-recebimento-pedido={p.numero_pedido} data-recebimento-fornecedor={varias ? e!.fornecedor : undefined}>
                  <td>{p.numero_pedido || '—'}{p.numero_oc ? <div className="acn-fraco">{p.numero_oc}</div> : null}
                    {varias && recebidas.length > 0 && <div className="acn-fraco">Já recebidos: {recebidas.map((r) => `${r.fornecedor}${r.data_recebimento_real ? ` (${dataCurta(r.data_recebimento_real)})` : ''}`).join(' · ')}</div>}
                  </td>
                  <td className="acn-texto-longo">{(varias ? nomeDoPedido(p) : p.descricao_material) || '—'}{itensDele.length > 0 && <div className="acn-fraco">{itensDele.join(' · ')}</div>}{(esperas.get(String(p.id)) || []).length > 0 && <div><Selo familia="atencao" ponto={false} title={(esperas.get(String(p.id)) || []).map((x) => `${x.demanda.titulo} — espera: ${x.item.nome}`).join(' | ')}>Engenharia espera item desta compra</Selo></div>}</td>
                  <td>{varias ? e!.fornecedor : (p.fornecedor || '—')}</td>
                  <td className="acn-num">{varias ? (esperadoDaEntrega(p, e!) || '—') : (p.quantidade ?? '—')}</td>
                  <td className="acn-num">{fmt(varias ? valorDaEntrega(p, e) : p.valor_compra)}</td>
                  <td>{p.coletado_em ? <>Coletado em {fmtDt(p.coletado_em)}{p.coletado_por_nome ? <div className="acn-fraco">por {p.coletado_por_nome}</div> : null}</> : fmtDt(e?.data_prevista ?? p.data_prevista_recebimento)}{p.coletado_em && <> <Selo familia="info" ponto={false}>coleta</Selo></>}{atr && <> <Selo familia="erro" ponto={false}>atrasado</Selo></>}{e?.situacao === 'divergencia' && <> <Selo familia="erro" ponto={false}>divergência</Selo></>}</td>
                  <td><div className="acn-dev-acoes"><Botao pequeno variante="primario" icone={mdiTrayArrowDown} disabled={!!erroEntregas} title={varias ? `Receber a entrega de ${e!.fornecedor}` : undefined} onClick={() => abrirReceber(p, e)}>Receber</Botao><Botao pequeno icone={mdiPackageDown} title="Marcar que chegaram unidades de um item, sem receber a OC inteira" onClick={() => setModalChegada(p)}>Chegada de itens</Botao></div></td>
                </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {modalChegada && <ModalChegadaDeItens pedido={modalChegada} currentUser={currentUser} onClose={() => setModalChegada(null)} onSalvo={fetchAll} />}
      {modalReceber && (
        <ModalReceberPedido pedido={modalReceber.pedido} entrega={modalReceber.entrega} currentUser={currentUser}
          onClose={() => setModalReceber(null)}
          onFeito={() => { setModalReceber(null); fetchAll(); }} />
      )}
    </div>
  );
}

export default function LogisticaTab({ currentUser }: { currentUser: UsuarioLogado }) {
  // 26/11/2026 (plano de endereços, Fase 4): a aba aberta tem endereço na barra (`#/logistica/fretes`); a aba de sempre, o Histórico, é `#/logistica`.
  // 26/11/2026: o recado da Menção de frete (`frete_aprovacao`) só é atendido pelo painel de Fretes, que só existe com a aba Fretes aberta; a Logística abre no Histórico e o clique
  // na Menção não abria o frete (o recado ficava guardado, esperando). Quem chega com esse recado parte da aba Fretes (`inicial`: o endereço, se disser a aba, manda) e, com a tela
  // já aberta em outra aba, o efeito logo abaixo a troca. O recado NÃO é apagado aqui: quem o consome é o painel de Fretes, ao montar.
  const recadoDeFrete = () => (window as Livre).__acnDeepLink?.contexto === 'frete_aprovacao';
  const [abaLog, setAbaLog] = useAbaNoEndereco({ tela: 'logistica', inicial: () => (recadoDeFrete() ? 'fretes' : null) });
  useEffect(() => {
    const irParaFretes = () => { if (recadoDeFrete()) setAbaLog('fretes'); };
    window.addEventListener('acn:abrir-registro', irParaFretes);
    return () => window.removeEventListener('acn:abrir-registro', irParaFretes);
  }, []);
  const [manifestos, setManifestos] = useState<ManifestoLog[]>([]);
  const [pedidosCompra, setPedidosCompra] = useState<Livre[]>([]);
  const [entregasDosPedidos, setEntregasDosPedidos] = useState<{ linhas: Livre[]; erro: string | null }>({ linhas: [], erro: null });
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(FORM_VAZIO);
  const [fotos, setFotos] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [modalVer, setModalVer] = useState<ManifestoLog | null>(null);
  const [modalDetalhes, setModalDetalhes] = useState<ManifestoLog | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const carregarScript = (url: string) => new Promise<unknown>((res: (v?: unknown) => void, rej) => {
    if (document.querySelector(`script[src="${url}"]`)) { res(); return; }
    const s = document.createElement('script'); s.src = url;
    s.onload = res; s.onerror = rej;
    document.head.appendChild(s);
  });

  const gerarPDF = async (m: ManifestoLog) => {
    try {
      await carregarScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
      await carregarScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js');
    } catch(e) { alert('Erro ao carregar biblioteca PDF. Verifique sua conexao com a internet.'); return; }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const fmtDt = (d: unknown) => d ? String(d).slice(0, 10).split('-').reverse().join('/') : '—';   // o dia do texto AAAA-MM-DD: new Date() jogava para o dia anterior (fuso)
    const fmtDtHr = (d: string | null | undefined) => d ? new Date(d).toLocaleString('pt-BR') : '—';

    // Cor do tipo
    const corTipoRGB = ({ Recebimento:[34,197,94], Envio:[59,130,246], Transferencia:[245,158,11] } as Record<string, number[]>)[m.tipo!] || [148,163,184];

    // Cabecalho principal
    doc.setFillColor(30, 41, 59);
    doc.rect(0, 0, 210, 22, 'F');
    doc.setFillColor(...corTipoRGB);
    doc.rect(0, 22, 210, 8, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14); doc.setFont('helvetica', 'bold');
    doc.text('ACN SINAL VERDE — CONTROLE LOGISTICO', 14, 10);
    doc.setFontSize(9); doc.setFont('helvetica', 'normal');
    doc.text(`Emitido em: ${new Date().toLocaleString('pt-BR')}`, 14, 17);

    doc.setFontSize(11); doc.setFont('helvetica', 'bold');
    doc.text(`COMPROVANTE DE ${(m.tipo||'MOVIMENTACAO').toUpperCase()}`, 14, 27);
    doc.setTextColor(0, 0, 0);

    // Numero do registro (canto superior direito)
    doc.setFontSize(8); doc.setFont('helvetica', 'normal');
    doc.setTextColor(150, 150, 150);
    doc.text(`ID: ${(m.id||'').toString().slice(0,8).toUpperCase()}`, 170, 10);
    doc.setTextColor(0, 0, 0);

    // Dados principais
    doc.autoTable({
      startY: 34,
      head: [['INFORMACOES DA MOVIMENTACAO', '', '', '']],
      body: [
        ['Tipo de Operacao', m.tipo || '—', 'Data', fmtDt(m.data)],
        ['Remetente', m.remetente || '—', 'Destinatario', m.destinatario || '—'],
        ['Tipo de Mercadoria', m.tipo_mercadoria || '—', 'Quantidade', m.quantidade ? `${m.quantidade} un.` : '—'],
        ['Descricao da Mercadoria', { content: m.descricao || '—', colSpan: 3 }, '', ''],
        ['NF de Referencia', m.nf_referencia || '—', 'Placa do Veiculo', m.veiculo_placa || '—'],
        ['Peso (kg)', m.peso ? `${m.peso} kg` : '—', 'Registrado por', m.criado_por_nome || m.criado_por || '—'],
        ['Observacoes', { content: m.observacoes || '—', colSpan: 3 }, '', ''],
      ],
      headStyles: { fillColor: [30,41,59], fontSize: 10, fontStyle: 'bold', textColor: 255 },
      bodyStyles: { fontSize: 9 },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 42, fillColor: [248,250,252] },
        2: { fontStyle: 'bold', cellWidth: 42, fillColor: [248,250,252] },
      },
      theme: 'grid',
      styles: { lineColor: [203,213,225], lineWidth: 0.3 },
    });

    let y = doc.lastAutoTable.finalY + 8;

    // Fotos
    const fotos = Array.isArray(m.fotos) ? m.fotos : [];
    if (fotos.length > 0) {
      if (y > 200) { doc.addPage(); y = 14; }
      doc.setFillColor(30,41,59); doc.rect(14, y, 182, 7, 'F');
      doc.setTextColor(255,255,255); doc.setFontSize(9); doc.setFont('helvetica', 'bold');
      doc.text('REGISTRO FOTOGRAFICO', 16, y + 5);
      doc.setTextColor(0,0,0); doc.setFont('helvetica', 'normal');
      y += 10;

      const IMG_W = 55; const IMG_H = 40; const GAP = 5;
      let col = 0;
      for (const url of fotos) {
        try {
          const resp = await fetch((await urlDoArquivo(url)) || url);
          const blob = await resp.blob();
          const ext = blob.type.includes('png') ? 'PNG' : 'JPEG';
          const dataUrl = await new Promise(r => {
            const fr = new FileReader(); fr.onload = e => r(e.target!.result); fr.readAsDataURL(blob);
          });
          const x = 14 + col * (IMG_W + GAP);
          if (y + IMG_H > 272) { doc.addPage(); y = 14; col = 0; }
          doc.addImage(dataUrl, ext, x, y, IMG_W, IMG_H);
          col++;
          if (col >= 3) { col = 0; y += IMG_H + GAP; }
        } catch(e) {
          console.warn('Falha ao carregar foto:', e);
        }
      }
      if (col > 0) y += IMG_H + GAP;
      y += 4;
    }

    // Bloco de assinaturas
    if (y > 235) { doc.addPage(); y = 14; }

    doc.setFillColor(30,41,59); doc.rect(14, y, 182, 7, 'F');
    doc.setTextColor(255,255,255); doc.setFontSize(9); doc.setFont('helvetica', 'bold');
    doc.text('ASSINATURAS', 16, y + 5);
    doc.setTextColor(0,0,0); doc.setFont('helvetica', 'normal');
    y += 10;

    // Caixa Remetente
    doc.setDrawColor(150,150,150); doc.setLineWidth(0.5);
    doc.rect(14, y, 85, 38);
    doc.setFontSize(8); doc.setFont('helvetica', 'bold');
    doc.text('REMETENTE / EXPEDIDOR', 16, y + 5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7); doc.setTextColor(100,100,100);
    doc.text('Nome:', 16, y + 15);
    doc.line(26, y + 15, 96, y + 15);
    doc.text('Assinatura:', 16, y + 25);
    doc.line(34, y + 25, 96, y + 25);
    doc.text('Data: ____/____/________', 16, y + 34);
    doc.setTextColor(0,0,0);

    // Caixa Destinatario/Recebedor
    doc.rect(111, y, 85, 38);
    doc.setFontSize(8); doc.setFont('helvetica', 'bold');
    doc.text('DESTINATARIO / RECEBEDOR', 113, y + 5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7); doc.setTextColor(100,100,100);
    doc.text('Nome:', 113, y + 15);
    doc.line(123, y + 15, 193, y + 15);
    doc.text('Assinatura:', 113, y + 25);
    doc.line(131, y + 25, 193, y + 25);
    doc.text('Data: ____/____/________', 113, y + 34);
    doc.setTextColor(0,0,0);

    y += 46;

    // Rodape
    doc.setFontSize(7); doc.setTextColor(150,150,150);
    doc.text('Documento emitido pelo sistema ACN Sinal Verde. Guarde este comprovante.', 14, y + 4);

    const nomeArq = `Comprovante_${m.tipo||'Log'}_${(m.remetente||'').replace(/\s/g,'_').slice(0,15)}_${(m.data||'').toString().slice(0,10)}.pdf`;
    doc.save(nomeArq);
  };

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    const [{ data: mData }, { data: pcData }] = await Promise.all([
      supabase.from('logistica_manifestos').select('*').order('data', { ascending: false }),
      supabase.from('pcp_pedidos_compra').select('id, numero_pedido, descricao_material, data_prevista_recebimento, status_compra, fornecedor, vencedoras, vencedora_id, tem_divergencia').eq('status_compra', 'Comprado').or('forma_recebimento.is.null,forma_recebimento.eq.envio,coletado_em.not.is.null').order('data_prevista_recebimento', { ascending: true }),
    ]);
    setManifestos(mData || []);
    setPedidosCompra(pcData || []);
    setEntregasDosPedidos(await lerEntregasDosPedidos(pcData || []));   // E4: pedido de vários fornecedores mostra a data de cada um
    setLoading(false);
  };

  const handleFotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setFotos(prev => [...prev, ...files].slice(0, 6));
  };

  const removerFoto = async (i: number) => { if (!await confirmarRemocao('esta foto')) return; setFotos(prev => prev.filter((_,idx)=>idx!==i)); };

  const salvar = async () => {
    if (!form.descricao || !form.remetente) { alert('Preencha remetente e descricao!'); return; }
    setUploading(true);

    // 17/11/2026 (entrega por fornecedor, E2): recebimento ligado a um pedido de VÁRIOS fornecedores não se registra por aqui — cada fornecedor é recebido
    // por vez, na aba "Aguardando Recebimento". A conferência vem ANTES de subir foto ou gravar o manifesto: se não puder seguir, nada é salvo.
    let pedidoDoRecebimento: PedidoCompra | null = null, entregaDoRecebimento: Entrega | null = null;
    if (form.tipo === 'Recebimento' && form.pedido_compra_id && form.nf_conferida) {
      const [{ data: pd, error: erroPd }, ent] = await Promise.all([
        supabase.from('pcp_pedidos_compra').select('*').eq('id', form.pedido_compra_id).maybeSingle(),
        lerEntregas([form.pedido_compra_id]),
      ]);
      if (erroPd || !pd || ent.erro) { alert('Não foi possível conferir os fornecedores do pedido (' + (erroPd?.message || ent.erro || 'pedido não encontrado') + '). Nada foi salvo; tente de novo.'); setUploading(false); return; }
      const abertasDoRecebimento = abertasDoPedido(entregasDoPedido(pd, ent.linhas));
      if (abertasDoRecebimento.length > 1) {
        alert(`O pedido ${pd.numero_pedido} tem ${abertasDoRecebimento.length} fornecedores a receber (${abertasDoRecebimento.map((e) => e.fornecedor).join(', ')}). O recebimento é de um fornecedor por vez: faça-o na aba "Aguardando Recebimento", no botão Receber da linha de cada fornecedor.\n\nNada foi salvo.`);
        setUploading(false); return;
      }
      pedidoDoRecebimento = pd; entregaDoRecebimento = abertasDoRecebimento[0] || null;
    }

    // Upload fotos
    const fotosUrls = [];
    const falhasFotos: string[] = [];   // 16/10/2026: a foto que não subia era descartada em silêncio e o registro era salvo sem ela
    for (const f of fotos) {
      const ext = f.name.split('.').pop();
      const path = `logistica/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
      const { valor, erro: erroFoto } = await enviarArquivoPrivado(path, f, f.type || undefined);
      if (erroFoto || !valor) { falhasFotos.push(`${f.name}: ${explicarErroDeEnvio(erroFoto, f)}`); continue; }
      fotosUrls.push(valor);
    }
    if (falhasFotos.length && !await confirmar('Estas fotos NÃO foram enviadas:\n\n' + falhasFotos.join('\n') + '\n\nSalvar o registro mesmo assim, sem elas?')) { setUploading(false); return; }

    const payload = {
      ...form,
      volume: form.volume ? parseFloat(String(form.volume).replace(',','.')) : null,
      fotos: fotosUrls,
      pedido_compra_id: form.pedido_compra_id || null,
      criado_por: currentUser?.email,
      criado_por_nome: currentUser?.nome,
    };
    const { error } = await supabase.from('logistica_manifestos').insert([payload]);
    if (error) { alert('Erro ao salvar: ' + error.message); }
    else {
      // Recebimento vinculado a pedido de compra: só fecha a compra e libera o
      // faturamento se a NF do fornecedor foi conferida (gate real, Fase 3).
      // Sem conferência, o manifesto fica registrado mas a compra continua
      // 'Comprado' — divergência a resolver antes de fechar.
      if (pedidoDoRecebimento) {
        const agora = new Date().toISOString();
        const informada = parseFloat(String(form.quantidade).replace(',', '.'));
        // 17/11/2026 (E2): este caminho também passa pelo recebimento por fornecedor (a conferência acima garante que há UM fornecedor aberto, no máximo):
        // o pedido só vira 'Recebido' e o faturamento só é liberado quando nenhum fornecedor ficou aberto. 'Recebido' — ver a nota no modal de recebimento (24/09/2026)
        const res = await receberEntrega(pedidoDoRecebimento, entregaDoRecebimento || { id: null, cotacao_id: pedidoDoRecebimento.vencedora_id || null, fornecedor: pedidoDoRecebimento.fornecedor || 'Fornecedor' },
          { confere: true, numero_nf: String(form.nf_referencia || '').trim(), data_recebimento_real: form.data, quantidade_recebida: informada > 0 ? informada : null, observacoes: form.observacoes || null, user: currentUser });
        const atualizado = res.erro ? { erro: res.erro } : await atualizarPedidoAposRecebimento(pedidoDoRecebimento, res);
        let errFat: { message: string } | null = null;
        if (!atualizado.erro && res.fechouPedido) {
          const r = await supabase.from('pcp_pedidos_faturamento')
            .update({ recebimento_confirmado: true, recebimento_confirmado_em: agora, status_faturamento: 'liberado' })
            .eq('pedido_id', pedidoDoRecebimento.id);
          errFat = r.error;
        }
        if (atualizado.erro || errFat) {
          alert('Manifesto salvo, mas houve erro ao atualizar o pedido de compra/faturamento: ' + (atualizado.erro || errFat?.message) + '. Verifique manualmente.');
        }
        // Reposição de estoque recebida por este caminho também tem de entrar no saldo. Antes só a janela "Receber"
        // creditava; aqui a compra fechava e o estoque ficava parado (achado com o pedido PC-FU6DS9, 29/09/2026).
        // Entra a quantidade informada no registro; sem ela, a quantidade comprada.
        if (!atualizado.erro) {
          const { data: pedidoInteiro } = await supabase.from('pcp_pedidos_compra').select('*').eq('id', pedidoDoRecebimento.id).maybeSingle();
          if (String(pedidoInteiro?.vinculo_tipo || '').startsWith('estoque')) {
            const qtd = informada > 0 ? informada : (Number(pedidoInteiro!.quantidade_comprada ?? pedidoInteiro!.quantidade) || 0);
            const credito = await creditarCompraRecebida({ pedido: pedidoInteiro!, quantidade: qtd, currentUser });
            if (credito?.erro) {
              alert('Recebimento registrado, mas não foi possível creditar o estoque: ' + credito.erro);
            } else if (credito?.naoSeAplica) {
              alert('Recebimento registrado, mas NADA entrou no estoque: ' + (credito.motivo || 'não foi possível identificar o item.') + ' Faça a entrada pela tela do Estoque.');
            } else if (credito?.ok) {
              await supabase.from('pcp_pedidos_compra').update({ quantidade_recebida: qtd }).eq('id', pedidoInteiro!.id);
              alert(`Estoque atualizado: entraram ${fmtQtd(qtd)}, saldo agora ${fmtQtd(credito.saldo_depois)}.` + avisosDaReposicao(credito).map(a => `\n\n⚠️ ${a}`).join(''));
            }
          }
        }
      }
      setForm(FORM_VAZIO); setFotos([]); setShowForm(false); fetchAll();
    }
    setUploading(false);
  };

  const fmtDt = (d: unknown) => d ? String(d).slice(0, 10).split('-').reverse().join('/') : '—';   // o dia do texto AAAA-MM-DD: new Date() jogava para o dia anterior (fuso)

  return (
    <div>
      <Abas ativa={abaLog} onChange={setAbaLog} itens={[
        { id: 'recebimento', rotulo: 'Aguardando Recebimento', icone: mdiPackageDown },
        { id: 'historico',   rotulo: 'Histórico / Novo Registro', icone: mdiClipboardTextClockOutline },
        { id: 'relatorio',   rotulo: 'Relatório IN/OUT', icone: mdiChartBar },
        { id: 'fretes',      rotulo: 'Fretes', icone: mdiTruckOutline },
      ]} />

      {/* 26/10/2026: o que saiu da vistoria de pátio também volta pela Logística — o quadro de saídas aguardando retorno fica logo abaixo das compras a receber */}
      {abaLog === 'recebimento' ? <><PainelRecebimento currentUser={currentUser} /><QuadroRetornosDePatio /></> : abaLog === 'relatorio' ? <RelatorioLogistica /> : abaLog === 'fretes' ? <FretesPanel currentUser={currentUser} /> : <>
      <div className="sec-card">
        <div className="sec-hdr">
          <span>Logistica — Controle de Envio e Recebimento de Mercadorias</span>
          {!showForm && (
            <Botao variante="primario" icone={mdiPlus} onClick={()=>{setForm(FORM_VAZIO);setFotos([]);setShowForm(true);}}>
              Novo Registro
            </Botao>
          )}
        </div>

        {showForm && (
          <div className="sec-body acn-form-cheio">
            <div className="form-row">
              <div className="form-group">
                <label className="acn-label">Tipo</label>
                <select className="acn-input" value={form.tipo} onChange={e=>setForm({...form,tipo:e.target.value})}>
                  {TIPOS_MANIFESTO.map(t=><option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="acn-label">Data</label>
                <input type="date" className="acn-input" value={form.data} onChange={e=>setForm({...form,data:e.target.value})} />
              </div>
              <div className="form-group">
                <label className="acn-label">Remetente *</label>
                <input className="acn-input" placeholder="Quem enviou" value={form.remetente} onChange={e=>setForm({...form,remetente:e.target.value})} />
              </div>
              <div className="form-group">
                <label className="acn-label">Destinatario</label>
                <input className="acn-input" placeholder="Quem recebe" value={form.destinatario} onChange={e=>setForm({...form,destinatario:e.target.value})} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="acn-label">Tipo de Mercadoria</label>
                <select className="acn-input" value={form.tipo_mercadoria} onChange={e=>setForm({...form,tipo_mercadoria:e.target.value})}>
                  {TIPOS_MERCADORIA.map(t=><option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group acn-campo-largo">
                <label className="acn-label">Descricao da Mercadoria *</label>
                <input className="acn-input" value={form.descricao} onChange={e=>setForm({...form,descricao:e.target.value})} />
              </div>
              <div className="form-group">
                <label className="acn-label">Quantidade</label>
                <input type="number" className="acn-input" value={form.quantidade} onChange={e=>setForm({...form,quantidade:e.target.value})} />
              </div>
              <div className="form-group">
                <label className="acn-label">Peso (kg)</label>
                <input type="number" step="0.1" className="acn-input" value={form.peso} onChange={e=>setForm({...form,peso:e.target.value})} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="acn-label">NF Referencia</label>
                <input className="acn-input" value={form.nf_referencia} onChange={e=>setForm({...form,nf_referencia:e.target.value})} />
              </div>
              <div className="form-group">
                <label className="acn-label">Placa do Veiculo</label>
                <input className="acn-input" value={form.veiculo_placa} onChange={e=>setForm({...form,veiculo_placa:e.target.value})} />
              </div>
              <div className="form-group acn-campo-largo">
                <label className="acn-label">Observacoes</label>
                <input className="acn-input" value={form.observacoes} onChange={e=>setForm({...form,observacoes:e.target.value})} />
              </div>
            </div>

            {/* VINCULAR PEDIDO DE COMPRA — só para Recebimento */}
            {form.tipo === 'Recebimento' && pedidosCompra.length > 0 && (
              <div className="form-row">
                <div className="form-group">
                  <label className="acn-label">Vincular Pedido de Compra (opcional)</label>
                  <select className="acn-input" value={form.pedido_compra_id}
                    onChange={e => setForm({...form, pedido_compra_id: e.target.value})}>
                    <option value="">— Não vincular —</option>
                    {pedidosCompra.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.numero_pedido ? `#${p.numero_pedido} — ` : ''}{p.descricao_material || '(sem descrição)'}
                        {(() => { const e = entregasDoPedido(p as PedidoCompra, entregasDosPedidos.linhas); return e.length > 1 && !entregasDosPedidos.erro ? ` · Prev: ${frasePorFornecedor(e, hojeISO())}` : p.data_prevista_recebimento ? ` · Prev: ${new Date(p.data_prevista_recebimento.slice(0,10) + 'T12:00:00').toLocaleDateString('pt-BR')}` : ''; })()}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* CONFERÊNCIA TÉCNICA — só quando há pedido de compra vinculado (Fase 3) */}
            {form.tipo === 'Recebimento' && form.pedido_compra_id && (
              <div className="acn-quadro">
                <div className="acn-quadro-titulo">Conferência Técnica — necessária pra fechar a compra e liberar o pagamento da NF</div>
                <div className="form-row">
                  <div className="form-group acn-campo-largo">
                    <label className="acn-label">Números de Série Recebidos</label>
                    <input className="acn-input" value={form.seriais}
                      placeholder="Ex: SN12345, SN12346..."
                      onChange={e=>setForm({...form,seriais:e.target.value})} />
                  </div>
                  <div className="form-group">
                    <label className="acn-label">Volume (embalagens)</label>
                    <input className="acn-input" type="number" value={form.volume}
                      onChange={e=>setForm({...form,volume:e.target.value})} />
                  </div>
                </div>
                <label className="acn-check">
                  <input type="checkbox" checked={form.nf_conferida} onChange={e=>setForm({...form,nf_conferida:e.target.checked})} />
                  NF do fornecedor confere com o que chegou
                </label>
                {!form.nf_conferida && (
                  <Faixa tom="atencao">
                    Sem marcar isso, o registro fica salvo mas a compra continua "Comprado" — não fecha e não libera o pagamento.
                  </Faixa>
                )}
              </div>
            )}

            {/* FOTOS */}
            <div className="form-group">
              <label className="acn-label">Fotos (max 6)</label>
              <div className="acn-fotos">
                {fotos.map((f,i) => (
                  <div key={i} className="acn-foto-mini">
                    <img src={URL.createObjectURL(f)} alt="foto" />
                    <Botao pequeno variante="perigo" icone={mdiClose} aria-label="Remover foto" title="Remover foto" onClick={()=>removerFoto(i)} />
                  </div>
                ))}
                {fotos.length < 6 && (
                  <Botao variante="secundario" icone={mdiImagePlusOutline} onClick={()=>fileRef.current?.click()}>
                    Foto
                  </Botao>
                )}
                <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={handleFotos} />
              </div>
            </div>

            <div className="acn-modal-acoes">
              <Botao className="cresce" variante="primario" onClick={salvar} disabled={uploading}>
                {uploading ? 'Salvando...' : 'Registrar'}
              </Botao>
              <Botao variante="secundario" onClick={()=>{setShowForm(false);setFotos([]);}}>Cancelar</Botao>
            </div>
          </div>
        )}
      </div>

      {/* HISTORICO */}
      <div className="sec-card">
        <div className="sec-hdr"><span>Historico de Manifestos ({manifestos.length})</span></div>
        <div className="sec-body acn-rolagem">
          {loading ? <div className="acn-empty">Carregando...</div> : manifestos.length === 0 ? (
            <div className="acn-empty">Nenhum manifesto registrado.</div>
          ) : (
            <table className="acn-tabela acn-densa">
              <thead><tr>
                <th>Data</th><th>Tipo</th><th>Remetente</th><th>Destinatario</th>
                <th>Mercadoria</th><th>Qtd</th><th>NF Ref.</th><th>Placa</th><th>Fotos</th><th>Obs.</th><th>Acao</th>
              </tr></thead>
              <tbody>
                {manifestos.map(m => (
                  <tr key={m.id}>
                    <td className="acn-num">{fmtDt(m.data)}</td>
                    <td><SeloTipo tipo={m.tipo} /></td>
                    <td>{m.remetente}</td>
                    <td>{m.destinatario || '—'}</td>
                    <td className="acn-texto-longo acn-texto-medio">{m.tipo_mercadoria}: {m.descricao}</td>
                    <td className="acn-num">{m.quantidade || '—'}</td>
                    <td>{m.nf_referencia || '—'}</td>
                    <td>{m.veiculo_placa || '—'}</td>
                    <td>
                      {m.fotos && m.fotos.length > 0 ? (
                        <Botao pequeno variante="secundario" onClick={()=>setModalVer(m)}>
                          {m.fotos.length} foto(s)
                        </Botao>
                      ) : '—'}
                    </td>
                    <td className="acn-texto-longo acn-texto-curto acn-fraco">{m.observacoes || '—'}</td>
                    <td>
                      <div className="acn-acoes-linha quebra">
                        <Botao pequeno variante="secundario" icone={mdiEyeOutline} onClick={()=>setModalDetalhes(m)}>Ver</Botao>
                        <Botao pequeno variante="secundario" icone={mdiFilePdfBox} onClick={()=>gerarPDF(m)}>PDF</Botao>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      </>}

      <DemandaFooter setor="Logistica" />

      {/* MODAL DETALHES */}
      {modalDetalhes && (() => {
        const m = modalDetalhes;
        const linha = (rotulo: string, val: React.ReactNode) => (
          <div className="acn-ficha-linha">
            <span className="acn-fraco">{rotulo}</span>
            <span>{val || '—'}</span>
          </div>
        );
        return (
          <div className="modal-overlay">
            <div className="modal-box acn-modal-media">
              <div className="acn-ficha-cab">
                <SeloTipo tipo={m.tipo} />
                <span className="modal-title">Detalhes do Manifesto</span>
                <span className="acn-fraco acn-ficha-id">ID: {(m.id||'').slice(0,8).toUpperCase()}</span>
              </div>

              {linha('Data', fmtDt(m.data))}
              {linha('Remetente', m.remetente)}
              {linha('Destinatário', m.destinatario)}
              {linha('Tipo de Mercadoria', m.tipo_mercadoria)}
              {linha('Descrição', m.descricao)}
              {linha('Quantidade', m.quantidade ? `${m.quantidade} un.` : null)}
              {linha('Peso', m.peso ? `${m.peso} kg` : null)}
              {linha('NF Referência', m.nf_referencia)}
              {linha('Placa do Veículo', m.veiculo_placa)}
              {linha('Observações', m.observacoes)}
              {linha('Registrado por', m.criado_por_nome || m.criado_por)}
              {m.pedido_compra_id && linha('Pedido de Compra', `#${m.pedido_compra_id.slice(0,8).toUpperCase()}`)}

              {m.fotos && m.fotos.length > 0 && (
                <div className="acn-ficha-fotos">
                  <div className="acn-quadro-titulo">Fotos ({m.fotos.length})</div>
                  <div className="acn-fotos">
                    {m.fotos.map((url: string,i: number) => (
                      <LinkDeArquivo key={i} valor={url}>
                        <ImagemPrivada valor={url} alt={`foto ${i+1}`} className="acn-foto-grande" />
                      </LinkDeArquivo>
                    ))}
                  </div>
                </div>
              )}

              <div className="acn-modal-acoes">
                <Botao className="cresce" variante="primario" icone={mdiFilePdfBox} onClick={()=>{setModalDetalhes(null);gerarPDF(m);}}>Gerar PDF</Botao>
                <Botao variante="secundario" onClick={()=>setModalDetalhes(null)}>Fechar</Botao>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL FOTOS */}
      {modalVer && (
        <div className="modal-overlay">
          <div className="modal-box acn-modal-media">
            <div className="modal-title">Fotos — {modalVer.tipo} {fmtDt(modalVer.data)}</div>
            <div className="acn-fotos acn-fotos-centro">
              {(modalVer.fotos||[]).map((url: string,i: number) => (
                <LinkDeArquivo key={i} valor={url}>
                  <ImagemPrivada valor={url} alt={`foto ${i+1}`} className="acn-foto-grande" />
                </LinkDeArquivo>
              ))}
            </div>
            <div className="acn-modal-acoes">
              <Botao className="cresce" variante="secundario" onClick={()=>setModalVer(null)}>Fechar</Botao>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
