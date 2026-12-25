// ─────────────────────────────────────────────────────────────────────────────
// MencaoTextarea — textarea com autocomplete @usuário
//
// CACHE DE MÓDULO: usuários carregados 1x para TODAS as instâncias do sistema
// DROPDOWN FIXED: escapa de qualquer overflow:hidden nos containers pais
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { bancoMencoes as supabase } from './banco';
import { combinaBusca } from './SearchUtils';
import Icone from './Icone';
import { mdiAccountOutline } from '@mdi/js';
import type { Livre } from './LivreTipos';

// ── Cache singleton – carrega 1x e compartilha entre todas as instâncias ─────
let _cache: Livre[]         = [];
let _loaded               = false;
let _callbacks: Function[] = [];

async function loadUsers() {
  if (_loaded) return;
  try {
    // Pagina em blocos de 100 para contornar max_rows do servidor Supabase
    let all: Livre[] = [];
    const PAGE = 100;
    let from = 0;
    while (true) {
      const { data, error } = await supabase
        .from('auth_usuarios')
        .select('id, nome')
        .order('nome')
        .range(from, from + PAGE - 1);
      if (error) { console.error('[MencaoTextarea] erro:', error.message); break; }
      if (!data || data.length === 0) break;
      all = [...all, ...data];
      if (data.length < PAGE) break; // última página
      from += PAGE;
    }
    _cache  = all.filter((u) => u.nome?.trim());
    _loaded = true;
    console.log('[MencaoTextarea] usuários carregados:', _cache.length);
    _callbacks.forEach(cb => cb(_cache));
    _callbacks = [];
  } catch (err) {
    console.error('[MencaoTextarea] exceção:', err);
    _loaded = false;
  }
}

// Exportado pra RichTextInput (modo mencoes=true) reaproveitar o mesmo cache
// singleton em vez de buscar os usuários de novo.
export function useUsers(): Livre[] {
  const [users, setUsers] = useState<Livre[]>(_cache);
  useEffect(() => {
    if (_loaded) { setUsers(_cache); return; }
    _callbacks.push(setUsers);
    loadUsers();
    return () => { _callbacks = _callbacks.filter(cb => cb !== setUsers); };
  }, []);
  return users;
}

// ── resolverMencoesRespondidas: marca como resolvidas as menções pendentes
// de UM usuário específico num registro específico — chamado tanto quando
// esse usuário volta e escreve algo naquele mesmo registro (responder =
// resolver, ver salvarMencoes abaixo) quanto quando ele aprova/rejeita algo
// que estava pendente pra ele (ver ComprasTab.tsx/LogisticaTab.tsx). Nunca
// apaga nada — só marca o status, sempre reversível via "Reabrir" no painel.
//
// Quem mencionou recebe de volta uma menção avisando que foi respondido (com o
// trecho da resposta, quando houver), no mesmo registro e na mesma aba.
/**
 * Resolve a menção de TODO MUNDO num assunto, não só a de quem está agindo.
 *
 * Existe porque aprovar compra é de quatro pessoas e o pedido cai na caixa das
 * quatro: quando uma aprova, o assunto acabou para as outras três e a menção
 * delas tem que sumir junto. Regra do usuário em 24/09/2026.
 *
 * O contrário NÃO vale e é de propósito: marcar a menção como resolvida à mão,
 * sem aprovar, só tira da caixa de quem marcou — isso é
 * `resolverMencoesRespondidas`. Dizer "resolvido" não faz o pedido estar
 * aprovado, e as outras pessoas continuam precisando ver.
 */
export async function resolverMencoesDeTodos(opts: {
  contexto: string;
  contextoId: string;
  porNome?: string;
  motivo?: string;
  /** chamado com a mensagem do banco quando a gravação falha: sem isto a falha só ia para o console e a menção ficava aberta sem ninguém saber (22/10/2026) */
  aoFalhar?: (mensagem: string) => void;
}) {
  const { contexto, contextoId } = opts;
  if (!contexto || !contextoId) return 0;
  // 26/11/2026 (Etapa 17, onda 4d): cada pessoa só mexe nas menções que são dela; resolver as dos OUTROS avisados é função do banco
  // (`mencoes_resolver_todos`), que só marca como resolvida, nunca apaga, e devolve quantas marcou.
  const { data, error } = await supabase.rpc('mencoes_resolver_todos', {
    p_contexto: contexto, p_contexto_id: String(contextoId), p_por: (opts.porNome || null) as string | undefined,
  });
  if (error) { console.error('[resolverMencoesDeTodos] erro:', error.message); opts.aoFalhar?.(error.message); return 0; }
  return Number(data) || 0;
}

export async function resolverMencoesRespondidas(opts: {
  contexto: string;
  contextoId: string;
  autorId: string;
  autorNome: string;
  resposta?: string;
}) {
  const { contexto, contextoId, autorId, autorNome } = opts;
  if (!contexto || !contextoId || !autorId) return;
  const uid = String(autorId);
  // 26/11/2026: só pelo ID (o nome por trecho podia resolver a menção de OUTRA pessoa de nome parecido, e não usa índice)
  const orFilter = `mencionado_id.eq.${uid}`;
  const { data: resolvidas, error } = await supabase.from('mencoes')
    .update({
      resolvida: true, resolvida_em: new Date().toISOString(),
      resolvida_por: autorNome || null, lida: true,
    })
    .eq('contexto', contexto).eq('contexto_id', String(contextoId))
    .eq('resolvida', false)
    .or(orFilter)
    .select('mencionante_id, mencionante_nome, contexto_descricao, campo, aba_destino, texto_trecho');
  if (error) { console.error('[resolverMencoesRespondidas] erro:', error.message); return; }

  // avisa cada pessoa que mencionou (uma vez por pessoa), menos o próprio autor
  const resposta = (opts.resposta || '').replace(/<[^>]*>/g, '').trim();
  const avisados = new Set<string>();
  for (const m of resolvidas || []) {
    const quem = String(m.mencionante_id || '');
    if (!quem || quem === uid || avisados.has(quem)) continue;
    // o próprio aviso de resposta não gera outro aviso (senão vira pingue-pongue)
    if (String(m.texto_trecho || '').startsWith('↩️')) continue;
    avisados.add(quem);
    const { error: errAviso } = await supabase.from('mencoes').insert({
      mencionado_id: quem, mencionado_nome: m.mencionante_nome,
      mencionante_id: uid, mencionante_nome: autorNome,
      contexto, contexto_id: String(contextoId), contexto_descricao: m.contexto_descricao,
      campo: m.campo, aba_destino: m.aba_destino,
      texto_trecho: ('↩️ Respondeu sua menção' + (resposta ? ': ' + resposta : '')).slice(0, 200),
      lida: false, criado_em: new Date().toISOString(),
    });
    if (errAviso) console.error('[resolverMencoesRespondidas] aviso ao autor:', errAviso.message);
  }
}

// ── salvarMencoes: chamar após salvar o registro pai ─────────────────────────
export async function salvarMencoes(opts: {
  texto: string;
  mencionanteId: string;
  mencionanteNome: string;
  contexto: string;
  contextoId: string;
  contextoDescricao: string;
  campo: string;
  abaDestino: string;
}) {
  const { mencionanteId, mencionanteNome, contexto, contextoId,
          contextoDescricao, campo, abaDestino } = opts;
  // texto pode vir de um RichTextInput (mencoes=true) e conter tags de
  // formatação — trabalha sempre em cima do texto puro (sem tags), tanto pra
  // achar os @nomes quanto pro texto_trecho salvo (senão a notificação de
  // menção mostraria "<b>" literal pra quem foi mencionado).
  const texto = (opts.texto || '').replace(/<[^>]*>/g, '');
  if (!contextoId) return;

  // O autor voltou e escreveu algo NESTE MESMO registro — entendemos que ele
  // respondeu/resolveu qualquer menção pendente que tivesse ali (não precisa
  // ter usado @ de novo pra isso contar). Roda sempre, mesmo sem @ no texto.
  await resolverMencoesRespondidas({
    contexto, contextoId, autorId: mencionanteId, autorNome: mencionanteNome, resposta: texto,
  });

  if (!texto || !texto.includes('@')) return;

  // Busca todos os usuários (nomes têm espaço — "João Silva" — então não dá pra
  // extrair o nome mencionado com um regex que para no primeiro \s; em vez disso,
  // casa contra a lista real de nomes cadastrados.
  const { data: todosUsuarios, error: errUs } = await supabase.from('auth_usuarios').select('id, nome');
  if (errUs) { console.error('[salvarMencoes] busca usuários:', errUs.message); return; }
  const nomesValidos = (todosUsuarios || []).filter((u) => u.nome?.trim());

  // Para cada @ no texto, acha o usuário cujo nome bate ali — prioriza o nome
  // mais longo (senão "@João Silva" também "acertaria" um usuário só "João").
  const mencionados = new Map<string, Livre>();
  for (const m of texto.matchAll(/@/g)) {
    const resto = texto.slice((m.index ?? 0) + 1);
    let melhor: Livre | null = null;
    for (const u of nomesValidos) {
      if (resto.startsWith(u.nome) && (!melhor || u.nome.length > melhor.nome.length)) melhor = u;
    }
    if (melhor) mencionados.set(String(melhor.id), melhor);
  }
  if (mencionados.size === 0) return;

  for (const u of mencionados.values()) {
    const uId = String(u.id);
    const mId = String(mencionanteId);
    if (uId === mId) continue;  // não menciona a si mesmo
    // 26/11/2026 (onda 4d): ler a caixa de OUTRA pessoa não é mais permitido; a função do banco só diz sim ou não
    const { data: jaTem, error: errCount } = await supabase.rpc('mencoes_ja_pendente', {
      p_mencionado: uId, p_contexto_id: contextoId, p_campo: campo,
    });
    if (errCount) { console.error('[salvarMencoes] check dup:', errCount.message); }
    if (jaTem !== true) {
      const { error: errIns } = await supabase.from('mencoes').insert({
        mencionado_id: uId, mencionado_nome: u.nome,
        mencionante_id: mId, mencionante_nome: mencionanteNome,
        contexto, contexto_id: contextoId, contexto_descricao: contextoDescricao,
        campo, texto_trecho: texto.slice(0, 200),
        aba_destino: abaDestino, lida: false, criado_em: new Date().toISOString(),
      });
      if (errIns) {
        console.error('[salvarMencoes] insert falhou:', errIns.message,
          '| mencionado_id:', uId, '| contexto_id:', contextoId);
      } else {
        console.log('[salvarMencoes] ✅ menção salva para', u.nome, '| contexto:', contextoId);
      }
    }
  }
}

// ── Componente principal ──────────────────────────────────────────────────────
interface Props {
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  placeholder?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;   // 12/11/2026: a área livre do Desenvolvimento já tinha nome acessível na caixa antiga
  className?: string;   // 12e67 (16/10/2026): a demanda avulsa troca o estilo solto de cada caixa por classe; sem isso a classe de quem chama não chegava ao campo
}

export default function MencaoTextarea({ value, onChange, rows = 3, placeholder, style, className, ariaLabel }: Props) {
  const users = useUsers();  // lista de usuários (cache singleton)

  const [sugestoes, setSugestoes] = useState<Livre[]>([]);
  const [showDrop,  setShowDrop]  = useState(false);
  const [dropStyle, setDropStyle] = useState<React.CSSProperties>({});
  const [atPos,     setAtPos]     = useState(0);

  const taRef   = useRef<HTMLTextAreaElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);

  // Fecha dropdown se clicar fora
  useEffect(() => {
    const fn = (e: MouseEvent) => {
      if (dropRef.current?.contains(e.target as Node)) return;
      if (taRef.current?.contains(e.target as Node)) return;
      setShowDrop(false);
    };
    document.addEventListener('mousedown', fn);
    return () => document.removeEventListener('mousedown', fn);
  }, []);

  function verificar(val: string, cursor: number) {
    if (!users.length) return; // usuários ainda não carregaram
    const antes = val.slice(0, cursor);
    const idx   = antes.lastIndexOf('@');
    if (idx === -1) { setShowDrop(false); return; }
    const frag = antes.slice(idx + 1);
    if (/[\s\n]/.test(frag)) { setShowDrop(false); return; }

    const filtrados = frag.length === 0
      ? users.slice(0, 10)
      : users.filter(u => combinaBusca(u.nome, frag)).slice(0, 10);

    if (!filtrados.length) { setShowDrop(false); return; }

    // Calcula posição fixed do dropdown logo abaixo do textarea
    const rect = taRef.current?.getBoundingClientRect();
    if (rect) {
      setDropStyle({
        position: 'fixed',
        top:      rect.bottom + 2,
        left:     rect.left,
        width:    Math.max(rect.width, 240),
        zIndex:   999999,
      });
    }
    setAtPos(idx);
    setSugestoes(filtrados);
    setShowDrop(true);
  }

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    onChange(val);
    verificar(val, e.target.selectionStart ?? val.length);
  };

  const handleKeyUp = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape') { setShowDrop(false); return; }
    const ta = taRef.current;
    if (ta) verificar(ta.value, ta.selectionStart ?? ta.value.length);
  };

  const selecionar = (u: Livre) => {
    const ta = taRef.current;
    if (!ta) return;
    const cursor = ta.selectionStart ?? value.length;
    const novo   = `${value.slice(0, atPos)}@${u.nome} ${value.slice(cursor)}`;
    onChange(novo);
    setShowDrop(false);
    setTimeout(() => {
      ta.focus();
      const pos = atPos + u.nome.length + 2;
      ta.setSelectionRange(pos, pos);
    }, 10);
  };

  // 12e56 (09/10/2026): só aparência — o campo é o do guia (acn-input) e a lista de sugestões, que também é a do RichTextInput, ganhou classes (acn-sug-*) e o
  // realce ao passar o mouse passou para o CSS; `style` (de quem chama) e `dropStyle` (a posição calculada) seguem valendo, repassados como antes
  return (
    <div className="acn-mtx-raiz">
      <textarea
        ref={taRef}
        value={value}
        onChange={handleChange}
        onKeyUp={handleKeyUp}
        rows={rows}
        aria-label={ariaLabel}
        placeholder={placeholder ?? 'Digite... use @Nome para mencionar alguém'}
        className={'acn-input acn-mtx' + (className ? ' ' + className : '')}
        style={style}
      />

      {/* Dropdown — renderizado via portal em fixed para escapar de overflow:hidden */}
      {showDrop && sugestoes.length > 0 && typeof document !== 'undefined' &&
        (() => {
          const el = (
            <div ref={dropRef} className={'acn-sug' + (taRef.current?.closest('.acn-vn') ? ' acn-vn' : '')} style={dropStyle}>
              <div className="acn-sug-tit">
                <Icone path={mdiAccountOutline} size={12} /> MENCIONAR USUÁRIO
              </div>
              {sugestoes.map(u => (
                <div
                  key={u.id}
                  className="acn-sug-item"
                  onMouseDown={e => { e.preventDefault(); selecionar(u); }}
                >
                  <span className="acn-sug-av">
                    {(u.nome || '?')[0].toUpperCase()}
                  </span>
                  <span className="acn-sug-nome">@{u.nome}</span>
                </div>
              ))}
            </div>
          );
          // Renderiza via portal para escapar de overflow:hidden
          try {
            return createPortal(el, document.body);
          } catch {
            return el; // fallback inline se portal falhar
          }
        })()
      }
    </div>
  );
}
