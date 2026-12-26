import { bancoGeral as supabase } from './banco';
import { intervaloVisivel } from './IntervaloVisivel';
import React, { useState, useEffect, useRef } from 'react';
import { LinkOpl, VeiculoOuEnvio } from './AcnTabShared';
import { aguardaLiberacaoComercial } from './FluxoEntrega';
import Linkify from './Linkify';
import { logChange, useFieldHighlight, useUnreadMap, useMarkAsRead } from './AuditSystem';
import { Faixa, Botao, Chips } from './Interface';
import { AbasVn, AcoesVn, BarraVn, DadosVn, LinhaVn, ParteVn, SeloVn, TelaVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { JanelaVn } from './VisualNovoJanela';
import { useListaOuTabela, useVistoAoSair } from './VisualNovoUso';
import type { TomVn } from './VisualNovoRegras';
import { marcarDetalheGravado } from './JanelaFecharFora';
import { useAbaNoEndereco } from './AbaNoEndereco';
import { mdiCameraOutline, mdiCheck, mdiClose, mdiCircleOutline, mdiPlay, mdiPlus, mdiRestore, mdiVideoOutline, mdiTruckFastOutline } from '@mdi/js';
import './visual-novo-pcp.css';
import './visual-novo-cadastros.css';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Database as BancoGeral } from './banco/tipos.geral';
import type { Opl } from './OpTipo';

// Visual novo (etapa 17 do PLANO_VISUAL_NOVO.md, 26/12/2026): as OPs liberadas em lista, com a OP ao lado (antes um cartão que se abria embaixo do outro), e os
// pedidos de registro em Lista ou Tabela. Só aparência e organização: as gravações, as leituras, as regras de cada etapa e os filtros são os de antes.
type Pedido = BancoGeral['public']['Tables']['mkt_pedidos_registro']['Row'];
type Intervencao = BancoGeral['public']['Tables']['mkt_intervencoes']['Row'];
const TOM_PEDIDO: Record<string, TomVn> = { Pendente: 'atencao', Realizado: 'bom', Cancelado: 'neutro' };
const DESENHO_TIPO: Record<string, string> = { Foto: mdiCameraOutline, Video: mdiVideoOutline };
const GRUPOS_DE_PEDIDO = [{ id: 'Pendente', rotulo: 'Pendentes', tom: 'atencao' as const }, { id: 'Realizado', rotulo: 'Realizados', fechado: true }, { id: 'Cancelado', rotulo: 'Cancelados', fechado: true }];

const CATEGORIAS = ['Producao em Linha','Acabamento e Detalhes','Antes e Depois','Entrega ao Cliente','Equipe de Trabalho','Equipamento Instalado','Teste e Demonstracao','Evento ou Feira','Geral'];
const TURNOS = ['Manha (06h-14h)','Tarde (14h-22h)','Noite (22h-06h)','Horario Especifico'];
const TIPOS_REG = ['Foto','Video','Foto e Video'];

const PEDIDO_VAZIO = {
  numero_opl: '', local_registro: '', hora_turno: 'Manha (06h-14h)',
  tipo: 'Foto', categoria: 'Producao em Linha', observacoes: '',
};

// Pipeline de status de uma OPL
function PipelineStatus({ opl }: { opl: Opl }) {
  const s = opl.status_geral || '';
  const etapas = [
    {
      label: 'Engenharia',
      ok: !!(opl.status_bom === 'BOM Liberado' || opl.status_bom === 'Envio Direto - Sem Producao' ||
             s.includes('PCP') || s.includes('Almox') || s.includes('Producao') || s.includes('Faturado') || aguardaLiberacaoComercial(s)),
      atual: s.includes('Analise Engenharia') || s.includes('Espera PCP') && !opl.status_bom,
    },
    {
      label: 'PCP/Almox',
      ok: !!(opl.status_almox === 'Kit OK' || s.includes('Inicio Producao') || s.includes('Em Producao') || s.includes('Faturado') || aguardaLiberacaoComercial(s)),
      atual: (s.includes('Espera PCP') || s.includes('Almox')) && opl.status_almox !== 'Kit OK',
    },
    {
      label: 'Producao',
      ok: !!(s.includes('Aguardando Embalagem') || s.includes('Faturado') || aguardaLiberacaoComercial(s)),
      atual: s.includes('Em Producao') || s.includes('Inicio Producao'),
    },
  ];

  return (
    <div className="acn-mkt-pipe">
      {etapas.map((e, i) => (
        <React.Fragment key={e.label}>
          <SeloVn tom={e.ok ? 'bom' : e.atual ? 'info' : 'neutro'} icone={e.ok ? mdiCheck : e.atual ? mdiPlay : mdiCircleOutline} title={e.ok ? 'feito' : e.atual ? 'agora' : 'ainda não'}>{e.label}</SeloVn>
          {i < etapas.length - 1 && <span className={'acn-mkt-elo' + (e.ok ? ' ok' : '')} />}
        </React.Fragment>
      ))}
    </div>
  );
}

const fmtDtHr = (d: string | null) => d ? new Date(d).toLocaleString('pt-BR') : '—';
const SeloDoPedido = ({ p }: { p: Pedido }) => <SeloVn tom={TOM_PEDIDO[p.status ?? ''] ?? 'neutro'}>{p.status}</SeloVn>;
const TipoDoRegistro = ({ tipo }: { tipo: string | null }) => <SeloVn icone={DESENHO_TIPO[tipo ?? ''] ?? mdiCameraOutline}>{tipo}</SeloVn>;

type AcoesDoPedido = { gravando: boolean; mudar: (p: Pedido, status: string) => Promise<void> };
/** Os passos de um pedido, os mesmos na Lista e na Tabela. */
function PassosDoPedido({ p, gravando, mudar, pequeno }: AcoesDoPedido & { p: Pedido; pequeno?: boolean }) {
  if (p.status !== 'Pendente') return <Botao pequeno={pequeno} icone={mdiRestore} disabled={gravando} onClick={() => mudar(p, 'Pendente')}>Reabrir</Botao>;
  return <>
    <Botao pequeno={pequeno} variante="primario" icone={mdiCheck} disabled={gravando} onClick={() => mudar(p, 'Realizado')}>Realizado</Botao>
    <Botao pequeno={pequeno} variante={pequeno ? 'discreto' : 'perigo-sec'} icone={mdiClose} disabled={gravando} onClick={() => mudar(p, 'Cancelado')}>Cancelar</Botao>
  </>;
}

// Linha de um pedido na Tabela — componente próprio (não inline no .map) só pra poder chamar useMarkAsRead por linha: "visto" aqui é clicar em qualquer lugar da linha.
function LinhaPedido({ p, naoLido, marcarLidoLocal, currentUser, ...acoes }: AcoesDoPedido & { p: Pedido; naoLido?: boolean; marcarLidoLocal: (valor: string) => void; currentUser: UsuarioLogado }) {
  const marcarComoLido = useMarkAsRead('mkt_pedidos_registro', p.id, currentUser);
  const marcarVisto = () => { if (naoLido) { marcarComoLido(); marcarLidoLocal(p.id); } };
  return (
    <tr onClick={marcarVisto} className={naoLido ? 'acn-linha-nova' : undefined}>
      <td>{fmtDtHr(p.created_at)}</td>
      <td>{p.numero_opl || '—'}</td>
      <td className="acn-texto-medio">{p.local_registro || '—'}</td>
      <td>{p.hora_turno || '—'}</td>
      <td><TipoDoRegistro tipo={p.tipo} /></td>
      <td>{p.categoria || '—'}</td>
      <td className="acn-mkt-obs">{p.observacoes || '—'}</td>
      <td>{p.criado_por_nome || '—'}</td>
      <td><SeloDoPedido p={p} /></td>
      <td><div className="acn-acoes-linha quebra"><PassosDoPedido p={p} pequeno {...acoes} /></div></td>
    </tr>
  );
}

/** O pedido ao lado da Lista. Abrir conta como visto, como o clique na linha da Tabela. */
function DetalheDoPedido({ p, naoLido, marcarLidoLocal, currentUser, ...acoes }: AcoesDoPedido & { p: Pedido; naoLido?: boolean; marcarLidoLocal: (valor: string) => void; currentUser: UsuarioLogado }) {
  const marcarComoLido = useMarkAsRead('mkt_pedidos_registro', p.id, currentUser);
  useEffect(() => { if (naoLido) { marcarComoLido(); marcarLidoLocal(p.id); } }, [naoLido, p.id]);
  return (
    <div data-teste="detalhe-do-pedido">
      <TituloVn selos={<SeloDoPedido p={p} />} sub={p.categoria}>{p.local_registro || 'Sem local'}</TituloVn>
      <AcoesVn><PassosDoPedido p={p} {...acoes} /></AcoesVn>
      <DadosVn dados={[{ rotulo: 'Tipo de registro', valor: p.tipo || '—' }, { rotulo: 'Horário / turno', valor: p.hora_turno || '—' }, { rotulo: 'OP', valor: p.numero_opl || '—' }]} />
      <ParteVn titulo="O pedido"><div className="acn-pcp-caixa">
        <LinhaVn nome="Solicitante">{p.criado_por_nome || '—'}</LinhaVn>
        <LinhaVn nome="Pedido em">{fmtDtHr(p.created_at)}</LinhaVn>
        <LinhaVn nome="Observações">{p.observacoes || '—'}</LinhaVn>
      </div></ParteVn>
    </div>
  );
}

const tomDaOp = (s?: string | null): TomVn => (s && (s.includes('Faturado') || aguardaLiberacaoComercial(s)) ? 'bom' : s && s.includes('Producao') ? 'info' : 'neutro');
const registros = (n: number) => `${n} registro${n !== 1 ? 's' : ''}`;

/** A OP liberada para divulgação, ao lado da lista: em que etapa está, o carro e o que o Marketing já registrou nela. */
function DetalheDaOpl({ opl, currentUser, intervencoes, leituraFalhou, onAddIntervencao, aoVer }: { opl: Opl; currentUser: UsuarioLogado; intervencoes: Intervencao[]; leituraFalhou?: boolean; onAddIntervencao: () => void; aoVer: () => void }) {
  const raiz = useRef<HTMLDivElement>(null);
  const [novaObs, setNovaObs] = useState('');
  const [salvando, setSalvando] = useState(false);
  // entity_type próprio do Marketing (não 'oples') — não queremos que abrir uma OP aqui marque como lido alterações de outros módulos no
  // mesmo OPL, nem vice-versa; é um contexto de leitura independente.
  const { temNaoLidos, itemNaoLido, marcarComoLido } = useFieldHighlight('mkt_intervencoes_view', opl.id, currentUser);
  useVistoAoSair(temNaoLidos, () => { marcarComoLido(); aoVer(); });   // sair = "vi as intervenções", como recolher o cartão
  const minhas = intervencoes.filter(v => v.numero_opl === String(opl.opl));

  const salvarIntervencao = async () => {
    if (!novaObs.trim()) { alert('Informe a observacao!'); return; }
    setSalvando(true);
    const { data: nova, error } = await supabase.from('mkt_intervencoes').insert([{
      opl_id: opl.id,
      numero_opl: String(opl.opl),
      observacoes: novaObs,
      criado_por: currentUser?.email,
      criado_por_nome: currentUser?.nome,
    }]).select('id').single();
    if (error) { alert('Erro: ' + error.message); }
    else {
      logChange({ module: 'marketing', entityType: 'mkt_intervencoes_view', entityId: opl.id, changeType: 'UPDATE',
        oldRow: { intervencao: null }, newRow: { intervencao: novaObs.slice(0, 120) }, user: currentUser,
        metadata: { ref_id: nova?.id } });
      setNovaObs(''); marcarDetalheGravado(raiz.current?.closest('.acn-vn')); onAddIntervencao();
    }
    setSalvando(false);
  };

  return (
    <div ref={raiz} className="acn-mkt-detalhe" data-teste="detalhe-da-op">
      <TituloVn selos={<><SeloVn tom={tomDaOp(opl.status_geral)}>{opl.status_geral}</SeloVn>{opl.item_envio && <SeloVn tom="info" icone={mdiTruckFastOutline}>Envio direto</SeloVn>}</>}
        sub={[opl.cliente_nome || '—', opl.tipo_projeto].filter(Boolean).join(' · ')}><LinkOpl opl={opl} currentUser={currentUser} /></TituloVn>
      <PipelineStatus opl={opl} />
      <ParteVn titulo="Veículo ou envio"><div className="acn-pcp-caixa acn-pcp-veiculo"><VeiculoOuEnvio o={opl} /></div></ParteVn>
      <ParteVn titulo="Registrar o que foi feito">
        <div className="acn-mkt-nova">
          <textarea className="acn-input" rows={2} aria-label="Nova intervenção" placeholder="Descreva a intervencao / material criado / observacao..."
            value={novaObs} onChange={e=>setNovaObs(e.target.value)} />
          <Botao variante="primario" icone={mdiPlus} onClick={salvarIntervencao} disabled={salvando}>Registrar</Botao>
        </div>
      </ParteVn>
      <ParteVn titulo={`Histórico de intervenções (${minhas.length})`}>
        {minhas.length === 0
          ? <div className="acn-ajuda">{leituraFalhou ? 'Não foi possível ler as intervenções (veja o aviso no topo da tela).' : 'Nenhuma intervenção registrada ainda.'}</div>
          : <div className="acn-cad-cartoes">
            {minhas.map(v => (
              <div key={v.id} className="acn-mkt-interv" data-nova={itemNaoLido(v.id) ? '' : undefined}>
                <div className="acn-ajuda"><b>{v.criado_por_nome || v.criado_por}</b> — {fmtDtHr(v.created_at)}</div>
                <div><Linkify text={v.observacoes} /></div>
              </div>
            ))}
          </div>}
      </ParteVn>
    </div>
  );
}

export default function MarketingTab({ currentUser }: { currentUser: UsuarioLogado }) {
  const [opls, setOpls] = useState<Opl[]>([]);
  const [intervencoes, setIntervencoes] = useState<Intervencao[]>([]);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(false);
  // 26/11/2026 (Fase 4 do plano de endereços): a aba tem endereço (#/marketing/pedidos); OPs liberadas é a padrão
  const [aba, setAba] = useAbaNoEndereco({ tela: 'marketing' }); // opls | pedidos
  const [showFormPedido, setShowFormPedido] = useState(false);
  const [pedidoForm, setPedidoForm] = useState(PEDIDO_VAZIO);
  const [salvandoPedido, setSalvandoPedido] = useState(false);
  const [filtroStatus, setFiltroStatus] = useState('Todos');
  const [ver, trocaDeVisao] = useListaOuTabela('marketing', 'pedidos');
  const [oplAberta, setOplAberta] = useState<string | null>(null);
  const [pedidoAberto, setPedidoAberto] = useState<string | null>(null);
  const [mudandoPedido, setMudandoPedido] = useState(false);
  // Etapa 7.37 (04/10/2026): o que a tela não conseguiu ler (mensagem do banco, por lista; vazio = leu).
  const [falhas, setFalhas] = useState({ opls: '', interv: '', pedidos: '' });

  useEffect(() => { fetchAll(); const t = intervaloVisivel(()=>fetchAll(true), 60000); return () => clearInterval(t); }, []);

  const fetchAll = async (silent=false) => {
    if (!silent) setLoading(true);
    const [oplsRes, intRes, pedRes] = await Promise.all([
      supabase.from('oples').select('*').eq('liberado_divulgacao', true).order('data_entrada', { ascending: false }),
      supabase.from('mkt_intervencoes').select('*').order('created_at', { ascending: false }),
      supabase.from('mkt_pedidos_registro').select('*').order('created_at', { ascending: false }),
    ]);
    // Leitura que falha não pode virar "nenhuma OP" / "nenhum pedido". Antes o erro era ignorado e a lista era trocada
    // por vazia, e a atualização automática de 60 s repetia isso sozinha. Agora a lista anterior fica na tela e uma faixa
    // diz o que não foi lido (a faixa some na leitura seguinte que der certo).
    if (!oplsRes.error) setOpls(oplsRes.data || []);
    if (!intRes.error) setIntervencoes(intRes.data || []);
    if (!pedRes.error) setPedidos(pedRes.data || []);
    setFalhas({ opls: oplsRes.error?.message || '', interv: intRes.error?.message || '', pedidos: pedRes.error?.message || '' });
    if (!silent) setLoading(false);
  };

  const salvarPedido = async () => {
    if (!pedidoForm.local_registro || !pedidoForm.categoria) { alert('Preencha local e categoria!'); return; }
    setSalvandoPedido(true);
    const { data: novo, error } = await supabase.from('mkt_pedidos_registro').insert([{
      ...pedidoForm,
      criado_por: currentUser?.email,
      criado_por_nome: currentUser?.nome,
    }]).select('id').single();
    if (error) { alert('Erro: ' + error.message); }
    else {
      if (novo?.id) logChange({ module: 'marketing', entityType: 'mkt_pedidos_registro', entityId: novo.id, changeType: 'CREATE', newRow: pedidoForm, user: currentUser });
      setPedidoForm(PEDIDO_VAZIO); setShowFormPedido(false); fetchAll();
    }
    setSalvandoPedido(false);
  };

  const atualizarStatusPedido = async (p: Pedido, status: string) => {
    if (mudandoPedido) return;
    setMudandoPedido(true);
    try { await gravarStatusDoPedido(p, status); } finally { setMudandoPedido(false); }
  };
  const gravarStatusDoPedido = async (p: Pedido, status: string) => {
    const { error } = await supabase.from('mkt_pedidos_registro').update({ status }).eq('id', p.id);
    // Etapa 7.37 (04/10/2026): antes o resultado não era conferido: com a gravação recusada a tela registrava a mudança no
    // histórico de alterações e recarregava a lista como se o pedido tivesse mudado de status.
    if (error) { alert('Não foi possível mudar o status do pedido: ' + error.message); return; }
    logChange({ module: 'marketing', entityType: 'mkt_pedidos_registro', entityId: p.id, changeType: 'UPDATE',
      oldRow: p, newRow: { ...p, status }, user: currentUser });
    await fetchAll(true);
  };

  const oplsFiltradas = filtroStatus === 'Todos' ? opls
    : filtroStatus === 'Em Producao' ? opls.filter(o => (o.status_geral||'').includes('Producao'))
    : filtroStatus === 'Concluidas' ? opls.filter(o => (o.status_geral||'').includes('Faturado') || aguardaLiberacaoComercial(o.status_geral))
    : opls.filter(o => !((o.status_geral||'').includes('Producao') || (o.status_geral||'').includes('Faturado')));

  const itensFalha = [falhas.opls && `as OPs liberadas (${falhas.opls})`, falhas.interv && `as intervenções (${falhas.interv})`, falhas.pedidos && `os pedidos de registro (${falhas.pedidos})`].filter(Boolean);
  const pedidosPendentes = pedidos.filter(p => p.status === 'Pendente').length;
  const { naoLidoSet: pedidosNaoLidos, marcarLidoLocal: marcarPedidoLidoLocal } = useUnreadMap('mkt_pedidos_registro', pedidos.map(p => p.id), currentUser);

  const { naoLidoSet: oplsNaoLidas, marcarLidoLocal: marcarOplLida } = useUnreadMap('mkt_intervencoes_view', opls.map(o => o.id), currentUser);
  const quantas = (o: Opl) => intervencoes.filter(v => v.numero_opl === String(o.opl)).length;
  const pedidosEmLista = aba === 'pedidos' && ver === 'lista';
  const doPedido = (p: Pedido) => ({ p, currentUser, gravando: mudandoPedido, mudar: atualizarStatusPedido, naoLido: pedidosNaoLidos.has(String(p.id)), marcarLidoLocal: marcarPedidoLidoLocal });
  const vazioOpls = oplsFiltradas.length > 0 ? undefined
    : loading ? <div className="acn-empty">Carregando...</div>
      : falhas.opls ? undefined : <div className="acn-empty">{opls.length === 0
        ? 'Nenhuma OP liberada para divulgacao. Marque "Liberado para Divulgacao" ao cadastrar a OP no Comercial.'
        : 'Nenhuma OP neste filtro.'}</div>;
  const vazioPedidos = pedidos.length > 0 ? undefined
    : loading ? <div className="acn-empty">Carregando...</div>
      : falhas.pedidos ? undefined : <div className="acn-empty">Nenhum pedido de registro criado.</div>;

  return (
    <>
      <TelaVn className="acn-cad acn-mkt-tela" rola={aba === 'pedidos' && ver === 'tabela'}
        abas={<AbasVn ativa={aba} onChange={setAba} itens={[
          { id: 'opls', icone: mdiCameraOutline, rotulo: `OPs Liberadas para Divulgação (${opls.length})` },
          { id: 'pedidos', icone: mdiVideoOutline, rotulo: `Pedidos de Registro ${pedidosPendentes>0 ? `(${pedidosPendentes} pendente${pedidosPendentes>1?'s':''})` : ''}` },
        ]} />}
        barra={<>
          {aba === 'opls' ? (
            <div className="acn-pcp-topo" data-aberta={oplAberta ? '' : undefined}>
              <BarraVn><Chips rotulo="Situação" ativo={filtroStatus} onChange={setFiltroStatus}
                itens={[['Todos', 'Todas'], ['Em Andamento', 'Em andamento'], ['Em Producao', 'Em produção'], ['Concluidas', 'Concluídas']].map(([id, rotulo]) => ({ id, rotulo }))} /></BarraVn>
            </div>
          ) : (
            <div className="acn-pcp-topo" data-aberta={pedidosEmLista && pedidoAberto ? '' : undefined}>
              <BarraVn direita={<>{trocaDeVisao}<Botao variante="primario" icone={mdiPlus} onClick={()=>{setPedidoForm(PEDIDO_VAZIO);setShowFormPedido(true);}}>Novo Pedido</Botao></>}>
                <span className="acn-ajuda">Pedidos de foto e vídeo para o Marketing</span>
              </BarraVn>
            </div>
          )}
          <div className="acn-pcp-faixas acn-cad-faixas">
            {itensFalha.length > 0 && <Faixa tom="erro" acao={<Botao pequeno onClick={() => fetchAll()}>Tentar de novo</Botao>}>Não foi possível ler {itensFalha.join('; ')}. A lista abaixo pode estar desatualizada.</Faixa>}
          </div>
        </>}>
        {aba === 'opls' && (
          <ListaDetalhe<Opl> key="opls" itens={oplsFiltradas} chave={o => o.id} escolhido={oplAberta} onEscolher={setOplAberta} rotulo="lista de OPs" aviso={vazioOpls}
            avisoFora={falhas.opls ? null : undefined} semEscolha="Escolha uma OP liberada para ver a etapa, o veículo e registrar o que o Marketing fez."
            linha={o => <ItemVn codigo={o.opl} selo={<SeloVn tom={tomDaOp(o.status_geral)}>{o.status_geral}</SeloVn>} titulo={o.cliente_nome || '—'}
              sub={[o.tipo_projeto, o.item_envio && 'Envio direto', registros(quantas(o))].filter(Boolean).join(' · ')}
              extra={oplsNaoLidas.has(String(o.id)) && <small className="acn-cad-novidade">Registro novo desde a última vez que você viu</small>} />}
            detalhe={o => <DetalheDaOpl opl={opls.find(x => x.id === o.id) ?? o} currentUser={currentUser} intervencoes={intervencoes} leituraFalhou={!!falhas.interv} onAddIntervencao={() => fetchAll(true)} aoVer={() => marcarOplLida(o.id)} />} />
        )}

        {pedidosEmLista && (
          <ListaDetalhe<Pedido> key="pedidos" itens={pedidos} chave={p => String(p.id)} escolhido={pedidoAberto} onEscolher={setPedidoAberto} rotulo="lista de pedidos" aviso={vazioPedidos}
            grupos={GRUPOS_DE_PEDIDO} grupoDe={p => p.status ?? ''} avisoFora={falhas.pedidos ? null : undefined} semEscolha="Escolha um pedido da lista para ver o que registrar e dar a baixa."
            linha={p => <ItemVn codigo={p.local_registro || 'Sem local'} selo={<SeloDoPedido p={p} />} titulo={[p.tipo, p.categoria].filter(Boolean).join(' · ')}
              sub={[p.hora_turno, p.numero_opl && `OP ${p.numero_opl}`, p.criado_por_nome, fmtDtHr(p.created_at)].filter(Boolean).join(' · ')}
              extra={pedidosNaoLidos.has(String(p.id)) && <small className="acn-cad-novidade">Alterado desde a última vez que você viu</small>} />}
            detalhe={p => <DetalheDoPedido {...doPedido(p)} />} />
        )}

        {aba === 'pedidos' && ver === 'tabela' && (vazioPedidos ?? (
          <div className="acn-rolagem">
            <table className="acn-tabela acn-densa">
              <thead><tr>
                <th>Data</th><th>OP</th><th>Local</th><th>Horário/Turno</th>
                <th>Tipo</th><th>Categoria</th><th>Observações</th><th>Solicitante</th><th>Status</th><th>Ação</th>
              </tr></thead>
              <tbody>{pedidos.map(p => <LinhaPedido key={p.id} {...doPedido(p)} />)}</tbody>
            </table>
          </div>
        ))}
      </TelaVn>

      {showFormPedido && (
        <JanelaVn tamanho="media" titulo="Novo pedido de registro" sub="Foto ou vídeo" onFechar={()=>setShowFormPedido(false)}
          rodape={<>
            <Botao variante="primario" onClick={salvarPedido} disabled={salvandoPedido}>{salvandoPedido ? 'Salvando...' : 'Criar pedido'}</Botao>
            <Botao onClick={()=>setShowFormPedido(false)}>Cancelar</Botao>
          </>}>
          <div className="acn-cad-form">
            <div className="acn-cad-largo">
              <label className="acn-label" htmlFor="mkt-local">Local dos Registros *</label>
              <input id="mkt-local" className="acn-input" placeholder="Ex: Linha de producao, Patio, Sala de montagem..."
                value={pedidoForm.local_registro} onChange={e=>setPedidoForm({...pedidoForm,local_registro:e.target.value})} />
            </div>
            <div>
              <label className="acn-label" htmlFor="mkt-turno">Horário / Turno</label>
              <select id="mkt-turno" className="acn-input" value={pedidoForm.hora_turno} onChange={e=>setPedidoForm({...pedidoForm,hora_turno:e.target.value})}>
                {TURNOS.map(t=><option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="acn-label" htmlFor="mkt-tipo">Tipo de Registro</label>
              <select id="mkt-tipo" className="acn-input" value={pedidoForm.tipo} onChange={e=>setPedidoForm({...pedidoForm,tipo:e.target.value})}>
                {TIPOS_REG.map(t=><option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="acn-label" htmlFor="mkt-categoria">Categoria *</label>
              <select id="mkt-categoria" className="acn-input" value={pedidoForm.categoria} onChange={e=>setPedidoForm({...pedidoForm,categoria:e.target.value})}>
                {CATEGORIAS.map(c=><option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="acn-label" htmlFor="mkt-op">OP Vinculada (opcional)</label>
              <input id="mkt-op" className="acn-input" placeholder="Numero da OPL ou OPD..."
                value={pedidoForm.numero_opl} onChange={e=>setPedidoForm({...pedidoForm,numero_opl:e.target.value})} />
            </div>
            <div className="acn-cad-largo">
              <label className="acn-label" htmlFor="mkt-obs">Observações / Instruções</label>
              <input id="mkt-obs" className="acn-input" placeholder="Detalhe o que deve ser registrado..."
                value={pedidoForm.observacoes} onChange={e=>setPedidoForm({...pedidoForm,observacoes:e.target.value})} />
            </div>
          </div>
        </JanelaVn>
      )}
    </>
  );
}
