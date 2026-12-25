// Cadastro das equipes de produção (saiu da ProducaoTab.tsx em 25/12/2026, com o visual novo; o que lê e grava é o mesmo).
import { bancoProducao as supabase } from './banco';
import { ColaboradorSelect, useColaboradores } from './ColaboradorSelect';
import { DEPTOS } from './RhDepartamentos';
import React, { useState, useEffect, useRef } from 'react';
import { JanelaVn } from './VisualNovoJanela';
import { confirmar } from './Feedback';
import Icone from './Icone';
import { Botao, Faixa } from './Interface';
import type { UsuarioLogado } from './UsuarioLogado';
import { mdiTagOutline, mdiPencilOutline, mdiClose, mdiAccount, mdiTrashCanOutline, mdiPlus, mdiCrownOutline } from '@mdi/js';
import type { EquipeProducao } from './ProducaoTipos';

// um membro de equipe como fica gravado em `producao_equipes.membros` (jsonb)
type MembroEquipe = { id: string | null; nome: string };

// CADASTRO DE EQUIPES DE PRODUÇÃO
// ─────────────────────────────────────────────────────────────────────────────
export function EquipesSection({ currentUser }: { currentUser: UsuarioLogado }) {
  const { list: colabs } = useColaboradores();
  const [equipes, setEquipes]   = useState<EquipeProducao[]>([]);
  const [modal, setModal]       = useState<'nova'|'editar'|null>(null);
  const [editando, setEditando] = useState<EquipeProducao | null>(null);
  const [salvando, setSalvando] = useState(false);

  const FORM_VAZIO = { nome:'', head_line_id:'', head_line_nome:'', membros:[] as MembroEquipe[] };
  const [form, setForm] = useState({ ...FORM_VAZIO });
  const [membroAdd, setMembroAdd] = useState('');

  // Etapa 7.56 (06/10/2026): leitura que falha não pode parecer "Nenhuma equipe cadastrada" (a lista na tela fica); salvar e excluir
  // ignoravam o erro e fechavam a janela; e um clique duplo em "Criar equipe" criava duas equipes iguais — uma ação por tipo.
  const [erroLeitura, setErroLeitura] = useState('');
  const emAcao = useRef(new Set<string>());
  const umaVez = <A extends unknown[], R>(chave: string, fn: (...a: A) => Promise<R>) => async (...args: A): Promise<R | undefined> => {
    if (emAcao.current.has(chave)) return;
    emAcao.current.add(chave);
    try { return await fn(...args); } finally { emAcao.current.delete(chave); }
  };

  const load = async () => {
    const { data, error } = await supabase.from('producao_equipes').select('*').eq('ativa', true).order('nome');
    if (error) { setErroLeitura(error.message); return; }
    setErroLeitura('');
    setEquipes(data || []);
  };
  useEffect(() => { load(); }, []);

  const abrirNova = () => { setForm({ ...FORM_VAZIO }); setEditando(null); setModal('nova'); };
  const abrirEditar = (eq: EquipeProducao) => {
    setForm({ nome: eq.nome, head_line_id: eq.head_line_id || '', head_line_nome: eq.head_line_nome, membros: (eq.membros as MembroEquipe[] | null) || [] });
    setEditando(eq);
    setModal('editar');
  };

  const salvar = umaVez('salvar', async () => {
    if (!form.nome.trim() || !form.head_line_nome.trim()) { alert('Informe nome da equipe e Head Line.'); return; }
    setSalvando(true);
    const payload = {
      nome: form.nome.trim(),
      head_line_id: form.head_line_id || null,
      head_line_nome: form.head_line_nome.trim(),
      membros: form.membros,
      ativa: true,
    };
    const { error } = editando
      ? await supabase.from('producao_equipes').update(payload).eq('id', editando.id)
      : await supabase.from('producao_equipes').insert([payload]);
    if (error) { alert(`Não foi possível salvar a equipe: ${error.message}`); setSalvando(false); return; }   // 7.56: fechava a janela e a equipe não existia
    setSalvando(false); setModal(null); setEditando(null); load();
  });

  const excluir = (eq: EquipeProducao) => umaVez('del-' + eq.id, async () => {
    if (!await confirmar(`Excluir equipe "${eq.nome}"?`)) return;
    const { error } = await supabase.from('producao_equipes').update({ ativa: false }).eq('id', eq.id);
    if (error) { alert(`Não foi possível excluir a equipe "${eq.nome}": ${error.message}`); return; }   // 7.56
    load();
  })();

  const addMembro = () => {
    const nome = membroAdd.trim();
    if (!nome) return;
    const colab = colabs.find(c => c.nome === nome);
    if (form.membros.some(m => m.nome === nome)) return;
    setForm(f => ({ ...f, membros: [...f.membros, { id: colab?.id || null, nome }] }));
    setMembroAdd('');
  };

  const remMembro = (nome: string) => setForm(f => ({ ...f, membros: f.membros.filter(m => m.nome !== nome) }));

  return (
    <div>
      <div className="acn-prod-eq-topo">
        <div className="acn-forte acn-prod-ic"><Icone path={mdiTagOutline} size={16} /> Equipes de Produção</div>
        <Botao variante="primario" icone={mdiPlus} onClick={abrirNova}>Nova Equipe</Botao>
      </div>

      {erroLeitura && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={() => load()}>Tentar de novo</Botao>}>
          Não foi possível ler as equipes ({erroLeitura}). Isso não quer dizer que não haja equipe cadastrada{equipes.length ? '; a lista abaixo é a da última leitura que deu certo' : ''}.
        </Faixa>
      )}
      {equipes.length === 0 ? (
        <div className="acn-empty">{erroLeitura ? 'Leitura falhou — veja o aviso acima.' : 'Nenhuma equipe cadastrada.'}</div>
      ) : (
        <div className="acn-prod-eq-lista">
          {equipes.map(eq => (
            <div key={eq.id} className="acn-prod-eq-card">
              <div className="acn-prod-eq-corpo">
                <div className="acn-forte">{eq.nome}</div>
                <div className="acn-ajuda acn-prod-ic">
                  <Icone path={mdiCrownOutline} size={13} /> Head Line: <strong>{eq.head_line_nome}</strong>
                </div>
                {(eq.membros || []).length > 0 && (
                  <div className="acn-prod-tipos">
                    {((eq.membros as MembroEquipe[] | null) || []).map((m) => (
                      <span key={m.nome} className="acn-prod-membro-tag">
                        <Icone path={mdiAccount} size={12} /> {m.nome}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="acn-acoes-linha">
                <Botao pequeno icone={mdiPencilOutline} onClick={() => abrirEditar(eq)}>Editar</Botao>
                <Botao pequeno variante="perigo-sec" icone={mdiTrashCanOutline} aria-label="Excluir" title="Excluir equipe" onClick={() => excluir(eq)} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL EQUIPE */}
      {modal && (
        <JanelaVn nome={modal === 'nova' ? 'Nova equipe' : 'Editar equipe'} tamanho="pequena" titulo={<>{modal === 'nova' ? 'Nova Equipe' : 'Editar Equipe'}</>} onFechar={() => setModal(null)}
          rodape={<>
          <Botao variante="primario" onClick={salvar} disabled={salvando}>
            {salvando ? 'Salvando...' : modal === 'nova' ? 'Criar Equipe' : 'Salvar Alterações'}
          </Botao>
          <Botao onClick={() => setModal(null)}>Cancelar</Botao>
          </>}>
          <div className="acn-pcp-campos">
            <div>
              <label className="acn-label">Nome da Equipe *</label>
              <input className="acn-input"
                value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))}
                placeholder="Ex: Equipe Alpha" />
            </div>

            <div>
              <label className="acn-label">Head Line (Técnico Responsável) *</label>
              <ColaboradorSelect departamentos={DEPTOS.producao}
                value={form.head_line_nome}
                onChange={nome => { const c = colabs.find(x => x.nome === nome); setForm(f => ({ ...f, head_line_nome: nome, head_line_id: c?.id || '' })); }}
                placeholder="Selecione o técnico líder"
                className="acn-input" />
            </div>

            <div>
              <label className="acn-label">Membros da Equipe</label>
              <div className="acn-prod-add">
                <ColaboradorSelect departamentos={DEPTOS.producao}
                  value={membroAdd}
                  onChange={v => setMembroAdd(v)}
                  placeholder="Adicionar técnico..."
                  className="acn-input" />
                <Botao pequeno variante="primario" icone={mdiPlus} onClick={addMembro}>Adicionar</Botao>
              </div>
            </div>
            {form.membros.length > 0 && (
              <div className="acn-quadro acn-prod-tipos">
                {form.membros.map(m => (
                  <span key={m.nome} className="acn-prod-membro-tag">
                    <Icone path={mdiAccount} size={12} /> {m.nome}
                    <Botao pequeno variante="discreto" icone={mdiClose} aria-label="Remover membro" onClick={() => remMembro(m.nome)} />
                  </span>
                ))}
              </div>
            )}
          </div>
        </JanelaVn>
      )}
    </div>
  );
}
