import { explicarErroDoBanco } from './ErroDoBanco';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { BotaoBaixarArquivo } from './ArquivoPrivadoTela';
import { bancoCadastros as supabase } from './banco';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { ehEu } from './QuemFez';   // 24/11/2026 (plano pessoa por ID, U4): "é meu" olha o ID da pessoa, não o nome
import { ColaboradorSelect } from './ColaboradorSelect';
import { DEPTOS } from './RhDepartamentos';
import Linkify from './Linkify';
import { combinaBusca } from './SearchUtils';
import RichTextInput, { htmlSeguro } from './RichTextInput';
import { confirmar, mostrarAviso } from './Feedback';
import { Botao, Chips, Faixa } from './Interface';
import Icone from './Icone';
import { mdiDomain, mdiEmailOutline, mdiHandshakeOutline, mdiMessageTextOutline, mdiMicrophoneOutline, mdiNoteTextOutline, mdiPaperclip, mdiPencilOutline, mdiPhoneOutline, mdiPlus, mdiTrashCanOutline } from '@mdi/js';
import { AcoesVn, BarraVn, BuscaVn, DadosVn, ParteVn, SeloVn, TituloVn } from './VisualNovo';   // visual novo (etapa 15, 26/12/2026): a lista com a ficha ao lado
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { JanelaVn } from './VisualNovoJanela';
import type { TomVn } from './VisualNovoRegras';
import './visual-novo-op.css';
import './visual-novo-comercial.css';
import { CampoTelefone } from './CampoTelefone';
import { erroDeTelefone, telefoneParaGravar } from './Telefone';
import { perfilComPoderes } from './utils/permissoes';
import { lerPaginado } from './LerPaginado';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Database } from './banco/tipos.cadastros';

type Tabelas = Database['public']['Tables'];
type Contato = Tabelas['crm_contatos']['Row'];
type Interacao = Tabelas['crm_interacoes']['Row'];
type Oportunidade = { id: string; titulo: string | null; funil: string | null; cliente_id: string | null };
type Cliente = { id: string; nome: string };
type FormDoContato = Omit<Contato, 'id' | 'ativo' | 'atualizado_em' | 'criado_em' | 'operador_id' | 'operador_nome_pessoa_id'> & { _cliente_nome?: string };
type FormDaInteracao = { tipo: string; descricao: string; resultado: string; data_interacao: string; oportunidade_id: string | null; audio_url: string | null; transcricao: string };

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const fmtDT = (v: string | null) =>
  v ? new Date(v).toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', year:'2-digit', hour:'2-digit', minute:'2-digit' }) : '—';

const fmtTel = (n: string | null) => {
  if (!n) return null;
  const d = n.replace(/\D/g, '');
  if (d.length === 13) return `+${d.slice(0,2)} (${d.slice(2,4)}) ${d.slice(4,9)}-${d.slice(9)}`;
  if (d.length === 12) return `+${d.slice(0,2)} (${d.slice(2,4)}) ${d.slice(4,8)}-${d.slice(8)}`;
  return n;
};



/** o que cada tipo gravado mostra na tela (o valor gravado não muda) */
const TIPOS: Record<string, { rotulo: string; icone: string }> = {
  ligacao:  { rotulo: 'Ligação', icone: mdiPhoneOutline },
  whatsapp: { rotulo: 'WhatsApp', icone: mdiMessageTextOutline },
  email:    { rotulo: 'E-mail', icone: mdiEmailOutline },
  reuniao:  { rotulo: 'Reunião', icone: mdiHandshakeOutline },
  visita:   { rotulo: 'Visita', icone: mdiDomain },
  outro:    { rotulo: 'Outro', icone: mdiNoteTextOutline },
};
const RESULTADOS: Record<string, { rotulo: string; tom: TomVn }> = {
  positivo: { rotulo: 'Positivo', tom: 'bom' }, neutro: { rotulo: 'Neutro', tom: 'neutro' }, negativo: { rotulo: 'Negativo', tom: 'atencao' },
};

/** escolher um tipo ou resultado conta como mudança na janela (a pergunta de salvar ao clicar fora) */
const avisarMudanca = (e: React.MouseEvent<HTMLElement>) => { if (e.target instanceof Element && e.target.closest('button')) e.currentTarget.dispatchEvent(new CustomEvent('acn:alterado', { bubbles: true, detail: { antes: '', agora: 'escolhido' } })); };

const VAZIO_CONTATO: FormDoContato = {
  nome: '', cargo: '', empresa: '', cliente_id: null, _cliente_nome: '',
  whatsapp: '', email: '', telefone: '', linkedin: '', observacoes: '',
  operador_nome: '', foco_id: '',
};
// 7.x (13/10/2026): o campo "Data e Hora" (datetime-local) é a hora de quem está olhando. Antes o padrão era a hora de Londres (3 h à frente de Brasília) calculada UMA vez, quando a página abriu, e o que a pessoa digitava ia ao banco sem fuso — o banco lia como Londres e a hora aparecia 3 h atrás no histórico.
const agoraLocalInput = () => { const d = new Date(); const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
const localParaIso = (v: string) => { const d = v ? new Date(v) : null; return d && !isNaN(d.getTime()) ? d.toISOString() : new Date().toISOString(); };
const interacaoVazia = (): FormDaInteracao => ({
  tipo: 'whatsapp', descricao: '', resultado: 'positivo',
  data_interacao: agoraLocalInput(),
  oportunidade_id: null, audio_url: null, transcricao: '',
});

// 12e63 (14/10/2026, decidido com o usuário): o banco entrega no máximo 1.000 linhas por consulta e as cinco leituras desta tela não tinham limite próprio —
// passando de 1.000 mensagens, interações ou contatos a tela mostraria só as primeiras 1.000, sem avisar. Agora lê em blocos de 1.000 até acabar (o desempate por "id"
// mantém a ordem estável entre um bloco e outro) e devolve no mesmo formato { data, error } do resto da tela; se qualquer bloco falhar, a leitura inteira conta como falha
// (melhor a faixa "Não foi possível carregar" do que uma lista pela metade que parece completa).
const lerTudo = async (montar: Parameters<typeof lerPaginado>[0]) => {
  try { return { data: await lerPaginado(montar), error: null }; }
  // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
  catch (e: any) { return { data: null, error: { message: e?.message || String(e) } }; }
};

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTE PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
export default function ContactosSection({ currentUser }: { currentUser: UsuarioLogado }) {
  // Ver os contatos de todos e filtrar por operador: só gerentes. As demais funções
  // de gerente (trocar operador) valem para a equipe comercial.
  const veTodos = ['Admin', 'Gerente Comercial'].includes(currentUser?.perfil);
  const isGerente = ['Admin', 'Gerente Comercial'].includes(perfilComPoderes(currentUser));

  // dados
  const [contatos, setContatos]       = useState<Contato[]>([]);
  const [interacoes, setInteracoes]   = useState<Interacao[]>([]);
  const [oportunidades, setOps]       = useState<Oportunidade[]>([]);
  const [clientes, setClientes]       = useState<Cliente[]>([]);
  const [loading, setLoading]         = useState(true);

  // UI
  const [busca, setBusca]             = useState('');
  const [filtroOp, setFiltroOp]       = useState('');
  const [contatoSel, setContatoSel]   = useState<Contato | null>(null);

  // modais
  const [modalContato, setModalContato]     = useState<Partial<Contato> | null>(null); // null=fechado, {}=novo, obj=editar
  const [modalInteracao, setModalInteracao] = useState<{ contato: Contato } | null>(null); // {contato}
  const [formC, setFormC]   = useState({ ...VAZIO_CONTATO });
  const [formI, setFormI]   = useState<FormDaInteracao>(interacaoVazia);
  const [salvando, setSalvando] = useState(false);
  const [transcrevendo, setTranscrevendo] = useState(false);
  const [enviandoAudio, setEnviandoAudio] = useState(false);
  // 7.x (13/10/2026): leitura que falha não pode parecer "lista vazia" — guarda o motivo de cada uma e mostra a faixa com "Tentar de novo"
  const [falhas, setFalhas] = useState<Record<string, string>>({});
  const jaCarregouRef = useRef(false);   // só a primeira carga troca a tela por "Carregando…"; as seguintes (depois de salvar, excluir…) atualizam por baixo, sem piscar
  const salvandoRef = useRef(false);     // trava o clique duplo em "Salvar"
  const audioRef = useRef<HTMLInputElement>(null);

  // ─── carga ───
  const load = useCallback(async () => {
    if (!jaCarregouRef.current) setLoading(true);
    const [r1, r2, r3, r4] = await Promise.all([
      lerTudo(() => supabase.from('crm_contatos').select('*').order('nome').order('id')),
      lerTudo(() => supabase.from('crm_interacoes').select('*').order('data_interacao', { ascending: false }).order('id')),
      lerTudo(() => supabase.from('crm_oportunidades_basico').select('id, titulo, funil, cliente_id').order('titulo').order('id')),   // 7.x: sem o cliente_id o quadro "Oportunidades" do contato nunca aparecia
      lerTudo(() => supabase.from('clientes').select('id, nome').order('nome').order('id')),
    ]);
    // 7.x: a leitura que falha mantém o que já estava na tela (antes virava lista vazia, sem aviso)
    const novas: Record<string, string> = {};
    const aplica = <T,>(r: { data: unknown; error: { message: string } | null }, chave: string, set: (v: T[]) => void) => { if (r.error || !r.data) { novas[chave] = r.error?.message || 'sem resposta'; return; } set(r.data as T[]); };
    aplica(r1, 'contatos', setContatos); aplica(r2, 'interacoes', setInteracoes); aplica(r3, 'oportunidades', setOps); aplica(r4, 'clientes', setClientes);
    setFalhas(novas);
    jaCarregouRef.current = true;
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  // 26/11/2026 (alívio de CPU do Supabase, F0.4 do plano de migração): saiu a assinatura de tempo real desta tabela, que não está na publicação do banco (o aviso nunca chegava; só ocupava o tempo real).

  // 26/11/2026 (decisão do usuário: o WhatsApp não é usado no sistema): saíram as mensagens do WhatsApp, o selo de "não lidas" do menu e o link wa.me; o número do contato continua no cadastro.

  // atualiza contato selecionado quando dados recarregam
  useEffect(() => {
    if (contatoSel) {
      const atualizado = contatos.find(c => c.id === contatoSel.id);
      if (atualizado) setContatoSel(atualizado);
    }
  }, [contatos]);

  // ─── filtros ───
  const contatosFiltrados = contatos.filter(c => {
    if (!veTodos && !ehEu(currentUser, c, 'operador_nome')) return false;
    if (filtroOp && c.operador_nome !== filtroOp) return false;
    if (busca) return combinaBusca([c.nome, c.empresa, c.cargo, c.whatsapp, c.email], busca);
    return true;
  });

  const interacoesContato = (id: string) =>
    interacoes.filter(i => i.contato_id === id).slice(0, 30);
  const opsContato = (c: Contato) =>
    oportunidades.filter(o => o.cliente_id === c.cliente_id && c.cliente_id);

  // ─── operadores únicos (para filtro gerente) ───
  const operadoresUnicos = ([...new Set(contatos.map(c => c.operador_nome).filter(Boolean))] as string[]).sort();

  // ─────────────────────────────────────────────────────────────────────────
  // SALVAR CONTATO
  // ─────────────────────────────────────────────────────────────────────────
  const limpar = (v: string | null | undefined) => (v === '' || v === undefined) ? null : v;

  const salvarContato = async () => {
    if (salvandoRef.current) return;
    if (!formC.nome?.trim()) { mostrarAviso('Informe o nome do contato.', 'atencao'); return; }   // 7.x: antes o botão não fazia nada e não dizia por quê
    // 04/11/2026 (pedido do usuário): telefone e WhatsApp preenchidos precisam ser completos (DDD + número)
    const recusaTel = erroDeTelefone(formC.telefone, 'telefone') || erroDeTelefone(formC.whatsapp, 'WhatsApp');
    if (recusaTel) { mostrarAviso(recusaTel, 'atencao'); return; }
    salvandoRef.current = true; setSalvando(true);
    const p = {
      nome:          formC.nome.trim(),
      cargo:         limpar(formC.cargo),
      empresa:       limpar(formC.empresa),
      cliente_id:    limpar(formC.cliente_id),
      whatsapp:      limpar(formC.whatsapp),
      email:         limpar(formC.email),
      telefone:      limpar(telefoneParaGravar(formC.telefone)),
      linkedin:      limpar(formC.linkedin),
      observacoes:   limpar(formC.observacoes),
      foco_id:       limpar(formC.foco_id),
      operador_nome: formC.operador_nome || currentUser?.nome,
    };
    let erro: Parameters<typeof explicarErroDoBanco>[0] | null = null;
    try {
      if (modalContato?.id) {
        // editar NÃO troca o responsável nem reativa: antes o payload mandava operador_id = quem editava e
        // ativo:true, e um contato desativado voltava a aparecer e mudava de dono (achado em 29/09/2026)
        const r = await supabase.from('crm_contatos').update({ ...p, atualizado_em: new Date().toISOString() }).eq('id', modalContato.id);
        erro = r.error;
      } else {
        const r = await supabase.from('crm_contatos').insert({ ...p, operador_id: currentUser?.id || null, ativo: true }).select().single();
        erro = r.error;
        if (!erro && r.data) setContatoSel(r.data);
      }
    } finally { salvandoRef.current = false; setSalvando(false); }
    // 7.x (13/10/2026): gravação recusada não fecha a janela como se tivesse salvo (antes o erro era ignorado e o contato "sumia" na leitura seguinte)
    if (erro) { mostrarAviso('Não foi possível salvar o contato: ' + explicarErroDoBanco(erro), 'erro'); return; }
    setModalContato(null);
    await load();
  };

  // ─────────────────────────────────────────────────────────────────────────
  // EXCLUIR CONTATO
  // ─────────────────────────────────────────────────────────────────────────
  const excluirContato = async (c: Contato) => {
    // 7.x (13/10/2026): excluir o contato apaga TAMBÉM o histórico de interações dele (o banco apaga em cascata), e a pergunta não dizia isso
    const nInt = interacoes.filter(i => i.contato_id === c.id).length;
    const junto = nInt ? `O histórico de ${nInt} interaç${nInt !== 1 ? 'ões' : 'ão'} dele também será apagado.` : '';
    if (!await confirmar(`Excluir "${c.nome}"?` + (junto ? '\n\n' + junto : ''))) return;
    const { error } = await supabase.from('crm_contatos').delete().eq('id', c.id);
    if (error) { mostrarAviso('Não foi possível excluir o contato: ' + explicarErroDoBanco(error), 'erro'); return; }   // 7.x: antes o erro era ignorado e o contato só "voltava" na leitura seguinte
    if (contatoSel?.id === c.id) setContatoSel(null);
    await load();
  };

  // ─────────────────────────────────────────────────────────────────────────
  // SALVAR INTERAÇÃO
  // ─────────────────────────────────────────────────────────────────────────
  const salvarInteracao = async () => {
    if (salvandoRef.current || !modalInteracao) return;
    if (!formI.descricao?.trim()) { mostrarAviso('Escreva o resumo da interação.', 'atencao'); return; }   // 7.x: antes o botão não fazia nada e não dizia por quê
    salvandoRef.current = true; setSalvando(true);
    let erro: Parameters<typeof explicarErroDoBanco>[0] | null = null;
    try {
      const r = await supabase.from('crm_interacoes').insert({
        ...formI,
        contato_id:    modalInteracao.contato.id,
        operador_nome: currentUser?.nome,
        data_interacao: localParaIso(formI.data_interacao),
      });
      erro = r.error;
    } finally { salvandoRef.current = false; setSalvando(false); }
    // 7.x (13/10/2026): gravação recusada não fecha a janela nem apaga o que foi escrito (antes o erro era ignorado e a interação se perdia)
    if (erro) { mostrarAviso('Não foi possível salvar a interação: ' + explicarErroDoBanco(erro), 'erro'); return; }
    setModalInteracao(null);
    setFormI(interacaoVazia());
    if (audioRef.current) audioRef.current.value = '';
    await load();
  };

  // ─────────────────────────────────────────────────────────────────────────
  // UPLOAD ÁUDIO + TRANSCRIÇÃO
  // ─────────────────────────────────────────────────────────────────────────
  const uploadAudio = async (file: File) => {
    setEnviandoAudio(true);   // 7.x: o botão "Salvar" espera o envio terminar
    try {
      const path = `interacoes/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const { data, error } = await supabase.storage.from('crm-audios').upload(path, file, { upsert: true });
      if (error || !data) { alert('Não foi possível enviar o áudio: ' + explicarErroDeEnvio(error, file)); return; }
      const { data: pub } = supabase.storage.from('crm-audios').getPublicUrl(path);
      setFormI(f => ({ ...f, audio_url: pub?.publicUrl || null }));
    } finally {
      setEnviandoAudio(false);
      if (audioRef.current) audioRef.current.value = '';   // 7.x: depois de um erro, escolher o MESMO arquivo de novo não fazia nada (o campo ficava preenchido)
    }
  };

  const transcreverAudio = async () => {
    if (!formI.audio_url) return;
    setTranscrevendo(true);
    try {
      const { data, error } = await supabase.functions.invoke('transcrever-audio', {
        body: { audio_url: formI.audio_url },
      });
      if (error || !data?.transcricao) throw error || new Error('Sem transcrição');
      setFormI(f => ({ ...f, transcricao: data.transcricao, descricao: f.descricao || data.transcricao }));
    // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
    } catch (e: any) {
      alert('Erro na transcrição: ' + (e ? explicarErroDoBanco(e) : 'Verifique a Edge Function e a chave OpenAI.'));
    }
    setTranscrevendo(false);
  };

  // ─────────────────────────────────────────────────────────────────────────
  // A FICHA DO CONTATO (ao lado da lista)
  // ─────────────────────────────────────────────────────────────────────────
  const registrar = (c: Contato) => { setModalInteracao({ contato: c }); setFormI(interacaoVazia()); };
  const ficha = (c: Contato) => {
    const interacoesC = interacoesContato(c.id);
    const opsC = opsContato(c);
    const dados = [
      { rotulo: 'WhatsApp', valor: c.whatsapp ? fmtTel(c.whatsapp) : null }, { rotulo: 'E-mail', valor: c.email }, { rotulo: 'Telefone', valor: c.telefone },
      { rotulo: 'LinkedIn', valor: c.linkedin && <a href={c.linkedin} target="_blank" rel="noreferrer">{c.linkedin}</a> }, { rotulo: 'Foco ID', valor: c.foco_id },
    ].filter(d => d.valor);
    return (
      <div data-teste="ficha-contato">
        <TituloVn acoes={<Botao variante="discreto" onClick={() => setContatoSel(null)}>Fechar</Botao>} sub={[c.cargo, c.empresa].filter(Boolean).join(' — ') || undefined}>{c.nome}</TituloVn>
        <AcoesVn fim={(veTodos || ehEu(currentUser, c, 'operador_nome')) && <Botao variante="perigo-sec" icone={mdiTrashCanOutline} onClick={() => excluirContato(c)}>Excluir</Botao>}>
          <Botao variante="primario" icone={mdiPlus} onClick={() => registrar(c)}>Registrar contato</Botao>
          <Botao icone={mdiPencilOutline} onClick={() => { setFormC({ ...VAZIO_CONTATO, ...c }); setModalContato(c); }}>Editar</Botao>
        </AcoesVn>
        {dados.length > 0 && <DadosVn dados={dados} />}
        {c.observacoes && <ParteVn titulo="Observações"><div className="acn-crm-ctt-caixa acn-crm-ctt-obs" dangerouslySetInnerHTML={{ __html: htmlSeguro(c.observacoes) }} /></ParteVn>}
        {opsC.length > 0 && (
          <ParteVn titulo={`Oportunidades (${opsC.length})`}>
            <ul className="acn-crm-ctt-caixa acn-crm-ctt-ops">{opsC.map(op => <li key={op.id}><strong>{op.titulo}</strong> <span>{op.funil === 'licitacao' ? 'Licitação' : 'Venda direta'}</span></li>)}</ul>
          </ParteVn>
        )}
        <ParteVn titulo={`Histórico (${interacoesC.length})`} extra={<Botao pequeno icone={mdiPlus} onClick={() => registrar(c)}>Nova interação</Botao>}>
          {interacoesC.length === 0 ? <div className="acn-empty">{falhas.interacoes ? 'Não foi possível carregar o histórico.' : 'Nenhuma interação registrada ainda.'}</div>
            : <ol className="acn-crm-ctt-hist">{interacoesC.map(i => (
              <li key={i.id}>
                <div className="acn-crm-ctt-hist-cab">
                  <strong><Icone path={TIPOS[i.tipo]?.icone || mdiNoteTextOutline} size={16} />{TIPOS[i.tipo]?.rotulo || i.tipo}</strong>
                  {i.resultado && <SeloVn tom={RESULTADOS[i.resultado]?.tom}>{RESULTADOS[i.resultado]?.rotulo || i.resultado}</SeloVn>}
                  <span>{[fmtDT(i.data_interacao), i.operador_nome].filter(Boolean).join(' · ')}</span>
                </div>
                {i.descricao && <div className="acn-crm-ctt-texto"><Linkify text={i.descricao} /></div>}
                {i.transcricao && <div className="acn-crm-ctt-transcricao"><b>Transcrição</b><div className="acn-crm-ctt-texto">{i.transcricao}</div></div>}
                {i.audio_url && !i.transcricao && (
                  <div className="acn-crm-ctt-audio"><a href={i.audio_url} target="_blank" rel="noreferrer">Ouvir áudio</a><BotaoBaixarArquivo valor={i.audio_url} nome="Audio" /></div>
                )}
              </li>
            ))}</ol>}
        </ParteVn>
        <p className="acn-ajuda">Cadastrado por {c.operador_nome || '—'}</p>
      </div>
    );
  };

  const linha = (c: Contato) => {
    const n = interacoes.filter(i => i.contato_id === c.id).length;
    return <ItemVn codigo={c.nome} selo={n > 0 && <SeloVn>{n} {n !== 1 ? 'interações' : 'interação'}</SeloVn>} titulo={[c.cargo, c.empresa].filter(Boolean).join(' · ') || undefined}
      sub={[c.whatsapp && fmtTel(c.whatsapp), c.email, veTodos && c.operador_nome].filter(Boolean).join(' · ') || undefined} />;
  };

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER PRINCIPAL
  // ─────────────────────────────────────────────────────────────────────────
  // o contato aberto continua à vista, e atualizado, mesmo que a busca o esconda ou que seja de outro operador (recém-criado)
  const naLista = contatoSel && !contatosFiltrados.some(c => c.id === contatoSel.id) ? [contatoSel, ...contatosFiltrados] : contatosFiltrados;
  if (loading) return <div className="acn-empty acn-crm-vazio">Carregando contatos...</div>;

  return (
    <div className="acn-crm-ctt" data-teste="contatos">
      <BarraVn direita={<Botao variante="primario" icone={mdiPlus} onClick={() => { setFormC({ ...VAZIO_CONTATO, operador_nome: currentUser?.nome }); setModalContato({}); }}>Novo Contato</Botao>}>
        <BuscaVn valor={busca} onChange={setBusca} dica="Nome, empresa, telefone..." />
        {veTodos && operadoresUnicos.length > 1 && (
          <select className="acn-input" value={filtroOp} onChange={e => setFiltroOp(e.target.value)} aria-label="Operador">
            <option value="">Todos os operadores</option>
            {operadoresUnicos.map(op => <option key={op} value={op}>{op}</option>)}
          </select>
        )}
        <span className="acn-crm-opl-conta">{contatosFiltrados.length} contato{contatosFiltrados.length !== 1 ? 's' : ''}</span>
      </BarraVn>

      {Object.keys(falhas).length > 0 && (
        <div className="acn-crm-faixas">
          <Faixa tom="erro" acao={<Botao pequeno onClick={() => load()}>Tentar de novo</Botao>}>
            Não foi possível carregar {Object.keys(falhas).map(k => ({ contatos: 'os contatos', interacoes: 'as interações', oportunidades: 'as oportunidades', clientes: 'os clientes' }[k])).join(', ')} ({[...new Set(Object.values(falhas))].join('; ')}).
          </Faixa>
        </div>
      )}

      <ListaDetalhe<Contato> itens={naLista} chave={c => String(c.id)} escolhido={contatoSel ? String(contatoSel.id) : null} rotulo="lista de contatos" linha={linha} detalhe={ficha}
        onEscolher={id => setContatoSel(id === null ? null : naLista.find(c => String(c.id) === id) || null)}
        avisoFora={falhas.contatos ? null : undefined}
        aviso={contatosFiltrados.length ? undefined : <div className="acn-empty">{busca ? 'Nenhum contato encontrado.' : falhas.contatos ? 'Não foi possível carregar os contatos.' : 'Nenhum contato cadastrado ainda.'}</div>}
        semEscolha={contatosFiltrados.length ? 'Escolha um contato para ver os dados e o histórico.' : ' '} />

      {/* ══════ CRIAR/EDITAR CONTATO ══════ */}
      {modalContato !== null && (
        <JanelaVn titulo={modalContato?.id ? 'Editar Contato' : 'Novo Contato'} tamanho="media" className="acn-jop-form acn-crm-ctt-jan" onFechar={() => setModalContato(null)}
          rodape={<>
            <Botao variante="primario" onClick={salvarContato} disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar Contato'}</Botao>
            <Botao onClick={() => setModalContato(null)}>Cancelar</Botao>
          </>}>
            <div className="acn-ctt-grade">
              {/* Nome */}
              <div className="acn-ctt-larga">
                <div className="acn-label">Nome *</div>
                <input value={formC.nome||''} placeholder="Nome completo"
                  onChange={e => setFormC(f => ({...f, nome:e.target.value}))}
                  className="acn-input"
                />
              </div>

              {/* Cargo */}
              <div>
                <div className="acn-label">Cargo</div>
                <input value={formC.cargo||''} placeholder="Ex: Diretor de Compras"
                  onChange={e => setFormC(f => ({...f, cargo:e.target.value}))}
                  className="acn-input"
                />
              </div>

              {/* Empresa */}
              <div>
                <div className="acn-label">Empresa / Órgão</div>
                <input value={formC.empresa||''} placeholder="Ex: Prefeitura de SP"
                  onChange={e => setFormC(f => ({...f, empresa:e.target.value}))}
                  className="acn-input"
                />
              </div>

              {/* Cliente vinculado */}
              <div className="acn-ctt-larga">
                <div className="acn-label">Vincular a Cliente Cadastrado (opcional)</div>
                <select value={formC.cliente_id||''} onChange={e => setFormC(f => ({...f, cliente_id: e.target.value||null}))}
                  className="acn-input">
                  <option value="">— Sem vínculo —</option>
                  {clientes.map(cl => <option key={cl.id} value={cl.id}>{cl.nome}</option>)}
                </select>
              </div>

              {/* WhatsApp */}
              <div>
                <div className="acn-label">WhatsApp (DDD + número)</div>
                <CampoTelefone whatsapp valor={formC.whatsapp||''} placeholder="(11) 98765-4321"
                  onChange={v => setFormC(f => ({...f, whatsapp:v}))}
                  className="acn-input"
                />
              </div>

              {/* E-mail */}
              <div>
                <div className="acn-label">E-mail</div>
                <input type="email" value={formC.email||''} placeholder="contato@empresa.com"
                  onChange={e => setFormC(f => ({...f, email:e.target.value}))}
                  className="acn-input"
                />
              </div>

              {/* Telefone */}
              <div>
                <div className="acn-label">Telefone fixo</div>
                <CampoTelefone valor={formC.telefone||''} placeholder="(11) 3000-0000"
                  onChange={v => setFormC(f => ({...f, telefone:v}))}
                  className="acn-input"
                />
              </div>

              {/* LinkedIn */}
              <div>
                <div className="acn-label">LinkedIn</div>
                <input value={formC.linkedin||''} placeholder="https://linkedin.com/in/..."
                  onChange={e => setFormC(f => ({...f, linkedin:e.target.value}))}
                  className="acn-input"
                />
              </div>

              {/* Operador */}
              {isGerente && (
                <div className="acn-ctt-larga">
                  <div className="acn-label">Operador Responsável</div>
                  <ColaboradorSelect departamentos={DEPTOS.comercial}
                    value={formC.operador_nome||''}
                    onChange={v => setFormC(f => ({...f, operador_nome:v}))}
                    placeholder="Selecione o operador"
                  />
                </div>
              )}

              {/* Observações */}
              <div className="acn-ctt-larga">
                <div className="acn-label">Observações</div>
                <RichTextInput value={formC.observacoes||''} placeholder="Notas importantes sobre este contato... (selecione um trecho pra formatar)"
                  onChange={(html: string) => setFormC(f => ({...f, observacoes:html}))}
                  minHeight={60}
                />
              </div>

              {/* Foco ID */}
              <div className="acn-ctt-larga">
                <div className="acn-label">
                  Foco ID <span className="acn-ctt-rot-dica">(integração futura)</span>
                </div>
                <input value={formC.foco_id||''} placeholder="ID do contato no Sistema Foco"
                  onChange={e => setFormC(f => ({...f, foco_id:e.target.value}))}
                  className="acn-input"
                />
              </div>
            </div>
        </JanelaVn>
      )}

      {/* ══════ REGISTRAR INTERAÇÃO ══════ */}
      {modalInteracao && (
        <JanelaVn titulo="Registrar Interação" sub={<>Contato: <strong>{modalInteracao.contato?.nome}</strong></>} tamanho="media" className="acn-jop-form acn-crm-ctt-jan" onFechar={() => setModalInteracao(null)}
          rodape={<>
            <Botao variante="primario" onClick={salvarInteracao} disabled={salvando || enviandoAudio}>{salvando ? 'Salvando...' : 'Salvar Interação'}</Botao>
            <Botao onClick={() => setModalInteracao(null)}>Cancelar</Botao>
          </>}>
          <div onClick={avisarMudanca}>
            <div className="acn-label">Tipo de Interação</div>
            <Chips rotulo="Tipo de Interação" ativo={formI.tipo} onChange={t => setFormI(f => ({ ...f, tipo: t }))} itens={Object.entries(TIPOS).map(([id, x]) => ({ id, rotulo: x.rotulo, icone: x.icone }))} />
          </div>
          <div onClick={avisarMudanca}>
            <div className="acn-label">Resultado</div>
            <Chips rotulo="Resultado" ativo={formI.resultado} onChange={r => setFormI(f => ({ ...f, resultado: r }))} itens={Object.entries(RESULTADOS).map(([id, x]) => ({ id, rotulo: x.rotulo }))} />
          </div>
          <div className="acn-grade-2">
            <div>
              <label className="acn-label" htmlFor="ctt-quando">Data e Hora</label>
              <input id="ctt-quando" className="acn-input" type="datetime-local" value={formI.data_interacao} onChange={e => setFormI(f => ({ ...f, data_interacao: e.target.value }))} />
            </div>
            <div>
              <label className="acn-label" htmlFor="ctt-oportunidade">Vincular a Oportunidade (opcional)</label>
              <select id="ctt-oportunidade" className="acn-input" value={formI.oportunidade_id || ''} onChange={e => setFormI(f => ({ ...f, oportunidade_id: e.target.value || null }))}>
                <option value="">— Sem vínculo —</option>
                {oportunidades.map(op => <option key={op.id} value={op.id}>{op.titulo}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="acn-label" htmlFor="ctt-resumo">Resumo da interação *</label>
            <textarea id="ctt-resumo" className="acn-input" rows={4} value={formI.descricao} placeholder="O que foi conversado? Qual o próximo passo?" onChange={e => setFormI(f => ({ ...f, descricao: e.target.value }))} />
          </div>
          <div>
            <div className="acn-label">Áudio da conversa (opcional)</div>
            <div className="acn-crm-ctt-audio">
              <label className={'acn-b acn-b-secundario acn-crm-ctt-anexar' + (enviandoAudio ? ' ocupado' : '')}>
                <Icone path={mdiPaperclip} size={16} />{enviandoAudio ? 'Enviando áudio…' : 'Anexar áudio'}
                <input ref={audioRef} type="file" accept="audio/*" disabled={enviandoAudio} hidden onChange={e => { if (e.target.files?.[0]) uploadAudio(e.target.files[0]); }} />
              </label>
              {formI.audio_url && <>
                <SeloVn tom="bom">Áudio enviado</SeloVn>
                <Botao icone={mdiMicrophoneOutline} onClick={transcreverAudio} disabled={transcrevendo}>{transcrevendo ? 'Transcrevendo...' : 'Transcrever (IA)'}</Botao>
              </>}
            </div>
            {formI.transcricao && <div className="acn-crm-ctt-transcricao"><b>Transcrição</b><div className="acn-crm-ctt-texto">{formI.transcricao}</div></div>}
          </div>
        </JanelaVn>
      )}
    </div>
  );
}
