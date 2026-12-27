import React, { useState, useEffect } from 'react';
import { bancoDemandas as supabase } from './banco';
import { Botao } from './Interface';
import { mostrarAviso } from './Feedback';
import { CartaoVn, SeloVn } from './VisualNovo';
import Icone from './Icone';
import { mdiAccountGroupOutline, mdiPencilOutline, mdiPlus } from '@mdi/js';
import { ModalEditarParticipantes, notificarParticipantes, novosParticipantes } from './Participantes';
import type { Participante } from './Participantes';
import type { AnexoDaDemanda, Demanda } from './DemandaTipos';
import type { UsuarioLogado } from './UsuarioLogado';

// ─────────────────────────────────────────────────────────────────────────────
// PEÇAS NOVAS DAS DEMANDAS — 08/10/2026 (pedidos do usuário, desenhos aprovados por ele)
//  • ENVOLVIDOS: ao criar uma demanda, em qualquer setor, dá para marcar os colaboradores envolvidos, como os membros de um card do Trello. Quem entra aparece no card,
//    é avisado na caixa de menções e vê a demanda em "Minhas solicitações" mesmo sendo de outro setor. Quem pode EDITAR/CONCLUIR continua sendo regra do setor.
//  • DEMANDA COMPOSTA: uma demanda para 2 ou mais setores vira uma PARTE por setor (uma linha de demandas_avulsas cada), ligadas pelo mesmo grupo_id.
//  • DESCRIÇÃO DO ANEXO: texto livre ao lado de cada arquivo, ao anexar e depois (demanda_avulsa_anexos.descricao).
// ─────────────────────────────────────────────────────────────────────────────

export const membrosDe = (d: { membros?: unknown } | null | undefined): { email: string; nome: string }[] =>
  ((Array.isArray(d?.membros) ? d.membros : []) as { email?: string; nome?: string }[]).filter(m => m?.email).map(m => ({ email: String(m.email), nome: String(m.nome || m.email) }));

/** Chave estável de um arquivo escolhido (para guardar a descrição dele até gravar). */
export const chaveArquivo = (f: File) => `${f.name}|${f.size}|${f.lastModified}`;

/** Quantos envolvidos, pequeno, para o cartão da lista. */
export function MembrosResumo({ d }: { d: Demanda }) {
  const ms = membrosDe(d);
  if (!ms.length) return null;
  return <span title={'Envolvidos: ' + ms.map(m => m.nome).join(', ')} ><Icone path={mdiAccountGroupOutline} size={15} />{ms.length}</span>;
}

/** Bloco do detalhe: quem está envolvido + botão para mudar a lista (grava e avisa quem entrou agora). */
export function MembrosDaDemanda({ demanda, currentUser, podeEditar, onSaved }: { demanda: Demanda; currentUser: UsuarioLogado; podeEditar: boolean; onSaved?: () => void }) {
  const [aberto, setAberto] = useState(false);
  const ms = membrosDe(demanda);
  const salvar = async (lista: Participante[]) => {
    const { error } = await supabase.from('demandas_avulsas').update({ membros: lista, atualizado_em: new Date().toISOString() }).eq('id', demanda.id);
    if (error) return 'Não foi possível gravar: ' + error.message;
    const falhas = await notificarParticipantes({
      novos: novosParticipantes(ms, lista), autor: currentUser, contexto: 'demanda_avulsa', contextoId: String(demanda.id),
      descricao: demanda.titulo || 'Demanda', abaDestino: String(demanda.setor || '').toLowerCase(),
      trecho: `Você foi adicionado como envolvido na demanda "${demanda.titulo || ''}"`,
    });
    onSaved?.();
    if (falhas.length) mostrarAviso('Gravado, mas não consegui avisar: ' + falhas.join('; '), 'erro');   // a lista está gravada: a janela fecha
    return '';
  };
  if (!ms.length && !podeEditar) return null;
  return (
    <CartaoVn titulo="Envolvidos" extra={podeEditar && <Botao pequeno variante="discreto" icone={ms.length ? mdiPencilOutline : mdiPlus} aria-label={ms.length ? 'Editar os envolvidos' : 'Adicionar envolvidos'} onClick={() => setAberto(true)}>{ms.length ? 'Editar' : 'Adicionar'}</Botao>}>
      {ms.length ? <div className="acn-participantes-chips">{ms.map(m => <span key={m.email} className="acn-participante-chip">{m.nome}</span>)}</div> : <span className="acn-ajuda">Ninguém além do responsável.</span>}
      {aberto && <ModalEditarParticipantes titulo={demanda.titulo || 'Demanda'} inicial={ms} donoEmail={demanda.criado_por || undefined} onSalvar={salvar} onClose={() => setAberto(false)} />}
    </CartaoVn>
  );
}

/** Bloco do detalhe de uma PARTE de demanda composta: mostra todas as partes (uma por setor) e quantas já foram concluídas. */
export function GrupoDaDemanda({ demanda }: { demanda: Demanda }) {
  const [partes, setPartes] = useState<Pick<Demanda, 'id' | 'setor' | 'status' | 'responsavel_nome' | 'prazo'>[]>([]);
  useEffect(() => {
    if (!demanda?.grupo_id) { setPartes([]); return; }
    let vivo = true;
    supabase.from('demandas_avulsas').select('id,setor,status,responsavel_nome,prazo').eq('grupo_id', demanda.grupo_id).order('setor')
      .then(({ data }) => { if (vivo) setPartes(data || []); });
    return () => { vivo = false; };
  }, [demanda?.grupo_id, demanda?.status, demanda?.atualizado_em]);
  if (!demanda?.grupo_id || partes.length < 2) return null;
  const ativas = partes.filter(p => p.status !== 'Cancelada');
  const feitas = ativas.filter(p => p.status === 'Concluída').length;
  return (
    <CartaoVn titulo="Demanda composta">
      <p>{feitas} de {ativas.length} setores concluíram a sua parte{feitas === ativas.length ? '. Tudo concluído.' : '.'}</p>
      {partes.map(p => (
        <div key={p.id} className="acn-dem-parte" aria-current={p.id === demanda.id || undefined}>
          <span><b>{p.setor}</b>{p.id === demanda.id ? ' (esta)' : ''}<small>{p.responsavel_nome || 'sem responsável ainda'}</small></span>
          <SeloVn tom={p.status === 'Concluída' ? 'bom' : p.status === 'Em Andamento' ? 'info' : 'neutro'}>{p.status}</SeloVn>
        </div>
      ))}
    </CartaoVn>
  );
}

/** Na criação: um campo de descrição para cada arquivo escolhido. */
export function DescricoesDosArquivos({ arquivos, descricoes, onChange }: { arquivos: File[]; descricoes: Record<string, string>; onChange: (d: Record<string, string>) => void }) {
  if (!arquivos?.length) return null;
  return (
    <div className="acn-dex-descs">
      {arquivos.map(f => (
        <input key={chaveArquivo(f)} className="acn-input acn-dex-desc" aria-label={'Descrição de ' + f.name}
          placeholder={`Descrição de "${f.name}" (opcional) — o que é este arquivo?`}
          value={descricoes[chaveArquivo(f)] || ''} onChange={e => onChange({ ...descricoes, [chaveArquivo(f)]: e.target.value })} />
      ))}
    </div>
  );
}

/** No detalhe: descrição do anexo já enviado, editável por quem pode (adiciona, muda ou apaga o texto). */
export function DescricaoDoAnexo({ anexo, pode, onSaved }: { anexo: AnexoDaDemanda; pode: boolean; onSaved?: () => void }) {
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState(anexo.descricao || '');
  const [salvando, setSalvando] = useState(false);
  useEffect(() => { setTexto(anexo.descricao || ''); }, [anexo.descricao]);
  const salvar = async () => {
    setSalvando(true);
    const { error } = await supabase.from('demanda_avulsa_anexos').update({ descricao: texto.trim() || null }).eq('id', anexo.id);
    setSalvando(false);
    if (error) { alert('Não foi possível gravar a descrição: ' + error.message); return; }
    setEditando(false); onSaved?.();
  };
  if (editando) {
    return (
      <div className="acn-dex-edita">
        <input className="acn-input acn-dex-edita-campo" autoFocus aria-label={'Descrição de ' + anexo.nome} value={texto} placeholder="O que é este arquivo?"
          onChange={e => setTexto(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') salvar(); if (e.key === 'Escape') { setTexto(anexo.descricao || ''); setEditando(false); } }} />
        <Botao pequeno variante="primario" onClick={salvar} disabled={salvando}>{salvando ? '...' : 'Salvar'}</Botao>
        <Botao pequeno variante="discreto" onClick={() => { setTexto(anexo.descricao || ''); setEditando(false); }}>Cancelar</Botao>
      </div>
    );
  }
  return (
    <div className={'acn-dex-desc-linha' + (anexo.descricao ? '' : ' vazia')}>
      <span className="acn-dex-desc-txt">{anexo.descricao || ''}</span>
      {pode && <Botao variante="discreto" pequeno className="acn-dex-link" icone={anexo.descricao ? mdiPencilOutline : mdiPlus} onClick={() => setEditando(true)}>
        {anexo.descricao ? 'editar descrição' : 'descrição'}
      </Botao>}
    </div>
  );
}
