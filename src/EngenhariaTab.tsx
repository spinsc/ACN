import { bancoEngenharia as supabase } from './banco';
import { intervaloVisivel } from './IntervaloVisivel';
import React, { useState, useEffect } from 'react';
import { OplMovimentadas, DemandaFooter, DemandasSetorWidget } from './AcnTabShared';
import DemandaAvulsaPanel from './DemandaAvulsaPanel';
import AgendaWidget from './AgendaWidget';
import DesenvolvimentoPecasTab from './DesenvolvimentoPecasTab';
import ConfigEstruturaTela from './ConfigEstruturaTela';
import HorasTarefasTab from './HorasTarefasTab';
import EngenhariaQuadroTela from './EngenhariaQuadroTela';   // 11/12/2026: aba Quadro (tudo o que a Engenharia tem para fazer, pedido da Engenharia)
import { Faixa, Botao, Abas, Selo, Tag, type Familia } from './Interface';
import Icone from './Icone';
import { useAbaNoEndereco } from './AbaNoEndereco';
import { aoMudarEndereco, enderecoAtual } from './EnderecoDoNavegador';
import { registroDaTelaNoEndereco } from './Rotas';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './PcpTipos';
import {
  mdiRulerSquareCompass, mdiCogOutline, mdiPuzzleOutline, mdiTimerOutline, mdiWrenchOutline, mdiNoteTextOutline,
  mdiCarOutline, mdiAlertOutline, mdiViewColumnOutline,
} from '@mdi/js';

// 24/12/2026 (PLANO_PCP 7.4, com o OK do Matheus): saiu a fila antiga de OPs da Engenharia ("Em Espera / Em Análise / Devolvida para
// Engenharia" e as janelas "Liberar BOM"). Desde a Etapa 18e (13/10/2026) a OP nasce no PCP, que monta a lista de material; a Engenharia
// recebe pedidos de desenvolvimento. A aba Análise ficou com a agenda, as demandas e o acompanhamento das OS veiculares do SAC.
const semDado = (v: unknown) => !v || !String(v).trim();

export default function EngenhariaTab({ currentUser }: { currentUser: UsuarioLogado }) {
  // Etapa 18e (13/10/2026): a Engenharia só recebe pedidos de desenvolvimento, então a aba de abertura é a de Desenvolvimento
  // 26/11/2026 (Fase 4 do plano de endereços): a aba tem endereço (#/engenharia/estruturas…); Desenvolvimento é a padrão e fica sem nome na barra
  const [abaEng, setAbaEng] = useAbaNoEndereco({ tela: 'engenharia' });
  // Fase 6 (26/11/2026): a demanda do Desenvolvimento (`#/engenharia/projeto/<código>`) mora na aba Desenvolvimento e a tarefa da Engenharia (`#/engenharia/tarefa/<código>`) na aba Horas/Tarefas:
  // com a tela já aberta em outra aba, o endereço troca para a aba dona, que lê o endereço e abre a janela.
  useEffect(() => {
    const sincronizar = () => {
      const tipo = registroDaTelaNoEndereco(enderecoAtual(), 'engenharia')?.tipo;
      if (tipo === 'projeto') setAbaEng('desenvolvimento');
      else if (tipo === 'tarefa') setAbaEng('horas');
    };
    sincronizar();
    return aoMudarEndereco(sincronizar, { internas: true });
  }, []);
  // 26/11/2026: o ouvinte `engenharia:abrir-desenvolvimento` (busca do topo → aba Desenvolvimento com a busca preenchida) saiu: ninguém mais o disparava, porque a busca geral abre a demanda pelo endereço `#/engenharia/projeto/<código>`.
  // Menção de hora extra (painel de Menções) abre Horas/Tarefas › Horas extras. Usa o
  // global __acnDeepLink porque a aba pode montar depois do clique (mesmo padrão de Compras).
  const [horasAbaInicial, setHorasAbaInicial] = useState<string | undefined>(undefined);
  useEffect(() => {
    const tentarAbrir = () => {
      const pend = window.__acnDeepLink;
      // 12/11/2026: menção na área livre de uma demanda do Desenvolvimento — só garante a sub-aba; quem abre a demanda e limpa o pedido é a própria sub-aba
      if (pend?.contexto === 'desenvolvimento') { setAbaEng('desenvolvimento'); return; }
      // PCP D12: a Menção de "o PCP mudou a estrutura" abre Estruturas já no veículo (sem veículo na Menção, só a aba)
      if (pend?.contexto === 'estrutura') { window.__acnDeepLink = null; setEstruturaInicial(pend.contextoId ? { veiculo_id: pend.contextoId } : null); setAbaEng('estruturas'); return; }
      if (!pend || pend.contexto !== 'hora_extra') return;
      window.__acnDeepLink = null;
      setHorasAbaInicial('extras');
      setAbaEng('horas');
      window.dispatchEvent(new CustomEvent('engenharia:abrir-horas-extras'));
    };
    tentarAbrir();
    window.addEventListener('acn:abrir-registro', tentarAbrir);
    return () => window.removeEventListener('acn:abrir-registro', tentarAbrir);
  }, []);
  // Acompanhamento SAC Veicular
  const [osAcomp, setOsAcomp] = useState<Livre[]>([]);
  const [modalObsAcomp, setModalObsAcomp] = useState<Livre | null>(null);
  const [novaObsAcomp, setNovaObsAcomp] = useState('');

  // Etapa 18d (13/10/2026): a Engenharia passa a receber SOLICITAÇÕES DE DESENVOLVIMENTO do PCP. O contador na aba mostra quantas ainda estão abertas, e
  // "Cadastrar estrutura" (nas linhas do pedido) abre a aba Estruturas já no item e no veículo daquela linha.
  const [pedidosAbertos, setPedidosAbertos] = useState<number | null>(null);
  const lerPedidosAbertos = async () => {
    const { count, error } = await supabase.from('engenharia_desenvolvimento').select('id', { count: 'exact', head: true }).eq('origem', 'pcp').eq('concluida', false);
    if (!error && count != null) setPedidosAbertos(count);   // se a leitura falha, o contador some em vez de mostrar zero
  };
  const [estruturaInicial, setEstruturaInicial] = useState<Livre | null>(null);
  useEffect(() => {
    const handler = (e: CustomEvent) => { setEstruturaInicial(e.detail || null); setAbaEng('estruturas'); };
    window.addEventListener('engenharia:abrir-estruturas', handler as EventListener);
    return () => window.removeEventListener('engenharia:abrir-estruturas', handler as EventListener);
  }, []);
  useEffect(() => { fetchOsAcomp(); lerPedidosAbertos(); const t = intervaloVisivel(()=>{ fetchOsAcomp(); lerPedidosAbertos(); }, 60000); return () => clearInterval(t); }, []);

  // Etapa 7.51 (06/10/2026): leitura que falha não pode parecer "nenhuma OS em acompanhamento"
  const [erroOsAcomp, setErroOsAcomp] = useState('');
  const fetchOsAcomp = async () => {
    const { data, error } = await supabase.from('sac_ordens_servico').select('*')
      .eq('acompanhamento_engenharia', true)
      .not('status', 'in', '("Entregue","Reprovado")')
      .order('data_abertura', { ascending: false });
    if (error) { setErroOsAcomp(error.message); return; }
    setErroOsAcomp('');
    setOsAcomp(data || []);
  };

  const addObsAcompanhamento = async () => {
    if (!novaObsAcomp.trim()) return;
    const os = modalObsAcomp!;
    const { data: atual, error: erroLer } = await supabase.from('sac_ordens_servico').select('logs_acompanhamento_eng').eq('id', os.id).single();
    if (erroLer) { alert('Não foi possível salvar a observação: ' + erroLer.message); return; }
    const logs = Array.isArray(atual.logs_acompanhamento_eng) ? [...atual.logs_acompanhamento_eng] : [];
    logs.push({ texto: novaObsAcomp, usuario: currentUser?.nome || currentUser?.email, hora: new Date().toISOString() });
    const { error } = await supabase.from('sac_ordens_servico').update({ logs_acompanhamento_eng: logs }).eq('id', os.id);
    if (error) { alert('Não foi possível salvar a observação: ' + error.message); return; }   // 7.51: seguia como se tivesse salvo
    setNovaObsAcomp(''); setModalObsAcomp(null); fetchOsAcomp();
  };

  // Etapa 12e13 (06/10/2026): a tela inteira no molde do guia (abas, tabela, selos, botões, janelas). Nenhum campo, texto, consulta,
  // gravação ou regra foi mexido: só a aparência. A cor de cada situação vem da família do guia, não de hex escrito à mão.
  const FAMILIA_OS: Record<string, Familia> = {
    'Em Cotação': 'info', 'Aguardando Aprovação Cliente': 'atencao', 'Em Provisionamento': 'marca', 'Aguardando Aceite SAC': 'atencao',
    'Provisionada': 'ok', 'Verificação e Orçamento': 'marca', 'Em Manutenção': 'erro', 'Manutenção Concluída': 'ok',
  };
  const trocarAba = (id: string) => { if (id === 'horas') setHorasAbaInicial(undefined); if (id === 'estruturas') setEstruturaInicial(null); setAbaEng(id); };

  return (
    <div>
      {/* Análises pedidas à Engenharia ficam no botão "Análise" do topo (cada
          pessoa vê as do seu setor) — o quadro daqui saiu a pedido. */}
      {/* SELETOR DE SUB-ABAS */}
      <Abas className="acn-eng-abas" ativa={abaEng} onChange={trocarAba} itens={[
        { id: 'quadro', rotulo: 'Quadro', icone: mdiViewColumnOutline },
        { id: 'analise', rotulo: 'Análise', icone: mdiRulerSquareCompass },
        { id: 'desenvolvimento', rotulo: 'Desenvolvimento', icone: mdiCogOutline, contagem: pedidosAbertos! > 0 ? pedidosAbertos! : undefined },
        { id: 'estruturas', rotulo: 'Estruturas', icone: mdiPuzzleOutline },
        { id: 'horas', rotulo: 'Horas/Tarefas', icone: mdiTimerOutline },
      ]} />

      {abaEng === 'quadro' ? (
        <div className="acn-eng-sub">
          <EngenhariaQuadroTela currentUser={currentUser} />
        </div>
      ) : abaEng === 'desenvolvimento' ? (
        <div className="acn-eng-sub">
          <DesenvolvimentoPecasTab currentUser={currentUser} />
        </div>
      ) : abaEng === 'estruturas' ? (
        <div className="acn-eng-sub">
          <ConfigEstruturaTela currentUser={currentUser} itemInicial={estruturaInicial?.item_id} veiculoInicial={estruturaInicial?.veiculo_id} />
        </div>
      ) : abaEng === 'horas' ? (
        <div className="acn-eng-sub">
          <HorasTarefasTab currentUser={currentUser} abaInicial={horasAbaInicial} />
        </div>
      ) : <>
      {/* AGENDA */}
      <div className="acn-eng-topo">
        <AgendaWidget setor="engenharia" currentUser={currentUser} />
      </div>
      {erroOsAcomp && (
        <div className="acn-eng-topo">
          <Faixa tom="erro" acao={<Botao pequeno onClick={fetchOsAcomp}>Tentar de novo</Botao>}>
            Não foi possível ler o acompanhamento de OS veiculares ({erroOsAcomp}).
          </Faixa>
        </div>
      )}
      <DemandaAvulsaPanel currentUser={currentUser} setor="Engenharia" />

      {/* ── ACOMPANHAMENTO SAC VEICULAR ── */}
      {osAcomp.length > 0 && (
        <div className="sec-card">
          <div className="sec-hdr acn-eng-hdr-erro">
            <span className="acn-alm-titulo"><Icone path={mdiCarOutline} size={16} /> Acompanhamento de OS Veiculares ({osAcomp.length})</span>
            <span className="acn-ajuda">Somente observações — agendamento é exclusivo da Produção</span>
          </div>
          <div className="sec-body acn-rolagem">
            <table className="acn-tabela acn-densa">
              <thead><tr>
                <th>Nº OS</th><th>Cliente</th><th>Veículo</th><th>Tipo</th><th>Status</th><th>Abertura</th><th>Ação</th>
              </tr></thead>
              <tbody>
                {osAcomp.map(os => (
                  <tr key={os.id}>
                    <td><strong>{os.numero_os}</strong></td>
                    <td className="acn-texto-medio">{os.cliente_nome}</td>
                    <td className="acn-texto-medio">
                      <div>{semDado(os.modelo) ? <span className="acn-txt-erro"><Icone path={mdiAlertOutline} size={13} /> sem modelo</span> : os.modelo}</div>
                      <div className="acn-ajuda">{semDado(os.chassi) ? <span className="acn-txt-erro"><Icone path={mdiAlertOutline} size={13} /> sem chassi</span> : <><Icone path={mdiWrenchOutline} size={13} /> {os.chassi}</>}</div>
                    </td>
                    <td><Tag>{os.tipo_avaliacao||'—'}</Tag></td>
                    <td><Selo familia={FAMILIA_OS[os.status] || 'neutro'} ponto={false}>{os.status}</Selo></td>
                    <td>{os.data_abertura ? new Date(os.data_abertura).toLocaleDateString('pt-BR') : '—'}</td>
                    <td>
                      <Botao variante="primario" pequeno icone={mdiNoteTextOutline}
                        onClick={()=>{ setModalObsAcomp(os); setNovaObsAcomp(''); }}>
                        Obs.
                      </Botao>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: Observação de Acompanhamento */}
      {modalObsAcomp && (
        <div className="modal-overlay">
          <div className="modal-box acn-modal-cadastro acn-eng-jan" role="dialog" aria-label="Acompanhamento da OS">
            <div className="acn-modal-cab">
              <span className="modal-title"><Icone path={mdiNoteTextOutline} size={16} /> Acompanhamento — {modalObsAcomp.numero_os}</span>
            </div>
            <div className="acn-modal-corpo acn-form-cheio">
              <div className="acn-ajuda">
                Cliente: {modalObsAcomp.cliente_nome} · Status: <strong>{modalObsAcomp.status}</strong>
              </div>
              {Array.isArray(modalObsAcomp.logs_acompanhamento_eng) && modalObsAcomp.logs_acompanhamento_eng.length > 0 && (
                <div className="acn-quadro acn-eng-logs">
                  {modalObsAcomp.logs_acompanhamento_eng.map((l: Livre, i: number) => (
                    <div key={i} className="acn-eng-log">
                      <span className="acn-ajuda">{l.hora ? new Date(l.hora).toLocaleString('pt-BR') : ''} · {l.usuario||''}</span>
                      <div>{l.texto}</div>
                    </div>
                  ))}
                </div>
              )}
              <Faixa tom="atencao">
                Engenharia pode adicionar observações técnicas. Agendamento é exclusivo da Produção.
              </Faixa>
              <div className="form-group">
                <label className="acn-label" htmlFor="eng-obs-os">Nova Observação</label>
                <textarea id="eng-obs-os" className="acn-input" rows={3}
                  placeholder="Observação técnica, pontos de atenção..."
                  value={novaObsAcomp} onChange={e=>setNovaObsAcomp(e.target.value)} autoFocus />
              </div>
            </div>
            <div className="acn-modal-rodape acn-sac-rodape">
              <Botao variante="primario" onClick={addObsAcompanhamento}>SALVAR OBS.</Botao>
              <Botao onClick={()=>setModalObsAcomp(null)}>Fechar</Botao>
            </div>
          </div>
        </div>
      )}

      <DemandasSetorWidget setor="Engenharia" cor="#2563eb" currentUser={currentUser} />
      <OplMovimentadas setor="Engenharia" />
      <DemandaFooter setor="Engenharia" />

      </>}
    </div>
  );
}
