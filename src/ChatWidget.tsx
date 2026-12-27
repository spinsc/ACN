import { intervaloVisivel } from './IntervaloVisivel';
import { BotaoBaixarArquivo } from './ArquivoPrivadoTela';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { confirmarRemocao } from './Feedback';
import { bancoChat as supabase } from './banco';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { enviarArquivoPrivado, useUrlDoArquivo, abrirArquivo } from './ArquivoPrivado';   // 26/11/2026 (Etapa 17, onda 5b): o anexo do chat mora no bucket PRIVADO, só os membros da sala o leem
import Linkify from './Linkify';
import { normalizarBusca, combinaBusca, buscarPorPalavras } from './SearchUtils';
import { confirmar, mostrarAviso } from './Feedback';
import { Botao, Faixa } from './Interface';
import { BuscaVn, ParteVn } from './VisualNovo';
import { JanelaVn } from './VisualNovoJanela';
import { comoBotao } from './VisualNovoPaineis';
import Icone from './Icone';
import {
  mdiAccountGroupOutline, mdiAccountMultiplePlusOutline, mdiArrowLeft, mdiArrowRight, mdiBellOffOutline, mdiBellOutline, mdiBriefcaseOutline, mdiCancel, mdiClose,
  mdiFileDocumentOutline, mdiGavel, mdiLinkVariant, mdiLogout, mdiMessageTextOutline, mdiPaperclip, mdiSend, mdiTrashCanOutline,
} from '@mdi/js';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Database } from './banco/tipos.chat';

type Membro = { id: string; nome?: string };
type Sala = Pick<Database['public']['Tables']['chat_salas']['Row'], 'id' | 'nome' | 'tipo' | 'membros'> & Partial<Database['public']['Tables']['chat_salas']['Row']>;
/** `_temp` = a bolha de quem está enviando, antes de o banco confirmar */
type Mensagem = Partial<Database['public']['Tables']['chat_mensagens']['Row']> & { id: string; _temp?: boolean };
/** o que a leitura do selo traz: toda mensagem gravada tem sala e hora */
type MensagemLida = Mensagem & { sala_id: string; criado_em: string };
type Pessoa = { id: string; nome: string; email: string | null; perfil: string | null };
type AvisoDeMensagem = { sala: Sala; remetente_nome: string | null | undefined; texto: string };
/** o recado do canal ao vivo: só números, a mensagem se lê no banco */
type AvisoAoVivo = { msg_id: string; sender_id: string; membros?: Membro[] };
/** um card do CRM ou uma licitação achada para compartilhar */
type RegistroAchado = { id: string; numero?: string | null; nome_projeto?: string | null; orgao?: string | null; titulo?: string | null };

const BROADCAST_CH = 'acn-chat-v1';

// Contextos com deep-link já funcionando (window.__acnDeepLink + acn:abrir-registro)
// que dá pra compartilhar via chat com abertura direta no processo.
// 7.x (13/10/2026): a busca passou a usar as colunas "_norm" (sem acento) e o utilitário do projeto, que também tira os caracteres que quebram o filtro do banco.
const REF_TIPOS = [
  { contexto: 'licitacao', aba: 'licitacoes', tabela: 'licitacoes',        campos: 'id,numero,nome_projeto,orgao', colunasBusca: ['nome_projeto_norm', 'orgao_norm'], label: (r: RegistroAchado) => `${r.numero || '—'} — ${r.nome_projeto || r.orgao || ''}`, icone: mdiGavel },
  { contexto: 'crm',       aba: 'crm',        tabela: 'crm_oportunidades', campos: 'id,titulo,orgao',              colunasBusca: ['titulo_norm', 'orgao_norm'],       label: (r: RegistroAchado) => r.titulo || r.orgao || '—', icone: mdiBriefcaseOutline },
];
type Resultado = RegistroAchado & { _tipo: (typeof REF_TIPOS)[number] };

// 12e62 (13/10/2026): o tamanho e o tom saem por atributo (data-t, data-tom) e o desenho fica no design.css — antes eram estilos soltos aqui dentro.
function Avatar({ nome, size = 26, tom }: { nome?: string; size?: number; tom?: string }) {
  return <span className="acn-chat-av" data-t={size} data-tom={tom}>{(nome || '?')[0].toUpperCase()}</span>;
}

function GroupIcon({ size = 26 }: { size?: number }) {
  return <span className="acn-chat-gi" data-t={size}><Icone path={mdiAccountGroupOutline} size={Math.round(size * .6)} /></span>;
}

// Imagem do anexo: o endereço assinado chega depois do primeiro desenho da tela (o arquivo é privado); o clique pede um endereço novo.
function ImagemDoChat({ valor, nome }: { valor: string; nome?: string }) {
  const url = useUrlDoArquivo(valor);
  if (url === undefined) return <div className="acn-chat-img"><span className="acn-fraco">…</span></div>;
  if (!url) return <div className="acn-chat-arq"><span className="acn-chat-arq-nome">Imagem indisponível agora</span></div>;
  return (
    <span className="acn-arq acn-arq-foto">
      <a className="acn-chat-img" href={url} target="_blank" rel="noreferrer" onClick={(e) => { e.preventDefault(); abrirArquivo(valor); }}>
        <img src={url} alt={nome} />
      </a>
      <BotaoBaixarArquivo valor={valor} nome={nome} />
    </span>
  );
}

export default function ChatWidget({ currentUser, onNavigate }: { currentUser: UsuarioLogado; onNavigate?: (aba: string) => void }) {
  // ── State ─────────────────────────────────────────────────────────────────
  const [aberto, setAberto]       = useState(false);
  const [view, setView]           = useState<'lista' | 'sala'>('lista');
  const [salas, setSalas]         = useState<Sala[]>([]); // diretos + grupos, unificado
  const [usuarios, setUsuarios]   = useState<Pessoa[]>([]);
  const [ausentesNomes, setAusentesNomes] = useState<Set<string>>(new Set());
  const [salaAtiva, setSalaAtiva] = useState<Sala | null>(null);
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [ultimasMsg, setUltimasMsg] = useState<Record<string, Mensagem>>({});
  const [texto, setTexto]         = useState('');
  const [naoLidas, setNaoLidas]   = useState(0);
  const [naoLidasPorSala, setNaoLidasPorSala] = useState<Record<string, number>>({});
  const [enviando, setEnviando]   = useState(false);
  const [toast, setToast]         = useState<AvisoDeMensagem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [mutado, setMutado]       = useState(() => localStorage.getItem('acn_chat_muted') === '1');
  const [busca, setBusca]         = useState('');

  // Fase 2 — grupos
  const [modalNovoGrupo, setModalNovoGrupo] = useState(false);
  const [novoGrupoNome, setNovoGrupoNome]   = useState('');
  const [novoGrupoMembros, setNovoGrupoMembros] = useState<Set<string>>(new Set());
  const [modalInfoGrupo, setModalInfoGrupo] = useState(false);
  const [addMembroBusca, setAddMembroBusca] = useState('');

  // Fase 4 — anexo
  const [enviandoAnexo, setEnviandoAnexo] = useState(false);
  const anexoInputRef = useRef<HTMLInputElement>(null);

  // Fase 5 — compartilhar processo
  const [modalCompartilhar, setModalCompartilhar] = useState(false);
  const [compartilharBusca, setCompartilharBusca] = useState('');
  const [compartilharResultados, setCompartilharResultados] = useState<Resultado[]>([]);
  const [compartilharBuscando, setCompartilharBuscando] = useState(false);
  const [compartilharErro, setCompartilharErro] = useState<string | null>(null);

  // 7.x (13/10/2026) — falhas que antes passavam em silêncio: a leitura que falha não pode parecer "lista vazia" nem "conversa nova".
  const [erroSalas, setErroSalas]         = useState<string | null>(null);
  const [erroUsuarios, setErroUsuarios]   = useState<string | null>(null);
  const [erroMensagens, setErroMensagens] = useState<string | null>(null);
  const [criandoGrupo, setCriandoGrupo]   = useState(false);

  // ── Refs ──────────────────────────────────────────────────────────────────
  const erroSalasRef      = useRef<string | null>(null);   // a leitura de 5 em 5 s tenta de novo sozinha enquanto estiver com erro
  const erroUsuariosRef   = useRef<string | null>(null);
  const criandoGrupoRef   = useRef(false);                 // trava o clique duplo em "Criar Grupo"
  const abrindoConversaRef = useRef(false);                // trava o clique duplo numa pessoa da lista "Nova conversa"
  const buscaSeqRef       = useRef(0);                     // descarta a resposta de uma busca que já foi superada por outra
  const endRef       = useRef<HTMLDivElement>(null);
  const inputRef     = useRef<HTMLInputElement>(null);
  const salaAtivaRef = useRef<Sala | null>(null);
  const salasRef      = useRef<Sala[]>([]);
  const broadcastRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const prevCountRef = useRef(-1);
  const mutadoRef    = useRef(mutado);

  const uid   = String(currentUser?.id   ?? currentUser?.email ?? 'anon');
  const unome = currentUser?.nome || currentUser?.email || 'Usuário';

  // ── Helpers ───────────────────────────────────────────────────────────────
  const lrKey       = (salaId: string) => `acn_lr_${uid}_${salaId}`;
  const getLastRead = (salaId: string) => localStorage.getItem(lrKey(salaId)) || '1970-01-01T00:00:00Z';
  const markRead    = (salaId: string, msgTs?: string) => {
    const ts = msgTs
      ? new Date(new Date(msgTs).getTime() + 1000).toISOString()
      : new Date(Date.now() + 2000).toISOString();
    localStorage.setItem(lrKey(salaId), ts);
  };
  /**
   * Só no PRIMEIRO uso do chat neste navegador tudo nasce como lido (senão o histórico inteiro viraria "não lida"). Depois disso, conversa sem marca é conversa que a pessoa ainda
   * não abriu: conta. Antes toda conversa sem marca era marcada ao entrar, e a que chegou com a pessoa fora nunca aparecia no número (27/12/2026).
   */
  const jaUsavaRef = useRef<boolean | null>(null);   // decidido ao montar, antes de qualquer marca desta vez
  if (jaUsavaRef.current === null) jaUsavaRef.current = Object.keys(localStorage).some(k => k.startsWith(lrKey('')));
  const prepararLidas = (lista: Sala[]) => {
    const marca = `acn_chat_usado_${uid}`;
    if (localStorage.getItem(marca)) return;
    if (!jaUsavaRef.current) for (const s of lista) markRead(s.id);
    localStorage.setItem(marca, '1');
  };
  /** As mensagens dos outros que a pessoa ainda não leu (a lista vem da mais nova para a mais velha). Quem respondeu já leu o que veio antes: a marca de lido é de cada navegador, e a conversa respondida em outro computador contava aqui. */
  const naoLidasDe = (todas: MensagemLida[]) => {
    const respondi = new Set<string>();
    return todas.filter(m => {
      if (String(m.remetente_id) === uid) { respondi.add(m.sala_id); return false; }
      return !respondi.has(m.sala_id) && m.criado_em > getLastRead(m.sala_id);
    });
  };

  const nomeDireto = (sala: Sala) => {
    const membros = sala?.membros || [];
    const outros  = membros.filter((m: Membro) => String(m.id) !== uid);
    if (outros.length > 0) return outros[0].nome || 'Conversa';
    return membros.map((m: Membro) => m.nome).join(' ↔ ') || 'Conversa';
  };
  const nomeSala  = (sala: Sala) => sala?.tipo === 'grupo' ? (sala.nome || 'Grupo') : nomeDireto(sala);
  const souAdmin  = (sala: Sala) => sala?.tipo === 'grupo' && String(sala.criado_por) === uid;

  const fmtHora = (d: unknown) =>
    d ? new Date(d as string).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';

  const fmtHoraLista = (d: unknown) => {
    if (!d) return '';
    const dt = new Date(d as string), hoje = new Date();
    if (dt.toDateString() === hoje.toDateString()) return fmtHora(d);
    const ontem = new Date(hoje); ontem.setDate(hoje.getDate() - 1);
    if (dt.toDateString() === ontem.toDateString()) return 'Ontem';
    const diffDias = Math.floor((hoje.getTime() - dt.getTime()) / 86400000);
    if (diffDias < 7) return dt.toLocaleDateString('pt-BR', { weekday: 'short' });
    return dt.toLocaleDateString('pt-BR');
  };

  const fmtData = (d: unknown) => {
    if (!d) return '';
    const dt = new Date(d as string), hoje = new Date();
    if (dt.toDateString() === hoje.toDateString()) return 'Hoje';
    const ontem = new Date(hoje); ontem.setDate(hoje.getDate() - 1);
    if (dt.toDateString() === ontem.toDateString()) return 'Ontem';
    return dt.toLocaleDateString('pt-BR');
  };

  const agrupar = () => {
    const g: { data: string; msgs: Mensagem[] }[] = [];
    mensagens.forEach(m => {
      const d = fmtData(m.criado_em);
      const u = g[g.length - 1];
      if (!u || u.data !== d) g.push({ data: d, msgs: [m] });
      else u.msgs.push(m);
    });
    return g;
  };

  // Apagar "para todos" (pedido do usuário em 05/10/2026, como o WhatsApp): só quem enviou, e só enquanto a mensagem é recente (48 h).
  // A mensagem não sai do banco — fica marcada (apagada_em / anexo_apagado_em) e a tela mostra "mensagem apagada" para todos.
  const JANELA_APAGAR_MS = 48 * 60 * 60 * 1000;
  const podeApagar = (m: Mensagem) => !m._temp && !m.apagada_em && String(m.remetente_id) === uid
    && (Date.now() - new Date(m.criado_em ?? 0).getTime()) <= JANELA_APAGAR_MS;
  const apagarMensagem = async (m: Mensagem, soAnexo = false) => {
    if (!podeApagar(m)) { mostrarAviso('Só dá para apagar a sua mensagem em até 2 dias depois de enviada.', 'atencao'); return; }
    const pergunta = soAnexo
      ? `Apagar só o anexo "${m.anexo_nome || ''}" para todos?\n\nO texto da mensagem continua.`
      : 'Apagar esta mensagem para todos?\n\nAs outras pessoas passam a ver "Esta mensagem foi apagada".';
    if (!await confirmar(pergunta)) return;
    const agora = new Date().toISOString();
    const marca = soAnexo ? { anexo_apagado_em: agora } : { apagada_em: agora, apagada_por: uid };
    const { error } = await supabase.from('chat_mensagens').update(marca).eq('id', m.id).eq('remetente_id', uid);
    if (error) { mostrarAviso('Não foi possível apagar: ' + error.message, 'erro'); return; }
    setMensagens(prev => prev.map((x) => x.id === m.id ? { ...x, ...marca } : x));
    atualizarContadorEPreview();
  };

  // Texto de prévia da última mensagem (estilo WhatsApp: "Você: ...", anexo/
  // referência viram um rótulo curto em vez do texto cru).
  const previewMsg = (m: Mensagem) => {
    if (!m) return '';
    const prefixo = String(m.remetente_id) === uid ? 'Você: ' : '';
    if (m.apagada_em) return `${prefixo}Mensagem apagada`;
    if (m.ref_desc) return `${prefixo}Processo: ${m.ref_desc}`;
    if (m.anexo_nome) return `${prefixo}Anexo: ${m.anexo_nome}`;
    return `${prefixo}${m.texto || ''}`;
  };

  // ── Dados derivados ───────────────────────────────────────────────────────
  const buscaL = normalizarBusca(busca);

  // Lista unificada (diretos + grupos), ordenada por atividade mais recente
  // primeiro — igual WhatsApp. O badge/negrito continuam sinalizando não-lida,
  // mas não reordenam mais a lista.
  const salasOrdenadas = [...salas]
    .filter(s => !busca || combinaBusca(nomeSala(s), busca))
    .sort((a, b) => {
      const ta = ultimasMsg[a.id]?.criado_em || a.criado_em || '';
      const tb = ultimasMsg[b.id]?.criado_em || b.criado_em || '';
      return tb.localeCompare(ta);
    });

  // IDs de usuários que já têm DM ativa com o usuário atual
  const idsComDM = new Set(
    salas.filter(s => s.tipo === 'direto').flatMap(d =>
      (d.membros || []).map((m: Membro) => String(m.id)).filter((id: string) => id !== uid)
    )
  );

  // Usuários visíveis no chat: nunca eu mesmo, nunca afastado/férias.
  const usuariosVisiveis = usuarios.filter(u => !ausentesNomes.has((u.nome || '').trim().toUpperCase()));

  // Usuários para "Nova conversa": exclui quem já tem DM, filtra pela busca
  const usuariosParaNovaDM = usuariosVisiveis.filter(u => {
    const id = String(u.id || u.email);
    if (idsComDM.has(id)) return false;
    if (!busca) return true;
    return combinaBusca([u.nome, u.email], busca);
  });

  // ── Sync refs ─────────────────────────────────────────────────────────────
  useEffect(() => { salasRef.current  = salas;  }, [salas]);
  useEffect(() => { mutadoRef.current = mutado; }, [mutado]);

  // ── Sirene via Web Audio API ──────────────────────────────────────────────
  const playAlerta = useCallback(() => {
    if (mutadoRef.current) return;
    try {
      const ctx  = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sawtooth';
      const t = ctx.currentTime;
      osc.frequency.setValueAtTime(400, t);
      osc.frequency.linearRampToValueAtTime(900, t + 0.35);
      osc.frequency.linearRampToValueAtTime(400, t + 0.75);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.05);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.68);
      gain.gain.linearRampToValueAtTime(0, t + 0.78);
      osc.start(t); osc.stop(t + 0.78);
      osc.onended = () => ctx.close();
    } catch {}
  }, []);

  // Auto-dismiss toast após 8s
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 8000);
    return () => clearTimeout(t);
  }, [toast?.sala?.id, toast?.texto]);

  // Auto-scroll
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [mensagens]);

  // Focus ao entrar na sala
  useEffect(() => {
    if (view === 'sala') setTimeout(() => inputRef.current?.focus(), 80);
  }, [view, salaAtiva]);

  // ── Contar não-lidas + montar prévia da última mensagem por sala ───────────
  // Uma única busca serve pros dois: não conta mensagem de sala que não é
  // minha (antes buscava chat_mensagens inteiro sem filtro de sala — qualquer
  // conversa nunca aberta, inclusive de outras pessoas, contava como "não
  // lida" e o bullet nunca zerava de verdade).
  const atualizarContadorEPreview = useCallback(async (lista?: Mensagem[]) => {
    const idsMinhasSalas = salasRef.current.map((s) => s.id);
    if (idsMinhasSalas.length === 0) { setNaoLidas(0); setNaoLidasPorSala({}); setUltimasMsg({}); return erroSalasRef.current ? -1 : 0; }   // sem ter lido as conversas não há referência
    let data = lista;
    if (!data) {
      const res = await supabase.from('chat_mensagens')
        .select('id,sala_id,remetente_id,remetente_nome,texto,anexo_nome,ref_desc,criado_em,apagada_em')
        .in('sala_id', idsMinhasSalas)
        .order('criado_em', { ascending: false })
        .limit(500);
      // 7.x (13/10/2026): leitura que falha não zera o contador (antes o selo sumia e, na volta, o aviso e o som disparavam de novo por mensagens já conhecidas); -1 = "sem referência ainda".
      if (res.error || !res.data) return -1;
      data = res.data;
    }
    const porSala: Record<string, number> = {};
    const previews: Record<string, Mensagem> = {};
    let total = 0;
    for (const m of data as MensagemLida[]) if (!previews[m.sala_id]) previews[m.sala_id] = m; // primeira ocorrência = mais recente (desc)
    for (const m of naoLidasDe(data as MensagemLida[])) { porSala[m.sala_id] = (porSala[m.sala_id] || 0) + 1; total++; }
    setNaoLidas(total);
    setNaoLidasPorSala(porSala);
    setUltimasMsg(prev => ({ ...prev, ...previews }));
    return total;
  }, [uid]);

  // ── Polling badge ─────────────────────────────────────────────────────────
  const verificarNovas = useCallback(async () => {
    // 7.x (13/10/2026): se a lista de conversas ou de pessoas falhou ao carregar, tenta de novo a cada volta (antes ficava vazia até recarregar a página).
    // 27/12/2026: espera a lista voltar. Sem isto a volta seguinte contava zero e, na outra, mensagem antiga tocava o aviso de mensagem nova.
    if (erroSalasRef.current) { await fetchSalas(); if (erroSalasRef.current) return; }
    if (erroUsuariosRef.current) fetchUsuarios();
    const idsMinhasSalas = salasRef.current.map(s => s.id);
    if (idsMinhasSalas.length === 0) { setNaoLidas(0); setNaoLidasPorSala({}); prevCountRef.current = 0; return; }
    const { data, error } = await supabase.from('chat_mensagens')
      .select('id,sala_id,remetente_id,remetente_nome,texto,anexo_nome,ref_desc,criado_em,apagada_em')
      .in('sala_id', idsMinhasSalas)
      .order('criado_em', { ascending: false })
      .limit(500);
    if (error || !data) return;   // 7.x: leitura que falha mantém o contador que já estava (ver atualizarContadorEPreview)

    const todas = data as MensagemLida[];
    const previews: Record<string, Mensagem> = {};
    for (const m of todas) if (!previews[m.sala_id!]) previews[m.sala_id!] = m;
    setUltimasMsg(prev => ({ ...prev, ...previews }));

    const naoLidasList = naoLidasDe(todas);
    const count = naoLidasList.length;

    const porSala: Record<string, number> = {};
    for (const m of naoLidasList) porSala[m.sala_id!] = (porSala[m.sala_id!] || 0) + 1;
    setNaoLidas(count);
    setNaoLidasPorSala(porSala);

    if (prevCountRef.current >= 0 && count > prevCountRef.current && naoLidasList.length > 0) {
      const latest = naoLidasList[0];
      if (!salaAtivaRef.current || salaAtivaRef.current.id !== latest.sala_id) {
        const sala = salasRef.current.find((s) => s.id === latest.sala_id);
        if (sala) {
          setToast({ sala, remetente_nome: latest.remetente_nome, texto: latest.texto || latest.anexo_nome || latest.ref_desc || '' });   // 7.x: mensagem só com anexo ou processo também diz o que é (o aviso que chega pelo canal ao vivo já dizia)
          playAlerta();
        }
      }
    }
    prevCountRef.current = count;
  }, [uid, playAlerta]);

  // ── Inicialização ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!currentUser) return;

    const init = async () => {
      await fetchSalas();
      fetchUsuarios();
      fetchAusentes();
      const n = await atualizarContadorEPreview();
      prevCountRef.current = n;
    };
    init();

    broadcastRef.current = supabase.channel(BROADCAST_CH)
      .on('broadcast', { event: 'nova_msg' }, async ({ payload }: { payload: AvisoAoVivo }) => {
        if (String(payload.sender_id) === uid) return;

        const membro = (payload.membros || []).some((m: Membro) => String(m.id) === uid);
        if (!membro) return; // não é uma conversa minha — ignora completamente
        // 26/11/2026 (pacote de segurança S6): o aviso não traz mais o conteúdo (o canal é alcançável com a chave pública, que está no site);
        // a mensagem é lida no banco pelo número, e o banco exige ter entrado no sistema. O aviso de quem ainda está com a versão antiga
        // aberta traz o texto, mas ele também é ignorado: vale o que está no banco.
        const { data: msg } = await supabase.from('chat_mensagens').select('*').eq('id', payload.msg_id).maybeSingle();
        fetchSalas();
        if (!msg) { atualizarContadorEPreview(); return; }   // leitura que falhou: a consulta periódica do selo e da conversa aberta acha depois

        if (salaAtivaRef.current?.id === msg.sala_id) {
          setMensagens(prev => {
            if (prev.find((m) => m.id === msg.id)) return prev;
            markRead(msg.sala_id!, msg.criado_em!);
            atualizarContadorEPreview();
            return [...prev, msg];
          });
          return;
        }

        const sala = salasRef.current.find((s) => s.id === msg.sala_id)
          || { id: msg.sala_id!, nome: null, tipo: 'direto', membros: payload.membros || [] };

        setToast({ sala, remetente_nome: msg.remetente_nome, texto: msg.texto || msg.anexo_nome || msg.ref_desc || '' });
        playAlerta();
        setNaoLidas(prev => { const n = prev + 1; if (prevCountRef.current >= 0) prevCountRef.current = n; return n; });   // sem referência ainda (-1): a próxima contagem é que vira referência
        setNaoLidasPorSala(prev => ({ ...prev, [msg.sala_id!]: (prev[msg.sala_id!] || 0) + 1 }));
      })
      .subscribe();

    return () => { broadcastRef.current?.unsubscribe(); };
  }, [currentUser?.id]);

  // Polling badge a cada 5s
  useEffect(() => {
    if (!currentUser) return;
    const t = intervaloVisivel(verificarNovas, 30000); // 12/11/2026: era 5 s; o aviso de mensagem nova chega ao vivo pelo canal (broadcast), isto é só rede de segurança
    return () => clearInterval(t);
  }, [currentUser?.id, verificarNovas]);

  // Polling mensagens na sala aberta a cada 2s
  useEffect(() => {
    if (!salaAtiva || !aberto) return;
    const salaId = salaAtiva.id;
    const t = intervaloVisivel(async () => {
      const { data, error } = await supabase.from('chat_mensagens')
        .select('*').eq('sala_id', salaId).order('criado_em');
      if (error || !data) return;
      setErroMensagens(null);   // 7.x: a leitura voltou — some a faixa de "não foi possível carregar as mensagens"
      setMensagens(prev => {
        const real = prev.filter((m) => !m._temp);
        // Assinatura: quantas mensagens e quantas apagadas (mensagem ou anexo). Apagar não muda a contagem, então só ela não bastava (05/10/2026).
        const assinatura = (l: Mensagem[]) => l.length + ':' + l.filter((m) => m.apagada_em || m.anexo_apagado_em).length;
        if (assinatura(data) === assinatura(real) || data.length < real.length) return prev;
        const ultima = data.at(-1);
        if (data.length > real.length) markRead(salaId, ultima?.criado_em as string | undefined);
        atualizarContadorEPreview();
        return data;
      });
    }, 6000); // 12/11/2026: era 2 s; a mensagem nova da sala aberta já entra pelo canal ao vivo
    return () => clearInterval(t);
  }, [salaAtiva?.id, aberto]);

  // ── Fetches ───────────────────────────────────────────────────────────────
  // Sempre filtra pelas conversas que o usuário realmente participa — mesmo
  // Admin só vê as próprias, nunca as DMs/grupos alheios.
  const fetchSalas = async (): Promise<Sala[]> => {
    const { data, error } = await supabase.from('chat_salas').select('*').in('tipo', ['direto', 'grupo']);
    // 7.x (13/10/2026): leitura que falha não esvazia a lista (antes a tela mostrava "nenhuma conversa" e o selo de não lidas zerava, sem aviso): mantém o que já estava e mostra a faixa com "Tentar de novo".
    if (error || !data) { erroSalasRef.current = error?.message || 'sem resposta'; setErroSalas(erroSalasRef.current); return salasRef.current; }
    erroSalasRef.current = null; setErroSalas(null);
    const minhas = data.filter(s => (s.membros || []).some((m: Membro) => String(m.id) === uid));

    // DMs duplicadas (mesmo par de usuários) — fica só a mais recente.
    const seen = new Map<string, Sala>();
    const grupos: Sala[] = [];
    for (const s of minhas) {
      if (s.tipo === 'grupo') { grupos.push(s); continue; }
      const outroId = String((s.membros || []).find((m: Membro) => String(m.id) !== uid)?.id || s.id);
      const atual = seen.get(outroId);
      if (!atual || (s.criado_em || '') > (atual.criado_em || '')) seen.set(outroId, s);
    }
    const finalList = [...seen.values(), ...grupos];
    // 27/12/2026: quem lê logo depois (a contagem de não lidas ao entrar) precisa da lista já; pelo efeito ela só valia no desenho seguinte, e o selo e a prévia esperavam até 30 s
    salasRef.current = finalList;
    prepararLidas(finalList);
    setSalas(finalList);
    if (salaAtivaRef.current) {
      const atualizada = finalList.find(s => s.id === salaAtivaRef.current!.id);
      if (atualizada) { setSalaAtiva(atualizada); salaAtivaRef.current = atualizada; }
    }
    return finalList;
  };

  const fetchUsuarios = async () => {
    let all: Pessoa[] = [];
    const PAGE = 100;
    let from = 0;
    while (true) {
      const { data, error } = await supabase
        .from('auth_usuarios').select('id,nome,email,perfil').order('nome')
        .range(from, from + PAGE - 1);
      // 7.x (13/10/2026): erro de leitura não troca a lista de pessoas por uma lista vazia/parcial (antes "Nova conversa" ficava sem ninguém e sem explicação).
      if (error) { erroUsuariosRef.current = error.message; setErroUsuarios(error.message); return; }
      if (!data || data.length === 0) break;
      all = [...all, ...data];
      if (data.length < PAGE) break;
      from += PAGE;
    }
    erroUsuariosRef.current = null; setErroUsuarios(null);
    setUsuarios(all.filter(u => String(u.id || u.email) !== uid));
  };

  // Nomes (maiúsculo/trim) de quem está Afastado ou de Férias agora — casa
  // por NOME com auth_usuarios porque rh_funcionarios.usuario_id não vem
  // preenchido nos cadastros existentes (e-mails também divergem às vezes).
  const fetchAusentes = async () => {
    // 14/10/2026 (Etapa 17b): lê a visão rh_funcionarios_basico (só nome, cargo, departamento, situação e comissão) em vez da tabela inteira, que traz CPF e salário e vai fechar para quem não é do RH
    const { data } = await supabase.from('rh_funcionarios_basico')
      .select('nome,status_presenca').in('status_presenca', ['Afastado', 'Férias']);
    setAusentesNomes(new Set((data || []).map((f) => (f.nome || '').trim().toUpperCase())));
  };

  const fetchMensagens = async (salaId: string) => {
    const { data, error } = await supabase.from('chat_mensagens')
      .select('*').eq('sala_id', salaId).order('criado_em');
    // 7.x (13/10/2026): leitura que falha não vira "Nenhuma mensagem ainda. Diga olá!" nem marca como lido o que a pessoa não viu: mostra a faixa com "Tentar de novo" (e a leitura de 2 em 2 s também tenta).
    if (error || !data) { setErroMensagens(error?.message || 'sem resposta'); return; }
    setErroMensagens(null);
    setMensagens(data);
    const ultima = data.at(-1);
    markRead(salaId, ultima?.criado_em as string | undefined);
    atualizarContadorEPreview();
  };

  // ── Abrir sala ────────────────────────────────────────────────────────────
  const abrirSala = async (sala: Sala) => {
    setSalaAtiva(sala);
    salaAtivaRef.current = sala;
    setMensagens([]);
    setErroMensagens(null);
    setView('sala');
    setToast(null);
    // 7.x (13/10/2026): quem marca a conversa como lida agora é fetchMensagens, depois de ler as mensagens de verdade (antes marcava aqui, antes de ler, e uma leitura que falhava deixava tudo "lido" sem a pessoa ter visto).
    await fetchMensagens(sala.id);
  };

  const voltarLista = () => {
    setSalaAtiva(null);
    salaAtivaRef.current = null;
    setMensagens([]);
    setErroMensagens(null);
    setView('lista');
    setModalInfoGrupo(false);
  };

  const abrirDireto = async (usuario: Pessoa) => {
    // 7.x (13/10/2026): clique duplo na mesma pessoa criava duas conversas (a lista só mostra a mais recente, e as mensagens se dividiam).
    if (abrindoConversaRef.current) return;
    abrindoConversaRef.current = true;
    try {
      const outroId   = String(usuario.id || usuario.email);
      const outroNome = usuario.nome || usuario.email;
      const { data: todas, error: erroLer } = await supabase.from('chat_salas').select('*').eq('tipo', 'direto');
      // 7.x: se a leitura falha não dá para saber se a conversa já existe — antes criava uma duplicada (e o histórico antigo sumia da lista).
      if (erroLer || !todas) { mostrarAviso('Não foi possível abrir a conversa: ' + (erroLer?.message || 'sem resposta do servidor') + '.', 'erro'); return; }
      const existente = todas.find(s => {
        const ids = (s.membros || []).map((m: Membro) => String(m.id));
        return ids.includes(uid) && ids.includes(outroId);
      });
      if (existente) { await abrirSala(existente); return; }
      const { data: nova, error: erroNova } = await supabase.from('chat_salas').insert([{
        tipo: 'direto', nome: null,
        membros: [{ id: uid, nome: unome }, { id: outroId, nome: outroNome }],
      }]).select().single();
      if (erroNova || !nova) { mostrarAviso('Não foi possível iniciar a conversa: ' + (erroNova?.message || 'sem resposta do servidor') + '.', 'erro'); return; }
      fetchSalas(); await abrirSala(nova);
    } finally {
      abrindoConversaRef.current = false;
    }
  };

  const abrirViaToast = (t: AvisoDeMensagem) => {
    setAberto(true);
    abrirSala(t.sala);
  };

  // ── Fase 2: grupos ───────────────────────────────────────────────────────
  const toggleNovoGrupoMembro = (id: string) => {
    setNovoGrupoMembros(prev => {
      const novo = new Set(prev);
      if (novo.has(id)) novo.delete(id); else novo.add(id);
      return novo;
    });
  };

  const criarGrupo = async () => {
    // 7.x (13/10/2026): clique duplo criava dois grupos iguais; e a falha de gravação fechava a janela e apagava o nome e os participantes sem avisar.
    if (!novoGrupoNome.trim() || novoGrupoMembros.size === 0 || criandoGrupoRef.current) return;
    criandoGrupoRef.current = true; setCriandoGrupo(true);
    const membrosSel = usuariosVisiveis
      .filter(u => novoGrupoMembros.has(String(u.id || u.email)))
      .map(u => ({ id: String(u.id || u.email), nome: u.nome || u.email }));
    const { data: novo, error } = await supabase.from('chat_salas').insert([{
      tipo: 'grupo', nome: novoGrupoNome.trim(),
      membros: [{ id: uid, nome: unome }, ...membrosSel],
      criado_por: uid, criado_por_nome: unome,
    }]).select().single();
    criandoGrupoRef.current = false; setCriandoGrupo(false);
    if (error || !novo) { mostrarAviso('Não foi possível criar o grupo: ' + (error?.message || 'sem resposta do servidor') + '. O nome e os participantes continuam na janela.', 'erro'); return; }
    setModalNovoGrupo(false);
    setNovoGrupoNome('');
    setNovoGrupoMembros(new Set());
    await fetchSalas(); await abrirSala(novo);
  };

  const atualizarMembrosGrupo = async (novosMembros: Membro[]) => {
    if (!salaAtiva) return;
    const { data, error } = await supabase.from('chat_salas')
      .update({ membros: novosMembros }).eq('id', salaAtiva.id).select().single();
    // 7.x (13/10/2026): antes, se a gravação falhasse a janela continuava igual, sem aviso, e a pessoa achava que tinha adicionado/removido.
    if (error || !data) { mostrarAviso('Não foi possível atualizar os participantes: ' + (error?.message || 'sem resposta do servidor') + '.', 'erro'); return; }
    setSalaAtiva(data); salaAtivaRef.current = data; fetchSalas();
  };

  const removerMembroGrupo = async (id: string) => {
    const quem = (salaAtiva!.membros || []).find((m: Membro) => String(m.id) === String(id));
    if (!await confirmarRemocao((quem?.nome ? '"' + quem.nome + '"' : 'este membro') + ' do grupo')) return;
    const novos = (salaAtiva!.membros || []).filter((m: Membro) => String(m.id) !== String(id));
    atualizarMembrosGrupo(novos);
  };

  const adicionarMembroGrupo = (u: Pessoa) => {
    const id = String(u.id || u.email);
    if ((salaAtiva!.membros || []).some((m: Membro) => String(m.id) === id)) return;
    atualizarMembrosGrupo([...(salaAtiva!.membros || []), { id, nome: u.nome || u.email }]);
  };

  // 7.x (13/10/2026): a sala vai como argumento. A lista chamava esta função logo depois de "ativar" a sala, mas a função ainda enxergava a sala nula e saía sem fazer nada — a pessoa tinha de clicar "Sim" duas vezes, e entre os dois cliques a sala ficava "ativa" por baixo
  // (a leitura de 2 em 2 s corria, o aviso e o som do grupo ficavam mudos e as mensagens novas entravam como lidas). "jaConfirmado": o "Sim" da lista já é a confirmação, então não pergunta de novo.
  const sairDoGrupo = async (sala: Sala = salaAtiva!, jaConfirmado = false) => {
    if (!sala) return;
    if (!jaConfirmado && !await confirmar(`Sair do grupo "${nomeSala(sala)}"?`)) return;
    const novos = (sala.membros || []).filter((m: Membro) => String(m.id) !== uid);
    const { error } = await supabase.from('chat_salas').update({ membros: novos }).eq('id', sala.id);
    if (error) { mostrarAviso('Não foi possível sair do grupo: ' + error.message + '.', 'erro'); return; }   // antes a tela agia como se tivesse saído
    setModalInfoGrupo(false);
    setConfirmDelete(null);
    await fetchSalas();
    if (salaAtivaRef.current?.id === sala.id) voltarLista();
  };

  // ── Enviar mensagem (texto / anexo / referência) ────────────────────────
  const inserirEEnviar = async (extra: Partial<Mensagem>, textoTemp?: string) => {
    if (!salaAtiva) return null;
    if (enviando) { mostrarAviso('Aguarde a mensagem anterior terminar de enviar e tente de novo.', 'atencao'); return null; }
    setEnviando(true);

    const tempId = 'temp-' + Date.now();
    setMensagens(prev => [...prev, {
      id: tempId, _temp: true, sala_id: salaAtiva.id,
      remetente_id: uid, remetente_nome: unome,
      texto: textoTemp || '', lida_por: [], criado_em: new Date().toISOString(),
      ...extra,
    }]);

    const { data: inserido, error } = await supabase.from('chat_mensagens').insert([{
      sala_id: salaAtiva.id, remetente_id: uid,
      remetente_nome: unome, texto: textoTemp || '', lida_por: [],
      ...extra,
    }]).select().single();

    // 7.x (13/10/2026): se a gravação falhava, a bolha ficava para sempre como "enviando…" (a leitura de 2 em 2 s a mantém) e o texto já tinha saído da caixa, sem nenhum aviso.
    // Agora a bolha some, quem chamou devolve o texto à caixa e a pessoa é avisada.
    if (error || !inserido) {
      setMensagens(prev => prev.filter(m => m.id !== tempId));
      setEnviando(false);
      mostrarAviso('Não foi possível enviar a mensagem: ' + (error?.message || 'sem resposta do servidor') + '.', 'erro');
      return null;
    }
    if (inserido) {
      setMensagens(prev => prev.map(m => m.id === tempId ? inserido : m));
      markRead(salaAtiva.id, inserido.criado_em as string | undefined);
      setUltimasMsg(prev => ({ ...prev, [salaAtiva.id]: inserido }));
      broadcastRef.current?.send({
        type: 'broadcast', event: 'nova_msg',
        // 26/11/2026 (pacote de segurança S6): só os números (mensagem, sala, quem mandou e os membros, sem nome); quem recebe lê o resto no banco.
        payload: {
          msg_id: inserido.id, sala_id: salaAtiva.id, sender_id: uid,
          membros: (salaAtiva.membros || []).map((m: Membro) => ({ id: m.id })),
        },
      });
    }
    setEnviando(false);
    return inserido;
  };

  const enviar = async () => {
    // 7.x (13/10/2026): com uma mensagem ainda gravando, a segunda era apagada da caixa e nunca enviada (a trava do envio devolvia sem avisar). Agora o texto fica na caixa até dar para enviar.
    if (!texto.trim() || enviando) return;
    const txt = texto.trim();
    setTexto('');
    const enviada = await inserirEEnviar({ texto: txt }, txt);
    if (!enviada) setTexto(atual => atual ? txt + ' ' + atual : txt);   // falhou: o texto volta à caixa (antes se perdia)
    inputRef.current?.focus();
  };

  // ── Fase 4: anexo ─────────────────────────────────────────────────────────
  const enviarAnexo = async (file: File) => {
    if (!salaAtiva) return;
    // 7.x (13/10/2026): o campo de arquivo só era limpo no caminho que dava certo; depois de um erro (arquivo grande, falha no envio), escolher o MESMO arquivo de novo não fazia nada.
    const limparCampo = () => { if (anexoInputRef.current) anexoInputRef.current.value = ''; };
    if (file.size > 15 * 1024 * 1024) { alert(`Arquivo muito grande (${(file.size / 1024 / 1024).toFixed(1)} MB). Limite: 15 MB.`); limparCampo(); return; }
    setEnviandoAnexo(true);
    const nomeLimpo = file.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9.\-_]/g, '_');
    const path = `chat/${salaAtiva.id}/${Date.now()}_${nomeLimpo}`;
    const { valor: anexoValor, erro: errUp } = await enviarArquivoPrivado(path, file);
    if (errUp) { alert('Não foi possível enviar o anexo: ' + explicarErroDeEnvio(errUp, file)); setEnviandoAnexo(false); limparCampo(); return; }
    await inserirEEnviar({ anexo_url: anexoValor, anexo_nome: file.name, anexo_tipo: file.type || null });
    setEnviandoAnexo(false);
    limparCampo();
  };

  // ── Fase 5: compartilhar processo/demanda ───────────────────────────────
  // 7.x (13/10/2026): a busca montava o filtro com o texto cru — uma vírgula ou parêntese ("Prefeitura de X, SC") quebrava o filtro do banco e a tela dizia "Nada encontrado"; não ignorava acento; uma resposta lenta de uma digitação anterior
  // sobrescrevia a mais nova; e o erro de leitura também virava "Nada encontrado". Agora usa o utilitário do projeto (palavras em qualquer ordem, colunas sem acento, caracteres perigosos tirados), descarta resposta velha e mostra o erro.
  const buscarParaCompartilhar = async (texto: string) => {
    setCompartilharBusca(texto);
    const minha = ++buscaSeqRef.current;
    if (texto.trim().length < 2) { setCompartilharResultados([]); setCompartilharErro(null); setCompartilharBuscando(false); return; }
    setCompartilharBuscando(true);
    setCompartilharErro(null);
    const todos: Resultado[] = [];
    let erro: string | null = null;
    for (const rt of REF_TIPOS) {
      const { data, error } = await buscarPorPalavras((supabase as any).from(rt.tabela)  // any-ok: tabela escolhida em tempo de execução
       .select(rt.campos), rt.colunasBusca, texto).limit(6);
      if (error) { erro = error.message; continue; }
      (data || []).forEach((r: RegistroAchado) => todos.push({ ...r, _tipo: rt }));
    }
    if (minha !== buscaSeqRef.current) return;   // a pessoa já digitou outra coisa: esta resposta é velha
    setCompartilharResultados(todos);
    setCompartilharErro(erro);
    setCompartilharBuscando(false);
  };

  const compartilharRegistro = async (r: Resultado) => {
    const rt = r._tipo;
    await inserirEEnviar({
      ref_contexto: rt.contexto, ref_contexto_id: String(r.id), ref_desc: rt.label(r),
    });
    setModalCompartilhar(false);
    setCompartilharBusca('');
    setCompartilharResultados([]);
  };

  const abrirReferencia = (m: Mensagem) => {
    if (!m.ref_contexto || !m.ref_contexto_id) return;
    const rt = REF_TIPOS.find(r => r.contexto === m.ref_contexto);
    window.__acnDeepLink = { contexto: m.ref_contexto, contextoId: m.ref_contexto_id };
    window.dispatchEvent(new CustomEvent('acn:abrir-registro', { detail: window.__acnDeepLink }));
    if (rt && onNavigate) { onNavigate(rt.aba); setAberto(false); }
  };

  // ── Excluir DM ────────────────────────────────────────────────────────────
  const deletarSala = async (salaId: string) => {
    const { error } = await supabase.from('chat_salas').delete().eq('id', salaId);
    // 7.x (13/10/2026): a conversa saía da lista mesmo com a exclusão recusada e voltava na leitura seguinte, sem explicação.
    if (error) { mostrarAviso('Não foi possível apagar a conversa: ' + error.message + '.', 'erro'); return; }
    localStorage.removeItem(lrKey(salaId));
    setSalas(prev => prev.filter(d => d.id !== salaId));
    if (salaAtivaRef.current?.id === salaId) voltarLista();
    setConfirmDelete(null);
    atualizarContadorEPreview();
  };

  // ── Toggle mudo ───────────────────────────────────────────────────────────
  const toggleMudo = () => {
    const novo = !mutado;
    setMutado(novo);
    mutadoRef.current = novo;
    localStorage.setItem('acn_chat_muted', novo ? '1' : '0');
    if (!novo) playAlerta();
  };

  if (!currentUser) return null;

  const temNaoLidas = naoLidas > 0;
  const ehImagem = (tipo: string) => (tipo || '').startsWith('image/');

  /* ══════════════════════════════════════════════════════════════════════════
     RENDER
  ══════════════════════════════════════════════════════════════════════════ */
  const fecharNovoGrupo = () => { setModalNovoGrupo(false); setNovoGrupoNome(''); setNovoGrupoMembros(new Set()); };
  const fecharCompartilhar = () => { setModalCompartilhar(false); setCompartilharBusca(''); setCompartilharResultados([]); };
  const botaoDoSom = <Botao variante="discreto" pequeno icone={mutado ? mdiBellOffOutline : mdiBellOutline} className="acn-chat-som"
    onClick={toggleMudo} title={mutado ? 'Ativar som' : 'Silenciar'} aria-label={mutado ? 'Ativar som' : 'Silenciar'} />;

  return (
    <div className="acn-vn acn-chat-raiz">

      {/* ── Aviso de mensagem nova ── */}
      {toast && (
        <div className="acn-chat-aviso" role="status">
          <div className="acn-chat-aviso-topo">
            <span className="acn-chat-aviso-sala" onClick={() => abrirViaToast(toast)}><Icone path={mdiMessageTextOutline} size={16} /> {nomeSala(toast.sala)}</span>
            {botaoDoSom}
            <Botao variante="discreto" pequeno icone={mdiClose} aria-label="Fechar o aviso" title="Fechar o aviso" onClick={() => setToast(null)} />
          </div>
          <div {...comoBotao(() => abrirViaToast(toast))} className="acn-chat-aviso-abrir" title="Abrir a conversa">
            <b>{toast.remetente_nome}</b>
            <div className="acn-chat-aviso-texto">{toast.texto}</div>
            <small>Clique para abrir a conversa</small>
          </div>
        </div>
      )}

      {/* ── Painel principal ── */}
      {aberto && (
        <div className="acn-chat-painel" role="region" aria-label="Chat">{/* não é "dialog": o "/" da busca e o Esc das janelas de baixo continuam valendo com o chat aberto */}

          <div className="acn-chat-cab">
            {view === 'sala' ? (
              <>
                <Botao variante="discreto" pequeno icone={mdiArrowLeft} className="acn-chat-cab-voltar" onClick={voltarLista} title="Voltar às conversas" aria-label="Voltar às conversas" />
                {salaAtiva?.tipo === 'grupo' ? <GroupIcon size={32} /> : <Avatar nome={nomeDireto(salaAtiva!)} size={32} tom="azul" />}
                {salaAtiva?.tipo === 'grupo' ? (
                  <button type="button" className="acn-chat-cab-info" onClick={() => setModalInfoGrupo(true)} title="Ver o grupo">
                    <b>{nomeSala(salaAtiva)}</b>
                    <small>{(salaAtiva.membros || []).length} participantes · toque para ver</small>
                  </button>
                ) : <div className="acn-chat-cab-info"><b>{nomeSala(salaAtiva!)}</b></div>}
              </>
            ) : (
              <>
                <h2 className="acn-chat-cab-titulo"><Icone path={mdiMessageTextOutline} size={20} /> Chat ACN</h2>
                <Botao pequeno icone={mdiAccountMultiplePlusOutline} className="acn-chat-cab-novo" onClick={() => setModalNovoGrupo(true)} title="Novo grupo">Novo grupo</Botao>
              </>
            )}
            {botaoDoSom}
            <Botao variante="discreto" pequeno icone={mdiClose} className="acn-chat-cab-x" onClick={() => setAberto(false)} title="Fechar o chat" aria-label="Fechar o chat" />
          </div>

          {/* ── LISTA ── */}
          {view === 'lista' && (
            <div className="acn-chat-lista">
              <div className="acn-chat-busca"><BuscaVn valor={busca} onChange={setBusca} dica="Buscar conversa ou usuário..." /></div>

              <div className="acn-chat-rolagem">
                {/* 7.x (13/10/2026): leitura que falhou aparece como erro, não como "lista vazia" */}
                {(erroSalas || erroUsuarios) && (
                  <div className="acn-chat-erro">
                    <Faixa tom="erro" acao={<Botao pequeno onClick={() => { fetchSalas(); fetchUsuarios(); }}>Tentar de novo</Botao>}>
                      Não foi possível carregar {erroSalas ? 'as conversas' : 'a lista de pessoas'} ({erroSalas || erroUsuarios}).
                    </Faixa>
                  </div>
                )}
                {/* Conversas + grupos, ordenados por atividade recente */}
                {salasOrdenadas.length > 0 && (
                  <>
                    <div className="acn-chat-secao">Conversas</div>
                    {salasOrdenadas.map(s => {
                      const unread    = naoLidasPorSala[s.id] || 0;
                      const ultima    = ultimasMsg[s.id];
                      const ehGrupo   = s.tipo === 'grupo';
                      const apagar    = ehGrupo ? 'Sair do grupo' : 'Apagar conversa';
                      return (
                        <div key={s.id} className="acn-chat-sala">
                          <div className="acn-chat-linha dm-item-row" data-estado={confirmDelete === s.id ? 'confirma' : unread > 0 ? 'nova' : undefined}>
                            <button type="button" className="acn-chat-linha-abrir" onClick={() => abrirSala(s)}>
                              {ehGrupo ? <GroupIcon size={36} /> : <Avatar nome={nomeDireto(s)} size={36} tom="azul" />}
                              <span className="acn-chat-linha-corpo">
                                <span className="acn-chat-linha-topo">
                                  <b>{nomeSala(s)}</b>
                                  {ultima && <small>{fmtHoraLista(ultima.criado_em)}</small>}
                                </span>
                                <span className="acn-chat-linha-previa">
                                  <span>{ultima ? previewMsg(ultima) : (ehGrupo ? 'Grupo criado' : 'Nenhuma mensagem ainda')}</span>
                                  {unread > 0 && <em title={`${unread} não lida(s)`}>{unread}</em>}
                                </span>
                              </span>
                            </button>
                            <Botao variante="discreto" pequeno icone={mdiTrashCanOutline} className="acn-chat-lixeira"
                              onClick={() => setConfirmDelete(confirmDelete === s.id ? null : s.id)} title={apagar} aria-label={apagar} />
                          </div>

                          {confirmDelete === s.id && (
                            <div className="acn-chat-confirma">
                              <span>{ehGrupo ? 'Sair deste grupo?' : 'Apagar esta conversa e todas as mensagens?'}</span>
                              <Botao variante="perigo" pequeno onClick={() => { if (ehGrupo) sairDoGrupo(s, true); else deletarSala(s.id); }}>Sim</Botao>
                              <Botao pequeno onClick={() => setConfirmDelete(null)}>Não</Botao>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </>
                )}

                {/* Nova conversa — usuários sem DM */}
                {(usuariosParaNovaDM.length > 0 || (busca && salasOrdenadas.length === 0)) && (
                  <>
                    <div className="acn-chat-secao">Nova conversa</div>
                    {usuariosParaNovaDM.length === 0 && busca ? (
                      <div className="acn-chat-vazio">Nenhum usuário encontrado</div>
                    ) : (
                      usuariosParaNovaDM.map(u => (
                        <button type="button" key={u.id || u.email} onClick={() => abrirDireto(u)} className="acn-chat-pessoa">
                          <Avatar nome={u.nome} size={32} />
                          <span><b>{u.nome}</b><small>{u.perfil}</small></span>
                        </button>
                      ))
                    )}
                  </>
                )}

                {/* Estado vazio total */}
                {salas.length === 0 && usuariosVisiveis.length === 0 && !busca && !erroSalas && !erroUsuarios && (
                  <div className="acn-chat-vazio">Nenhum usuário disponível</div>
                )}
                {salas.length === 0 && usuariosParaNovaDM.length === 0 && !busca && usuariosVisiveis.length > 0 && !erroSalas && (
                  <div className="acn-chat-vazio">Todas as conversas iniciadas!</div>
                )}
              </div>
            </div>
          )}

          {/* ── SALA DE MENSAGENS ── */}
          {view === 'sala' && (
            <div className="acn-chat-sala-corpo">
              <div className="acn-chat-msgs">
                {mensagens.length === 0 && erroMensagens && (
                  <Faixa tom="erro" acao={<Botao pequeno onClick={() => fetchMensagens(salaAtiva!.id)}>Tentar de novo</Botao>}>
                    Não foi possível carregar as mensagens ({erroMensagens}).
                  </Faixa>
                )}
                {mensagens.length === 0 && !erroMensagens && (
                  <div className="acn-chat-vazio">Nenhuma mensagem ainda. Diga olá!</div>
                )}
                {agrupar().map(grupo => (
                  <div key={grupo.data}>
                    <div className="acn-chat-dia"><span>{grupo.data}</span></div>
                    {grupo.msgs.map((m, i) => {
                      const proprio   = String(m.remetente_id) === uid;
                      const mesmaPess = i > 0 && grupo.msgs[i - 1].remetente_id === m.remetente_id;
                      const meu       = proprio ? '1' : undefined;
                      return (
                        <div key={m.id} className="acn-chat-m" data-proprio={meu} data-seguida={mesmaPess ? '1' : undefined}>
                          {!proprio && (mesmaPess
                            ? <span className="acn-chat-m-vazio" />
                            : <Avatar nome={m.remetente_nome} size={28} />
                          )}
                          <div className="acn-chat-m-col">
                            {!proprio && !mesmaPess && <b className="acn-chat-m-nome">{m.remetente_nome}</b>}

                            {/* Mensagem apagada pelo autor (para todos) */}
                            {m.apagada_em && (
                              <div className="acn-chat-apagada"><Icone path={mdiCancel} size={16} /> {proprio ? 'Você apagou esta mensagem' : 'Esta mensagem foi apagada'}</div>
                            )}

                            {/* Referência a processo/demanda — cartão que abre o registro */}
                            {!m.apagada_em && m.ref_contexto_id && (
                              <button type="button" className="acn-chat-ref" onClick={() => abrirReferencia(m)}>
                                <Icone path={REF_TIPOS.find(r => r.contexto === m.ref_contexto)?.icone || mdiLinkVariant} size={22} />
                                <span>
                                  <small>{m.ref_contexto === 'licitacao' ? 'Licitação' : 'CRM'}</small>
                                  <b>{m.ref_desc}</b>
                                  <span className="acn-chat-ref-abrir">Abrir <Icone path={mdiArrowRight} size={15} /></span>
                                </span>
                              </button>
                            )}

                            {/* Anexo apagado (só o anexo; o texto continua) */}
                            {!m.apagada_em && m.anexo_url && m.anexo_apagado_em && (
                              <div className="acn-chat-apagada"><Icone path={mdiCancel} size={16} /> Anexo apagado</div>
                            )}

                            {/* Anexo */}
                            {!m.apagada_em && m.anexo_url && !m.anexo_apagado_em && (
                              ehImagem(m.anexo_tipo || '') ? (
                                <ImagemDoChat valor={m.anexo_url} nome={m.anexo_nome || undefined} />
                              ) : (
                                <span className="acn-arq">
                                  <a className="acn-chat-arq" href="#" onClick={(e) => { e.preventDefault(); abrirArquivo(m.anexo_url); }}>
                                    <Icone path={mdiFileDocumentOutline} size={20} />
                                    <span>{m.anexo_nome}</span>
                                  </a>
                                  <BotaoBaixarArquivo valor={m.anexo_url} nome={m.anexo_nome || undefined} />
                                </span>
                              )
                            )}

                            {/* Texto (se houver) */}
                            {!m.apagada_em && m.texto && (
                              <div className="acn-chat-balao" data-temp={m._temp ? '1' : undefined}>
                                <Linkify text={m.texto} />
                              </div>
                            )}
                            <div className="acn-chat-hora">
                              {m._temp ? 'enviando…' : fmtHora(m.criado_em)}
                              {podeApagar(m) && (
                                <>
                                  <button type="button" className="acn-chat-apagar" aria-label="Apagar mensagem" title="Apagar para todos (até 2 dias depois de enviada)" onClick={() => apagarMensagem(m)}>Apagar</button>
                                  {m.anexo_url && !m.anexo_apagado_em && m.texto && (
                                    <button type="button" className="acn-chat-apagar" aria-label="Apagar só o anexo" title="Apagar só o anexo para todos" onClick={() => apagarMensagem(m, true)}>Apagar só o anexo</button>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
                <div ref={endRef} />
              </div>

              {/* Escrever */}
              <div className="acn-chat-entrada">
                <input ref={anexoInputRef} type="file" className="acn-chat-arquivo" aria-label="Anexar arquivo"
                  onChange={e => { const f = e.target.files?.[0]; if (f) enviarAnexo(f); }} />
                <Botao variante="discreto" pequeno icone={mdiPaperclip} onClick={() => anexoInputRef.current?.click()} disabled={enviandoAnexo} title="Anexar arquivo" aria-label="Anexar arquivo" />
                <Botao variante="discreto" pequeno icone={mdiLinkVariant} onClick={() => setModalCompartilhar(true)} title="Compartilhar processo/licitação" aria-label="Compartilhar processo ou licitação" />
                <input ref={inputRef} className="acn-input acn-chat-msg-in" aria-label="Mensagem"
                  placeholder={enviandoAnexo ? 'Enviando anexo…' : 'Mensagem… (Enter para enviar)'}
                  value={texto}
                  disabled={enviandoAnexo}
                  onChange={e => setTexto(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar(); } }}
                />
                <Botao variante="primario" icone={mdiSend} className="acn-chat-enviar" onClick={enviar} disabled={!texto.trim() || enviando} title="Enviar" aria-label="Enviar" />
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── JANELA: Novo grupo ── */}
      {modalNovoGrupo && (
        <JanelaVn classeFundo="acn-chat-ov" tamanho="pequena" titulo="Novo grupo" onFechar={fecharNovoGrupo}
          rodape={(
            <>
              <Botao variante="primario" onClick={criarGrupo} disabled={!novoGrupoNome.trim() || novoGrupoMembros.size === 0 || criandoGrupo}>Criar Grupo</Botao>
              <Botao onClick={fecharNovoGrupo}>Cancelar</Botao>
            </>
          )}>
          <label className="acn-label" htmlFor="acn-chat-grupo-nome">Nome do grupo</label>
          <input id="acn-chat-grupo-nome" className="acn-input acn-chat-in" value={novoGrupoNome} onChange={e => setNovoGrupoNome(e.target.value)} placeholder="Ex: Equipe Produção" autoFocus />
          <ParteVn titulo={`Participantes (${novoGrupoMembros.size} selecionado${novoGrupoMembros.size !== 1 ? 's' : ''})`}>
            <div className="acn-chat-membros">
              {usuariosVisiveis.map(u => {
                const id = String(u.id || u.email);
                const sel = novoGrupoMembros.has(id);
                return (
                  <label key={id} className="acn-chat-membro" data-sel={sel ? '1' : undefined}>
                    <input type="checkbox" checked={sel} onChange={() => toggleNovoGrupoMembro(id)} />
                    <Avatar nome={u.nome} size={28} />
                    <span>{u.nome}</span>
                  </label>
                );
              })}
            </div>
          </ParteVn>
        </JanelaVn>
      )}

      {/* ── JANELA: o grupo ── */}
      {modalInfoGrupo && salaAtiva?.tipo === 'grupo' && (
        <JanelaVn classeFundo="acn-chat-ov" tamanho="pequena" titulo={nomeSala(salaAtiva)} sub={`Criado por ${salaAtiva.criado_por_nome || '—'}`} onFechar={() => setModalInfoGrupo(false)}
          rodape={(
            <>
              <Botao variante="perigo-sec" icone={mdiLogout} onClick={() => sairDoGrupo()}>Sair do grupo</Botao>
              <Botao onClick={() => setModalInfoGrupo(false)}>Fechar</Botao>
            </>
          )}>
          {/* adicionar e remover gravam na hora: não há o que salvar ao fechar */}
          <div data-acn-imediato="">
            <ParteVn titulo={`${(salaAtiva.membros || []).length} participantes`}>
              <div className="acn-chat-membros">
                {(salaAtiva.membros || []).map((m: Membro) => (
                  <div key={m.id} className="acn-chat-membro">
                    <Avatar nome={m.nome} size={28} />
                    <span>{m.nome}{String(m.id) === String(salaAtiva.criado_por) && <b> · admin</b>}</span>
                    {souAdmin(salaAtiva) && String(m.id) !== uid && (
                      <Botao variante="discreto" pequeno icone={mdiTrashCanOutline} onClick={() => removerMembroGrupo(m.id)} title="Remover do grupo" aria-label={'Remover ' + m.nome + ' do grupo'} />
                    )}
                  </div>
                ))}
              </div>
            </ParteVn>
            {souAdmin(salaAtiva) && (
              <div className="acn-chat-info-add" data-acn-nao-suja="">
                <BuscaVn valor={addMembroBusca} onChange={setAddMembroBusca} dica="Adicionar participante..." />
                {addMembroBusca.trim().length > 0 && usuariosVisiveis
                  .filter(u => !(salaAtiva.membros || []).some((m: Membro) => String(m.id) === String(u.id || u.email)))
                  .filter(u => combinaBusca(u.nome, addMembroBusca))
                  .slice(0, 5)
                  .map(u => (
                    <button type="button" key={u.id || u.email} onClick={() => { adicionarMembroGrupo(u); setAddMembroBusca(''); }} className="acn-chat-pessoa">
                      <Avatar nome={u.nome} size={28} />
                      <span><b>{u.nome}</b></span>
                    </button>
                  ))}
              </div>
            )}
          </div>
        </JanelaVn>
      )}

      {/* ── JANELA: Compartilhar processo ── */}
      {modalCompartilhar && (
        <JanelaVn classeFundo="acn-chat-ov" tamanho="pequena" titulo="Compartilhar processo" sub="Busca em Licitações e Comercial/CRM" onFechar={fecharCompartilhar}
          rodape={<Botao onClick={fecharCompartilhar}>Cancelar</Botao>}>
          <BuscaVn valor={compartilharBusca} onChange={buscarParaCompartilhar} dica="Buscar licitação ou oportunidade CRM..." autoFocus />
          <div className="acn-chat-res">
            {compartilharBuscando && <div className="acn-chat-vazio">Buscando...</div>}
            {!compartilharBuscando && compartilharErro && (
              <Faixa tom="erro">{compartilharResultados.length ? 'A busca falhou em uma das listas' : 'Não foi possível buscar'} ({compartilharErro}).</Faixa>
            )}
            {!compartilharBuscando && !compartilharErro && compartilharBusca.trim().length >= 2 && compartilharResultados.length === 0 && (
              <div className="acn-chat-vazio">Nada encontrado</div>
            )}
            {compartilharResultados.map((r, i) => (
              <button type="button" key={i} onClick={() => compartilharRegistro(r)} className="acn-chat-pessoa">
                <Icone path={r._tipo.icone} size={22} />
                <span><small>{r._tipo.contexto === 'licitacao' ? 'Licitação' : 'CRM'}</small><b>{r._tipo.label(r)}</b></span>
              </button>
            ))}
          </div>
        </JanelaVn>
      )}

      {/* ── Botão flutuante ── */}
      <Botao variante="primario" className="acn-chat-fab" data-aberto={aberto ? '1' : undefined} data-novas={temNaoLidas && !aberto ? '1' : undefined}
        title={aberto ? 'Fechar o chat' : 'Abrir o chat'} aria-label={(aberto ? 'Fechar o chat' : 'Abrir o chat') + (naoLidas > 0 ? ` (${naoLidas} não lidas)` : '')} aria-expanded={aberto}
        onClick={() => setAberto(a => !a)}>
        <Icone path={aberto ? mdiClose : mdiMessageTextOutline} size={24} />
        {naoLidas > 0 && <span className="acn-chat-fab-n">{naoLidas > 99 ? '99+' : naoLidas}</span>}
      </Botao>
    </div>
  );
}
