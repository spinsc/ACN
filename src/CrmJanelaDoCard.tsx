// A janela do card do CRM, na tela (Onda 8.1 do PLANO_COMERCIAL.md, 26/12/2026). Saiu do CrmTab.tsx sem mudar o comportamento: não é um componente, é o mesmo bloco, chamado pelo CrmTab a cada desenho
// (por isso nada é remontado: o editor de nota não perde o que está digitado). O estado e as leituras continuam no CrmTab; aqui ficam a tela e as gravações que só ela usa.
// Coisa nova da janela entra aqui; o que ela precisar do CrmTab chega pelo ContextoDaJanelaDoCard.
import React from 'react';
import { perfilComPoderes, podeAlterarNumeroOplPv, podeEditarAtualizacao } from './utils/permissoes';
import { bancoCrm as supabase } from './banco';
import { CotacoesCrmPanel } from './CotacoesTab';
import { estilosSplit, SeletorModoSplit } from './ModoSplit';
import { mdiNoteTextOutline, mdiCashMultiple, mdiCurrencyUsd, mdiFolderOpenOutline, mdiToolboxOutline, mdiInformationOutline, mdiMicroscope, mdiPinOutline, mdiFormatBold, mdiFormatItalic, mdiLinkVariant, mdiImageOutline, mdiContentSaveOutline, mdiWrenchOutline, mdiLink, mdiMinus, mdiClose, mdiLockOutline, mdiPencilOutline, mdiPhoneOutline, mdiCalendarOutline, mdiClockOutline, mdiPaperclip, mdiAccountOutline, mdiPlus } from '@mdi/js';
import { mostrarAviso, confirmar, pedirTexto } from './Feedback';
import { explicarErroDoBanco } from './ErroDoBanco';
import MencaoTextarea, { salvarMencoes } from './MencaoTextarea';
import { logChange } from './AuditSystem';
import { contentTypeUpload } from './FormatosArquivo';
import { enviarArquivoPrivado } from './ArquivoPrivado';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { limparParaGravar, enviarImagemDeTexto } from './ImagensDeTexto';
import { isPerdido, isDesistencia, isGanho } from './PortasDoFunil';
import { conferirContatoDoCard, mensagemContatoDoCard } from './ContatoObrigatorio';
import { arrumarMotivo, erroDaSaida } from './MotivosDePerda';
import type { Database } from './banco/tipos.crm';
import { numeroOuNulo } from './LerValor';
import { soOQueMudou } from './SoOQueMudou';
import { Faixa, Botao, Chips, Abas } from './Interface';
import Icone from './Icone';
import { baseOplDe } from './BaseDoLote';
import { copiarLinkDoRegistroComAviso } from './RegistroNoEndereco';
import { ViagensLigadas } from './ViagemVinculos';
import { CampoMoeda } from './CampoMoeda';
import { TIPOS_NEGOCIO_CRM } from './MarkupTermometro';
import CrmAnexosWidget from './CrmAnexosWidget';
import CamposDoMotivo from './CamposDoMotivo';
import { ClienteAutocomplete } from './ClienteUtils';
import { ColaboradorSelect } from './ColaboradorSelect';
import { DEPTOS } from './RhDepartamentos';
import { CampoTelefone } from './CampoTelefone';
import { ParticipantesPicker, participantesDe } from './Participantes';
import FormacaoPrecosTab from './FormacaoPrecosTab';
import { AnaliseStatusPanel } from './AnaliseWidget';
import { GrupoDeArquivos, LinkDeArquivo } from './ArquivoPrivadoTela';
import Linkify from './Linkify';
import { EdicaoDeAtualizacao, MarcaAtualizacaoEditada } from './AtualizacaoEditavel';
import { DentroDaAba, FormularioPorGravar, JanelaPorGravar, PorGravar, mesmoTextoRico, podeSairSemGravar, temTextoRico } from './PorGravar';
import type { Dispatch, RefObject, SetStateAction } from 'react';
import type { UsuarioLogado } from './UsuarioLogado';
import type { CardCrm, Opl, EstagioCrm, FormDoCard, HistoricoCrm, DocumentoDeLicitacao, CampoDeTexto, Temperatura } from './CrmTipos';
import type { ModoSplit } from './ModoSplit';

// ─────────────────────────────────────────────────────────────────────────────
// PAINEL COTAÇÕES DENTRO DO CARD CRM
// Wrapper local que carrega config de visibilidade e delega ao CotacoesCrmPanel
// ─────────────────────────────────────────────────────────────────────────────
function CotacoesCrmPanelCrm({ oportunidadeId, currentUser }: { oportunidadeId?: string; currentUser: UsuarioLogado }) {
  const [cfg, setCfg] = React.useState({ verCustos: false, verFornec: false, verMarkup: false });
  const isAdmin = ['Admin','Gerente','Gerente Comercial'].includes(perfilComPoderes(currentUser));

  React.useEffect(() => {
    supabase.from('configuracoes_sistema')
      .select('chave,valor')
      .in('chave', ['cotacoes_ver_custos_margens','cotacoes_ver_fornecedores','cotacoes_ver_markup'])
      .then(({ data }) => {
        if (data) {
          const m = Object.fromEntries(data.map(r => [r.chave, r.valor === 'true']));
          setCfg({
            verCustos: m['cotacoes_ver_custos_margens'] || false,
            verFornec: m['cotacoes_ver_fornecedores']   || false,
            verMarkup: m['cotacoes_ver_markup']         || false,
          });
        } else {
          setCfg({ verCustos: false, verFornec: false, verMarkup: false });
        }
      });
  }, [isAdmin]);

  return (
    <CotacoesCrmPanel
      oportunidadeId={oportunidadeId}
      currentUser={currentUser}
      verCustos={cfg.verCustos}
      verFornec={cfg.verFornec}
      verMarkup={cfg.verMarkup}
    />
  );
}

type Estado<V> = Dispatch<SetStateAction<V>>;

/** O que a janela precisa do CrmTab. */
export type ContextoDaJanelaDoCard = {
  currentUser: UsuarioLogado;
  formOpFromOp: (op: Partial<CardCrm> | null | undefined) => FormDoCard;
  abrirAndamentoHist: HistoricoCrm[];
  abrirContainerRef: RefObject<HTMLDivElement | null>;
  abrirDocs: DocumentoDeLicitacao[];
  abrirDragStartW: RefObject<number>;
  abrirDragStartX: RefObject<number>;
  abrirEstreita: boolean;
  abrirIsDragging: boolean;
  abrirLeftWidth: number;
  abrirModoSplit: ModoSplit;
  abrirNotaImgRef: RefObject<HTMLInputElement | null>;
  abrirMinimized: boolean;
  abrirNotaRef: RefObject<HTMLDivElement | null>;
  /** a nota como está gravada; nula enquanto a leitura não chega */
  abrirNotaSalvaRef: RefObject<string | null>;
  abrirNotaSalvando: boolean;
  abrirNovoText: string;
  abrirSalvandoDoc: '' | 'andamento' | 'doc';
  abrirTabDir: string;
  abrirUploadDesc: string;
  abrirUploadFile: File | null;
  abrirUploadRef: RefObject<HTMLInputElement | null>;
  anotarMovimento: (cardId: string) => Promise<void>;
  avisarParticipantesDoCard: (idCard: string, anterior: FormDoCard | Partial<CardCrm> | null, atual: FormDoCard, titulo: string | null | undefined) => Promise<void>;
  camposNaoLidos: Set<string>;
  carregarNotaLivre: (op: CardCrm, tab: string) => Promise<void>;
  editandoAndId: string | null;
  editandoAndTexto: string;
  erroAbrir: string;
  erroNota: string;
  estagiosFunil: EstagioCrm[];
  fecharModalAbrir: () => void;
  /** o ✕ e o Fechar: pergunta antes se houver algo por salvar */
  pedirParaFechar: () => void;
  fetchAbrirTabContent: (op: CardCrm, tab: string) => Promise<void>;
  formacaoMontadaId: string | null;
  formOp: FormDoCard;
  getEst: (id: string | null | undefined) => EstagioCrm | undefined;
  inteiroOuNull: (v: unknown) => number | null;
  lancarOpDoCard: (card: CardCrm) => Promise<void>;
  limpar: <V>(v: V) => V | null;
  load: (silent?: boolean) => Promise<void>;
  modalAbrir: CardCrm;
  naoLidos: { metadata?: { ref_id?: unknown } | null }[];
  oplsDoCard: Opl[];
  ops: CardCrm[];
  passarPelasPortas: (op: CardCrm, estagioDestId: string, empresaEscolhida?: 'ACN' | 'DETECH') => Promise<void>;
  salvando: boolean;
  salvarEdicaoAndCrm: () => Promise<void | undefined>;
  setAbrirIsDragging: Estado<boolean>;
  setAbrirMinimized: Estado<boolean>;
  setAbrirModoSplit: (m: ModoSplit) => void;
  setAbrirNotaSalvando: Estado<boolean>;
  setAbrirNovoText: Estado<string>;
  setAbrirSalvandoDoc: Estado<'' | 'andamento' | 'doc'>;
  setAbrirTabDir: Estado<string>;
  setAbrirUploadDesc: Estado<string>;
  setAbrirUploadFile: Estado<File | null>;
  setEditandoAndId: Estado<string | null>;
  setEditandoAndTexto: Estado<string>;
  setFormOp: Estado<FormDoCard>;
  setModalAbrir: Estado<CardCrm | null>;
  setModalEditarTemp: Estado<CardCrm | null>;
  setModalSolicitarAnalise: Estado<CardCrm | null>;
  setOplDoCardAberta: Estado<Opl | null>;
  setOps: Estado<CardCrm[]>;
  setSalvando: Estado<boolean>;
  setTempEditSel: Estado<Temperatura>;
  umaVez: <A extends unknown[], R>(chave: string, fn: (...a: A) => Promise<R>) => (...args: A) => Promise<R | undefined>;
};

const DADOS_DO_CARD = 'Dados do card';

export function montarJanelaDoCard(contexto: ContextoDaJanelaDoCard) {
  const {
    currentUser, formOpFromOp, abrirAndamentoHist, abrirContainerRef, abrirDocs, abrirDragStartW, abrirDragStartX, abrirEstreita, abrirIsDragging, abrirLeftWidth,
    abrirModoSplit, abrirMinimized, abrirNotaImgRef, abrirNotaRef, abrirNotaSalvaRef, abrirNotaSalvando, abrirNovoText, abrirSalvandoDoc, abrirTabDir, abrirUploadDesc, abrirUploadFile, abrirUploadRef,
    anotarMovimento, avisarParticipantesDoCard, camposNaoLidos, carregarNotaLivre, editandoAndId, editandoAndTexto, erroAbrir, erroNota, estagiosFunil, fecharModalAbrir,
    fetchAbrirTabContent, formacaoMontadaId, formOp, getEst, inteiroOuNull, lancarOpDoCard, limpar, load, modalAbrir, naoLidos, oplsDoCard, ops, passarPelasPortas, pedirParaFechar,
    salvando, salvarEdicaoAndCrm, setAbrirIsDragging, setAbrirMinimized, setAbrirModoSplit, setAbrirNotaSalvando, setAbrirNovoText, setAbrirSalvandoDoc, setAbrirTabDir,
    setAbrirUploadDesc, setAbrirUploadFile, setEditandoAndId, setEditandoAndTexto, setFormOp, setModalAbrir, setModalEditarTemp, setModalSolicitarAnalise,
    setOplDoCardAberta, setOps, setSalvando, setTempEditSel, umaVez,
  } = contexto;
  const abrirEstSplit = estilosSplit(abrirModoSplit, abrirLeftWidth, 280);
  // Um item de lista (comentário, documento) é "não lido" se existe uma linha em
  // audit_log com metadata.ref_id apontando pro id dele — ver salvarAbrirAndamento/
  // salvarAbrirDoc, que gravam esse vínculo no momento de salvar.
  const itemNaoLido = (itemId: string) => naoLidos.some((n) => n.metadata?.ref_id === itemId);
  // Caixa de destaque sutil em volta do campo inteiro (rótulo + input) quando ele
  // mudou e ainda não foi visto por este usuário — sempre com a mesma borda/padding
  // (transparente quando não destacado) pra não pular o layout ao ler.
  const campoDestaque = (field: string): React.CSSProperties => ({
    marginBottom: 7, borderRadius: 5, padding: '4px 6px', margin: '0 -6px 7px -6px',
    background: camposNaoLidos.has(field) ? '#fefce8' : 'transparent',
    border: `1px solid ${camposNaoLidos.has(field) ? '#fde047' : 'transparent'}`,
  });
  // ─────────────────────────────────────────────────────────────────────────
  // ABRIR MODAL — split-screen
  // ─────────────────────────────────────────────────────────────────────────
  // 🟡 sutil no rótulo da aba quando ela tem alteração/adição ainda não vista
  // (mesmo marcador usado nos campos do formulário e no card do quadro) — a
  // aba "auditoria" abaixo só existe pra quem quiser ver o histórico completo,
  // não é o mecanismo principal de aviso.
  // 12e41 (08/10/2026): o rótulo é só o nome; o ícone e o pontinho de "não visto" são desenhados pela barra de abas (antes o 🟡 ia dentro do texto)
  const TABS_CRM = [
    { key:'andamento',    label:'Andamento', icone: mdiNoteTextOutline, naoLida: camposNaoLidos.has('andamento') },
    { key:'cotacoes',     label:'Cotações', icone: mdiCashMultiple, naoLida: false },
    { key:'formacao_precos', label:'Formação de Preços', icone: mdiCurrencyUsd, naoLida: false },
    { key:'processo',     label:'Arquivos', icone: mdiFolderOpenOutline, naoLida: camposNaoLidos.has('processo') },
    { key:'custos',       label:'Custos e Docs Técnicos', icone: mdiToolboxOutline, naoLida: camposNaoLidos.has('custos') },
    { key:'informacoes',  label:'Informações Importantes', icone: mdiInformationOutline, naoLida: camposNaoLidos.has('informacoes') },
    { key:'analise',      label:'Análise', icone: mdiMicroscope, naoLida: false },
  ] as const;
  const salvarAbrirAndamento = umaVez('abrir-andamento', async () => {
    if (!abrirNovoText.trim() || !modalAbrir) return;
    setAbrirSalvandoDoc('andamento');
    try {
      const agora = new Date().toISOString();
      const { data: novoAndamento, error } = await supabase.from('crm_historico').insert([{
        oportunidade_id: modalAbrir.id,
        tipo: 'observacao',
        texto: abrirNovoText,
        usuario_nome: currentUser?.nome,
        criado_em: agora,
      }]).select('id').single();
      // 7.62: o erro era ignorado — as @menções e o histórico de alterações saíam como se o andamento existisse
      if (error) { mostrarAviso(`Não foi possível registrar o andamento\n${explicarErroDoBanco(error)}`, 'erro'); return; }
      await salvarMencoes({
        texto: abrirNovoText,
        mencionanteId: String(currentUser?.id || ''),
        mencionanteNome: currentUser?.nome || 'Sistema',
        contexto: 'crm',
        contextoId: String(modalAbrir.id),
        contextoDescricao: `CRM: ${modalAbrir.titulo || '—'}`,
        campo: 'andamento_crm',
        abaDestino: 'crm',
      });
      logChange({ module: 'crm', entityType: 'crm_oportunidades', entityId: modalAbrir.id, changeType: 'UPDATE',
        oldRow: { andamento: null }, newRow: { andamento: abrirNovoText.slice(0, 120) }, user: currentUser,
        metadata: { ref_id: novoAndamento?.id } });
      setAbrirNovoText(t => (t.startsWith(abrirNovoText) ? t.slice(abrirNovoText.length).trimStart() : t));   // só sai o que foi registrado: o que se escreveu enquanto gravava fica
      await anotarMovimento(modalAbrir.id);
      await fetchAbrirTabContent(modalAbrir, 'andamento');
    } finally {
      setAbrirSalvandoDoc('');
    }
  });
  const salvarAbrirDoc = umaVez('abrir-doc', async () => {
    if (!modalAbrir || (!abrirUploadFile && !abrirUploadDesc.trim())) return;
    setAbrirSalvandoDoc('doc');
    try {
      const agora = new Date().toISOString();
      let url = '';
      let nome = '';
      if (abrirUploadFile) {
        const ext = abrirUploadFile.name.split('.').pop();
        const path = `crm-docs/${modalAbrir.id}/${abrirTabDir}/${Date.now()}.${ext}`;
        // Office/planilhas sobem como octet-stream — ver FormatosArquivo.ts
        const ct = contentTypeUpload(abrirUploadFile);
        // bucket privado (plano do bucket privado, B4, 26/11/2026): o banco guarda "privado:<caminho>"
        const { valor: valorPriv, erro: upErr } = await enviarArquivoPrivado(path, abrirUploadFile, ct);
        if (upErr || !valorPriv) {
          alert(`Falha ao enviar "${abrirUploadFile.name}": ${explicarErroDeEnvio(upErr, abrirUploadFile)}`);
          return;
        }
        url = valorPriv;
        nome = abrirUploadFile.name;
      }
      const { data: novoDoc, error: errDoc } = await supabase.from('licitacao_documentos').insert([{
        licitacao_id: modalAbrir.id,
        categoria: abrirTabDir,
        nome: nome || abrirUploadDesc,
        url: url || null,
        conteudo: abrirUploadDesc || null,
        criado_por: currentUser?.email,
        criado_por_nome: currentUser?.nome,
        criado_em: agora,
      }]).select('id').single();
      // 7.62: o erro era ignorado — o histórico de alterações dizia que o documento existia e o campo era limpo, perdendo a legenda digitada
      if (errDoc) { mostrarAviso(`Não foi possível registrar o documento\n${explicarErroDoBanco(errDoc)}`, 'erro'); return; }
      logChange({ module: 'crm', entityType: 'crm_oportunidades', entityId: modalAbrir.id, changeType: 'UPDATE',
        oldRow: { [abrirTabDir]: null }, newRow: { [abrirTabDir]: nome || abrirUploadDesc.slice(0, 80) }, user: currentUser,
        formatters: { [abrirTabDir]: (v: string) => v ? `📎 ${v}` : '—' }, metadata: { ref_id: novoDoc?.id } });
      // só sai o que foi enviado: a legenda e o arquivo do próximo, escolhidos enquanto este subia, ficam
      setAbrirUploadFile(f => (f === abrirUploadFile ? null : f));
      setAbrirUploadDesc(d => (d === abrirUploadDesc ? '' : d));
      if (abrirUploadRef.current && (!abrirUploadFile || abrirUploadRef.current.files?.[0] === abrirUploadFile)) abrirUploadRef.current.value = '';
      await fetchAbrirTabContent(modalAbrir!, abrirTabDir);
    } finally {
      setAbrirSalvandoDoc('');
    }
  });
  const excluirAbrirDoc = async (id: string, tabela: string, label?: string) => {
    // Mensagem específica (mostra o que vai ser apagado) reduz o risco de
    // confirmar sem perceber — achado real: usuário apagou uma análise sem
    // notar, porque "Excluir este registro?" genérico não dizia qual era.
    const msg = label ? `Excluir "${label}"?` : 'Excluir este registro?';
    if (!await confirmar(msg)) return;
    await umaVez('excluir-' + id, async () => {
      const { data: apagados, error } = await supabase.from(tabela as 'crm_historico' | 'licitacao_documentos').delete().eq('id', id).select('id');   // as duas tabelas que a tela apaga
      // 7.62: o erro era ignorado — a lista era relida e o registro continuava lá, sem dizer por quê
      if (error || !apagados?.length) { mostrarAviso(`Não foi possível excluir\n${error ? explicarErroDoBanco(error) : 'o registro não foi excluído (sem permissão, ou já tinha saído)'}`, 'erro'); return; }
      await fetchAbrirTabContent(modalAbrir!, abrirTabDir);
    })();
  };
  // Antes: apagava a nota e depois gravava a nova — se a gravação falhasse, a nota que existia estava perdida; e os erros eram ignorados.
  // Agora: grava a nova primeiro, só então apaga a(s) anterior(es).
  const salvarNotaLivre = umaVez('nota-livre', async () => {
    if (!modalAbrir || !abrirNotaRef.current) return;
    if (!erroNota && abrirNotaSalvaRef.current === null) { mostrarAviso('Não dá para salvar a nota ainda\nA nota que já existe está sendo lida. Tente de novo em um instante; o que você escreveu fica.', 'atencao'); return; }
    if (erroNota) { mostrarAviso('Não dá para salvar a nota\nA nota que já existe não foi lida (' + erroNota + '); salvar agora a substituiria sem você ver. Use "Tentar de novo" acima do editor.', 'erro'); return; }
    setAbrirNotaSalvando(true);
    const editor = abrirNotaRef.current;
    try {
      const html = limparParaGravar(editor.innerHTML);   // B4b: tira o endereço assinado (expira em 1 hora) e deixa só a marca da imagem
      const cat = 'nota__' + abrirTabDir;
      const { data: antigas, error: errLer } = await supabase.from('licitacao_documentos').select('id')
        .eq('licitacao_id', modalAbrir.id).eq('categoria', cat).eq('nome', '__nota_livre__');
      if (errLer) { mostrarAviso(`Não foi possível salvar a nota\n${explicarErroDoBanco(errLer)}`, 'erro'); return; }
      const idsAntigos = (antigas || []).map((r) => r.id);
      const temTexto = !!(html && html.replace(/<br\s*\/?>/gi,'').trim());
      if (temTexto) {
        const { error: errNova } = await supabase.from('licitacao_documentos').insert([{
          licitacao_id: modalAbrir.id, categoria: cat, nome: '__nota_livre__',
          conteudo: html, criado_por: currentUser?.email, criado_por_nome: currentUser?.nome,
          criado_em: new Date().toISOString(),
        }]);
        if (errNova) { mostrarAviso(`A nota NÃO foi salva — a que existia continua como estava\n${explicarErroDoBanco(errNova)}`, 'erro'); return; }
      }
      if (idsAntigos.length) {
        const { error: errDel } = await supabase.from('licitacao_documentos').delete().in('id', idsAntigos);
        if (errDel) mostrarAviso(temTexto ? `A nota foi salva, mas a versão anterior não foi removida\n${explicarErroDoBanco(errDel)}` : `Não foi possível apagar a nota\n${explicarErroDoBanco(errDel)}`, temTexto ? 'atencao' : 'erro');
        if (errDel && !temTexto) return;
      }
      if (abrirNotaRef.current === editor) abrirNotaSalvaRef.current = html;   // trocou de aba enquanto gravava: a nota da tela já é outra
      if (temTexto) {
        logChange({ module: 'crm', entityType: 'crm_oportunidades', entityId: modalAbrir.id, changeType: 'UPDATE',
          oldRow: { [`nota_${abrirTabDir}`]: null }, newRow: { [`nota_${abrirTabDir}`]: 'editada' }, user: currentUser,
          formatters: { [`nota_${abrirTabDir}`]: () => '📝 Área Livre editada' } });
      }
    } finally {
      setAbrirNotaSalvando(false);
    }
  });
  const inserirImagemNota = async (file: File) => {
    if (!modalAbrir) return;
    // 16/10/2026: a falha era ignorada e a nota recebia uma imagem quebrada, sem aviso
    // bucket privado (B4b, 26/11/2026): a imagem vai ao privado e a nota guarda só a marca (ImagensDeTexto.tsx)
    const { html, erro } = await enviarImagemDeTexto(file, `crm-docs/${modalAbrir.id}/nota`, 'display:block;');
    if (erro || !html) { alert('Não foi possível inserir a imagem: ' + erro); return; }
    abrirNotaRef.current?.focus();
    document.execCommand('insertHTML', false, html);
  };
  const inserirLinkNota = async () => {
    const url = await pedirTexto('URL do link (ex: https://...)');
    if (!url) return;
    const sel = window.getSelection()?.toString();
    const label = sel || url;
    abrirNotaRef.current?.focus();
    document.execCommand('insertHTML', false,
      `<a href="${url}" target="_blank" rel="noopener noreferrer" style="color:#0369a1;text-decoration:underline;">${label}</a>`);
  };
  const montarPayload = (formOp: ReturnType<typeof formOpFromOp>): Database['public']['Tables']['crm_oportunidades']['Update'] => ({
    carros_previstos:  inteiroOuNull(formOp.carros_previstos),
    titulo:            formOp.titulo?.trim() || null,
    tipo_licitacao:    formOp.tipo_licitacao  || 'ordinaria',
    numero_edital:     limpar(formOp.numero_edital),
    orgao:             limpar(formOp.orgao),
    data_sessao:       limpar(formOp.data_sessao),
    hora_sessao:       limpar(formOp.hora_sessao) || null,
    sub_status:        formOp.sub_status || 'andamento',
    empresa_vencedora: limpar(formOp.empresa_vencedora) || null,
    data_validade_ata: limpar(formOp.data_validade_ata),
    data_prev_fechamento: limpar(formOp.data_prev_fechamento),
    valor_registrado:  formOp.valor_registrado
      ? numeroOuNulo(formOp.valor_registrado)
      : null,
    cliente_id:        limpar(formOp.cliente_id),
    estagio_id:        limpar(formOp.estagio_id),
    responsavel_id:    limpar(formOp.responsavel_id),
    responsavel_nome:  limpar(formOp.responsavel_nome),
    motivo_perda:      limpar(arrumarMotivo(formOp.motivo_perda)),
    nome_contato:      limpar(formOp.nome_contato),
    contato:           limpar(formOp.contato),
    contato_email:     limpar(formOp.contato_email),
    prox_contato:      limpar(formOp.prox_contato) || null,
    hora_prox_contato: limpar(formOp.hora_prox_contato) || null,
    participantes:     Array.isArray(formOp.participantes) ? formOp.participantes : [],
    faturamento_empresa: formOp.faturamento_empresa || 'ACN',
    // ── quadro Lead (Fase 2) ──
    data_aceite_cliente:     limpar(formOp.data_aceite_cliente),
    cliente_final:           limpar(formOp.cliente_final),
    numero_proposta:         limpar(formOp.numero_proposta),
    veiculo_modelo:          limpar(formOp.veiculo_modelo),
    quantidade:              limpar(formOp.quantidade),
    local_instalacao:        limpar(formOp.local_instalacao),
    data_chegada_veiculo:    limpar(formOp.data_chegada_veiculo),
    prazo_entrega_producao:  limpar(formOp.prazo_entrega_producao),
    prazo_entrega_comercial: limpar(formOp.prazo_entrega_comercial),
    ctrl_ordem_servico:         limpar(formOp.ctrl_ordem_servico),
    ctrl_relatorio_fotografico: limpar(formOp.ctrl_relatorio_fotografico),
    ctrl_nao_conformidades:     limpar(formOp.ctrl_nao_conformidades),
    ctrl_desenhos:              limpar(formOp.ctrl_desenhos),
    ctrl_melhorias:             limpar(formOp.ctrl_melhorias),
    ctrl_pop:                   limpar(formOp.ctrl_pop),
    ctrl_protocolo_viagem:      limpar(formOp.ctrl_protocolo_viagem),
    ctrl_controle:              limpar(formOp.ctrl_controle),
    ctrl_data_entrada:          limpar(formOp.ctrl_data_entrada),
    ctrl_data_saida:            limpar(formOp.ctrl_data_saida),
    ctrl_prazo_garantia:        limpar(formOp.ctrl_prazo_garantia) || '12 MESES',
  });
  const mexeuNoPv = String(formOp.numero_pv || '').trim() !== String(modalAbrir.numero_pv || '').trim();
  const dadosPorSalvar = () => mexeuNoPv || Object.keys(soOQueMudou(montarPayload(formOp), montarPayload(formOpFromOp(modalAbrir)))).length > 0;
  const notaPorSalvar = () => {
    const html = abrirNotaRef.current?.innerHTML;
    if (abrirNotaSalvaRef.current === null) return temTextoRico(html);   // a nota não foi lida, e por isso não se salva: o que se escreveu ali também se perde
    return html !== undefined && !mesmoTextoRico(limparParaGravar(html), abrirNotaSalvaRef.current);
  };
  // a trava vale para a gravação; a releitura e a mudança de etapa vêm depois dela, senão o Salvar do próximo card não respondia enquanto isso
  const salvarAbrirForm = async () => { await (await gravarAbrirForm())?.(); };
  const gravarAbrirForm = umaVez('salvar-abrir-form', async (): Promise<(() => Promise<void>) | undefined> => {
    if (!formOp.titulo?.trim() || !modalAbrir) return;
    // 26/10/2026: contato do cliente obrigatório (nome e telefone ou e-mail). Card que está sendo PERDIDO ou DESISTIDO salva sem contato.
    const estDestino = getEst(formOp.estagio_id);
    if (!isPerdido(estDestino) && !isDesistencia(estDestino)) {
      const contato = conferirContatoDoCard(formOp);
      if (!contato.ok) { alert(mensagemContatoDoCard(contato)); return; }
    }
    // Onda 7.2: num card já perdido, quem MUDA o motivo escolhe na lista (sem mudança salva como está, para o card antigo continuar salvando)
    if (isPerdido(estDestino) && isPerdido(getEst(modalAbrir.estagio_id)) && arrumarMotivo(formOp.motivo_perda) !== arrumarMotivo(modalAbrir.motivo_perda)) {
      const falta = erroDaSaida(arrumarMotivo(formOp.motivo_perda));
      if (falta) { alert(falta); return; }
    }
    if (isGanho(getEst(formOp.estagio_id)) && !formOp.empresa_vencedora) {
      alert('Selecione a empresa vencedora.');
      return;
    }
    // Nº do PV agora é editável direto no painel (antes só era gravado pelo
    // gate "Enviar Proposta" do Kanban) — mesma validação/checagem de
    // duplicidade daquele gate (ver confirmarEnviado).
    // 08/12/2026: o PV só é conferido e gravado quando a pessoa o mudou nesta janela — o banco o preenche sozinho quando a OP nasce (gatilho
    // oples_preencher_pv_do_card), e uma janela aberta antes disso o apagaria (Admin) ou ficaria sem salvar nada (vendedor)
    let numeroPvFinal: string | null = null;
    if (mexeuNoPv && String(formOp.numero_pv || '').trim()) {
      const pv = String(formOp.numero_pv).replace(/\D/g, '').slice(0, 4);
      if (!/^\d{4}$/.test(pv)) {
        alert('Nº do PV precisa ter 4 dígitos.');
        return;
      }
      const { data: dupPv, error: errDupPv } = await supabase.from('crm_oportunidades').select('id')
        .eq('numero_pv', pv).neq('id', modalAbrir.id).maybeSingle();
      // 7.62: sem conseguir conferir se o PV já existe, não grava às cegas
      if (errDupPv) { mostrarAviso(`Não foi possível conferir se o PV já existe\n${explicarErroDoBanco(errDupPv)}`, 'erro'); return; }
      if (dupPv) {
        alert('Já existe outra oportunidade com esse número de PV.');
        return;
      }
      numeroPvFinal = pv;
    }
    // Alterar (ou apagar) um PV já preenchido: só Admin e gerentes. A 1ª
    // atribuição continua livre. Confere o valor do BANCO — o da tela pode
    // estar desatualizado (outra pessoa pode ter atribuído o PV nesse meio-tempo).
    if (mexeuNoPv && !podeAlterarNumeroOplPv(currentUser)) {
      const { data: pvBanco, error: errPvBanco } = await supabase.from('crm_oportunidades').select('numero_pv').eq('id', modalAbrir.id).maybeSingle();
      if (errPvBanco) { mostrarAviso(`Não foi possível conferir o PV gravado\n${explicarErroDoBanco(errPvBanco)}`, 'erro'); return; }
      const salvo = String(pvBanco?.numero_pv || '').trim();
      if (salvo && salvo !== (numeroPvFinal || '')) {
        alert(`O PV ${salvo} já foi atribuído a esta oportunidade.\n\nSó administradores e gerentes podem alterar o número do PV.`);
        return;
      }
    }
    // mudar o estágio fecha a janela: o andamento ou a nota que ainda não foi gravada iria junto
    if (formOp.estagio_id && formOp.estagio_id !== modalAbrir.estagio_id && !await podeSairSemGravar({ menos: DADOS_DO_CARD, motivo: 'Salvar com outro estágio fecha esta janela.' })) return;
    setSalvando(true);
    // 23/12/2026: só vai ao banco o que a pessoa mudou nesta janela. Mandar tudo desfazia o que outra pessoa fez no card enquanto ela estava aberta.
    const p = {
      ...soOQueMudou(montarPayload(formOp), montarPayload(formOpFromOp(modalAbrir))),
      ...(mexeuNoPv ? { numero_pv: numeroPvFinal } : {}),
    };
    // 0.4 (PLANO_COMERCIAL): o estágio não é gravado aqui; passa pelas mesmas portas do arrastar (PV e temperatura, motivo, checklist…), depois de salvo o resto
    delete p.estagio_id;
    const estagioPedido = formOp.estagio_id && formOp.estagio_id !== modalAbrir.estagio_id ? String(formOp.estagio_id) : '';
    // OBS: crm_historico já é preenchido automaticamente por trigger (tg_crm_audit_estagio)
    // sempre que estagio_id muda, então nenhum insert manual é necessário aqui.
    const { data: gravadas, error: errSalvar } = await supabase.from('crm_oportunidades').update({ ...p, atualizado_em: new Date().toISOString() }).eq('id', modalAbrir.id).select('id');
    // 7.62: o erro era ignorado — o histórico de alterações registrava a mudança sem o card ter gravado
    if (errSalvar) { setSalvando(false); mostrarAviso(`Não foi possível salvar as alterações\n${explicarErroDoBanco(errSalvar)}`, 'erro'); return; }
    if (!gravadas?.length) { setSalvando(false); mostrarAviso('Não foi possível salvar as alterações\nO card não foi alterado: ele pode ter sido excluído ou você não pode mais alterá-lo.', 'erro'); return; }
    // Auditoria/colaboração (POC — ver AuditSystem.tsx): grava o diff campo a campo.
    logChange({
      module: 'crm', entityType: 'crm_oportunidades', entityId: modalAbrir.id, changeType: 'UPDATE',
      oldRow: modalAbrir, newRow: p, user: currentUser,
      formatters: { estagio_id: (v) => getEst(v)?.nome || '—' },
    });
    // com outro estágio a janela fecha já (a pergunta acima valeu para agora; esperando a releitura, o que se escrevesse sumiria): a etapa muda (ou não) pela porta, por cima do quadro, e a
    // janela reaberta mostra o que ficou gravado
    if (estagioPedido) fecharModalAbrir();
    else setModalAbrir(aberto => aberto ? ({ ...aberto, ...p }) as typeof aberto : aberto);   // o próximo salvar compara com o que acabou de ir
    mostrarAviso('Alterações salvas.', 'ok');
    await avisarParticipantesDoCard(modalAbrir.id, modalAbrir, formOp, formOp.titulo?.trim() || null);
    setSalvando(false);
    return async () => {
      await load(true);
      if (estagioPedido) await passarPelasPortas({ ...modalAbrir, ...p, id: modalAbrir.id } as CardCrm, estagioPedido, (formOp.empresa_vencedora || undefined) as 'ACN'|'DETECH'|undefined);
    };
  });
  // ─────────────────────────────────────────────────────────────────────────
  // TIPO DE NEGÓCIO (Revenda/Venda/Pós-vendas) — pedido do Rafael Nunes (dono
  // da empresa) em 23/09/2026, pra avaliar o markup com a régua certa por tipo
  // (ver MarkupTermometro.tsx). Edição direta no select do card, sem modal —
  // é só uma classificação, não precisa do fluxo de confirmação da temperatura.
  // ─────────────────────────────────────────────────────────────────────────
  const atualizarTipoNegocio = async (op: CardCrm, novoTipo: string | null) => {
    setOps(prev => prev.map(o => o.id === op.id ? { ...o, tipo_negocio: novoTipo } : o)); // otimista
    const { error } = await supabase.from('crm_oportunidades').update({
      tipo_negocio: novoTipo, atualizado_em: new Date().toISOString(),
    }).eq('id', op.id);
    // 7.62: o erro era ignorado — o card mostrava o tipo novo até a próxima leitura trazer o de antes de volta
    if (error) {
      setOps(prev => prev.map(o => o.id === op.id ? { ...o, tipo_negocio: op.tipo_negocio } : o));
      mostrarAviso(`Não foi possível salvar o tipo de negócio\n${explicarErroDoBanco(error)}`, 'erro');
      return;
    }
    if (novoTipo !== op.tipo_negocio) {
      await supabase.from('crm_historico').insert({
        oportunidade_id: op.id, tipo: 'observacao',
        conteudo: `Tipo de negócio alterado para: ${novoTipo || '(não definido)'}`, usuario_nome: currentUser?.nome,
      });
    }
  };
  // ─────────────────────────────────────────────────────────────────────────
  // ÁREA LIVRE (rich text editor reutilizável)
  // ─────────────────────────────────────────────────────────────────────────
  const notaNaoLida = camposNaoLidos.has(`nota_${abrirTabDir}`);
  // a faixa que diz por que a aba do card (andamento/documentos) não carregou — com o botão para tentar de novo
  const faixaErroAbrir = erroAbrir ? (
    <Faixa tom="erro" acao={<Botao pequeno onClick={() => fetchAbrirTabContent(modalAbrir!, abrirTabDir)}>Tentar de novo</Botao>}>Não foi possível ler esta aba ({erroAbrir}). Isso não quer dizer que não haja nada registrado.</Faixa>
  ) : null;
  const NotaLivreEditor = (
    <div className={'acn-crm-nota' + (notaNaoLida ? ' nao-lida' : '')}>
      <DentroDaAba><PorGravar rotulo="Nota da Área Livre" mudou={notaPorSalvar} indo={abrirNotaSalvando} /></DentroDaAba>
      {erroNota && <Faixa tom="erro" acao={<Botao pequeno onClick={() => carregarNotaLivre(modalAbrir!, abrirTabDir)}>Tentar de novo</Botao>}>Não foi possível ler a nota que já existe ({erroNota}). Para não apagá-la sem você ver, o botão "Salvar Nota" fica travado até a leitura dar certo.</Faixa>}
      <div className="acn-crm-nota-barra">
        <span className="acn-crm-nota-tit"><Icone path={mdiPinOutline} size={14} />Área Livre</span>
        <Botao pequeno icone={mdiFormatBold} title="Negrito" aria-label="Negrito" onMouseDown={e=>{ e.preventDefault(); document.execCommand('bold'); }} />
        <Botao pequeno icone={mdiFormatItalic} title="Itálico" aria-label="Itálico" onMouseDown={e=>{ e.preventDefault(); document.execCommand('italic'); }} />
        <Botao pequeno icone={mdiLinkVariant} title="Inserir link" aria-label="Inserir link" onMouseDown={e=>{ e.preventDefault(); inserirLinkNota(); }} />
        <Botao pequeno icone={mdiImageOutline} title="Inserir imagem" aria-label="Inserir imagem" onMouseDown={e=>{ e.preventDefault(); abrirNotaImgRef.current?.click(); }} />
        <input ref={abrirNotaImgRef} type="file" accept="image/*" className="acn-lic-oculto"
          onChange={e => { const f = e.target.files?.[0]; if (f) inserirImagemNota(f); e.target.value=''; }} />
      </div>
      <div
        key={abrirTabDir}
        ref={abrirNotaRef}
        contentEditable
        suppressContentEditableWarning
        className="acn-crm-nota-editor"
        onPaste={e => {
          const items = Array.from(e.clipboardData?.items || []);
          // Se houver HTML no clipboard (ex: tabela colada do Excel/Word), deixa o browser
          // colar normalmente — só intercepta imagem pura (print screen, etc.)
          const hasHtml = items.some(i => i.type === 'text/html');
          const imageItem = items.find(i => i.type.startsWith('image/'));
          if (imageItem && !hasHtml) {
            e.preventDefault();
            const file = imageItem.getAsFile();
            if (file) inserirImagemNota(file);
          }
        }}
      />
      <div className="acn-crm-nota-rodape">
        <Botao variante="primario" pequeno icone={mdiContentSaveOutline} onClick={salvarNotaLivre} disabled={abrirNotaSalvando}>
          {abrirNotaSalvando ? 'Salvando...' : 'Salvar Nota'}
        </Botao>
      </div>
    </div>
  );
  return (
    // minimizada, a janela continua montada e só sai da vista: o que estava digitado nela (nota, análise, formação) volta como estava
    <div key={modalAbrir.id} className={abrirMinimized ? undefined : 'acn-crm-ab-fundo acn-vn'} hidden={abrirMinimized}>
      <JanelaPorGravar tela="crm" tipo="card" id={modalAbrir.id} restaurar={() => setAbrirMinimized(false)} />
      <PorGravar rotulo={DADOS_DO_CARD} mudou={dadosPorSalvar} indo={salvando} />
      <PorGravar rotulo="Nova atualização do andamento" mudou={!!abrirNovoText.trim()} indo={abrirSalvandoDoc === 'andamento'} />
      <FormularioPorGravar rotulo="Edição de uma atualização do andamento" aberto={editandoAndId} valor={editandoAndTexto} />
      <PorGravar rotulo="Texto ou arquivo ainda não adicionado" mudou={!!abrirUploadFile || !!abrirUploadDesc.trim()} indo={abrirSalvandoDoc === 'doc'} />
      <div ref={abrirContainerRef} className="acn-crm-ab-raiz">

        {/* ── ESQUERDO: formulário editável ── */}
        {/* 12e40 (08/10/2026): só a aparência — classes acn-crm-ab-* no lugar do estilo solto, botões do sistema, campos acn-input. Os campos, textos, regras e gravações são os de antes. */}
        <div className="acn-crm-ab-esq" style={abrirEstSplit.esquerda}>
          {/* Header */}
          <div className="acn-crm-ab-cab">
            <div>
              <div className="acn-crm-ab-funil">
                {modalAbrir.funil === 'licitacao' ? 'Licitação no CRM' : 'Venda direta'}
              </div>
              <div className="acn-crm-ab-titulo">{modalAbrir.titulo}</div>
              {modalAbrir.orgao && <div className="acn-fraco">{modalAbrir.orgao}</div>}
              {oplsDoCard.length > 0 && (() => {
                const primeira = oplsDoCard[0];
                const base = baseOplDe(primeira.opl);
                return (
                  <Botao pequeno icone={mdiWrenchOutline} className="acn-crm-ab-ir-op" onClick={() => setOplDoCardAberta(primeira)}
                    title={oplsDoCard.length > 1 ? `Abre a 1ª unidade — no detalhe há o "Resumo do lote" com as ${oplsDoCard.length}` : 'Abrir o detalhe da OP gerada por este PV'}>
                    Ir para a OP {oplsDoCard.length > 1 ? `${base} (${oplsDoCard.length} unidades)` : primeira.opl}
                  </Botao>
                );
              })()}
            </div>
            <div className="acn-crm-ab-acoes">
              <SeletorModoSplit modo={abrirModoSplit} onModo={setAbrirModoSplit} estreita={abrirEstreita} />
              <Botao variante="discreto" pequeno icone={mdiLink} aria-label="Copiar o link deste card" title="Copiar o link deste card para colar numa mensagem ou e-mail" onClick={() => copiarLinkDoRegistroComAviso('crm', 'card', modalAbrir.id, 'do card')} />
              <Botao variante="discreto" pequeno icone={mdiMinus} aria-label="Minimizar" title="Minimizar" onClick={() => setAbrirMinimized(true)} />
              <Botao variante="discreto" pequeno icone={mdiClose} aria-label="Fechar" title="Fechar" onClick={pedirParaFechar} />
            </div>
          </div>

          {/* Formulário (scrollável) */}
          <div className="acn-crm-ab-corpo">

            {/* 04/11/2026: as viagens ligadas a este card (a ligação nasce na tela de Viagens) */}
            <ViagensLigadas tipo="pv" id={modalAbrir.id} />

            {modalAbrir.funil === 'licitacao' && (
              <div className="acn-crm-ab-campo">
                <div className="acn-label">Tipo de Licitação</div>
                <div className="acn-crm-ab-radios">
                  {([['ordinaria','Ordinária'],['ata','Ata de Registro']] as const).map(([t,label]) => (
                    <label key={t} className="acn-crm-ab-radio">
                      <input type="radio" checked={formOp.tipo_licitacao===t} onChange={() => setFormOp((f) => ({...f, tipo_licitacao:t}))} />
                      {label}
                    </label>
                  ))}
                </div>
              </div>
            )}

            {([
              { label:'Título *', key:'titulo', placeholder:'Ex: Pregão SESP 2025/041' },
              ...(modalAbrir.funil==='licitacao' ? [
                { label:'Número do Edital', key:'numero_edital', placeholder:'2025/041' },
                { label:'Órgão', key:'orgao', placeholder:'Secretaria de Segurança Pública' },
                { label:'Data da Sessão', key:'data_sessao', type:'date' },
                ...(formOp.tipo_licitacao==='ata' ? [{ label:'Validade da Ata', key:'data_validade_ata', type:'date' }] : []),
              ] : []),
              { label:'Nº do Orçamento (Proposta)', key:'numero_proposta', placeholder:'Ex: 041/2025' },
              { label:'Valor Estimado (R$)', key:'valor_registrado', placeholder:'Ex: 280000' },
              { label:'Previsão de Fechamento', key:'data_prev_fechamento', type:'date' },
              // a coluna existia (e o salvar já gravava), mas nunca teve campo na tela
              { label:'Prazo de Entrega', key:'prazo_entrega_comercial', type:'date' },
            ] as CampoDeTexto[]).map(({ label, key, placeholder, type }) => (
              <div key={key} className="acn-crm-ab-campo" style={campoDestaque(key)}>
                <div className="acn-label">{label}</div>
                {key === 'valor_registrado'
                  ? <CampoMoeda className="acn-input" value={formOp[key]||''} placeholder={placeholder} onChange={reais => setFormOp((f) => ({...f, [key]: reais}))} />
                  : <input className="acn-input" type={type||'text'} value={formOp[key]||''} placeholder={placeholder}
                      onChange={e => setFormOp((f) => ({...f, [key]: e.target.value}))} />}
              </div>
            ))}

            {/* Nº do PV — nem todo orçamento vira PV, por isso é um campo
                à parte, editável a qualquer momento (não só pelo gate
                "Enviar Proposta" do Kanban, que continua funcionando
                igual como atalho quando o campo está vazio). */}
            {/* PV já preenchido: só Admin e gerentes alteram (o salvar
                confere de novo no banco). Vazio: qualquer um preenche. */}
            {(() => {
              const pvTravado = !!String(modalAbrir?.numero_pv || '').trim() && !podeAlterarNumeroOplPv(currentUser);
              return (
                <div className="acn-crm-ab-campo" style={campoDestaque('numero_pv')}>
                  <div className="acn-label">
                    Nº do PV (4 dígitos){pvTravado && <span className="acn-crm-ab-dica"> · <Icone path={mdiLockOutline} size={11} /> só admin/gerente altera</span>}
                  </div>
                  <input className="acn-input" type="text" value={formOp.numero_pv||''} placeholder="0000" maxLength={4}
                    disabled={pvTravado}
                    title={pvTravado ? 'PV já atribuído. Só administradores e gerentes podem alterar o número.' : undefined}
                    onChange={e => setFormOp((f) => ({...f, numero_pv: e.target.value.replace(/\D/g, '').slice(0, 4)}))} />
                </div>
              );
            })()}

            <div className="acn-crm-ab-campo" style={campoDestaque('estagio_id')}>
              <div className="acn-label">Estágio</div>
              <select className="acn-input" value={formOp.estagio_id||''} onChange={e => setFormOp((f) => ({...f, estagio_id: e.target.value}))}>
                {!modalAbrir.estagio_id && <option value="">— Selecione —</option>}
                {estagiosFunil.map(e => (
                  <option key={e.id} value={e.id}>{e.nome}</option>
                ))}
              </select>
            </div>

            {/* 07/10/2026: o que só existia no "expandir" do card do quadro — tipo de negócio (escolhe a régua de markup), temperatura e os anexos do card */}
            {(() => {
              const opAtual = ops.find((o) => o.id === modalAbrir.id) || modalAbrir;
              return (
                <div className="acn-crm-ab-campo">
                  <div className="acn-label">Tipo de negócio <span className="acn-crm-ab-dica">· escolhe a régua de markup</span></div>
                  <select className="acn-input" value={opAtual.tipo_negocio || ''} onChange={e => atualizarTipoNegocio(opAtual, e.target.value || null)}>
                    <option value="">— não definido —</option>
                    {TIPOS_NEGOCIO_CRM.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                  {modalAbrir.funil === 'venda_direta' && (
                    <div className="acn-crm-ab-linha">
                      <span className="acn-forte">Temperatura:</span>
                      <span>{opAtual.temperatura === 'quente' ? 'Quente' : opAtual.temperatura === 'morno' ? 'Morno' : opAtual.temperatura === 'frio' ? 'Frio' : 'não definida'}</span>
                      <Botao pequeno variante="discreto" icone={mdiPencilOutline} onClick={() => { setModalEditarTemp(opAtual); setTempEditSel((opAtual.temperatura || '') as Temperatura); }}>Mudar</Botao>
                    </div>
                  )}
                  <div><CrmAnexosWidget op={modalAbrir} currentUser={currentUser} /></div>
                </div>
              );
            })()}

            {(getEst(formOp.estagio_id)?.tipo === 'aguardando_empenho' || (formOp.carros_previstos !== '' && formOp.carros_previstos != null)) && (
              <div className="acn-crm-ab-campo" style={campoDestaque('carros_previstos')}>
                <div className="acn-label">Carros previstos <span className="acn-crm-ab-dica">· quantos carros se espera empenhar</span></div>
                <input className="acn-input acn-crm-prev-in" type="text" inputMode="numeric" placeholder="qtd" aria-label="Carros previstos"
                  value={formOp.carros_previstos ?? ''}
                  onChange={e => setFormOp((f) => ({ ...f, carros_previstos: e.target.value.replace(/\D/g, '').slice(0, 5) }))} />
              </div>
            )}

            {isGanho(getEst(formOp.estagio_id)) && (
              <div className="acn-crm-ab-campo" style={campoDestaque('empresa_vencedora')}>
                <div className="acn-label">Empresa Vencedora *</div>
                <Chips ativo={formOp.empresa_vencedora || ''} onChange={emp => setFormOp((f) => ({...f, empresa_vencedora: emp}))} rotulo="Empresa vencedora"
                  itens={[{ id: 'ACN', rotulo: 'ACN' }, { id: 'DETECH', rotulo: 'DETECH' }]} />
              </div>
            )}

            {isPerdido(getEst(formOp.estagio_id)) && (
              <div className="acn-crm-ab-campo" style={campoDestaque('motivo_perda')}>
                <CamposDoMotivo id="crm-motivo-edicao" valor={formOp.motivo_perda||''} onChange={v => setFormOp((f) => ({...f, motivo_perda: v}))} obrigatorio={false} />
              </div>
            )}

            <div className="acn-crm-ab-campo" style={campoDestaque('cliente_id')}>
              <div className="acn-label">Cliente (opcional)</div>
              <ClienteAutocomplete
                value={formOp._cliente_nome || ''}
                onChange={v => setFormOp((f) => ({ ...f, _cliente_nome: v, cliente_id: null }))}
                onSelect={c => setFormOp((f) => ({ ...f, _cliente_nome: c.nome, cliente_id: c.id }))}
                placeholder="Vincular cliente..." />
            </div>

            <div className="acn-crm-ab-campo" style={campoDestaque('responsavel_nome')}>
              <div className="acn-label">Responsável</div>
              <ColaboradorSelect departamentos={DEPTOS.comercial} value={formOp.responsavel_nome||''} onChange={v => setFormOp((f) => ({...f, responsavel_nome: v}))} placeholder="Selecione o operador" />
            </div>

            <div className="acn-crm-ab-contato">
              <div className="acn-crm-ab-contato-tit"><Icone path={mdiPhoneOutline} size={13} /> Contato do cliente *</div>
              <div className="acn-ajuda">Obrigatório: o nome e o telefone ou o e-mail.</div>
              <div className="acn-crm-ab-campo" style={campoDestaque('nome_contato')}>
                <div className="acn-label">Nome *</div>
                <input className="acn-input" placeholder="Nome do contato"
                  value={formOp.nome_contato||''} onChange={e => setFormOp((f) => ({...f, nome_contato: e.target.value}))} />
              </div>
              <div className="acn-crm-ab-grade2">
                <div className="acn-crm-ab-campo" style={campoDestaque('contato')}>
                  <div className="acn-label">Telefone</div>
                  <CampoTelefone valor={formOp.contato||''} placeholder="(99) 99999-9999"
                    onChange={v => setFormOp((f) => ({...f, contato: v}))} />
                </div>
                <div className="acn-crm-ab-campo" style={campoDestaque('contato_email')}>
                  <div className="acn-label">E-mail</div>
                  <input className="acn-input" placeholder="email@exemplo.com"
                    value={formOp.contato_email||''} onChange={e => setFormOp((f) => ({...f, contato_email: e.target.value}))} />
                </div>
              </div>
              <div className="acn-crm-ab-grade2">
                <div className="acn-crm-ab-campo" style={campoDestaque('prox_contato')}>
                  <div className="acn-label acn-crm-ab-rot-icone"><Icone path={mdiCalendarOutline} size={12} /> Próximo Contato</div>
                  <input type="date" className="acn-input"
                    value={formOp.prox_contato||''} onChange={e => setFormOp((f) => ({...f, prox_contato: e.target.value}))} />
                </div>
                <div className="acn-crm-ab-campo" style={campoDestaque('hora_prox_contato')}>
                  <div className="acn-label acn-crm-ab-rot-icone"><Icone path={mdiClockOutline} size={12} /> Hora do Contato</div>
                  <input type="time" className="acn-input"
                    value={formOp.hora_prox_contato||''} onChange={e => setFormOp((f) => ({...f, hora_prox_contato: e.target.value}))} />
                </div>
              </div>
              <div>
                <ParticipantesPicker value={participantesDe(formOp)} onChange={v => setFormOp((f) => ({...f, participantes: v}))} donoEmail={currentUser?.email} rotulo="Quem mais acompanha este contato (aparece na agenda deles)" />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="acn-crm-ab-rodape">
            <Botao variante="primario" icone={mdiContentSaveOutline} className="acn-crm-ab-salvar" data-acn-salvar onClick={salvarAbrirForm} disabled={salvando}>
              {salvando ? 'Salvando...' : 'Salvar Alterações'}
            </Botao>
            <Botao onClick={pedirParaFechar}>Fechar</Botao>
            <Botao icone={mdiWrenchOutline} onClick={() => lancarOpDoCard(modalAbrir)}>Nova OP / OS</Botao>
          </div>
        </div>

        {/* ── DIVIDER (drag resize) ── */}
        <div
          className={'acn-crm-ab-divisor' + (abrirIsDragging ? ' arrastando' : '')}
          onMouseDown={e => {
            e.preventDefault();
            setAbrirIsDragging(true);
            abrirDragStartX.current = e.clientX;
            abrirDragStartW.current = abrirLeftWidth;
          }}
          style={abrirEstSplit.divisor}>
          <i />
        </div>

        {/* ── DIREITO: abas de documentos ── */}
        {/* 12e41 (08/10/2026): só a aparência — barra de abas do sistema, quadros e listas no molde das Licitações. As leituras, gravações, permissões e textos de erro são os de antes. */}
        <div className="acn-crm-ab-dir" style={abrirEstSplit.direita}>

          {/* Tab bar — quebra em linhas em vez de rolar horizontalmente, pra caber tudo na tela */}
          <div className="acn-crm-ab-abas-barra">
            <Abas className="acn-crm-ab-abas" ativa={abrirTabDir} onChange={async k => { if (k !== abrirTabDir && await podeSairSemGravar({ aba: true })) setAbrirTabDir(k); }}
              itens={TABS_CRM.map(t => ({ id: t.key, icone: t.icone, classe: t.naoLida ? 'destacada' : '',
                rotulo: <>{t.label}{t.naoLida && <i className="acn-crm-ab-aba-ponto" title="Alteração que você ainda não viu" />}</> }))} />
            {abrirModoSplit === 'direita' && (
              <div className="acn-crm-ab-abas-fim">
                <span title={modalAbrir.titulo} className="acn-crm-ab-abas-nome">{modalAbrir.titulo}</span>
                <SeletorModoSplit modo={abrirModoSplit} onModo={setAbrirModoSplit} estreita={abrirEstreita} />
                <Botao variante="discreto" pequeno icone={mdiLink} title="Copiar o link deste card para colar numa mensagem ou e-mail" aria-label="Copiar o link deste card" onClick={() => copiarLinkDoRegistroComAviso('crm', 'card', modalAbrir.id, 'do card')} />
                <Botao variante="discreto" pequeno icone={mdiMinus} title="Minimizar" aria-label="Minimizar" onClick={() => setAbrirMinimized(true)} />
                <Botao variante="discreto" pequeno icone={mdiClose} title="Fechar" aria-label="Fechar" onClick={pedirParaFechar} />
              </div>
            )}
          </div>

          {/* Conteúdo */}
          <div className="acn-crm-ab-dir-corpo">

            {/* ── COTAÇÕES ── */}
            {abrirTabDir === 'cotacoes' && (
              <CotacoesCrmPanelCrm
                oportunidadeId={modalAbrir.id}
                currentUser={currentUser}
              />
            )}

            {/* ── FORMAÇÃO DE PREÇOS (embutida, já vinculada a este processo) ── */}
            {(abrirTabDir === 'formacao_precos' || formacaoMontadaId === modalAbrir.id) && (
              <div className={abrirTabDir === 'formacao_precos' ? undefined : 'acn-crm-ab-oculto'}>
                <FormacaoPrecosTab
                  key={modalAbrir.id}
                  currentUser={currentUser}
                  vinculo={{ tipo:'crm', id: modalAbrir.id }}
                  rotulo={modalAbrir.titulo || ''}
                  embutido
                />
              </div>
            )}

            {/* ── ANÁLISE ── */}
            {abrirTabDir === 'analise' && (
              <div className="acn-crm-ab-aba">

                {/* Solicitações com setores, pareceres e cancelamento — o
                    mesmo painel da Licitação (antes aqui só havia o badge
                    e não dava para ver os pareceres nem cancelar). */}
                <DentroDaAba>
                <AnaliseStatusPanel
                  origemId={modalAbrir.id}
                  origemTitulo={modalAbrir.titulo}
                  origemNumero={modalAbrir.numero_edital || null}
                  origem="crm"
                  currentUser={currentUser}
                  onSolicitarNova={() => setModalSolicitarAnalise(modalAbrir)}
                />
                </DentroDaAba>

                <hr className="acn-crm-ab-sep" />

                {/* Área livre — nota + anexos */}
                <div className="acn-quadro acn-crm-ab-quadro">
                  <div className="acn-quadro-titulo acn-crm-ab-quadro-tit">
                    <Icone path={mdiNoteTextOutline} size={14} />Notas / Observações
                  </div>
                  <textarea className="acn-input"
                    value={abrirUploadDesc}
                    onChange={e => setAbrirUploadDesc(e.target.value)}
                    placeholder="Adicione observações da sua análise..."
                    rows={4}
                  />
                  <div className="acn-crm-ab-anexar">
                    <label className="acn-label acn-crm-ab-rot-icone"><Icone path={mdiPaperclip} size={12} /> Anexar arquivo (opcional)</label>
                    <input ref={abrirUploadRef} type="file" className="acn-crm-ab-arquivo"
                      onChange={e => setAbrirUploadFile(e.target.files?.[0]||null)} />
                  </div>
                  <Botao variante="primario" pequeno icone={mdiContentSaveOutline} onClick={salvarAbrirDoc}
                    disabled={!!abrirSalvandoDoc || (!abrirUploadFile && !abrirUploadDesc.trim())}>
                    {abrirSalvandoDoc ? 'Salvando...' : 'Salvar Análise'}
                  </Botao>
                </div>

                {/* Lista de registros salvos */}
                {faixaErroAbrir}
                {abrirDocs.length > 0 && (
                  <div className="acn-crm-ab-lista">
                    <div className="acn-quadro-titulo">Histórico ({abrirDocs.length})</div>
                    <GrupoDeArquivos zip={`${modalAbrir?.titulo || 'Card'} - documentos`}>
                    {abrirDocs.map((d,i) => (
                      <div key={d.id||i} className={'acn-crm-ab-item' + (itemNaoLido(d.id) ? ' nao-lido' : '')}>
                        <div className="acn-crm-ab-item-corpo">
                          {d.conteudo && (
                            <div className="acn-crm-ab-item-txt"><Linkify text={d.conteudo} /></div>
                          )}
                          {d.url && (
                            <LinkDeArquivo nome={d.nome} valor={d.url} className="acn-crm-ab-item-arq">
                              <Icone path={mdiPaperclip} size={13} />{d.nome || 'Arquivo'}
                            </LinkDeArquivo>
                          )}
                          <div className="acn-ajuda acn-crm-ab-item-meta">
                            <span><Icone path={mdiAccountOutline} size={12} />{d.criado_por_nome||'—'}</span>
                            <span><Icone path={mdiClockOutline} size={12} />{d.criado_em ? new Date(d.criado_em).toLocaleString('pt-BR') : '—'}</span>
                          </div>
                        </div>
                        {currentUser?.perfil==='Admin' && (
                          <Botao variante="perigo-sec" pequeno icone={mdiClose} title="Excluir este registro" aria-label="Excluir este registro"
                            onClick={() => excluirAbrirDoc(d.id,'licitacao_documentos',
                              (d.conteudo ? d.conteudo.slice(0,60) + (d.conteudo.length>60?'…':'') : d.nome) || 'este registro')} />
                        )}
                      </div>
                    ))}
                    </GrupoDeArquivos>
                  </div>
                )}

                {/* Área livre (rich text persistido) */}
                {NotaLivreEditor}
              </div>
            )}

            {/* ── ANDAMENTO ── */}
            {abrirTabDir === 'andamento' && (
              <div className="acn-crm-ab-aba">
                <div className="acn-quadro tom-ok acn-crm-ab-quadro">
                  <div className="acn-crm-ab-nova-tit"><Icone path={mdiPencilOutline} size={14} />Nova atualização</div>
                  <MencaoTextarea value={abrirNovoText} onChange={v => setAbrirNovoText(v)}
                    placeholder="Descreva o andamento... use @Nome para mencionar alguém"
                    rows={3} />
                  <Botao variante="primario" pequeno icone={mdiPlus} onClick={salvarAbrirAndamento} disabled={!!abrirSalvandoDoc || !abrirNovoText.trim()}>
                    {abrirSalvandoDoc ? 'Salvando...' : 'Registrar'}
                  </Botao>
                </div>
                {faixaErroAbrir}
                <div className="acn-crm-ab-lista">
                  {abrirAndamentoHist.length === 0 && !erroAbrir && (
                    <div className="acn-empty acn-crm-ab-vazio">Nenhuma atualização registrada ainda.</div>
                  )}
                  {abrirAndamentoHist.map((h,i) => (
                    <div key={h.id||i} className={'acn-crm-ab-item andamento' + (itemNaoLido(h.id) ? ' nao-lido' : '')}>
                      {editandoAndId === h.id ? (
                        <div className="acn-crm-ab-item-corpo">
                          <EdicaoDeAtualizacao texto={editandoAndTexto} onChange={setEditandoAndTexto}
                            onSalvar={salvarEdicaoAndCrm} onCancelar={() => { setEditandoAndId(null); setEditandoAndTexto(''); }} />
                        </div>
                      ) : (<>
                        <div className="acn-crm-ab-item-corpo">
                          <div className="acn-crm-ab-item-txt"><Linkify text={h.texto!} /></div>
                          <div className="acn-ajuda acn-crm-ab-item-meta">
                            <span><Icone path={mdiAccountOutline} size={12} />{h.usuario_nome||'—'}</span>
                            <span><Icone path={mdiClockOutline} size={12} />{h.criado_em ? new Date(h.criado_em).toLocaleString('pt-BR') : '—'}</span>
                            <MarcaAtualizacaoEditada editadoEm={h.editado_em} editadoPor={h.editado_por} />
                          </div>
                        </div>
                        <div className="acn-crm-ab-item-acoes">
                          {podeEditarAtualizacao(currentUser, h.usuario_nome) && (
                            <Botao variante="discreto" pequeno icone={mdiPencilOutline} title="Editar esta atualização" aria-label="Editar esta atualização"
                              onClick={() => { setEditandoAndId(h.id); setEditandoAndTexto(h.texto || ''); }} />
                          )}
                          {currentUser?.perfil==='Admin' && (
                            <Botao variante="perigo-sec" pequeno icone={mdiClose} title="Excluir esta atualização" aria-label="Excluir esta atualização"
                              onClick={() => excluirAbrirDoc(h.id,'crm_historico')} />
                          )}
                        </div>
                      </>)}
                    </div>
                  ))}
                </div>
                {/* ── Área Livre ── */}
                {NotaLivreEditor}
              </div>
            )}

            {/* ── DEMAIS ABAS (documentos) ── */}
            {abrirTabDir !== 'andamento' && abrirTabDir !== 'analise' && abrirTabDir !== 'cotacoes' && (
              <div className="acn-crm-ab-aba">
                <div className="acn-quadro acn-crm-ab-quadro">
                  <div className="acn-quadro-titulo acn-crm-ab-quadro-tit">
                    <Icone path={mdiPlus} size={14} />Adicionar em {TABS_CRM.find(t=>t.key===abrirTabDir)?.label}
                  </div>
                  <input ref={abrirUploadRef} type="file" className="acn-crm-ab-arquivo"
                    onChange={e => setAbrirUploadFile(e.target.files?.[0]||null)} />
                  <input className="acn-input" placeholder="Legenda / descrição (opcional)"
                    value={abrirUploadDesc} onChange={e => setAbrirUploadDesc(e.target.value)} />
                  <Botao variante="primario" pequeno icone={mdiPlus} onClick={salvarAbrirDoc} disabled={!!abrirSalvandoDoc || (!abrirUploadFile && !abrirUploadDesc.trim())}>
                    {abrirSalvandoDoc ? 'Salvando...' : 'Salvar'}
                  </Botao>
                </div>
                {faixaErroAbrir}
                <div className="acn-crm-ab-lista">
                  {abrirDocs.length === 0 && !erroAbrir && (
                    <div className="acn-empty acn-crm-ab-vazio">Nenhum documento registrado.</div>
                  )}
                  <GrupoDeArquivos zip={`${modalAbrir?.titulo || 'Card'} - documentos`}>
                  {abrirDocs.map((d,i) => (
                    <div key={d.id||i} className={'acn-crm-ab-item' + (itemNaoLido(d.id) ? ' nao-lido' : '')}>
                      <div className="acn-crm-ab-item-corpo">
                        {d.url && (
                          <LinkDeArquivo nome={d.nome} valor={d.url} className="acn-crm-ab-item-arq">
                            <Icone path={mdiPaperclip} size={13} />{d.nome || 'Arquivo'}
                          </LinkDeArquivo>
                        )}
                        {d.conteudo && <div className="acn-crm-ab-item-txt"><Linkify text={d.conteudo} /></div>}
                        <div className="acn-ajuda acn-crm-ab-item-meta">
                          <span><Icone path={mdiAccountOutline} size={12} />{d.criado_por_nome||'—'}</span>
                          <span><Icone path={mdiClockOutline} size={12} />{d.criado_em ? new Date(d.criado_em).toLocaleString('pt-BR') : '—'}</span>
                        </div>
                      </div>
                      {currentUser?.perfil==='Admin' && (
                        <Botao variante="perigo-sec" pequeno icone={mdiClose} title="Excluir este registro" aria-label="Excluir este registro"
                          onClick={() => excluirAbrirDoc(d.id,'licitacao_documentos')} />
                      )}
                    </div>
                  ))}
                  </GrupoDeArquivos>
                </div>
                {/* ── Área Livre ── */}
                {NotaLivreEditor}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
