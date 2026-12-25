// Agendamentos de manutenção da Adaptação: as OPs que esperam data, o calendário do mês e a lista (saiu da ProducaoTab.tsx em 25/12/2026, com o visual novo; o que lê e grava é o mesmo).
import { bancoProducao as supabase } from './banco';
import { gravarSeAindaEstiver } from './PcpSeguroDados';
import { escDados } from './EscaparHtml';
import React, { useState, useEffect, useRef } from 'react';
import { LinkOpl } from './AcnTabShared';
import { JanelaVn } from './VisualNovoJanela';
import { confirmar } from './Feedback';
import { ParticipantesPicker, novosParticipantes, notificarParticipantes, type Participante } from './Participantes';
import Icone from './Icone';
import { Chips, Botao, Faixa, Selo } from './Interface';
import type { UsuarioLogado } from './UsuarioLogado';
import { mdiCalendarMonthOutline, mdiCheck, mdiCalendarOutline, mdiAlertOutline, mdiWrench, mdiWeatherSunny, mdiWeatherSunsetDown, mdiBellOutline, mdiChevronLeft, mdiChevronRight, mdiFormatListBulleted, mdiPrinterOutline, mdiPackageVariantClosed } from '@mdi/js';
import { comoBotao } from './VisualNovoPaineis';
import type { Opl } from './OpTipo';
import type { OrdemServico, AgendamentoManutencao } from './ProducaoTipos';
import { STATUSES_VEICULAR_ATIVAS, semDado } from './ProducaoSacVeicular';

// A entrada do calendário de manutenção: um agendamento de OP ou uma OS veicular provisionada (a OS não tem os campos do agendamento)
type EntradaDoCalendario = Partial<AgendamentoManutencao> & { id: string; _tipo: string; _data: string | null; _periodo: string | null; _label: string | null; status?: string | null };

export function CalendarioManutencao({ currentUser }: { currentUser: UsuarioLogado }) {
  const hoje = new Date();
  const [mes, setMes] = useState(hoje.getMonth());
  const [ano, setAno] = useState(hoje.getFullYear());
  const [agendamentos, setAgendamentos] = useState<AgendamentoManutencao[]>([]);
  const [aguardando, setAguardando] = useState<Opl[]>([]);
  const [modalAgendar, setModalAgendar] = useState<Opl | null>(null);
  const [formAg, setFormAg] = useState<{ data: string; periodo: string; obs: string; participantes: Participante[] }>({ data:'', periodo:'Manhã', obs:'', participantes: [] });   // participantes: pedido do usuário em 07/10/2026
  const [salvando, setSalvando] = useState(false);
  const [vistaLista, setVistaLista] = useState(false);
  const [sacOrdens, setSacOrdens]   = useState<Pick<OrdemServico, 'id' | 'numero_os' | 'cliente_nome' | 'veiculo_modelo' | 'numero_serie' | 'data_provisionamento' | 'periodo_provisionamento' | 'status'>[]>([]);

  // Etapa 7.56 (06/10/2026): leitura que falha não pode parecer "Nenhum agendamento" nem sumir com o painel de OPs aguardando
  // (a lista que já estava na tela fica); e um clique duplo em agendar/cancelar gravava duas vezes — uma ação por tipo (e agendamento).
  const [erroLeitura, setErroLeitura] = useState('');
  const emAcao = useRef(new Set<string>());
  const umaVez = <A extends unknown[], R>(chave: string, fn: (...a: A) => Promise<R>) => async (...args: A): Promise<R | undefined> => {
    if (emAcao.current.has(chave)) return;
    emAcao.current.add(chave);
    try { return await fn(...args); } finally { emAcao.current.delete(chave); }
  };

  const load = async () => {
    const [agRes, aguRes, sacRes] = await Promise.all([
      supabase.from('agendamentos_manutencao').select('*').order('data_agendamento', { ascending: true }),
      supabase.from('oples').select('id,opl,chassi,cliente_nome,modelo,data_prevista_entrega,fluxo_entrega,quantidade,tipo_projeto')
        .in('status_geral', ['Aguardando Agendamento Manutenção','Manutenção Agendada'])
        .order('data_entrada', { ascending: false }),
      supabase.from('sac_ordens_servico').select('id,numero_os,cliente_nome,veiculo_modelo,numero_serie,data_provisionamento,periodo_provisionamento,status')
        .eq('is_manutencao_veicular', true)
        .in('status', STATUSES_VEICULAR_ATIVAS)
        .or('quem_executa.is.null,quem_executa.neq.terceiro')   // 11/12/2026: a OS feita por terceiro no cliente não ocupa a agenda da Adaptação
        .not('data_provisionamento', 'is', null),
    ]);
    const erroLer = agRes.error || aguRes.error || sacRes.error;
    setErroLeitura(erroLer ? erroLer.message : '');
    if (!agRes.error) setAgendamentos(agRes.data || []);
    if (!aguRes.error) setAguardando(aguRes.data || []);
    if (sacRes.error) console.error('Erro ao carregar OS veicular no calendário:', sacRes.error);
    else setSacOrdens(sacRes.data || []);
  };
  useEffect(() => { load(); }, []);

  const confirmarAgendamento = umaVez('agendar', async () => {
    if (!formAg.data) { alert('Selecione uma data.'); return; }
    setSalvando(true);
    const opl = modalAgendar!;
    const { data: criado, error: errAg } = await supabase.from('agendamentos_manutencao').insert([{
      opl_id: opl.id, numero_opl: opl.opl, chassi: opl.chassi,
      cliente_nome: opl.cliente_nome, modelo: opl.modelo,
      data_agendamento: formAg.data, periodo: formAg.periodo,
      observacoes: formAg.obs, agendado_por: currentUser?.nome, participantes: formAg.participantes || [],
    }]).select('id');
    if (errAg) { alert('Erro ao agendar: ' + errAg.message); setSalvando(false); return; }
    const { error: errOpl } = await supabase.from('oples').update({
      status_geral: 'Manutenção Agendada',
      data_agendamento_manutencao: formAg.data,
      periodo_agendamento: formAg.periodo,
    }).eq('id', opl.id);
    if (errOpl) {
      // 7.56: o agendamento já estava gravado e a OP seguia "Aguardando agendamento" — desfaz o agendamento para tentar de novo sem duplicar.
      const idAg = criado?.[0]?.id;
      let desfez = false;
      if (idAg) { const { error: errDes } = await supabase.from('agendamentos_manutencao').delete().eq('id', idAg); desfez = !errDes; }
      alert(`Não foi possível agendar a OP ${opl.opl}: ${errOpl.message}` + (desfez ? '' : '\n\nO agendamento chegou a ser gravado e não pôde ser desfeito: confira o calendário e cancele-o se aparecer.'));
      setSalvando(false);
      load();
      return;
    }
    const { error: errLog } = await supabase.from('logs_movimentacao_opl').insert([{
      opl_id: opl.id, numero_opl: opl.opl, setor: 'Producao',
      evento: `Manutenção agendada para ${new Date(formAg.data+'T00:00:00').toLocaleDateString('pt-BR')} (${formAg.periodo})`,
      status_anterior: 'Aguardando Agendamento Manutenção', status_novo: 'Manutenção Agendada',
      usuario_nome: currentUser?.nome, data_hora: new Date().toISOString(),
    }]);
    if (errLog) alert('A manutenção foi agendada, mas o histórico de movimentação não foi gravado: ' + errLog.message);
    const falhasAviso = await notificarParticipantes({ novos: novosParticipantes([], formAg.participantes || []), autor: currentUser, contexto: 'agendamento_manutencao', contextoId: String(criado?.[0]?.id || ''),
      descricao: 'Manutenção agendada: OP ' + opl.opl, abaDestino: 'calendario', trecho: 'Você foi adicionado ao agendamento da manutenção da OP ' + opl.opl + ' em ' + new Date(formAg.data + 'T00:00:00').toLocaleDateString('pt-BR') + ' (' + formAg.periodo + ')' });
    if (falhasAviso.length) alert('O agendamento foi gravado, mas não foi possível avisar: ' + falhasAviso.join('; '));
    setModalAgendar(null); setFormAg({ data:'', periodo:'Manhã', obs:'', participantes: [] }); setSalvando(false);
    load();
  });

  const cancelarAgendamento = (ag: AgendamentoManutencao) => umaVez('cancelar-' + ag.id, async () => {
    if (!await confirmar(`Cancelar agendamento de ${ag.numero_opl}?`)) return;
    const { error: errDel } = await supabase.from('agendamentos_manutencao').delete().eq('id', ag.id);
    if (errDel) { alert(`Não foi possível cancelar o agendamento de ${ag.numero_opl}: ${errDel.message}`); return; }   // 7.56
    // 23/12/2026: cancelar um agendamento antigo não pode puxar de volta uma OP que já seguiu (em produção, faturada, entregue)
    const volta = await gravarSeAindaEstiver({ id: String(ag.opl_id) }, 'status_geral', 'Manutenção Agendada', { status_geral: 'Aguardando Agendamento Manutenção' });
    if (volta.resultado === 'erro') alert(`O agendamento foi cancelado, mas não foi possível devolver a OP ${ag.numero_opl} para "Aguardando agendamento": ${volta.erro}`);
    else if (volta.resultado === 'mudou') alert(`O agendamento foi cancelado. A OP ${ag.numero_opl} já está em outra etapa e continua onde está.`);
    load();
  })();

  // ── Calendário ──
  const primeiroDia = new Date(ano, mes, 1).getDay(); // 0=Dom
  const diasNoMes   = new Date(ano, mes+1, 0).getDate();
  const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  const DIAS  = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];

  const allEntries: EntradaDoCalendario[] = [
    ...agendamentos.map(ag => ({ ...ag, _tipo: 'opl', _data: ag.data_agendamento, _periodo: ag.periodo, _label: ag.numero_opl })),
    ...sacOrdens.map(os => ({ id: os.id, _tipo: 'sac', _data: os.data_provisionamento, _periodo: os.periodo_provisionamento||'Manhã', _label: os.numero_os, numero_opl: os.numero_os, chassi: os.numero_serie||'—', cliente_nome: os.cliente_nome, modelo: os.veiculo_modelo, status: os.status })),
  ];

  const agDoMes = allEntries.filter(ag => {
    if (!ag._data) return false;
    const dt = new Date(ag._data+'T00:00:00');
    return dt.getMonth()===mes && dt.getFullYear()===ano;
  });

  const agPorDia = (d: number) => agDoMes.filter(ag => new Date(ag._data+'T00:00:00').getDate()===d);

  const imprimirLista = () => {
    const rows = escDados(agendamentos).map(ag => `<tr>
      <td>${new Date(ag.data_agendamento+'T00:00:00').toLocaleDateString('pt-BR')}</td>
      <td>${ag.periodo}</td>
      <td><strong>${ag.numero_opl||'—'}</strong></td>
      <td>${ag.chassi||'—'}</td>
      <td>${ag.cliente_nome||'—'}</td>
      <td>${ag.modelo||'—'}</td>
      <td>${ag.observacoes||'—'}</td>
      <td>${ag.agendado_por||'—'}</td>
    </tr>`).join('');
    const html = `<html><head><title>Agendamentos Manutenção</title>
    <style>body{font-family:Arial,sans-serif;font-size:11px;padding:24px}h2{color:#1a3a52;border-bottom:2px solid #1a3a52;padding-bottom:6px}
    table{width:100%;border-collapse:collapse}th{background:#1a3a52;color:#fff;padding:6px 8px;text-align:left;font-size:10px}
    td{padding:6px 8px;border-bottom:1px solid #e2e8f0;font-size:10px}.footer{margin-top:20px;font-size:9px;color:#9ca3af}
    @media print{button{display:none}}</style></head>
    <body><h2>Agendamentos de Manutenção</h2>
    <table><thead><tr><th>Data</th><th>Período</th><th>OP</th><th>Chassi</th><th>Cliente</th><th>Modelo</th><th>Obs.</th><th>Agendado por</th></tr></thead>
    <tbody>${rows}</tbody></table>
    <div class="footer">Impresso em ${new Date().toLocaleString('pt-BR')}</div>
    <script>window.onload=()=>window.print();</script></body></html>`;
    const w = window.open('','_blank','width=1000,height=700');
    if (w) { w.document.write(html); w.document.close(); }
  };

  const aguardandoNovos = aguardando.filter(o=>o.status_geral==='Aguardando Agendamento Manutenção'||!o.status_geral?.includes('Agendada'));

  return (
    <div>
      {erroLeitura && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={() => load()}>Tentar de novo</Botao>}>
          Não foi possível ler os agendamentos ({erroLeitura}). Isso não quer dizer que não haja agendamento nem OP aguardando{(agendamentos.length || aguardando.length) ? '; o que está na tela é da última leitura que deu certo' : ''}.
        </Faixa>
      )}
      {/* PAINEL: OPLs aguardando agendamento */}
      {aguardandoNovos.length > 0 && (
        <div className="acn-quadro tom-atencao">
          <div className="acn-quadro-titulo acn-prod-ic">
            <Icone path={mdiBellOutline} size={14} /> {aguardandoNovos.length} OP(s) de Manutenção aguardando agendamento
          </div>
          <div className="acn-prod-ag-lista">
            {aguardandoNovos.map(o=>(
              <div key={o.id} className="acn-prod-ag-item">
                <div className="acn-prod-ag-info">
                  <LinkOpl opl={o} currentUser={currentUser} />
                  <span className="acn-fraco">·</span>
                  {o.cliente_nome||'—'}
                  <span className="acn-fraco">·</span>
                  {semDado(o.modelo) ? <span className="acn-txt-erro acn-prod-ic"><Icone path={mdiAlertOutline} size={12} /> sem modelo</span> : o.modelo}
                  <span className="acn-fraco">·</span>
                  {semDado(o.chassi) ? <span className="acn-txt-erro acn-prod-ic"><Icone path={mdiAlertOutline} size={12} /> sem chassi</span> : <span className="acn-prod-ic"><Icone path={mdiWrench} size={12} /> {o.chassi}</span>}
                </div>
                <Botao variante="primario" icone={mdiCalendarOutline}
                  onClick={()=>{ setModalAgendar(o); setFormAg({ data:'', periodo:'Manhã', obs:'', participantes: [] }); }}>Agendar</Botao>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CALENDÁRIO */}
      <div className="sec-card">
        {/* Cabeçalho calendário */}
        <div className="sec-hdr">
          <div className="acn-prod-cal-nav">
            <Botao pequeno variante="discreto" icone={mdiChevronLeft} aria-label="Mês anterior" onClick={()=>{ if(mes===0){setMes(11);setAno(a=>a-1);}else setMes(m=>m-1); }} />
            <strong>{MESES[mes]} {ano}</strong>
            <Botao pequeno variante="discreto" icone={mdiChevronRight} aria-label="Mês seguinte" onClick={()=>{ if(mes===11){setMes(0);setAno(a=>a+1);}else setMes(m=>m+1); }} />
          </div>
          <div className="acn-acoes-linha">
            <Botao pequeno icone={vistaLista ? mdiCalendarMonthOutline : mdiFormatListBulleted} onClick={()=>setVistaLista(!vistaLista)}>
              {vistaLista?'Calendário':'Lista'}
            </Botao>
            <Botao pequeno icone={mdiPrinterOutline} onClick={imprimirLista}>Imprimir</Botao>
          </div>
        </div>

        {!vistaLista ? (
          /* VISTA CALENDÁRIO */
          <div className="sec-body">
            {/* Dias da semana */}
            <div className="acn-prod-cal-grade acn-prod-cal-semana">
              {DIAS.map(d=>(
                <div key={d}>{d}</div>
              ))}
            </div>
            {/* Grid de dias */}
            <div className="acn-prod-cal-grade">
              {/* células vazias antes do primeiro dia */}
              {Array.from({length:primeiroDia}).map((_,i)=>(
                <div key={'e'+i} className="acn-prod-cal-vazio"></div>
              ))}
              {/* dias do mês */}
              {Array.from({length:diasNoMes},(_,i)=>i+1).map(d=>{
                const ags = agPorDia(d);
                const isHoje = d===hoje.getDate()&&mes===hoje.getMonth()&&ano===hoje.getFullYear();
                return (
                  <div key={d} className={'acn-prod-cal-dia' + (isHoje ? ' hoje' : '')}>
                    <div className="acn-prod-cal-num">{d}</div>
                    {ags.map((ag,i)=>{
                      const isSac = ag._tipo==='sac';
                      const manha = ag._periodo==='Manhã';
                      return (
                        <div key={ag.id+(ag._tipo||'')} title={ag._label+' · '+ag.chassi+' · '+ag.cliente_nome+(isSac?' [SAC '+ag.status+']':'')}
                          className={'acn-prod-cal-chip' + (isSac ? '' : ' clicavel')}
                          data-acn-familia={isSac ? (manha ? 'ok' : 'marca') : (manha ? 'info' : 'atencao')}
                          {...(isSac ? {} : comoBotao(() => cancelarAgendamento(ag as AgendamentoManutencao)))}>
                          <Icone path={isSac ? mdiWrench : mdiPackageVariantClosed} size={11} /> {ag._label}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            <div className="acn-prod-cal-legenda acn-ajuda">
              <span className="acn-prod-cal-chip" data-acn-familia="info"><Icone path={mdiPackageVariantClosed} size={11} /> OP Manhã</span>
              <span className="acn-prod-cal-chip" data-acn-familia="atencao"><Icone path={mdiPackageVariantClosed} size={11} /> OP Tarde</span>
              <span className="acn-prod-cal-chip" data-acn-familia="ok"><Icone path={mdiWrench} size={11} /> SAC Manhã</span>
              <span className="acn-prod-cal-chip" data-acn-familia="marca"><Icone path={mdiWrench} size={11} /> SAC Tarde</span>
              <span className="acn-prod-cal-dica">Clique no agendamento OP para cancelar</span>
            </div>
          </div>
        ) : (
          /* VISTA LISTA */
          <div className="sec-body acn-rolagem acn-prod-tabela">
            {agendamentos.length===0 ? <div className="acn-empty">Nenhum agendamento.</div> : (
              <table className="acn-tabela acn-densa">
                <thead><tr>
                  <th>Data</th>
                  <th>Período</th>
                  <th>OP</th>
                  <th>Chassi</th>
                  <th>Cliente</th>
                  <th>Obs.</th>
                  <th>Ações</th>
                </tr></thead>
                <tbody>{agendamentos.map(ag=>(
                  <tr key={ag.id}>
                    <td className="acn-num"><strong>{new Date(ag.data_agendamento+'T00:00:00').toLocaleDateString('pt-BR')}</strong></td>
                    <td>
                      <Selo familia={ag.periodo==='Manhã'?'info':'atencao'} ponto={false}>
                        <Icone path={ag.periodo==='Manhã'?mdiWeatherSunny:mdiWeatherSunsetDown} size={12} /> {ag.periodo}
                      </Selo>
                    </td>
                    <td><strong className="acn-forte acn-prod-os-num">{ag.numero_opl}</strong></td>
                    <td>{ag.chassi||'—'}</td>
                    <td>{ag.cliente_nome||'—'}</td>
                    <td className="acn-fraco">{ag.observacoes||'—'}</td>
                    <td>
                      <Botao pequeno variante="perigo-sec" onClick={()=>cancelarAgendamento(ag)}>Cancelar</Botao>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {/* MODAL AGENDAR */}
      {modalAgendar && (
        <JanelaVn nome="Agendar manutenção" tamanho="pequena" titulo={<>Agendar Manutenção</>} onFechar={() => setModalAgendar(null)}
          rodape={<>
          <Botao variante="primario" icone={mdiCheck} onClick={confirmarAgendamento} disabled={salvando}>
            {salvando?'...':'Confirmar Agendamento'}
          </Botao>
          <Botao onClick={()=>setModalAgendar(null)}>Cancelar</Botao>
          </>}>
          <div className="acn-pcp-campos">
            <div className="acn-quadro tom-info">
              <div>
                <strong>{modalAgendar.opl}</strong> · {modalAgendar.chassi||'—'} · {modalAgendar.cliente_nome||'—'}
                {modalAgendar.modelo && <div className="acn-ajuda">{modalAgendar.modelo}</div>}
              </div>
            </div>
            <div>
              <label className="acn-label">Data de recebimento do carro *</label>
              <input type="date" className="acn-input"
                value={formAg.data} onChange={e=>setFormAg((f)=>({...f,data:e.target.value}))} />
            </div>
            <div>
              <label className="acn-label">Período</label>
              <Chips rotulo="Período" ativo={formAg.periodo} onChange={p=>setFormAg((f)=>({...f,periodo:p}))}
                itens={[{ id:'Manhã', rotulo:'Manhã', icone: mdiWeatherSunny }, { id:'Tarde', rotulo:'Tarde', icone: mdiWeatherSunsetDown }]} />
            </div>
            <div>
              <label className="acn-label">Observações</label>
              <textarea className="acn-input" rows={2}
                value={formAg.obs} onChange={e=>setFormAg((f)=>({...f,obs:e.target.value}))}
                placeholder="Defeitos relatados, histórico, etc." />
            </div>
            <ParticipantesPicker value={formAg.participantes || []} onChange={v => setFormAg((f) => ({ ...f, participantes: v }))} donoEmail={currentUser?.email} />
          </div>
        </JanelaVn>
      )}
    </div>
  );
}
