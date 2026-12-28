import React, { useState, useEffect, useCallback } from 'react';
import { intervaloVisivel } from './IntervaloVisivel';
import { bancoMencoes as supabase } from './banco';
import { enviarArquivoPrivado } from './ArquivoPrivado';   // 26/11/2026 (plano do bucket privado, B2)
import { LinkDeArquivo, GrupoDeArquivos } from './ArquivoPrivadoTela';   // 26/11/2026 (plano do bucket privado, B2)
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { ehAdminOuGerente, podeEditarParecerDaAnalise } from './utils/permissoes';
import { pedirTexto, confirmar } from './Feedback';
import { TextosSemCaixa, useRascunhos, type Rascunho } from './TextosPorGravar';
import { usePorGravar } from './PorGravar';
import { explicarErroDoBanco } from './ErroDoBanco';
import { diaBR, Botao, Selo } from './Interface';
import { FaixaVn, SeloVn } from './VisualNovo';
import { JanelaVn } from './VisualNovoJanela';
import Icone from './Icone';
import { mdiPencilOutline, mdiCheck, mdiTimerSand, mdiMagnify, mdiPlus, mdiCancel, mdiCheckCircleOutline, mdiPaperclip, mdiFileDocumentOutline, mdiGavel, mdiHandshakeOutline, mdiCalendarClockOutline, mdiLinkVariant, mdiChevronUp, mdiChevronDown } from '@mdi/js';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Database } from './banco/tipos.mencoes';
import './visual-novo-setor.css';

type LinhaDe<T extends 'analise_setores' | 'analise_solicitacoes' | 'analise_anexos'> = Database['public']['Tables'][T]['Row'];
export type SetorDaAnalise = LinhaDe<'analise_setores'>;
export type SolicitacaoDeAnalise = LinhaDe<'analise_solicitacoes'>;
export type SolicitacaoComSetores = SolicitacaoDeAnalise & { analise_setores: SetorDaAnalise[] };
type AnexoDaAnalise = LinhaDe<'analise_anexos'>;
/** O que o histórico guarda do processo de origem. */
type OrigemDaAnalise = Pick<SolicitacaoDeAnalise, 'id' | 'origem' | 'origem_titulo' | 'origem_numero'>;
type ResumoDaSolicitacao = Pick<SolicitacaoDeAnalise, 'id' | 'origem' | 'origem_id' | 'origem_titulo' | 'origem_numero' | 'criado_por' | 'criado_em' | 'status'>;
type PendenciaDoSetor = SetorDaAnalise & { analise_solicitacoes: ResumoDaSolicitacao | null };

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTES DE SETORES
// ─────────────────────────────────────────────────────────────────────────────
export const ANALISE_GRUPOS = [
  {
    grupo: 'Técnico / Comercial',
    opcoes: [
      { id: 'Comercial',  label: 'Comercial / ADM' },
      { id: 'Telecom',    label: 'Técnica Telecom' },
      { id: 'Engenharia', label: 'Técnica Engenharia' },
    ],
  },
  {
    grupo: 'Orçamento',
    opcoes: [
      { id: 'Orcamento', label: 'Análise Orçamentária' },
    ],
  },
  {
    // pedido do usuário em 22/10/2026: "análise de prazo no PV comercial" — o Comercial pede, pelo card, quanto tempo a venda leva para ser entregue; o parecer é o prazo.
    // Corrigido em 23/10/2026 (o usuário viu a primeira versão): quem responde é a ENGENHARIA, nas vendas que precisam de desenvolvimento — não o PCP (a primeira versão mandava para o PCP)
    grupo: 'Prazo (venda que precisa de desenvolvimento)',
    opcoes: [
      { id: 'Prazo', label: 'Análise de Prazo (Engenharia)' },
    ],
  },
  {
    grupo: 'Departamento',
    opcoes: [
      { id: 'Chicotes',    label: 'Chicotes' },
      { id: 'Serralheria', label: 'Serralheria' },
      { id: 'Producao',    label: 'Produção / Adaptação' },
      { id: 'Laboratorio', label: 'Laboratório' },
    ],
  },
];

export const SETOR_LABEL: Record<string, string> = {
  Comercial:  'Comercial/ADM',
  Telecom:    'Téc. Telecom',
  Engenharia: 'Téc. Engenharia',
  Orcamento:  'Orçamento',
  Prazo:      'Prazo (Engenharia)',
  Chicotes:   'Chicotes',
  Serralheria:'Serralheria',
  Producao:   'Produção',
  Laboratorio:'Laboratório',
};

// 12e46 (09/10/2026): a cor de cada setor saiu daqui para o design.css ([data-setor="…"] define --acn-setor); a aparência vive nas classes acn-ana-*

const BUCKET = 'acn-media';

const fmtDT = (v: string | null | undefined) => {
  if (!v) return '—';
  try { return new Date(v).toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' }); } catch { return v; }
};

// ─────────────────────────────────────────────────────────────────────────────
// CONCLUIR / REABRIR SETOR — helpers compartilhados
// Existem 3 lugares que finalizam a análise de um setor (este arquivo, em 2
// pontos, e AnaliseInboxPanel.tsx). Cada um reimplementava a mesma lógica com
// valores de status diferentes ('analisado' vs 'concluido' no setor,
// 'finalizada' vs 'concluido' na solicitação) — um setor concluído por um
// caminho não era reconhecido como concluído pelos outros (badge de
// progresso, painel de análise no card, aba "Todas" do inbox). Centralizando
// aqui pra garantir uma única verdade, igual fizemos com
// resolverMencoesRespondidas em MencaoTextarea.tsx.
// ─────────────────────────────────────────────────────────────────────────────
/** Dá a solicitação por finalizada quando todos os setores concluíram. Leitura recusada não vale como "todos concluíram" (27/12/2026); tenta duas vezes antes de devolver o erro. */
async function finalizarSeTodosConcluiram(solicitacaoId: string): Promise<{ todosOk: boolean; erro: unknown }> {
  let erro: unknown = null;
  for (let vez = 0; vez < 2; vez++) {
    const { data: todos, error } = await supabase.from('analise_setores').select('status').eq('solicitacao_id', solicitacaoId);
    if (error) { erro = error; continue; }
    if (!todos?.length || !todos.every((s) => s.status === 'analisado')) return { todosOk: false, erro: null };
    const { error: erroFim } = await supabase.from('analise_solicitacoes').update({ status: 'finalizada' }).eq('id', solicitacaoId);
    if (!erroFim) return { todosOk: true, erro: null };
    erro = erroFim;
  }
  return { todosOk: false, erro };
}

/** Lança erro, com o texto escrito dentro da mensagem, se o banco recusar ou se outra pessoa já concluiu ou cancelou (27/12/2026: a recusa passava calada, e quem chama limpava o texto). */
export async function concluirAnaliseSetor(setor: SetorDaAnalise, solicitacao: OrigemDaAnalise, opts: { notas?: string | null; usuario: string }) {
  const agora = new Date().toISOString();
  const notas = opts.notas?.trim() || null;
  const { data: gravou, error } = await supabase.from('analise_setores').update({
    status: 'analisado',
    analisado_por: opts.usuario,
    analisado_em: agora,
    notas,
    // concluir (de novo) recomeça o parecer: sem a marca de "editada" de uma conclusão anterior (07/10/2026)
    notas_editado_em: null,
    notas_editado_por: null,
  }).eq('id', setor.id).eq('status', 'pendente').select('id');   // só a pendente: não passa por cima do parecer que outra pessoa gravou nesse meio-tempo
  if (error || !gravou?.length) {
    const comTexto = (frase: string, texto = 'O que você escreveu não foi gravado:') => new Error(frase + (notas ? `\n\n${texto}\n${notas}` : ''));
    // pode ter valido mesmo assim: a resposta (desta vez ou da anterior) se perdeu na rede depois de gravar. Quem diz é o banco
    const { data: agoraNoBanco, error: erroReler } = await supabase.from('analise_setores').select('status, analisado_por, notas').eq('id', setor.id);
    const la = agoraNoBanco?.[0];
    if (erroReler || !la) throw comTexto('Não foi possível saber se a análise foi concluída' + (error ? ': ' + explicarErroDoBanco(error) : '.') + ' Atualize a tela antes de tentar de novo.', 'O que você escreveu:');
    const foiEla = la.status === 'analisado' && la.analisado_por === opts.usuario && (la.notas || null) === notas;
    if (!foiEla) throw comTexto(error ? 'Não foi possível concluir a análise: ' + explicarErroDoBanco(error) : la.status === 'analisado' ? `Não foi possível concluir: ${la.analisado_por || 'outra pessoa'} já concluiu esta análise.` : 'Não foi possível concluir: esta análise foi cancelada.');
  }

  const { todosOk, erro: erroFim } = await finalizarSeTodosConcluiram(solicitacao.id);
  if (erroFim) alert('A análise do setor foi gravada, mas não foi possível conferir se a solicitação inteira terminou (' + explicarErroDoBanco(erroFim) + '). Se ela continuar "em andamento" com todos os setores prontos, reabra este setor em Análises e conclua de novo.');

  try {
    await supabase.from('analise_logs').insert([{
      solicitacao_id: solicitacao.id,
      setor_id: setor.id,
      setor: setor.setor,
      origem: solicitacao.origem,
      origem_titulo: solicitacao.origem_titulo,
      origem_numero: solicitacao.origem_numero,
      acao: 'analise_finalizada',
      usuario: opts.usuario,
      notas,
      criado_em: agora,
    }]);
  } catch (_) { /* tabela pode não existir ainda */ }

  return { todosOk, agora };
}

// ─────────────────────────────────────────────────────────────────────────────
// CANCELAR SOLICITAÇÃO
// Manual: quem pediu, Admin ou Gerente. Automático (processo em Perdida /
// Perdido / Desistência) é feito por gatilho no banco — ver
// cancelar_analises_origem (migration analise_cancelamento).
// Setores já analisados ficam como estão: o parecer continua como registro.
// ─────────────────────────────────────────────────────────────────────────────
export function podeCancelarAnalise(sol: SolicitacaoDeAnalise, usuario: UsuarioLogado): boolean {
  if (!sol || sol.status !== 'em_andamento' || !usuario) return false;
  if (ehAdminOuGerente(usuario)) return true;
  const quem = String(sol.criado_por || '').trim().toLowerCase();
  return !!quem && (quem === String(usuario.nome || '').trim().toLowerCase()
                 || quem === String(usuario.email || '').trim().toLowerCase());
}

/** Pergunta o motivo e cancela. Devolve true se cancelou. */
export async function cancelarSolicitacaoAnalise(sol: SolicitacaoDeAnalise, usuario: UsuarioLogado): Promise<boolean> {
  if (!podeCancelarAnalise(sol, usuario)) {
    alert('Só quem pediu a análise, administradores e gerentes podem cancelá-la.');
    return false;
  }
  const motivo = await pedirTexto('Motivo do cancelamento desta solicitação de análise:');
  if (motivo == null) return false;
  if (!motivo.trim()) { alert('Informe o motivo do cancelamento.'); return false; }
  const agora = new Date().toISOString();
  const nome = usuario?.nome || usuario?.email || 'Usuário';
  // .eq('status','em_andamento'): se alguém concluiu nesse meio-tempo, não sobrescreve
  const { data, error } = await supabase.from('analise_solicitacoes')
    .update({ status: 'cancelada', cancelada_por: nome, cancelada_em: agora, motivo_cancelamento: motivo.trim() })
    .eq('id', sol.id).eq('status', 'em_andamento').select('id');
  if (error) { alert('Erro ao cancelar: ' + error.message); return false; }
  if (!data?.length) { alert('Esta solicitação não está mais em andamento (foi concluída ou cancelada por outra pessoa).'); return false; }
  await supabase.from('analise_setores').update({ status: 'cancelado' })
    .eq('solicitacao_id', sol.id).eq('status', 'pendente');
  try {
    await supabase.from('analise_logs').insert([{
      solicitacao_id: sol.id, origem: sol.origem, origem_titulo: sol.origem_titulo, origem_numero: sol.origem_numero,
      acao: 'solicitacao_cancelada', usuario: nome, notas: motivo.trim(), criado_em: agora,
    }]);
  } catch (_) { /* log é complementar */ }
  return true;
}

/** Pendências de análise por setor (só solicitações em andamento). */
export async function contarAnalisesPendentesPorSetor(): Promise<Record<string, number>> {
  const { data } = await supabase.from('analise_setores')
    .select('setor, analise_solicitacoes!inner(status)')
    .eq('status', 'pendente').eq('analise_solicitacoes.status', 'em_andamento');
  const cont: Record<string, number> = {};
  (data || []).forEach((r) => { cont[r.setor] = (cont[r.setor] || 0) + 1; });
  return cont;
}

/** Reabrir apaga o parecer do setor no banco (ele fica no histórico). Só vale se o parecer ainda é o que a tela mostrava e se a solicitação não foi cancelada; senão lança erro, sem mudar nada. */
export async function reabrirAnaliseSetor(setor: SetorDaAnalise) {
  const { data: sol, error: erroLer } = await supabase.from('analise_solicitacoes').select('status').eq('id', setor.solicitacao_id!);
  if (erroLer || !sol?.length) throw new Error('Não foi possível reabrir a análise' + (erroLer ? ': ' + explicarErroDoBanco(erroLer) : '.'));
  if (sol[0].status === 'cancelada') throw new Error('Não foi possível reabrir: esta solicitação foi cancelada.');
  let q = supabase.from('analise_setores').update({
    status: 'pendente', analisado_por: null, analisado_em: null, notas: null, notas_editado_em: null, notas_editado_por: null,
  }).eq('id', setor.id).eq('status', setor.status!);
  q = setor.analisado_em ? q.eq('analisado_em', setor.analisado_em) : q.is('analisado_em', null);
  q = setor.notas_editado_em ? q.eq('notas_editado_em', setor.notas_editado_em) : q.is('notas_editado_em', null);
  const { data, error } = await q.select('id');
  if (error) throw new Error('Não foi possível reabrir a análise: ' + explicarErroDoBanco(error));
  if (!data?.length) throw new Error('Não foi possível reabrir: o parecer mudou depois que esta tela foi lida. Confira o de agora e reabra de novo.');
  const { error: erroSol } = await supabase.from('analise_solicitacoes').update({ status: 'em_andamento' }).eq('id', setor.solicitacao_id!).neq('status', 'cancelada');
  if (erroSol) alert('O setor foi reaberto, mas não foi possível pôr a solicitação de volta em andamento (' + explicarErroDoBanco(erroSol) + ').');
}

// ─────────────────────────────────────────────────────────────────────────────
// EDITAR O PARECER DE UMA ANÁLISE JÁ CONCLUÍDA  (pedido do usuário em 07/10/2026)
// Só o autor da análise (analisado_por) edita — ver podeEditarParecerDaAnalise. Antes o único caminho era "Reabrir", que APAGAVA o parecer e a assinatura.
// A edição guarda quem e quando (notas_editado_*) para a tela mostrar a marca discreta "editada", e deixa uma linha 'analise_editada' no histórico (analise_logs);
// o texto original continua na linha 'analise_finalizada'. Não muda o status, o autor nem a data da análise.
// ─────────────────────────────────────────────────────────────────────────────
export async function editarParecerAnalise(setor: SetorDaAnalise, solicitacao: OrigemDaAnalise, novoTexto: string, usuario: UsuarioLogado): Promise<{ ok: boolean; motivo?: string }> {
  if (!podeEditarParecerDaAnalise(usuario, setor)) return { ok: false, motivo: 'Só quem fez a análise pode editar o parecer.' };
  const notas = String(novoTexto ?? '').trim() || null;
  if (notas === (String(setor.notas || '').trim() || null)) return { ok: false, motivo: 'O texto não mudou.' };
  const agora = new Date().toISOString();
  const nome = usuario?.nome || usuario?.email || 'Usuário';
  // status e autor na condição: se alguém reabriu ou concluiu de novo nesse meio-tempo, a edição não sobrescreve o parecer novo
  const { data, error } = await supabase.from('analise_setores')
    .update({ notas, notas_editado_em: agora, notas_editado_por: nome })
    .eq('id', setor.id).eq('status', 'analisado').eq('analisado_por', setor.analisado_por!).select('id');
  if (error) return { ok: false, motivo: 'Erro ao salvar: ' + error.message };
  if (!data?.length) return { ok: false, motivo: 'Esta análise foi reaberta ou concluída de novo por outra pessoa. Atualize a tela e confira.' };
  try {
    await supabase.from('analise_logs').insert([{
      solicitacao_id: setor.solicitacao_id, setor_id: setor.id, setor: setor.setor,
      origem: solicitacao?.origem, origem_titulo: solicitacao?.origem_titulo, origem_numero: solicitacao?.origem_numero,
      acao: 'analise_editada', usuario: nome, notas, criado_em: agora,
    }]);
  } catch (_) { /* o histórico é complementar */ }
  return { ok: true };
}

const fmtDTAno = (v: string | null) => {
  if (!v) return '—';
  try { return new Date(v).toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' }); } catch { return v; }
};

/** Quem e quando do parecer. Pedido do usuário em 07/10/2026: depois de uma edição, o autor, a data e a hora mostrados são os da EDIÇÃO (e não os da criação da análise).
 *  `outraPessoa` só é verdadeiro se quem editou não é quem fez a análise — hoje só o autor edita (regra de 07/10/2026), então isso só acontece se a regra mudar; fica pronto. */
export function autoriaDoParecer(setor: SetorDaAnalise) {
  const editada = !!setor?.notas_editado_em;
  const autor = String(setor?.analisado_por || '');
  const editor = String(setor?.notas_editado_por || '');
  return {
    editada,
    autor,
    // mesma pessoa que fez a análise: vale o nome como ele foi gravado na análise (a edição pode ter vindo com outra caixa de letras)
    quem: (editada && editor && autor && editor.trim().toLowerCase() !== autor.trim().toLowerCase()) ? editor : (autor || editor),
    quando: editada ? setor.notas_editado_em : setor?.analisado_em,
    outraPessoa: editada && !!editor && !!autor && editor.trim().toLowerCase() !== autor.trim().toLowerCase(),
  };
}

/** Marca discreta ao lado de "por Fulano · data": só aparece se o parecer foi editado depois de concluído; o mouse em cima diz quem e quando.
 *  Se quem editou NÃO é o autor da análise, acrescenta (bem de leve) de quem foi a análise original. */
export function MarcaEditada({ setor }: { setor: SetorDaAnalise }) {
  const a = autoriaDoParecer(setor);
  if (!a.editada) return null;
  return (
    <span title={`Parecer editado por ${a.quem || '—'} em ${fmtDTAno(setor.notas_editado_em)}${a.outraPessoa ? ` · análise feita por ${a.autor}` : ''}`}
      className="acn-ana-marca">
      · editada{a.outraPessoa && <span className="acn-ana-marca-outra"> · análise de {a.autor}</span>}
    </span>
  );
}

/** Mostra o parecer (children) e, só para o autor da análise, o atalho discreto de editar. O texto em edição mora em quem mostra a lista (`rascunho`): reler ou recolher não o perde. */
export function ParecerEditavel({ setor, solicitacao, currentUser, onSaved, rascunho, children }: {
  setor: SetorDaAnalise; solicitacao: OrigemDaAnalise; currentUser: UsuarioLogado; onSaved?: () => void; rascunho: Rascunho; children?: React.ReactNode;
}) {
  const editando = rascunho.texto !== null, texto = rascunho.texto ?? '', setEscrito = rascunho.mudar;
  const [salvando, setSalvando] = useState(false);
  const pode = podeEditarParecerDaAnalise(currentUser, setor);

  if (!editando) {
    return (
      <>
        {children}
        {pode && (
          <Botao variante="discreto" pequeno icone={mdiPencilOutline} className="acn-ana-editar"
            onClick={() => setEscrito(setor.notas || '')}
            title="Só quem fez esta análise pode editar o parecer">
            {setor.notas ? 'Editar parecer' : 'Adicionar observação'}
          </Botao>
        )}
      </>
    );
  }

  const igual = (texto.trim() || null) === (String(setor.notas || '').trim() || null);
  const salvar = async () => {
    setSalvando(true); rascunho.gravando(true);
    const r = await editarParecerAnalise(setor, solicitacao, texto, currentUser);
    setSalvando(false); rascunho.gravando(false);
    if (!r.ok) { alert(r.motivo); return; }
    setEscrito(null);
    onSaved?.();
  };
  return (
    <div className="acn-ana-edicao" data-acn-nao-suja="">
      <textarea value={texto} readOnly={salvando} onChange={e => setEscrito(e.target.value)} rows={4} autoFocus className="acn-input"
        aria-label="Editar o parecer da análise" />
      <div className="acn-ana-edicao-botoes">
        {/* com outro texto por gravar no painel, o "Salvar e fechar" do clique fora gravaria só este: a marca tira o atalho */}
        <Botao variante="primario" pequeno onClick={salvar} disabled={salvando || igual} data-acn-parte={igual || rascunho.outros ? '' : undefined}>
          {salvando ? 'Salvando...' : 'Salvar'}
        </Botao>
        <Botao pequeno onClick={() => setEscrito(null)} disabled={salvando}>Cancelar</Botao>
        <span className="acn-ajuda">O parecer fica marcado como editado.</span>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MODAL SOLICITAR ANÁLISE  (usado em Licitações e CRM)
// ─────────────────────────────────────────────────────────────────────────────
export function ModalSolicitarAnalise({
  origem,         // 'licitacao' | 'crm'
  origemId,
  origemTitulo,
  origemNumero,
  currentUser,
  onClose,
  onSaved,
}: { origem: string; origemId: string; origemTitulo?: string | null; origemNumero?: string | null; currentUser: UsuarioLogado; onClose: () => void; onSaved?: () => void }) {
  const [selecionados, setSelecionados] = useState<string[]>([]);
  const [salvando, setSalvando]         = useState(false);
  const [existentes, setExistentes]     = useState<string[]>([]); // setores já solicitados ativos
  const [naoConferiu, setNaoConferiu]   = useState(false);   // leitura recusada não vale como "nada foi pedido ainda"

  useEffect(() => {
    // carrega setores já solicitados e pendentes/em_andamento
    supabase
      .from('analise_solicitacoes')
      .select('id, analise_setores(setor, status)')
      .eq('origem_id', origemId)
      .eq('status', 'em_andamento')
      .then(({ data, error }) => {
        setNaoConferiu(!!error);
        const already: string[] = [];
        (data || []).forEach((sol) => {
          (sol.analise_setores || []).forEach((s) => {
            if (s.status === 'pendente') already.push(s.setor);
          });
        });
        setExistentes(already);
      });
  }, [origemId]);

  const toggle = (id: string) =>
    setSelecionados(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const salvar = async () => {
    const novos = selecionados.filter(s => !existentes.includes(s));
    if (!novos.length) { alert('Selecione ao menos um setor que ainda não foi solicitado.'); return; }
    setSalvando(true);
    // criar solicitação
    const { data: sol, error } = await supabase
      .from('analise_solicitacoes')
      .insert({
        origem,
        origem_id: origemId,
        origem_titulo: origemTitulo,
        origem_numero: origemNumero || null,
        setores: novos,
        criado_por: currentUser?.nome || currentUser?.email || 'Usuário',
      })
      .select()
      .single();
    if (error || !sol) { alert('Erro ao criar solicitação: ' + (error?.message || 'unknown')); setSalvando(false); return; }

    // criar um registro por setor
    const rows = novos.map(s => ({ solicitacao_id: sol.id, setor: s, status: 'pendente' }));
    const { data: gravados, error: erroSetores } = await supabase.from('analise_setores').insert(rows).select('id');
    if (erroSetores || gravados?.length !== rows.length) {   // 27/12/2026: a janela fechava como se tivesse dado certo, e nenhum setor recebia o pedido
      const { error: erroCancelar } = await supabase.from('analise_solicitacoes').update({ status: 'cancelada', cancelada_por: sol.criado_por, cancelada_em: new Date().toISOString(), motivo_cancelamento: 'Os setores não foram gravados: pedido refeito' }).eq('id', sol.id);
      alert('Não foi possível pedir a análise: ' + (erroSetores ? explicarErroDoBanco(erroSetores) : 'nem todos os setores foram gravados.') + (erroCancelar ? ' Um pedido sem setor ficou na aba Análise: cancele-o por lá.' : ' Nada foi pedido, tente de novo.'));
      setSalvando(false); return;
    }

    setSalvando(false);
    onSaved?.();
    onClose();
  };

  const qtdNovos = selecionados.filter(s => !existentes.includes(s)).length;
  return (
    <JanelaVn tamanho="pequena" classeFundo="acn-van-ov" titulo="Solicitar Análise" sub={origemTitulo} onFechar={onClose}
      rodape={<>
        <Botao variante="primario" icone={salvando ? undefined : mdiCheck} onClick={salvar} disabled={salvando || qtdNovos === 0}>
          {salvando ? 'Solicitando...' : `Solicitar Análise (${qtdNovos} setor${qtdNovos !== 1 ? 'es' : ''})`}
        </Botao>
        <Botao onClick={onClose}>Cancelar</Botao>
      </>}>
      <p className="acn-van-intro">Selecione os setores que devem analisar este processo. Cada setor receberá a demanda em sua aba correspondente.</p>
      {naoConferiu && <FaixaVn tom="atencao" titulo="Não foi possível conferir o que já foi pedido">Veja na aba Análise se o setor já não está analisando.</FaixaVn>}
      {ANALISE_GRUPOS.map(g => (
        <fieldset key={g.grupo} className="acn-van-grupo">
          <legend>{g.grupo}</legend>
          {g.opcoes.map(op => {
            const jaAtivo = existentes.includes(op.id);
            return (
              <label key={op.id} data-setor={op.id} className="acn-van-op" data-ja={jaAtivo ? '' : undefined}>
                <input type="checkbox" checked={selecionados.includes(op.id) || jaAtivo} disabled={jaAtivo} onChange={() => !jaAtivo && toggle(op.id)} />
                <span>{op.label}</span>
                {jaAtivo && <SeloVn tom="atencao" icone={mdiTimerSand}>Já solicitado</SeloVn>}
              </label>
            );
          })}
        </fieldset>
      ))}
    </JanelaVn>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STATUS BADGE  (para LicitCard e CRM card — mostra progresso da análise)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * O andamento da análise de VÁRIOS cartões numa consulta só (28/10/2026). O selo antes fazia uma consulta por cartão: com ~200 cartões no CRM, cada vez que o quadro era desenhado saíam ~200
 * consultas, e numa repetição em ciclo (8 pessoas com o CRM aberto, 28/10 às 15:25) foram ~180 por segundo, o que esgotou as conexões do banco e deixou o sistema fora por mais de 1 hora.
 * Devolve origem_id → { total, feitos }; só entra quem tem análise em andamento. Lança erro se uma leitura falhar (quem chama mantém o que já estava na tela).
 */
export async function carregarAnalisePorOrigem(origemIds: string[]): Promise<Record<string, { total: number; feitos: number }>> {
  const ids = [...new Set((origemIds || []).filter(Boolean).map(String))];
  const saida: Record<string, { total: number; feitos: number }> = {};
  for (let i = 0; i < ids.length; i += 100) {
    const { data, error } = await supabase.from('analise_solicitacoes').select('origem_id, analise_setores(status)')
      .in('origem_id', ids.slice(i, i + 100)).eq('status', 'em_andamento');
    if (error) throw new Error(error.message);
    (data || []).forEach((sol) => {
      const x = (saida[sol.origem_id] ||= { total: 0, feitos: 0 });
      (sol.analise_setores || []).forEach((s) => { x.total++; if (s.status === 'analisado') x.feitos++; });
    });
  }
  return saida;
}

/** O selo não consulta mais o banco: quem desenha o quadro lê tudo de uma vez (`carregarAnalisePorOrigem`) e passa o `info` de cada cartão. */
export function AnaliseStatusBadge({ info }: { origemId?: string; info?: { total: number; feitos: number } | null }) {
  if (!info || !info.total) return null;

  const done = info.feitos === info.total;
  return (
    <Selo familia={done ? 'ok' : 'atencao'} ponto={false}>
      <Icone path={done ? mdiCheckCircleOutline : mdiMagnify} size={11} />{done ? 'Análise OK' : `Análise ${info.feitos}/${info.total}`}
    </Selo>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PAINEL DE STATUS DA ANÁLISE  (aba Análise no modal de Licitação/CRM)
// ─────────────────────────────────────────────────────────────────────────────
export function AnaliseStatusPanel({ origemId, currentUser, onSolicitarNova }: {
  origemId: string; origemTitulo?: string | null; origemNumero?: string | null; origem?: string; currentUser: UsuarioLogado; onSolicitarNova: () => void;
}) {
  const [solicitacoes, setSolicitacoes] = useState<SolicitacaoComSetores[]>([]);
  const [erro, setErro] = useState('');
  const [loading, setLoading] = useState(true);
  const { de, ha, indo, semCaixa } = useRascunhos();   // o parecer em edição e a observação de cada setor: concluir ou cancelar outro setor relê a lista e os apagava
  const obsDe = (s: SetorDaAnalise) => de('obs:' + s.id, '', 'A observação do setor ' + (SETOR_LABEL[s.setor] || s.setor));
  const [finalizando, setFinalizando] = useState<string|null>(null);
  usePorGravar('Texto da análise', ha, indo);
  // outra pessoa reabriu o setor com o parecer dele em edição aqui: o texto passa para a caixa da observação, senão sumiria da tela e voltaria depois por cima do parecer novo
  useEffect(() => {
    solicitacoes.flatMap(s => s.analise_setores || []).filter(s => s.status === 'pendente' && de(s.id).texto !== null).forEach(s => {
      const r = de(s.id);
      if (r.mudou) obsDe(s).mudar([obsDe(s).texto, r.texto].map(t => (t || '').trim()).filter(Boolean).join('\n\n'));
      r.mudar(null);
    });
  }, [solicitacoes]);

  const load = useCallback(async (silencioso = false) => {
    if (!silencioso) setLoading(true);
    const { data, error } = await supabase
      .from('analise_solicitacoes')
      .select('*, analise_setores(*)')
      .eq('origem_id', origemId)
      .order('criado_em', { ascending: false });
    setErro(error ? error.message || 'falha ao ler' : '');
    if (!error) setSolicitacoes(data || []);   // leitura recusada não vale como "nenhuma análise": fica o que já estava na tela
    setLoading(false);
  }, [origemId]);

  // Tempo real: nova solicitação (modal), conclusão ou cancelamento por outra
  // pessoa aparecem sem fechar e abrir o card. Silencioso: não pisca a tela nem
  // tira o foco de quem está escrevendo o parecer.
  useEffect(() => {
    load();
    const ch = supabase.channel(`analise-painel-${origemId}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event:'*', schema:'public', table:'analise_solicitacoes', filter:`origem_id=eq.${origemId}` }, () => load(true))
      .on('postgres_changes', { event:'*', schema:'public', table:'analise_setores' }, () => load(true))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [load]);

  const concluirSetor = async (setor: SetorDaAnalise, sol: SolicitacaoDeAnalise) => {
    if (!await confirmar(`Concluir a análise do setor ${setor?.setor || ''}?`)) return;
    setFinalizando(setor.id); obsDe(setor).gravando(true);
    const usuario = currentUser?.nome || currentUser?.email || 'Sistema';
    try { await concluirAnaliseSetor(setor, sol, { notas: obsDe(setor).texto || undefined, usuario }); }
    catch (e) { alert((e as Error).message); setFinalizando(null); obsDe(setor).gravando(false); load(true); return; }   // o texto escrito fica na caixa
    setFinalizando(null);
    obsDe(setor).mudar(null); de(setor.id).mudar(null);
    load(true);
  };

  if (loading) return <div className="acn-vn acn-empty">Carregando...</div>;

  const ativas = solicitacoes.filter(s => s.status === 'em_andamento');
  const finalizadas = solicitacoes.filter(s => s.status === 'finalizada');
  const canceladas = solicitacoes.filter(s => s.status === 'cancelada');
  // a caixa que existe agora: a observação em cada setor que ainda não respondeu, o parecer em cada um que respondeu. O texto da que saiu (solicitação cancelada) aparece para copiar
  const temCaixa = (chave: string) => [...ativas, ...finalizadas].some(sol => (sol.analise_setores || []).some(s =>
    chave === 'obs:' + s.id ? sol.status === 'em_andamento' && s.status !== 'analisado' && s.status !== 'cancelado' : chave === s.id && (s.status === 'analisado' || sol.status === 'finalizada')));
  const cancelar = async (sol: SolicitacaoDeAnalise) => { if (await cancelarSolicitacaoAnalise(sol, currentUser)) load(true); };

  return (
    <div className="acn-vn acn-van-painel">
      <div className="acn-vn-cartao acn-van-pedir">
        <div><b>Solicitar Análise Técnica/Comercial</b><small>Demande a análise para os setores necessários.</small></div>
        <Botao variante="primario" icone={mdiPlus} onClick={onSolicitarNova}>Solicitar</Botao>
      </div>

      {erro && <FaixaVn tom="ruim" titulo="Não foi possível ler as análises" acao={<Botao pequeno onClick={() => load()}>Tentar de novo</Botao>}>Isso não quer dizer que não haja nenhuma. ({erro})</FaixaVn>}

      <TextosSemCaixa textos={semCaixa(temCaixa)} de={de} />
      {ativas.map(sol => {
        const setores = sol.analise_setores || [];
        const qtdFeita = setores.filter(s => s.status === 'analisado').length;
        const pct = setores.length ? Math.round((qtdFeita/setores.length)*100) : 0;
        return (
          <section key={sol.id} className="acn-vn-cartao acn-van-sol">
            <header>
              <div><b>Solicitação em andamento</b><small>por {sol.criado_por} · {fmtDT(sol.criado_em)}</small></div>
              <div className="acn-van-prog">
                <span>{qtdFeita}/{setores.length} setores</span>
                <div className="acn-van-barra"><i data-cheio={pct === 100 ? '' : undefined} style={{ width: `${pct}%` }} /></div>
              </div>
              {podeCancelarAnalise(sol, currentUser) && (
                <Botao variante="perigo-sec" pequeno icone={mdiCancel} onClick={() => cancelar(sol)} title="Cancelar esta solicitação (pede o motivo)">Cancelar</Botao>
              )}
            </header>
            {setores.map(s => (
              <LinhaDoSetor key={s.id} s={s}>
                {s.status === 'analisado' ? (
                  <ParecerEditavel setor={s} solicitacao={sol} currentUser={currentUser} rascunho={de(s.id, s.notas || '')} onSaved={() => load(true)}>
                    {s.notas && <p className="acn-van-parecer">{s.notas}</p>}
                  </ParecerEditavel>
                ) : s.status === 'cancelado' ? null : (
                  <div className="acn-van-obs">
                    <textarea className="acn-input" rows={4} readOnly={finalizando === s.id} aria-label={'Observações da análise de ' + (SETOR_LABEL[s.setor] || s.setor)}
                      value={obsDe(s).texto || ''}
                      onChange={e => obsDe(s).mudar(e.target.value)}
                      placeholder="Observações da análise (opcional)..." />
                    <Botao variante="primario" icone={finalizando === s.id ? mdiTimerSand : mdiCheckCircleOutline} onClick={() => concluirSetor(s, sol)} disabled={finalizando === s.id}>
                      {finalizando === s.id ? 'Salvando...' : 'Análise Finalizada'}
                    </Botao>
                  </div>
                )}
              </LinhaDoSetor>
            ))}
          </section>
        );
      })}

      {finalizadas.length > 0 && (
        <details open className="acn-van-det">
          <summary>{finalizadas.length} análise{finalizadas.length>1?'s':''} finalizada{finalizadas.length>1?'s':''}</summary>
          {finalizadas.map(sol => (
            <section key={sol.id} className="acn-vn-cartao acn-van-sol">
              <header><small>Solicitado por {sol.criado_por} · {fmtDT(sol.criado_em)}</small></header>
              {(sol.analise_setores || []).map(s => (
                <LinhaDoSetor key={s.id} s={s} feito>
                  <ParecerEditavel setor={s} solicitacao={sol} currentUser={currentUser} rascunho={de(s.id, s.notas || '')} onSaved={() => load(true)}>
                    {s.notas ? <p className="acn-van-parecer">{s.notas}</p> : <p className="acn-van-sem">Este setor concluiu sem escrever observação.</p>}
                  </ParecerEditavel>
                </LinhaDoSetor>
              ))}
            </section>
          ))}
        </details>
      )}

      {canceladas.length > 0 && (
        <details className="acn-van-det">
          <summary>{canceladas.length === 1 ? '1 solicitação cancelada' : canceladas.length + ' solicitações canceladas'}</summary>
          {canceladas.map(sol => (
            <section key={sol.id} className="acn-vn-cartao acn-van-sol">
              <small>Solicitado por {sol.criado_por} · {fmtDT(sol.criado_em)} — cancelada por <strong>{sol.cancelada_por || '—'}</strong>{sol.cancelada_em ? ' em ' + fmtDT(sol.cancelada_em) : ''}</small>
              {sol.motivo_cancelamento && <p className="acn-van-parecer">Motivo: {sol.motivo_cancelamento}</p>}
              <div className="acn-van-selos">
                {(sol.analise_setores || []).map(s => (
                  <SeloVn key={s.id} tom={s.status === 'analisado' ? 'bom' : 'neutro'} icone={s.status === 'analisado' ? undefined : mdiCancel}>{SETOR_LABEL[s.setor] || s.setor}: {s.status === 'analisado' ? 'analisado' : 'cancelado'}</SeloVn>
                ))}
              </div>
            </section>
          ))}
        </details>
      )}

      {!erro && !ativas.length && !finalizadas.length && !canceladas.length && <div className="acn-empty">Nenhuma análise solicitada ainda para este processo.</div>}
    </div>
  );
}

/** Um setor dentro da solicitação: a situação, quem analisou e quando, e embaixo o parecer (ou a caixa para escrevê-lo). */
function LinhaDoSetor({ s, feito = s.status === 'analisado', children }: { s: SetorDaAnalise; /** na solicitação finalizada todo setor concluiu, mesmo o antigo gravado com outro nome de situação */ feito?: boolean; children: React.ReactNode }) {
  const a = autoriaDoParecer(s);
  return (
    <div className="acn-van-setor">
      <div className="acn-van-setor-cab">
        <b>{SETOR_LABEL[s.setor] || s.setor}</b>
        <SeloVn tom={feito ? 'bom' : s.status === 'cancelado' ? 'neutro' : 'atencao'} icone={feito ? undefined : s.status === 'cancelado' ? mdiCancel : mdiTimerSand}>{feito ? 'Analisado' : s.status === 'cancelado' ? 'Cancelado' : 'Pendente'}</SeloVn>
        {feito && (a.quem || a.quando) && <small>{[a.quem && 'por ' + a.quem, a.quando && fmtDT(a.quando)].filter(Boolean).join(' · ')}</small>}
        {feito && <MarcaEditada setor={s} />}
      </div>
      {children}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ANALISE WIDGET  (embutido nas abas de destino — Comercial, Engenharia, etc.)
// ─────────────────────────────────────────────────────────────────────────────
export default function AnaliseWidget({ setor, currentUser, onAbrirOrigem, onContagem }: { setor: string; currentUser: UsuarioLogado; /** quantas análises esperam o setor (o número da aba) */ onContagem?: (n: number) => void; onAbrirOrigem?: (origem: string, origemId: string) => void }) {
  const [analises, setAnalises]     = useState<PendenciaDoSetor[]>([]);
  const [erro, setErro]             = useState('');
  const [erroAnexos, setErroAnexos] = useState(false);
  const [loading, setLoading]       = useState(true);
  const [expandido, setExpandido]   = useState<string|null>(null);
  const [notas, setNotas]           = useState<Record<string,string>>({});
  const [aprovando, setAprovando]   = useState<string|null>(null);
  const [uploadando, setUploadando] = useState<string|null>(null); // solicitacao_id sendo uploadado
  const [anexos, setAnexos]         = useState<Record<string,AnexoDaAnalise[]>>({});
  const [collapsed, setCollapsed]   = useState(false);
  // Pedido do usuário em 05/10/2026 (só a tela do Telecom): ordenar as análises pela data de disputa do processo de origem.
  // "Mais recente" = a data mais nova primeiro; "menos recente" = a mais antiga primeiro. A escolha fica lembrada neste computador.
  const [ordem, setOrdem] = useState(() => { try { return localStorage.getItem('acn-analise-ordem') || 'padrao'; } catch { return 'padrao'; } });
  const [disputas, setDisputas] = useState<Record<string, { quando: Date; texto: string }>>({});   // origem_id → { quando, texto }
  useEffect(() => { onContagem?.(analises.length); }, [analises]);

  const load = useCallback(async (silent=false) => {
    if (!silent) setLoading(true);
    // busca setores pendentes para este setor, com join na solicitacao
    const { data, error } = await supabase
      .from('analise_setores')
      .select('*, analise_solicitacoes(id, origem, origem_id, origem_titulo, origem_numero, criado_por, criado_em, status)')
      .eq('setor', setor)
      .eq('status', 'pendente')
      .order('id', { ascending: false });
    setErro(error ? error.message || 'falha ao ler' : '');
    if (error) { if (!silent) setLoading(false); return; }   // leitura recusada não vale como "nenhuma pendente": fica o que já estava na tela
    const items: PendenciaDoSetor[] = (data || []).filter(i => i.analise_solicitacoes?.status === 'em_andamento');
    setAnalises(items);
    if (!silent) setLoading(false);
    // Data de disputa do processo de origem, só para ordenar a lista do Telecom: licitação = `licitacoes.data_disputa` (com hora);
    // processo do CRM = `crm_oportunidades.data_sessao` (só o dia) + `hora_sessao` (texto). Sem data = vai para o fim da lista, nas duas ordens.
    if (setor === 'Telecom' && items.length) {
      const idsDe = (o: string) => [...new Set(items.flatMap(i => i.analise_solicitacoes || []).filter(s => s.origem === o && s.origem_id).map(s => s.origem_id))];
      const lic = idsDe('licitacao'), crm = idsDe('crm');
      const [rl, rc] = await Promise.all([
        lic.length ? supabase.from('licitacoes_basico').select('id,data_disputa').in('id', lic) : Promise.resolve({ data: [] }),
        crm.length ? supabase.from('crm_oportunidades_basico').select('id,data_sessao,hora_sessao').in('id', crm) : Promise.resolve({ data: [] }),
      ]);
      const mapa: Record<string, { quando: Date; texto: string }> = {};
      (rl.data || []).forEach((l: { id: string | null; data_disputa: string | null }) => { if (l.id && l.data_disputa) mapa[l.id] = { quando: new Date(l.data_disputa), texto: new Date(l.data_disputa).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) }; });
      (rc.data || []).forEach((c: { id: string | null; data_sessao: string | null; hora_sessao: string | null }) => { if (c.id && c.data_sessao) mapa[c.id] = { quando: new Date(String(c.data_sessao).slice(0, 10) + 'T00:00:00'), texto: diaBR(c.data_sessao) + (c.hora_sessao ? ' ' + c.hora_sessao : '') }; });
      setDisputas(mapa);
    }
    // carrega anexos para cada solicitação
    if (items.length) {
      const ids = [...new Set(items.flatMap(i => i.analise_solicitacoes?.id || []))];
      const { data: anx, error: erroAnx } = await supabase.from('analise_anexos').select('*').in('solicitacao_id', ids);
      setErroAnexos(!!erroAnx);
      if (erroAnx) return;
      const grouped: Record<string,AnexoDaAnalise[]> = {};
      (anx || []).forEach(a => {
        if (!a.solicitacao_id) return;
        if (!grouped[a.solicitacao_id]) grouped[a.solicitacao_id] = [];
        grouped[a.solicitacao_id].push(a);
      });
      setAnexos(grouped);
    }
  }, [setor]);

  // Tempo real: a pendência aparece (ou some, se cancelada/concluída) na hora.
  // O intervalo continua como rede de segurança se a conexão cair.
  useEffect(() => {
    load();
    const t = intervaloVisivel(() => load(true), 180000); // 12/11/2026: era 60 s; o tempo real já atualiza na hora
    const ch = supabase.channel(`analise-widget-${setor}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event:'*', schema:'public', table:'analise_setores' }, () => load(true))
      .on('postgres_changes', { event:'*', schema:'public', table:'analise_solicitacoes' }, () => load(true))
      .subscribe();
    return () => { clearInterval(t); supabase.removeChannel(ch); };
  }, [load]);

  const marcarAnalisado = async (item: PendenciaDoSetor) => {
    setAprovando(item.id);
    const nota = notas[item.id] || item.notas || null;
    const sol = item.analise_solicitacoes;
    if (sol) {
      try { await concluirAnaliseSetor(item, sol, { notas: nota, usuario: currentUser?.nome || currentUser?.email || 'Sistema' }); }
      catch (e) { alert((e as Error).message); }
    }
    setAprovando(null);
    load();
  };

  const uploadAnexo = async (solicitacaoId: string, files: FileList | File[]) => {
    setUploadando(solicitacaoId);
    const lista = Array.from(files);
    const falhas: string[] = [];   // 16/10/2026: o envio que falhava era ignorado, o arquivo só não aparecia na lista
    for (const file of lista) {
      const path = `analise/${solicitacaoId}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`;
      // bucket privado (plano do bucket privado, B2, 26/11/2026): o banco guarda "privado:<caminho>"
      const { valor: valorPriv, erro: erroUp } = await enviarArquivoPrivado(path, file, file.type || undefined);
      if (!valorPriv) { falhas.push(`${file.name}: ${explicarErroDeEnvio(erroUp, file)}`); continue; }
      const { error: erroReg } = await supabase.from('analise_anexos').insert({
        solicitacao_id: solicitacaoId,
        nome: file.name,
        url: valorPriv,
        criado_por: currentUser?.nome || 'Sistema',
        setor,
      });
      if (erroReg) falhas.push(`${file.name}: o arquivo subiu, mas não foi registrado na análise (${erroReg.message})`);
    }
    // reload anexos após enviar todos
    const { data: anx, error: erroAnx } = await supabase.from('analise_anexos').select('*').eq('solicitacao_id', solicitacaoId);
    setErroAnexos(!!erroAnx);
    if (!erroAnx) setAnexos(prev => ({ ...prev, [solicitacaoId]: anx || [] }));
    setUploadando(null);
    if (falhas.length) alert('Não foi possível anexar estes arquivos:\n\n' + falhas.join('\n'));
  };

  // Lista na ordem escolhida (só Telecom; nos outros setores segue a ordem de sempre)
  const lista = (() => {
    if (setor !== 'Telecom' || ordem === 'padrao') return analises;
    const quando = (i: PendenciaDoSetor) => disputas[i.analise_solicitacoes?.origem_id || '']?.quando.getTime();
    return [...analises].sort((a, b) => {
      const ta = quando(a), tb = quando(b);
      if (ta == null && tb == null) return 0;
      if (ta == null) return 1;
      if (tb == null) return -1;
      return ordem === 'disputa_recente' ? tb - ta : ta - tb;
    });
  })();

  return (
    <div className="acn-vn acn-van-quadro" data-setor={setor}>
      <div className="acn-van-quadro-cab" onClick={() => setCollapsed(c => !c)}>
        <h2>Análise de Licitações / CRM</h2>
        {analises.length > 0 && <SeloVn tom="atencao" icone={mdiTimerSand}>{analises.length} pendente{analises.length>1?'s':''}</SeloVn>}
        <Botao variante="discreto" pequeno icone={collapsed ? mdiChevronDown : mdiChevronUp} aria-expanded={!collapsed} title={collapsed ? 'Abrir o quadro' : 'Recolher o quadro'} aria-label={collapsed ? 'Abrir o quadro' : 'Recolher o quadro'}
          onClick={e => { e.stopPropagation(); setCollapsed(c => !c); }} />
      </div>

      {!collapsed && (
        <div className="acn-van-quadro-corpo">
          {erro && !loading && <FaixaVn tom="ruim" titulo="Não foi possível ler as análises" acao={<Botao pequeno onClick={() => load()}>Tentar de novo</Botao>}>A lista pode estar incompleta. ({erro})</FaixaVn>}
          {loading ? <div className="acn-empty">Carregando análises...</div>
            : analises.length === 0 ? (erro ? null : <div className="acn-empty">Nenhuma análise pendente para {SETOR_LABEL[setor]||setor}.</div>)
            : <>
              {setor === 'Telecom' && analises.length > 1 && (
                <div className="acn-van-ordenar">
                  <label htmlFor="analise-ordem">Ordenar por</label>
                  <select id="analise-ordem" value={ordem} className="acn-input"
                    onChange={e => { setOrdem(e.target.value); try { localStorage.setItem('acn-analise-ordem', e.target.value); } catch {} }}>
                    <option value="padrao">Padrão</option>
                    <option value="disputa_recente">Data de disputa — mais recente primeiro</option>
                    <option value="disputa_antiga">Data de disputa — menos recente primeiro</option>
                  </select>
                </div>
              )}
              {lista.map(item => {
                const sol = item.analise_solicitacoes;
                const solId = sol?.id;
                const isExp = expandido === item.id;
                const isLicit = sol?.origem === 'licitacao';
                const anx = (solId && anexos[solId]) || [];
                const abre = !!(onAbrirOrigem && sol?.origem_id);
                const abrirProcesso = (e: React.MouseEvent) => { e.stopPropagation(); if (sol?.origem_id) onAbrirOrigem?.(sol.origem, sol.origem_id); };
                const nome = <><SeloVn icone={isLicit ? mdiGavel : mdiHandshakeOutline}>{isLicit ? 'Licitação' : 'CRM'}</SeloVn>{sol?.origem_numero && <span className="acn-van-numero">{sol.origem_numero}</span>}{sol?.origem_titulo || '—'}</>;
                const disputa = setor === 'Telecom' && sol ? disputas[sol.origem_id] : undefined;
                const enviando = uploadando === solId;

                return (
                  <div key={item.id} className="acn-van-item">
                    <div className="acn-van-item-cab" onClick={() => setExpandido(isExp ? null : item.id)}>
                      {/* a etiqueta e o título abrem o processo de origem */}
                      {abre ? <button type="button" className="acn-van-titulo" title="Abrir o processo" onClick={abrirProcesso}>{nome}</button> : <b className="acn-van-titulo">{nome}</b>}
                      <div className="acn-van-item-dir">
                        {disputa && <span title="Data de disputa do processo"><Icone path={mdiCalendarClockOutline} size={15} />Disputa {disputa.texto}</span>}
                        {sol?.criado_em && <small title="Dia do pedido">{new Date(sol.criado_em).toLocaleDateString('pt-BR')}</small>}
                        {abre && <Botao pequeno icone={mdiLinkVariant} onClick={abrirProcesso}>Abrir</Botao>}
                        <Botao variante="discreto" pequeno icone={isExp ? mdiChevronUp : mdiChevronDown} aria-expanded={isExp} aria-label={isExp ? 'Recolher a análise' : 'Fazer a análise'} title={isExp ? 'Recolher a análise' : 'Fazer a análise'}
                          onClick={e => { e.stopPropagation(); setExpandido(isExp ? null : item.id); }} />
                      </div>
                    </div>

                    {isExp && (
                      <div className="acn-van-item-corpo">
                        <section className="acn-van-bloco">
                          <h3>Arquivos (comuns a todos os setores)</h3>
                          <GrupoDeArquivos zip="Arquivos da analise">
                            <div className="acn-van-arqs">
                              {(erroAnexos || anx.length === 0) && <span className={'acn-ajuda' + (erroAnexos ? ' acn-txt-erro' : '')}>{erroAnexos ? 'Não foi possível ler os arquivos.' : 'Nenhum arquivo ainda.'}</span>}
                              {anx.map(a => (
                                <LinkDeArquivo nome={a.nome} key={a.id} valor={a.url} className="acn-van-arq">
                                  <Icone path={mdiFileDocumentOutline} size={15} />{a.nome}{a.criado_por && <small> · {a.criado_por}</small>}
                                </LinkDeArquivo>
                              ))}
                            </div>
                          </GrupoDeArquivos>
                          <label className="acn-b acn-b-secundario acn-b-p acn-van-anexar" aria-disabled={enviando}>
                            <Icone path={mdiPaperclip} size={15} />{enviando ? 'Enviando...' : 'Adicionar arquivo'}
                            <input type="file" multiple disabled={enviando}
                              onChange={e => { if (e.target.files?.length && solId) uploadAnexo(solId, e.target.files); e.target.value=''; }} />
                          </label>
                        </section>

                        <section className="acn-van-bloco">
                          <h3>Notas / Observações</h3>
                          <textarea className="acn-input" rows={3} aria-label="Notas da análise" readOnly={aprovando===item.id}
                            value={notas[item.id] ?? (item.notas || '')}
                            onChange={e => setNotas(n => ({ ...n, [item.id]: e.target.value }))}
                            placeholder="Adicione observações da sua análise..." />
                        </section>

                        <Botao variante="primario" icone={aprovando===item.id ? mdiTimerSand : mdiCheckCircleOutline} onClick={() => marcarAnalisado(item)} disabled={aprovando===item.id}>
                          {aprovando===item.id ? 'Salvando...' : 'Marcar como Analisado'}
                        </Botao>
                      </div>
                    )}
                  </div>
                );
              })}
            </>}
        </div>
      )}
    </div>
  );
}
