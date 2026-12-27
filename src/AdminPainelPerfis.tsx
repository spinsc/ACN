// ─────────────────────────────────────────────────────────────────────────────
// Painel "Perfis de Acesso" do Admin — o modelo de telas e permissões de cada perfil (12e91, 27/11/2026). Saiu do AdminTab.tsx já no padrão do design system
// (`Botao`, `Faixa`, `Selo`, `confirmar`, `mostrarAviso`, a janela do guia com cabeçalho, corpo e rodapé, a tabela do guia, classes `acn-perf-*` do design.css, sem `style` solto).
//
// A regra é a de antes: o perfil é um MODELO (tabela admin_perfis_sistema: nome, descrição, telas, "autoriza RH" e as permissões extras). Na tela de Usuários, o botão
// "Aplicar permissões do perfil" COPIA o modelo para a pessoa; mudar ou apagar o modelo depois não mexe em quem já o recebeu. A tabela só aceita gravação do Admin (política
// `admin_perfis_so_admin`) e o nome tem índice único (`admin_perfis_sistema_nome_key`, que diferencia maiúscula).
//
// Achados da 7.x que esta versão corrige:
//  • leitura recusada virava "Nenhum perfil cadastrado" (com o botão de importar à mostra): agora faixa vermelha com "Tentar de novo", e nada se grava enquanto a lista não é lida;
//  • salvar, excluir e importar não olhavam o resultado: o banco responde "ok, 0 linhas" a uma gravação negada e a tela seguia como se tivesse dado certo; o excluir nem lia o erro.
//    Agora só dá por feito o que o banco confirmou, e a janela fica aberta, com o que foi digitado, se o salvar falhar; os erros vinham em `alert()` do navegador e em texto cru do banco;
//  • o clique duplo em "Salvar" criava dois perfis (o segundo caía no índice único com texto técnico) e em "Importar" e "Excluir" abria duas perguntas: trava desde o primeiro clique;
//  • nome repetido só era barrado pelo índice (que diferencia maiúscula: "comercial" e "Comercial" passavam e a escolha do perfil na tela de Usuários mostraria os dois): agora é
//    recusado antes, sem diferenciar maiúscula nem acento (suposição a confirmar), e a importação também não repete um perfil que existe com outra grafia;
//  • renomear um perfil que pessoas usam deixava o perfil delas escrito com o nome antigo, sem modelo, e ninguém avisava: agora pergunta antes, dizendo quantas pessoas o têm;
//  • excluir não dizia o que acontece (as pessoas não mudam; o modelo some e, ao aplicar o perfil, valem as telas padrão do sistema, só o Dashboard ou o perfil sai da escolha);
//  • a coluna das telas dizia "Todas (33)" comparando com uma lista que tem telas fora do catálogo (a de Usuários já contava só o catálogo desde 24/11/2026): um perfil com todas as
//    telas aparecia como "31 abas";
//  • duas leituras seguidas podiam terminar na ordem errada: só vale a última pedida.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useRef, useState } from 'react';
import { mdiLightningBolt, mdiPencilOutline, mdiPlus, mdiTrashCanOutline } from '@mdi/js';
import { bancoAdmin as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { combinaBusca, normalizarBusca } from './SearchUtils';
import { confirmar, mostrarAviso } from './Feedback';
import { Botao, Selo, Tag } from './Interface';
import PermissoesDoUsuario from './PermissoesDoUsuario';
import { GRUPOS_DE_ABAS, IDS_DAS_ABAS, contarExtrasDoModelo, extrasMarcadosDoForm, formDosExtras, resumoDosExtras } from './PermissoesCatalogo';
import type { Livre } from './LivreTipos';
import type { Database } from './banco/tipos.admin';
// visual novo (etapa 27, 27/12/2026)
import { AcoesVn, BuscaVn, DadosVn, LinhaVn, ParteVn, SeloVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { JanelaVn } from './VisualNovoJanela';
import { useListaOuTabela } from './VisualNovoUso';
import { FaixaNaoLido, plural } from './AdminPecas';

type Perfil = Database['public']['Tables']['admin_perfis_sistema']['Row'];

const TABELA = 'admin_perfis_sistema';
// só conta as telas que a tela de permissões mostra: ids guardados fora do catálogo, como comissoes_tecnicos, não entram na conta (mesma regra da lista de Usuários)
const contarAbas = (abas: string[]) => IDS_DAS_ABAS.filter(id => abas.includes(id)).length;
const formVazio = () => ({ nome: '', descricao: '', abas_permitidas: ['dashboard'], pode_autorizar_rh: false, ...formDosExtras({}) });

// quem tem este perfil hoje (o perfil da pessoa é o NOME escrito em auth_usuarios.perfil): null = a leitura foi recusada, e isso nunca vale como "ninguém"
async function pessoasDoPerfil(nome: string) {
  try {
    const { data, error } = await supabase.from('auth_usuarios').select('nome,ativo').eq('perfil', nome);
    return error ? null : (data || []);
  } catch { return null; }
}
function frasePessoas(pessoas: { ativo: boolean | null }[] | null) {
  if (pessoas === null) return 'Não foi possível conferir quantas pessoas têm este perfil.';
  if (pessoas.length === 0) return 'Nenhuma pessoa tem este perfil.';
  const ativas = pessoas.filter((p) => p.ativo !== false).length;
  return `${plural(pessoas.length, 'pessoa tem', 'pessoas têm')} este perfil${ativas < pessoas.length ? ` (${plural(ativas, 'ativa', 'ativas')})` : ''}.`;
}

// `padroes` = { abas, rh, fixos }: os perfis padrão do sistema (telas de cada um e quem autoriza RH) e a lista fixa de nomes da escolha de perfil, que moram no AdminTab
export function PainelPerfis({ padroes }: { padroes: { abas: Record<string, string[]>; rh: Record<string, boolean>; fixos: string[] } }) {
  const [perfis, setPerfis] = useState<Perfil[]>([]);
  const [erro, setErro] = useState('');
  const [lido, setLido] = useState(false);
  const [modal, setModal] = useState<{ mode: 'novo' } & { id?: undefined; nome?: undefined } | { mode: 'editar'; id: string; nome: string } | null>(null);
  const [busca, setBusca] = useState('');
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [ver, botoesDeVer] = useListaOuTabela('admin', 'perfis');   // R4: Lista com a ficha ao lado, ou Tabela
  const [form, setForm] = useState<Livre>(formVazio());
  const [ocupado, setOcupado] = useState(false);
  const trava = useRef(false);   // vale desde o primeiro clique (o estado só chega no desenho seguinte)
  const pedido = useRef(0);

  const ler = useCallback(async () => {
    const meu = ++pedido.current;
    let r: Livre;
    try { r = await supabase.from(TABELA).select('*').order('nome'); } catch (e: unknown) { r = { error: e }; }
    if (meu !== pedido.current) return;   // chegou depois de uma leitura mais nova: não vale
    if (r.error) { setErro(explicarErroDoBanco(r.error)); setPerfis([]); }
    else { setErro(''); setPerfis(r.data || []); }
    setLido(true);
  }, []);
  useEffect(() => { ler(); }, [ler]);

  const travado = !!erro || !lido || ocupado;

  const abrirNovo = () => { setForm(formVazio()); setModal({ mode: 'novo' }); };
  const abrirEditar = (p: Perfil) => {
    setForm({
      nome: p.nome, descricao: p.descricao || '',
      abas_permitidas: Array.isArray(p.abas_permitidas) ? p.abas_permitidas : ['dashboard'],
      pode_autorizar_rh: p.pode_autorizar_rh || false,
      ...formDosExtras({ ...(p.extras || {}), pode_autorizar_rh: p.pode_autorizar_rh === true || p.extras?.pode_autorizar_rh === true }),
    });
    setModal({ mode: 'editar', id: p.id, nome: p.nome });
  };
  const fechar = () => { setModal(null); setForm(formVazio()); };

  const salvar = async () => {
    if (trava.current || erro || !lido || !modal) return;
    const nome = form.nome.trim();
    if (!nome) { mostrarAviso('Informe um nome para o perfil.', 'atencao'); return; }
    const igual = perfis.find((p) => p.id !== modal.id && normalizarBusca(p.nome) === normalizarBusca(nome));
    if (igual) { mostrarAviso(`Já existe um perfil chamado "${igual.nome}". Use outro nome.`, 'erro'); return; }
    trava.current = true; setOcupado(true);
    try {
      // renomear um perfil que pessoas usam: o perfil DELAS é o nome escrito, e não acompanha (nada é regravado nas pessoas)
      if (modal.mode === 'editar' && nome !== modal.nome) {
        const pessoas = await pessoasDoPerfil(modal.nome);
        if (pessoas === null || pessoas.length > 0) {
          const ok = await confirmar(`Renomear o perfil "${modal.nome}" para "${nome}"?\n\n${frasePessoas(pessoas)} O perfil delas continua escrito "${modal.nome}" (o nome delas não é regravado): elas ficam sem modelo na tela de Usuários até alguém trocar o perfil de cada uma.`);
          if (!ok) return;   // a janela continua aberta, com o nome digitado
        }
      }
      const payload = {
        nome, descricao: form.descricao, abas_permitidas: form.abas_permitidas,
        pode_autorizar_rh: form.pode_autorizar_rh, extras: extrasMarcadosDoForm(form),
      };
      const r = modal.mode === 'novo'
        ? await supabase.from(TABELA).insert([payload]).select('id')
        : await supabase.from(TABELA).update(payload).eq('id', modal.id).select('id');
      if (r.error || (r.data || []).length === 0) {
        mostrarAviso(`Não foi possível salvar: ${r.error ? explicarErroDoBanco(r.error) : 'o banco não aplicou a mudança (o perfil mudou ou você não tem permissão)'}.`, 'erro');
        return;   // a janela fica aberta, com o que foi digitado
      }
      mostrarAviso(modal.mode === 'novo' ? `Perfil "${nome}" criado.` : `Perfil "${nome}" atualizado.`, 'ok');
      fechar();
    } catch (e: unknown) {
      mostrarAviso('Não foi possível concluir: ' + explicarErroDoBanco(e), 'erro');
    } finally {
      await ler();
      trava.current = false; setOcupado(false);
    }
  };

  const excluir = async (p: Perfil) => {
    if (trava.current || erro || !lido) return;
    trava.current = true; setOcupado(true);   // vale já para a pergunta: dois cliques seguidos não abrem duas perguntas
    try {
      const pessoas = await pessoasDoPerfil(p.nome);
      const semModelo = padroes.abas[p.nome]
        ? 'Sem o modelo guardado, ao aplicar este perfil numa pessoa valem as telas padrão do sistema.'
        : padroes.fixos.includes(p.nome)
          ? 'Sem o modelo guardado, ao aplicar este perfil numa pessoa vale só o Dashboard.'
          : 'O perfil deixa de aparecer na escolha de perfil da tela de Usuários.';
      if (!await confirmar(`Excluir o perfil "${p.nome}"?\n\n${frasePessoas(pessoas)} As telas e permissões que elas já têm NÃO mudam (o modelo só é copiado para a pessoa ao aplicá-lo).\n${semModelo}`)) return;
      const { error, data } = await supabase.from(TABELA).delete().eq('id', p.id).select('id');
      if (error || (data || []).length === 0) mostrarAviso(`Não foi possível excluir o perfil "${p.nome}": ${error ? explicarErroDoBanco(error) : 'o banco não aplicou a exclusão (você não tem permissão ou o perfil já não existe)'}.`, 'erro');
      else { setEscolhido(null); mostrarAviso(`Perfil "${p.nome}" excluído.`, 'ok'); }
    } catch (e: unknown) {
      mostrarAviso('Não foi possível concluir: ' + explicarErroDoBanco(e), 'erro');
    } finally {
      await ler();
      trava.current = false; setOcupado(false);
    }
  };

  const importarPadroes = async () => {
    if (trava.current || erro || !lido) return;
    // o que já existe, com qualquer grafia, não é criado de novo
    const existentes = new Set(perfis.map((p) => normalizarBusca(p.nome)));
    const novos = Object.entries(padroes.abas)
      .filter(([nome]) => !existentes.has(normalizarBusca(nome)))
      .map(([nome, abas]) => ({ nome, abas_permitidas: abas, pode_autorizar_rh: padroes.rh[nome] || false, descricao: '' }));
    if (novos.length === 0) { mostrarAviso('Todos os perfis padrão já existem.', 'info'); return; }
    trava.current = true; setOcupado(true);
    try {
      if (!await confirmar(`Isso vai criar ${plural(novos.length, 'perfil padrão', 'perfis padrão')} que ainda não ${novos.length === 1 ? 'existe' : 'existem'}: ${novos.map(n => n.nome).join(', ')}.\nOs perfis que já existem não mudam. Continuar?`)) return;
      const { error, data } = await supabase.from(TABELA).insert(novos).select('id');
      if (error || (data || []).length !== novos.length) mostrarAviso(`Não foi possível importar os perfis padrão: ${error ? explicarErroDoBanco(error) : 'o banco não confirmou todos os perfis (você não tem permissão ou algo mudou)'}.`, 'erro');
      else mostrarAviso(`${plural(novos.length, 'perfil padrão criado', 'perfis padrão criados')}.`, 'ok');
    } catch (e: unknown) {
      mostrarAviso('Não foi possível concluir: ' + explicarErroDoBanco(e), 'erro');
    } finally {
      await ler();
      trava.current = false; setOcupado(false);
    }
  };

  const extrasDe = (p: Perfil) => Math.max(0, contarExtrasDoModelo(p.extras) - (p.extras?.pode_autorizar_rh === true ? 1 : 0));
  const nAbas = (p: Perfil) => contarAbas(p.abas_permitidas || []);
  const seloDasAbas = (p: Perfil) => nAbas(p) >= IDS_DAS_ABAS.length ? <SeloVn tom="bom">Todas as abas</SeloVn> : <SeloVn>{plural(nAbas(p), 'aba', 'abas')}</SeloVn>;
  const visiveis = perfis.filter(p => combinaBusca([p.nome, p.descricao], busca));

  const ficha = (p: Perfil) => {
    const abas: string[] = p.abas_permitidas || [];
    const extras = resumoDosExtras(formDosExtras({ ...(p.extras || {}), pode_autorizar_rh: p.pode_autorizar_rh === true || p.extras?.pode_autorizar_rh === true }));
    return (<>
      <TituloVn selos={seloDasAbas(p)} sub={p.descricao || undefined}>{p.nome}</TituloVn>
      <AcoesVn fim={<Botao variante="perigo-sec" icone={mdiTrashCanOutline} disabled={travado} aria-label={`Excluir ${p.nome}`} onClick={() => excluir(p)}>Excluir</Botao>}>
        <Botao variante="primario" icone={mdiPencilOutline} disabled={travado} aria-label={`Editar ${p.nome}`} onClick={() => abrirEditar(p)}>Editar</Botao>
      </AcoesVn>
      <DadosVn dados={[{ rotulo: 'Abas liberadas', valor: `${nAbas(p)} de ${IDS_DAS_ABAS.length}` }, { rotulo: 'Autoriza RH', valor: p.pode_autorizar_rh ? 'Autoriza' : 'Não' }, { rotulo: 'Outras extras', valor: extrasDe(p) || 'nenhuma' }]} />
      <ParteVn titulo="Telas que o perfil libera">
        <div className="acn-pcp-caixa">
          {GRUPOS_DE_ABAS.map(g => {
            const tem = g.abas.filter(a => abas.includes(a.id));
            return <LinhaVn key={g.titulo} nome={g.titulo}>{tem.length === 0 ? <span className="acn-adm-nada">nenhuma</span> : tem.map(a => a.rotulo).join(', ')}</LinhaVn>;
          })}
        </div>
      </ParteVn>
      <ParteVn titulo="Permissões que ele liga">
        {extras.length ? <div className="acn-perm-lista">{extras.map(x => <Tag key={x}>{x}</Tag>)}</div> : <p className="acn-ajuda">Nenhuma além das telas.</p>}
      </ParteVn>
    </>);
  };
  const vazio = perfis.length === 0
    ? <div className="acn-empty">Nenhum perfil cadastrado. Clique em <strong>Importar Perfis Padrão</strong> para criar os perfis do sistema, ou em <strong>Novo Perfil</strong>.</div>
    : visiveis.length === 0 ? <div className="acn-empty">Nenhum perfil com esta busca.</div> : null;

  return (
    <section className="acn-adm-cheio acn-perf" data-ficha={escolhido !== null && ver === 'lista' && !erro ? '' : undefined}>
      <header className="acn-adm-topo">
        <TituloVn selos={lido && !erro ? <Selo familia="neutro" ponto={false}>{perfis.length}</Selo> : undefined}
          sub={<>As telas e permissões padrão de cada perfil. Em <strong>Usuários</strong>, "Aplicar permissões do perfil" copia o que está aqui para a pessoa. Mudar ou excluir um perfil não altera quem já o recebeu.</>}
          acoes={<>
            <Botao icone={mdiLightningBolt} disabled={travado} onClick={importarPadroes}>Importar Perfis Padrão</Botao>
            <Botao variante="primario" icone={mdiPlus} disabled={travado} onClick={abrirNovo}>Novo Perfil</Botao>
          </>}>Perfis de Acesso</TituloVn>
        <div className="acn-adm-barra"><BuscaVn valor={busca} onChange={setBusca} dica="Nome ou descrição" /><div className="acn-adm-barra-dir">{botoesDeVer}</div></div>
        {erro && (
          <FaixaNaoLido onTentar={ler}>
            Não foi possível ler os perfis ({erro}). Isso não quer dizer que não haja nenhum cadastrado. Enquanto não forem lidos, não dá para criar, editar, excluir nem importar.
          </FaixaNaoLido>
        )}
      </header>

      {!lido ? <div className="acn-empty">Carregando…</div> : erro ? null : ver === 'lista' ? (
        <ListaDetalhe<Perfil> itens={visiveis} chave={p => p.id} escolhido={escolhido} onEscolher={setEscolhido} rotulo="lista de perfis" aviso={vazio ?? undefined} detalhe={ficha}
          semEscolha="Escolha um perfil da lista para ver as telas e as permissões dele."
          linha={p => <ItemVn codigo={p.nome} selo={seloDasAbas(p)} sub={p.descricao || undefined} />} />
      ) : (
        <div className="acn-adm-rola">{vazio ?? (
          <div className="acn-rolagem">
            <table className="acn-tabela">
              <thead><tr>
                <th>Perfil</th>
                <th>Descrição</th>
                <th className="acn-perf-c">Abas liberadas</th>
                <th className="acn-perf-c">Autoriza RH</th>
                <th className="acn-perf-c">Outras extras</th>
                <th>Ações</th>
              </tr></thead>
              <tbody>
                {visiveis.map(p => (
                  <tr key={p.id}>
                    <td className="acn-forte">{p.nome}</td>
                    <td className="acn-perf-desc">{p.descricao || '—'}</td>
                    <td className="acn-perf-c">{seloDasAbas(p)}</td>
                    <td className="acn-perf-c">{p.pode_autorizar_rh ? <SeloVn tom="info">Autoriza</SeloVn> : '—'}</td>
                    <td className="acn-perf-c">{extrasDe(p) || '—'}</td>
                    <td>
                      <div className="acn-perf-linha-acoes">
                        <Botao pequeno variante="discreto" icone={mdiPencilOutline} disabled={travado} aria-label={`Editar ${p.nome}`} title="Editar" onClick={() => abrirEditar(p)} />
                        <Botao pequeno variante="perigo-sec" icone={mdiTrashCanOutline} disabled={travado} aria-label={`Excluir ${p.nome}`} title="Excluir" onClick={() => excluir(p)} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}</div>
      )}

      {modal && (
        <JanelaVn className="acn-perf-jan" titulo={modal.mode === 'novo' ? 'Novo perfil de acesso' : 'Editar perfil'} sub={modal.nome} nome={modal.mode === 'novo' ? 'Novo perfil de acesso' : `Editar perfil ${modal.nome}`}
          onFechar={() => { if (!ocupado) fechar(); }}
          rodape={<>
            <Botao variante="primario" disabled={ocupado} onClick={salvar}>{ocupado ? 'Salvando…' : 'Salvar perfil'}</Botao>
            <Botao disabled={ocupado} onClick={fechar}>Cancelar</Botao>
          </>}>
          <div className="acn-perf-campos">
            <div className="form-group">
              <label className="acn-label" htmlFor="acn-perf-nome">Nome do perfil *</label>
              <input id="acn-perf-nome" className="acn-input" value={form.nome} onChange={e => setForm((f: Livre) => ({ ...f, nome: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="acn-label" htmlFor="acn-perf-desc">Descrição (opcional)</label>
              <input id="acn-perf-desc" className="acn-input" placeholder="Ex: Acesso ao módulo de Engenharia e Demandas Avulsas" value={form.descricao} onChange={e => setForm((f: Livre) => ({ ...f, descricao: e.target.value }))} />
            </div>
          </div>
          {/* 24/11/2026: o modelo usa o mesmo bloco do cadastro de usuário (telas + permissões extras) */}
          <PermissoesDoUsuario modelo valor={form} onChange={patch => setForm((f: Livre) => ({ ...f, ...patch }))} />
        </JanelaVn>
      )}
    </section>
  );
}
