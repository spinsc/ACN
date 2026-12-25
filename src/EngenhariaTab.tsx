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
import { Faixa, Botao } from './Interface';
import { AbasVn, AcoesVn, DadosVn, ParteVn, SeloVn, TituloVn, VisaoVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { BlocoVn } from './VisualNovoBloco';
import { JanelaVn } from './VisualNovoJanela';
import type { TomVn } from './VisualNovoRegras';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import './engenharia.css';
import { useAbaNoEndereco } from './AbaNoEndereco';
import { aoMudarEndereco, enderecoAtual } from './EnderecoDoNavegador';
import { registroDaTelaNoEndereco } from './Rotas';
import type { UsuarioLogado } from './UsuarioLogado';
import type { OrdemSac } from './SacTipos';
import {
  mdiRulerSquareCompass, mdiCogOutline, mdiPuzzleOutline, mdiTimerOutline, mdiNoteTextOutline,
  mdiCarOutline, mdiViewColumnOutline,
} from '@mdi/js';

// 24/12/2026 (PLANO_PCP 7.4, com o OK do Matheus): saiu a fila antiga de OPs da Engenharia ("Em Espera / Em Análise / Devolvida para
// Engenharia" e as janelas "Liberar BOM"). Desde a Etapa 18e (13/10/2026) a OP nasce no PCP, que monta a lista de material; a Engenharia
// recebe pedidos de desenvolvimento. A aba Análise ficou com a agenda, as demandas e o acompanhamento das OS veiculares do SAC.
// 25/12/2026 (etapa 9 do visual novo): a moldura, o Quadro e a Análise. Desenvolvimento, Estruturas e Horas/Tarefas seguem no visual antigo até a fatia de cada uma (ABAS_ANTIGAS).
const semDado = (v: unknown) => !v || !String(v).trim();
const ABAS_ANTIGAS = ['desenvolvimento', 'estruturas', 'horas'];
type NotaDaOs = { texto?: string; usuario?: string; hora?: string };
type EstruturaPedida = { item_id?: string; veiculo_id?: string };
const TOM_DA_OS: Record<string, TomVn> = {
  'Em Cotação': 'info', 'Aguardando Aprovação Cliente': 'atencao', 'Em Provisionamento': 'info', 'Aguardando Aceite SAC': 'atencao',
  'Provisionada': 'bom', 'Verificação e Orçamento': 'info', 'Em Manutenção': 'atencao', 'Manutenção Concluída': 'bom',
};
const notasDaOs = (os: OrdemSac): NotaDaOs[] => Array.isArray(os.logs_acompanhamento_eng) ? os.logs_acompanhamento_eng : [];
const aberturaDaOs = (os: OrdemSac) => os.data_abertura ? new Date(os.data_abertura).toLocaleDateString('pt-BR') : '—';
const ModeloDaOs = ({ os }: { os: OrdemSac }) => semDado(os.modelo) ? <SeloVn tom="ruim">sem modelo</SeloVn> : <>{os.modelo}</>;
const ChassiDaOs = ({ os }: { os: OrdemSac }) => semDado(os.chassi) ? <SeloVn tom="ruim">sem chassi</SeloVn> : <>{os.chassi}</>;
const StatusDaOs = ({ os }: { os: OrdemSac }) => <SeloVn tom={TOM_DA_OS[os.status || ''] || 'neutro'}>{os.status}</SeloVn>;

function NotasDaOs({ os }: { os: OrdemSac }) {
  return <div className="acn-eng-notas">{notasDaOs(os).map((l, i) => <div key={i}><span>{l.hora ? new Date(l.hora).toLocaleString('pt-BR') : ''} · {l.usuario || ''}</span><p>{l.texto}</p></div>)}</div>;
}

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
  const [osAcomp, setOsAcomp] = useState<OrdemSac[]>([]);
  const [modalObsAcomp, setModalObsAcomp] = useState<OrdemSac | null>(null);
  const [verOs, setVerOs] = useFiltroNoEndereco({ tela: 'engenharia', aba: 'analise', chave: 'ver', padrao: 'lista', validar: v => v === 'lista' || v === 'tabela' });
  const [osEscolhida, setOsEscolhida] = useState<string | null>(null);
  const [novaObsAcomp, setNovaObsAcomp] = useState('');

  // Etapa 18d (13/10/2026): a Engenharia passa a receber SOLICITAÇÕES DE DESENVOLVIMENTO do PCP. O contador na aba mostra quantas ainda estão abertas, e
  // "Cadastrar estrutura" (nas linhas do pedido) abre a aba Estruturas já no item e no veículo daquela linha.
  const [pedidosAbertos, setPedidosAbertos] = useState<number | null>(null);
  const lerPedidosAbertos = async () => {
    const { count, error } = await supabase.from('engenharia_desenvolvimento').select('id', { count: 'exact', head: true }).eq('origem', 'pcp').eq('concluida', false);
    if (!error && count != null) setPedidosAbertos(count);   // se a leitura falha, o contador some em vez de mostrar zero
  };
  const [estruturaInicial, setEstruturaInicial] = useState<EstruturaPedida | null>(null);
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

  const trocarAba = (id: string) => { if (id === 'horas') setHorasAbaInicial(undefined); if (id === 'estruturas') setEstruturaInicial(null); setAbaEng(id); };

  const botaoObs = (os: OrdemSac, inteiro: boolean) => (
    <Botao variante="primario" pequeno={!inteiro} icone={mdiNoteTextOutline} onClick={() => { setModalObsAcomp(os); setNovaObsAcomp(''); }}>{inteiro ? 'Escrever observação' : 'Obs.'}</Botao>
  );
  const antiga = ABAS_ANTIGAS.includes(abaEng);

  return (
    <div className={'acn-vn-tela acn-eng' + (abaEng === 'quadro' ? '' : ' acn-vn-rola') + (antiga ? '' : ' acn-vn')} data-aba={abaEng}>
      {/* Análises pedidas à Engenharia ficam no botão "Análise" do topo (cada
          pessoa vê as do seu setor) — o quadro daqui saiu a pedido. */}
      <div className={antiga ? 'acn-vn' : undefined}>
        <AbasVn className="acn-eng-abas-vn" ativa={abaEng} onChange={trocarAba} itens={[
          { id: 'quadro', rotulo: 'Quadro', icone: mdiViewColumnOutline },
          { id: 'analise', rotulo: 'Análise', icone: mdiRulerSquareCompass },
          { id: 'desenvolvimento', rotulo: 'Desenvolvimento', icone: mdiCogOutline, contagem: pedidosAbertos! > 0 ? pedidosAbertos! : undefined },
          { id: 'estruturas', rotulo: 'Estruturas', icone: mdiPuzzleOutline },
          { id: 'horas', rotulo: 'Horas/Tarefas', icone: mdiTimerOutline },
        ]} />
      </div>
      <div className="acn-vn-conteudo">
      {abaEng === 'quadro' ? <EngenhariaQuadroTela currentUser={currentUser} />
      : abaEng === 'desenvolvimento' ? <DesenvolvimentoPecasTab currentUser={currentUser} />
      : abaEng === 'estruturas' ? <ConfigEstruturaTela currentUser={currentUser} itemInicial={estruturaInicial?.item_id} veiculoInicial={estruturaInicial?.veiculo_id} />
      : abaEng === 'horas' ? <HorasTarefasTab currentUser={currentUser} abaInicial={horasAbaInicial} />
      : <>
        <AgendaWidget setor="engenharia" currentUser={currentUser} />
        {erroOsAcomp && (
          <Faixa tom="erro" acao={<Botao pequeno onClick={fetchOsAcomp}>Tentar de novo</Botao>}>
            Não foi possível ler o acompanhamento de OS veiculares ({erroOsAcomp}).
          </Faixa>
        )}
        <DemandaAvulsaPanel currentUser={currentUser} setor="Engenharia" />

        {/* ── ACOMPANHAMENTO SAC VEICULAR ── */}
        {osAcomp.length > 0 && (
          <BlocoVn teste="os-veiculares" icone={mdiCarOutline} titulo={<>Acompanhamento de OS Veiculares ({osAcomp.length})</>}
            extra={<VisaoVn ativo={verOs} onChange={setVerOs} itens={[{ id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }]} />}>
            <p className="acn-ajuda acn-eng-dica">Somente observações — agendamento é exclusivo da Produção</p>
            {verOs === 'tabela' ? (
              <div className="acn-rolagem">
                <table className="acn-tabela">
                  <thead><tr>
                    <th>Nº OS</th><th>Cliente</th><th>Veículo</th><th>Tipo</th><th>Status</th><th>Abertura</th><th>Ação</th>
                  </tr></thead>
                  <tbody>
                    {osAcomp.map(os => (
                      <tr key={os.id} data-os={os.numero_os}>
                        <td><strong>{os.numero_os}</strong></td>
                        <td>{os.cliente_nome}</td>
                        <td><div><ModeloDaOs os={os} /></div><small><ChassiDaOs os={os} /></small></td>
                        <td>{os.tipo_avaliacao || '—'}</td>
                        <td><StatusDaOs os={os} /></td>
                        <td>{aberturaDaOs(os)}</td>
                        <td>{botaoObs(os, false)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="acn-eng-ld" data-poucas={osAcomp.length < 5 ? '' : undefined}>
                <ListaDetalhe itens={osAcomp} chave={os => os.id} escolhido={osEscolhida} onEscolher={setOsEscolhida} rotulo="lista"
                  linha={os => <ItemVn codigo={os.numero_os} selo={<StatusDaOs os={os} />} titulo={os.cliente_nome} sub={<ModeloDaOs os={os} />} />}
                  semEscolha="Escolha uma OS para ver o veículo e as observações da Engenharia."
                  detalhe={os => (
                    <div data-teste="detalhe-os-eng">
                      <TituloVn selos={<StatusDaOs os={os} />} sub={os.cliente_nome}>{os.numero_os}</TituloVn>
                      <DadosVn dados={[
                        { rotulo: 'Veículo', valor: <ModeloDaOs os={os} /> },
                        { rotulo: 'Chassi', valor: <ChassiDaOs os={os} /> },
                        { rotulo: 'Tipo', valor: os.tipo_avaliacao || '—' },
                        { rotulo: 'Abertura', valor: aberturaDaOs(os) },
                      ]} />
                      <AcoesVn>{botaoObs(os, true)}</AcoesVn>
                      <ParteVn titulo="Observações da Engenharia">{notasDaOs(os).length ? <NotasDaOs os={os} /> : <p className="acn-ajuda">Nenhuma observação ainda.</p>}</ParteVn>
                    </div>
                  )} />
              </div>
            )}
          </BlocoVn>
        )}

        <DemandasSetorWidget setor="Engenharia" cor="#2563eb" currentUser={currentUser} />
        <OplMovimentadas setor="Engenharia" />
        <DemandaFooter setor="Engenharia" />
      </>}
      </div>

      {/* MODAL: Observação de Acompanhamento */}
      {modalObsAcomp && (
        <JanelaVn tamanho="pequena" nome="Acompanhamento da OS" titulo={<>Acompanhamento — {modalObsAcomp.numero_os}</>} sub={<>Cliente: {modalObsAcomp.cliente_nome} · Status: {modalObsAcomp.status}</>}
          onFechar={() => setModalObsAcomp(null)}
          rodape={<>
            <Botao variante="primario" onClick={addObsAcompanhamento}>Salvar observação</Botao>
            <Botao onClick={() => setModalObsAcomp(null)}>Fechar</Botao>
          </>}>
          <Faixa tom="atencao">Engenharia pode adicionar observações técnicas. Agendamento é exclusivo da Produção.</Faixa>
          {notasDaOs(modalObsAcomp).length > 0 && <NotasDaOs os={modalObsAcomp} />}
          <div className="form-group acn-eng-campo">
            <label className="acn-label" htmlFor="eng-obs-os">Nova Observação</label>
            <textarea id="eng-obs-os" className="acn-input" rows={3}
              placeholder="Observação técnica, pontos de atenção..."
              value={novaObsAcomp} onChange={e => setNovaObsAcomp(e.target.value)} autoFocus />
          </div>
        </JanelaVn>
      )}
    </div>
  );
}
