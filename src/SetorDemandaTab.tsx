import { bancoDemandas as supabase } from './banco';
import { escDados } from './EscaparHtml';
import { enviarArquivoPrivado } from './ArquivoPrivado';   // 26/11/2026 (plano do bucket privado, B2)
import { LinkDeArquivo, GrupoDeArquivos } from './ArquivoPrivadoTela';   // 26/11/2026 (plano do bucket privado, B2)
import { anexarValoresDasDemandas } from './PedidoValores';
import { intervaloVisivel } from './IntervaloVisivel';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { OplMovimentadas, DemandaFooter } from './AcnTabShared';
import AnaliseWidget from './AnaliseWidget';
import { ColaboradorSelect } from './ColaboradorSelect';
import { departamentosDoSetor } from './RhDepartamentos';
import { centrosParaApontar, motivoBloqueio, labelHierarquico } from './CentroCustoShared';
import { horasUteis } from './utils/horasUteis';
import { abrirVinculo, TIPO_LABEL } from './VinculoPicker';
import DemandaAvulsaPanel from './DemandaAvulsaPanel';
import { confirmar, pedirTexto } from './Feedback';
import { hojeISO, diaISO, Faixa, Botao, Chips, Abas, BotaoLink, MenuAcoes, Selo, type Familia } from './Interface';
import Icone from './Icone';
import { DemandasDoCompras, QuadrosDoCompras } from './ComprasQuadros';
import { AbasVn, AcoesVn, BuscaVn, DadosVn, FaixaVn, LinhaVn, ParteVn, SeloVn, TelaVn, TituloVn, VisaoVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { JanelaVn } from './VisualNovoJanela';
import { LinhasDaDemanda, LogsDaDemanda, TextosDaDemanda, descricaoLimpa, type DemandaDaTela } from './SetorDemandaPecas';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { abrirOpPeloEndereco } from './OpNoEndereco';
import { combinaBusca } from './SearchUtils';
import './visual-novo-setores.css';
import { useAbaNoEndereco } from './AbaNoEndereco';
import { useRegistroNoEndereco, lerPorCodigo, copiarLinkDoRegistroComAviso } from './RegistroNoEndereco';   // 26/11/2026 (Fase 6 do plano de endereços): a OFI aberta tem endereço próprio
import { aoMudarEndereco, enderecoAtual } from './EnderecoDoNavegador';
import { registroDaTelaNoEndereco } from './Rotas';
import {
  mdiFactory, mdiLinkVariant, mdiPlayOutline, mdiCheckCircleOutline, mdiPlay, mdiPause, mdiWrenchOutline, mdiMagnify, mdiPrinterOutline, mdiClockOutline, mdiChevronUp, mdiChevronDown, mdiCashMultiple, mdiCalendarOutline, mdiTagOutline, mdiPaperclip, mdiAccountWrenchOutline, mdiLink,
} from '@mdi/js';
import { CampoMoeda } from './CampoMoeda';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';
import type { Database as BancoDem } from './banco/tipos.demandas';

// 25/12/2026 (etapa 7 do visual novo): tela inteira em Serralheria, Chicotes e Laboratório (TelaVn, Lista com a demanda ao lado ou Tabela); a mesma peça mora na Visão geral do Telecom. No Compras
// (`layoutUnico`, etapa 10) a tabela e o relatório seguem como eram; só as janelas, que são as mesmas, já estão no visual novo.
// 23/12/2026: etapas em que o trabalho do setor já não mexe na OS (cancelada, entregue ou no Fiscal)
const OS_FORA_DA_EXECUCAO = '("Cancelada","Entregue","Aguardando Emissão NF","Faturada - Aguardando Entrega")';
const OS_NAO_MEXIDA = 'a OS foi cancelada, entregue ou já está no Fiscal, e continua como está. Avise o SAC.';

// a demanda do SAC guarda neste campo o número da OS, que não é uma OP
const ehNumeroDeOp = (n: string | null | undefined) => /^[AD]?\d/i.test(n || '');
const ehVisao = (v: string) => v === 'lista' || v === 'tabela';
// a pessoa que prefere a Tabela a encontra de novo neste navegador
const visaoLembrada = () => { try { return localStorage.getItem('acn_setor_visao') === 'tabela' ? 'tabela' : 'lista'; } catch { return 'lista'; } };
const lembrarVisao = (v: string) => { try { localStorage.setItem('acn_setor_visao', v); } catch { /* sem armazenamento: abre na Lista */ } };

type UmaVez = <A extends unknown[], R>(chave: string, fn: (...a: A) => Promise<R>) => (...args: A) => Promise<R | undefined>;
/** a demanda na lista e no detalhe */
type DemandaLida = DemandaDaTela & { id: string };
type DemandaDoSetor = Partial<BancoDem['public']['Tables']['demandas_setoriais']['Row']>;
type LogDaDemanda = { texto?: string; usuario?: string; hora?: string };
// Serviços de terceiros (T2, 23/11/2026): a janela de pedir o serviço, aberta pelo botão da Serralheria (importação preguiçosa que não divide o pacote: ver o comentário do AcnTabShared)
const SolicitarServicoDeTerceiro = lazy(() => import('./TerceirosSolicitar').then(m => ({ default: m.SolicitarServicoDeTerceiro })));

function fmtHHMMSS(horas: number) {
  const total = Math.max(0, Math.floor(horas * 3600));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}

// SAC OS status → família de cor do guia (Etapa 12e15)
const SAC_STATUS_FAMILIA: Record<string, Familia> = {
  'Diagnóstico':'info','Orçamento Pronto':'marca','Orç. Enviado':'atencao',
  'Aprovado':'ok','Reprovado':'erro','Em Execução':'marca',
  'Concluído':'ok','Entregue':'ok',
};

// ─── Fila de OFI (Ordem de Fabricação Interna) ────────────────────────────────
// Mostrada só para setores que fabricam internamente (Chicotes/Serralheria/
// Laboratorio) — recebe pedidos roteados pelo PCP a partir da Solicitação de
// Reposição do Almoxarifado (ver AlmoxarifadoTab.tsx/PCPTab.tsx).
function OfiQueueSection({ setor, cor, currentUser, telaEndereco = '' }: { setor: string; cor?: string; currentUser: UsuarioLogado; telaEndereco?: string }) {
  const [ofis, setOfis] = useState<Livre[]>([]);
  const [modalVerOfi, setModalVerOfi] = useState<Livre | null>(null);
  const [atualizando, setAtualizando] = useState<string|null>(null);

  // Etapa 7.53 (06/10/2026): leitura que falha não pode parecer "nenhuma OFI" (e a de cada minuto que falhar não esvazia a fila)
  const [erroOfis, setErroOfis] = useState('');
  const fetchOfis = async () => {
    const { data, error } = await supabase.from('ofis').select('*')
      .eq('setor_destino', setor).neq('status', 'Concluida')
      .order('criado_em', { ascending: false });
    if (error) { setErroOfis(error.message); return; }
    setErroOfis('');
    setOfis(data || []);
  };

  useEffect(() => { fetchOfis(); const t = intervaloVisivel(fetchOfis, 60000); return () => clearInterval(t); }, [setor]);

  // 26/11/2026 (plano de endereços e rotas, Fase 6): a OFI aberta tem endereço próprio, `#/chicotes/ofi/<código>` (o setor é o DESTINO dela; F5, Voltar, Avançar, link colado e o vínculo
  // "OFI" de uma demanda ou de uma compra abrem a mesma janela). Antes o vínculo gravava um recado e esta fila o lia. OFI de outro setor responde como se não existisse (a mesma
  // regra de sempre: cada setor só abre a sua), e leitura que falha diz que falhou, nunca "não encontrei". Só vale quando a fila é a da tela inteira (`telaEndereco`).
  useRegistroNoEndereco({
    tela: telaEndereco || '__sem_endereco__', tipo: 'ofi', rotulo: 'a ordem de fabricação interna',
    aberto: telaEndereco && modalVerOfi?.id ? String(modalVerOfi.id) : null,
    ler: async (chave) => {
      const r = await lerPorCodigo(supabase.from('ofis').select('*').eq('id', chave).maybeSingle());
      return r.registro && r.registro.setor_destino !== setor ? { registro: null, erro: '' } : r;
    },
    mostrar: (o) => setModalVerOfi(o),
    fechar: () => setModalVerOfi(null),
  });

  const avancarStatus = async (ofi: Livre) => {
    const proximo = ofi.status === 'Pendente' ? 'Em Andamento' : 'Concluida';
    setAtualizando(ofi.id);
    const patch: BancoDem['public']['Tables']['ofis']['Update'] = { status: proximo };
    if (proximo === 'Concluida') { patch.concluido_em = new Date().toISOString(); patch.responsavel_nome = currentUser?.nome; }
    const { error } = await supabase.from('ofis').update(patch).eq('id', ofi.id);
    setAtualizando(null);
    if (error) { alert(`Não foi possível atualizar a OFI ${ofi.numero_ofi}: ${error.message}`); return; }   // 7.53
    fetchOfis();
  };

  return (
    <>
      {erroOfis && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={fetchOfis}>Tentar de novo</Botao>}>
          Não foi possível ler as Ordens de Fabricação Interna ({erroOfis}). Isso não quer dizer que não haja OFI.
        </Faixa>
      )}
      {ofis.length > 0 && (
        <div className="sec-card acn-set-espaco">
          <div className="sec-hdr">
            <span className="acn-alm-titulo"><Icone path={mdiFactory} size={16} /> Ordens de Fabricação Interna ({ofis.length})</span>
          </div>
          <div className="sec-body acn-alm-solic-corpo">
            {ofis.map(ofi => (
              <div key={ofi.id} className="acn-alm-solic">
                <div className="acn-alm-solic-texto">
                  <strong>{ofi.numero_ofi}</strong> — {ofi.descricao} · {ofi.quantidade}
                  {ofi.vinculo_descricao && (
                    <div><BotaoLink onClick={() => abrirVinculo({ tipo: ofi.vinculo_tipo, id: ofi.vinculo_id, descricao: ofi.vinculo_descricao })}>
                      <Icone path={mdiLinkVariant} size={12} /> {TIPO_LABEL[ofi.vinculo_tipo] || ofi.vinculo_tipo}: {ofi.vinculo_descricao}
                    </BotaoLink></div>
                  )}
                  {ofi.origem === 'almoxarifado' && (
                    <div className="acn-ajuda">origem: solicitação de reposição do Almoxarifado</div>
                  )}
                </div>
                <Selo familia={ofi.status === 'Pendente' ? 'atencao' : 'info'} ponto={false}>
                  {ofi.status}
                </Selo>
                <Botao variante="primario" pequeno icone={atualizando === ofi.id ? undefined : ofi.status === 'Pendente' ? mdiPlayOutline : mdiCheckCircleOutline}
                  onClick={() => avancarStatus(ofi)} disabled={atualizando === ofi.id}>
                  {atualizando === ofi.id ? '...' : ofi.status === 'Pendente' ? 'Iniciar' : 'Concluir'}
                </Botao>
              </div>
            ))}
          </div>
        </div>
      )}
      {modalVerOfi && (
        <JanelaVn titulo={modalVerOfi.numero_ofi} sub={modalVerOfi.setor_destino} nome="Ordem de fabricação interna" tamanho="pequena" onFechar={() => setModalVerOfi(null)}
          selos={<Selo familia={modalVerOfi.status === 'Pendente' ? 'atencao' : modalVerOfi.status === 'Concluida' ? 'ok' : 'info'} ponto={false}>{modalVerOfi.status}</Selo>}
          acoes={telaEndereco && <Botao variante="discreto" pequeno icone={mdiLink} aria-label="Copiar o link desta OFI" title="Copiar o link desta OFI para colar numa mensagem ou e-mail" onClick={() => copiarLinkDoRegistroComAviso(telaEndereco, 'ofi', modalVerOfi.id, 'da OFI')} />}
          rodape={<Botao onClick={() => setModalVerOfi(null)}>Fechar</Botao>}>
          <LinhaVn nome="O que fabricar">{modalVerOfi.descricao}</LinhaVn>
          <LinhaVn nome="Quantidade">{modalVerOfi.quantidade}</LinhaVn>
          <LinhaVn nome="Status">{modalVerOfi.status}</LinhaVn>
          {modalVerOfi.vinculo_descricao && <LinhaVn nome={TIPO_LABEL[modalVerOfi.vinculo_tipo] || modalVerOfi.vinculo_tipo}>{modalVerOfi.vinculo_descricao}</LinhaVn>}
        </JanelaVn>
      )}
    </>
  );
}

// ─── Relatórios do Setor ──────────────────────────────────────────────────────
// 24/12/2026 (identidade visual, etapa 2): na tela de tela única (Compras) o relatório continua em primeiro, mas nasce fechado, para as requisições aparecerem sem rolar; o clique no título abre.
function RelatoriosSetor({ setor, cor, recolhido = false }: { setor: string; cor?: string; recolhido?: boolean }) {
  const [filtroInicio, setFiltroInicio] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 30);
    return diaISO(d);
  });
  const [filtroFim, setFiltroFim] = useState(hojeISO());
  const [dados, setDados]     = useState<Livre[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [abaRelat, setAbaRelat]    = useState('resumo');

  useEffect(() => { buscar(); }, []);

  // 7.53: leitura que falha não pode parecer "Nenhuma demanda no período"
  const [erroBusca, setErroBusca] = useState('');
  const buscar = async () => {
    setCarregando(true);
    const { data, error } = await supabase.from('demandas_setoriais').select('*')
      .eq('setor_destino', setor)
      .gte('data_abertura', filtroInicio + 'T00:00:00')
      .lte('data_abertura', filtroFim + 'T23:59:59')
      .order('data_abertura', { ascending: false });
    if (error) { setErroBusca(error.message); setCarregando(false); return; }
    setErroBusca('');
    setDados(data || []);
    setCarregando(false);
  };

  const fmtDt   = (d: string | null | undefined) => d ? new Date(d).toLocaleDateString('pt-BR') : '—';
  const fmtDtHr = (d: string | null | undefined) => d ? new Date(d).toLocaleString('pt-BR') : '—';
  const fmtH    = (h: unknown) => h != null ? `${Number(h).toFixed(1)}h` : '—';

  const agora      = new Date();
  const pendentes  = dados.filter(d => d.status === 'Pendente');
  const andamento  = dados.filter(d => d.status === 'Em Andamento');
  const concluidos = dados.filter(d => d.status === 'Concluido');
  const atrasados  = dados.filter(d => {
    if (d.status === 'Concluido') return false;
    return (+agora - +new Date(d.data_abertura || 0)) / 3600000 > 48;
  });

  const tempoMedio = (() => {
    const vals = concluidos.map(d => d.tempo_execucao_horas).filter(v => v != null && v > 0);
    return vals.length ? vals.reduce((a,b)=>a+b,0)/vals.length : null;
  })();

  const porOpl: Record<string, Livre[]> = dados.reduce((acc: Record<string, Livre[]>, d)=>{ const k=d.numero_opl||'Sem OP'; if(!acc[k]) acc[k]=[]; acc[k].push(d); return acc; }, {} as Record<string, Livre[]>);
  const porResp: Record<string, Livre[]> = dados.reduce((acc: Record<string, Livre[]>, d)=>{ const k=d.responsavel_nome||'Nao iniciada'; if(!acc[k]) acc[k]=[]; acc[k].push(d); return acc; }, {} as Record<string, Livre[]>);
  // Etapa 12e15 (06/10/2026): a cor de cada situação vem da família do guia, não de hex escrito à mão.
  const famS    = (s: string) => ({Pendente:'atencao','Em Andamento':'info',Concluido:'ok'} as Record<string, Familia>)[s]||'neutro';

  const total = dados.length;

  return (
    <div className={recolhido ? 'sec-card sec-collapsed' : 'sec-card'}>
      <div className="sec-hdr"><span>Relatórios — {setor}</span></div>
      <div className="sec-body acn-set-filtros">
        <div className="form-row">
          <div className="form-group"><label className="acn-label" htmlFor="rel-de">De</label>
            <input id="rel-de" type="date" className="acn-input" value={filtroInicio} onChange={e=>setFiltroInicio(e.target.value)} /></div>
          <div className="form-group"><label className="acn-label" htmlFor="rel-ate">Até</label>
            <input id="rel-ate" type="date" className="acn-input" value={filtroFim} onChange={e=>setFiltroFim(e.target.value)} /></div>
          <div className="acn-set-alinha-base">
            <Botao variante="primario" onClick={buscar}>Filtrar</Botao>
          </div>
          <div className="acn-set-alinha-base acn-kb-empurra">
            <Chips ativo={abaRelat} onChange={setAbaRelat} itens={[{id:'resumo',rotulo:'Resumo'},{id:'lista',rotulo:'Lista'},{id:'atrasados',rotulo:'Atrasados'},{id:'por_opl',rotulo:'Por OP'},{id:'por_resp',rotulo:'Por Responsável'}]} />
          </div>
        </div>
      </div>

      <div className="sec-body">
        <div className="acn-kpis">
          {[
            {label:'Total',          val:total,              fam:'info'},
            {label:'Pendentes',      val:pendentes.length,   fam:'atencao'},
            {label:'Em Andamento',   val:andamento.length,   fam:'info'},
            {label:'Concluídas',     val:concluidos.length,  fam:'ok'},
            {label:'Atrasadas',      val:atrasados.length,   fam:'erro'},
            {label:'Tempo Médio (útil)', val:tempoMedio?fmtH(tempoMedio):'—', fam:tempoMedio&&tempoMedio<=24?'ok':tempoMedio?'atencao':'neutro'},
          ].map(c=>(
            <div key={c.label} className="acn-kpi">
              <span className="rot"><i data-acn-familia={c.fam} />{c.label}</span>
              <span className="val acn-num">{carregando?'...':c.val}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="sec-body acn-rolagem">
        {erroBusca && (
          <Faixa tom="erro" acao={<Botao pequeno onClick={buscar}>Tentar de novo</Botao>}>
            Não foi possível ler as demandas do período ({erroBusca}). Isso não quer dizer que não haja demanda.
          </Faixa>
        )}
        {carregando ? <div className="acn-empty">Carregando...</div> : (
          abaRelat==='lista' ? (
            dados.length===0 ? <div className="acn-empty">Nenhuma demanda no período.</div> : (
              <table className="acn-tabela acn-densa"><thead><tr><th>Data</th><th>OP</th><th>Descrição</th><th>Status</th><th>Responsável</th><th>Início</th><th>Conclusão</th><th>Tempo Útil</th></tr></thead>
              <tbody>{dados.map(d=>(
                <tr key={d.id}>
                  <td>{fmtDt(d.data_abertura)}</td><td>{d.numero_opl||'—'}</td>
                  <td className="acn-texto-medio">{d.descricao||'—'}</td>
                  <td><Selo familia={famS(d.status)} ponto={false}>{d.status}</Selo></td>
                  <td>{d.responsavel_nome||'—'}</td><td>{fmtDtHr(d.data_inicio)}</td>
                  <td>{fmtDtHr(d.data_conclusao)}</td><td>{fmtH(d.tempo_execucao_horas)}</td>
                </tr>
              ))}</tbody></table>
            )
          ) : abaRelat==='atrasados' ? (
            atrasados.length===0 ? <div className="acn-empty acn-txt-ok">Nenhuma atrasada.</div> : (
              <table className="acn-tabela acn-densa"><thead><tr><th>Data</th><th>OP</th><th>Descrição</th><th>Status</th><th>Responsável</th><th>Aberta há (h)</th></tr></thead>
              <tbody>{atrasados.map(d=>(
                <tr key={d.id} className="acn-linha-alerta">
                  <td><span className="acn-txt-erro">{fmtDt(d.data_abertura)}</span></td>
                  <td>{d.numero_opl||'—'}</td>
                  <td className="acn-texto-medio">{d.descricao||'—'}</td>
                  <td><Selo familia="erro" ponto={false}>{d.status}</Selo></td>
                  <td>{d.responsavel_nome||'Nao iniciada'}</td>
                  <td><strong className="acn-txt-erro">{((+agora - +new Date(d.data_abertura))/3600000).toFixed(0)}h</strong></td>
                </tr>
              ))}</tbody></table>
            )
          ) : abaRelat==='por_opl' ? (
            Object.entries(porOpl).map(([opl,itens])=>(
              <div key={opl} className="acn-set-grupo">
                <div className="acn-set-grupo-cab">
                  <span>OP: {opl}</span>
                  <span className="acn-ajuda">{itens.length} dem. | <span className="acn-txt-ok">{itens.filter(i=>i.status==='Concluido').length} conc.</span></span>
                </div>
                <table className="acn-tabela acn-densa"><thead><tr><th>Descrição</th><th>Status</th><th>Responsável</th><th>Abertura</th><th>Tempo Útil</th></tr></thead>
                <tbody>{itens.map(d=>(
                  <tr key={d.id}>
                    <td className="acn-texto-medio">{d.descricao||'—'}</td>
                    <td><Selo familia={famS(d.status)} ponto={false}>{d.status}</Selo></td>
                    <td>{d.responsavel_nome||'—'}</td><td>{fmtDt(d.data_abertura)}</td>
                    <td>{fmtH(d.tempo_execucao_horas)}</td>
                  </tr>
                ))}</tbody></table>
              </div>
            ))
          ) : abaRelat==='por_resp' ? (
            Object.entries(porResp).sort((a,b)=>b[1].length-a[1].length).map(([resp,itens])=>{
              const conc=itens.filter(i=>i.status==='Concluido');
              const media=conc.length?conc.map(i=>i.tempo_execucao_horas||0).reduce((a,b)=>a+b,0)/conc.length:null;
              return (
                <div key={resp} className="acn-set-grupo">
                  <div className="acn-set-grupo-cab">
                    <span>{resp}</span>
                    <span className="acn-ajuda">{itens.length} total | <span className="acn-txt-ok">{conc.length} conc.</span>{media?<span className="acn-txt-info"> | média: {fmtH(media)}</span>:''}</span>
                  </div>
                  <table className="acn-tabela acn-densa"><thead><tr><th>OP</th><th>Descrição</th><th>Status</th><th>Abertura</th><th>Tempo Útil</th></tr></thead>
                  <tbody>{itens.map(d=>(
                    <tr key={d.id}>
                      <td>{d.numero_opl||'—'}</td>
                      <td className="acn-texto-medio">{d.descricao||'—'}</td>
                      <td><Selo familia={famS(d.status)} ponto={false}>{d.status}</Selo></td>
                      <td>{fmtDt(d.data_abertura)}</td><td>{fmtH(d.tempo_execucao_horas)}</td>
                    </tr>
                  ))}</tbody></table>
                </div>
              );
            })
          ) : (
            /* RESUMO */
            dados.length===0 ? <div className="acn-empty">Nenhuma demanda no período.</div> : (
              <div>
                <div className="acn-quadro-titulo">Distribuição por Status</div>
                <div className="acn-fin-barras">
                {[{label:'Pendente',itens:pendentes,fam:'atencao'},{label:'Em Andamento',itens:andamento,fam:'info'},{label:'Concluído',itens:concluidos,fam:'ok'},{label:'Atrasado (>48h)',itens:atrasados,fam:'erro'}].map(g=>(
                  <div key={g.label} className="acn-fin-barra">
                    <span className="acn-set-barra-nome">{g.label}</span>
                    <div className="acn-fin-barra-trilho" data-acn-familia={g.fam}>
                      <i style={{width:total>0?`${(g.itens.length/total*100).toFixed(0)}%`:'0%'}} />
                    </div>
                    <span className="acn-set-barra-valor" data-acn-familia={g.fam}>{g.itens.length} ({total>0?(g.itens.length/total*100).toFixed(0):0}%)</span>
                  </div>
                ))}
                </div>
                {tempoMedio!=null&&<div className="acn-quadro tom-ok"><div>Tempo médio útil: <strong>{fmtH(tempoMedio)}</strong> ({concluidos.length} amostras)</div></div>}
              </div>
            )
          )
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// layoutUnico + slotRequisicoes: a tela do Compras deixou de ter abas e de ter
// uma lista de demandas avulsas própria — tudo vira requisição no quadro. A
// ordem pedida pelo usuário em 21/09/2026 é: relatório, requisições, análise,
// "Compras — Demandas" e histórico de movimentações. Os outros setores seguem
// com as duas abas de sempre.
// 26/11/2026 (Fase 4 do plano de endereços): `telaEndereco` é o id da tela quando este componente É a tela inteira (Serralheria, Chicotes, Laboratório): aí as abas Demandas e
// Relatórios ganham endereço. Dentro de outra tela (a aba do Telecom, por exemplo) ele não passa nada e as abas ficam só locais, como antes.
type PropsDaTela = { currentUser: UsuarioLogado; setor: string; cor?: string; layoutUnico?: boolean; slotRequisicoes?: React.ReactNode; telaEndereco?: string };
// Serralheria, Chicotes, Laboratório e Compras são o mesmo componente no mesmo lugar da casca: sem a chave, a busca, o filtro e a demanda aberta de um setor passavam para o outro
export default function SetorDemandaTab(props: PropsDaTela) {
  return <TelaDoSetor key={props.setor} {...props} />;
}

function TelaDoSetor({ currentUser, setor, cor, layoutUnico = false, slotRequisicoes = null, telaEndereco = '' }: PropsDaTela) {
  const [demandas, setDemandas]       = useState<Livre[]>([]);
  const [sacOrdensMap, setSacOrdensMap] = useState<Record<string, Livre>>({});
  const [loading, setLoading]         = useState(false);
  const [filtro, setFiltro]           = useState('Todos');
  const [mostrarConcluidas, setMostrarConcluidas] = useState(false);
  // etapa 7 do visual novo (25/12/2026): Lista (com a demanda ao lado) ou Tabela. No Compras (`layoutUnico`, etapa 10) é sempre a Tabela, com os nomes de hoje.
  const [verNoEndereco, setVerNoEndereco] = useFiltroNoEndereco({ tela: telaEndereco || (setor === 'Telecom' ? 'telecom' : '__sem_endereco__'), aba: telaEndereco ? 'demandas' : 'visao', chave: telaEndereco ? 'ver' : 'demandas', padrao: useRef(visaoLembrada()).current, validar: ehVisao });
  const ver = layoutUnico ? 'tabela' : verNoEndereco;
  const setVer = (v: string) => { lembrarVisao(v); setVerNoEndereco(v); };
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const [busca, setBusca] = useState('');
  const [filtroLido, setFiltroLido] = useState('Todos');
  const rot = (novo: string, noCompras: string) => (layoutUnico ? noCompras : novo);
  const [abaAtiva, setAbaAtiva]       = useAbaNoEndereco({ tela: telaEndereco, inicial: () => (telaEndereco && registroDaTelaNoEndereco(enderecoAtual(), telaEndereco)?.tipo === 'ofi' ? 'demandas' : null) });
  // Fase 6 (26/11/2026): a OFI mora na fila da aba Demandas; com a tela já aberta (na aba Relatórios, por exemplo), um endereço de OFI troca para ela, que lê o endereço e abre a janela.
  useEffect(() => {
    if (!telaEndereco) return;
    const sincronizar = () => { if (registroDaTelaNoEndereco(enderecoAtual(), telaEndereco)?.tipo === 'ofi') setAbaAtiva('demandas'); };
    sincronizar();
    return aoMudarEndereco(sincronizar, { internas: true });
  }, [telaEndereco]);
  const [tick, setTick]               = useState(0);
  const [pedindoTerceiro, setPedindoTerceiro] = useState(false);   // janela "Solicitar serviço de terceiro" (só na Serralheria, T2 de Serviços de terceiros, 23/11/2026)

  // Modais demanda
  const [modalIniciar, setModalIniciar] = useState<Livre | null>(null);
  const [responsavelIniciar, setResponsavelIniciar] = useState('');
  const [modalObs, setModalObs]         = useState<Livre | null>(null);
  const [obsTexto, setObsTexto]         = useState('');
  const [modalVer, setModalVer]         = useState<Livre | null>(null);

  // Modal Finalizar Orçamento (Lab SAC)
  const [modalFinalizarOrc, setModalFinalizarOrc]     = useState<Livre | null>(null);
  const [finalizarOrcForm, setFinalizarOrcForm] = useState({ observacoes:'', valor:'', condicoes:'' });

  // Modal Concluir Compra (setor Compras)
  const [modalConcluirCompra, setModalConcluirCompra] = useState<Livre | null>(null);
  const [compraForm, setCompraForm] = useState({ valor:'', prazo:'', centro_custo_id:'', numero_opl:'' });
  const [centrosCusto, setCentrosCusto] = useState<Livre[]>([]);
  const [opBuscaCompra, setOpBuscaCompra] = useState('');
  const [opResultadosCompra, setOpResultadosCompra] = useState<Livre[]>([]);
  // descricao do anexo (08/10/2026, pedido do usuário): texto livre que explica o arquivo; vai junto na lista JSON demandas_setoriais.anexos
  const [anexosCotacao, setAnexosCotacao] = useState<{nome:string,url:string,descricao?:string}[]>([]);
  const [enviandoAnexo, setEnviandoAnexo] = useState(false);
  const canVerValorCompra = ['Admin','Gerente','Compras'].includes(currentUser?.perfil);
  // 7.53: leitura que falha não pode parecer "nenhuma demanda", e um clique duplo em Iniciar/Concluir/Pausar/Salvar gravava duas vezes
  // (dois registros no log da demanda e, na conclusão, duas sincronizações com a OS/OP). Uma ação por vez, por demanda e tipo.
  const [erroLeitura, setErroLeitura] = useState('');
  const [erroCentros, setErroCentros] = useState('');
  const emAcao = useRef(new Set());
  const umaVez: UmaVez = (chave, fn) => async (...args) => {
    if (emAcao.current.has(chave)) return;
    emAcao.current.add(chave);
    try { return await fn(...args); } finally { emAcao.current.delete(chave); }
  };

  useEffect(() => {
    fetchDemandas();
    const t = intervaloVisivel(()=>fetchDemandas(true), 60000);
    return () => clearInterval(t);
  }, [filtro, setor]);
  useEffect(() => { const t = setInterval(()=>setTick(p=>p+1), 1000); return ()=>clearInterval(t); }, []);
  useEffect(() => {
    if (setor !== 'Compras') return;
    supabase.from('centros_custo').select('*').eq('ativo', true).order('codigo').then(({ data, error }) => {
      if (error) { setErroCentros(error.message); return; }   // 7.53: sem a lista não dá para escolher o centro (era "— Selecionar —" vazio)
      setErroCentros(''); setCentrosCusto(data || []);
    });
  }, [setor]);

  const buscarOpCompra = async (q: string) => {
    setOpBuscaCompra(q);
    if (!q.trim()) { setOpResultadosCompra([]); return; }
    const { data, error } = await supabase.from('oples').select('id,opl,cliente_nome').ilike('opl', `%${q}%`).limit(8);
    if (error) { alert('Não foi possível buscar a OP: ' + error.message); return; }   // 7.53
    setOpResultadosCompra(data || []);
  };

  const uploadAnexoCotacao = async (file: File, demandaId: string) => {
    setEnviandoAnexo(true);
    const safeName = file.name.replace(/[^a-zA-Z0-9_\-.]/g, '_').slice(0, 100);
    const path = `demandas-cotacoes/${demandaId}/${Date.now()}_${safeName}`;
    // bucket privado (plano do bucket privado, B2, 26/11/2026): o banco guarda "privado:<caminho>"
    const { valor: valorPriv, erro: error } = await enviarArquivoPrivado(path, file, file.type || undefined);
    if (error || !valorPriv) alert(`Não subiu "${file.name}": ${explicarErroDeEnvio(error, file)}`);   // 7.53: o envio falhava em silêncio e o anexo não aparecia
    else {
      setAnexosCotacao(prev => [...prev, { nome: file.name, url: valorPriv }]);
    }
    setEnviandoAnexo(false);
  };

  // Deep-link vindo do painel de Menções ("Demanda X" clicável, contexto
  // 'demanda_cotacao') — abre o detalhe da demanda em vez de só cair na
  // aba do setor genérica.
  useEffect(() => {
    const tentarAbrir = () => {
      const pend = window.__acnDeepLink;
      if (!pend || pend.contexto !== 'demanda_cotacao') return;
      window.__acnDeepLink = null;
      supabase.from('demandas_setoriais').select('*').eq('id', pend.contextoId).maybeSingle()
        .then(async ({ data }) => { if (data) setModalVer((await anexarValoresDasDemandas([data])).demandas[0]); });
    };
    tentarAbrir();
    window.addEventListener('acn:abrir-registro', tentarAbrir);
    return () => window.removeEventListener('acn:abrir-registro', tentarAbrir);
  }, []);

  const fetchDemandas = async (silent=false) => {
    if (!silent) setLoading(true);
    let q = supabase.from('demandas_setoriais').select('*').eq('setor_destino', setor).order('data_abertura', { ascending: false });
    if (filtro !== 'Todos') q = q.eq('status', filtro);
    const { data: lista, error: erroLista } = await q;
    if (erroLista) { setErroLeitura(erroLista.message); if (!silent) setLoading(false); return; }   // 7.53: fica a lista que já estava na tela
    setErroLeitura(''); setFiltroLido(filtro);
    setDemandas(lista || []);   // o valor da compra não é lido aqui: só ao abrir, concluir ou imprimir uma demanda (lerValorDaCompra)

    // Para Laboratório: buscar OS SAC vinculadas
    if (setor === 'Laboratorio') {
      const sacIds = (lista||[]).filter(d=>d.sac_os_id).map(d=>d.sac_os_id);
      if (sacIds.length > 0) {
        const { data: osData, error: erroOs } = await supabase.from('sac_ordens_servico')
          .select('id, numero_os, status, valor_orcamento, condicoes_pagamento, data_abertura, data_inicio_execucao_lab, observacoes_lab')
          .in('id', sacIds as string[]);
        if (erroOs) setErroLeitura(erroOs.message);   // 7.53: sem a OS os botões de diagnóstico/reparo somem sem aviso
        else {
        const map: Record<string, Livre> = {};
        (osData||[]).forEach(o => { map[o.id] = o; });
        setSacOrdensMap(map);
        }
      } else {
        setSacOrdensMap({});
      }
    }
    if (!silent) setLoading(false);
  };

  // 18/12/2026: o valor da compra (`demandas_setoriais_valores`) só é lido quando a pessoa abre, conclui ou imprime UMA demanda. Reler o de todas a cada 30 s
  // era o que mais se repetia no banco, e a lista e os relatórios nem mostram o valor. Só o Compras lança valor, então os outros setores não leem nada.
  const lerValorDaCompra = async (d: DemandaDoSetor) =>
    setor === 'Compras' ? await anexarValoresDasDemandas([d]) : { demandas: [d], erro: '' };

  const abrirResumo = async (d: DemandaDoSetor) => {
    setModalVer(d);
    const lido = await lerValorDaCompra(d);
    if (lido.erro) { alert('Não foi possível ler o valor da compra: ' + lido.erro); return; }
    setModalVer(atual => (atual && atual.id === d.id ? lido.demandas[0] : atual));
  };

  // o valor já lançado é lido antes de abrir; se a leitura falhar o campo fica em branco e, em branco, o valor gravado é mantido (só grava quando preenchido)
  const abrirConcluirCompra = umaVez('abrir-compra', async (d: DemandaDoSetor) => {
    const lido = await lerValorDaCompra(d);
    if (lido.erro) alert('Não foi possível ler o valor já lançado (' + lido.erro + '). Se o campo ficar em branco, o valor atual é mantido.');
    const atual = lido.demandas[0];
    setModalConcluirCompra(atual);
    setCompraForm({
      valor: atual.valor_compra ? String(atual.valor_compra) : '',
      prazo: atual.data_prevista_recebimento || '',
      centro_custo_id: atual.centro_custo_id || '',
      numero_opl: atual.numero_opl || '',
    });
    setOpBuscaCompra(atual.numero_opl || ''); setOpResultadosCompra([]);
    setAnexosCotacao(Array.isArray(atual.anexos) ? atual.anexos : []);
  });

  // ── Timer de horas úteis ──────────────────────────────────────────────────
  const timerUteis = (d: Livre) => {
    if (d.status !== 'Em Andamento' || !d.data_inicio) return null;
    const fim = d.pausado && d.data_pausa ? new Date(d.data_pausa) : new Date();
    const h = Math.max(0, horasUteis(new Date(d.data_inicio), fim) - (d.tempo_pausado_horas||0));
    return fmtHHMMSS(h);
  };

  // ── INICIAR ───────────────────────────────────────────────────────────────
  const abrirIniciar = (d: Livre) => { setModalIniciar(d); setResponsavelIniciar(currentUser?.nome||''); };

  const confirmarIniciar = umaVez('iniciar', async () => {
    if (!responsavelIniciar.trim()) { alert('Informe o responsável!'); return; }
    const d = modalIniciar!;
    const agora = new Date().toISOString();
    const logs = [...(d.logs_demanda||[]), { texto:`Iniciado. Responsável: ${responsavelIniciar}`, usuario:currentUser?.nome, hora:agora }];
    const { error: erroIni } = await supabase.from('demandas_setoriais').update({ status:'Em Andamento', data_inicio:agora, responsavel_nome:responsavelIniciar, logs_demanda:logs }).eq('id',d.id);
    // 7.53: gravação recusada seguia como se a demanda tivesse começado (janela fechada, OS do SAC marcada "Em Execução")
    if (erroIni) { alert('Não foi possível iniciar a demanda: ' + erroIni.message); return; }

    // SAC: atualiza OS
    if (d.sac_os_id) {
      let erroSac = null;
      if (d.sac_fase === 'execucao') {
        const r = await supabase.from('sac_ordens_servico').update({ data_inicio_execucao_lab:agora, status:'Em Execução', atualizado_em:agora }).eq('id',d.sac_os_id).not('status','in',OS_FORA_DA_EXECUCAO).select('id');
        erroSac = r.error || (r.data?.length ? null : { message: OS_NAO_MEXIDA });
      } else if (d.sac_fase === 'diagnostico') {
        ({ error: erroSac } = await supabase.from('sac_ordens_servico').update({ data_inicio_diagnostico:agora, atualizado_em:agora }).eq('id',d.sac_os_id));
      }
      if (erroSac) alert('A demanda foi iniciada, mas a OS do SAC não foi atualizada: ' + erroSac.message);
    }

    setModalIniciar(null); setResponsavelIniciar(''); fetchDemandas();
  });

  // ── OBSERVAÇÃO ────────────────────────────────────────────────────────────
  const addObservacao = umaVez('obs', async () => {
    if (!obsTexto.trim()) return;
    const d = modalObs!;
    const logs = [...(d.logs_demanda||[]), { texto:obsTexto, usuario:currentUser?.nome, hora:new Date().toISOString() }];
    const { error: erroObs } = await supabase.from('demandas_setoriais').update({ observacoes_execucao:obsTexto, logs_demanda:logs }).eq('id',d.id);
    if (erroObs) { alert('Não foi possível salvar a observação: ' + erroObs.message); return; }   // 7.53

    // SAC: atualiza observacoes_lab na OS
    if (d.sac_os_id) {
      const os = sacOrdensMap[d.sac_os_id];
      const novaObs = os?.observacoes_lab ? `${os.observacoes_lab}\n[${new Date().toLocaleString('pt-BR')}] ${obsTexto}` : obsTexto;
      const { error: erroSac } = await supabase.from('sac_ordens_servico').update({ observacoes_lab:novaObs, atualizado_em:new Date().toISOString() }).eq('id',d.sac_os_id);
      if (erroSac) alert('A observação foi salva na demanda, mas não foi para o corpo da OS do SAC: ' + erroSac.message);
    }

    setObsTexto(''); setModalObs(null); fetchDemandas();
  });

  // ── CONCLUIR (demanda regular) ────────────────────────────────────────────
  const concluir = (d: Livre) => umaVez('concluir-' + d.id, concluirDemanda)(d);
  const concluirDemanda = async (d: Livre) => {
    // Demanda que aponta para um item do cadastro vira saldo na prateleira, e
    // para isso precisamos saber quanto saiu da bancada DE VERDADE: pediram 44
    // e o setor pode ter feito 40 porque acabou o fio. É a mesma regra da
    // quantidade comprada no Compras. Demanda de texto livre (chicote de
    // desenvolvimento) não pergunta nada e segue como sempre foi.
    // Regra definida com o usuário em 25/09/2026.
    let produzida = null;
    if (d?.item_id) {
      const resposta = await pedirTexto(
        `Quanto foi produzido de verdade?\n\nPedido: ${d.quantidade || 0} ${d.unidade || 'un'}. ` +
        `Esta quantidade entra no estoque quando o Almoxarifado conferir o recebimento.`,
        String(d.quantidade ?? ''));
      if (resposta === null) return;
      produzida = Number(String(resposta).replace(',', '.'));
      if (!Number.isFinite(produzida) || produzida <= 0) { alert('Informe uma quantidade maior que zero.'); return; }
    } else if (!await confirmar('Confirmar conclusão?')) {
      return;
    }
    const agora = new Date().toISOString();
    const inicio = d.data_inicio ? new Date(d.data_inicio) : new Date(d.data_abertura||agora);
    const tempo  = Math.max(0, horasUteis(inicio, new Date()) - (d.tempo_pausado_horas||0));
    const logs = [...(d.logs_demanda||[]), { texto:`Concluído. Tempo útil: ${tempo.toFixed(1)}h`
      + (produzida != null ? ` Produzido: ${produzida} ${d.unidade||'un'} (pedido: ${d.quantidade||0}).` : ''),
      usuario:currentUser?.nome, hora:agora }];
    const campos: Livre = { status:'Concluido', data_conclusao:agora, tempo_execucao_horas:tempo, logs_demanda:logs };
    if (produzida != null) campos.quantidade_produzida = produzida;
    const { error: erroConc } = await supabase.from('demandas_setoriais').update(campos as any).eq('id',d.id); // any-ok: campos montados em tempo de execução
    // 7.53: gravação recusada seguia como "Demanda concluída com N un" (e liberava a OS do SAC e o aviso ao PCP)
    if (erroConc) { alert('Não foi possível concluir a demanda: ' + erroConc.message); return; }
    if (produzida != null) {
      alert(`Demanda concluída com ${produzida} ${d.unidade||'un'}. `
        + `O estoque sobe quando o Almoxarifado conferir o recebimento.`);
    }

    // SAC execução: atualiza OS
    if (d.sac_os_id && d.sac_fase === 'execucao') {
      const { data: osMexida, error: erroSac } = await supabase.from('sac_ordens_servico').update({
        status:'Concluído', data_finalizacao_execucao:agora, kpi_execucao_horas:tempo, atualizado_em:agora,
      }).eq('id',d.sac_os_id).not('status','in',OS_FORA_DA_EXECUCAO).select('id');
      if (erroSac || !osMexida?.length) alert('A demanda foi concluída, mas a OS do SAC não foi atualizada: ' + (erroSac?.message || OS_NAO_MEXIDA));   // 7.53
    }

    // Liberação parcial de BOM (Engenharia → Serralheria): devolve o aviso
    // pro PCP via trilha paralela oples.serralheria_status — não mexe no
    // status_geral normal da OP.
    if (d.tipo_solicitacao === 'liberacao_parcial_bom' && d.numero_opl) {
      const { data: opl, error: erroOpl } = await supabase.from('oples').select('id,opl,status_geral').eq('opl', d.numero_opl).maybeSingle();
      if (erroOpl) alert('A demanda foi concluída, mas não consegui ler a OP para avisar o PCP: ' + erroOpl.message + '. Avise o PCP para sanar a pendência.');   // 7.53
      if (opl) {
        const { error: erroMarca } = await supabase.from('oples').update({ serralheria_status: 'Concluido' }).eq('id', opl.id);
        if (erroMarca) alert(`A demanda foi concluída, mas a OP ${opl.opl} não foi marcada como "Serralheria concluída": ${erroMarca.message}. Avise o PCP para sanar a pendência.`);   // 7.53
        await supabase.from('logs_movimentacao_opl').insert([{
          opl_id: opl.id, numero_opl: opl.opl, setor: 'Serralheria',
          evento: 'Serralheria concluiu a liberação parcial. Aguardando PCP sanar a pendência.',
          status_anterior: opl.status_geral, status_novo: opl.status_geral,
          usuario_nome: currentUser?.nome, data_hora: agora,
        }]);
      }
    }

    fetchDemandas();
  };

  // ── IMPRIMIR DEMANDA ─────────────────────────────────────────────────────
  const imprimirDemanda = async (gravada: DemandaDoSetor) => {
    const d = escDados(gravada);
    const w = window.open('','_blank','width=820,height=700');   // antes de ler o valor: depois de uma espera o navegador barra a janela
    if (!w) return;
    const lido = await lerValorDaCompra(gravada);
    const valorCompra = lido.erro ? null : lido.demandas[0].valor_compra;
    const fmtDtBR = (v?: string | null) => v ? new Date(v).toLocaleString('pt-BR') : '—';
    const fmtDataBR = (v?: string | null) => v ? new Date(v+'T00:00:00').toLocaleDateString('pt-BR') : '—';
    const fmtVal = (v: number) => v ? new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(v) : null;
    const descExibida = d.descricao?.replace('[AJUSTE] ','').replace('[SAC-DIAG] ','').replace('[SAC-EXEC] ','') || '—';
    const logs: LogDaDemanda[] = d.logs_demanda || [];
    const corStatus: Record<string,string> = { Concluido:'#22c55e', 'Em Andamento':'#3b82f6', Pendente:'#94a3b8' };
    const linhaDoValor = lido.erro ? '<tr><th>Valor da Compra</th><td>não foi possível ler agora</td></tr>'
      : fmtVal(valorCompra) ? `<tr><th>Valor da Compra</th><td>${fmtVal(valorCompra)}</td></tr>` : '';
    const html = `<html><head><title>Demanda — ${setor}</title><style>
      body{font-family:Arial,sans-serif;font-size:12px;padding:30px;color:#000}
      h2{color:#1a3a52;border-bottom:2px solid #1a3a52;padding-bottom:6px;margin-bottom:16px}
      table.info{width:100%;border-collapse:collapse;margin-bottom:16px}
      table.info th{background:#1a3a52;color:#fff;padding:7px 10px;text-align:left;font-size:11px;width:35%}
      table.info td{padding:7px 10px;border-bottom:1px solid #e2e8f0;font-size:11px;white-space:pre-wrap}
      .badge{display:inline-block;padding:3px 10px;border-radius:4px;color:#fff;font-weight:bold;font-size:11px}
      .log-section h3{font-size:12px;color:#475569;border-bottom:1px solid #e2e8f0;padding-bottom:4px;margin-bottom:8px}
      .log-item{border-left:3px solid #3b82f6;padding:6px 10px;margin-bottom:6px;font-size:10px;background:#f8fafc}
      .log-meta{color:#6b7280;font-size:9px;margin-top:2px}
      .footer{margin-top:24px;font-size:9px;color:#9ca3af;border-top:1px solid #e2e8f0;padding-top:8px}
      @media print{button{display:none}}
    </style></head><body>
      <h2>Demanda — ${setor}</h2>
      <table class="info">
        <tr><th>Data de Abertura</th><td>${fmtDtBR(d.data_abertura)}</td></tr>
        <tr><th>OP / Referência</th><td>${d.numero_opl||'—'}</td></tr>
        <tr><th>Setor</th><td>${d.setor_destino||setor}</td></tr>
        <tr><th>Responsável</th><td>${d.responsavel_nome||'—'}</td></tr>
        <tr><th>Descrição</th><td>${descExibida}</td></tr>
        ${d.data_inicio?`<tr><th>Data de Início</th><td>${fmtDtBR(d.data_inicio)}</td></tr>`:''}
        <tr><th>Status</th><td><span class="badge" style="background:${corStatus[d.status||'']||'#94a3b8'}">${d.status}</span></td></tr>
        ${d.status==='Concluido'?`<tr><th>Data de Conclusão</th><td>${fmtDtBR(d.data_conclusao)}</td></tr>`:''}
        ${d.status==='Concluido'&&d.tempo_execucao_horas?`<tr><th>Tempo de Execução</th><td>${Number(d.tempo_execucao_horas).toFixed(1)}h úteis</td></tr>`:''}
        ${d.data_prevista_recebimento?`<tr><th>Previsão de Recebimento</th><td>${fmtDataBR(d.data_prevista_recebimento)}</td></tr>`:''}
        ${linhaDoValor}
        ${d.observacoes_execucao?`<tr><th>Observações</th><td>${d.observacoes_execucao}</td></tr>`:''}
      </table>
      ${logs.length>0?`<div class="log-section"><h3>Histórico</h3>${logs.map(l=>`
        <div class="log-item">${l.texto||'—'}<div class="log-meta">${l.usuario||''} · ${l.hora?new Date(l.hora).toLocaleString('pt-BR'):''}</div></div>`).join('')}
      </div>`:''}
      <div class="footer">Impresso em ${new Date().toLocaleString('pt-BR')} · Sistema ACN</div>
      <script>window.onload=()=>window.print();</script>
    </body></html>`;
    w.document.write(html); w.document.close();
  };

  // ── CONCLUIR COMPRA (modal com valor + prazo + centro de custo) ──────────
  const confirmarConcluirCompra = umaVez('compra', async () => {
    if (!compraForm.prazo) { alert('Informe a previsão de recebimento.'); return; }
    if (!compraForm.centro_custo_id) { alert('Informe o centro de custo.'); return; }
    const d = modalConcluirCompra!;
    const isCotacao = d.tipo_solicitacao === 'cotacao';
    const agora = new Date().toISOString();
    const inicio = d.data_inicio ? new Date(d.data_inicio) : new Date(d.data_abertura||agora);
    const tempo  = Math.max(0, horasUteis(inicio, new Date()) - (d.tempo_pausado_horas||0));
    const centroSel = centrosCusto.find(c => c.id === compraForm.centro_custo_id);
    const centroLabel = centroSel ? labelHierarquico(centroSel, centrosCusto) + ' — ' + centroSel.nome : '';
    const updates: BancoDem['public']['Tables']['demandas_setoriais']['Update'] = {
      status: 'Concluido',
      data_conclusao: agora,
      tempo_execucao_horas: tempo,
      data_prevista_recebimento: compraForm.prazo,
      centro_custo_id: compraForm.centro_custo_id,
      centro_custo: centroLabel,
      ...(compraForm.numero_opl ? { numero_opl: compraForm.numero_opl } : {}),
      ...(anexosCotacao.length ? { anexos: anexosCotacao } : {}),
      logs_demanda: [...(d.logs_demanda||[]), {
        texto: `${isCotacao ? 'Cotação' : 'Compra'} concluída. Centro de custo: ${centroLabel}. Prev. recebimento: ${new Date(compraForm.prazo+'T00:00:00').toLocaleDateString('pt-BR')}${compraForm.valor ? `. Valor: R$ ${compraForm.valor}` : ''}. Tempo útil: ${tempo.toFixed(1)}h`,
        usuario: currentUser?.nome, hora: agora,
      }],
    };
    if (compraForm.valor) updates.valor_compra = parseFloat(compraForm.valor.replace(',','.'));
    const { error: erroCompra } = await supabase.from('demandas_setoriais').update(updates).eq('id', d.id);
    // 7.53: gravação recusada seguia como compra concluída (e avisava o solicitante da cotação com o valor)
    if (erroCompra) { alert('Não foi possível concluir a compra: ' + erroCompra.message); return; }

    // Cotação: avisa quem solicitou que o valor foi lançado
    if (isCotacao && compraForm.valor && d.criado_por) {
      try {
        const { data: solicitante } = await supabase.from('auth_usuarios')
          .select('id, nome').eq('email', d.criado_por).maybeSingle();
        if (solicitante) {
          await supabase.from('mencoes').insert({
            mencionado_id: String(solicitante.id), mencionado_nome: solicitante.nome,
            mencionante_id: String(currentUser?.id || ''), mencionante_nome: currentUser?.nome || '',
            contexto: 'demanda_cotacao', contexto_id: String(d.id),
            contexto_descricao: d.descricao?.slice(0, 120) || 'Cotação de Compras',
            campo: 'valor_cotado',
            texto_trecho: `Sua cotação foi finalizada. Valor: R$ ${compraForm.valor}`,
            aba_destino: 'demandas_gerais', lida: false, criado_em: new Date().toISOString(),
          });
        }
      } catch (e) { console.warn('Falha ao notificar solicitante da cotação:', e); }
    }

    setModalConcluirCompra(null); setCompraForm({ valor:'', prazo:'', centro_custo_id:'', numero_opl:'' });
    setAnexosCotacao([]); setOpBuscaCompra(''); setOpResultadosCompra([]);
    fetchDemandas();
  });

  // ── PAUSAR / RETOMAR ──────────────────────────────────────────────────────
  const pausar = (d: Livre) => umaVez('pausa-' + d.id, async () => {
    const agora = new Date().toISOString();
    const logs = [...(d.logs_demanda||[]), { texto:'Tarefa pausada manualmente.', usuario:currentUser?.nome, hora:agora }];
    const { error } = await supabase.from('demandas_setoriais').update({ pausado:true, data_pausa:agora, logs_demanda:logs }).eq('id',d.id);
    if (error) { alert('Não foi possível pausar: ' + error.message); return; }   // 7.53
    fetchDemandas();
  })();

  const retomar = (d: Livre) => umaVez('pausa-' + d.id, async () => {
    const agora = new Date().toISOString();
    const horasPausadas = d.data_pausa ? horasUteis(new Date(d.data_pausa), new Date()) : 0;
    const novoTotal = (d.tempo_pausado_horas||0) + horasPausadas;
    const logs = [...(d.logs_demanda||[]), { texto:`Tarefa retomada. Pausa: ${horasPausadas.toFixed(2)}h úteis.`, usuario:currentUser?.nome, hora:agora }];
    const { error } = await supabase.from('demandas_setoriais').update({ pausado:false, data_pausa:null, tempo_pausado_horas:novoTotal, logs_demanda:logs }).eq('id',d.id);
    if (error) { alert('Não foi possível retomar: ' + error.message); return; }   // 7.53
    fetchDemandas();
  })();

  // ── FINALIZAR ORÇAMENTO (Lab SAC diagnóstico) ────────────────────────────
  const finalizarOrcamento = umaVez('orcamento', async () => {
    if (!finalizarOrcForm.valor) { alert('Informe o valor do orçamento!'); return; }
    const d  = modalFinalizarOrc!;
    const os = sacOrdensMap[d.sac_os_id];
    const agora = new Date().toISOString();

    // KPI1: da abertura da OS até agora
    const kpi1 = horasUteis(new Date(os.data_abertura||d.data_abertura), new Date()) - (d.tempo_pausado_horas||0);
    const valorNum = parseFloat(finalizarOrcForm.valor.replace(',','.'));

    // Atualiza OS
    const { error: erroOrc } = await supabase.from('sac_ordens_servico').update({
      status: 'Orçamento Pronto',
      observacoes_lab: finalizarOrcForm.observacoes || null,
      valor_orcamento: valorNum,
      condicoes_pagamento: finalizarOrcForm.condicoes || null,
      data_finalizacao_orcamento: agora,
      kpi_orcamento_horas: kpi1,
      atualizado_em: agora,
    }).eq('id', os.id);
    // 7.53: se a OS não gravar, o orçamento NÃO foi enviado ao SAC; seguia concluindo a demanda do diagnóstico
    if (erroOrc) { alert('Não foi possível enviar o orçamento ao SAC: ' + erroOrc.message); return; }

    // Conclui demanda de diagnóstico
    const logs = [...(d.logs_demanda||[]), { texto:`Orçamento finalizado. Valor: R$ ${finalizarOrcForm.valor}. KPI elaboração: ${kpi1.toFixed(1)}h úteis.`, usuario:currentUser?.nome, hora:agora }];
    const { error: erroDem } = await supabase.from('demandas_setoriais').update({
      status:'Concluido', data_conclusao:agora, tempo_execucao_horas:kpi1,
      observacoes_execucao: finalizarOrcForm.observacoes||null, logs_demanda:logs,
    }).eq('id',d.id);
    if (erroDem) alert('O orçamento foi enviado ao SAC, mas a demanda do diagnóstico não foi concluída: ' + erroDem.message + '. Não envie de novo.');

    setModalFinalizarOrc(null); setFinalizarOrcForm({ observacoes:'', valor:'', condicoes:'' });
    fetchDemandas();
  });

  // ── HELPERS ───────────────────────────────────────────────────────────────
  // Etapa 12e15 (06/10/2026): a cor de cada situação vem da família do guia (a cor do setor, `cor`, deixa de pintar o cabeçalho).
  const statusFam: Record<string, Familia> = { Pendente:'atencao','Em Andamento':'info',Concluido:'ok' };
  const fmtDt = (d: string | null | undefined) => d ? new Date(d).toLocaleString('pt-BR') : '—';
  const fmtH  = (h: unknown) => h != null ? `${Number(h).toFixed(1)}h úteis` : '—';

  const pendentes = demandas.filter(d=>d.status==='Pendente').length;
  const andamento = demandas.filter(d=>d.status==='Em Andamento').length;
  const tempos    = demandas.filter(d=>d.tempo_execucao_horas).map(d=>d.tempo_execucao_horas);
  const mediaT    = tempos.length ? tempos.reduce((a,b)=>a+b,0)/tempos.length : null;

  // ── Badges e marca da linha para SAC ──────────────────────────────────────
  const sacOs = (d: Livre) => d.sac_os_id ? sacOrdensMap[d.sac_os_id] : null;
  const sacRowClasse = (d: Livre, isAjuste: unknown) => {
    const os = sacOs(d);
    if (os) {
      if (os.status==='Reprovado') return 'acn-linha-alerta';
      if (['Aprovado','Em Execução'].includes(os.status) && d.sac_fase==='execucao') return 'acn-linha-info';
    }
    if (isAjuste) return 'acn-linha-envio';
    return undefined;
  };

  const sacBadge = (d: Livre) => {
    const os = sacOs(d);
    if (!os) return null;
    return <div className="acn-set-selo-linha"><Selo familia={SAC_STATUS_FAMILIA[os.status]||'neutro'} ponto={false}>{os.numero_os}</Selo></div>;
  };

  const sacFlagBadge = (d: Livre) => {
    const os = sacOs(d);
    if (!os) return null;
    if (os.status==='Reprovado') return <Selo familia="erro" ponto={false}>REPROVADO</Selo>;
    if (['Aprovado','Em Execução'].includes(os.status) && d.sac_fase==='execucao') return <Selo familia="ok" ponto={false}>APROVADO</Selo>;
    if (['Concluído','Entregue'].includes(os.status)) return <Selo familia="ok" ponto={false}>PRONTO</Selo>;
    if (d.sac_fase==='diagnostico') return <Selo familia="info" ponto={false}>DIAGNÓSTICO</Selo>;
    return null;
  };

  // ── Ações por linha ───────────────────────────────────────────────────────
  const abrirObs = (d: Livre) => { setModalObs(d); setObsTexto(''); };
  const botaoPausa = (d: Livre) => d.pausado
    ? <Botao key="ret" pequeno icone={mdiPlay} onClick={()=>retomar(d)}>{rot('Retomar', 'RETOMAR')}</Botao>
    : <Botao key="pau" pequeno icone={mdiPause} onClick={()=>pausar(d)}>{rot('Pausar', 'PAUSAR')}</Botao>;
  const renderAcoes = (d: Livre) => {
    const isAjuste = d.descricao?.startsWith('[AJUSTE]');
    const os = sacOs(d);

    // SAC diagnóstico
    if (d.sac_os_id && d.sac_fase === 'diagnostico') {
      if (d.status === 'Pendente')
        return [<Botao key="ini" variante="primario" pequeno onClick={()=>abrirIniciar(d)}>{rot('Iniciar diagnóstico', 'INICIAR DIAGNÓSTICO')}</Botao>];
      if (d.status === 'Em Andamento')
        return [
          <Botao key="obs" pequeno onClick={()=>abrirObs(d)}>{rot('Observação', 'OBS')}</Botao>,
          <Botao key="orc" variante="primario" pequeno onClick={()=>{setModalFinalizarOrc(d);setFinalizarOrcForm({observacoes:d.observacoes_execucao||'',valor:'',condicoes:''});}}>{rot('Finalizar orçamento', 'FINALIZAR ORÇAMENTO')}</Botao>,
          botaoPausa(d),
        ];
      if (d.status === 'Concluido')
        return [<Botao key="log" variante="discreto" pequeno onClick={()=>abrirObs(d)}>{rot('Ver o histórico', 'VER LOG')}</Botao>];
    }

    // SAC execução
    if (d.sac_os_id && d.sac_fase === 'execucao') {
      if (d.status === 'Pendente' && os?.status !== 'Reprovado')
        return [<Botao key="ini" variante="primario" pequeno onClick={()=>abrirIniciar(d)}>{rot('Iniciar reparo', 'INICIAR REPARO')}</Botao>];
      if (d.status === 'Em Andamento')
        return [
          <Botao key="obs" pequeno onClick={()=>abrirObs(d)}>{rot('Observação', 'OBS')}</Botao>,
          <Botao key="conc" variante="primario" pequeno onClick={()=>concluir(d)}>{rot('Concluir reparo', 'CONCLUIR REPARO')}</Botao>,
          botaoPausa(d),
        ];
      if (d.status === 'Concluido')
        return [<Botao key="log" variante="discreto" pequeno onClick={()=>abrirObs(d)}>{rot('Ver o histórico', 'VER LOG')}</Botao>];
      // Reprovado
      if (os?.status === 'Reprovado')
        return [<Botao key="log" variante="discreto" pequeno onClick={()=>abrirObs(d)}>{rot('Ver o histórico', 'VER LOG')}</Botao>];
    }

    // Demanda regular
    if (d.status === 'Pendente')
      return [<Botao key="ini" variante={isAjuste ? 'secundario' : 'primario'} pequeno onClick={()=>abrirIniciar(d)}>{rot('Iniciar', 'INICIAR')}</Botao>];
    if (d.status === 'Em Andamento')
      return [
        <Botao key="obs" pequeno onClick={()=>abrirObs(d)}>{rot('Observação', 'OBS')}</Botao>,
        <Botao key="conc" variante="primario" pequeno onClick={()=>{
          if (setor === 'Compras') abrirConcluirCompra(d);
          else concluir(d);
        }}>{rot('Concluir', 'CONCLUIR')}</Botao>,
        botaoPausa(d),
      ];
    if (d.status === 'Concluido')
      return [<Botao key="log" variante="discreto" pequeno onClick={()=>abrirObs(d)}>{rot('Ver o histórico', 'VER LOG')}</Botao>];
    return [];
  };

  // o número da OP abre a OP por cima da tela (no Compras, que ainda não migrou, segue texto)
  const linkDaOp = (d: DemandaDaTela) => (!layoutUnico && ehNumeroDeOp(d.numero_opl) ? <BotaoLink title="Abrir a OP" onClick={() => abrirOpPeloEndereco(String(d.numero_opl))}>{d.numero_opl}</BotaoLink> : d.numero_opl || '—');
  const renderDemandaRow = (d: Livre) => {
    const isAjuste = d.descricao?.startsWith('[AJUSTE]');
    const descExibida = isAjuste
      ? d.descricao.replace('[AJUSTE] ','').replace('[SAC-DIAG] ','').replace('[SAC-EXEC] ','')
      : d.descricao?.replace('[SAC-DIAG] ','').replace('[SAC-EXEC] ','') || '—';
    const timer = timerUteis(d);
    return (
      <tr key={d.id} className={sacRowClasse(d,isAjuste)}>
        <td className="acn-set-data">{fmtDt(d.data_abertura)}</td>
        <td>{linkDaOp(d)}</td>
        <td className="acn-set-desc-cel">
          <div className="acn-selos">
            {isAjuste && <Selo familia="atencao" ponto={false}>AJUSTE</Selo>}
            {setor === 'Compras' && d.tipo_solicitacao && (
              <Selo familia={d.tipo_solicitacao==='cotacao' ? 'marca' : 'info'} ponto={false}>
                {d.tipo_solicitacao==='cotacao' ? 'COTAÇÃO' : 'COMPRA'}
              </Selo>
            )}
            {setor === 'Serralheria' && d.tipo_solicitacao === 'liberacao_parcial_bom' && (
              <Selo familia="marca" ponto={false}><Icone path={mdiWrenchOutline} size={12} /> LIB. PARCIAL BOM</Selo>
            )}
          </div>
          {sacBadge(d)}
          {sacFlagBadge(d)}
          {d.pausado && <span className="acn-txt-atencao acn-set-pausado"><Icone path={mdiPause} size={12} /> PAUSADO</span>}
          {/* Descrição em até 3 linhas: pedido de compra com especificação longa
              deixava a linha com meia tela de altura. O texto completo está no
              Resumo (e no título, ao passar o mouse). */}
          <span title={descExibida} className="acn-set-desc">{descExibida}</span>
          <Botao variante="discreto" pequeno icone={mdiMagnify} onClick={() => abrirResumo(d)} title="Resumo da demanda: descrição completa, origem, OP, prazos, valores e observações">
            {rot('Resumo', 'RESUMO')}
          </Botao>
        </td>
        <td><Selo familia={statusFam[d.status]||'neutro'} ponto={false}>{d.status}</Selo></td>
        <td>{d.responsavel_nome||'—'}</td>
        <td>
          {timer
            ? <span className={'acn-set-timer ' + (d.pausado ? 'acn-txt-atencao' : 'acn-txt-info')}>{timer}</span>
            : <span className="acn-ajuda">{d.status==='Concluido' ? fmtH(d.tempo_execucao_horas) : fmtDt(d.data_inicio)}</span>
          }
        </td>
        <td><span className="acn-txt-ok">{d.status==='Concluido'?fmtH(d.tempo_execucao_horas):''}</span></td>
        <td className="acn-set-celula-acoes"><div className="acn-acoes-linha quebra">
          {renderAcoes(d)}
          <Botao variante="discreto" pequeno icone={mdiPrinterOutline} onClick={()=>imprimirDemanda(d)} title="Imprimir demanda" aria-label="Imprimir demanda" />
        </div></td>
      </tr>
    );
  };

  const agruparPorStatusDemanda = filtro === 'Todos';
  const visiveis = busca.trim() ? demandas.filter(d => combinaBusca([d.numero_demanda, d.numero_opl, d.descricao, d.responsavel_nome, d.criado_por_nome, sacOs(d)?.numero_os], busca)) : demandas;
  const demandasAtivas     = agruparPorStatusDemanda ? visiveis.filter((d) => d.status !== 'Concluido') : visiveis;
  const demandasConcluidas = agruparPorStatusDemanda ? visiveis.filter((d) => d.status === 'Concluido') : [];

  // ── Lista e detalhe (etapa 7) ──
  const tempoDa = (d: DemandaLida) => timerUteis(d) || (d.status === 'Concluido' ? fmtH(d.tempo_execucao_horas) : '—');
  const grupoDa = (d: DemandaLida) => (d.status === 'Concluido' ? 'concluidas' : d.status === 'Em Andamento' ? (d.pausado ? 'pausadas' : 'andamento') : 'pendentes');
  const rotulosDaDemanda = (d: DemandaLida) => (
    <>
      {d.descricao?.startsWith('[AJUSTE]') && <Selo familia="atencao" ponto={false}>AJUSTE</Selo>}
      {setor === 'Serralheria' && d.tipo_solicitacao === 'liberacao_parcial_bom' && <Selo familia="marca" ponto={false}><Icone path={mdiWrenchOutline} size={12} /> LIB. PARCIAL BOM</Selo>}
      {sacBadge(d)}
      {sacFlagBadge(d)}
    </>
  );
  const linhaDaLista = (d: DemandaLida) => (
    <ItemVn codigo={d.numero_opl || d.numero_demanda || 'Sem OP'} titulo={<span className="acn-set-item-desc">{descricaoLimpa(d)}</span>}
      selo={d.pausado && d.status === 'Em Andamento' ? <SeloVn tom="atencao" icone={mdiPause}>Pausada <span className="acn-num">{timerUteis(d)}</span></SeloVn> : d.status === 'Em Andamento' ? <SeloVn tom="info" icone={mdiPlay}><span className="acn-num">{timerUteis(d)}</span></SeloVn> : d.status === 'Concluido' ? <SeloVn tom="bom">Concluída</SeloVn> : <SeloVn>Pendente</SeloVn>}
      sub={`Aberta em ${d.data_abertura ? new Date(d.data_abertura).toLocaleDateString('pt-BR') : '—'} · ${d.responsavel_nome || 'sem responsável'}`} extra={<span className="acn-selos">{rotulosDaDemanda(d)}</span>} />
  );
  const detalheDaLista = (daLista: DemandaLida) => {
    // a busca esconde a demanda, mas ela continua lida: vale a última leitura. O filtro de situação é feito no banco: a que mudou de situação não veio nesta leitura,
    // o que se tem é cópia antiga, e por isso ela fica sem botão (gravar de novo por cima regravaria início, conclusão ou o orçamento da OS)
    const agora = demandas.find(x => x.id === daLista.id) as DemandaLida | undefined;
    const d = agora ?? daLista;
    const os = sacOs(d);
    return (
      <div data-teste="set-detalhe">
        <TituloVn selos={<><Selo familia={statusFam[d.status || ''] || 'neutro'} ponto={false}>{d.status}</Selo>{d.pausado && <SeloVn tom="atencao" icone={mdiPause}>Pausada</SeloVn>}</>} sub={[d.numero_opl && d.numero_demanda, d.setor_origem && 'pedida por ' + d.setor_origem].filter(Boolean).join(' · ') || undefined}>{d.numero_opl || d.numero_demanda || 'Demanda sem OP'}</TituloVn>
        <div className="acn-selos acn-set-det-selos">{rotulosDaDemanda(d)}</div>
        {os?.status === 'Reprovado' && <FaixaVn tom="ruim" titulo={`${os.numero_os} reprovada pelo cliente.`}>O reparo não vai ser feito.</FaixaVn>}
        {!agora && <FaixaVn tom="info" titulo="Esta demanda mudou de situação." acao={filtro !== 'Todos' && <Botao pequeno onClick={() => setFiltro('Todos')}>Ver todas</Botao>}>O que aparece aqui é a leitura de antes.</FaixaVn>}
        <AcoesVn fim={<MenuAcoes itens={[
          { rotulo: 'Abrir a OP', onClick: () => abrirOpPeloEndereco(String(d.numero_opl)), oculto: !ehNumeroDeOp(d.numero_opl) },
          { rotulo: 'Resumo da demanda', icone: mdiMagnify, onClick: () => abrirResumo(d) },
          { rotulo: 'Imprimir demanda', icone: mdiPrinterOutline, onClick: () => imprimirDemanda(d) },
        ]} />}>{agora && renderAcoes(agora)}</AcoesVn>
        <DadosVn dados={[
          { rotulo: 'Aberta em', valor: fmtDt(d.data_abertura) },
          { rotulo: 'Responsável', valor: d.responsavel_nome || 'Sem responsável', tom: d.responsavel_nome ? undefined : 'atencao' },
          { rotulo: d.status === 'Concluido' ? 'Tempo de execução' : 'Tempo (h úteis)', valor: <span className="acn-num">{tempoDa(d)}</span> },
          ...(d.data_inicio ? [{ rotulo: 'Iniciada em', valor: fmtDt(d.data_inicio) }] : []),
        ]} />
        <TextosDaDemanda d={d} />
        <ParteVn titulo="Dados"><LinhasDaDemanda d={d} menos={['Status', 'Aberta em', 'Responsável', 'Tempo de execução']} /></ParteVn>
        {(d.logs_demanda || []).length > 0 && <ParteVn titulo="Histórico"><LogsDaDemanda d={d} /></ParteVn>}
      </div>
    );
  };
  // o número ao lado de "Demandas e histórico" (Compras) é o de todas, e não o do filtro escolhido no quadro das demandas
  const esperandoOCompras = useRef<number | null>(null);
  if (layoutUnico && filtro === 'Todos' && filtroLido === 'Todos' && !loading) esperandoOCompras.current = erroLeitura && !demandas.length ? null : pendentes + andamento;
  const trocandoFiltro = loading && filtroLido !== filtro;   // a lista ainda é a do filtro de antes
  const vazia = `Nenhuma demanda ${filtro !== 'Todos' ? `com status "${filtro}"` : ''}${busca.trim() ? ' com essa busca' : ''}.`;

  // Usados nas duas disposições (setor comum e tela única do Compras)
  const cardDemandas = (
      <div className="sec-card">
        <div className="sec-hdr">
          <span>{setor} — Demandas</span>
          <div className="acn-set-hdr-controles">
            {/* qualquer pessoa pede (decidido em 22/11/2026): peça de fora para cortar, dobrar, pintar… o quadro está em Serviços de terceiros */}
            {setor === 'Serralheria' && <Botao pequeno variante="secundario" icone={mdiAccountWrenchOutline} onClick={() => setPedindoTerceiro(true)}>Solicitar serviço de terceiro</Botao>}
            <span className="acn-ajuda">
              {pendentes} pend. | {andamento} em and. {mediaT?`| média: ${fmtH(mediaT)}`:''}
            </span>
            <Chips ativo={filtro} onChange={setFiltro} itens={['Pendente','Em Andamento','Concluido','Todos'].map(s => ({ id: s, rotulo: s }))} />
            {!layoutUnico && <VisaoVn ativo={ver} onChange={setVer} itens={[{ id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }]} />}
          </div>
        </div>

        {/* Legenda horas úteis */}
        <div className="acn-set-legenda">
          <Icone path={mdiClockOutline} size={14} />
          <span>KPIs em <strong>horas úteis</strong> (Seg–Sex 8:00–17:45) · Timer pausa fora do horário e quando PAUSADO manualmente</span>
        </div>

        {erroLeitura && (
          <Faixa tom="erro" acao={<Botao pequeno onClick={() => fetchDemandas()}>Tentar de novo</Botao>}>
            Não foi possível ler as demandas ({erroLeitura}). Isso não quer dizer que não haja demanda{demandas.length ? '; a lista abaixo é a da última leitura que deu certo' : ''}.
          </Faixa>
        )}
        {ver === 'lista' ? (
          <div className="acn-set-ld" data-tamanho={escolhida ? undefined : !visiveis.length ? 'nada' : filtro === 'Todos' && !demandasAtivas.length ? 'so-concluidas' : visiveis.length < 4 ? 'poucas' : undefined}>
            <ListaDetalhe<DemandaLida> itens={trocandoFiltro ? [] : (visiveis as DemandaLida[])} chave={d => d.id} escolhido={escolhida} onEscolher={setEscolhida} linha={linhaDaLista} detalhe={detalheDaLista} rotulo="lista de demandas"
              ferramentas={<BuscaVn valor={busca} onChange={setBusca} dica="OP, descrição ou responsável" />}
              grupos={[{ id: 'andamento', rotulo: 'Em andamento' }, { id: 'pausadas', rotulo: 'Pausadas' }, { id: 'pendentes', rotulo: 'Pendentes' }, { id: 'concluidas', rotulo: 'Concluídas', fechado: filtro === 'Todos' }]} grupoDe={grupoDa}
              aviso={visiveis.length && !trocandoFiltro ? undefined : <div className="acn-empty">{loading ? 'Carregando...' : erroLeitura && !demandas.length ? 'Não foi possível ler: veja o aviso acima.' : vazia}</div>}
              semEscolha="Escolha uma demanda para ver o que fazer." />
          </div>
        ) : <div className="sec-body acn-rolagem">
          {!layoutUnico && <div className="acn-set-busca"><BuscaVn valor={busca} onChange={setBusca} dica="OP, descrição ou responsável" /></div>}
          {loading ? <div className="acn-empty">Carregando...</div> : visiveis.length===0 ? (
            <div className="acn-empty">{vazia}</div>
          ) : (
            <table className="acn-tabela acn-densa">
              <thead><tr>
                <th>Data</th><th>OP Ref.</th><th>Descrição</th><th>Status</th>
                <th>Responsável</th><th>Timer (h úteis)</th><th>KPI</th><th>Ações</th>
              </tr></thead>
              <tbody>
                {demandasAtivas.map(renderDemandaRow)}
                {agruparPorStatusDemanda && demandasConcluidas.length > 0 && (
                  <tr>
                    <td colSpan={8} className="acn-set-concluidas-cel">
                      <Botao variante="discreto" icone={mostrarConcluidas ? mdiChevronUp : mdiChevronDown} className="acn-set-concluidas" onClick={()=>setMostrarConcluidas(v=>!v)}>
                        {mostrarConcluidas ? 'Ocultar' : 'Mostrar'} Concluídas ({demandasConcluidas.length})
                      </Botao>
                    </td>
                  </tr>
                )}
                {agruparPorStatusDemanda && mostrarConcluidas && demandasConcluidas.map(renderDemandaRow)}
              </tbody>
            </table>
          )}
        </div>}
      </div>
  );

  const painelAnalise = (
      <AnaliseWidget
        setor={setor}
        currentUser={currentUser}
        onAbrirOrigem={(origem, origemId) => {
          window.dispatchEvent(new CustomEvent('analise:abrir-origem', { detail: { origem, origemId } }));
        }}
      />
  );

  // ════════════════════════════════════════════════════════════════════════════
  const abas = [{ id: 'demandas', rotulo: 'Demandas Ativas' }, { id: 'relatorios', rotulo: 'Relatórios' }];
  const conteudo = (
    <>
      {/* SELETOR ABAS — a tela do Compras é uma só, sem abas; na tela inteira do setor elas estão no alto (TelaVn) */}
      {!layoutUnico && !telaEndereco && <Abas className="acn-set-abas" ativa={abaAtiva} onChange={setAbaAtiva} itens={abas} />}

      {layoutUnico ? (
        /* a tela inteira é a do Compras (ComprasTab, TelaVn), que diz onde estes quadros aparecem: ver ComprasQuadros.tsx */
        <DemandasDoCompras.Provider value={esperandoOCompras.current}>
          <QuadrosDoCompras.Provider value={<>
            {painelAnalise}
            {cardDemandas}
            <RelatoriosSetor setor={setor} cor={cor} recolhido />
            <OplMovimentadas setor={setor} />
            <DemandaFooter setor={setor} />
          </>}>{slotRequisicoes}</QuadrosDoCompras.Provider>
        </DemandasDoCompras.Provider>
      ) : abaAtiva === 'relatorios' ? <RelatoriosSetor setor={setor} cor={cor} /> : (
        <>
          {cardDemandas}

          {['Chicotes','Serralheria','Laboratorio'].includes(setor) && (
            <OfiQueueSection setor={setor} cor={cor} currentUser={currentUser} telaEndereco={telaEndereco} />
          )}

          {/* Recebe demandas endereçadas por PCPTab.tsx/AjustesProjetoTab.tsx
              (que agora despacham pra cá em vez do antigo demandas_setoriais). */}
          <DemandaAvulsaPanel currentUser={currentUser} setor={setor} />

          {painelAnalise}
          <OplMovimentadas setor={setor} />
          <DemandaFooter setor={setor} />
        </>
      )}

      {pedindoTerceiro && (
        <Suspense fallback={null}>
          <SolicitarServicoDeTerceiro currentUser={currentUser} onClose={() => setPedindoTerceiro(false)} aoPedido={() => setPedindoTerceiro(false)} />
        </Suspense>
      )}

      {/* ════════ MODAL INICIAR ════════ */}
      {modalIniciar && (
        <JanelaVn nome="Iniciar demanda" tamanho="pequena" onFechar={() => setModalIniciar(null)} sub={modalIniciar.numero_opl || undefined}
          titulo={modalIniciar.sac_fase==='diagnostico' ? 'Iniciar diagnóstico SAC' : modalIniciar.sac_fase==='execucao' ? 'Iniciar reparo SAC' : `Iniciar — ${setor}`}
          rodape={<><Botao variante="primario" onClick={confirmarIniciar}>Iniciar</Botao><Botao onClick={()=>setModalIniciar(null)}>Cancelar</Botao></>}>
          <div className="acn-form-cheio acn-set-form">
            {modalIniciar.sac_os_id && sacOrdensMap[modalIniciar.sac_os_id] && (
              <LinhaVn nome={<><strong>OS:</strong> {sacOrdensMap[modalIniciar.sac_os_id].numero_os}</>}>
                {modalIniciar.sac_fase==='execucao'?<span className="acn-txt-ok"><Icone path={mdiCheckCircleOutline} size={13} /> Aprovado — KPI execução inicia agora</span>:<span className="acn-txt-info">KPI orçamento em andamento</span>}
              </LinhaVn>
            )}
            <div><strong>Demanda:</strong> {descricaoLimpa(modalIniciar)}</div>
            <div className="form-group">
              <label className="acn-label">Responsável pela Execução *</label>
              <ColaboradorSelect departamentos={departamentosDoSetor(setor)}
                value={responsavelIniciar} onChange={setResponsavelIniciar}
                placeholder="Selecione o responsável"
                className="acn-input"
                autoFocus onKeyDown={e=>e.key==='Enter'&&confirmarIniciar()} />
            </div>
          </div>
        </JanelaVn>
      )}

      {/* ════════ MODAL OBSERVAÇÃO / LOG ════════ */}
      {modalObs && (
        <JanelaVn titulo="Observações / Log" nome="Observações e log" tamanho="media" onFechar={() => setModalObs(null)} sub={[modalObs.numero_opl, descricaoLimpa(modalObs).slice(0, 90)].filter(Boolean).join(' · ')}
          rodape={<>{modalObs.status !== 'Concluido' && <Botao variante="primario" onClick={addObservacao}>Salvar observação</Botao>}<Botao onClick={()=>setModalObs(null)}>Fechar</Botao></>}>
          <div className="acn-form-cheio acn-set-form">
            {modalObs.status !== 'Concluido' && (
              <div className="form-group">
                <label className="acn-label" htmlFor="set-obs">Nova Observação {modalObs.sac_os_id?'(vai para o corpo da OS)':''}</label>
                <textarea id="set-obs" className="acn-input" rows={3}
                  value={obsTexto} onChange={e=>setObsTexto(e.target.value)} />
              </div>
            )}
            {(modalObs.logs_demanda||[]).length>0 ? <LogsDaDemanda d={modalObs} /> : modalObs.status === 'Concluido' && <div className="acn-ajuda">Nenhum registro.</div>}
          </div>
        </JanelaVn>
      )}

      {/* ════════ MODAL VER DESCRIÇÃO COMPLETA ════════ */}
      {modalVer && (
        <JanelaVn titulo={`Resumo — ${modalVer.numero_demanda || modalVer.numero_opl || 'Demanda'}`} nome="Resumo da demanda" tamanho="media" onFechar={() => setModalVer(null)}
          rodape={<Botao onClick={()=>setModalVer(null)}>Fechar</Botao>}>
          <LinhasDaDemanda d={modalVer} />
          <TextosDaDemanda d={modalVer} />
        </JanelaVn>
      )}

      {/* ════════ MODAL CONCLUIR COMPRA ════════ */}
      {modalConcluirCompra && (
        <JanelaVn titulo="Concluir compra" nome="Concluir compra" tamanho="pequena" onFechar={() => setModalConcluirCompra(null)}
          rodape={<><Botao onClick={()=>setModalConcluirCompra(null)}>Cancelar</Botao><Botao variante="primario" icone={mdiCheckCircleOutline} onClick={confirmarConcluirCompra}>Confirmar Conclusão</Botao></>}>
          <div className="acn-form-cheio acn-set-form">
            <div className="acn-ajuda">
              {modalConcluirCompra.descricao?.substring(0,80)}{modalConcluirCompra.descricao?.length>80?'...':''}
            </div>
            {erroCentros && (
              <Faixa tom="erro">Não foi possível ler os centros de custo ({erroCentros}). Sem eles não dá para concluir a compra; feche e abra de novo.</Faixa>
            )}

            {canVerValorCompra && (
              <div className="form-group">
                <label className="acn-label" htmlFor="cc-valor"><Icone path={mdiCashMultiple} size={13} /> Valor total da compra (R$)</label>
                <CampoMoeda id="cc-valor" className="acn-input"
                  value={compraForm.valor}
                  onChange={reais =>setCompraForm(f=>({...f,valor:reais}))}
                  placeholder="Ex: 1500,00" />
              </div>
            )}

            <div className="form-group">
              <label className="acn-label" htmlFor="cc-prazo"><Icone path={mdiCalendarOutline} size={13} /> Previsão de recebimento *</label>
              <input id="cc-prazo" className="acn-input" type="date"
                value={compraForm.prazo}
                onChange={e=>setCompraForm(f=>({...f,prazo:e.target.value}))} />
            </div>

            <div className="form-group">
              <label className="acn-label" htmlFor="cc-centro"><Icone path={mdiTagOutline} size={13} /> Centro de Custo *</label>
              <select id="cc-centro" className="acn-input"
                value={compraForm.centro_custo_id||''}
                onChange={e=>setCompraForm(f=>({...f,centro_custo_id:e.target.value}))}>
                <option value="">— Selecionar —</option>
                {/* Etapa 15a (05/10/2026): só agrupa / fora da vigência não é oferecido (o que já está gravado continua visível) */}
                {centrosParaApontar(centrosCusto, compraForm.centro_custo_id || null).map(c => (
                  <option key={c.id} value={c.id} disabled={c.bloqueado}>{'　'.repeat(c.nivel)}{c.nivel>0?'└ ':''}{c.codigo} — {c.nome}{c.bloqueado ? ` (${motivoBloqueio(c)})` : ''}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="acn-label" htmlFor="cc-op"><Icone path={mdiLinkVariant} size={13} /> Vincular a uma OP/OS (opcional)</label>
              <input id="cc-op" className="acn-input"
                placeholder="Buscar por número da OP..."
                value={opBuscaCompra} onChange={e=>buscarOpCompra(e.target.value)} />
              {opResultadosCompra.length > 0 && (
                <div className="acn-sugestao-lista acn-set-sugestoes">
                  {opResultadosCompra.map(o => (
                    <div key={o.id} className="acn-sugestao-item" onClick={()=>{setCompraForm(f=>({...f,numero_opl:o.opl}));setOpBuscaCompra(o.opl);setOpResultadosCompra([]);}}>
                      <strong>{o.opl}</strong> — {o.cliente_nome||'—'}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {modalConcluirCompra.tipo_solicitacao === 'cotacao' && (
              <div className="acn-quadro">
                <div className="acn-label"><Icone path={mdiPaperclip} size={13} /> Anexar cotação (PDF, imagem, planilha)</div>
                <div className="acn-selos">
                  <GrupoDeArquivos zip="Cotacao">
                  {anexosCotacao.map((a,i) => (
                    <LinkDeArquivo nome={a.nome} key={i} valor={a.url} className="acn-tag">
                      <Icone path={mdiPaperclip} size={12} /> {a.nome}
                    </LinkDeArquivo>
                  ))}
                  </GrupoDeArquivos>
                </div>
                {anexosCotacao.map((a,i) => (
                  <input key={'d'+i} className="acn-input" aria-label={'Descrição de ' + a.nome} placeholder={'Descrição de "' + a.nome + '" (opcional) — o que é este arquivo?'}
                    value={a.descricao || ''} onChange={e => setAnexosCotacao(prev => prev.map((x, j) => j === i ? { ...x, descricao: e.target.value } : x))} />
                ))}
                <input type="file" id="anexo-cotacao-input" hidden
                  onChange={e=>{const f=e.target.files?.[0]; if(f) uploadAnexoCotacao(f, modalConcluirCompra.id); e.target.value='';}} />
                <Botao pequeno icone={mdiPaperclip} disabled={enviandoAnexo}
                  onClick={()=>document.getElementById('anexo-cotacao-input')?.click()}>
                  {enviandoAnexo ? 'Enviando...' : 'Anexar Arquivo'}
                </Botao>
                <div className="acn-ajuda">
                  O solicitante será avisado automaticamente ao confirmar, com o valor cotado.
                </div>
              </div>
            )}
          </div>
        </JanelaVn>
      )}

      {/* ════════ MODAL FINALIZAR ORÇAMENTO (Lab SAC) ════════ */}
      {modalFinalizarOrc && (
        <JanelaVn titulo={`Finalizar orçamento — ${sacOrdensMap[modalFinalizarOrc.sac_os_id]?.numero_os}`} nome="Finalizar orçamento" tamanho="pequena" onFechar={() => setModalFinalizarOrc(null)}
          rodape={<><Botao variante="primario" onClick={finalizarOrcamento}>Finalizar e enviar ao SAC</Botao><Botao onClick={()=>setModalFinalizarOrc(null)}>Cancelar</Botao></>}>
          <div className="acn-form-cheio acn-set-form">
            <Faixa tom="info">
              Este orçamento será enviado ao SAC para aprovação do cliente. O KPI de elaboração será calculado agora.
            </Faixa>
            <div className="form-group">
              <label className="acn-label" htmlFor="orc-laudo">Laudo / Observações do Diagnóstico</label>
              <textarea id="orc-laudo" className="acn-input" rows={3}
                placeholder="Descreva o diagnóstico, componentes a substituir, procedimentos..."
                value={finalizarOrcForm.observacoes} onChange={e=>setFinalizarOrcForm(f=>({...f,observacoes:e.target.value}))} />
            </div>
            <div className="form-group">
              <label className="acn-label" htmlFor="orc-valor">Valor do Orçamento (R$) *</label>
              <CampoMoeda id="orc-valor" className="acn-input" placeholder="Ex: 1.500,00"
                value={finalizarOrcForm.valor} onChange={reais =>setFinalizarOrcForm(f=>({...f,valor:reais}))} />
            </div>
            <div className="form-group">
              <label className="acn-label" htmlFor="orc-cond">Condições de Pagamento</label>
              <input id="orc-cond" className="acn-input" placeholder="Ex: À vista ou 50%+50%"
                value={finalizarOrcForm.condicoes} onChange={e=>setFinalizarOrcForm(f=>({...f,condicoes:e.target.value}))} />
            </div>
          </div>
        </JanelaVn>
      )}
    </>
  );
  if (layoutUnico) return conteudo;
  if (!telaEndereco) return <div className="acn-setor">{conteudo}</div>;
  return <TelaVn rola className="acn-setor" abas={<AbasVn ativa={abaAtiva} onChange={setAbaAtiva} itens={abas} />}>{conteudo}</TelaVn>;
}
