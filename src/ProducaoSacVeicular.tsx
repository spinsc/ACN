// SAC veicular da Adaptação: as OS de veículo que pedem ação da Produção, em lista e detalhe ou tabela (saiu da ProducaoTab.tsx em 25/12/2026, com o visual novo; o que lê e grava é o mesmo).
import { bancoProducao as supabase } from './banco';
import { gravarOSSeNaEtapa } from './GravarSeNaEtapa';
import { intervaloVisivel } from './IntervaloVisivel';
import { ColaboradorSelect, useColaboradores } from './ColaboradorSelect';
import { DEPTOS } from './RhDepartamentos';
import { inserirResponsaveisSemRepetir } from './EquipeDaOp';
import React, { useState, useEffect, useRef } from 'react';
import Linkify from './Linkify';
import { horasUteis } from './utils/horasUteis';
import { Trava } from './ProducaoDetalhe';
import { QuemExecuta, type EquipeEscolhida } from './ProducaoPecas';
import { AcoesVn, BarraVn, DadosVn, FaixaVn, ParteVn, SeloVn, TituloVn, VisaoVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { JanelaVn } from './VisualNovoJanela';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { confirmar } from './Feedback';
import Icone from './Icone';
import { osSemCobranca, statusAposExecucao } from './SacFluxo';
import { Chips, Botao, Faixa, Selo, Tag, type Familia } from './Interface';
import { CampoMoeda } from './CampoMoeda';
import type { UsuarioLogado } from './UsuarioLogado';
import { mdiPlay, mdiTagOutline, mdiAccountMultipleOutline, mdiEyeOutline, mdiMessageTextOutline, mdiCheck, mdiClose, mdiAccount, mdiRefresh, mdiCar, mdiCalendarOutline, mdiClipboardListOutline, mdiSendOutline, mdiContentSaveOutline, mdiAlertOutline, mdiTrashCanOutline, mdiPlus, mdiTimerOutline, mdiCommentTextOutline, mdiWrench, mdiWeatherSunny, mdiWeatherSunsetDown } from '@mdi/js';
import type { OrdemServico, EquipeProducao, ResponsavelProducao, ItemMaterial, OsUpdate } from './ProducaoTipos';

// Statuses ativos do fluxo de OS de manutenção veicular (pós-reformulação
// 169d90d, 2026-08-21) — usado tanto pelo Calendário quanto pelo Painel SAC
// Veicular para não divergir quando o fluxo mudar de novo.
export const STATUSES_VEICULAR_ATIVAS = ['Em Provisionamento','Aguardando Aceite SAC','Provisionada','Aguardando Início','Verificação e Orçamento','Aguardando Aprovação Cliente','Em Manutenção','Em Execução'];
export const semDado = (v: unknown) => !v || !String(v).trim();

// ─── Componente reutilizável de tabela de itens/materiais ───────────────────
function ItemTable({ itens, setItens }: { itens: ItemMaterial[]; setItens: React.Dispatch<React.SetStateAction<ItemMaterial[]>> }) {
  const total = itens.reduce((s,i)=>s+(Number(i.quantidade)||1)*(Number(i.valor_unitario)||0), 0);
  const set = (idx: number, k: keyof ItemMaterial, v: string | number) => setItens((p)=>p.map((x,i)=>i===idx?{...x,[k]:v}:x));
  const add = () => setItens((p)=>[...p,{codigo:'',descricao:'',quantidade:1,valor_unitario:0}]);
  const rem = (idx: number) => setItens((p)=>p.filter((_,i)=>i!==idx));
  return (
    <>
      <div className="acn-rolagem"><table className="acn-tabela acn-densa acn-prod-itens">
        <thead><tr>
          <th className="acn-prod-it-cod">Código</th>
          <th>Descrição</th>
          <th className="acn-centro acn-prod-it-qtd">Qtd</th>
          <th className="acn-dir acn-prod-it-val">Vl. Unit.</th>
          <th className="acn-dir acn-prod-it-val">Total</th>
          <th className="acn-prod-it-rem"></th>
        </tr></thead>
        <tbody>
          {itens.map((item,idx)=>(
            <tr key={idx}>
              <td><input className="acn-input" value={item.codigo} onChange={e=>set(idx,'codigo',e.target.value)} /></td>
              <td><input className="acn-input" value={item.descricao} onChange={e=>set(idx,'descricao',e.target.value)} placeholder="Peça / serviço..." /></td>
              <td><input type="number" min={1} className="acn-input acn-prod-it-num acn-centro" value={item.quantidade} onChange={e=>set(idx,'quantidade',Number(e.target.value)||1)} /></td>
              <td><CampoMoeda className="acn-input acn-prod-it-num acn-dir" value={item.valor_unitario} onChange={reais =>set(idx,'valor_unitario',Number(reais)||0)} /></td>
              <td className="acn-dir acn-num acn-forte">{((Number(item.quantidade)||1)*(Number(item.valor_unitario)||0)).toLocaleString('pt-BR',{minimumFractionDigits:2})}</td>
              <td><Botao pequeno variante="discreto" icone={mdiClose} aria-label="Remover item" title="Remover item" onClick={()=>rem(idx)} /></td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr>
          <td colSpan={4} className="acn-dir acn-forte">TOTAL:</td>
          <td className="acn-dir acn-num acn-forte">R$ {total.toLocaleString('pt-BR',{minimumFractionDigits:2})}</td>
          <td></td>
        </tr></tfoot>
      </table></div>
      <div className="acn-prod-it-add"><Botao pequeno icone={mdiPlus} onClick={add}>Adicionar Item</Botao></div>
    </>
  );
}


// ─────────────────────────────────────────────────────────────────────────────
// PAINEL SAC VEICULAR — ações exclusivas da Produção no fluxo de manutenção
// ─────────────────────────────────────────────────────────────────────────────
export function PainelSacVeicular({ currentUser }: { currentUser: UsuarioLogado }) {
  const [ordens, setOrdens] = useState<OrdemServico[]>([]);
  const [loading, setLoading] = useState(false);
  const [ver, setVer] = useFiltroNoEndereco({ tela: 'producao', aba: 'veicular', chave: 'ver', padrao: 'lista', validar: v => v === 'lista' || v === 'tabela' });
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const { list: colaboradoresList } = useColaboradores();

  const [modalProvisionar, setModalProvisionar]             = useState<OrdemServico | null>(null);
  const [provisionarForm, setProvisionarForm]               = useState({ data_provisao:'', periodo:'Manhã' });
  const [modalConfirmarChegada, setModalConfirmarChegada]   = useState<OrdemServico | null>(null);
  const [modalVerificacao, setModalVerificacao]             = useState<OrdemServico | null>(null);
  const [verificacaoItens, setVerificacaoItens]             = useState<ItemMaterial[]>([]);
  const [modalConcluirManu, setModalConcluirManu]           = useState<OrdemServico | null>(null);
  const [concluirManuForm, setConcluirManuForm]             = useState<{ observacoes: string; itens_usados: ItemMaterial[] }>({ observacoes:'', itens_usados:[] });
  const [modalIniciarManu, setModalIniciarManu]             = useState<OrdemServico | null>(null);
  const [iniciarManuTecnico, setIniciarManuTecnico]         = useState('');
  const [iniciarManuTecnicoId, setIniciarManuTecnicoId]     = useState<string|null>(null);
  // Modo de execução (individual/dupla/equipe) — mesmo padrão da Produção de OPL
  const [iniciarManuModo, setIniciarManuModo]                 = useState<string>('individual');
  const [iniciarManuTecnico2, setIniciarManuTecnico2]         = useState('');
  const [iniciarManuTecnico2Id, setIniciarManuTecnico2Id]     = useState<string|null>(null);
  const [equipesManu, setEquipesManu]                         = useState<EquipeProducao[]>([]);
  const [iniciarManuEquipeSel, setIniciarManuEquipeSel]       = useState<EquipeEscolhida | null>(null);
  const [modalObsProd, setModalObsProd]                     = useState<OrdemServico | null>(null);
  const [obsText, setObsText]                               = useState('');
  // Ver diagnóstico/relato da OS antes de provisionar (estimar tempo) — só leitura, sem query nova (registro já em memória)
  const [modalVerOs, setModalVerOs]                         = useState<OrdemServico | null>(null);
  const [modalItensExecucao, setModalItensExecucao]         = useState<OrdemServico | null>(null);
  const [itensExecucao, setItensExecucao]                   = useState<ItemMaterial[]>([]);
  // Gerenciar equipe (responsáveis/apoios livres pós-início) — OS
  const [modalGerenciarEquipeOS, setModalGerenciarEquipeOS] = useState<OrdemServico | null>(null);
  const [equipeAtualOS, setEquipeAtualOS]                   = useState<ResponsavelProducao[]>([]);
  const [novoRespNomeOS, setNovoRespNomeOS]                 = useState('');
  const [novoRespIdOS, setNovoRespIdOS]                     = useState<string|null>(null);
  const [novoApoioNomeOS, setNovoApoioNomeOS]               = useState('');
  const [novoApoioIdOS, setNovoApoioIdOS]                   = useState<string|null>(null);

  // Etapa 7.55 (06/10/2026): leitura que falha não pode parecer "Nenhuma OS veicular aguardando ação" nem "Nenhuma equipe cadastrada"
  // (e a releitura de 30 s que falhar não esvazia a fila); e um clique duplo em definir data, chegada, orçamento, iniciar e concluir
  // gravava duas vezes — uma ação por tipo (e OS).
  const [erroLeitura, setErroLeitura]       = useState('');
  const [erroEquipesManu, setErroEquipesManu] = useState('');
  const [erroEquipeOS, setErroEquipeOS]     = useState('');
  const emAcao = useRef(new Set<string>());
  const umaVez = <A extends unknown[], R>(chave: string, fn: (...a: A) => Promise<R>) => async (...args: A): Promise<R | undefined> => {
    if (emAcao.current.has(chave)) return;
    emAcao.current.add(chave);
    try { return await fn(...args); } finally { emAcao.current.delete(chave); }
  };

  const load = async (silent: unknown = false) => {   // o botão Atualizar passa o clique aqui (conta como "silencioso"): comportamento antigo, só o tipo foi aberto
    if (!silent) setLoading(true);
    const { data, error } = await supabase.from('sac_ordens_servico').select('*')
      .eq('is_manutencao_veicular', true)
      .in('status', STATUSES_VEICULAR_ATIVAS)
      // 11/12/2026: a OS de garantia feita por um terceiro no cliente não é da Adaptação (o carro não vem): fica com o SAC até ele registrar o atendimento
      .or('quem_executa.is.null,quem_executa.neq.terceiro')
      .order('data_abertura', { ascending: false });
    if (error) { setErroLeitura(error.message); if (!silent) setLoading(false); return; }
    setErroLeitura('');
    setOrdens(data || []);
    if (!silent) setLoading(false);
  };
  useEffect(() => { load(); const t = intervaloVisivel(()=>load(true), 30000); return () => clearInterval(t); }, []);
  const fetchEquipesManu = async () => {
    const { data, error } = await supabase.from('producao_equipes').select('*').eq('ativa', true).order('nome');
    if (error) { setErroEquipesManu(error.message); return; }
    setErroEquipesManu('');
    setEquipesManu(data || []);
  };
  useEffect(() => { fetchEquipesManu(); }, []);

  const fmtVal = (v: unknown) => v != null ? `R$ ${Number(v).toLocaleString('pt-BR',{minimumFractionDigits:2})}` : '—';

  // Etapa 12e17 (06/10/2026): a cor do status segue a família do sistema (antes, um hexadecimal por status).
  // Suposição minha: "Em Manutenção" deixa de ser vermelho (vermelho é de problema) e fica azul, como "Em Execução".
  const STATUS_FAM_VEI: Record<string, Familia> = {
    'Em Provisionamento':           'marca',
    'Aguardando Aceite SAC':        'atencao',
    'Provisionada':                 'ok',
    'Aguardando Início':            'atencao',
    'Verificação e Orçamento':      'marca',
    'Aguardando Aprovação Cliente': 'atencao',
    'Em Manutenção':                'info',
    'Em Execução':                  'info',
  };

  // Produção define data → status: Aguardando Aceite SAC
  const salvarProvisionamento = umaVez('provisionar', async () => {
    if (!provisionarForm.data_provisao) { alert('Informe a data!'); return; }
    const os = modalProvisionar!;
    const agora = new Date().toISOString();
    const { error: erroProv } = await gravarOSSeNaEtapa(os, {
      status: 'Aguardando Aceite SAC',
      data_provisionamento: provisionarForm.data_provisao,
      periodo_provisionamento: provisionarForm.periodo,
      atualizado_em: agora,
    });
    if (erroProv) { alert(`Não foi possível definir a data da OS ${os.numero_os}: ${erroProv.message}`); return; }   // 7.55: fechava a janela e avisava o SAC com a OS sem data
    setModalProvisionar(null); setProvisionarForm({ data_provisao:'', periodo:'Manhã' }); load();
  });

  // Produção confirma chegada → Verificação e Orçamento.
  // 'Provisionada' só é alcançado pelo caminho Presencial (a Remota já pula
  // direto pra 'Aguardando Início' em confirmarAceiteSAC, em SacTab.tsx, já
  // que a cotação é feita antes de agendar) — então esta função é sempre
  // presencial na prática, sem precisar checar tipo_avaliacao aqui.
  const confirmarChegada = umaVez('chegada', async () => {
    const os = modalConfirmarChegada!;
    const agora = new Date().toISOString();
    // Decidido com o usuário em 03/11/2026 (A8 do PLANO_SAC_MELHORIAS_UX): o veículo SEM cobrança (garantia ou cortesia) não tem orçamento nem aprovação do cliente; ao chegar vai direto a "Aguardando Início". Antes toda OS passava por "Verificação e Orçamento" e pedia a aprovação do SAC.
    const novoStatus = osSemCobranca(os) ? 'Aguardando Início' : 'Verificação e Orçamento';
    const { data: chegou, error: erroCheg } = await supabase.from('sac_ordens_servico').update({
      status: novoStatus,
      data_chegada_veiculo: agora,
      atualizado_em: agora,
    }).eq('id', os.id).eq('status', os.status!).select('id');
    if (erroCheg) { alert(`Não foi possível confirmar a chegada da OS ${os.numero_os}: ${erroCheg.message}`); return; }   // 7.55
    if (!chegou?.length) { alert(`Não foi possível confirmar a chegada da OS ${os.numero_os}: ela mudou de etapa enquanto a janela estava aberta. Atualize a tela.`); setModalConfirmarChegada(null); load(); return; }
    setModalConfirmarChegada(null); load();
  });

  // Produção insere materiais e envia ao SAC → Aguardando Aprovação Cliente
  const enviarVerificacao = umaVez('verificacao', async () => {
    const os = modalVerificacao!;
    if (!verificacaoItens.length) { alert('Adicione pelo menos um item!'); return; }
    const total = verificacaoItens.reduce((s,i)=>s+(Number(i.quantidade)||1)*(Number(i.valor_unitario)||0), 0);
    const agora = new Date().toISOString();
    const { error: erroVer } = await gravarOSSeNaEtapa(os, {
      status: 'Aguardando Aprovação Cliente',
      itens_cotacao: verificacaoItens,
      valor_orcamento: total,
      data_envio_orcamento: agora,
      atualizado_em: agora,
    });
    if (erroVer) { alert(`Não foi possível enviar o orçamento da OS ${os.numero_os}: ${erroVer.message}`); return; }   // 7.55: perdia os itens digitados e avisava o SAC de um orçamento que não existia
    setModalVerificacao(null); setVerificacaoItens([]); load();
  });

  // Avisa o SAC (via menção, mesmo padrão do ComprasTab) que uma OS concluiu
  // com itens diferentes do orçamento aprovado e precisa negociar o novo
  // valor com o cliente — a OS fica parada (não avança) até isso ser
  // resolvido em SacTab.tsx (botão "🔁 Resolver Revisão").
  // 7.55: devolve se o aviso saiu — antes o alerta dizia "o SAC foi avisado" mesmo sem aviso (OS sem e-mail do criador, criador não achado, menção recusada).
  const notificarRevisaoOrcamento = async (os: OrdemServico, novoTotal: number): Promise<boolean> => {
    try {
      if (!os.criado_por_email) return false;
      const { data: criador } = await supabase.from('auth_usuarios')
        .select('id, nome').eq('email', os.criado_por_email).maybeSingle();
      if (!criador) return false;
      const { error: erroMencao } = await supabase.from('mencoes').insert({
        mencionado_id: String(criador.id), mencionado_nome: criador.nome,
        mencionante_id: String(currentUser?.id || ''), mencionante_nome: currentUser?.nome || '',
        contexto: 'sac_revisao_orcamento', contexto_id: String(os.id),
        contexto_descricao: `OS ${os.numero_os}`,
        campo: 'revisao_orcamento',
        texto_trecho: `Orçamento revisado na OS ${os.numero_os} (${os.cliente_nome}) — novo total: ${fmtVal(novoTotal)} (aprovado: ${fmtVal(os.valor_orcamento)}). Negocie a aprovação do novo custo com o cliente.`,
        aba_destino: 'sac', lida: false, criado_em: new Date().toISOString(),
      });
      if (erroMencao) { console.warn('Falha ao notificar SAC sobre revisão de orçamento:', erroMencao); return false; }
      return true;
    } catch (e) { console.warn('Falha ao notificar SAC sobre revisão de orçamento:', e); return false; }
  };

  // Produção conclui manutenção → compara o total apurado com o orçamento
  // aprovado (os.valor_orcamento). Se bater, segue para o SAC enviar ao Fiscal (ou "Concluído", sem cobrança; o CQ saiu do fluxo em 16/12/2026);
  // se não bater, a OS permanece onde está (não avança) e o SAC é avisado
  // pra negociar o novo valor com o cliente.
  const salvarConclusao = umaVez('concluir-manu', async () => {
    const os = modalConcluirManu!;
    const agora = new Date().toISOString();
    const kpi = os.data_inicio_manutencao
      ? Number(horasUteis(os.data_inicio_manutencao, new Date()).toFixed(2))
      : null;
    const novoTotal = concluirManuForm.itens_usados.reduce((s:number,i)=>s+(Number(i.quantidade)||1)*(Number(i.valor_unitario)||0), 0);
    const totalAprovado = Number(os.valor_orcamento) || 0;
    // OS sem cobrança não tem orçamento aprovado para comparar (A8, 03/11/2026): sem isto a OS de garantia, com materiais lançados, ficava presa em "revisão pendente"
    const bateu = osSemCobranca(os) || Math.abs(novoTotal - totalAprovado) < 0.01;

    if (!bateu) {
      const { error: erroRev } = await gravarOSSeNaEtapa(os, {
        revisao_pendente: true,
        valor_orcamento_revisado: novoTotal,
        itens_revisados: concluirManuForm.itens_usados,
        atualizado_em: agora,
      });
      if (erroRev) { alert(`Não foi possível registrar a revisão do orçamento da OS ${os.numero_os}: ${erroRev.message}`); return; }   // 7.55: dizia "a OS ficou pendente de revisão" sem ter gravado
      const avisou = await notificarRevisaoOrcamento(os, novoTotal);
      setModalConcluirManu(null); setConcluirManuForm({ observacoes:'', itens_usados:[] }); load();
      alert(avisou
        ? 'Os itens não batem com o orçamento aprovado. A OS ficou pendente de revisão e o SAC foi avisado para negociar o novo valor com o cliente — conclua novamente depois que o SAC resolver.'
        : 'Os itens não batem com o orçamento aprovado e a OS ficou pendente de revisão, mas NÃO foi possível avisar o SAC automaticamente. Avise o SAC diretamente para negociar o novo valor com o cliente — conclua novamente depois que ele resolver.');
      return;
    }

    const { error: erroConc } = await gravarOSSeNaEtapa(os, {
      status: statusAposExecucao(os),
      data_conclusao_manutencao: agora,
      materiais_utilizados: concluirManuForm.itens_usados,
      observacoes_manutencao: concluirManuForm.observacoes || null,
      kpi_execucao_horas: kpi,
      revisao_pendente: false,
      valor_orcamento_revisado: null,
      itens_revisados: null,
      atualizado_em: agora,
    });
    if (erroConc) { alert(`Não foi possível concluir a manutenção da OS ${os.numero_os}: ${erroConc.message}`); return; }   // 7.55: fechava a janela e a OS ficava parada
    setModalConcluirManu(null); setConcluirManuForm({ observacoes:'', itens_usados:[] }); load();
  });

  // Produção inicia manutenção: registra técnico(s)/equipe + inicia KPI —
  // mesmo padrão individual/dupla/equipe da Produção de OPL.
  const iniciarManutencao = umaVez('iniciar-manu', async () => {
    const os = modalIniciarManu!;
    const agora = new Date().toISOString();
    let upd: OsUpdate = { status: 'Em Execução', data_inicio_manutencao: agora, atualizado_em: agora, modo_execucao: iniciarManuModo };

    if (iniciarManuModo === 'individual') {
      if (!iniciarManuTecnico.trim()) { alert('Informe o nome do técnico!'); return; }
      upd = { ...upd, tecnico_responsavel: iniciarManuTecnico.trim(), tecnico_producao_id: iniciarManuTecnicoId || null,
               tecnico_producao_2_nome: null, tecnico_producao_2_id: null, equipe_id: null, equipe_nome: null };
    } else if (iniciarManuModo === 'dupla') {
      if (!iniciarManuTecnico.trim() || !iniciarManuTecnico2.trim()) { alert('Informe os dois técnicos.'); return; }
      upd = { ...upd, tecnico_responsavel: iniciarManuTecnico.trim(), tecnico_producao_id: iniciarManuTecnicoId || null,
               tecnico_producao_2_nome: iniciarManuTecnico2.trim(), tecnico_producao_2_id: iniciarManuTecnico2Id || null,
               equipe_id: null, equipe_nome: null };
    } else if (iniciarManuModo === 'equipe') {
      if (!iniciarManuEquipeSel) { alert('Selecione uma equipe.'); return; }
      upd = { ...upd, tecnico_responsavel: iniciarManuEquipeSel.head_line_nome, tecnico_producao_id: iniciarManuEquipeSel.head_line_id || null,
               equipe_id: iniciarManuEquipeSel.id, equipe_nome: iniciarManuEquipeSel.nome,
               tecnico_producao_2_nome: null, tecnico_producao_2_id: null };
    }

    const { error: erroIniManu } = await gravarOSSeNaEtapa(os, upd);
    if (erroIniManu) { alert(`Não foi possível iniciar a manutenção da OS ${os.numero_os}: ${erroIniManu.message}`); return; }   // 7.55: fechava a janela, semeava os responsáveis e a OS seguia "Aguardando Início"
    // Semeia a lista livre de responsáveis, igual acontece em iniciarProducao (OP).
    const seedResponsaveis = [
      upd.tecnico_producao_id ? { tecnico_id: upd.tecnico_producao_id, tecnico_nome: upd.tecnico_responsavel } : null,
      upd.tecnico_producao_2_id ? { tecnico_id: upd.tecnico_producao_2_id, tecnico_nome: upd.tecnico_producao_2_nome } : null,
    ].filter(Boolean) as { tecnico_id: string; tecnico_nome: string | null | undefined }[];
    if (seedResponsaveis.length > 0) {
      const { error: erroSeedManu } = await inserirResponsaveisSemRepetir(seedResponsaveis.map((r) => ({
        tipo: 'os', referencia_id: os.id, papel: 'responsavel',
        tecnico_id: r.tecnico_id, tecnico_nome: r.tecnico_nome,
        adicionado_por: currentUser?.email, adicionado_por_nome: currentUser?.nome,
      })));
      if (erroSeedManu) alert('A manutenção foi iniciada, mas a lista de responsáveis da OS não foi gravada (' + erroSeedManu.message + '). Use "EQUIPE" na linha da OS para incluí-los.');
    }
    setModalIniciarManu(null); setIniciarManuTecnico(''); setIniciarManuTecnicoId(null);
    setIniciarManuModo('individual'); setIniciarManuTecnico2(''); setIniciarManuTecnico2Id(null); setIniciarManuEquipeSel(null);
    load();
  });

  // ── Gerenciar Equipe (responsáveis/apoios livres, pós-início) — OS ─────────
  const carregarEquipeAtualOS = async (os: OrdemServico) => {
    const { data, error } = await supabase.from('responsaveis_producao')
      .select('*').eq('tipo', 'os').eq('referencia_id', os.id).order('criado_em');
    if (error) { setErroEquipeOS(error.message); return; }   // 7.55: leitura que falha parecia "Nenhum responsável ainda"
    setErroEquipeOS('');
    setEquipeAtualOS(data || []);
  };

  const abrirGerenciarEquipeOS = (os: OrdemServico) => {
    setModalGerenciarEquipeOS(os);
    setEquipeAtualOS([]); setErroEquipeOS('');   // 7.55: não mostrar a equipe da OS anterior se a leitura desta falhar
    setNovoRespNomeOS(''); setNovoRespIdOS(null);
    setNovoApoioNomeOS(''); setNovoApoioIdOS(null);
    carregarEquipeAtualOS(os);
  };

  const adicionarMembroEquipeOS = (papel: 'responsavel'|'apoio') => umaVez('equipe-add-' + papel, async () => {
    const os = modalGerenciarEquipeOS!;
    if (!os) return;
    const nome = papel === 'responsavel' ? novoRespNomeOS : novoApoioNomeOS;
    const id   = papel === 'responsavel' ? novoRespIdOS   : novoApoioIdOS;
    if (!nome.trim()) { alert('Selecione um técnico.'); return; }
    const { error: erroAdd } = await inserirResponsaveisSemRepetir([{
      tipo: 'os', referencia_id: os.id, papel, tecnico_id: id, tecnico_nome: nome,
      adicionado_por: currentUser?.email, adicionado_por_nome: currentUser?.nome,
    }]);
    if (erroAdd) { alert(`Não foi possível adicionar ${nome} à OS ${os.numero_os}: ${erroAdd.message}`); return; }   // 7.55: limpava o campo e a lista não mudava, sem aviso
    if (papel === 'responsavel') { setNovoRespNomeOS(''); setNovoRespIdOS(null); }
    else { setNovoApoioNomeOS(''); setNovoApoioIdOS(null); }
    carregarEquipeAtualOS(os);
  })();

  const removerMembroEquipeOS = (membro: ResponsavelProducao) => umaVez('equipe-rem-' + membro.id, async () => {
    if (!await confirmar(`Remover ${membro.tecnico_nome} (${membro.papel})?`)) return;
    const { error: erroRem } = await supabase.from('responsaveis_producao').delete().eq('id', membro.id);
    if (erroRem) { alert(`Não foi possível remover ${membro.tecnico_nome}: ${erroRem.message}`); return; }   // 7.55
    carregarEquipeAtualOS(modalGerenciarEquipeOS!);
  })();

  // Salva observação de produção sem concluir (durante execução)
  const salvarObsProducao = umaVez('obs-prod', async () => {
    const { error: erroObs } = await supabase.from('sac_ordens_servico').update({
      observacoes_manutencao: obsText.trim() || null,
      atualizado_em: new Date().toISOString(),
    }).eq('id', modalObsProd!.id);
    if (erroObs) { alert(`Não foi possível salvar a observação da OS ${modalObsProd!.numero_os}: ${erroObs.message}`); return; }   // 7.55: fechava a janela e perdia o texto
    setModalObsProd(null); setObsText(''); load();
  });

  // Produção salva itens conferidos durante execução (sem concluir)
  const salvarItensExecucao = umaVez('itens-exec', async () => {
    const os = modalItensExecucao!;
    const agora = new Date().toISOString();
    const { error: erroItens } = await supabase.from('sac_ordens_servico').update({
      materiais_utilizados: itensExecucao,
      atualizado_em: agora,
    }).eq('id', os.id);
    if (erroItens) { alert(`Não foi possível salvar os itens da OS ${os.numero_os}: ${erroItens.message}`); return; }   // 7.55: fechava a janela e perdia a conferência
    setModalItensExecucao(null); setItensExecucao([]); load();
  });

  const isAtrasada = (os: OrdemServico) => {
    if (os.status !== 'Provisionada' || !os.data_provisionamento) return false;
    const limite = new Date(new Date(os.data_provisionamento+'T23:59:59').getTime() + 2*24*60*60*1000);
    return new Date() > limite;
  };



  /** Os botões de cada etapa: os mesmos na tabela e no detalhe. */
  const acoesDaOs = (os: OrdemServico, grande = false) => (
    <>
      <Botao pequeno={!grande} variante="discreto" icone={mdiEyeOutline}
        onClick={()=>setModalVerOs(os)} title="Ver diagnóstico/relato antes de provisionar">Ver o relato</Botao>
      {os.status === 'Em Provisionamento' && (
        <Botao pequeno={!grande} variante="primario" icone={mdiCalendarOutline}
          onClick={()=>{ setProvisionarForm({data_provisao:'',periodo:'Manhã'}); setModalProvisionar(os); }}>Definir data</Botao>
      )}
      {os.status === 'Provisionada' && (
        <>
          <Botao pequeno={!grande} variante="primario" icone={mdiCar} onClick={()=>setModalConfirmarChegada(os)}>Chegou</Botao>
          {isAtrasada(os) && (
            <Botao pequeno={!grande} variante="perigo-sec" icone={mdiCalendarOutline}
              onClick={()=>{ setProvisionarForm({data_provisao:os.data_provisionamento||'',periodo:os.periodo_provisionamento||'Manhã'}); setModalProvisionar(os); }}>Remarcar</Botao>
          )}
        </>
      )}
      {os.status === 'Aguardando Início' && (
        <Botao pequeno={!grande} variante="primario" icone={mdiPlay}
          onClick={()=>{ setIniciarManuTecnico(''); setIniciarManuTecnicoId(null);
            setIniciarManuModo('individual'); setIniciarManuTecnico2(''); setIniciarManuTecnico2Id(null); setIniciarManuEquipeSel(null);
            setModalIniciarManu(os); }}>Iniciar</Botao>
      )}
      {os.status === 'Verificação e Orçamento' && (
        <Botao pequeno={!grande} variante="primario" icone={mdiWrench}
          onClick={()=>{ setVerificacaoItens(Array.isArray(os.itens_cotacao)&&os.itens_cotacao.length>0?os.itens_cotacao.map((i)=>({...i})):[{codigo:'',descricao:'',quantidade:1,valor_unitario:0}]); setModalVerificacao(os); }}>Inserir materiais</Botao>
      )}
      {os.status === 'Em Manutenção' && (
        <>
          <Botao pequeno={!grande} variante="primario" icone={mdiCheck}
            onClick={()=>{ setModalConcluirManu(os); setConcluirManuForm({observacoes:'',itens_usados:Array.isArray(os.materiais_utilizados)?os.materiais_utilizados.map((i)=>({...i})):[]}); }}>Concluir</Botao>
          <Botao pequeno={!grande} icone={mdiAccountMultipleOutline} onClick={()=>abrirGerenciarEquipeOS(os)}>Equipe</Botao>
        </>
      )}
      {os.status === 'Em Execução' && (
        <>
          <Botao pequeno={!grande} icone={mdiMessageTextOutline}
            onClick={()=>{ setObsText(os.observacoes_manutencao||''); setModalObsProd(os); }}>Observação</Botao>
          <Botao pequeno={!grande} icone={mdiClipboardListOutline}
            onClick={()=>{ setItensExecucao(Array.isArray(os.materiais_utilizados)&&os.materiais_utilizados.length>0?os.materiais_utilizados.map((i)=>({...i})):Array.isArray(os.itens_cotacao)&&os.itens_cotacao.length>0?os.itens_cotacao.map((i)=>({...i})):[{codigo:'',descricao:'',quantidade:1,valor_unitario:0}]); setModalItensExecucao(os); }}>Itens</Botao>
          <Botao pequeno={!grande} variante="primario" icone={mdiCheck}
            onClick={()=>{ setModalConcluirManu(os); setConcluirManuForm({observacoes:'',itens_usados:Array.isArray(os.materiais_utilizados)&&os.materiais_utilizados.length>0?os.materiais_utilizados.map((i)=>({...i})):Array.isArray(os.itens_cotacao)&&os.itens_cotacao.length>0?os.itens_cotacao.map((i)=>({...i})):[]}); }}>Concluir</Botao>
          <Botao pequeno={!grande} icone={mdiAccountMultipleOutline} onClick={()=>abrirGerenciarEquipeOS(os)}>Equipe</Botao>
        </>
      )}
      {(os.status === 'Aguardando Aprovação Cliente' || os.status === 'Aguardando Aceite SAC') && (
        <span className="acn-fraco">Aguardando SAC</span>
      )}
    </>
  );
  const situacaoDaOs = (os: OrdemServico) => (
    <>
      <Selo familia={STATUS_FAM_VEI[os.status!]||'neutro'}>{os.status}</Selo>
      {os.revisao_pendente && (
        <small className="acn-txt-erro acn-forte acn-prod-ic"><Icone path={mdiAlertOutline} size={12} /> Revisão pendente — aguardando SAC</small>
      )}
      {os.tecnico_responsavel && (
        <small className="acn-prod-ic">
          {os.modo_execucao === 'equipe'
            ? <><Icone path={mdiTagOutline} size={12} /> <strong>{os.equipe_nome || os.tecnico_responsavel}</strong></>
            : <><Icone path={mdiAccount} size={12} /> {os.tecnico_responsavel}{os.tecnico_producao_2_nome ? <> + {os.tecnico_producao_2_nome}</> : ''}</>}
        </small>
      )}
    </>
  );
  const relatoDaOs = (os: OrdemServico) => (
    <>
    <div className="acn-quadro-titulo acn-prod-ic"><Icone path={mdiCommentTextOutline} size={13} /> Defeito Reclamado (relato do cliente)</div>
    <div className="acn-quadro tom-erro acn-prod-texto">
      {os.defeito_reclamado ? <Linkify text={os.defeito_reclamado} /> : <span className="acn-fraco">Nenhum defeito reclamado registrado.</span>}
    </div>
    {os.observacoes && (
      <>
        <div className="acn-quadro-titulo acn-prod-ic"><Icone path={mdiClipboardListOutline} size={13} /> Observações</div>
        <div className="acn-quadro acn-prod-texto">
          <Linkify text={os.observacoes} />
        </div>
      </>
    )}
    {Array.isArray(os.itens_cotacao) && os.itens_cotacao.length > 0 && (
      <>
        <div className="acn-quadro-titulo acn-prod-ic">
          <Icone path={mdiWrench} size={13} /> Itens já orçados {os.valor_orcamento!=null && `— Total: ${fmtVal(os.valor_orcamento)}`}
        </div>
        <div>
          {os.itens_cotacao.map((it,i)=>(
            <div key={i} className="acn-ficha-linha acn-prod-orcado">
              {it.quantidade||1}x {it.descricao||it.codigo||'—'} {it.valor_unitario ? `— ${fmtVal(it.valor_unitario)}` : ''}
            </div>
          ))}
        </div>
      </>
    )}
    </>
  );
  const esperaOSac = (os: OrdemServico) => os.status === 'Aguardando Aprovação Cliente' || os.status === 'Aguardando Aceite SAC';
  const dataDaOs = (os: OrdemServico) => os.data_provisionamento ? new Date(os.data_provisionamento+'T12:00').toLocaleDateString('pt-BR') : null;
  const atrasadas = ordens.filter(isAtrasada).length;
  const vazio = erroLeitura ? 'Leitura falhou — veja o aviso no alto.' : 'Nenhuma OS veicular aguardando ação da Produção.';
  const detalheDaOs = (escolhida: OrdemServico) => {
    const os = ordens.find(o => o.id === escolhida.id) || escolhida, naFila = ordens.some(o => o.id === escolhida.id), data = dataDaOs(os);
    return (
      <div data-teste="detalhe-os" data-os={os.numero_os}>
        <TituloVn sub={[os.cliente_nome, os.equipamento_nome].filter(Boolean).join(' · ')} selos={<Selo familia={STATUS_FAM_VEI[os.status!]||'neutro'}>{os.status}</Selo>}>{os.numero_os}</TituloVn>
        {isAtrasada(os) && <FaixaVn tom="ruim" titulo="O veículo não chegou.">Já passaram mais de 2 dias da data marcada: use Remarcar.</FaixaVn>}
        {os.revisao_pendente && <FaixaVn tom="ruim" titulo="Revisão pendente — aguardando SAC.">Os itens não bateram com o orçamento aprovado: o SAC negocia o novo valor com o cliente.</FaixaVn>}
        <DadosVn dados={[
          { rotulo: 'Data do veículo', valor: data ? `${data}${os.periodo_provisionamento ? ' · ' + os.periodo_provisionamento : ''}` : 'sem data', tom: isAtrasada(os) ? 'ruim' : undefined },
          { rotulo: 'Tipo', valor: os.tipo_avaliacao || '—' },
          { rotulo: 'Modelo', valor: semDado(os.modelo) ? 'sem modelo' : os.modelo, tom: semDado(os.modelo) ? 'ruim' : undefined },
          { rotulo: 'Chassi', valor: semDado(os.chassi) ? 'sem chassi' : os.chassi, tom: semDado(os.chassi) ? 'ruim' : undefined },
        ]} />
        {os.tecnico_responsavel && <ParteVn titulo="Quem executa"><div className="acn-pcp-caixa">{os.modo_execucao === 'equipe' ? `${os.equipe_nome || os.tecnico_responsavel} (equipe)` : [os.tecnico_responsavel, os.tecnico_producao_2_nome].filter(Boolean).join(' + ')}</div></ParteVn>}
        {naFila && <AcoesVn><Trava lendo={loading}>{acoesDaOs(os, true)}</Trava></AcoesVn>}
        <div className="acn-adp-relato">{relatoDaOs(os)}</div>
      </div>
    );
  };

  return (
    <>
      <div className="acn-pcp-topo acn-adp-topo" data-aberta={ver === 'lista' && escolhida ? '' : undefined}>
        <BarraVn direita={<VisaoVn ativo={ver} onChange={setVer} itens={[{ id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }]} />}>
          <span className="acn-ajuda">SAC veicular, ações da Produção: <b>{ordens.length}</b> OS</span>
          <Botao pequeno icone={mdiRefresh} onClick={load}>Atualizar</Botao>
        </BarraVn>
      </div>
      {(atrasadas > 0 || erroLeitura) && <div className="acn-pcp-faixas acn-adp-faixas-dentro">
        {atrasadas > 0 && (
          <Faixa tom="erro">
            <b>{atrasadas} OS(s) — veículo não chegou há mais de 2 dias após data agendada!</b>{' '}Use o botão "Remarcar" para reagendar.
          </Faixa>
        )}
        {erroLeitura && (
          <Faixa tom="erro" acao={<Botao pequeno onClick={() => load()}>Tentar de novo</Botao>}>
            Não foi possível ler as OS veiculares ({erroLeitura}). Isso não quer dizer que não haja OS aguardando a Produção{ordens.length ? '; a lista abaixo é a da última leitura que deu certo' : ''}.
          </Faixa>
        )}
      </div>}
      {ver === 'lista' ? (
        <ListaDetalhe<OrdemServico> itens={ordens} chave={os => String(os.id)} escolhido={escolhida} onEscolher={setEscolhida} rotulo="lista"
          grupos={[{ id: 'nossa', rotulo: 'Pedem ação da Adaptação' }, { id: 'sac', rotulo: 'Aguardando o SAC' }]} grupoDe={os => esperaOSac(os) || os.revisao_pendente ? 'sac' : 'nossa'}
          linha={os => <ItemVn codigo={os.numero_os} titulo={os.cliente_nome || '—'} sub={[os.equipamento_nome, dataDaOs(os), (isAtrasada(os) || os.revisao_pendente) && os.status].filter(Boolean).join(' · ')}
            selo={isAtrasada(os) ? <SeloVn tom="ruim">Não chegou</SeloVn> : os.revisao_pendente ? <SeloVn tom="ruim">Revisão pendente</SeloVn> : <Selo familia={STATUS_FAM_VEI[os.status!]||'neutro'} ponto={false}>{os.status}</Selo>} />}
          detalhe={detalheDaOs} aviso={loading && !ordens.length ? <div className="acn-empty">Carregando...</div> : !ordens.length && <div className="acn-empty">{vazio}</div>}
          semEscolha={ordens.length ? 'Escolha uma OS para ver o relato do cliente e o próximo passo.' : ' '} />
      ) : (
        <div className="acn-rolagem acn-prod-tabela acn-adp-miolo">
          {loading ? <div className="acn-empty">Carregando...</div> : ordens.length === 0 ? <div className="acn-empty">{vazio}</div> : (
    <table className="acn-tabela acn-densa">
      <thead><tr>
        <th>Nº OS</th><th>Cliente</th><th>Veículo</th><th>Tipo</th><th>Data Prov.</th><th>Status</th><th>Ação Produção</th>
      </tr></thead>
      <tbody>
        {ordens.map(os => {
          const atrasada = isAtrasada(os);
          return (
            <tr key={os.id} className={atrasada ? 'acn-linha-alerta' : undefined}>
              <td>
                <div className="acn-duas">
                  <strong className="acn-forte acn-prod-os-num">{os.numero_os}</strong>
                  {os.tipo_avaliacao && <span className="acn-eng-selo-linha"><Tag>{os.tipo_avaliacao}</Tag></span>}
                </div>
              </td>
              <td className="acn-prod-os-cli">{os.cliente_nome}</td>
              <td className="acn-prod-os-veic">
                <div className="acn-duas">
                  <span className="acn-prod-quebra">{os.equipamento_nome}</span>
                  <small className="acn-prod-ic">{semDado(os.modelo) ? <span className="acn-txt-erro acn-prod-ic"><Icone path={mdiAlertOutline} size={12} /> sem modelo</span> : os.modelo}</small>
                  <small className="acn-prod-ic">{semDado(os.chassi) ? <span className="acn-txt-erro acn-prod-ic"><Icone path={mdiAlertOutline} size={12} /> sem chassi</span> : <><Icone path={mdiWrench} size={12} /> {os.chassi}</>}</small>
                </div>
              </td>
              <td><Tag>{os.tipo_avaliacao||'—'}</Tag></td>
              <td className="acn-num acn-prod-nowrap">
                {os.data_provisionamento
                  ? <span className={atrasada ? 'acn-prod-ic acn-txt-erro acn-forte' : 'acn-prod-ic'}>
                      {new Date(os.data_provisionamento+'T12:00').toLocaleDateString('pt-BR')}
                      {atrasada && <> <Icone path={mdiAlertOutline} size={13} /></>}
                    </span>
                  : '—'}
              </td>
              <td>
                <div className="acn-duas acn-prod-duas-ini">
                  {situacaoDaOs(os)}
                </div>
              </td>
              <td>
                <div className="acn-acoes-linha quebra">
                  {acoesDaOs(os)}
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
          )}
        </div>
      )}

      {/* MODAL: Definir / Remarcar Data */}
      {modalProvisionar && (
        <JanelaVn nome="Definir data de recebimento" tamanho="pequena" titulo={<>{modalProvisionar.data_provisionamento ? 'Remarcar' : 'Definir'} Data — {modalProvisionar.numero_os}</>} onFechar={() => setModalProvisionar(null)}
          rodape={<>
          <Botao variante="primario" icone={mdiCheck} onClick={salvarProvisionamento}>Confirmar</Botao>
          <Botao onClick={()=>setModalProvisionar(null)}>Cancelar</Botao>
          </>}>
          <div className="acn-pcp-campos">
            <div className="acn-ajuda">Cliente: {modalProvisionar.cliente_nome}</div>
            {modalProvisionar.data_provisionamento && (
              <Faixa tom="erro">
                Data anterior: <strong>{new Date(modalProvisionar.data_provisionamento+'T12:00').toLocaleDateString('pt-BR')}</strong>
                {' '}({modalProvisionar.periodo_provisionamento||''})
              </Faixa>
            )}
            <div>
              <label className="acn-label">Nova Data de Recebimento *</label>
              <input type="date" className="acn-input"
                value={provisionarForm.data_provisao}
                onChange={e=>setProvisionarForm(f=>({...f,data_provisao:e.target.value}))} />
            </div>
            <div>
              <label className="acn-label">Período</label>
              <Chips rotulo="Período" ativo={provisionarForm.periodo} onChange={p=>setProvisionarForm(f=>({...f,periodo:p}))}
                itens={[{ id:'Manhã', rotulo:'Manhã', icone: mdiWeatherSunny }, { id:'Tarde', rotulo:'Tarde', icone: mdiWeatherSunsetDown }]} />
            </div>
          </div>
        </JanelaVn>
      )}

      {/* MODAL: Confirmar Chegada */}
      {modalConfirmarChegada && (
        <JanelaVn nome="Confirmar chegada" tamanho="pequena" titulo={<>Confirmar Chegada — {modalConfirmarChegada.numero_os}</>} onFechar={() => setModalConfirmarChegada(null)}
          rodape={<>
          <Botao variante="primario" icone={mdiCar} onClick={confirmarChegada}>Confirmar Chegada</Botao>
          <Botao onClick={()=>setModalConfirmarChegada(null)}>Cancelar</Botao>
          </>}>
          <div className="acn-pcp-campos">
            <div className="acn-ajuda">Cliente: {modalConfirmarChegada.cliente_nome}</div>
            {modalConfirmarChegada.data_provisionamento && (
              <Faixa tom="info" icone={mdiCalendarOutline}>
                Data prevista: <strong>{new Date(modalConfirmarChegada.data_provisionamento+'T12:00').toLocaleDateString('pt-BR')}</strong>
                {' '}({modalConfirmarChegada.periodo_provisionamento||''})
              </Faixa>
            )}
            <Faixa tom="ok">
              Próximo status: <strong>{osSemCobranca(modalConfirmarChegada) ? 'Aguardando Início' : 'Verificação e Orçamento'}</strong>{osSemCobranca(modalConfirmarChegada) && ' (OS sem cobrança: não tem orçamento nem aprovação do cliente)'}
            </Faixa>
          </div>
        </JanelaVn>
      )}

      {/* MODAL: Verificação e Orçamento */}
      {modalVerificacao && (
        <JanelaVn nome="Verificação e orçamento" tamanho="media" titulo={<>Verificação e Orçamento — {modalVerificacao.numero_os}</>} onFechar={() => setModalVerificacao(null)}
          rodape={<>
          <Botao variante="primario" icone={mdiSendOutline} onClick={enviarVerificacao}>Enviar para Aprovação</Botao>
          <Botao onClick={()=>setModalVerificacao(null)}>Cancelar</Botao>
          </>}>
          <div className="acn-pcp-campos">
            <div className="acn-ajuda">Cliente: {modalVerificacao.cliente_nome}</div>
            <div className="acn-quadro-titulo">Materiais / Itens do Orçamento</div>
            <ItemTable itens={verificacaoItens} setItens={setVerificacaoItens} />
            <Faixa tom="atencao">
              Ao enviar, a OS aguardará aprovação do SAC/Cliente antes de iniciar manutenção.
            </Faixa>
          </div>
        </JanelaVn>
      )}

      {/* MODAL: Observação de Produção */}
      {modalObsProd && (
        <JanelaVn nome="Observação de produção" tamanho="pequena" titulo={<>Observação de Produção — {modalObsProd.numero_os}</>} onFechar={() => setModalObsProd(null)}
          rodape={<>
          <Botao variante="primario" icone={mdiContentSaveOutline} onClick={salvarObsProducao}>Salvar</Botao>
          <Botao onClick={()=>setModalObsProd(null)}>Cancelar</Botao>
          </>}>
          <div className="acn-pcp-campos">
            <div className="acn-ajuda">
              Cliente: <strong>{modalObsProd.cliente_nome}</strong>
            </div>
            <div>
              <label className="acn-label">Observação (visível na impressão da OS)</label>
              <textarea className="acn-input" rows={5} autoFocus
                placeholder="Descreva o andamento, peças utilizadas, observações técnicas..."
                value={obsText} onChange={e=>setObsText(e.target.value)} />
            </div>
          </div>
        </JanelaVn>
      )}

      {/* MODAL: Ver OS (somente leitura) — diagnóstico/relato antes de provisionar */}
      {modalVerOs && (
        <JanelaVn nome="Detalhes da OS" tamanho="media" titulo={<>{modalVerOs.numero_os} — {modalVerOs.cliente_nome}</>} onFechar={() => setModalVerOs(null)}
          rodape={<>
          <Botao onClick={()=>setModalVerOs(null)}>Fechar</Botao>
          </>}>
          <div className="acn-pcp-campos">
            <div className="acn-prod-ver-selos">
              {modalVerOs.tipo_avaliacao && <Tag>{modalVerOs.tipo_avaliacao}</Tag>}
              <Selo familia={STATUS_FAM_VEI[modalVerOs.status!]||'neutro'}>{modalVerOs.status}</Selo>
            </div>
            <div>
              <div className="acn-ficha-linha"><span>Veículo/Equipamento:</span><span>{modalVerOs.equipamento_nome||'—'}</span></div>
              <div className="acn-ficha-linha"><span>Marca/Modelo:</span><span>{[modalVerOs.marca,modalVerOs.modelo].filter(Boolean).join(' / ')||'—'}</span></div>
              <div className="acn-ficha-linha"><span>Chassi/Série:</span><span>{modalVerOs.chassi||modalVerOs.numero_serie||'—'}</span></div>
            </div>
            {relatoDaOs(modalVerOs)}
          </div>
        </JanelaVn>
      )}

      {/* MODAL: Iniciar Manutenção */}
      {modalIniciarManu && (
        <JanelaVn nome="Iniciar manutenção" tamanho="pequena" titulo={<>Iniciar Manutenção — {modalIniciarManu.numero_os}</>} onFechar={() => setModalIniciarManu(null)}
          rodape={<>
          <Botao variante="primario" icone={mdiPlay} onClick={iniciarManutencao}>Iniciar Manutenção</Botao>
          <Botao onClick={()=>setModalIniciarManu(null)}>Cancelar</Botao>
          </>}>
          <div className="acn-pcp-campos">
            <div className="acn-ajuda">
              Cliente: <strong>{modalIniciarManu.cliente_nome}</strong>
              {modalIniciarManu.veiculo_modelo && <> &nbsp;|&nbsp; Veículo: <strong>{modalIniciarManu.veiculo_modelo}</strong></>}
            </div>
            <Faixa tom="atencao" icone={mdiTimerOutline}>
              A contagem do KPI de manutenção inicia ao confirmar.
            </Faixa>
            <QuemExecuta modo={iniciarManuModo} onModo={setIniciarManuModo} nome1={iniciarManuTecnico} onNome1={(nome, id) => { setIniciarManuTecnico(nome); setIniciarManuTecnicoId(id); }}
              nome2={iniciarManuTecnico2} onNome2={(nome, id) => { setIniciarManuTecnico2(nome); setIniciarManuTecnico2Id(id); }} equipe={iniciarManuEquipeSel} onEquipe={setIniciarManuEquipeSel}
              colaboradores={colaboradoresList} equipes={equipesManu} erroEquipes={erroEquipesManu} relerEquipes={fetchEquipesManu} focar aoEnter={iniciarManutencao}
              rotulos={{ um: 'Técnico responsável *', dupla1: 'Head Line (Técnico 1) *', dupla2: 'Auxiliar (Técnico 2) *' }} />
          </div>
        </JanelaVn>
      )}

      {/* MODAL GERENCIAR EQUIPE — responsáveis/apoios livres, pós-início (OS) */}
      {modalGerenciarEquipeOS && (
        <JanelaVn nome="Equipe da OS" tamanho="pequena" titulo={<>Equipe — OS {modalGerenciarEquipeOS.numero_os}</>} onFechar={() => setModalGerenciarEquipeOS(null)}
          rodape={<>
          <Botao onClick={()=>setModalGerenciarEquipeOS(null)}>Fechar</Botao>
          </>}>
          <div className="acn-pcp-campos">
            <div className="acn-ajuda">
              Responsáveis recebem comissão pelo próprio percentual configurado. Apoios recebem 0,1% fixo
              do valor de mão de obra desta OS, além do que os responsáveis já recebem.
            </div>
            {erroEquipeOS && (
              <Faixa tom="erro" acao={<Botao pequeno onClick={() => carregarEquipeAtualOS(modalGerenciarEquipeOS)}>Tentar de novo</Botao>}>
                Não foi possível ler a equipe desta OS ({erroEquipeOS}). Os "Nenhum ... ainda" abaixo não são confiáveis.
              </Faixa>
            )}

            <div className="acn-quadro-titulo">RESPONSÁVEIS</div>
            {equipeAtualOS.filter(m=>m.papel==='responsavel').length === 0 ? (
              <div className="acn-fraco">Nenhum responsável ainda.</div>
            ) : (
              <div className="acn-prod-membros">
                {equipeAtualOS.filter(m=>m.papel==='responsavel').map(m => (
                  <div key={m.id} className="acn-prod-membro resp">
                    <span>{m.tecnico_nome}</span>
                    <Botao pequeno variante="discreto" icone={mdiTrashCanOutline} aria-label="Excluir" title="Remover" onClick={()=>removerMembroEquipeOS(m)} />
                  </div>
                ))}
              </div>
            )}
            <div className="acn-prod-add">
              <ColaboradorSelect departamentos={DEPTOS.producao} value={novoRespNomeOS}
                onChange={nome=>{ setNovoRespNomeOS(nome); const c=colaboradoresList.find(x=>x.nome===nome); setNovoRespIdOS(c?.id||null); }}
                placeholder="Adicionar responsável..." className="acn-input" />
              <Botao pequeno variante="primario" icone={mdiPlus} onClick={()=>adicionarMembroEquipeOS('responsavel')}>Add</Botao>
            </div>

            <div className="acn-quadro-titulo">APOIOS (0,1% da mão de obra)</div>
            {equipeAtualOS.filter(m=>m.papel==='apoio').length === 0 ? (
              <div className="acn-fraco">Nenhum apoio ainda.</div>
            ) : (
              <div className="acn-prod-membros">
                {equipeAtualOS.filter(m=>m.papel==='apoio').map(m => (
                  <div key={m.id} className="acn-prod-membro apoio">
                    <span>{m.tecnico_nome}</span>
                    <Botao pequeno variante="discreto" icone={mdiTrashCanOutline} aria-label="Excluir" title="Remover" onClick={()=>removerMembroEquipeOS(m)} />
                  </div>
                ))}
              </div>
            )}
            <div className="acn-prod-add">
              <ColaboradorSelect departamentos={DEPTOS.producao} value={novoApoioNomeOS}
                onChange={nome=>{ setNovoApoioNomeOS(nome); const c=colaboradoresList.find(x=>x.nome===nome); setNovoApoioIdOS(c?.id||null); }}
                placeholder="Adicionar apoio..." className="acn-input" />
              <Botao pequeno variante="primario" icone={mdiPlus} onClick={()=>adicionarMembroEquipeOS('apoio')}>Add</Botao>
            </div>
          </div>
        </JanelaVn>
      )}

      {/* MODAL: Concluir Manutenção */}
      {modalConcluirManu && (
        <JanelaVn nome="Concluir manutenção" tamanho="media" titulo={<>Concluir Manutenção — {modalConcluirManu.numero_os}</>} onFechar={() => setModalConcluirManu(null)}
          rodape={<>
          <Botao variante="primario" icone={mdiCheck} onClick={salvarConclusao}>Concluir manutenção</Botao>
          <Botao onClick={()=>setModalConcluirManu(null)}>Cancelar</Botao>
          </>}>
          <div className="acn-pcp-campos">
            <div className="acn-ajuda">Cliente: {modalConcluirManu.cliente_nome}</div>
            <div className="acn-quadro-titulo">Materiais Utilizados</div>
            <ItemTable
              itens={concluirManuForm.itens_usados}
              setItens={(fn: unknown) => setConcluirManuForm(f=>({...f, itens_usados: typeof fn === 'function' ? fn(f.itens_usados) : fn}))}
            />
            <div>
              <label className="acn-label">Observações</label>
              <textarea className="acn-input" rows={3}
                value={concluirManuForm.observacoes}
                onChange={e=>setConcluirManuForm(f=>({...f,observacoes:e.target.value}))} />
            </div>
          </div>
        </JanelaVn>
      )}

      {/* MODAL: Conferência de Itens (Em Execução — Remota) */}
      {modalItensExecucao && (
        <JanelaVn nome="Conferência de itens" tamanho="media" titulo={<>Conferência de Itens — {modalItensExecucao.numero_os}</>} onFechar={() => setModalItensExecucao(null)}
          rodape={<>
          <Botao variante="primario" icone={mdiContentSaveOutline} onClick={salvarItensExecucao}>Salvar Itens</Botao>
          <Botao onClick={()=>setModalItensExecucao(null)}>Cancelar</Botao>
          </>}>
          <div className="acn-pcp-campos">
            <div className="acn-ajuda">Cliente: {modalItensExecucao.cliente_nome}</div>
            <Faixa tom="info">
              Revise os itens do orçamento: remova os não executados (×) e adicione extras. O SAC visualizará as alterações.
            </Faixa>
            <div className="acn-quadro-titulo">Itens Executados</div>
            <ItemTable itens={itensExecucao} setItens={setItensExecucao} />
          </div>
        </JanelaVn>
      )}
    </>
  );
}
