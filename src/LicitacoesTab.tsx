import React, { useState, useEffect, useRef, useCallback, useId } from 'react';
import { useJanelaDialogo } from './JanelaDialogo';   // L1 (30/11/2026)
import { CampoRotulado } from './CampoRotulado';      // L1 (30/11/2026)
import './licitacoes.css';                            // L1 (30/11/2026): o que é novo das Licitações (diálogo, abas, cartão) mora aqui, fora do design.css compartilhado
// visual novo (etapa 16, 26/12/2026)
import { AbasVn, BarraVn, BuscaVn, SeloVn, TelaVn, VisaoVn } from './VisualNovo';
import { ListaDetalhe } from './VisualNovoLista';
import { JanelaVn } from './VisualNovoJanela';
import type { GrupoVn } from './VisualNovoRegras';
import { DetalheDaLicitacao, LinhaDaLicitacao, TabelaDeLicitacoes } from './LicitacoesVn';
import { VISOES_DAS_RECENTES, VISOES_DE_PROCESSOS, VISOES_DOS_CONTRATOS, CHAVE_DOS_CONTRATOS, filtrosLigados, lembrarVisao, tomDoStatus, visaoLembrada } from './LicitacoesLista';
import './visual-novo-pcp.css';
import './visual-novo-licitacoes.css';
import { useFiltroNoEndereco } from './FiltroNoEndereco'; // 26/11/2026 (Fase 5, parte 3): o filtro tem endereço (#/<tela>?filtro=valor)
import { bancoLicitacoes as supabase } from './banco';
import { useLicitacoes } from './useLicitacoes';   // L0b (30/11/2026): a lista de licitações e o que depende dela
import { FaixaDoMarkup, MarkupBarraDistribuicao, OPCOES_FAIXA_MARKUP, faixaDoProcesso, type MarkupProcesso } from './MarkupTermometro';
import AgendaWidget from './AgendaWidget';
import { useUnreadMap } from './AuditSystem';
import { confirmar, mostrarAviso } from './Feedback';
import { CampoTelefone } from './CampoTelefone';
import { conferirContatoDeLicitacao, mensagemContatoDaLicitacao } from './ContatoObrigatorio';
import { podeExcluirLicitacao, bloqueiosDeExclusao } from './ExclusaoDeCard';
import { Botao, Chips, Faixa, SelectMultiplo, hojeISO } from './Interface';
import { podeSairSemGravar, restaurarJanela } from './PorGravar';
import { useRegistroNoEndereco, lerPorCodigo } from './RegistroNoEndereco'; // 26/11/2026 (Fase 3 do plano de endereços): a licitação aberta tem endereço próprio
import { useAbaNoEndereco } from './AbaNoEndereco';   // L1 (30/11/2026): Processos, Relatório e Últimas visualizadas são abas com endereço
import { combinaBusca } from './SearchUtils';
import { mdiPlus, mdiClose, mdiFilterVariant } from '@mdi/js';
import { FATURAMENTO_OPTIONS, FORMA_DISPUTA_OPCOES, JULGAMENTO_OPCOES, LICIT_VAZIO, SORT_OPTIONS, STATUS_LIST, TEMPERATURAS, UndoToast, bucketPeriodo, excluirComUndo, fmtMoedaBR, inputBRParaUtc, maskMoedaBR } from './LicitacoesComum';
import { LicitacaoModal } from './LicitacaoJanela';
import type { UsuarioLogado } from './UsuarioLogado';
import { telaSobDemanda, TelaSobDemanda } from './CarregarTela';
import { podeVerValores } from './utils/permissoes';
import { useInstrumentos, lerInstrumentoPorCodigo } from './ContratosAtasDados';       // L2 (30/11/2026): atas e contratos das licitações vencidas
import { contarVencendo, instrumentosDaLicitacao, type Instrumento } from './ContratosAtas';
import type { Licitacao } from './DominioTipos';
// a aba, a página e o formulário só são baixados quando a pessoa os abre (a tela de Licitações abre na lista de processos)
const ContratosAtasTab = telaSobDemanda(() => import('./ContratosAtasTab'), m => m.ContratosAtasTab);
const ContratoPagina = telaSobDemanda(() => import('./ContratoPagina'), m => m.ContratoPagina);
const FormularioInstrumento = telaSobDemanda(() => import('./ContratosAtasForm'), m => m.FormularioInstrumento);

// MODAL NOVA LICITAÇÃO
// Definido FORA de ModalNova: se ficasse dentro, uma nova função seria criada a
// cada re-render (cada tecla digitada), fazendo o React desmontar e remontar o
// <input>, o que tira o foco do campo a cada caractere digitado.
function ModalNovaInput({ label, field, value, onChange, type='text', required=false }: { label: string; field: string; value: any; onChange: (campo: string, valor: string) => void; type?: string; required?: boolean }) { // any-ok: o valor é texto, número ou data, conforme o campo
  const id = useId();   // L1 (30/11/2026): o rótulo passa a estar ligado ao campo
  const classe = 'acn-input acn-lic-cheio' + (required && !value ? ' acn-lic-obrig' : '');
  if (type === 'money') {
    return (
      <div>
        <label className="acn-label" htmlFor={id}>{label}{required?' *':''}</label>
        <input id={id} type="text" inputMode="decimal" placeholder="0,00" value={fmtMoedaBR(value)} className={classe}
          onChange={e=>onChange(field, maskMoedaBR(e.target.value).raw)} />
      </div>
    );
  }
  if (type === 'tel') {
    return (
      <div>
        <label className="acn-label" htmlFor={id}>{label}{required?' *':''}</label>
        <CampoTelefone id={id} valor={value||''} onChange={v=>onChange(field,v)} className={classe} />
      </div>
    );
  }
  return (
    <div>
      <label className="acn-label" htmlFor={id}>{label}{required?' *':''}</label>
      <input id={id} type={type} value={value||''} onChange={e=>onChange(field,e.target.value)} className={classe} />
    </div>
  );
}

function ModalNova({ currentUser, onClose, onSaved }: { currentUser: UsuarioLogado; onClose: () => void; onSaved?: () => void }) {
  const [form, setForm] = useState({ ...LICIT_VAZIO });
  const [salvando, setSalvando] = useState(false);
  const emAcao = useRef(false);   // 7.61: o clique duplo criava a licitação duas vezes
  const set = (k: string, v: unknown) => setForm(f => ({ ...f, [k]: v }));
  // 26/10/2026 (pedido do usuário): o contato do cliente é obrigatório já na abertura — nome e telefone ou e-mail; vira o primeiro item de "Contatos do processo"
  const [contato, setContato] = useState({ nome: '', telefone: '', email: '' });
  const setC = (k: string, v: string) => setContato(c => ({ ...c, [k]: v }));

  const salvar = async () => {
    if (!form.numero.trim()) { alert('Número da licitação obrigatório!'); return; }
    if (!form.nome_projeto.trim()) { alert('Nome do projeto obrigatório!'); return; }
    if (!form.orgao.trim()) { alert('Órgão obrigatório!'); return; }
    const contatoNovo = { nome: contato.nome, email: contato.email, telefones: contato.telefone.trim() ? [{ numero: contato.telefone.trim(), tipo: 'Celular' }] : [] };
    const conferenciaContato = conferirContatoDeLicitacao(contatoNovo);
    if (!conferenciaContato.ok) { alert(mensagemContatoDaLicitacao(conferenciaContato)); return; }
    if (emAcao.current) return;
    emAcao.current = true;
    setSalvando(true);
    const agora = new Date().toISOString();
    const historico = [{ status:'Aberta', usuario: currentUser?.nome, data: agora, obs:'Licitação aberta.' }];
    const { data: criada, error } = await supabase.from('licitacoes').insert([{
      ...form,
      valor_estimado: form.valor_estimado ? parseFloat(form.valor_estimado) : null,
      data_registro: agora,
      data_limite_esclarecimentos: inputBRParaUtc(form.data_limite_esclarecimentos),
      data_limite_proposta: inputBRParaUtc(form.data_limite_proposta),
      data_disputa: inputBRParaUtc(form.data_disputa),
      data_limite_analise_tecnica: inputBRParaUtc(form.data_limite_analise_tecnica),
      historico,
      marcadores: [],
      areas_livres: {},
      criado_por: currentUser?.email,
      criado_por_nome: currentUser?.nome,
      criado_em: agora,
      atualizado_em: agora,
    }]).select('id').single();
    if (error) { setSalvando(false); emAcao.current = false; alert('Erro ao salvar: ' + error.message); return; }
    // a licitação já existe; se o contato não gravar, ela fica criada e a pessoa recebe o aviso (o salvar e a mudança de status pedem o contato até ele existir)
    const { error: erroContato } = await supabase.from('licitacao_contatos').insert([{
      licitacao_id: criada.id, nome: contatoNovo.nome.trim(), tipo_contato: '', email: contatoNovo.email.trim(), observacao: '', telefones: contatoNovo.telefones, criado_em: agora,
    }]);
    setSalvando(false);
    emAcao.current = false;
    if (erroContato) mostrarAviso(`A licitação foi criada, mas o contato do cliente não foi gravado (${erroContato.message}). Abra a licitação e cadastre em "Contatos do processo".`, 'atencao');
    onSaved!();
    onClose();
  };

  // L1 (30/11/2026): janela de verdade para o teclado (foco entra e volta, Tab gira dentro, Esc fecha); com algo digitado o Esc pergunta antes, o X fecha como sempre
  const caixaRef = useRef<HTMLDivElement>(null);
  const formInicial = useRef(JSON.stringify(form));
  const digitouAlgo = () => JSON.stringify(form) !== formInicial.current || !!(contato.nome || contato.telefone || contato.email);
  // 27/12/2026: o ✕ e o Cancelar passam pela mesma pergunta do Esc
  const pedirParaFechar = async () => {
    if (digitouAlgo() && !await confirmar('Esta licitação ainda não foi criada e o que foi digitado se perde.\nFechar mesmo assim?', true)) return;
    onClose();
  };
  useJanelaDialogo(caixaRef, { aoPedirFechar: pedirParaFechar });

  return (
    <JanelaVn className="acn-lic-nova" classeFundo="acn-lic-ov-nova" tamanho="media" nome="Nova Licitação" titulo="Nova licitação" onFechar={pedirParaFechar} caixa={{ tabIndex: -1 }}
      rodape={<>
        <Botao variante="primario" icone={mdiPlus} onClick={salvar} disabled={salvando}>
          {salvando ? 'Salvando...' : 'Criar Licitação'}
        </Botao>
        <Botao onClick={pedirParaFechar}>Cancelar</Botao>
      </>}>
        {/* o diálogo (foco, Tab, Esc) é a caixa inteira da janela, não só o miolo */}
        <div className="acn-form-cheio acn-licv-form" ref={el => { caixaRef.current = el?.closest<HTMLDivElement>('.modal-box') ?? null; }}>

          {/* ACN / Detech */}
          <div>
            <label className="acn-label">ACN / Detech *</label>
            <div className="acn-lic-opcoes">
              {FATURAMENTO_OPTIONS.map(opt => (
                <Botao key={opt} pequeno variante={form.faturamento_empresa===opt ? 'primario' : 'secundario'} aria-pressed={form.faturamento_empresa===opt}
                  className="acn-lic-opc" onClick={() => set('faturamento_empresa', opt)}>
                  {opt}
                </Botao>
              ))}
            </div>
          </div>

          <div className="acn-grade-2">
            <ModalNovaInput label="Nome do Projeto" field="numero" value={form.numero} onChange={set} required />
            <CampoRotulado rotulo="Classificação *">{id => (
              <select id={id} className="acn-input acn-lic-cheio" value={form.classificacao} onChange={e=>set('classificacao',e.target.value)}>
                <option>Direta</option>
                <option>Parceiro</option>
                <option>Adesão a ATA</option>
              </select>
            )}</CampoRotulado>
          </div>

          <ModalNovaInput label="Nome completo do Órgão" field="nome_projeto" value={form.nome_projeto} onChange={set} required />
          <ModalNovaInput label="Portal" field="orgao" value={form.orgao} onChange={set} required />

          <div>
            <label className="acn-label">Tipo</label>
            <div className="acn-lic-opcoes">
              {['Registro de Preços','Contrato'].map(opt => (
                <Botao key={opt} pequeno variante={form.tipo_objeto===opt ? 'primario' : 'secundario'} aria-pressed={form.tipo_objeto===opt}
                  className="acn-lic-opc" onClick={() => set('tipo_objeto', opt)}>
                  {opt}
                </Botao>
              ))}
            </div>
          </div>

          <div className="acn-grade-2">
            <ModalNovaInput label="Valor Global Previsto (R$) — opcional" field="valor_estimado" value={form.valor_estimado} onChange={set} type="money" />
            <div>
              <label className="acn-label">Julgamento</label>
              <SelectMultiplo rotulo="Julgamento" placeholder="—" opcoes={JULGAMENTO_OPCOES.map(o => ({ valor: o, rotulo: o }))}
                valores={form.julgamento || []} onChange={(v: string[]) => set('julgamento', v)} />
            </div>
          </div>

          <div>
            <label className="acn-label">Forma de Disputa</label>
            <div className="acn-lic-opcoes quebra">
              {FORMA_DISPUTA_OPCOES.map(opt => (
                <Botao key={opt} pequeno variante={form.forma_disputa===opt ? 'primario' : 'secundario'} aria-pressed={form.forma_disputa===opt}
                  className="acn-lic-opc terco" onClick={() => set('forma_disputa', opt)}>
                  {opt}
                </Botao>
              ))}
            </div>
          </div>

          <div className="acn-quadro">
            <div className="acn-quadro-titulo">Contato do cliente *</div>
            <div className="acn-ajuda">Obrigatório: o nome e o telefone ou o e-mail. Fica em "Contatos do processo", onde dá para cadastrar mais.</div>
            <ModalNovaInput label="Nome do contato" field="nome" value={contato.nome} onChange={setC} required />
            <div className="acn-grade-2">
              <ModalNovaInput label="Telefone" field="telefone" value={contato.telefone} onChange={setC} type="tel" />
              <ModalNovaInput label="E-mail" field="email" value={contato.email} onChange={setC} />
            </div>
          </div>

          <div className="acn-quadro">
            <div className="acn-quadro-titulo">Prazos</div>
            <div className="acn-grade-2">
              <ModalNovaInput label="Limite Cadastro da Proposta" field="data_limite_proposta" value={form.data_limite_proposta} onChange={set} type="datetime-local" />
              <ModalNovaInput label="Data/Hora de Disputa" field="data_disputa" value={form.data_disputa} onChange={set} type="datetime-local" />
            </div>
          </div>
        </div>

    </JanelaVn>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// RELATÓRIO DE STATUS
// ─────────────────────────────────────────────────────────────────────────────
const fmtDtRel = (v: string | number | Date | null | undefined) => v ? new Date(v).toLocaleDateString('pt-BR') : '—';

const fmtValRel = (v: unknown) => v != null ? `R$ ${Number(v).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}` : '—';

// Cada grupo tem a sua família de cor (o ponto do cartão e a barrinha do título vêm dela)
const GRUPOS_RELATORIO = [
  { rot:'Em Andamento',    key:'Em Andamento', familia:'ok' },
  { rot:'Vencidas',        key:'Vencida',      familia:'ok' },
  { rot:'Finalizadas',     key:'Finalizada',   familia:'ok' },
  { rot:'Adesões a ATA',   key:'__adesao',     familia:'info' },
  { rot:'Perdidas',        key:'Perdida',      familia:'neutro' },
  { rot:'Descartadas',     key:'Descartada',   familia:'neutro' },
  { rot:'Suspensas',       key:'Suspenso',     familia:'atencao' },
];

function RelatorioStatus({ licitacoes, loading, onOpenLicit, markupPorLicit = {}, verValores = true }: { licitacoes: Licitacao[]; loading?: boolean; onOpenLicit: (l: Licitacao) => void; markupPorLicit?: Record<string, MarkupProcesso>; verValores?: boolean }) {
  const [anoFiltro, setAnoFiltro] = useState('');

  const anos = [...new Set<number>(
    licitacoes.map((l) => l.data_disputa ? new Date(l.data_disputa).getFullYear() : null).filter(Boolean) as number[]
  )].sort((a,b) => b - a);

  const filtradas = anoFiltro
    ? licitacoes.filter((l) => l.data_disputa && new Date(l.data_disputa).getFullYear() === Number(anoFiltro))
    : licitacoes;

  // Montar grupos
  const getGrupo = (key: string) => {
    if (key === '__adesao') return filtradas.filter((l) => l.classificacao === 'Adesão a ATA');
    return filtradas.filter((l) => l.status === key);
  };

  if (loading) return <div className="acn-empty acn-lic-vazio">Carregando...</div>;

  return (
    <div className="acn-lic-rel">
      {/* Filtro de ano */}
      <div className="acn-lic-rel-filtro">
        <span className="acn-forte">Filtrar por ano:</span>
        <select className="acn-input acn-lic-auto" aria-label="Filtrar por ano" value={anoFiltro} onChange={e=>setAnoFiltro(e.target.value)}>
          <option value="">Todos os anos</option>
          {anos.map(a => <option key={a} value={a}>{a}</option>)}
        </select>
        <span className="acn-ajuda">{filtradas.length} licitações{anoFiltro ? ` em ${anoFiltro}` : ''}</span>
      </div>

      {/* Cards de resumo */}
      <div className="acn-kpis acn-lic-rel-kpis">
        {GRUPOS_RELATORIO.map(g => {
          const grupo = getGrupo(g.key);
          return (
            <div key={g.key} className="acn-kpi">
              <span className="rot"><i data-acn-familia={g.familia} />{g.rot}</span>
              <span className="val acn-num">{grupo.length}</span>
              <span className="sub">
                {!verValores ? 'licitações'   /* L2 (30/11/2026): sem "Ver valores" o relatório mostra só as quantidades */
                  : grupo.filter((l) => l.valor_proposta || l.valor_estimado).length > 0
                  ? fmtValRel(grupo.reduce((s: number,l) => s + (Number(l.valor_proposta) || Number(l.valor_estimado) || 0), 0))
                  : 'sem valores'}
              </span>
            </div>
          );
        })}
      </div>

      <MarkupBarraDistribuicao valores={
        filtradas.filter((l) => l.status === 'Em Andamento' || l.status === 'Aberta').map((l) => markupPorLicit[l.id]?.pct)
      } />

      {/* Tabelas por grupo */}
      {GRUPOS_RELATORIO.map(g => {
        const grupo = getGrupo(g.key);
        if (grupo.length === 0) return null;
        return (
          <div key={g.key} className="acn-lic-rel-grupo">
            <div className="acn-lic-rel-grupo-cab" data-acn-familia={g.familia}>
              <i className="acn-lic-rel-barra" />
              <span className="acn-lic-rel-grupo-tit">{g.rot}</span>
              <span className="acn-ajuda">({grupo.length})</span>
            </div>
            <div className="sec-card acn-lic-rel-tabela">
              <div className="acn-rolagem">{/* L1 (30/11/2026): sem a rolagem o tablet cortava as colunas da direita e o botão "Ver" ficava fora do alcance */}
              <table className="acn-tabela acn-densa">
                <thead>
                  <tr>
                    <th className="esq">Nº</th>
                    <th className="esq">Projeto / Órgão</th>
                    <th className="esq">Tipo</th>
                    {verValores && <th className="dir">Valor</th>}
                    <th className="esq">Disputa</th>
                    <th className="esq">Status</th>
                    <th className="centro">Abrir</th>
                  </tr>
                </thead>
                <tbody>
                  {grupo.map((l) => (
                    <tr key={l.id} className="acn-lic-linha" onClick={() => onOpenLicit(l)}>
                      <td className="acn-forte acn-lic-nowrap">{l.numero || '—'}</td>
                      <td className="acn-lic-projeto">
                        <div className="acn-forte">{l.nome_projeto || '—'}</div>
                        <div className="acn-ajuda">{l.orgao || ''}</div>
                      </td>
                      <td>{l.classificacao || '—'}</td>
                      {verValores && <td className="dir acn-txt-ok">
                        {fmtValRel(l.valor_proposta || l.valor_estimado)}
                      </td>}
                      <td className="acn-lic-nowrap">{fmtDtRel(l.data_disputa)}</td>
                      <td><SeloVn tom={tomDoStatus(l.status)}>{l.status}</SeloVn></td>
                      <td className="centro">
                        <Botao pequeno onClick={e => { e.stopPropagation(); onOpenLicit(l); }}>Ver</Botao>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CARTÕES DE PIPELINE — mesmo conceito/estilo do CRM (CrmTab.tsx,
// renderResumoCards): Em Negociação / Perdidas / Ganhas / Aguardando
// Faturamento, com filtro de mês. Mapeamento de status de Licitações
// (STATUS_LIST) pros conceitos de pipeline do CRM:
//   Em Negociação = Aberta + Em Andamento
//   Perdidas       = Perdida  (Descartada fica de fora, é categoria à
//                    parte, mesmo padrão do CRM que separa Perdido de
//                    Desistência)
//   Ganhas         = Vencida (Finalizada NÃO entra — ao contrário do CRM,
//                    onde Vencido→Faturado é sequencial, em Licitações
//                    "Vencida" e "Finalizada" são status PARALELOS e
//                    independentes, ambos alcançáveis direto a partir de
//                    "Em Andamento" — ver statusAnterior()/botões de
//                    status acima. "Finalizada" não significa "vencida e
//                    já faturada", é outro desfecho.
//   Aguardando Faturamento = mesmo conjunto de "Ganhas" (Vencida) — ao
//                    contrário do CRM, `licitacoes` não tem nenhum campo
//                    que diferencie "vencida, aguardando faturar" de
//                    "vencida, já faturada" (isso acontece só depois, na
//                    OP/OS gerada a partir da licitação vencida, sem
//                    vínculo de volta pra cá — oples não tem
//                    licitacao_id). Cartão fica igual ao de Ganhas até
//                    que esse rastreamento exista de verdade.
// Filtro de mês usa `atualizado_em` (data em que entrou no status atual;
// também é tocado por edições sem troca de status).
// ─────────────────────────────────────────────────────────────────────────────
function PipelineCardsLicitacoes({ licitacoes, total = null, verValores = true, aoVerGanhas, mesFiltro, setMesFiltro }: { licitacoes: Licitacao[]; total?: number | null; verValores?: boolean; aoVerGanhas?: () => void; mesFiltro: string; setMesFiltro: (mes: string) => void }) {
  // quando os filtros da lista recortam o pipeline, diz em cima de quantas
  // licitações ele está contando — senão o número muda e ninguém sabe por quê
  const recortado = total != null && licitacoes.length !== total;
  const noMes = (l: Licitacao) => !mesFiltro || (l.atualizado_em || '').slice(0,7) === mesFiltro;
  // `valor_proposta` nunca existiu na tabela — o código lia um campo fantasma e
  // caía no estimado por acidente. O valor do pipeline é o ESTIMADO, e é isso
  // que o rodapé diz (28/09/2026). Valor de proposta fechada mora na formação
  // de preços e ainda não tem caminho de volta para cá.
  const valorDe = (l: Licitacao) => Number(l.valor_estimado) || 0;

  const emNegociacao = licitacoes.filter((l) => ['Aberta','Em Andamento'].includes(l.status) && noMes(l));
  const perdidas     = licitacoes.filter((l) => l.status === 'Perdida' && noMes(l));
  const ganhas       = licitacoes.filter((l) => l.status === 'Vencida' && noMes(l));
  // L1 (30/11/2026): o cartão "Aguardando faturamento" saiu: contava exatamente as mesmas licitações e o mesmo valor de "Ganhas" (a tabela não tem como separar "vencida e ainda não
  // faturada"; ver o comentário acima), então a faixa mostrava a mesma informação duas vezes. Quando esse rastreamento existir ele volta.

  const totalNegociacao = emNegociacao.reduce((s:number,l) => s + valorDe(l), 0);
  const totalPerdidas    = perdidas.reduce((s:number,l) => s + valorDe(l), 0);
  const totalGanhas      = ganhas.reduce((s:number,l) => s + valorDe(l), 0);

  const cartoes = [
    { rot: 'Em negociação', n: emNegociacao.length, total: totalNegociacao, cor: '',                sub: 'licitações abertas ou em andamento' },
    { rot: 'Ganhas',        n: ganhas.length,       total: totalGanhas,     cor: 'acn-txt-ok',      sub: 'vencidas' },
    { rot: 'Perdidas',      n: perdidas.length,     total: totalPerdidas,   cor: '',                sub: 'perdidas' },
  ];
  return (
    <div className="acn-lic-pipe-bloco">
      {/* Mesma faixa do Comercial/CRM: valor, quantidade e o que significa */}
      <div className="sec-card acn-pipe acn-lic-pipe3">
        {cartoes.map(c => (
          <div key={c.rot}>
            <span className="rot">{c.rot}</span>
            <span className={'val acn-num ' + c.cor}>{c.total > 0 && verValores ? fmtValRel(c.total) : c.n}</span>
            <span className="sub"><span className="acn-num">{c.n}</span> {c.sub}</span>
            {c.rot === 'Ganhas' && aoVerGanhas && <Botao pequeno variante="discreto" onClick={aoVerGanhas}>Ver em Contratos e Atas</Botao>}
          </div>
        ))}
      </div>
      <div className="acn-kmeta acn-lic-pipe-mes" data-acn-nao-suja="">
        <label htmlFor="licit-mes-pipeline">Mês do pipeline</label>
        <input id="licit-mes-pipeline" type="month" className="acn-input acn-lic-mes" value={mesFiltro} onChange={e => setMesFiltro(e.target.value)} />
        {mesFiltro && <Botao pequeno variante="discreto" icone={mdiClose} onClick={() => setMesFiltro('')}>Limpar</Botao>}
        <span className="acn-ajuda">
          {verValores && <>valores pelo <b>estimado</b></>}
          {recortado && <> · contando <b>{licitacoes.length}</b> de {total} licitações, pelos filtros da lista</>}
        </span>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTE PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
export default function LicitacoesTab({ currentUser }: { currentUser: UsuarioLogado }) {
  // 26/11/2026 (Fase 3): saíram as propriedades `autoOpenLicitId` e `onAutoOpenConsumed` (a licitação a abrir quando a lista carregasse): ela abre pelo endereço, `#/licitacoes/licitacao/<código>`.
  // L0b (30/11/2026): a lista, o termômetro de markup e as análises pendentes vêm do gancho `useLicitacoes` (um lugar só para todas as abas)
  const { licitacoes, loading, erroLista, recarregar: fetchLicit, atualizarUma: atualizarLinha, analisesPendentesPorLicit, markupPorLicit, erroMarkup, recarregarMarkup } = useLicitacoes();
  // status, tipo e período moram no endereço (`#/licitacoes?status=Finalizada&tipo=todos&de=2026-01-01`) e valem para a tela toda: abrir uma licitação e voltar mantém a lista como estava
  const [filtroStatus, setFiltroStatus] = useFiltroNoEndereco({ tela: 'licitacoes', chave: 'status', padrao: 'Aberta', validar: v => v === 'todas' || STATUS_LIST.includes(v) });
  const [filtroTipo, setFiltroTipo] = useFiltroNoEndereco({ tela: 'licitacoes', chave: 'tipo', padrao: 'Direta', validar: v => ['todos', 'Direta', 'Parceiro', 'Adesão a ATA'].includes(v) });
  const [filtroTemp, setFiltroTemp] = useState<string>('');
  const [filtroMarkup, setFiltroMarkup] = useState<string>('');   // faixa de markup (07/10/2026)
  const [filtroAnaliseSetor, setFiltroAnaliseSetor] = useState<string>('todas');
  const [filtroPeriodoDe, setFiltroPeriodoDe] = useFiltroNoEndereco({ tela: 'licitacoes', chave: 'de', padrao: '', validar: v => /^\d{4}-\d{2}-\d{2}$/.test(v) });
  const [filtroPeriodoAte, setFiltroPeriodoAte] = useFiltroNoEndereco({ tela: 'licitacoes', chave: 'ate', padrao: '', validar: v => /^\d{4}-\d{2}-\d{2}$/.test(v) });
  const [sortBy, setSortBy] = useState('data_disputa');
  const [modalNova, setModalNova] = useState(false);
  const [selected, setSelected] = useState<Licitacao | null>(null);
  // L1 (30/11/2026): "Relatório" e "Últimas visualizadas" eram dois botões que trocavam a lista (e o segundo clique no mesmo botão voltava); agora são abas ao lado de "Processos", com endereço próprio
  // (`#/licitacoes/relatorio`, `#/licitacoes/recentes`): o F5 e o Voltar do navegador voltam à mesma aba. Os filtros (status, tipo, período) seguem valendo para a tela toda, como já eram.
  const [aba, setAba] = useAbaNoEndereco({ tela: 'licitacoes' });
  const vistaRelatorio = aba === 'relatorio';
  const modoRecentes = aba === 'recentes';
  const [busca, setBusca] = useState('');   // L1: procurar pelo nome do projeto, do órgão, portal, classificação ou situação (a lista de 224 só tinha filtro, não busca)
  const [agrupamentoPeriodo, setAgrupamentoPeriodo] = useState<''|'semana'|'mes'|'bimestre'|'trimestre'|'semestre'>('');
  const [recentesLicit, setRecentesLicit] = useState<{ registro_id: string; visualizado_em: string | null }[]>([]);
  const [recentesLicitLoading, setRecentesLicitLoading] = useState(false);

  const isAdmin = true;
  const isAnalista = true;

  // visual novo (etapa 16): Lista (a licitação ao lado), Tabela ou, em Processos, a agenda com os números do pipeline
  const [visao, setVisao] = useState(() => visaoLembrada());
  const [visaoDosContratos, setVisaoDosContratos] = useState(() => visaoLembrada(CHAVE_DOS_CONTRATOS));
  const [contratoEscolhido, setContratoEscolhido] = useState<string | null>(null);
  const trocarVisao = (v: string) => { lembrarVisao(v); setVisao(v); };
  // a escolhida é da aba em que foi escolhida: Processos e Últimas visualizadas não dividem o detalhe
  const [escolha, setEscolha] = useState<{ aba: string; id: string } | null>(null);
  const escolhida = escolha?.aba === aba ? escolha.id : null;
  const setEscolhida = (id: string | null) => setEscolha(id === null ? null : { aba, id });
  const [mesDoPipeline, setMesDoPipeline] = useState('');
  const [erroRecentes, setErroRecentes] = useState('');

  // Rastreamento de não lidos — mesmo sistema de auditoria/colaboração usado no
  // CRM (AuditSystem.tsx), substitui o antigo useUnread (baseado só em
  // atualizado_em, sem saber qual campo mudou) por um destaque granular por
  // campo/item dentro do modal + borda lateral amarela no card aqui.
  const { naoLidoSet: licitacoesNaoLidas } = useUnreadMap('licitacoes', licitacoes.map(l => l.id), currentUser);

  // ── L2 (30/11/2026, PLANO_LICITACOES_CONTRATOS.md): atas e contratos das licitações vencidas ─────────────────────────────────────────────────────────────────────────────────
  // A aba "Contratos e Atas" controla a etapa do contrato (a fila "A cadastrar" e a página de cada instrumento), mas a licitação Vencida CONTINUA na lista de Processos, com o status e o filtro de sempre:
  // a L2 a tinha tirado daqui (e mandava `?status=Vencida` para a outra aba), e o setor pediu em 01/12/2026 que ela voltasse, para seguir vendo e trabalhando a licitação por lá.
  // O dinheiro (valor global, valor estimado) só aparece para quem vê valores; sem a permissão ficam as quantidades. Os instrumentos são lidos UMA vez aqui e valem para a aba, a página e a janela da licitação.
  const verValores = podeVerValores(currentUser);
  const { instrumentos, carregando: carregandoInstr, erro: erroInstr, erroValores: erroValoresInstr, recarregar: recarregarInstr, substituir: substituirInstr } = useInstrumentos(verValores);
  const [contratoAberto, setContratoAberto] = useState<Instrumento | null>(null);
  const [formInstrumento, setFormInstrumento] = useState<{ licitacao: Licitacao; instrumento?: Instrumento | null } | null>(null);
  const vencendoInstr = contarVencendo(instrumentos, hojeISO());
  useRegistroNoEndereco({
    tela: 'licitacoes', tipo: 'contrato', rotulo: 'a ata ou o contrato',
    aberto: contratoAberto?.id ? String(contratoAberto.id) : null,
    ler: (chave) => lerInstrumentoPorCodigo(chave, verValores),
    mostrar: (i) => setContratoAberto(i as Instrumento),
    fechar: () => setContratoAberto(null),
  });
  /** O instrumento acabou de ser gravado (e relido): entra na lista, e o recém-cadastrado abre na própria página. */
  const aoGravarInstrumento = async (linha: Instrumento) => {
    const eraNovo = !instrumentos.some(x => x.id === linha.id);
    substituirInstr(linha);
    setContratoAberto(c => c && c.id === linha.id ? { ...c, ...linha } : c);
    setFormInstrumento(null);
    if (eraNovo) {
      if (!await podeSairSemGravar()) return;   // há algo por salvar na janela da licitação: ela fica
      fecharLicitacao();   // cadastrou pela janela da licitação: ela se fecha
      setContratoAberto(linha);
    }
  };
  /** Os itens e os empenhos escrevem no histórico do instrumento (sem mexer no carimbo dele): relê a linha para a aba Histórico mostrar o fato novo. Leitura recusada deixa a que está na tela. */
  const relerInstrumentoAberto = async () => {
    const id = contratoAberto?.id;
    if (!id) return;
    const r = await lerInstrumentoPorCodigo(id, verValores);
    if (!r.registro) return;
    const linha = r.registro as Instrumento;
    substituirInstr(linha);
    setContratoAberto(c => c && c.id === linha.id ? { ...c, ...linha } : c);
  };
  const fecharLicitacao = () => { if (!selected) return; const f = fecharLicitacaoRef.current; if (f) f(); else setSelected(null); };   // como pelo X (marca como lido)
  /** A página da ata ou do contrato toma o lugar da janela da licitação, também da minimizada: com algo por salvar nela, pergunta antes. */
  const abrirInstrumento = async (i: Instrumento) => { if (await podeSairSemGravar()) { fecharLicitacao(); setContratoAberto(i); } };
  /** Com outra licitação minimizada e algo por salvar nela, abrir esta pergunta antes. A mesma volta à tela. Todo clique que abre licitação passa por aqui. */
  const abrirLicitacao = async (l: Licitacao) => {
    if (selected?.id !== l.id && !await podeSairSemGravar()) return;
    setSelected(l); restaurarJanela('licitacoes', 'licitacao', l.id);
  };
  const abrirLicitacaoRef = useRef(abrirLicitacao);
  abrirLicitacaoRef.current = abrirLicitacao;
  /** Clicar na aba em que já está, com a página de um instrumento aberta, volta à lista (o mesmo que o "Voltar" da página). */
  const trocarAba = (id: string) => { if (contratoAberto && (id === 'contratos_atas' || id === aba)) { setContratoAberto(null); return; } setAba(id); };

  // 26/11/2026 (Fase 3): o auto-abrir por `autoOpenLicitId` saiu; quem abre a licitação pelas Análises, Menções, avisos e busca geral agora escreve o endereço e o gancho de baixo a lê.
  // De quebra, a licitação passa a abrir mesmo quando o filtro da lista (status "Aberta" por padrão) não a mostra: antes ela precisava estar na lista carregada.

  // Deep-link genérico (Menções, Chat — "Licitação X" clicável, contexto
  // 'licitacao') — mesmo padrão já usado em ComprasTab/SetorDemandaTab/etc,
  // que faltava aqui: abre o detalhe direto em vez de só cair na aba.
  useEffect(() => {
    const tentarAbrir = () => {
      const pend = (window as any).__acnDeepLink; // any-ok: recado entre telas, guardado na janela
      if (!pend || pend.contexto !== 'licitacao') return;
      (window as any).__acnDeepLink = null; // any-ok: recado entre telas, guardado na janela
      supabase.from('licitacoes').select('*').eq('id', pend.contextoId).maybeSingle()
        .then(({ data }) => { if (data) void abrirLicitacaoRef.current(data); });
    };
    tentarAbrir();
    window.addEventListener('acn:abrir-registro', tentarAbrir);
    return () => window.removeEventListener('acn:abrir-registro', tentarAbrir);
  }, []);

  // 26/11/2026 (plano de endereços e rotas, Fase 3): a licitação aberta tem endereço próprio, `#/licitacoes/licitacao/<código>` (F5, Voltar, Avançar e link colado abrem a mesma
  // licitação). Quem a abre por um clique na lista ou por uma Menção só faz o que sempre fez (`setSelected`) e o gancho escreve o endereço; quem chega PELO endereço faz o gancho
  // lê-la no banco, pelo código. Fechar pelo endereço (Voltar) passa pela função da própria janela (`fecharLicitacaoRef`), que também marca como lido, como o X.
  const fecharLicitacaoRef = useRef<(() => void) | null>(null);
  useRegistroNoEndereco({
    tela: 'licitacoes', tipo: 'licitacao', rotulo: 'a licitação',
    aberto: selected?.id ? String(selected.id) : null,
    ler: (chave) => lerPorCodigo(supabase.from('licitacoes').select('*').eq('id', chave).maybeSingle()),
    mostrar: (l) => setSelected(l),
    fechar: () => { const f = fecharLicitacaoRef.current; if (f) f(); else setSelected(null); },
  });

  // Registra "últimas visualizadas" — upsert, dispara toda vez que uma
  // licitação diferente é aberta no detalhe.
  useEffect(() => {
    if (!selected?.id || !currentUser?.id) return;
    supabase.from('visualizacoes_recentes')
      .upsert(
        { usuario_id: currentUser.id, tipo: 'licitacao', registro_id: selected.id, visualizado_em: new Date().toISOString() },
        { onConflict: 'usuario_id,tipo,registro_id' }
      ).then(() => {});
  }, [selected?.id, currentUser?.id]);

  // Carrega a lista de "Últimas Visualizadas" (20 mais recentes do usuário)
  const carregarRecentesLicit = useCallback(async () => {
    if (!currentUser?.id) return;
    setRecentesLicitLoading(true);
    const { data, error } = await supabase.from('visualizacoes_recentes')
      .select('registro_id, visualizado_em')
      .eq('usuario_id', currentUser.id).eq('tipo', 'licitacao')
      .order('visualizado_em', { ascending: false }).limit(20);
    setErroRecentes(error ? error.message : '');   // leitura recusada nunca vale como "nenhuma visualizada"
    if (!error) setRecentesLicit(data || []);
    setRecentesLicitLoading(false);
  }, [currentUser?.id]);
  useEffect(() => { if (modoRecentes) carregarRecentesLicit(); }, [modoRecentes, carregarRecentesLicit]);

  const excluirLicitacao = async (l: Licitacao) => {
    // Regra de 07/10/2026 (pedido do usuário): só Admin e o Gerente de Licitações excluem uma licitação (antes o botão aparecia para todos: `isAdmin` era fixo em true); e com OP lançada
    // a partir dos pedidos ou formação de preços vinculada ela NÃO é excluída (ver ExclusaoDeCard.ts).
    if (!podeExcluirLicitacao(currentUser)) { mostrarAviso('Só o Admin e o Gerente de Licitações podem excluir uma licitação.', 'atencao'); return; }
    const bloq = await bloqueiosDeExclusao('licitacao', l.id);
    if (bloq.erro) { mostrarAviso(`Não foi possível conferir o que está ligado a "${l.numero}" (${bloq.erro}). Por segurança, nada foi excluído.`, 'erro'); return; }
    if (bloq.motivos.length) { mostrarAviso(`"${l.numero}" não pode ser excluída porque tem:\n• ${bloq.motivos.join('\n• ')}\nDesfaça esses vínculos antes de excluir.`, 'atencao'); return; }
    if (!await confirmar(`Excluir "${l.numero} — ${l.nome_projeto}"?`)) return;
    // 7.61: a cópia de segurança saía da linha da LISTA (sem as Áreas Livres) e era guardada depois de apagar; ver excluirComUndo
    const ok = await excluirComUndo('licitacoes', l.id, currentUser?.nome || currentUser?.email, `Licitação "${l.numero}"`);
    if (!ok) return;
    setSelected(null);
    setEscolha(null);   // excluída: não pode continuar no detalhe, com o botão de abrir
    fetchLicit();
  };

  // L0b (30/11/2026): depois de gravar na janela só a linha mexida é relida (ver useLicitacoes) e a licitação aberta recebe o mesmo valor
  const atualizarUma = useCallback(async (id: string) => {
    const linha = await atualizarLinha(id);
    if (linha) setSelected((sel) => sel && sel.id === linha.id ? { ...sel, ...linha } : sel);
  }, [atualizarLinha]);

  // "Últimas Visualizadas" — ignora os demais filtros/ordenação, mostra
  // exatamente as 20 mais recentes do usuário, na ordem em que foram vistas.
  const listaRecentes = modoRecentes
    ? recentesLicit.map(r => licitacoes.find(l => l.id === r.registro_id)).filter(Boolean) as Licitacao[]
    : null;

  /**
   * A BASE DO PIPELINE — todos os filtros MENOS o de status (28/09/2026)
   *
   * Em 25/09 o pipeline foi congelado no total geral para corrigir um bug: ele
   * seguia o filtro de status e, ao filtrar "Aberta", os cartões de Ganhas,
   * Perdidas e Aguardando faturamento zeravam — status é o próprio eixo que o
   * pipeline mostra. A correção resolveu o zero mas tirou o pipeline do ar:
   * filtrar por tipo, temperatura ou período não mexia mais nele.
   *
   * Agora ele acompanha tudo que não seja status. Filtrar "Dispensa" mostra o
   * pipeline das dispensas; escolher um período mostra o pipeline do período;
   * e os quatro cartões continuam de pé em qualquer um dos casos.
   */
  const baseSemStatusSemMarkup = licitacoes
    .filter(l => filtroTipo === 'todos' || l.classificacao === filtroTipo)
    .filter(l => !filtroTemp || l.temperatura === filtroTemp)
    .filter(l => filtroAnaliseSetor === 'todas' || (analisesPendentesPorLicit[l.id]||[]).includes(filtroAnaliseSetor))
    .filter(l => {
      if (!filtroPeriodoDe && !filtroPeriodoAte) return true;
      const disp = l.data_disputa ? new Date(l.data_disputa) : null;
      if (!disp) return !filtroPeriodoDe;
      if (filtroPeriodoDe && disp < new Date(filtroPeriodoDe)) return false;
      if (filtroPeriodoAte && disp > new Date(filtroPeriodoAte + 'T23:59:59')) return false;
      return true;
    });
  const baseSemStatus = baseSemStatusSemMarkup
    .filter(l => !filtroMarkup || faixaDoProcesso(markupPorLicit[l.id]) === filtroMarkup);
  // 08/10/2026: o número entre parênteses de cada faixa de markup contava TODAS as licitações, ignorando os outros filtros (status, tipo, temperatura, análise,
  // período) — não batia com o que a lista mostrava ao escolher a faixa. Agora conta o que a lista mostraria: todos os filtros, menos o próprio markup.
  const qtdPorFaixaMarkup = (id: string) => baseSemStatusSemMarkup
    .filter(l => filtroStatus === 'todas' || l.status === filtroStatus)
    .filter(l => faixaDoProcesso(markupPorLicit[l.id]) === id).length;

  const lista = listaRecentes || baseSemStatus
    .filter(l => filtroStatus === 'todas' || l.status === filtroStatus)
    .filter(l => !busca.trim() || combinaBusca([l.numero, l.nome_projeto, l.orgao, l.classificacao, l.status].filter(Boolean).join(' '), busca))
    .filter(l => {
      // "Últimas Alterações" filtra, além de ordenar — só processos alterados
      // desde o login anterior ao atual. Sem login anterior registrado (1º
      // acesso), não há linha de corte: mostra tudo.
      if (sortBy !== 'ultimas_alteracoes') return true;
      const desde = currentUser?.ultimo_login_anterior;
      if (!desde) return true;
      return !!l.atualizado_em && new Date(l.atualizado_em) > new Date(desde);
    })
    .sort((a, b) => {
      if (sortBy === 'ultimas_alteracoes') {
        const da = a.atualizado_em ? new Date(a.atualizado_em).getTime() : 0;
        const db2 = b.atualizado_em ? new Date(b.atualizado_em).getTime() : 0;
        return db2 - da;
      }
      if (sortBy === 'status') return a.status.localeCompare(b.status);
      if (sortBy === 'orgao') return (a.orgao||'').localeCompare(b.orgao||'');
      if (sortBy === 'disputa_recente') {
        // disputa mais recente primeiro; sem data de disputa vai para o fim
        const da = a.data_disputa ? new Date(a.data_disputa).getTime() : -Infinity;
        const db2 = b.data_disputa ? new Date(b.data_disputa).getTime() : -Infinity;
        return db2 - da;
      }
      const da = a[sortBy] ? new Date(a[sortBy]).getTime() : Infinity;
      const db2 = b[sortBy] ? new Date(b[sortBy]).getTime() : Infinity;
      return da - db2;
    });

  // Agrupamento por período (semana/mês/bimestre/trimestre/semestre) — só
  // faz sentido sobre a lista normal, não sobre "Últimas Visualizadas".
  const gruposPeriodo = (agrupamentoPeriodo && !modoRecentes) ? (() => {
    const mapa: Record<string, { label: string; itens: Licitacao[] }> = {};
    const semPrevisao: Licitacao[] = [];
    lista.forEach((l) => {
      if (!l.data_disputa) { semPrevisao.push(l); return; }
      const { key, label } = bucketPeriodo(l.data_disputa, agrupamentoPeriodo);
      if (!mapa[key]) mapa[key] = { label, itens: [] };
      mapa[key].itens.push(l);
    });
    const grupos = Object.keys(mapa).sort().map(k => mapa[k]);
    if (semPrevisao.length) grupos.push({ label: 'Sem previsão', itens: semPrevisao });
    return grupos;
  })() : null;

  const conts: Record<string,number> = {};
  licitacoes.forEach(l => { conts[l.status] = (conts[l.status]||0) + 1; });

  // ── a barra: a busca, a situação e a ordem à vista; o resto em "Mais filtros", que diz quantos estão ligados ──
  const naTelaDeListas = !contratoAberto && (aba === 'processos' || modoRecentes);
  const visaoAgora = modoRecentes && visao === 'numeros' ? visaoLembrada() : visao;
  const naAbaDosContratos = !contratoAberto && aba === 'contratos_atas';
  const naLista = naTelaDeListas && visaoAgora === 'lista';
  const ligados = filtrosLigados({ temp: filtroTemp, markup: filtroMarkup, analise: filtroAnaliseSetor, de: filtroPeriodoDe, ate: filtroPeriodoAte, agrupar: agrupamentoPeriodo });
  const [maisFiltros, setMaisFiltros] = useState(ligados > 0);
  const contTemp: Record<string, number> = { frio: 0, morno: 0, quente: 0 };
  licitacoes.filter(l => filtroStatus === 'todas' || l.status === filtroStatus).forEach(l => { if (contTemp[l.temperatura!] !== undefined) contTemp[l.temperatura!]++; });
  // `acn-vn-detalhe`: com um compromisso digitado e não salvo na agenda, escolher uma licitação ou trocar de visão pergunta antes (R15)
  const numeros = (
    <div className="acn-licv-numeros acn-vn-detalhe">
      {/* PIPELINE: segue tipo, temperatura, setor de análise e período — só não segue o status, que é o eixo dos próprios cartões (ver baseSemStatus). */}
      <PipelineCardsLicitacoes licitacoes={baseSemStatus} total={licitacoes.length} verValores={verValores} aoVerGanhas={() => setAba('contratos_atas')} mesFiltro={mesDoPipeline} setMesFiltro={setMesDoPipeline} />
      {/* AGENDA — sem nenhum compromisso no período vira só a barra do cabeçalho */}
      <AgendaWidget setor="licitacoes" currentUser={currentUser} compactoSeVazio />
    </div>
  );
  // `role="status"`: o leitor de tela avisa quando o número de licitações exibidas muda (filtro, busca)
  const abaVista = contratoAberto ? 'contratos_atas' : aba;
  const contagem = <span role="status" className="acn-ajuda acn-licv-conta">{abaVista === 'processos'
    ? <><span className="acn-num">{licitacoes.length}</span> no total · {lista.length} exibindo</>
    : abaVista === 'recentes' ? !erroRecentes && <>{lista.length} {lista.length === 1 ? 'licitação aberta' : 'licitações abertas'} por você, da mais recente para a mais antiga</>
    : <><span className="acn-num">{licitacoes.length}</span> no total</>}</span>;
  const barra = (
    <div className="acn-pcp-topo acn-licv-topo" data-aberta={(naLista && escolhida) || (naAbaDosContratos && visaoDosContratos === 'lista' && contratoEscolhido) ? '' : undefined}>
      <BarraVn direita={<>
        {naAbaDosContratos && <VisaoVn ativo={visaoDosContratos} onChange={v => { lembrarVisao(v, CHAVE_DOS_CONTRATOS); setVisaoDosContratos(v); }} rotulo="Forma de ver as atas e os contratos" itens={VISOES_DOS_CONTRATOS} />}
        {naTelaDeListas && <VisaoVn ativo={visaoAgora} onChange={trocarVisao} rotulo="Forma de ver as licitações" itens={modoRecentes ? VISOES_DAS_RECENTES : VISOES_DE_PROCESSOS} />}
        {isAnalista && <Botao variante="primario" icone={mdiPlus} onClick={() => setModalNova(true)}>Nova licitação</Botao>}
      </>}>
        {abaVista === 'processos' && <>
          <BuscaVn valor={busca} onChange={setBusca} dica="Projeto, órgão, portal…" aria-label="Buscar licitação" autoComplete="off" />
          <select className="acn-input" aria-label="Ordenar por" value={sortBy} onChange={e => setSortBy(e.target.value)}>
            {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <select className="acn-input" aria-label="Tipo" value={filtroTipo} onChange={e => setFiltroTipo(e.target.value)}>
            <option value="todos">Todos os tipos</option>
            <option>Direta</option><option>Parceiro</option><option>Adesão a ATA</option>
          </select>
          <Botao icone={mdiFilterVariant} className="acn-licv-mais" variante={ligados ? 'primario' : 'secundario'} aria-expanded={maisFiltros} onClick={() => setMaisFiltros(v => !v)}>Mais filtros{ligados ? ` (${ligados})` : ''}</Botao>
          {(filtroTipo !== 'Direta' || ligados > 0 || busca) && (
            <Botao variante="discreto" icone={mdiClose} title="Volta ao tipo Direta e desliga a busca e os outros filtros; a situação fica"
              onClick={() => { setFiltroTipo('Direta'); setFiltroTemp(''); setFiltroAnaliseSetor('todas'); setFiltroMarkup(''); setFiltroPeriodoDe(''); setFiltroPeriodoAte(''); setAgrupamentoPeriodo(''); setBusca(''); }}>
              Limpar filtros
            </Botao>
          )}
        </>}
        {contagem}
        {abaVista === 'processos' && <Chips rotulo="Status" className="acn-licv-status" ativo={filtroStatus} onChange={setFiltroStatus}
          itens={[{ id:'todas', rotulo:'Todas', contagem: licitacoes.length }, ...STATUS_LIST.map(st => ({ id: st, rotulo: st, contagem: conts[st] || 0 }))]} />}
        {/* escondido, e não tirado: o que está ligado continua valendo e o número no botão diz quantos são */}
        {abaVista === 'processos' && <div className="acn-licv-filtros" role="group" aria-label="Mais filtros da lista de licitações" hidden={!maisFiltros}>
          {/* temperatura das propostas: clicar no botão ligado desliga */}
          <Chips rotulo="Temperatura das propostas" ativo={filtroTemp} onChange={v => setFiltroTemp(filtroTemp === v ? '' : v)}
            itens={TEMPERATURAS.map(t => ({ id: t.v, rotulo: `${t.emoji} ${t.label}`, contagem: contTemp[t.v] }))} />
          <CampoRotulado rotulo="Markup">{id => (
            <select id={id} className="acn-input" value={filtroMarkup} onChange={e => setFiltroMarkup(e.target.value)}>
              <option value="">Todas as faixas</option>
              {OPCOES_FAIXA_MARKUP.filter(f => f.id !== 'sem_regua').map(f => {
                const n = qtdPorFaixaMarkup(f.id);
                return (n > 0 || filtroMarkup === f.id) ? <option key={f.id} value={f.id}>{f.label} ({n})</option> : null;
              })}
            </select>
          )}</CampoRotulado>
          <CampoRotulado rotulo="Análise">{id => (
            <select id={id} className="acn-input" value={filtroAnaliseSetor} onChange={e => setFiltroAnaliseSetor(e.target.value)}>
              <option value="todas">Todas</option>
              <option value="Orcamento">Orçamentária</option>
              <option value="Telecom">Telecom</option>
              <option value="Engenharia">Engenharia</option>
              <option value="Comercial">Comercial</option>
            </select>
          )}</CampoRotulado>
          <CampoRotulado rotulo="Disputa de">{id => (
            <input id={id} className="acn-input" type="date" value={filtroPeriodoDe} onChange={e => setFiltroPeriodoDe(e.target.value)} />
          )}</CampoRotulado>
          <CampoRotulado rotulo="Até">{id => (
            <input id={id} className="acn-input" type="date" value={filtroPeriodoAte} onChange={e => setFiltroPeriodoAte(e.target.value)} />
          )}</CampoRotulado>
          <CampoRotulado rotulo="Agrupar por período">{id => (
            <select id={id} className="acn-input" value={agrupamentoPeriodo} onChange={e => setAgrupamentoPeriodo(e.target.value as typeof agrupamentoPeriodo)}>
              <option value="">Não agrupar</option>
              <option value="semana">Semana</option>
              <option value="mes">Mês</option>
              <option value="bimestre">Bimestre</option>
              <option value="trimestre">Trimestre</option>
              <option value="semestre">Semestre</option>
            </select>
          )}</CampoRotulado>
        </div>}
      </BarraVn>
    </div>
  );
  const faixas = (
    <div className="acn-pcp-faixas acn-licv-faixas">
      {erroLista && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={fetchLicit}>Tentar de novo</Botao>}>Não foi possível ler as licitações ({erroLista}). Isso não quer dizer que não haja licitação{licitacoes.length ? '; a lista abaixo é a da última leitura que deu certo' : ''}.</Faixa>
      )}
      {modoRecentes && erroRecentes && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={carregarRecentesLicit}>Tentar de novo</Botao>}>Não foi possível ler as últimas visualizadas ({erroRecentes}). Isso não quer dizer que você não tenha aberto nenhuma.</Faixa>
      )}
      <FaixaDoMarkup erro={erroMarkup} temSelos={Object.keys(markupPorLicit).length > 0} onTentar={recarregarMarkup} />
    </div>
  );
  // o que se vê no lugar das linhas; a releitura não apaga a lista que já está na tela
  const vazio = lista.length ? null
    : loading || (modoRecentes && recentesLicitLoading) ? <div className="acn-empty">Carregando...</div>
    : erroLista || (modoRecentes && erroRecentes) ? null
    : <div className="acn-empty">{modoRecentes ? 'Nenhuma licitação visualizada ainda.'
      : busca.trim() ? `Nenhuma licitação encontrada para "${busca.trim()}" com os filtros de agora.`
      : filtroStatus !== 'todas' ? `Nenhuma licitação com status "${filtroStatus}".` : 'Nenhuma licitação cadastrada.'}</div>;
  const comStatus = modoRecentes || filtroStatus === 'todas';
  const gruposDaLista: GrupoVn[] | undefined = gruposPeriodo?.map(g => ({ id: g.label, rotulo: g.label }));
  const grupoDaLicitacao = new Map((gruposPeriodo ?? []).flatMap(g => g.itens.map(l => [l.id, g.label] as const)));

  return (
    <>
      <UndoToast onRestaurado={fetchLicit} />
      <TelaVn className="acn-licv" rola={!naLista && !(naAbaDosContratos && visaoDosContratos === 'lista')} abas={
        // o clique na aba que já está ativa não chega ao onChange; com a página de uma ata aberta ele volta à lista
        <div className="acn-vn-marca" onClick={e => { if (contratoAberto && (e.target as HTMLElement).closest('[role=tab][aria-selected=true]')) trocarAba('contratos_atas'); }}><AbasVn ativa={abaVista} onChange={trocarAba} itens={[
          { id: 'processos', rotulo: 'Processos' },
          { id: 'contratos_atas', rotulo: 'Contratos e Atas', contagem: vencendoInstr || undefined, titulo: vencendoInstr ? `${vencendoInstr} ata(s) ou contrato(s) vencido(s) ou vencendo em até 30 dias` : undefined },
          { id: 'relatorio', rotulo: 'Relatório' },
          { id: 'recentes', rotulo: 'Últimas visualizadas' },
        ]} /></div>} barra={<>{barra}{faixas}</>}>

      {contratoAberto || aba === 'contratos_atas' ? (
        <TelaSobDemanda chave={contratoAberto?.id || 'aba'}>
          {contratoAberto ? (
            <ContratoPagina
              key={contratoAberto.id}
              instrumento={contratoAberto}
              licitacao={licitacoes.find(l => l.id === contratoAberto.licitacao_id) || null}
              verValores={verValores}
              erroValores={erroValoresInstr}
              aoVoltar={() => setContratoAberto(null)} podeEditar={isAnalista} aoRelerInstrumento={relerInstrumentoAberto}
              aoEditar={() => setFormInstrumento({ licitacao: licitacoes.find(l => l.id === contratoAberto.licitacao_id) || null!, instrumento: contratoAberto })}
              aoCadastrarOutro={() => { const l = licitacoes.find(x => x.id === contratoAberto.licitacao_id); if (l) setFormInstrumento({ licitacao: l }); }}
              aoAbrirLicitacao={() => { const l = licitacoes.find(x => x.id === contratoAberto.licitacao_id); if (l) void abrirLicitacao(l); }}
            />
          ) : (
            <ContratosAtasTab
              instrumentos={instrumentos} carregando={carregandoInstr} erro={erroInstr} erroValores={erroValoresInstr} recarregar={recarregarInstr}
              licitacoes={licitacoes} carregandoLicitacoes={loading} erroLicitacoes={erroLista}
              verValores={verValores} podeCadastrar={isAnalista}
              aoAbrirInstrumento={abrirInstrumento}
              aoCadastrar={(l: Licitacao) => setFormInstrumento({ licitacao: l })}
              aoAbrirLicitacao={(l: Licitacao) => void abrirLicitacao(l)}
              visao={visaoDosContratos} escolhido={contratoEscolhido} onEscolher={setContratoEscolhido}
            />
          )}
        </TelaSobDemanda>
      ) : vistaRelatorio ? (
        <RelatorioStatus licitacoes={licitacoes} loading={loading && !licitacoes.length} onOpenLicit={abrirLicitacao} markupPorLicit={markupPorLicit} verValores={verValores} />
      ) : naLista ? (
        <ListaDetalhe<Licitacao> itens={lista} chave={l => l.id} escolhido={escolhida} onEscolher={setEscolhida} rotulo="lista de licitações" aviso={vazio ?? undefined}
          grupos={gruposDaLista} grupoDe={gruposDaLista && (l => grupoDaLicitacao.get(l.id) ?? '')} avisoFora={loading || erroLista ? null : undefined}
          linha={l => <LinhaDaLicitacao l={l} naoLida={licitacoesNaoLidas.has(String(l.id))} markup={markupPorLicit[l.id]} comStatus={comStatus} />}
          semEscolha={modoRecentes ? 'Escolha uma licitação da lista para ver os dados.' : <div className="acn-licv-inicio"><p>Escolha uma licitação da lista para ver os dados.</p>{numeros}</div>}
          // a licitação de agora, mesmo que o filtro a esconda: a que acabou de mudar de situação não pode aparecer com a antiga
          detalhe={l0 => { const l = licitacoes.find(x => x.id === l0.id) ?? l0; return (
            <DetalheDaLicitacao l={l} naoLida={licitacoesNaoLidas.has(String(l.id))} markup={markupPorLicit[l.id]} analises={analisesPendentesPorLicit[l.id] ?? []} verValores={verValores}
              instrumentos={instrumentosDaLicitacao(instrumentos, l.id)} erroInstrumentos={erroInstr} aoAbrir={() => void abrirLicitacao(l)} aoAbrirInstrumento={abrirInstrumento} />
          ); }} />
      ) : visaoAgora === 'numeros' ? numeros : (
        <>
          {aba === 'processos' && numeros}
          {vazio ?? (gruposPeriodo ? gruposPeriodo.map((g, i) => (
            <section key={i} className="acn-licv-grupo">
              <h3><span>{g.label}</span><em>{g.itens.length}</em></h3>
              <TabelaDeLicitacoes licitacoes={g.itens} naoLidas={licitacoesNaoLidas} markup={markupPorLicit} aoAbrir={abrirLicitacao} rotulo={g.label} />
            </section>
          )) : <TabelaDeLicitacoes licitacoes={lista} naoLidas={licitacoesNaoLidas} markup={markupPorLicit} aoAbrir={abrirLicitacao} rotulo="Licitações" />)}
        </>
      )}
      </TelaVn>

      {/* MODAIS */}
      {modalNova && (
        <ModalNova currentUser={currentUser} onClose={() => setModalNova(false)} onSaved={fetchLicit} />
      )}
      {formInstrumento && (
        <TelaSobDemanda>
          <FormularioInstrumento licitacao={formInstrumento.licitacao} instrumento={formInstrumento.instrumento || null} verValores={verValores}
            aoSalvar={aoGravarInstrumento} aoFechar={() => setFormInstrumento(null)} />
        </TelaSobDemanda>
      )}
      {selected && (
        <LicitacaoModal
          key={selected.id}
          instrumentos={instrumentosDaLicitacao(instrumentos, selected.id)}
          instrumentosLidos={!carregandoInstr && !erroInstr}
          verValores={verValores}
          aoCadastrarInstrumento={() => setFormInstrumento({ licitacao: selected })}
          aoAbrirInstrumento={abrirInstrumento}   // 26/11/2026 (Fase 3): a janela guarda a licitação que recebeu ao abrir; trocar de licitação pelo endereço sem desmontá-la mostraria os dados da anterior
          licit={selected}
          fecharRef={fecharLicitacaoRef}
          currentUser={currentUser}
          onClose={() => setSelected(null)}
          onExcluir={() => excluirLicitacao(selected)}
          onRefresh={() => atualizarUma(selected.id)}
        />
      )}
    </>
  );
}
