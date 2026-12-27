// DEMANDAS GERAIS. Visual novo desde a etapa 26 do PLANO_VISUAL_NOVO.md (27/12/2026): as demandas em Lista com o detalhe ao lado, ou Tabela;
// os ajustes de antes da unificação (AjustesAntigos.tsx) e as OPs movimentadas em partes próprias.
import { bancoDemandas as supabase } from './banco';
import React, { useState, useEffect, useRef } from 'react';
import { OplMovimentadas, DemandaFooter } from './AcnTabShared';
import { useUnreadMap } from './AuditSystem';
import { NovaDemandaModal } from './DemandaAvulsaPanel';
import { membrosDe } from './DemandaExtras';
import { abrirDemandaPeloEndereco, chaveDaDemandaNoEndereco } from './DemandaNoEndereco';
import { aoMudarEndereco } from './EnderecoDoNavegador';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { combinaBusca } from './SearchUtils';
import { escopoDeDemandas } from './utils/permissoes';
import { Botao, Selo, Faixa } from './Interface';
import { mdiOpenInNew, mdiPlus, mdiRefresh } from '@mdi/js';
import type { Database } from './banco/tipos.demandas';
import type { UsuarioLogado } from './UsuarioLogado';
import { AcoesVn, AbasVn, BarraVn, BuscaVn, CartaoVn, DadosVn, LinhaVn, TelaVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { useListaOuTabela } from './VisualNovoUso';
import AjustesAntigos, { type Ajuste } from './AjustesAntigos';
import './visual-novo-pcp.css';
import './visual-novo-cadastros.css';
import './visual-novo-solicitacoes.css';

// Ajustes registrados ANTES desta unificação vivem em demandas_setoriais com descricao prefixada [AJUSTE] — a parte "Ajustes antigos" continua
// lendo/agindo sobre eles exatamente como antes, pra não perder o que já existia. A partir de então, "Nova Demanda" abre o formulário unificado de
// Demandas Avulsas (com vínculo real a OP/OS/PV/Compra/OFI e um setor de destino escolhido no ato): os novos registros aparecem na tela do setor que
// recebeu. O criador já é registrado (currentUser), igual em todo o resto do sistema unificado.
// 05/11/2026 (pedido do usuário): o Financeiro passa a receber demandas gerais, para pedir o pagamento de terceiros (valores e custos de terceiros, ligáveis a uma OS) — ver PagamentoDeTerceiro.tsx.
// A demanda cai na aba "Demandas" do Financeiro.
const SETORES_DESTINO = ['Comercial','Serralheria','Chicotes','Laboratorio','Telecom','Compras','Almoxarifado','Engenharia','Producao','PCP','Financeiro'];

type Demanda = Pick<Database['public']['Tables']['demandas_avulsas']['Row'],
  'id' | 'titulo' | 'setor' | 'status' | 'prioridade' | 'prazo' | 'criado_em' | 'criado_por' | 'criado_por_nome' | 'responsavel_nome' | 'vinculo_descricao' | 'membros' | 'grupo_id'> & { _envolvido?: boolean };
type Pessoa = Pick<Database['public']['Tables']['auth_usuarios']['Row'], 'email' | 'nome' | 'perfil'>;

const PARTES = ['demandas', 'antigos', 'movimentos'];
const fmtDt = (d: string | null) => d ? new Date(d).toLocaleString('pt-BR') : '—';

// as mesmas faixas de cor de antes: concluída verde, cancelada cinza, em andamento azul, o resto âmbar
const familiaDoStatus = (s: unknown) => {
  const t = String(s || '').toLowerCase();
  if (/conclu/.test(t)) return 'ok';
  if (/cancel/.test(t)) return 'neutro';
  if (/andamento|execu/.test(t)) return 'info';
  return 'atencao';
};

const Situacao = ({ d }: { d: Demanda }) => <Selo familia={familiaDoStatus(d.status)} ponto={false}>{d.status || '—'}</Selo>;
const marcas = (d: Demanda) => (d._envolvido || d.grupo_id) && <>
  {d._envolvido && <Selo familia="info" ponto={false} title="Você foi marcado como envolvido nesta demanda">envolvido</Selo>}
  {d.grupo_id && <Selo familia="marca" ponto={false} title="Demanda composta: cada setor tem a sua parte (esta linha é a parte deste setor)">composta</Selo>}
</>;

export default function AjustesProjetoTab({ currentUser }: { currentUser: UsuarioLogado }) {
  const [ajustes, setAjustes] = useState<Ajuste[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalNova, setModalNova] = useState(false);
  // Etapa 7.34 (02/10/2026): leitura que falha avisa em vez de parecer "Nenhuma demanda em aberto" (antes só ia para o console, ou nem isso)
  const [erroMinhas, setErroMinhas] = useState('');
  const [erroAjustes, setErroAjustes] = useState('');

  // ── MINHAS DEMANDAS (28/09/2026) ───────────────────────────────────────────
  // Quem abria uma demanda aqui não tinha como acompanhá-la: ela caía na tela do setor de destino e sumia da vista de quem pediu. Agora esta tela
  // mostra o que a pessoa abriu — e, para gerente e Admin, também o que a equipe abriu.
  const [minhas, setMinhas] = useState<Demanda[]>([]);
  const [lida, setLida] = useState(false);
  const [usuarios, setUsuarios] = useState<Pessoa[]>([]);
  const [filtroUsuario, setFiltroUsuario] = useState('');   // '' = todos do meu alcance
  const [verConcluidas, setVerConcluidas] = useState(false);
  const [busca, setBusca] = useState('');
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const [parte, setParte] = useFiltroNoEndereco({ tela: 'ajustes', chave: 'parte', padrao: 'demandas', validar: v => PARTES.includes(v) });
  const [ver, trocaDeVisao] = useListaOuTabela('ajustes');
  const escopo = escopoDeDemandas(currentUser);

  /** De quem esta pessoa pode ver demandas. null = de todo mundo. */
  const emailsVisiveis = () => {
    if (escopo.modo === 'todas') return null;
    if (escopo.modo === 'setor') {
      const doSetor = usuarios.filter(u => escopo.perfis!.includes(String(u.perfil || '').trim()));
      return [...new Set([currentUser?.email, ...doSetor.map(u => u.email)].filter(Boolean))];
    }
    return [currentUser?.email].filter(Boolean);
  };

  const pedido = useRef(0);   // vale a última leitura pedida: a de antes pode chegar depois e era a de outra pessoa
  const carregarMinhas = async () => {
    const este = ++pedido.current;
    let q = supabase.from('demandas_avulsas')
      .select('id,titulo,setor,status,prioridade,prazo,criado_em,criado_por,criado_por_nome,responsavel_nome,vinculo_descricao,membros,grupo_id')
      .order('criado_em', { ascending: false }).limit(300);
    const alcance = emailsVisiveis();
    if (filtroUsuario) q = q.eq('criado_por', filtroUsuario);
    else if (alcance) q = q.in('criado_por', alcance.length ? alcance : ['—sem—']);
    const { data, error } = await q;
    if (este !== pedido.current) return;
    if (error) { setErroMinhas('Não foi possível ler as demandas (' + error.message + '). A lista abaixo pode estar desatualizada.'); return; }
    setErroMinhas('');
    let lista: Demanda[] = data || [];
    // 08/10/2026: quem foi marcado como ENVOLVIDO numa demanda (de qualquer setor) a vê aqui, mesmo sem ter aberto — como os membros de um card do Trello
    if (!filtroUsuario && currentUser?.email) {
      const { data: env, error: erroEnv } = await supabase.from('demandas_avulsas')
        .select('id,titulo,setor,status,prioridade,prazo,criado_em,criado_por,criado_por_nome,responsavel_nome,vinculo_descricao,membros,grupo_id')
        // 15/10/2026: "membros" é jsonb, e .contains() com array de objetos vira literal de array do PostgREST — o banco recusava ("invalid input syntax for type json") e a faixa
        // vermelha aparecia para todo mundo, sem nunca trazer as demandas de quem foi marcado como envolvido. O texto JSON é o que ele entende (mesmo cuidado de OpVinculos.ts).
        .filter('membros', 'cs', JSON.stringify([{ email: currentUser.email }]))
        .order('criado_em', { ascending: false }).limit(300);
      if (este !== pedido.current) return;
      if (erroEnv) { setErroMinhas('Não foi possível ler as demandas em que você é envolvido (' + erroEnv.message + ').'); }
      const ja = new Set(lista.map((x) => x.id));
      lista = [...lista, ...(env || []).filter((x) => !ja.has(x.id)).map((x) => ({ ...x, _envolvido: true }))]
        .sort((a, b) => String(b.criado_em).localeCompare(String(a.criado_em)));
    }
    setMinhas(lista); setLida(true);
  };

  useEffect(() => {
    if (escopo.modo === 'proprias') { setUsuarios([]); return; }
    supabase.from('auth_usuarios').select('email,nome,perfil').eq('ativo', true).order('nome')
      .then(({ data }) => setUsuarios(data || []));
  }, [currentUser?.email]);

  useEffect(() => { carregarMinhas(); }, [filtroUsuario, usuarios.length, currentUser?.email]);

  // no filtro, um Admin vê todo mundo; o gerente, só a equipe dele
  const usuariosDoFiltro = escopo.modo === 'todas' ? usuarios
    : usuarios.filter(u => escopo.perfis?.includes(String(u.perfil || '').trim()) || u.email === currentUser?.email);

  const minhasVisiveis = minhas.filter(d => (verConcluidas || !/conclu|cancel/i.test(String(d.status || '')))
    && combinaBusca([d.titulo, d.setor, d.criado_por_nome, d.responsavel_nome, d.vinculo_descricao, d.status], busca));

  useEffect(() => { fetchAll(); }, []);

  // a demanda aberta por cima desta tela pode ter andado: ao fechar, a lista é relida
  const reler = useRef(carregarMinhas);
  useEffect(() => { reler.current = carregarMinhas; });
  useEffect(() => {
    let aberta = !!chaveDaDemandaNoEndereco();
    return aoMudarEndereco(h => { const agora = !!chaveDaDemandaNoEndereco(h); if (aberta && !agora) void reler.current(); aberta = agora; }, { internas: true });
  }, []);

  const fetchAll = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('demandas_setoriais')
      .select('*')
      .ilike('descricao', '[AJUSTE]%')
      .order('data_abertura', { ascending: false });
    if (error) { console.error('AjustesProjetoTab fetchAll:', error); setErroAjustes('Não foi possível ler os ajustes (' + error.message + '). A lista abaixo pode estar desatualizada.'); }
    else { setErroAjustes(''); setAjustes(data || []); }
    setLoading(false);
  };

  const { naoLidoSet: ajustesNaoLidos, marcarLidoLocal: marcarAjusteLidoLocal } = useUnreadMap('demandas_setoriais', ajustes.map(a => a.id), currentUser);

  const titulo = escopo.modo === 'todas' ? 'Demandas abertas por todos' : escopo.modo === 'setor' ? 'Demandas do meu setor' : 'Demandas que eu abri ou em que sou envolvido';
  const vazio = minhasVisiveis.length > 0 || erroMinhas ? null : (
    <div className="acn-empty">
      {!lida ? 'Carregando...' : busca.trim() ? 'Nenhuma demanda com esta busca.' : filtroUsuario ? 'Esta pessoa não tem demandas em aberto.' : 'Nenhuma demanda em aberto.'}
    </div>
  );

  const detalhe = (daLista: Demanda) => {
    const d = minhas.find(x => x.id === daLista.id) ?? daLista;   // o filtro pode esconder a demanda aberta, mas o detalhe mostra a de agora
    const envolvidos = membrosDe(d);
    return <>
      <TituloVn selos={<><Situacao d={d} />{marcas(d)}</>} sub={`Para ${d.setor || '—'} · aberta por ${d.criado_por_nome || '—'}`}>{d.titulo || '—'}</TituloVn>
      <DadosVn dados={[{ rotulo: 'Aberta em', valor: fmtDt(d.criado_em) }, { rotulo: 'Prazo', valor: fmtDt(d.prazo) }, { rotulo: 'Responsável', valor: d.responsavel_nome || '—' }]} />
      <CartaoVn>
        <LinhaVn nome="Setor">{d.setor || '—'}</LinhaVn>
        <LinhaVn nome="Prioridade">{d.prioridade || '—'}</LinhaVn>
        <LinhaVn nome="Vínculo">{d.vinculo_descricao || '—'}</LinhaVn>
        <LinhaVn nome="Envolvidos">{envolvidos.map(m => m.nome).join(', ') || '—'}</LinhaVn>
      </CartaoVn>
      <AcoesVn><Botao variante="primario" icone={mdiOpenInNew} onClick={() => abrirDemandaPeloEndereco(d.id)}>Abrir a demanda</Botao></AcoesVn>
    </>;
  };

  const abertos = ajustes.filter(a => a.status !== 'Concluido').length;
  const naLista = parte !== 'movimentos' && ver === 'lista';
  return (
    <>
      <TelaVn className="acn-cad acn-sol" rola={!naLista}
        abas={<AbasVn ativa={parte} onChange={setParte} itens={[
          { id: 'demandas', rotulo: 'Demandas', contagem: minhasVisiveis.length, titulo },
          { id: 'antigos', rotulo: ajustesNaoLidos.size ? 'Ajustes antigos (novidade)' : 'Ajustes antigos', contagem: abertos || null, titulo: 'Ajustes registrados antes de as demandas virarem uma coisa só' },
          { id: 'movimentos', rotulo: 'OPs movimentadas' },
        ]} />}
        barra={<>
          <div className="acn-pcp-topo" data-aberta={naLista && parte === 'demandas' && escolhida ? '' : undefined}>
            <BarraVn direita={<>
              {parte !== 'movimentos' && trocaDeVisao}
              {parte !== 'movimentos' && <Botao variante="discreto" icone={mdiRefresh} title="Atualizar" aria-label="Atualizar" onClick={() => { carregarMinhas(); fetchAll(); }} />}
              <Botao variante="primario" icone={mdiPlus} onClick={() => setModalNova(true)}>Nova Demanda</Botao>
            </>}>
              {parte === 'demandas' && <>
                <BuscaVn valor={busca} onChange={setBusca} dica="Buscar por demanda, setor, pessoa, vínculo..." />
                {usuariosDoFiltro.length > 1 && (
                  <select className="acn-input acn-input-filtro" value={filtroUsuario} onChange={e => setFiltroUsuario(e.target.value)} aria-label="Filtrar por quem abriu">
                    <option value="">Quem abriu: todos</option>
                    {usuariosDoFiltro.map(u => <option key={u.email} value={u.email}>{u.nome}</option>)}
                  </select>
                )}
                <div className="acn-chips">
                  <button type="button" className={verConcluidas ? 'on' : ''} aria-pressed={verConcluidas} onClick={() => setVerConcluidas(v => !v)}>Ver concluídas</button>
                </div>
              </>}
            </BarraVn>
          </div>
          <div className="acn-pcp-faixas acn-cad-faixas">
            {parte === 'demandas' && erroMinhas && <Faixa tom="erro">{erroMinhas}</Faixa>}
            {parte !== 'movimentos' && erroAjustes && <Faixa tom="erro">{erroAjustes}</Faixa>}
          </div>
        </>}>
        {parte === 'movimentos' ? <><OplMovimentadas setor="Ajustes" aberto /><DemandaFooter setor="Ajustes de Projeto" /></>
        : parte === 'antigos' ? (
          <AjustesAntigos ajustes={ajustes} lendo={loading} erro={erroAjustes} naTabela={ver === 'tabela'} naoLidos={ajustesNaoLidos} marcarLidoLocal={marcarAjusteLidoLocal} aoGravar={fetchAll} currentUser={currentUser} />
        ) : ver === 'lista' ? (
          <ListaDetalhe<Demanda> itens={minhasVisiveis} chave={d => d.id} escolhido={escolhida} onEscolher={setEscolhida} rotulo="lista de demandas"
            aviso={vazio ?? undefined} avisoFora={erroMinhas ? null : undefined}
            semEscolha={<div className="acn-pcp-inicio">
              <p><strong>{titulo}</strong></p>
              <p>Escolha uma demanda da lista para ver a quem ela foi, o prazo e quem responde por ela.</p>
              <p>Para pedir algo, use Nova Demanda: vincule a uma OP, OS, PV, Compra ou OFI se for o caso, escolha o setor de destino e a demanda já cai direto na tela daquele setor.</p>
            </div>}
            linha={d => <ItemVn codigo={d.setor || '—'} selo={<Situacao d={d} />} titulo={d.titulo || '—'}
              sub={[d.criado_por_nome, d.prazo && `prazo ${fmtDt(d.prazo).slice(0, 10)}`, d.vinculo_descricao].filter(Boolean).join(' · ')}
              extra={marcas(d) && <span className="acn-selos acn-sol-marcas">{marcas(d)}</span>} />}
            detalhe={detalhe} />
        ) : <>
          <p className="acn-ajuda acn-sol-ajuda">{titulo}. Vincule a uma OP, OS, PV, Compra ou OFI se for o caso, escolha o setor de destino e a demanda já cai direto na tela daquele setor.</p>
          {vazio ?? (minhasVisiveis.length > 0 && (
            <div className="acn-rolagem">
              <table className="acn-tabela acn-densa">
                <thead><tr>
                  <th>Aberta em</th><th>Quem abriu</th><th>Demanda</th><th>Setor</th>
                  <th>Vínculo</th><th>Responsável</th><th>Prazo</th><th>Status</th><th>Ações</th>
                </tr></thead>
                <tbody>
                  {minhasVisiveis.map(d => {
                    const envolvidos = membrosDe(d);
                    return (
                      <tr key={d.id}>
                        <td>{fmtDt(d.criado_em)}</td>
                        <td>{d.criado_por_nome || '—'}</td>
                        <td className="acn-texto-longo acn-dg-texto">
                          <b>{d.titulo || '—'}</b> {marcas(d)}
                          {envolvidos.length > 0 && <small title={'Envolvidos: ' + envolvidos.map(m => m.nome).join(', ')}>{envolvidos.length === 1 ? '1 envolvido' : `${envolvidos.length} envolvidos`}</small>}
                        </td>
                        <td>{d.setor || '—'}</td>
                        <td>{d.vinculo_descricao || '—'}</td>
                        <td>{d.responsavel_nome || '—'}</td>
                        <td>{fmtDt(d.prazo)}</td>
                        <td><Situacao d={d} /></td>
                        <td><Botao pequeno onClick={() => abrirDemandaPeloEndereco(d.id)}>Abrir</Botao></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))}
        </>}
      </TelaVn>
      {modalNova && (
        <NovaDemandaModal currentUser={currentUser} setoresDestino={SETORES_DESTINO}
          onClose={() => setModalNova(false)}
          onSaved={() => { setModalNova(false); carregarMinhas(); }} />
      )}
    </>
  );
}
