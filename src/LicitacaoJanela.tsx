// A janela da licitação (formulário, abas de arquivos, contatos, parceiros, formação de preços, ações da Vencida).
// L0b (30/11/2026, PLANO_LICITACOES_CONTRATOS.md): saiu do LicitacoesTab.tsx, sem mudar nada do que faz, para a tela principal e a aba nova de Contratos e Atas
// abrirem a mesma janela sem depender uma da outra.
import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, useId } from 'react';
import { baseOplDe } from './BaseDoLote';
import { DentroDaAba, JanelaPorGravar, mesmoTextoRico, podeSairSemGravar, temTextoRico, useFormularioPorGravar, usePorGravar } from './PorGravar';   // 27/12/2026: o ✕ pergunta antes de perder o que não foi salvo
import { useJanelaDialogo } from './JanelaDialogo';   // L1 (30/11/2026): a janela é um diálogo para o teclado e o leitor de tela
import { CampoRotulado } from './CampoRotulado';      // L1 (30/11/2026): rótulo ligado ao campo
import { confirmarRemocao } from './Feedback';
import { bancoLicitacoes as supabase } from './banco';
import { motivoDoUltimoEnvio } from './ErroDeArquivo';
import { EXT_PLANILHAS } from './FormatosArquivo';
import { ModalSolicitarAnalise, AnaliseStatusPanel } from './AnaliseWidget';
import { salvarMencoes } from './MencaoTextarea';
import Linkify from './Linkify';
import { FLUXOS } from './FluxoEntrega';
import FormacaoPrecosTab, { calcItem } from './FormacaoPrecosTab';
import { estruturaFormacao } from './FormacaoCalculo';
import { useModoSplit, estilosSplit, SeletorModoSplit } from './ModoSplit';
import { EnderecosEntrega, ContratoEntregas } from './LicitacaoEntregas';
import RichTextInput, { htmlSeguro, limparHtml, pareceHtmlFormatado } from './RichTextInput';
import { logChange, useUnreadChanges, useMarkAsRead } from './AuditSystem';
import { confirmar, pedirTexto, mostrarAviso } from './Feedback';
import { LinkDeArquivo, GrupoDeArquivos, BotaoBaixarArquivo } from './ArquivoPrivadoTela'; // 26/11/2026 (plano do bucket privado, B4)
import { hidratarImagens, limparParaGravar, enviarImagemDeTexto, HtmlComImagens } from './ImagensDeTexto'; // 26/11/2026 (plano do bucket privado, B4b)
import { CampoTelefone } from './CampoTelefone';
import { conferirContatoDeLicitacao, licitacaoTemContato, mensagemContatoDaLicitacao, mensagemLicitacaoSemContato, lerContatosDaLicitacao, STATUS_QUE_NAO_PEDEM_CONTATO } from './ContatoObrigatorio';
import { podeExcluirLicitacao } from './ExclusaoDeCard';
import { Botao, Chips, Selo, Faixa, Abas, SelectMultiplo, hojeISO } from './Interface';
import { mdiFileDocumentPlusOutline, mdiOpenInNew } from '@mdi/js';
import { diasAteOFim, familiaDaVigencia, motivoQueTravaALicitacao, nomeDoInstrumento, textoDosDias, type Instrumento } from './ContratosAtas';   // L2 (30/11/2026): atas e contratos da licitação vencida
import { podeEditarAtualizacao } from './utils/permissoes';
import { idsQueNaoVieram, TEXTO_DE_OUTRO_SETOR } from './FormacaoFamilia';
import { MarcaAtualizacaoEditada } from './AtualizacaoEditavel';
import Icone from './Icone';
// visual novo (etapa 16, 26/12/2026): a janela continua dividida, com os três modos, arrastar a divisão e minimizar; só a aparência mudou
import { SeloVn } from './VisualNovo';
import { tomDoStatus } from './LicitacoesLista';
import './visual-novo-licitacoes.css';
import { ModalSolicitarCompra } from './SolicitacaoCompra';
import NovaOpOsModal from './NovaOpOsModal';
import { ViagensLigadas } from './ViagemVinculos';
import { copiarLinkDoRegistroComAviso } from './RegistroNoEndereco'; // 26/11/2026 (Fase 3 do plano de endereços): a licitação aberta tem endereço próprio
import { mdiClipboardTextOutline, mdiPlus, mdiClose, mdiArrowLeft, mdiTrashCanOutline, mdiCheck, mdiChevronDown, mdiChevronRight, mdiPencilOutline, mdiEmailOutline, mdiCellphone, mdiPhoneOutline, mdiPaperclip, mdiAccountOutline, mdiClockOutline, mdiContentSaveOutline, mdiAlertOutline, mdiFormatBold, mdiFormatItalic, mdiFormatUnderline, mdiFormatStrikethrough, mdiPalette, mdiFormatColorHighlight, mdiLinkVariant, mdiImageOutline, mdiTablePlus, mdiTableRemove, mdiWindowMinimize, mdiTrophyOutline, mdiCheckCircleOutline, mdiPackageVariantClosed, mdiRocketLaunchOutline, mdiChevronUp, mdiNoteTextOutline, mdiLink } from '@mdi/js';
import { AJUDA_MARCADOR, ANO_MAX, ANO_MIN, FAMILIA_STATUS_LICIT, FATURAMENTO_OPTIONS, FORMA_DISPUTA_OPCOES, JULGAMENTO_OPCOES, MARCADORES, SUBQUADROS_ARQUIVOS, TABS_DESTACAVEIS, TABS_DIREITO, TEMPERATURAS, TIPO_CONTATO_OPCOES, dataForaDeFaixa, erroDaGravacao, excluirComUndo, fmtDT, fmtMoedaBR, inputBRParaUtc, maskMoedaBR, uploadAnexo, utcParaInputBR } from './LicitacoesComum';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';
import type { Livre, AreasLivres } from './LicitacaoTipos';
import type { Licitacao } from './DominioTipos';

// ─────────────────────────────────────────────────────────────────────────────
// CONTATOS DO PROCESSO
// ─────────────────────────────────────────────────────────────────────────────
function ContatosSection({ licitacaoId, currentUser }: { licitacaoId: string; currentUser: UsuarioLogado }) {
  const [contatos, setContatos] = useState<Livre[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandido, setExpandido] = useState(false);
  const [adicionando, setAdicionando] = useState(false);
  const [editandoId, setEditandoId] = useState<string|null>(null);
  const contatoVazio = { nome:'', tipo_contato:'', email:'', observacao:'', telefones:[{ numero:'', tipo:'Celular' }] };
  const [form, setForm] = useState<Livre>(contatoVazio);
  useFormularioPorGravar('Contato do processo', adicionando ? 'novo' : editandoId, form);
  const [erroLeitura, setErroLeitura] = useState('');   // 7.61: leitura que falha não pode parecer "nenhum contato"
  const emAcao = useRef(false);   // 7.61: salvar/excluir uma vez só (o clique duplo gravava duas vezes)

  const fetchContatos = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from('licitacao_contatos')
      .select('*').eq('licitacao_id', licitacaoId).order('criado_em');
    if (error) { setErroLeitura(error.message); setLoading(false); return; }
    setErroLeitura('');
    setContatos(data || []);
    setLoading(false);
  }, [licitacaoId]);

  useEffect(() => { fetchContatos(); }, [fetchContatos]);

  // 26/10/2026: quando salvar ou mudar o status é barrado por falta de contato, a licitação abre esta seção (recolhida por padrão) já com o formulário de novo contato.
  const formAberto = useRef(false);
  formAberto.current = adicionando || !!editandoId;
  useEffect(() => {
    const abrir = (e: CustomEvent) => {
      if (e?.detail?.id !== licitacaoId) return;
      setExpandido(true);
      if (!formAberto.current) { setAdicionando(true); setForm(contatoVazio); }   // já há um contato sendo preenchido: fica o que foi digitado
    };
    window.addEventListener('acn:licitacao-contatos-abrir', abrir as EventListener);
    return () => window.removeEventListener('acn:licitacao-contatos-abrir', abrir as EventListener);
  }, [licitacaoId]);

  // Recarrega se um contato excluído foi restaurado via Ctrl+Z (UndoToast).
  useEffect(() => {
    const onRestaurado = (e: CustomEvent) => { if (e.detail?.tabela === 'licitacao_contatos') fetchContatos(); };
    window.addEventListener('acn:undo-restaurado', onRestaurado as EventListener);
    return () => window.removeEventListener('acn:undo-restaurado', onRestaurado as EventListener);
  }, [fetchContatos]);

  const setF = (k: string, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  const addTelefone = () => setForm((f) => ({ ...f, telefones: [...(f.telefones||[]), { numero:'', tipo:'Celular' }] }));
  const setTel = (i: number, k: string, v: string) => setForm((f) => {
    const tels = [...(f.telefones||[])];
    tels[i] = { ...tels[i], [k]: v };
    return { ...f, telefones: tels };
  });
  const removeTel = (i: number) => setForm((f) => {
    const tels = (f.telefones||[]).filter((_: unknown, idx: number) => idx !== i);
    return { ...f, telefones: tels.length ? tels : [{ numero:'', tipo:'Celular' }] };
  });

  const salvar = async () => {
    // 26/10/2026 (pedido do usuário): todo contato do processo precisa de nome e de telefone (8 dígitos ou mais) ou e-mail válido — é o que a licitação exige para existir
    const conferencia = conferirContatoDeLicitacao({ nome: form.nome, email: form.email, telefones: form.telefones });
    if (!conferencia.ok) { alert(mensagemContatoDaLicitacao(conferencia)); return; }
    if (emAcao.current) return;
    emAcao.current = true;
    try { await salvarInterno(); } finally { emAcao.current = false; }
  };
  const salvarInterno = async () => {
    const agora = new Date().toISOString();
    if (editandoId) {
      const { error } = await supabase.from('licitacao_contatos').update({
        nome: form.nome, tipo_contato: form.tipo_contato,
        email: form.email, observacao: form.observacao,
        telefones: form.telefones,
      }).eq('id', editandoId);
      if (error) { alert('Erro: ' + error.message); return; }
      setEditandoId(null);
    } else {
      const { error } = await supabase.from('licitacao_contatos').insert([{
        licitacao_id: licitacaoId,
        nome: form.nome, tipo_contato: form.tipo_contato,
        email: form.email, observacao: form.observacao,
        telefones: form.telefones,
        criado_em: agora,
      }]);
      if (error) { alert('Erro: ' + error.message); return; }
      setAdicionando(false);
    }
    setForm(contatoVazio);
    fetchContatos();
  };

  const excluir = async (id: string) => {
    // 26/10/2026: não se remove o último contato que serve (nome e telefone ou e-mail): a licitação passaria a ficar sem contato do cliente. Remover um contato incompleto, ou um entre vários, segue livre.
    if (licitacaoTemContato(contatos) && !licitacaoTemContato(contatos.filter((c) => c.id !== id))) {
      alert('Este é o único contato completo da licitação, e o contato do cliente é obrigatório. Cadastre outro contato (nome e telefone ou e-mail) antes de remover este.');
      return;
    }
    if (!await confirmar('Remover este contato?')) return;
    if (emAcao.current) return;
    emAcao.current = true;
    try { await excluirComUndo('licitacao_contatos', id, currentUser?.nome || currentUser?.email, (reg) => `Contato "${reg.nome||'—'}"`); } finally { emAcao.current = false; }
    fetchContatos();
  };

  const iniciarEdicao = (c: Livre) => {
    setEditandoId(c.id);
    setForm({ nome: c.nome||'', tipo_contato: c.tipo_contato||'', email: c.email||'', observacao: c.observacao||'', telefones: c.telefones?.length ? c.telefones : [{ numero:'', tipo:'Celular' }] });
    setAdicionando(false);
  };

  const isMobile = (tipo: string) => tipo === 'Celular' || tipo === 'WhatsApp';

  // NAO voltar a usar isto como componente JSX: por estar definido dentro de
  // ContatosSection, cada render cria uma funcao nova, o React trata como um
  // tipo diferente e desmonta/remonta a arvore inteira. Como o form e
  // controlado, cada tecla disparava setForm -> render -> remount, e o input
  // perdia o foco: era preciso clicar de novo a cada caractere digitado.
  // Chamado como funcao, o JSX entra na arvore do proprio ContatosSection e
  // os inputs mantem identidade entre renders.
  const renderFormContato = () => (
    <div className="acn-quadro acn-lic-form-contato">
      <div className="acn-grade-2">
        <CampoRotulado rotulo="Nome *">{id => (
          <input id={id} value={form.nome} onChange={e=>setF('nome',e.target.value)} className="acn-input acn-lic-cheio" placeholder="Nome" />
        )}</CampoRotulado>
        <CampoRotulado rotulo="Tipo de contato">{id => (
          <select id={id} value={form.tipo_contato} onChange={e=>setF('tipo_contato',e.target.value)} className="acn-input acn-lic-cheio">
            <option value="">Selecione...</option>
            {TIPO_CONTATO_OPCOES.map(t => <option key={t}>{t}</option>)}
          </select>
        )}</CampoRotulado>
      </div>
      <CampoRotulado rotulo="E-mail">{id => (
        <input id={id} type="email" value={form.email} onChange={e=>setF('email',e.target.value)} className="acn-input acn-lic-cheio" placeholder="email@exemplo.com" />
      )}</CampoRotulado>
      <div>
        <div className="acn-label acn-lic-tel-cab">
          <span>Telefones</span>
          <Botao pequeno icone={mdiPlus} onClick={addTelefone}>Adicionar</Botao>
        </div>
        {(form.telefones||[]).map((tel: Livre, i: number) => (
          <div key={i} className="acn-lic-tel-linha">
            <CampoTelefone valor={tel.numero} onChange={v=>setTel(i,'numero',v)} semAviso aria-label={`Telefone ${i + 1}`}
              className="acn-input acn-lic-tel-num" placeholder="(11) 99999-9999" />
            <select value={tel.tipo} onChange={e=>setTel(i,'tipo',e.target.value)} className="acn-input acn-lic-tel-tipo" aria-label={`Tipo do telefone ${i + 1}`}>
              <option>Celular</option><option>Fixo</option><option>WhatsApp</option>
            </select>
            {(form.telefones||[]).length > 1 && (
              <Botao variante="perigo-sec" pequeno icone={mdiClose} title="Remover telefone" aria-label="Remover telefone" onClick={async ()=>{ if (!await confirmarRemocao('este telefone')) return; removeTel(i); }} />
            )}
          </div>
        ))}
      </div>
      <div>
        <label className="acn-label">Observação</label>
        <RichTextInput value={form.observacao} onChange={(html: string)=>setF('observacao',html)}
          className="cheio" minHeight={40} placeholder="Observações... (selecione um trecho pra formatar)" />
      </div>
      <div className="acn-lic-form-botoes">
        <Botao variante="primario" icone={editandoId ? mdiContentSaveOutline : mdiPlus} className="acn-lic-cresce" onClick={salvar}>
          {editandoId ? 'Salvar' : 'Adicionar'}
        </Botao>
        <Botao onClick={() => { setAdicionando(false); setEditandoId(null); setForm(contatoVazio); }}>
          Cancelar
        </Botao>
      </div>
    </div>
  );

  return (
    <div className="acn-lic-contatos">
      <div className="acn-lic-contatos-cab">
        <Botao variante="discreto" pequeno icone={expandido ? mdiChevronDown : mdiChevronRight} aria-expanded={expandido} onClick={() => setExpandido(e => !e)}>
          Contatos do processo * {contatos.length > 0 ? `(${contatos.length})` : ''}
        </Botao>
        {!loading && !erroLeitura && !licitacaoTemContato(contatos) && (
          <Selo familia="atencao" ponto={false} title="O contato do cliente é obrigatório: nome e telefone ou e-mail">contato obrigatório</Selo>
        )}
        {expandido && !adicionando && !editandoId && (
          <Botao pequeno icone={mdiPlus} onClick={() => { setAdicionando(true); setEditandoId(null); setForm(contatoVazio); }}>
            Contato
          </Botao>
        )}
      </div>

      {expandido && (
        <div>
          {(adicionando && !editandoId) && renderFormContato()}

          {loading && <div className="acn-ajuda acn-lic-centro">Carregando...</div>}

          {erroLeitura && (
            <Faixa tom="erro" acao={<Botao pequeno onClick={fetchContatos}>Tentar de novo</Botao>}>Não foi possível ler os contatos ({erroLeitura}). Isso não quer dizer que não haja contato cadastrado.</Faixa>
          )}

          {contatos.map((c) => (
            <div key={c.id}>
              {editandoId === c.id ? renderFormContato() : (
                <div className="acn-lic-contato">
                  <div className="acn-lic-contato-corpo">
                    <div className="acn-lic-contato-nome">
                      <span className="acn-forte">{c.nome}</span>
                      {c.tipo_contato && <Selo familia="info" ponto={false}>{c.tipo_contato}</Selo>}
                    </div>
                    {c.email && (
                      <div>
                        <a href={`mailto:${c.email}`} className="acn-lic-link-info"><Icone path={mdiEmailOutline} size={14} />{c.email}</a>
                      </div>
                    )}
                    {(c.telefones||[]).length > 0 && (
                      <div className="acn-lic-tels">
                        {(c.telefones||[]).map((tel: Livre, i: number) => (
                          <span key={i} className="acn-lic-tel">
                            {isMobile(tel.tipo) ? (
                              <span className="acn-lic-tel-fixo"><Icone path={mdiCellphone} size={14} />{tel.numero}</span>
                            ) : (
                              <span className="acn-lic-tel-fixo"><Icone path={mdiPhoneOutline} size={14} />{tel.numero}</span>
                            )}
                            <span className="acn-ajuda">({tel.tipo})</span>
                          </span>
                        ))}
                      </div>
                    )}
                    {c.observacao && <div className="acn-ajuda acn-lic-contato-obs" dangerouslySetInnerHTML={{ __html: htmlSeguro(c.observacao) }} />}
                  </div>
                  <div className="acn-lic-contato-acoes">
                    <Botao variante="discreto" pequeno icone={mdiPencilOutline} title="Editar contato" aria-label="Editar contato" onClick={() => iniciarEdicao(c)} />
                    <Botao variante="perigo-sec" pequeno icone={mdiClose} title="Remover contato" aria-label="Remover contato" onClick={() => excluir(c.id)} />
                  </div>
                </div>
              )}
            </div>
          ))}

          {!loading && contatos.length === 0 && !adicionando && !erroLeitura && (
            <div className="acn-ajuda acn-lic-centro">Nenhum contato cadastrado.</div>
          )}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ÁREA LIVRE POR ABA — editor rico com suporte a tabelas coladas do Excel/Word
// Salva em licitacoes.areas_livres[tabKey] como HTML
// ─────────────────────────────────────────────────────────────────────────────
// Ferramentas da barra da Área Livre — cada uma tem o comando do navegador, o ícone e o nome para quem usa leitor de tela
const FERRAMENTAS_AREA_LIVRE = [
  { cmd: 'bold',          rot: 'Negrito',    icone: mdiFormatBold },
  { cmd: 'italic',        rot: 'Itálico',    icone: mdiFormatItalic },
  { cmd: 'underline',     rot: 'Sublinhado', icone: mdiFormatUnderline },
  { cmd: 'strikeThrough', rot: 'Tachado',    icone: mdiFormatStrikethrough },
] as const;

function AreaLivre({ licitacaoId, tabKey, areasLivres, onAreasLivresChange, currentUser, naoLida }: { licitacaoId: string; tabKey: string; areasLivres: AreasLivres | null; onAreasLivresChange: (a: AreasLivres) => void; currentUser: UsuarioLogado; naoLida?: boolean }) {
  const editorRef  = useRef<HTMLDivElement>(null);
  const imgInputRef = useRef<HTMLInputElement>(null);
  const corTextoRef = useRef<HTMLInputElement>(null);
  const corDestaqueRef = useRef<HTMLInputElement>(null);
  const savedRangeRef = useRef<Range|null>(null);
  const timerRef   = useRef<ReturnType<typeof setTimeout> | null>(null);

  // O <input type="color"> nativo rouba o foco do editor ao abrir — sem isso
  // a seleção de texto se perde e a cor não teria o que colorir. Salva a
  // seleção antes de abrir o picker, restaura antes de aplicar a cor.
  const salvarSelecao = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode)) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  };
  const restaurarSelecaoEAplicar = (cmd: string, valor: string) => {
    const sel = window.getSelection();
    if (sel && savedRangeRef.current) { sel.removeAllRanges(); sel.addRange(savedRangeRef.current); }
    editorRef.current?.focus();
    document.execCommand(cmd, false, valor);
  };
  const [salvando, setSalvando] = useState(false);
  const [salvo, setSalvo]       = useState(false);
  const [erroSalvar, setErroSalvar] = useState('');   // 7.61: o autosave que falhava não dizia nada — a pessoa seguia digitando achando que estava gravado

  // Carrega conteúdo quando muda aba ou licitação
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const html = limparHtml((areasLivres || {})[tabKey] || '');
    if (el.innerHTML !== html) el.innerHTML = html;
    hidratarImagens(el);   // B4b: o texto guarda só a marca da imagem; o endereço assinado entra agora, só para mostrar
  }, [tabKey, licitacaoId]);

  const salvarConteudo = async () => {
    const el = editorRef.current;
    if (!el) return;
    const html = limparParaGravar(el.innerHTML);   // B4b: tira o endereço assinado (expira em 1 hora) e deixa só a marca da imagem
    setSalvando(true);
    const novasAreas = { ...(areasLivres || {}), [tabKey]: html };
    const resp = await supabase.from('licitacoes')
      .update({ areas_livres: novasAreas, atualizado_em: new Date().toISOString() })
      .eq('id', licitacaoId).select('id');
    const msgErro = erroDaGravacao(resp);   // L0b: "ok, 0 linhas" também é falha (antes mostrava o "salvo" verde sem ter gravado)
    setSalvando(false);
    setErroSalvar(msgErro);
    if (msgErro && !editorRef.current) mostrarAviso('Não foi possível salvar o fim da Área Livre da licitação\n' + msgErro, 'erro');   // a janela já fechou: o "NÃO salvou" não tem onde aparecer
    if (!msgErro) {
      onAreasLivresChange(novasAreas);
      setSalvo(true);
      setTimeout(() => setSalvo(false), 2000);
      if (currentUser) {
        const campo = `area_livre_${tabKey}`;
        logChange({ module: 'licitacoes', entityType: 'licitacoes', entityId: licitacaoId, changeType: 'UPDATE',
          oldRow: { [campo]: null }, newRow: { [campo]: 'editada' }, user: currentUser,
          formatters: { [campo]: () => '📝 Área Livre editada' } });
      }
    }
  };

  const autosave = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => { timerRef.current = null; salvarConteudo(); }, 1500);
  };
  usePorGravar('Área Livre (não foi possível salvar)', !!erroSalvar);

  const salvarAgora = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    salvarConteudo();
  };
  // 27/12/2026: fechar a janela antes de 1,5 s da última letra perdia o fim do texto: o que falta grava na saída (no efeito de layout o editor ainda existe)
  const salvarAgoraRef = useRef(salvarAgora);
  salvarAgoraRef.current = salvarAgora;
  useLayoutEffect(() => () => { if (timerRef.current) salvarAgoraRef.current(); }, []);

  const inserirImagem = async (file: File) => {
    // bucket privado (B4b, 26/11/2026): a imagem vai ao privado e o texto guarda só a marca (ImagensDeTexto.tsx)
    const { html, erro } = await enviarImagemDeTexto(file, `licitacoes/${licitacaoId}/area-livre`);
    if (erro || !html) { alert('Não foi possível inserir a imagem: ' + erro); return; }
    document.execCommand('insertHTML', false, html);
    autosave();
  };

  // Insere uma tabela em branco, editável célula a célula (mesmo <table>
  // contentEditable que já funciona pra tabelas coladas do Excel/Word —
  // ver handlePaste abaixo e o CSS .licit-area-livre table).
  const inserirTabela = async () => {
    const linhasStr = await pedirTexto('Quantas linhas?', '3');
    if (linhasStr === null) return;
    const colunasStr = await pedirTexto('Quantas colunas?', '3');
    if (colunasStr === null) return;
    const linhas  = Math.max(1, Math.min(50, parseInt(linhasStr, 10)  || 3));
    const colunas = Math.max(1, Math.min(20, parseInt(colunasStr, 10) || 3));
    let html = '<table><tbody>';
    for (let r = 0; r < linhas; r++) {
      html += '<tr>' + '<td>&nbsp;</td>'.repeat(colunas) + '</tr>';
    }
    html += '</tbody></table><p><br></p>';
    editorRef.current?.focus();
    document.execCommand('insertHTML', false, html);
    autosave();
  };

  // Exclui a tabela onde o cursor/seleção está posicionado — antes não existia
  // NENHUMA forma de remover uma tabela já inserida (só dava pra criar).
  const excluirTabela = async () => {
    const sel = window.getSelection();
    const anchor = sel?.anchorNode;
    const el = anchor && (anchor.nodeType === 3 ? anchor.parentElement : (anchor as HTMLElement));
    const tabela = el?.closest?.('table');
    if (!tabela || !editorRef.current?.contains(tabela)) {
      alert('Posicione o cursor dentro de uma tabela para excluí-la.');
      return;
    }
    if (!await confirmar('Excluir esta tabela? Esta ação não pode ser desfeita.')) return;
    tabela.remove();
    autosave();
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = Array.from(e.clipboardData?.items || []);
    // Se há HTML no clipboard (Excel/Word), deixa o browser colar a tabela
    const hasHtml = items.some((i) => i.type === 'text/html');
    const imageItem = items.find((i) => i.type.startsWith('image/'));
    if (imageItem && !hasHtml) {
      e.preventDefault();
      const file = imageItem.getAsFile();
      if (file) inserirImagem(file);
    }
    // else: browser lida — tabelas HTML do Excel colam e ficam editáveis
    setTimeout(autosave, 100);
  };


  return (
    <div className={'acn-lic-area' + (naoLida ? ' nao-lida' : '')}>
      {/* Toolbar */}
      <div className="acn-lic-area-barra">
        <span className="acn-lic-area-tit"><Icone path={mdiPencilOutline} size={14} />Área Livre</span>
        {FERRAMENTAS_AREA_LIVRE.map(f => (
          <Botao key={f.cmd} pequeno icone={f.icone} title={f.rot} aria-label={f.rot}
            onMouseDown={e => { e.preventDefault(); document.execCommand(f.cmd); }} />
        ))}
        {/* Cor de texto e destaque/pintado — reaproveita o padrão de input
            escondido já usado para inserir imagem (imgInputRef abaixo). */}
        <Botao pequeno icone={mdiPalette} title="Cor do texto" aria-label="Cor do texto"
          onMouseDown={e => { e.preventDefault(); salvarSelecao(); corTextoRef.current?.click(); }} />
        <input ref={corTextoRef} type="color" className="acn-lic-oculto" aria-label="Escolher a cor do texto" tabIndex={-1}
          onChange={e => { restaurarSelecaoEAplicar('foreColor', e.target.value); autosave(); }} />
        <Botao pequeno icone={mdiFormatColorHighlight} title="Destacar / pintar fundo do texto" aria-label="Destacar o texto"
          onMouseDown={e => { e.preventDefault(); salvarSelecao(); corDestaqueRef.current?.click(); }} />
        <input ref={corDestaqueRef} type="color" className="acn-lic-oculto" aria-label="Escolher a cor do destaque" tabIndex={-1}
          onChange={e => { restaurarSelecaoEAplicar('hiliteColor', e.target.value); autosave(); }} />
        <Botao pequeno icone={mdiLinkVariant} title="Inserir link" aria-label="Inserir link"
          onMouseDown={async e => {
            e.preventDefault();
            const url = await pedirTexto('URL do link:');
            if (url) document.execCommand('createLink', false, url);
          }} />
        <Botao pequeno icone={mdiImageOutline} title="Inserir imagem" aria-label="Inserir imagem"
          onMouseDown={e => { e.preventDefault(); imgInputRef.current?.click(); }} />
        <input ref={imgInputRef} type="file" accept="image/*" className="acn-lic-oculto"
          onChange={e => { const f = e.target.files?.[0]; if (f) inserirImagem(f); e.target.value = ''; }} />
        <Botao pequeno icone={mdiTablePlus} title="Inserir tabela editável" aria-label="Inserir tabela"
          onMouseDown={e => { e.preventDefault(); inserirTabela(); }} />
        <Botao pequeno variante="perigo-sec" icone={mdiTableRemove} title="Excluir tabela (posicione o cursor dentro dela)" aria-label="Excluir tabela"
          onMouseDown={e => { e.preventDefault(); excluirTabela(); }} />
        <div className="acn-lic-cresce" />
        {salvando && <span className="acn-txt-atencao">Salvando...</span>}
        {salvo && !salvando && <span className="acn-txt-ok acn-lic-estado"><Icone path={mdiCheck} size={14} />Salvo</span>}
        {erroSalvar && !salvando && <span className="acn-txt-erro acn-lic-estado" title={erroSalvar}><Icone path={mdiAlertOutline} size={14} />NÃO salvou: {erroSalvar}</span>}
        {/* Discreto de propósito — já autosalva 1.5s após parar de digitar; o
            botão em destaque da tela é "Salvar Alterações" (registro
            inteiro), este aqui só força salvar antes desse intervalo. */}
        <Botao variante="discreto" pequeno icone={mdiContentSaveOutline} onClick={salvarAgora} disabled={salvando}
          title="Forçar salvar agora (já autosalva sozinho)" aria-label="Salvar agora" />
      </div>
      {/* Editor */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        className="licit-area-livre"
        onInput={autosave}
        onPaste={handlePaste}
        data-placeholder="Notas livres, cole tabelas do Excel, imagens, links..."
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SUB-QUADRO DE DOCUMENTOS — usado dentro de "Arquivos de Licitação", um por
// categoria fixa (edital_anexos, impugnacao, impugnacao_decisao, etc). Autônomo
// (upload/lista/exclusão próprios) porque vários quadros ficam
// visíveis ao mesmo tempo na tela, ao contrário do bloco genérico de
// documentos que segue a aba única selecionada (tabDir).
// ─────────────────────────────────────────────────────────────────────────────
function SubQuadroDocumentos({ licitacaoId, categoria, label, currentUser, podeExcluir, areasLivres, onAreasLivresChange, itemNaoLido, areaLivreNaoLida }: { licitacaoId: string; categoria: string; label: string; currentUser: UsuarioLogado; podeExcluir: boolean; areasLivres: AreasLivres | null; onAreasLivresChange: (a: AreasLivres) => void; itemNaoLido: (id: string) => boolean; areaLivreNaoLida?: boolean }) {
  const [docs, setDocs] = useState<Livre[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploadDesc, setUploadDesc] = useState('');
  const [salvando, setSalvando] = useState(false);
  const uploadRef = useRef<HTMLInputElement>(null);
  const [erroLeitura, setErroLeitura] = useState('');   // 7.61: leitura que falha não pode parecer "nenhum documento"
  const emAcao = useRef(false);   // 7.61: adicionar/excluir uma vez só

  usePorGravar('Arquivo ou legenda em ' + label.replace(/^[^\p{L}]+/u, ''), uploadFiles.length > 0 || !!uploadDesc.trim());
  const htmlAntigo = (areasLivres || {})[`processo:${categoria}`] || '';
  const temLetra = htmlAntigo.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim().length > 0;
  const textoAntigo = temLetra ? htmlAntigo : '';

  const fetchDocs = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from('licitacao_documentos').select('*')
      .eq('licitacao_id', licitacaoId).eq('categoria', categoria)
      .order('criado_em', { ascending: false });
    if (error) { setErroLeitura(error.message); setLoading(false); return; }
    setErroLeitura('');
    setDocs(data || []);
    setLoading(false);
  }, [licitacaoId, categoria]);

  useEffect(() => { fetchDocs(); }, [fetchDocs]);

  // Recarrega se um documento excluído deste quadro foi restaurado via
  // Ctrl+Z (UndoToast) — o evento não sabe a categoria, então sempre
  // recarrega quando a tabela bate; é uma query leve.
  useEffect(() => {
    const onRestaurado = (e: CustomEvent) => { if (e.detail?.tabela === 'licitacao_documentos') fetchDocs(); };
    window.addEventListener('acn:undo-restaurado', onRestaurado as EventListener);
    return () => window.removeEventListener('acn:undo-restaurado', onRestaurado as EventListener);
  }, [fetchDocs]);

  const salvar = async () => {
    if (uploadFiles.length === 0 && !uploadDesc.trim()) return;
    if (emAcao.current) return;
    emAcao.current = true;
    setSalvando(true);
    const agora = new Date().toISOString();
    const autor = currentUser?.nome || currentUser?.email || 'Usuário';
    const falhas: string[] = [];
    try {
      if (uploadFiles.length === 0 && uploadDesc.trim()) {
        const { data: novoDoc, error: erroDoc } = await supabase.from('licitacao_documentos').insert([{
          licitacao_id: licitacaoId, categoria,
          nome: uploadDesc.slice(0,80) || 'Documento',
          url: null, conteudo: uploadDesc.trim(),
          criado_por: currentUser?.email, criado_por_nome: autor, criado_em: agora,
        }]).select('id').single();
        // 7.61: o erro era ignorado e o histórico de alterações registrava um anexo que não existia
        if (erroDoc) { alert('Erro: ' + erroDoc.message); return; }
        logChange({ module: 'licitacoes', entityType: 'licitacoes', entityId: licitacaoId, changeType: 'UPDATE',
          oldRow: { processo: null }, newRow: { processo: (uploadDesc.slice(0,80) || 'Documento') }, user: currentUser,
          formatters: { processo: (v: string) => v ? `📎 ${v}` : '—' }, metadata: { ref_id: novoDoc?.id, categoria } });
      } else {
        for (const file of uploadFiles) {
          const url = await uploadAnexo(file, licitacaoId, categoria);
          // 7.61: o envio que falhava devolvia vazio e o documento era registrado SEM arquivo, só com o nome
          if (!url) { falhas.push(file.name + ' (' + motivoDoUltimoEnvio() + ')'); continue; }
          const { data: novoDoc, error: erroDoc } = await supabase.from('licitacao_documentos').insert([{
            licitacao_id: licitacaoId, categoria, nome: file.name, url,
            conteudo: uploadDesc.trim() || null,
            criado_por: currentUser?.email, criado_por_nome: autor, criado_em: agora,
          }]).select('id').single();
          if (erroDoc) { falhas.push(file.name + ' (' + erroDoc.message + ')'); continue; }
          logChange({ module: 'licitacoes', entityType: 'licitacoes', entityId: licitacaoId, changeType: 'UPDATE',
            oldRow: { processo: null }, newRow: { processo: file.name }, user: currentUser,
            formatters: { processo: (v: string) => v ? `📎 ${v}` : '—' }, metadata: { ref_id: novoDoc?.id, categoria } });
        }
      }
      if (falhas.length) alert('Estes arquivos NÃO foram anexados: ' + falhas.join('; ') + '.');
      setUploadFiles([]);
      setUploadDesc('');
      if (uploadRef.current) uploadRef.current.value = '';
      await fetchDocs();
    } finally {
      setSalvando(false);
      emAcao.current = false;
    }
  };

  const excluir = async (d: Livre) => {
    if (!podeExcluir) { alert('Você não tem permissão para excluir arquivos.'); return; }
    if (!await confirmar('Remover este registro?')) return;
    if (emAcao.current) return;
    emAcao.current = true;
    try { await excluirComUndo('licitacao_documentos', d.id, currentUser?.nome || currentUser?.email, label); } finally { emAcao.current = false; }
    fetchDocs();
  };

  return (
    <div className="acn-lic-docs">
      <div className="acn-forte">{label}</div>
      <input type="file" ref={uploadRef} multiple
        accept={`.pdf,.doc,.docx,${EXT_PLANILHAS},.txt,.png,.jpg,.jpeg,.gif,.webp,.zip,.rar`}
        onChange={e => setUploadFiles(Array.from(e.target.files||[]))}
        className="acn-lic-arquivo" />
      {uploadFiles.length > 0 && <div className="acn-lic-doc-anexos"><Icone path={mdiPaperclip} size={13} />{uploadFiles.length} arquivo(s)</div>}
      <input type="text" placeholder="Descrição / legenda (opcional)" aria-label="Descrição ou legenda do arquivo (opcional)" value={uploadDesc} onChange={e=>setUploadDesc(e.target.value)}
        className="acn-input acn-lic-cheio" />
      <Botao variante="primario" pequeno icone={mdiPlus} className="acn-lic-doc-add" onClick={salvar} disabled={salvando||(uploadFiles.length===0&&!uploadDesc.trim())}>
        {salvando ? 'Salvando...' : 'Adicionar'}
      </Botao>
      {loading && <div className="acn-ajuda acn-lic-centro">Carregando...</div>}
      {erroLeitura && <Faixa tom="erro" acao={<Botao pequeno onClick={fetchDocs}>Tentar de novo</Botao>}>Não foi possível ler os documentos ({erroLeitura}). Isso não quer dizer que não haja nenhum.</Faixa>}
      {!loading && docs.length === 0 && !erroLeitura && <div className="acn-ajuda acn-lic-centro">Nenhum documento.</div>}
      <GrupoDeArquivos zip={`Licitacao - ${label.replace(/^[^A-Za-zÀ-ú]+/, '')}`}>
      {docs.map(d => (
        <div key={d.id} className={'acn-lic-doc' + (itemNaoLido?.(d.id) ? ' nao-lido' : '')}>
          <div className="acn-lic-doc-corpo">
            {d.url ? (
              <LinkDeArquivo semBaixar valor={d.url} className="acn-lic-link-info acn-lic-doc-link"><Icone path={mdiPaperclip} size={13} />{d.nome}</LinkDeArquivo>
            ) : (
              <div className="acn-forte">{d.nome}</div>
            )}
            {d.conteudo && <div className="acn-ajuda acn-lic-doc-txt"><Linkify text={d.conteudo} /></div>}
            <div className="acn-ajuda acn-lic-doc-meta"><Icone path={mdiAccountOutline} size={12} />{d.criado_por_nome||'—'} · <Icone path={mdiClockOutline} size={12} />{fmtDT(d.criado_em)}</div>
          </div>
          {d.url && <BotaoBaixarArquivo valor={d.url} nome={d.nome} texto="Baixar" />}
          {podeExcluir && (
            <Botao variante="perigo-sec" pequeno icone={mdiClose} title="Remover documento" aria-label="Remover documento" onClick={()=>excluir(d)} />
          )}
        </div>
      ))}
      </GrupoDeArquivos>
      {/* Sem campo de texto livre nesta aba, a pedido do usuário: aqui é só
          arquivo. Mas 3 licitações tinham texto escrito na antiga "Área Livre"
          destes quadros (uma tabela de itens colada do Excel, inclusive), e
          apagar o editor sem mais nada deixaria esse conteúdo invisível. Então
          o que já existe aparece para LEITURA; não dá mais para escrever.
          Nada foi apagado do banco (licitacoes.areas_livres). */}
      {textoAntigo && (
        <div className="acn-lic-antiga">
          <div className="acn-quadro-titulo">
            Anotação antiga (somente leitura)
          </div>
          <HtmlComImagens html={textoAntigo} className="acn-lic-antiga-corpo" />
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MODAL DE DETALHE
// ─────────────────────────────────────────────────────────────────────────────
// Quadro no formulário da licitação (lado esquerdo): valor de cada lote e o
// unitário do lote (total ÷ soma das quantidades dos itens) da ÚLTIMA versão da formação
// de preços vinculada. Só leitura; atualiza sozinho quando a formação é salva.
// PARCEIROS DA LICITAÇÃO (pedido do usuário em 22/10/2026): pode haver vários, cada um com a sua formação de preços, e ao marcar a licitação como Vencida escolhe-se
// o parceiro vencedor. "Venda direta" (sem parceiro) é uma das escolhas possíveis do vencedor — fica como "nenhum parceiro marcado".
function QuadroParceiros({ licitacaoId, parceiros, erro, aoMudar, currentUser, ehVencida, aoDefinirVencedor }: { licitacaoId: string; parceiros: Livre[]; erro?: string | null; aoMudar: () => void | Promise<void>; currentUser: UsuarioLogado; ehVencida?: boolean; aoDefinirVencedor: (id: string | null) => void | Promise<void> }) {
  const [nome, setNome] = useState('');
  const [salvando, setSalvando] = useState(false);
  usePorGravar('Nome do parceiro', !!nome.trim());
  const adicionar = async () => {
    const n = nome.trim().replace(/\s+/g, ' ');
    if (!n || salvando) return;
    if (parceiros.some((p) => p.nome.trim().toLowerCase() === n.toLowerCase())) { alert('Este parceiro já está na lista.'); return; }
    setSalvando(true);
    const { error } = await supabase.from('licitacao_parceiros')
      .insert([{ licitacao_id: licitacaoId, nome: n, criado_por_nome: currentUser?.nome || currentUser?.email || null }]);
    setSalvando(false);
    if (error) { alert(error.code === '23505' ? 'Este parceiro já está na lista.' : 'Não foi possível adicionar o parceiro: ' + error.message); return; }
    setNome('');
    aoMudar();
  };
  const remover = async (p: Livre) => {
    if (!await confirmar(`Remover o parceiro "${p.nome}" desta licitação?\n\nAs formações de preços dele continuam na licitação; só deixam de estar ligadas a ele.`)) return;
    const { error } = await supabase.from('licitacao_parceiros').delete().eq('id', p.id);
    if (error) { alert('Não foi possível remover o parceiro: ' + error.message); return; }
    aoMudar();
  };
  const vencedor = parceiros.find((p) => p.vencedor);
  return (
    <div className="acn-quadro acn-lic-parceiros">
      <div className="acn-quadro-titulo">Parceiros ({parceiros.length})</div>
      {erro && <div className="acn-lic-parc-erro">Não foi possível ler os parceiros ({erro}). Recarregue a licitação antes de mexer neles.</div>}
      {!erro && !parceiros.length && <div className="acn-ajuda">Nenhum parceiro. Quando houver, cada um pode ter a sua formação de preços.</div>}
      {parceiros.map((p) => (
        <div key={p.id} className="acn-lic-parc-linha">
          <span className="acn-forte">{p.nome}</span>
          {p.vencedor && <Selo familia="ok" ponto={false}>Vencedor</Selo>}
          <Botao variante="discreto" pequeno icone={mdiClose} aria-label={`Remover o parceiro ${p.nome}`} title="Remover parceiro" onClick={() => remover(p)} />
        </div>
      ))}
      {ehVencida && parceiros.length > 0 && (
        <div className="acn-lic-parc-venc">
          <div className="acn-label">Parceiro vencedor</div>
          <Chips ativo={vencedor?.id || 'direta'} rotulo="Parceiro vencedor" onChange={(id: string) => aoDefinirVencedor(id === 'direta' ? null : id)}
            itens={[...parceiros.map((p) => ({ id: p.id, rotulo: p.nome })), { id: 'direta', rotulo: 'Venda direta (sem parceiro)' }]} />
        </div>
      )}
      <div className="acn-lic-parc-novo">
        <input className="acn-input" value={nome} onChange={e => setNome(e.target.value)} placeholder="Nome do parceiro" aria-label="Nome do parceiro"
          onKeyDown={e => { if (e.key === 'Enter') adicionar(); }} />
        <Botao pequeno variante="secundario" icone={mdiPlus} disabled={salvando || !nome.trim()} onClick={adicionar}>Adicionar parceiro</Botao>
      </div>
    </div>
  );
}

// Quadro no formulário da licitação (lado esquerdo): valor de cada lote e o unitário do lote (total ÷ soma das quantidades dos itens) da ÚLTIMA versão de cada formação de preços
// vinculada. Só leitura; atualiza sozinho quando a formação é salva. Com parceiros (22/10/2026), cada FAMÍLIA de formação (a raiz das versões) mostra de qual parceiro é,
// com a escolha ali mesmo; sem parceiro nem outra formação, fica como sempre foi.
function QuadroFormacaoLicitacao({ licitacaoId, parceiros = [] }: { licitacaoId: string; parceiros?: Livre[] }) {
  const [cots, setCots] = useState<Livre[]>([]);
  const [ligacoes, setLigacoes] = useState<Record<string, string>>({});   // raiz da formação → parceiro
  const [deOutroSetor, setDeOutroSetor] = useState(false);   // onda 6e: há formação ligada que a pessoa não vê
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const raizDe = (m: Livre) => m?.versao_raiz_id || m?.id;
  const carregar = useCallback(async () => {
    const { data: vinc, error: erroVinc } = await supabase.from('cotacoes_precos_vinculos')
      .select('cotacao_id').eq('tipo', 'licitacao').eq('processo_id', licitacaoId);
    if (erroVinc) { setErro(erroVinc.message); setCarregando(false); return; }
    const ids = [...new Set((vinc || []).map((v) => v.cotacao_id))];
    if (!ids.length) { setCots([]); setDeOutroSetor(false); setErro(''); setCarregando(false); return; }
    const [rc, rl] = await Promise.all([
      supabase.from('cotacoes_precos').select('id,nome,versao,versao_raiz_id,criado_em,atualizado_em,itens,parametros_globais,status').in('id', ids),
      supabase.from('licitacao_formacao_parceiro').select('versao_raiz_id,parceiro_id').eq('licitacao_id', licitacaoId),
    ]);
    if (rc.error || rl.error) { setErro((rc.error || rl.error)!.message); setCarregando(false); return; }
    setErro('');
    setCots(rc.data || []);
    setDeOutroSetor(idsQueNaoVieram(ids, rc.data || []).length > 0);
    setLigacoes(Object.fromEntries((rl.data || []).map((l) => [l.versao_raiz_id, l.parceiro_id])));
    setCarregando(false);
  }, [licitacaoId]);
  useEffect(() => { carregar(); }, [carregar]);
  useEffect(() => {
    const h = (e: CustomEvent) => { if (!e.detail?.vinculo || e.detail.vinculo.id === licitacaoId) carregar(); };
    window.addEventListener('acn:formacao-salva', h as EventListener);
    return () => window.removeEventListener('acn:formacao-salva', h as EventListener);
  }, [carregar, licitacaoId]);

  const trocarParceiro = async (raizId: string, parceiroId: string) => {
    const { error } = parceiroId
      ? await supabase.from('licitacao_formacao_parceiro').upsert([{ licitacao_id: licitacaoId, versao_raiz_id: raizId, parceiro_id: parceiroId }], { onConflict: 'licitacao_id,versao_raiz_id' })
      : await supabase.from('licitacao_formacao_parceiro').delete().eq('licitacao_id', licitacaoId).eq('versao_raiz_id', raizId);
    if (error) { alert('Não foi possível ligar a formação ao parceiro: ' + error.message); return; }
    carregar();
  };

  if (erro) return <div className="acn-lic-parc-erro">Não foi possível ler a formação de preços desta licitação ({erro}).</div>;
  if (carregando) return null;
  const avisoDeOutroSetor = deOutroSetor ? <div className="acn-ajuda" data-teste="formacao-outro-setor">{TEXTO_DE_OUTRO_SETOR}</div> : null;
  if (!cots.length) return avisoDeOutroSetor && <div className="acn-quadro tom-info acn-lic-formacao"><span className="acn-quadro-titulo">Formação de preços</span>{avisoDeOutroSetor}</div>;
  const ultimaDe = (lista: Livre[]) => [...lista].sort((a, b) =>
    (b.versao || 1) - (a.versao || 1) || String(b.criado_em).localeCompare(String(a.criado_em)))[0];
  const porFamilia = new Map<string, Livre[]>();
  cots.forEach(c => { const k = raizDe(c); porFamilia.set(k, [...(porFamilia.get(k) || []), c]); });
  // o que mostra é a última versão de cada família; a do parceiro vencedor vem primeiro
  const familias = [...porFamilia.entries()].map(([raizId, lista]) => ({ raizId, cot: ultimaDe(lista), parceiroId: ligacoes[raizId] || '' }))
    .sort((a, b) => Number(!!parceiros.find((p) => p.id === b.parceiroId && p.vencedor)) - Number(!!parceiros.find((p) => p.id === a.parceiroId && p.vencedor))
      || String(a.cot.criado_em).localeCompare(String(b.cot.criado_em)));
  const brl = (v: number) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const porParceiro = parceiros.length > 0 || familias.length > 1;
  const blocos = familias.map(({ raizId, cot, parceiroId }) => {
    const est = estruturaFormacao(cot.itens || [], cot.parametros_globais || {}, calcItem);
    if (!est.lotes.length) return null;
    const parceiro = parceiros.find((p) => p.id === parceiroId);
    return (
      <div key={raizId} className="acn-quadro tom-info acn-lic-formacao">
        <div className="acn-lic-formacao-cab">
          <span className="acn-quadro-titulo">Formação de preços</span>
          <span className="acn-ajuda">
            v{cot.versao || 1}{cot.nome ? ` · ${cot.nome}` : ''}{cot.status === 'finalizada' ? ' · final' : ''}
          </span>
          {parceiro?.vencedor && <Selo familia="ok" ponto={false}>Parceiro vencedor</Selo>}
        </div>
        {porParceiro && (
          <div className="acn-lic-formacao-parc">
            <label className="acn-label" htmlFor={`parc-${raizId}`}>Parceiro desta formação</label>
            <select id={`parc-${raizId}`} className="acn-input acn-lic-parc-sel" value={parceiroId} onChange={e => trocarParceiro(raizId, e.target.value)}>
              <option value="">— venda direta (sem parceiro) —</option>
              {parceiros.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </div>
        )}
        <table className="acn-lic-mini">
          <thead>
            <tr>
              <th className="esq">Lote</th>
              <th className="dir" title="Total do lote ÷ soma das quantidades dos itens">Valor unitário</th>
              <th className="dir">Valor do lote</th>
            </tr>
          </thead>
          <tbody>
            {est.lotes.map((l) => (
              <tr key={l.nome}>
                <td className="esq acn-forte">{l.nome}</td>
                <td className="dir">{brl(l.unit.totVendas)}</td>
                <td className="dir acn-forte acn-txt-info">{brl(l.total.totVendas)}</td>
              </tr>
            ))}
            {est.lotes.length > 1 && (
              <tr className="total">
                <td className="esq acn-forte">Total</td>
                <td />
                <td className="dir acn-forte acn-txt-info">{brl(est.geral.totVendas)}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    );
  });
  return <>{blocos}{avisoDeOutroSetor}</>;
}

const OBS_DO_STATUS = 'Observação da mudança de status';
type PropsDaLicitacaoModal = {
  licit: Licitacao; currentUser: UsuarioLogado; onClose: () => void; onRefresh: () => void | Promise<void>; onExcluir?: () => void;
  fecharRef?: React.MutableRefObject<(() => void) | null>; instrumentos?: Instrumento[]; instrumentosLidos?: boolean; verValores?: boolean;
  aoCadastrarInstrumento?: () => void; aoAbrirInstrumento?: (i: Instrumento) => void;
};
export function LicitacaoModal({ licit: licitProp, currentUser, onClose, onRefresh, onExcluir, fecharRef, instrumentos = [], instrumentosLidos = true, verValores = true, aoCadastrarInstrumento, aoAbrirInstrumento }: PropsDaLicitacaoModal) {
  const [licit, setLicit] = useState<Licitacao>(licitProp);
  // L2 (30/11/2026, PLANO_LICITACOES_CONTRATOS.md): com ata ou contrato cadastrado, o instrumento passa a mandar na empresa, no prazo e no fluxo de entrega (decisão do usuário): aqui eles ficam só para
  // consulta e o "Salvar Alterações" não os regrava. A licitação com instrumento também não volta de fase nem se exclui (o instrumento nasceu do resultado dela).
  const listaDeInstrumentos: Instrumento[] = instrumentos;
  const herdadoTravado = listaDeInstrumentos.length > 0;

  // Marcadores têm estado PRÓPRIO. `licit` acima é uma cópia tirada só na
  // abertura do card e nunca é atualizada, então ler os marcadores dele dava
  // dois defeitos: (1) o botão não acendia ao clicar — só ao fechar e abrir de
  // novo; (2) perda de dado — marcar "Em Recurso" e depois "Pegar ATA"
  // gravava só "Pegar ATA", porque o segundo clique partia da lista congelada.
  // O ref guarda sempre a lista mais recente, mesmo com cliques seguidos antes
  // de o React re-renderizar.
  // A coluna é jsonb: um valor que não seja lista (objeto, texto) derrubaria
  // a tela. Hoje os 59 registros são listas, mas um só fora do formato basta.
  const marcadoresIniciais = Array.isArray(licitProp?.marcadores) ? licitProp.marcadores : [];
  const [marcadores, setMarcadores] = useState<string[]>(marcadoresIniciais);
  const marcadoresRef = useRef<string[]>(marcadoresIniciais);
  // Gravações em fila: duas requisições em paralelo podem chegar ao banco fora
  // de ordem, e a mais antiga sobrescreveria a mais nova.
  const filaMarcadoresRef = useRef<Promise<unknown>>(Promise.resolve());

  // ── auditoria/colaboração (mesmo padrão do CRM, ver AuditSystem.tsx) ───────
  const { camposNaoLidos, naoLidos } = useUnreadChanges('licitacoes', licit?.id, currentUser);
  // Um item de lista (comentário, documento) é "não lido" se existe uma linha em
  // audit_log com metadata.ref_id apontando pro id dele — ver salvarAndamento/
  // salvarDoc/SubQuadroDocumentos.salvar, que gravam esse vínculo ao salvar.
  const itemNaoLido = (itemId: string) => naoLidos.some((n) => n.metadata?.ref_id === itemId);
  const marcarComoLidoAudit = useMarkAsRead('licitacoes', licit?.id, currentUser);
  // Caixa de destaque sutil em volta do campo inteiro (rótulo + input) quando ele
  // mudou e ainda não foi visto por este usuário — mesma receita do CRM.
  const campoCls = (field: string, extra = '') =>
    'acn-lic-campo' + (extra ? ' ' + extra : '') + (camposNaoLidos.has(field) ? ' nao-lido' : '');
  // Fecha o modal marcando como lido — nunca automaticamente no mount, só ao
  // sair da tela. O card na lista (useUnreadMap) se limpa sozinho via Realtime
  // em entity_views, sem precisar de callback direto pra cá.
  const fecharModal = () => { marcarComoLidoAudit(); onClose(); };
  // 26/11/2026 (Fase 3 do plano de endereços): quando o endereço manda fechar a janela (o Voltar do navegador), a tela tem de fazer o mesmo que o X faz, marcar como lido:
  // por isso a tela guarda esta função aqui, em vez de só esvaziar a licitação aberta
  if (fecharRef) fecharRef.current = fecharModal;

  // ── Resize do painel ──────────────────────────────────────────────────────
  const [leftWidth, setLeftWidth] = useState(40);
  // dividido / só formulário / só abas — ver ModoSplit.tsx (esconde sem desmontar)
  const [modoSplit, setModoSplit, janelaEstreita] = useModoSplit('licitacao', licit.id);
  const estSplit = estilosSplit(modoSplit, leftWidth, 260);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragStartX = useRef(0);
  const dragStartWidth = useRef(0);

  // ── Minimizar ─────────────────────────────────────────────────────────────
  const [minimized, setMinimized] = useState(false);

  // ── LEFT FORM ─────────────────────────────────────────────────────────────
  const [formEdit, setFormEdit] = useState<Livre>({
    ...licit,
    data_limite_esclarecimentos: utcParaInputBR(licit.data_limite_esclarecimentos!),
    data_limite_proposta:        utcParaInputBR(licit.data_limite_proposta!),
    data_disputa:                utcParaInputBR(licit.data_disputa!),
    data_limite_analise_tecnica: utcParaInputBR(licit.data_limite_analise_tecnica!),
  });
  const [salvandoForm, setSalvandoForm] = useState(false);
  const setF = (k: string, v: unknown) => setFormEdit((f) => ({ ...f, [k]: v }));

  // L1 (30/11/2026): o Esc só fecha direto se não há nada por salvar; desde 27/12/2026 (pedido do Matheus) o X, o Fechar e o Voltar também perguntam, e a pergunta vale para a janela toda.
  // `epp` e `temperatura` gravam na hora (cada clique), então não contam como "por salvar". `formSalvoRef` é o retrato do formulário na abertura e depois de cada "Salvar Alterações".
  const retratoDoForm = (f: Livre): string => JSON.stringify({ ...f, epp: undefined, temperatura: undefined });
  const formSalvoRef = useRef<string>('');
  if (!formSalvoRef.current) formSalvoRef.current = retratoDoForm(formEdit);
  usePorGravar('Dados da licitação', () => retratoDoForm(formEdit) !== formSalvoRef.current, salvandoForm);
  const pedirParaFechar = async () => { if (await podeSairSemGravar()) fecharModal(); };
  useJanelaDialogo(containerRef, { ativo: !minimized, aoPedirFechar: pedirParaFechar });

  // ── Áreas livres ──────────────────────────────────────────────────────────
  // Vindo da lista, a licitação chega sem areas_livres (pesado) — busca aqui.
  // Enquanto não chegou fica null e a Área Livre não aparece: salvar sobre um
  // objeto vazio apagaria o texto das outras áreas.
  const [areasLivres, setAreasLivres] = useState<AreasLivres | null>(licitProp.areas_livres === undefined ? null : (licitProp.areas_livres || {}));
  const [erroAreas, setErroAreas] = useState('');
  useEffect(() => {
    if (licitProp.areas_livres !== undefined) return;
    let vivo = true;
    supabase.from('licitacoes').select('areas_livres').eq('id', licitProp.id).maybeSingle()
      .then(({ data, error }) => {
        if (!vivo) return;
        // 7.61: a leitura que falhava virava "{}" — exatamente o que o comentário acima manda evitar: o próximo salvamento da Área Livre
        // gravava um objeto sem as outras áreas e APAGAVA o texto delas. Falhou, fica null e a Área Livre não abre.
        if (error) { setErroAreas(error.message); return; }
        setErroAreas('');
        setAreasLivres(data?.areas_livres || {});
      });
    return () => { vivo = false; };
  }, [licitProp.id]);

  // ── ANDAMENTO — agora fixo abaixo do formulário da esquerda, não é mais aba ─
  const [andDocs, setAndDocs] = useState<Livre[]>([]);
  const [andDocsLegacy, setAndDocsLegacy] = useState<Livre[]>([]);
  const [loadingAndDocs, setLoadingAndDocs] = useState(false);
  const [novoText, setNovoText] = useState('');
  const [novoAnexoFiles, setNovoAnexoFiles] = useState<File[]>([]);
  const [salvandoAndamento, setSalvandoAndamento] = useState(false);
  const [editandoDocId, setEditandoDocId] = useState<string|null>(null);
  const [editandoDocTexto, setEditandoDocTexto] = useState('');
  const novoAnexoRef = useRef<HTMLInputElement>(null);
  usePorGravar('Nova atualização do andamento', temTextoRico(novoText) || novoAnexoFiles.length > 0, salvandoAndamento);
  const edicaoAberta = editandoDocId ? andDocs.find(x => x.id === editandoDocId) : null;
  usePorGravar('Edição de uma atualização do andamento', !!editandoDocId && !mesmoTextoRico(editandoDocTexto, edicaoAberta?.conteudo));
  // Recolhido por padrão, mesmo padrão hide/show de CONTATOS DO PROCESSO —
  // histórico é consulta ocasional, não precisa ocupar espaço sempre.
  const [historicoExpandido, setHistoricoExpandido] = useState(false);

  // ── RIGHT PANEL ───────────────────────────────────────────────────────────
  const [tabDir, setTabDir] = useState<string>('processo');
  // A Formação de Preços continua montada (escondida) depois de aberta: trocar
  // de aba desmontava o componente e a edição ainda não salva (ex.: markup) sumia.
  const [formacaoMontada, setFormacaoMontada] = useState(false);
  useEffect(() => { if (tabDir === 'formacao_precos') setFormacaoMontada(true); }, [tabDir]);
  const [docs, setDocs] = useState<Livre[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [salvandoDoc, setSalvandoDoc] = useState(false);
  const [uploadDesc, setUploadDesc] = useState('');
  const uploadRef = useRef<HTMLInputElement>(null);
  usePorGravar('Arquivo ou legenda ainda não adicionado', uploadFiles.length > 0 || !!uploadDesc.trim(), salvandoDoc);

  // ── Abas destacadas (alteração desde a última vez que o usuário abriu a aba)
  const [abaAlteracoes, setAbaAlteracoes] = useState<Record<string,string>>({}); // categoria -> última alteração
  const [abaLidoEm, setAbaLidoEm] = useState<Record<string,string>>({});         // categoria -> última leitura do usuário

  // ── Status / fluxo ────────────────────────────────────────────────────────
  const [showModalSolicitar, setShowModalSolicitar] = useState(false);
  const [showAcoesVencida, setShowAcoesVencida] = useState(false);
  const [modalCompraAberto, setModalCompraAberto] = useState(false);
  const [pedidoEmitido, setPedidoEmitido] = useState<string|null>(null);
  const [salvando, setSalvando] = useState(false);
  const [obsEncerramento, setObsEncerramento] = useState('');
  usePorGravar(OBS_DO_STATUS, temTextoRico(obsEncerramento));
  const [confirmStatus, setConfirmStatus] = useState<string|null>(null);
  // parceiros da licitação (22/10/2026): lista, erro de leitura e o vencedor escolhido na janela "Mover para Vencida"
  const [parceiros, setParceiros] = useState<Livre[]>([]);
  const [erroParceiros, setErroParceiros] = useState('');
  const [vencedorSel, setVencedorSel] = useState('');   // id do parceiro, 'direta' (sem parceiro) ou '' (ainda não escolheu)
  const carregarParceiros = useCallback(async () => {
    const { data, error } = await supabase.from('licitacao_parceiros').select('*').eq('licitacao_id', licit.id).order('criado_em').order('id');
    if (error) { setErroParceiros(error.message); return; }   // a lista que já estava na tela fica
    setErroParceiros('');
    setParceiros(data || []);
  }, [licit.id]);
  useEffect(() => { carregarParceiros(); }, [carregarParceiros]);
  // grava o vencedor (null = venda direta, nenhum parceiro marcado): limpa o anterior antes, porque só pode haver um por licitação. Devolve a mensagem de erro, ou null.
  const gravarVencedor = async (parceiroId: string | null): Promise<string | null> => {
    const { error: e1 } = await supabase.from('licitacao_parceiros').update({ vencedor: false }).eq('licitacao_id', licit.id).eq('vencedor', true);
    if (e1) return e1.message;
    if (parceiroId) {
      const r2 = await supabase.from('licitacao_parceiros').update({ vencedor: true }).eq('id', parceiroId).select('id');
      const e2 = erroDaGravacao(r2);   // L0b: parceiro que não existe mais devolvia "ok, 0 linhas" e a tela dizia que o vencedor foi gravado
      if (e2) return e2;
    }
    await carregarParceiros();
    return null;
  };
  const trocarVencedor = async (parceiroId: string | null) => {
    const erroV = await gravarVencedor(parceiroId);
    if (erroV) alert('Não foi possível gravar o parceiro vencedor: ' + erroV);
  };
  // 7.61: uma ação por vez nos botões que gravam — o estado `salvando` só muda no desenho seguinte e o clique duplo gravava duas vezes
  const emAcao = useRef(new Set<string>());
  const umaVez = <A extends unknown[], R>(chave: string, fn: (...a: A) => Promise<R>) => async (...args: A) => {
    if (emAcao.current.has(chave)) return;
    emAcao.current.add(chave);
    try { return await fn(...args); } finally { emAcao.current.delete(chave); }
  };
  const [erroDocs, setErroDocs] = useState('');
  const [erroAndamento, setErroAndamento] = useState('');

  const isAdmin = true;
  const isAnalista = true;
  const podeExcluirAnexos = currentUser?.pode_deletar_anexos === true || isAdmin;

  // ── Drag resize ───────────────────────────────────────────────────────────
  const onDividerMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    dragStartX.current = e.clientX;
    dragStartWidth.current = leftWidth;
  };

  useEffect(() => {
    if (!isDragging) return;
    const handleMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      const containerW = containerRef.current.getBoundingClientRect().width;
      const dx = e.clientX - dragStartX.current;
      const newW = Math.min(70, Math.max(25, dragStartWidth.current + (dx / containerW) * 100));
      setLeftWidth(newW);
    };
    const handleUp = () => setIsDragging(false);
    document.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseup', handleUp);
    return () => { document.removeEventListener('mousemove', handleMove); document.removeEventListener('mouseup', handleUp); };
  }, [isDragging]);

  // ── Fetch docs (abas de documentos) ──
  const fetchDocs = useCallback(async () => {
    setLoadingDocs(true);
    const { data, error } = await supabase.from('licitacao_documentos')
      .select('*').eq('licitacao_id', licit.id).eq('categoria', tabDir)
      .order('criado_em', { ascending: false });
    if (error) { setErroDocs(error.message); setLoadingDocs(false); return; }   // 7.61: lia como "nenhum documento"
    setErroDocs('');
    setDocs(data || []);
    setLoadingDocs(false);
  }, [licit.id, tabDir]);

  useEffect(() => { fetchDocs(); }, [fetchDocs]);

  // ── Fetch Andamento (sempre visível, abaixo do formulário — não é mais aba) ─
  const fetchAndamento = useCallback(async () => {
    setLoadingAndDocs(true);
    const [novosRes, legacyRes] = await Promise.all([
      supabase.from('licitacao_documentos').select('*')
        .eq('licitacao_id', licit.id).eq('categoria', 'andamento')
        .order('criado_em', { ascending: false }),
      supabase.from('licitacao_anexos').select('*')
        .eq('licitacao_id', licit.id).eq('tipo', 'andamento')
        .order('criado_em', { ascending: false }),
    ]);
    if (novosRes.error || legacyRes.error) { setErroAndamento((novosRes.error || legacyRes.error)!.message); setLoadingAndDocs(false); return; }   // 7.61: lia como "nenhum andamento"
    setErroAndamento('');
    setAndDocs(novosRes.data || []);
    setAndDocsLegacy(legacyRes.data || []);
    setLoadingAndDocs(false);
  }, [licit.id]);

  useEffect(() => { fetchAndamento(); }, [fetchAndamento]);

  // Recarrega docs/andamento se um registro excluído foi restaurado via
  // Ctrl+Z (UndoToast) — inclui licitacao_anexos (formato legado).
  useEffect(() => {
    const onRestaurado = (e: CustomEvent) => {
      if (['licitacao_documentos','licitacao_anexos'].includes(e.detail?.tabela)) { fetchDocs(); fetchAndamento(); }
    };
    window.addEventListener('acn:undo-restaurado', onRestaurado as EventListener);
    return () => window.removeEventListener('acn:undo-restaurado', onRestaurado as EventListener);
  }, [fetchDocs, fetchAndamento]);

  // ── Fetch alterações por aba (destaque na barra de abas) ────────────────────
  const fetchAbaAlteracoes = useCallback(async () => {
    const [docsRes, leiturasRes] = await Promise.all([
      supabase.from('licitacao_documentos')
        .select('categoria, criado_em, atualizado_em')
        .eq('licitacao_id', licit.id)
        .in('categoria', TABS_DESTACAVEIS),
      currentUser?.email
        ? supabase.from('registro_leituras')
            .select('registro_id, lido_em')
            .eq('tabela', 'licitacao_aba')
            .eq('usuario_email', currentUser.email)
            .in('registro_id', TABS_DESTACAVEIS.map(c => `${licit.id}:${c}`))
        : Promise.resolve({ data: [] }),
    ]);
    const maxPorCategoria: Record<string,string> = {};
    (docsRes.data || []).forEach((d) => {
      const ts = d.atualizado_em || d.criado_em;
      if (!ts) return;
      if (!maxPorCategoria[d.categoria] || new Date(ts) > new Date(maxPorCategoria[d.categoria])) {
        maxPorCategoria[d.categoria] = ts;
      }
    });
    const lidoMap: Record<string,string> = {};
    (leiturasRes.data || []).forEach((r) => {
      const cat = r.registro_id.split(':')[1];
      lidoMap[cat] = r.lido_em!;
    });
    setAbaAlteracoes(maxPorCategoria);
    setAbaLidoEm(lidoMap);
  }, [licit.id, currentUser?.email]);

  useEffect(() => { fetchAbaAlteracoes(); }, [fetchAbaAlteracoes]);

  const isAbaDestacada = (key: string) => {
    const alterado = abaAlteracoes[key];
    if (!alterado) return false;
    const lido = abaLidoEm[key];
    if (!lido) return true;
    return new Date(alterado) > new Date(lido);
  };

  const marcarAbaLida = async (key: string) => {
    if (!TABS_DESTACAVEIS.includes(key) || !currentUser?.email || !isAbaDestacada(key)) return;
    const agora = new Date().toISOString();
    await supabase.from('registro_leituras').upsert({
      tabela: 'licitacao_aba',
      registro_id: `${licit.id}:${key}`,
      usuario_email: currentUser.email,
      lido_em: agora,
    }, { onConflict: 'tabela,registro_id,usuario_email' });
    setAbaLidoEm(prev => ({ ...prev, [key]: agora }));
  };

  // Marca a aba ativa como lida sempre que ela tiver alteração pendente — cobre
  // tanto a aba padrão ao abrir o modal (nunca passa pelo onClick da aba) quanto
  // uma alteração feita nela mesma enquanto o usuário está com ela aberta.
  useEffect(() => { marcarAbaLida(tabDir); }, [tabDir, abaAlteracoes]);

  // 26/10/2026 (pedido do usuário): a licitação não é salva nem muda de etapa sem o contato do cliente (nome e telefone ou e-mail). Lê os contatos NO BANCO na hora (o painel ao lado
  // pode estar recolhido ou desatualizado); leitura recusada não vale como "tem" nem como "não tem": avisa e não segue. Sem contato, abre o formulário de novo contato.
  const exigirContatoDaLicitacao = async (acao: string): Promise<boolean> => {
    const r = await lerContatosDaLicitacao(supabase, licit.id);
    if (r.erro) { alert(`Não foi possível conferir os contatos da licitação (${r.erro}). Tente de novo.`); return false; }
    if (!licitacaoTemContato(r.contatos)) {
      alert(mensagemLicitacaoSemContato(acao));
      window.dispatchEvent(new CustomEvent('acn:licitacao-contatos-abrir', { detail: { id: licit.id } }));
      return false;
    }
    return true;
  };

  // ── Salvar form esquerdo ──────────────────────────────────────────────────
  const salvarForm = umaVez('form', async () => {
    // Barra data absurda antes de gravar (digito a mais no ano)
    // 22/10/2026 (pedido do usuário): as licitações mantêm só as datas de Proposta e de Disputa; Esclarecimentos/Impugnação e Análise Técnica saíram da tela
    // (os valores já gravados continuam no banco, intactos)
    const camposData: [string,string][] = [
      ['data_limite_proposta','Limite de Proposta'],
      ['data_disputa','Data da Disputa'],
    ];  // Prazo de Entrega agora é texto livre
    for (const [campo, rotulo] of camposData) {
      if (dataForaDeFaixa(formEdit[campo])) {
        alert(`${rotulo}: ano fora da faixa (${ANO_MIN}–${ANO_MAX}). Confira se não sobrou um dígito a mais.`);
        return;
      }
    }
    if (!await exigirContatoDaLicitacao('salvar as alterações')) return;
    setSalvandoForm(true);
    const agora = new Date().toISOString();
    // areas_livres e marcadores são salvos por caminhos próprios (AreaLivre.salvarConteudo
    // e toggleMarcador) direto no banco — formEdit é uma cópia tirada só na abertura do
    // modal e nunca é resincronizada, então incluir esses campos aqui sobrescreveria
    // qualquer alteração feita por esses outros caminhos com o valor antigo do mount.
    // as datas de Esclarecimentos e de Análise Técnica saíram da tela (22/10/2026): ficam FORA do que se grava, para o salvamento não regravar (nem converter de fuso) o valor antigo
    const { _cliente_id, _cliente_obj, historico, status, criado_em, criado_por, id, areas_livres, marcadores, obs_encerramento: _obs, data_limite_esclarecimentos: _esc, data_limite_analise_tecnica: _ana, ...editaveis } = formEdit;   // a observação do status grava com ele (mudarStatus)
    const novoRow = {
      ...editaveis,
      data_limite_proposta:        inputBRParaUtc(editaveis.data_limite_proposta),
      data_disputa:                inputBRParaUtc(editaveis.data_disputa),
      prazo_entrega: (editaveis.prazo_entrega || '').trim() || null,   // texto livre (ex.: 30 dias após o empenho)
      // campo de valor apagado = sem valor (antes ia texto vazio e o banco recusava o salvamento)
      ...Object.fromEntries(Object.keys(editaveis).filter(k => k.startsWith('valor_'))
        .map(k => [k, editaveis[k] === '' || editaveis[k] == null ? null : Number(editaveis[k])])),
      atualizado_em: agora,
    } as Livre;
    const doInstrumento = herdadoTravado ? ['faturamento_empresa', 'fluxo_entrega', 'prazo_entrega', 'destino_cidade', 'destino_uf', 'destino_cep'] : [];
    for (const k of doInstrumento) delete novoRow[k];   // L2: quem manda é o instrumento
    const msgErroSalvar = erroDaGravacao(await supabase.from('licitacoes').update(novoRow as any).eq('id', licit.id).select('id')); // any-ok: objeto montado em tempo de execução (só as colunas editáveis)
    if (msgErroSalvar) { alert('Erro ao salvar: ' + msgErroSalvar); }
    else {
      logChange({ module: 'licitacoes', entityType: 'licitacoes', entityId: licit.id, changeType: 'UPDATE',
        oldRow: licit, newRow: { ...licit, ...novoRow }, user: currentUser });
      // o que está na tela agora é o que foi gravado; o que é do instrumento não se grava aqui, então volta ao que está no banco
      const doBanco = Object.fromEntries(doInstrumento.map(k => [k, (licitProp as Record<string, unknown>)[k]]));
      if (doInstrumento.length) setFormEdit(f => ({ ...f, ...doBanco }));   // só esses campos: o que se digitou enquanto gravava continua, e continua por salvar
      formSalvoRef.current = retratoDoForm({ ...formEdit, ...doBanco });
      mostrarAviso('Alterações salvas.', 'ok');
      onRefresh();
    }
    setSalvandoForm(false);
  });

  // ── Salvar nova atualização de Andamento ────────────────────────────────────
  const salvarAndamento = umaVez('andamento', async () => {
    if (!novoText.trim() && novoAnexoFiles.length === 0) return;
    setSalvandoAndamento(true);
    const agora = new Date().toISOString();
    const autor = currentUser?.nome || currentUser?.email || 'Usuário';
    try {
      let primeiroAnexoUrl: string|null = null;
      let primeiroAnexoNome: string|null = null;
      // upload primeiro arquivo (principal)
      if (novoAnexoFiles.length > 0) {
        primeiroAnexoUrl = await uploadAnexo(novoAnexoFiles[0], licit.id, 'andamento');
        primeiroAnexoNome = novoAnexoFiles[0].name;
        // 7.61: o envio que falhava devolvia vazio e o andamento era gravado com o nome do arquivo e SEM o arquivo
        if (!primeiroAnexoUrl) { alert('O envio do arquivo "' + primeiroAnexoNome + '" falhou: ' + motivoDoUltimoEnvio() + '\n\nO andamento NÃO foi gravado — corrija e tente de novo.'); return; }
      }
      const { data: novoAndamento, error } = await supabase.from('licitacao_documentos').insert([{
        licitacao_id: licit.id, categoria: 'andamento',
        nome: 'Andamento', conteudo: novoText.trim(),
        anexo_url: primeiroAnexoUrl, anexo_nome: primeiroAnexoNome,
        criado_por: currentUser?.email, criado_por_nome: autor, criado_em: agora,
      }]).select('id').single();
      // 7.61: o erro só era conferido DEPOIS de registrar no histórico e de gravar os arquivos extras — com o andamento recusado,
      // o histórico dizia que ele existia e os extras ficavam soltos. Agora para aqui.
      if (error) { alert('Erro: ' + error.message); return; }
      logChange({ module: 'licitacoes', entityType: 'licitacoes', entityId: licit.id, changeType: 'UPDATE',
        oldRow: { andamento: null }, newRow: { andamento: novoText.trim().slice(0, 120) }, user: currentUser,
        metadata: { ref_id: novoAndamento?.id } });
      // uploads adicionais (arquivos extras sem texto)
      const falhasExtras: string[] = [];
      for (let i = 1; i < novoAnexoFiles.length; i++) {
        const url = await uploadAnexo(novoAnexoFiles[i], licit.id, 'andamento');
        if (!url) { falhasExtras.push(novoAnexoFiles[i].name + ' (' + motivoDoUltimoEnvio() + ')'); continue; }
        const { error: erroExtra } = await supabase.from('licitacao_documentos').insert([{
          licitacao_id: licit.id, categoria: 'andamento',
          nome: 'Andamento', conteudo: null,
          anexo_url: url, anexo_nome: novoAnexoFiles[i].name,
          criado_por: currentUser?.email, criado_por_nome: autor, criado_em: agora,
        }]);
        if (erroExtra) falhasExtras.push(novoAnexoFiles[i].name + ' (' + erroExtra.message + ')');
      }
      if (falhasExtras.length) alert('O andamento foi gravado, mas estes arquivos NÃO foram anexados: ' + falhasExtras.join('; ') + '.');
      {
        await salvarMencoes({
          texto:             novoText.trim(),
          mencionanteId:     String(currentUser?.id || ''),
          mencionanteNome:   autor,
          contexto:          'licitacao',
          contextoId:        licit.id,
          contextoDescricao: licit.nome_projeto || licit.numero || '',
          campo:             'andamento',
          abaDestino:        'licitacoes',
        });
        setNovoText('');
        setNovoAnexoFiles([]);
        if (novoAnexoRef.current) novoAnexoRef.current.value = '';
      }
      await fetchAndamento();
    } finally {
      setSalvandoAndamento(false);
    }
  });

  // ── Editar andamento existente ────────────────────────────────────────────
  // Regra de 07/10/2026 (decidida com o usuário, igual à do Comercial): só o AUTOR da atualização e quem tem a marca DEV editam; a edição guarda quem e quando (editado_em/editado_por) para a marca
  // "editada". Antes qualquer pessoa que abrisse a licitação editava o texto de outra, sem deixar rastro.
  const salvarEdicaoAndamento = umaVez('edicao-andamento', async () => {
    if (!editandoDocId) return;
    const alvo = andDocs.find((x) => x.id === editandoDocId);
    if (alvo && !podeEditarAtualizacao(currentUser, alvo.criado_por_nome, alvo.criado_por)) { alert('Só quem escreveu a atualização (ou a equipe DEV) pode editá-la.'); return; }
    const agoraEd = new Date().toISOString();
    const { error } = await supabase.from('licitacao_documentos')
      .update({ conteudo: editandoDocTexto, atualizado_em: agoraEd, editado_em: agoraEd, editado_por: currentUser?.nome || currentUser?.email || 'Usuário' })
      .eq('id', editandoDocId);
    if (error) { alert('Erro: ' + error.message); return; }
    await salvarMencoes({
      texto:             editandoDocTexto,
      mencionanteId:     String(currentUser?.id || ''),
      mencionanteNome:   currentUser?.nome || currentUser?.email || 'Usuário',
      contexto:          'licitacao',
      contextoId:        licit.id,
      contextoDescricao: licit.nome_projeto || licit.numero || '',
      campo:             'andamento',
      abaDestino:        'licitacoes',
    });
    setEditandoDocId(null);
    setEditandoDocTexto('');
    fetchAndamento();
  });

  // ── Excluir entrada de Andamento ────────────────────────────────────────────
  const excluirAndamentoDoc = async (id: string, tabela: 'licitacao_documentos'|'licitacao_anexos') => {
    if (!podeExcluirAnexos) { alert('Você não tem permissão para excluir arquivos.'); return; }
    if (!await confirmar('Remover este registro?')) return;
    const excluiu = await umaVez('exclusao-' + id, () => excluirComUndo(tabela, id, currentUser?.nome || currentUser?.email, 'Registro de andamento'))();
    if (excluiu && id === editandoDocId) { setEditandoDocId(null); setEditandoDocTexto(''); }   // era a que estava em edição: não há mais o que salvar
    fetchAndamento();
  };

  // ── Salvar novo doc nas demais abas ─────────────────────────────────────────
  const salvarDoc = umaVez('doc', async () => {
    if (uploadFiles.length === 0 && !uploadDesc.trim()) return;
    setSalvandoDoc(true);
    const falhas: string[] = [];
    const agora = new Date().toISOString();
    const autor = currentUser?.nome || currentUser?.email || 'Usuário';
    try {
      if (uploadFiles.length === 0 && uploadDesc.trim()) {
        // só texto, sem arquivo
        const { data: novoDoc, error } = await supabase.from('licitacao_documentos').insert([{
          licitacao_id: licit.id, categoria: tabDir,
          nome: uploadDesc.slice(0,80) || 'Documento',
          url: null, conteudo: uploadDesc.trim(),
          criado_por: currentUser?.email, criado_por_nome: autor, criado_em: agora,
        }]).select('id').single();
        if (error) { alert('Erro: ' + error.message); return; }   // o texto fica na caixa
        logChange({ module: 'licitacoes', entityType: 'licitacoes', entityId: licit.id, changeType: 'UPDATE',
          oldRow: { [tabDir]: null }, newRow: { [tabDir]: (uploadDesc.slice(0,80) || 'Documento') }, user: currentUser,
          formatters: { [tabDir]: (v: string) => v ? `📎 ${v}` : '—' }, metadata: { ref_id: novoDoc?.id } });
      } else {
        // upload de cada arquivo
        for (const file of uploadFiles) {
          const url = await uploadAnexo(file, licit.id, tabDir);
          // 7.61: o envio que falhava devolvia vazio e o documento era registrado SEM arquivo; o erro de gravação também era ignorado
          if (!url) { falhas.push(file.name + ' (' + motivoDoUltimoEnvio() + ')'); continue; }
          const { data: novoDoc, error: erroDoc } = await supabase.from('licitacao_documentos').insert([{
            licitacao_id: licit.id, categoria: tabDir,
            nome: file.name, url,
            conteudo: uploadDesc.trim() || null,
            criado_por: currentUser?.email, criado_por_nome: autor, criado_em: agora,
          }]).select('id').single();
          if (erroDoc) { falhas.push(file.name + ' (' + erroDoc.message + ')'); continue; }
          logChange({ module: 'licitacoes', entityType: 'licitacoes', entityId: licit.id, changeType: 'UPDATE',
            oldRow: { [tabDir]: null }, newRow: { [tabDir]: file.name }, user: currentUser,
            formatters: { [tabDir]: (v: string) => v ? `📎 ${v}` : '—' }, metadata: { ref_id: novoDoc?.id } });
        }
      }
      if (falhas.length) alert('Estes arquivos NÃO foram anexados: ' + falhas.join('; ') + '.');
      setUploadFiles([]);
      setUploadDesc('');
      if (uploadRef.current) uploadRef.current.value = '';
      await fetchDocs();
      await fetchAbaAlteracoes();
    } finally {
      setSalvandoDoc(false);
    }
  });

  // ── Excluir doc ───────────────────────────────────────────────────────────
  const excluirDoc = async (id: string, tabela: 'licitacao_documentos'|'licitacao_anexos') => {
    if (!podeExcluirAnexos) { alert('Você não tem permissão para excluir arquivos.'); return; }
    if (!await confirmar('Remover este registro?')) return;
    await umaVez('exclusao-' + id, () => excluirComUndo(tabela, id, currentUser?.nome || currentUser?.email, 'Documento/anexo'))();
    fetchDocs();
    fetchAbaAlteracoes();
  };

  // ── Mudar status ──────────────────────────────────────────────────────────
  const mudarStatus = umaVez('status', async (novoStatus: string) => {
    // com parceiros na licitação, quem marca Vencida escolhe o parceiro vencedor (ou "venda direta"); sem escolha não confirma (22/10/2026)
    const exigeVencedor = novoStatus === 'Vencida' && parceiros.length > 0;
    if (exigeVencedor && !vencedorSel) { alert('Escolha o parceiro vencedor (ou "Venda direta") antes de confirmar.'); return; }
    // 26/10/2026: sem o contato do cliente a licitação não muda de etapa — menos para Perdida e Descartada, que encerram sem negócio
    if (!STATUS_QUE_NAO_PEDEM_CONTATO.includes(novoStatus) && !await exigirContatoDaLicitacao(`mudar o status para "${novoStatus}"`)) return;
    // menos na Vencida, mudar o status fecha a janela: o que falta salvar iria junto, sem aviso
    if (novoStatus !== 'Vencida' && !await podeSairSemGravar({ menos: OBS_DO_STATUS, motivo: 'Mudar o status fecha esta janela.' })) return;
    setSalvando(true);
    const agora = new Date().toISOString();
    const nomeVencedor = exigeVencedor ? (vencedorSel === 'direta' ? 'venda direta (sem parceiro)' : parceiros.find((p) => p.id === vencedorSel)?.nome || '') : '';
    // L0b (30/11/2026): o histórico é lido de novo do banco. `licit` é a cópia tirada na abertura da janela: partir dela apagava as entradas que outra pessoa (ou "OP lançada") tivesse acrescentado depois
    const { data: atualHist, error: erroLerHist } = await supabase.from('licitacoes').select('historico').eq('id', licit.id).maybeSingle();
    if (erroLerHist || !atualHist) { alert('Não foi possível ler o histórico da licitação antes de mudar o status (' + (erroLerHist?.message || 'registro não encontrado') + '). Nada foi alterado.'); setSalvando(false); return; }
    const hist = [...(Array.isArray(atualHist.historico) ? atualHist.historico : []), { status: novoStatus, usuario: currentUser?.nome, data: agora,
      obs: [obsEncerramento || '', nomeVencedor ? `Parceiro vencedor: ${nomeVencedor}` : ''].filter(Boolean).join(' · ') }];
    const novoRow = { status: novoStatus, historico: hist, obs_encerramento: obsEncerramento || null, atualizado_em: agora };
    const erroStatus = erroDaGravacao(await supabase.from('licitacoes').update(novoRow as any).eq('id', licit.id).select('id')); // any-ok: objeto montado em tempo de execução (só as colunas editáveis)
    // 7.61: o erro era ignorado — a janela fechava como se a licitação tivesse mudado de status (inclusive "Vencida") e o histórico registrava a troca
    if (erroStatus) { alert('Não foi possível mudar o status para "' + novoStatus + '": ' + erroStatus); setSalvando(false); return; }
    logChange({ module: 'licitacoes', entityType: 'licitacoes', entityId: licit.id, changeType: 'UPDATE',
      oldRow: licit, newRow: { ...licit, ...novoRow }, user: currentUser });
    if (exigeVencedor) {
      // o status já mudou; se o vencedor não gravar, a pessoa escolhe de novo no quadro Parceiros (a janela fica aberta, no painel da vitória)
      const erroV = await gravarVencedor(vencedorSel === 'direta' ? null : vencedorSel);
      if (erroV) alert('A licitação foi marcada como Vencida, mas o parceiro vencedor NÃO foi gravado (' + erroV + '). Escolha de novo no quadro Parceiros.');
    }
    setVencedorSel('');
    setConfirmStatus(null);
    setObsEncerramento('');
    setSalvando(false);
    onRefresh();
    if (novoStatus === 'Vencida') { setShowAcoesVencida(true); } else { fecharModal(); }
  });

  // ── Emitir Pedido de Compra ───────────────────────────────────────────────
  // 05/10/2026: abre a MESMA solicitação de compra de todo o sistema (lista de itens, prioridade, anexos...). Antes gravava uma linha com o
  // número da licitação como "material" e quantidade 1, e quem precisava listar o material escrevia na descrição.
  const emitirPedidoCompra = () => setModalCompraAberto(true);
  const aoCriarCompraLicit = (r: Livre) => setPedidoEmitido(r.numero_pedido);

  // ── Toggle marcador ───────────────────────────────────────────────────────
  const alternar = (lista: string[], m: string) =>
    lista.includes(m) ? lista.filter(x => x !== m) : [...lista, m];

  // EPP fica no topo junto dos marcadores e grava na hora, como eles
  const alternarEpp = async () => {
    const novo = !formEdit.epp;
    setFormEdit((f) => ({ ...f, epp: novo }));
    const erro = erroDaGravacao(await supabase.from('licitacoes')
      .update({ epp: novo, atualizado_em: new Date().toISOString() }).eq('id', licit.id).select('id'));
    if (erro) {
      setFormEdit((f) => ({ ...f, epp: !novo }));
      alert('Não foi possível salvar o EPP: ' + erro);
      return;
    }
    onRefresh();
  };

  const trocarTemperatura = async (t: string) => {
    const nova = formEdit.temperatura === t ? null : t;   // clicar de novo limpa
    const antes = formEdit.temperatura || null;
    setFormEdit((f) => ({ ...f, temperatura: nova }));
    const erro = erroDaGravacao(await supabase.from('licitacoes')
      .update({ temperatura: nova, atualizado_em: new Date().toISOString() }).eq('id', licit.id).select('id'));
    if (erro) {
      setFormEdit((f) => ({ ...f, temperatura: antes }));
      alert('Não foi possível salvar a temperatura: ' + erro);
      return;
    }
    onRefresh();
  };

  const toggleMarcador = (m: string) => {
    const novos = alternar(marcadoresRef.current, m);
    marcadoresRef.current = novos;
    setMarcadores(novos);                       // acende/apaga NA HORA
    filaMarcadoresRef.current = filaMarcadoresRef.current.then(async () => {
      const erro = erroDaGravacao(await supabase.from('licitacoes')
        .update({ marcadores: novos, atualizado_em: new Date().toISOString() }).eq('id', licit.id).select('id'));
      if (erro) {
        // desfaz só este marcador, sem perder os outros cliques
        marcadoresRef.current = alternar(marcadoresRef.current, m);
        setMarcadores(marcadoresRef.current);
        alert('Não foi possível salvar o marcador "' + m + '": ' + erro);
        return;
      }
      onRefresh();                               // atualiza o card na lista
    });
  };

  const s = licit.status;
  // Vencida: entrega (fluxo, endereços) e o controle de contrato só existem aqui.
  // `licit` é a cópia da abertura; logo após marcar como Vencida o status dela
  // ainda é o antigo — por isso vale também o painel de ações da vitória.
  const ehVencida = s === 'Vencida' || showAcoesVencida;

  // ── Lançar OP a partir da licitação Vencida ───────────────────────────────
  // Pedido do usuário em 09/10/2026: a licitação Vencida segue o mesmo caminho do Comercial para criar a OP ("Lançar OP" do card: abre a Nova OP já preenchida, a pessoa
  // confere e salva). Antes só dava pelo "Contrato e Entregas", depois de cadastrar itens e pedidos — e nenhuma das 7 licitações vencidas de hoje tinha isso.
  // Decidido com o usuário: botão manual (não nasce sozinha); o PV é digitado na própria Nova OP (a licitação não tem campo de PV); a OP grava `licitacao_id`.
  // Daí saem a lista das OPs que esta licitação já gerou e o aviso antes de lançar uma segunda (como o "Lançar outra OP" do Comercial).
  const [novaOpAberta, setNovaOpAberta] = useState(false);
  // as duas janelas abrem dentro desta: o Voltar do navegador as fechava junto, sem perguntar
  const [opCriada, setOpCriada] = useState(false);   // criada a OP, a janela dela ainda fica aberta para os anexos
  usePorGravar('A OP que está sendo lançada', novaOpAberta && !opCriada);
  usePorGravar('O pedido de compra que está sendo feito', modalCompraAberto && !pedidoEmitido);
  const [opsDaLicit, setOpsDaLicit] = useState<string[]>([]);
  const lerOpsDaLicit = async (): Promise<string[] | null> => {
    const [a, b] = await Promise.all([
      supabase.from('oples').select('opl').eq('licitacao_id', licit.id),
      supabase.from('licitacao_pedidos').select('opl').eq('licitacao_id', licit.id).not('opl', 'is', null),
    ]);
    if (a.error || b.error) return null;
    const base = (x: Livre) => baseOplDe(x?.opl);   // lote (/01, /02…): conta pelo número base
    return [...new Set([...(a.data || []).map(base), ...(b.data || []).map(base)].filter(Boolean))].sort();
  };
  useEffect(() => {
    if (!ehVencida) return;
    let vivo = true;
    lerOpsDaLicit().then(l => { if (vivo && l) setOpsDaLicit(l); });
    return () => { vivo = false; };
  }, [licit.id, ehVencida]);
  const lancarOp = umaVez('lancar-op', async () => {
    const ja = await lerOpsDaLicit();
    // sem conseguir conferir se já existe OP, não abre (podia lançar em duplicidade)
    if (ja === null) { mostrarAviso('Não foi possível conferir as OPs desta licitação\nTente de novo em instantes.', 'erro'); return; }
    setOpsDaLicit(ja);
    if (ja.length) {
      const txt = ja.length === 1 ? `a OP ${ja[0]}` : `as OPs ${ja.join(', ')}`;
      if (!await confirmar(`Esta licitação já tem ${txt}.\n\nLançar mais uma OP para a mesma licitação?`)) return;
    }
    const f = formEdit;   // o valor atual do formulário (`licit` é a cópia da abertura)
    const fe = String(f.faturamento_empresa || '');
    const objeto = String(licit.tipo_objeto || licit.objeto_principal || '').trim();
    const prefill: Livre = {
      cliente_nome:   licit.nome_projeto || '',          // coluna legada: é o NOME DO ÓRGÃO (a mesma leitura do "Gerar OP" do pedido)
      origem_venda:   'licitacao',
      licitacao_id:   licit.id,                           // liga a OP à licitação e habilita "Carregar da formação oficial" nos itens vendidos
      fluxo_entrega:  f.fluxo_entrega || '',
      destino_cidade: f.destino_cidade || '', destino_uf: f.destino_uf || '', destino_cep: f.destino_cep || '',
      // "ACN e Detech" não diz qual das duas fatura: fica no padrão do formulário para a pessoa escolher
      ...(fe === 'ACN' || fe === 'Detech' ? { empresa: fe } : {}),
      // o prazo da licitação é texto livre ("30 dias após o empenho"), não data: vai nas observações, e a data da OP a pessoa informa
      observacoes: [`Licitação ${licit.numero || ''}`.trim(), objeto || null, f.prazo_entrega ? `Prazo da licitação: ${f.prazo_entrega}` : null].filter(Boolean).join(' · '),
    };
    try { localStorage.setItem('acn_nova_op_prefill', JSON.stringify(prefill)); } catch { /* o prefill é conveniência: se falhar, a Nova OP abre em branco */ }
    setNovaOpAberta(true);
  });
  const aoLancarOp = async (op: Opl) => {
    if (!op?.id) return;
    const base = baseOplDe(op.opl);
    // o histórico é lido de novo do banco: `licit` é a cópia da abertura e pode estar velha (ex.: a licitação acabou de virar Vencida nesta mesma janela)
    const { data: atual, error: errLer } = await supabase.from('licitacoes').select('historico').eq('id', licit.id).maybeSingle();
    if (errLer || !atual) {
      mostrarAviso(`A OP ${base} foi criada\nMas não deu para registrar no histórico da licitação${errLer ? ` (${errLer.message})` : ''}.`, 'atencao');
    } else {
      const agora = new Date().toISOString();
      const hist = [...(Array.isArray(atual.historico) ? atual.historico : []), { status: 'OP lançada', usuario: currentUser?.nome, data: agora, obs: `OP ${base}` }];
      const { error } = await supabase.from('licitacoes').update({ historico: hist, atualizado_em: agora }).eq('id', licit.id);
      if (error) mostrarAviso(`A OP ${base} foi criada\nMas não deu para registrar no histórico da licitação (${error.message}).`, 'atencao');
      else setLicit((l) => ({ ...l, historico: hist }));
    }
    const l = await lerOpsDaLicit();
    if (l) setOpsDaLicit(l);
    onRefresh();
  };
  const opsLancadas = opsDaLicit.length > 0 && (
    <div className="acn-lic-ops">
      <span className="acn-ajuda">OPs lançadas:</span>
      {opsDaLicit.map(n => <Selo key={n} familia="ok" ponto={false}>{n}</Selo>)}
    </div>
  );

  const botaoProximoStatus = () => {
    if (s === 'Aberta' && isAnalista) return { label:'Iniciar Andamento', next:'Em Andamento' };   // o foguete agora é o ícone do botão
    return null;
  };
  const btnProximo = botaoProximoStatus();

  // ── Voltar fase ──────────────────────────────────────────────────────────
  // Um registro finalizado pode precisar voltar (ex: Finalizada → Vencida,
  // Vencida → Em Andamento). Licitações não usa Kanban/gates de estágio como
  // o CRM — é status simples por botão, sem automação de banco amarrada à
  // troca, então retroceder é seguro (só grava mais uma entrada no histórico).
  const statusAnterior = (): string | null => {
    if (s === 'Em Andamento') return 'Aberta';
    if (['Vencida','Finalizada'].includes(s) && herdadoTravado) return null;   // L2: tem ata ou contrato cadastrado
    if (['Vencida','Finalizada','Perdida','Descartada','Suspenso'].includes(s)) return 'Em Andamento';
    return null;
  };
  const voltarFase = async () => {
    const anterior = statusAnterior();
    if (!anterior) return;
    // sem conseguir ler as atas e os contratos, não se sabe se a licitação pode voltar (leitura recusada nunca vale como "sem instrumento")
    if (['Vencida','Finalizada'].includes(s) && !instrumentosLidos) { alert('Não foi possível conferir se esta licitação já tem ata ou contrato. Tente de novo em instantes.'); return; }
    if (!await confirmar(`Voltar de "${s}" para "${anterior}"?`)) return;
    mudarStatus(anterior);
  };

  // ── Minimizado ────────────────────────────────────────────────────────────
  // 27/12/2026: a janela continua montada por baixo e só sai da vista; antes o que estava digitado nas partes de dentro (contato, parceiro, análise, legenda) se perdia ao minimizar
  const barraMinimizada = minimized && (
      <div className="acn-lic-min acn-vn">
        <div className="acn-lic-min-txt">
          <span className="acn-lic-min-st">{s}</span>
          <span className="acn-forte">{licit.numero} — {licit.nome_projeto}</span>
          <span className="acn-fraco">{licit.orgao}</span>
        </div>
        <div className="acn-lic-min-acoes">
          <Botao pequeno variante="primario" icone={mdiChevronUp} onClick={() => setMinimized(false)}>Restaurar</Botao>
          <Botao pequeno variante="discreto" icone={mdiClose} title="Fechar" aria-label="Fechar" onClick={pedirParaFechar} />
        </div>
      </div>
  );

  // ── Renderização principal ────────────────────────────────────────────────
  return (<>
    {barraMinimizada}
    <JanelaPorGravar tela="licitacoes" tipo="licitacao" id={licit.id} restaurar={() => setMinimized(false)} />
    <div className={minimized ? undefined : 'modal-overlay acn-vn acn-lic-overlay acn-lic-ov-card'} hidden={minimized}>
      <div ref={containerRef} className={'acn-lic-cont' + (isDragging ? ' arrastando' : '')}
        role={minimized ? undefined : 'dialog'} aria-modal={!minimized || undefined} aria-label={'Licitação ' + (licit.numero || licit.nome_projeto || '')} tabIndex={-1}>

        {/* ══ PAINEL ESQUERDO: Formulário ══ */}
        <div className="acn-lic-esq" style={estSplit.esquerda}>

          {/* Header */}
          <div className="acn-lic-cab" data-acn-familia={FAMILIA_STATUS_LICIT[s] || 'neutro'}>
            <div className="acn-lic-cab-info">
              <div className="acn-lic-cab-linha1"><SeloVn tom={tomDoStatus(s)}>{s}</SeloVn><span>{licit.classificacao} · {formEdit.faturamento_empresa||'ACN'}</span></div>
              {/* 22/10/2026 (pedido do usuário): o nome do órgão saiu do cabeçalho; ele continua no campo "Nome completo do Órgão" do formulário */}
              <div className="acn-lic-cab-titulo">{licit.numero}</div>
              <div className="acn-lic-cab-orgao">{licit.orgao}</div>
            </div>
            <div className="acn-lic-cab-acoes">
              <SeletorModoSplit modo={modoSplit} onModo={setModoSplit} estreita={janelaEstreita} />
              <Botao variante="discreto" pequeno icone={mdiLink} title="Copiar o link desta licitação para colar numa mensagem ou e-mail" aria-label="Copiar o link desta licitação" onClick={() => copiarLinkDoRegistroComAviso('licitacoes', 'licitacao', licit.id, 'da licitação')} />
              <Botao variante="discreto" pequeno icone={mdiWindowMinimize} title="Minimizar" aria-label="Minimizar" onClick={() => setMinimized(true)} />
              <Botao variante="discreto" pequeno icone={mdiClose} title="Fechar" aria-label="Fechar" onClick={pedirParaFechar} />
            </div>
          </div>

          {/* 04/11/2026: as viagens ligadas a esta licitação (a ligação nasce na tela de Viagens) */}
          <ViagensLigadas tipo="licitacao" id={licit.id} />

          {/* Marcadores */}
          <div className="acn-lic-marcadores" data-acn-nao-suja>
            <Botao pequeno variante={formEdit.epp ? 'primario' : 'secundario'} icone={formEdit.epp ? mdiCheck : undefined} aria-pressed={!!formEdit.epp}
              title="Empresas de pequeno porte (ME/EPP): licitação exclusiva ou com cota reservada" onClick={() => alternarEpp()}>
              EPP
            </Botao>
            <span className="acn-lic-temp" role="radiogroup" aria-label="Temperatura da proposta" title="Temperatura da proposta">
              {TEMPERATURAS.map(t => {
                const sel = formEdit.temperatura === t.v;
                return (
                  <button key={t.v} type="button" role="radio" aria-checked={sel} data-temp={t.v} className={'acn-lic-temp-btn' + (sel ? ' on' : '')}
                    onClick={() => trocarTemperatura(t.v)} title={`${t.label}${sel ? ' (clique de novo para limpar)' : ''}`}>
                    {t.emoji} {t.label}
                  </button>
                );
              })}
            </span>
            {MARCADORES.map(m => {
              const ligado = marcadores.includes(m);
              return (
                <Botao key={m} pequeno variante={ligado ? 'primario' : 'secundario'} icone={ligado ? mdiCheck : undefined} aria-pressed={ligado}
                  title={AJUDA_MARCADOR[m]} onClick={() => toggleMarcador(m)}>
                  {m}
                </Botao>
              );
            })}
          </div>

          {/* Form (scrollable) */}
          <div className="acn-lic-form">

            {/* Seletores compactos: faturamento, classificação e tipo numa linha */}
            <div className="acn-grade-3">
              <CampoRotulado rotulo="ACN / Detech" className={campoCls('faturamento_empresa')}>{id => (
                <select id={id} value={formEdit.faturamento_empresa||''} onChange={e=>setF('faturamento_empresa',e.target.value)} className="acn-input acn-lic-cheio" disabled={herdadoTravado} title={herdadoTravado ? 'Definido na ata ou no contrato cadastrado' : undefined}>
                  {!formEdit.faturamento_empresa && <option value="">—</option>}
                  {FATURAMENTO_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              )}</CampoRotulado>
              <CampoRotulado rotulo="Classificação" className={campoCls('classificacao')}>{id => (
                <select id={id} value={formEdit.classificacao||'Direta'} onChange={e=>setF('classificacao',e.target.value)} className="acn-input acn-lic-cheio">
                  <option>Direta</option><option>Parceiro</option><option>Adesão a ATA</option>
                </select>
              )}</CampoRotulado>
              <CampoRotulado rotulo="Tipo" className={campoCls('tipo_objeto')}>{id => (
                <select id={id} value={formEdit.tipo_objeto||''} onChange={e=>setF('tipo_objeto',e.target.value)} className="acn-input acn-lic-cheio">
                  <option value="">—</option>
                  {['Registro de Preços','Contrato'].map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              )}</CampoRotulado>
            </div>

            <div className={campoCls('numero')}><FInput label="Nome do Projeto" value={formEdit.numero} onChange={v=>setF('numero',v)} /></div>

            {(ehVencida || s === 'Finalizada' || herdadoTravado) && (
              <div className="acn-quadro acn-ct-na-licitacao">
                <div className="acn-quadro-titulo">Atas e contratos</div>
                {!instrumentosLidos ? <p className="acn-ajuda">Não foi possível ler as atas e os contratos desta licitação agora.</p>
                  : !herdadoTravado ? <p className="acn-ajuda">Nenhuma ata ou contrato cadastrado. Cadastre para o sistema acompanhar a vigência e avisar o vencimento.</p>
                  : (
                    <ul>
                      {listaDeInstrumentos.map(i => (
                        <li key={i.id}>
                          <Botao pequeno variante="discreto" icone={mdiOpenInNew} onClick={() => aoAbrirInstrumento?.(i)} title="Abrir a página desta ata ou contrato">{nomeDoInstrumento(i)}</Botao>
                          {i.situacao === 'em_vigor'
                            ? <Selo familia={familiaDaVigencia(i, hojeISO())}>{textoDosDias(diasAteOFim(i, hojeISO()))}</Selo>
                            : <Selo familia="neutro" ponto={false}>{i.situacao === 'suspenso' ? 'Suspenso' : 'Encerrado'}</Selo>}
                        </li>
                      ))}
                    </ul>
                  )}
                {herdadoTravado && <p className="acn-ajuda">A empresa, o prazo e o fluxo de entrega passam a valer pela ata ou contrato: aqui ficam só para consulta.</p>}
                {aoCadastrarInstrumento && (ehVencida || s === 'Finalizada') && instrumentosLidos && (
                  <Botao pequeno icone={mdiFileDocumentPlusOutline} onClick={() => {
                    if (retratoDoForm(formEdit) !== formSalvoRef.current) { mostrarAviso('Salve as alterações antes de cadastrar a ata ou o contrato\nO cadastro parte do que está salvo na licitação (empresa, prazo e fluxo de entrega).', 'atencao'); return; }
                    aoCadastrarInstrumento();
                  }}>Cadastrar ata ou contrato</Botao>
                )}
              </div>
            )}

            {/* Fluxo de Entrega e endereços: só em Vencida (nos outros status não
                há o que entregar ainda). Mesma classificação usada na OP. */}
            {ehVencida && (<>
            <CampoRotulado rotulo="Fluxo de Entrega" className={campoCls('fluxo_entrega', 'acn-lic-fluxo')}
              dica={<div className="acn-lic-fluxo-ajuda">
                {formEdit.fluxo_entrega
                  ? FLUXOS.find(f => f.valor === formEdit.fluxo_entrega)?.ajuda
                  : 'Define se, ao virar OP, o processo vai para a Adaptação, para a Fabricação ou direto para envio.'}
              </div>}>{id => (
              <select id={id} value={formEdit.fluxo_entrega||''} onChange={e=>setF('fluxo_entrega',e.target.value)} className="acn-input acn-lic-cheio" disabled={herdadoTravado} title={herdadoTravado ? 'Definido na ata ou no contrato cadastrado' : undefined}>
                <option value="">— Ainda não definido —</option>
                {FLUXOS.map(f => <option key={f.valor} value={f.valor}>{f.label}</option>)}
              </select>
            )}</CampoRotulado>

            {/* Vários endereços (antes era um só): cada pedido de entrega escolhe o seu */}
            <EnderecosEntrega licitacaoId={licit.id} />
            </>)}

            <div className={campoCls('nome_projeto')}><FInput label="Nome completo do Órgão" value={formEdit.nome_projeto} onChange={v=>setF('nome_projeto',v)} /></div>

            {/* 22/10/2026 (pedido do usuário): Portal, valor previsto, julgamento e forma de disputa numa linha só */}
            <div className="acn-lic-linha-valor">
              <div className={campoCls('orgao', 'acn-lic-c-portal')}><FInput label="Portal" value={formEdit.orgao} onChange={v=>setF('orgao',v)} /></div>
              {verValores && <div className={campoCls('valor_estimado', 'acn-lic-c-valor')}><FInput label="Valor Global Previsto (R$)" value={formEdit.valor_estimado} onChange={v=>setF('valor_estimado',v)} type="money" /></div>}
              <div className={campoCls('julgamento', 'acn-lic-c-julg')}>
                <label className="acn-label">Julgamento</label>
                <SelectMultiplo rotulo="Julgamento" placeholder="—" opcoes={JULGAMENTO_OPCOES.map(o => ({ valor: o, rotulo: o }))}
                  valores={formEdit.julgamento || []} onChange={(v: string[]) => setF('julgamento', v)} />
              </div>
              <CampoRotulado rotulo="Forma de Disputa" className={campoCls('forma_disputa', 'acn-lic-c-forma')}>{id => (
                <select id={id} value={formEdit.forma_disputa||''} onChange={e=>setF('forma_disputa',e.target.value)} className="acn-input acn-lic-cheio">
                  <option value="">—</option>
                  {FORMA_DISPUTA_OPCOES.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              )}</CampoRotulado>
            </div>

            <QuadroParceiros licitacaoId={licit.id} parceiros={parceiros} erro={erroParceiros} aoMudar={carregarParceiros} currentUser={currentUser}
              ehVencida={ehVencida} aoDefinirVencedor={trocarVencedor} />
            <QuadroFormacaoLicitacao key={parceiros.map((p) => p.id).join(',')} licitacaoId={licit.id} parceiros={parceiros} />

            {/* PRAZOS */}
            <div className="acn-quadro">
              <div className="acn-quadro-titulo">Prazos</div>
              <div className="acn-grade-2">
                <div className={campoCls('data_limite_proposta')}><FInput label="Limite Proposta" value={formEdit.data_limite_proposta} onChange={v=>setF('data_limite_proposta',v)} type="datetime-local" /></div>
                <div className={campoCls('data_disputa')}><FInput label="Data/Hora de Disputa" value={formEdit.data_disputa} onChange={v=>setF('data_disputa',v)} type="datetime-local" /></div>
                <div className={campoCls('prazo_entrega')}><FInput label="Prazo de Entrega" value={formEdit.prazo_entrega} onChange={v=>setF('prazo_entrega',v)} placeholder="Ex.: 30 dias após o empenho" disabled={herdadoTravado} /></div>
              </div>
            </div>

            {/* CONTATOS DO PROCESSO */}
            <ContatosSection licitacaoId={licit.id} currentUser={currentUser} />

            {/* HISTÓRICO — mesmo padrão hide/show de CONTATOS DO PROCESSO, começa recolhido */}
            {(licit.historico||[]).length > 0 && (
              <div className="acn-lic-secao">
                <Botao variante="discreto" pequeno icone={historicoExpandido ? mdiChevronDown : mdiChevronRight} aria-expanded={historicoExpandido}
                  onClick={() => setHistoricoExpandido(e => !e)}>
                  Histórico ({licit.historico.length})
                </Botao>
                {historicoExpandido && [...(licit.historico||[])].reverse().slice(0,5).map((h, i: number) => (
                  <div key={i} className="acn-lic-hist" data-acn-familia={FAMILIA_STATUS_LICIT[h.status] || 'neutro'}>
                    <i className="acn-lic-hist-ponto" />
                    <div>
                      <div className="acn-lic-hist-status">{h.status}</div>
                      <div className="acn-ajuda">{h.usuario} · {fmtDT(h.data)}</div>
                      {h.obs && <div className="acn-ajuda acn-lic-hist-obs" dangerouslySetInnerHTML={{ __html: htmlSeguro(h.obs) }} />}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* ANDAMENTO — sempre visível, abaixo do formulário (não é mais aba) */}
            <div className="acn-lic-secao">
              <div className="acn-quadro-titulo acn-lic-and-tit"><Icone path={mdiNoteTextOutline} size={14} />Andamento</div>

              {/* Análise — migrada pra dentro do Andamento, não é mais aba própria do painel direito */}
              <div className="acn-lic-and-analise">
                <AnaliseStatusPanel
                  origemId={licit.id}
                  origemTitulo={licit.nome_projeto}
                  origemNumero={licit.numero}
                  origem="licitacao"
                  currentUser={currentUser}
                  onSolicitarNova={() => setShowModalSolicitar(true)}
                />
              </div>

              <div className="acn-lic-and-lista">
                {/* Nova entrada */}
                <div className="acn-quadro tom-ok acn-lic-and-nova">
                  <div className="acn-lic-and-nova-tit"><Icone path={mdiPencilOutline} size={14} />Nova Atualização</div>
                  <RichTextInput mencoes value={novoText} onChange={(v: string)=>setNovoText(v)}
                    placeholder="Descreva o andamento... @Nome para mencionar, selecione um trecho pra formatar" minHeight={54}
                    className="letra-padrao" />
                  <div className="acn-lic-and-anexos">
                    <label className="acn-lic-anexar">
                      <Icone path={mdiPaperclip} size={14} />Vincular arquivo(s)
                      <input type="file" ref={novoAnexoRef} className="acn-lic-oculto" multiple
                        accept={`.pdf,.doc,.docx,${EXT_PLANILHAS},.txt,.png,.jpg,.jpeg`}
                        onChange={e => setNovoAnexoFiles(Array.from(e.target.files||[]))} />
                    </label>
                    {novoAnexoFiles.length > 0 && (
                      <span className="acn-lic-and-qtd">
                        <Icone path={mdiPaperclip} size={14} />{novoAnexoFiles.length} arquivo(s)
                        <Botao variante="perigo-sec" pequeno icone={mdiClose} title="Tirar os arquivos escolhidos" aria-label="Tirar os arquivos escolhidos"
                          onClick={() => { setNovoAnexoFiles([]); if(novoAnexoRef.current) novoAnexoRef.current.value=''; }} />
                      </span>
                    )}
                  </div>
                  <Botao variante="primario" icone={mdiPlus} className="acn-lic-and-registrar" onClick={salvarAndamento} disabled={salvandoAndamento||(!novoText.trim()&&novoAnexoFiles.length===0)}>
                    {salvandoAndamento ? 'Salvando...' : 'Registrar'}
                  </Botao>
                </div>

                {/* Lista de entradas */}
                {andDocs.map((d) => (
                  <div key={d.id} className={'acn-lic-and' + (itemNaoLido(d.id) ? ' nao-lido' : '')}>
                    <div className="acn-lic-and-corpo">
                      {editandoDocId === d.id ? (
                        <div>
                          <RichTextInput mencoes value={editandoDocTexto} onChange={(v: string)=>setEditandoDocTexto(v)}
                            minHeight={54} className="letra-padrao" />
                          <div className="acn-lic-form-botoes acn-lic-and-edit-botoes">
                            <Botao variante="primario" pequeno icone={mdiContentSaveOutline} onClick={salvarEdicaoAndamento}>
                              Salvar Nota
                            </Botao>
                            <Botao pequeno onClick={() => { setEditandoDocId(null); setEditandoDocTexto(''); }}>
                              Cancelar
                            </Botao>
                          </div>
                        </div>
                      ) : (
                        <>
                          {d.conteudo && (
                            pareceHtmlFormatado(d.conteudo)
                              ? <div className="acn-lic-and-txt" dangerouslySetInnerHTML={{ __html: htmlSeguro(d.conteudo) }} />   /* 26/11/2026 (pacote de segurança S5): o andamento era mostrado sem limpeza */
                              : <div className="acn-lic-and-txt"><Linkify text={d.conteudo} /></div>
                          )}
                          {d.anexo_url && (
                            <LinkDeArquivo nome={d.anexo_nome} valor={d.anexo_url} className="acn-lic-link-info acn-lic-and-arquivo">
                              <Icone path={mdiPaperclip} size={13} />{d.anexo_nome||'Arquivo'}
                            </LinkDeArquivo>
                          )}
                          <div className="acn-ajuda acn-lic-and-meta">
                            <span><Icone path={mdiAccountOutline} size={12} />{d.criado_por_nome||'—'}</span>
                            <span><Icone path={mdiClockOutline} size={12} />{fmtDT(d.criado_em)}</span>
                            <MarcaAtualizacaoEditada editadoEm={d.editado_em} editadoPor={d.editado_por} />
                          </div>
                        </>
                      )}
                    </div>
                    <div className="acn-lic-and-acoes">
                      {editandoDocId !== d.id && podeEditarAtualizacao(currentUser, d.criado_por_nome, d.criado_por) && (
                        <Botao variante="discreto" pequeno icone={mdiPencilOutline} title="Editar" aria-label="Editar"
                          onClick={() => { setEditandoDocId(d.id); setEditandoDocTexto(d.conteudo||''); }} />
                      )}
                      {podeExcluirAnexos && (
                        <Botao variante="perigo-sec" pequeno icone={mdiClose} title="Remover registro" aria-label="Remover registro"
                          onClick={() => excluirAndamentoDoc(d.id,'licitacao_documentos')} />
                      )}
                    </div>
                  </div>
                ))}

                {/* Legado */}
                {andDocsLegacy.length > 0 && (
                  <>
                    <div className="acn-ajuda acn-lic-centro acn-lic-and-sep">— registros anteriores —</div>
                    {andDocsLegacy.map((a) => (
                      <div key={a.id} className="acn-lic-and legado">
                        <div className="acn-lic-and-corpo">
                          <div className="acn-lic-and-txt"><Linkify text={a.conteudo} /></div>
                          <div className="acn-ajuda acn-lic-and-meta">
                            <span><Icone path={mdiAccountOutline} size={12} />{a.criado_por_nome||'—'}</span>
                            <span><Icone path={mdiClockOutline} size={12} />{fmtDT(a.criado_em)}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </>
                )}

                {erroAndamento && (
                  <Faixa tom="erro" acao={<Botao pequeno onClick={fetchAndamento}>Tentar de novo</Botao>}>Não foi possível ler o andamento ({erroAndamento}). Isso não quer dizer que não haja atualização{andDocs.length || andDocsLegacy.length ? '; o que aparece é da última leitura que deu certo' : ''}.</Faixa>
                )}
                {andDocs.length === 0 && andDocsLegacy.length === 0 && !loadingAndDocs && !erroAndamento && (
                  <div className="acn-empty acn-lic-vazio">Nenhuma atualização ainda.</div>
                )}

                {/* Área Livre desta seção */}
                {areasLivres === null && erroAreas ? (
                  <Faixa tom="erro">Não foi possível ler a Área Livre ({erroAreas}). Ela fica fechada para não correr o risco de apagar o texto das outras áreas — feche e abra a licitação de novo.</Faixa>
                ) : areasLivres === null ? (
                  <div className="acn-ajuda acn-lic-centro">Carregando área livre…</div>
                ) : (
                  <AreaLivre licitacaoId={licit.id} tabKey="andamento" areasLivres={areasLivres} onAreasLivresChange={setAreasLivres}
                    currentUser={currentUser} naoLida={camposNaoLidos.has('area_livre_andamento')} />
                )}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="acn-lic-rodape">

            {modalCompraAberto && (
              <ModalSolicitarCompra currentUser={currentUser}
                titulo="Emitir pedido de compra"
                subtitulo={`${licit.classificacao === 'Direta' ? 'Venda direta' : 'Licitação'} vencida — ${licit.numero || licit.nome_projeto || ''}`}
                valorInicial={{ titulo: `Compra — ${licit.numero || licit.tipo_objeto || licit.objeto_principal || ''}`.replace(/ — $/, '') }}
                origemSetor={currentUser?.perfil || 'Licitações'}
                opl={licit.numero || null}
                contexto={[
                  `Pedido de Compra Direta — ${licit.classificacao === 'Direta' ? 'Venda Direta' : 'Licitação'} Vencida`,
                  `Nome do Projeto: ${licit.numero || '—'}`, `Nome do Órgão: ${licit.nome_projeto || '—'}`,
                  `Portal: ${licit.orgao || '—'}`, `Tipo: ${licit.tipo_objeto || licit.objeto_principal || '—'}`,
                ].join('\n')}
                onClose={() => setModalCompraAberto(false)} onCriada={aoCriarCompraLicit} />
            )}

            {novaOpAberta && (
              <NovaOpOsModal isOpen currentUser={currentUser}
                onClose={() => { setNovaOpAberta(false); setOpCriada(false); }}
                onSaved={(op: Opl) => { setOpCriada(true); void aoLancarOp(op); }} />
            )}

            {showAcoesVencida && (
              <div className="acn-quadro tom-ok acn-lic-vencida">
                <div className="acn-lic-vencida-tit"><Icone path={mdiTrophyOutline} size={18} />Vencida! Emita os documentos:</div>
                {pedidoEmitido ? (
                  <div className="acn-lic-pedido-ok"><Icone path={mdiCheckCircleOutline} size={16} />Pedido {pedidoEmitido} emitido!</div>
                ) : (
                  <Botao variante="primario" icone={mdiPackageVariantClosed} className="acn-botao-cheio" onClick={emitirPedidoCompra}>
                    Emitir Pedido de Compra
                  </Botao>
                )}
                <Botao icone={mdiClipboardTextOutline} className="acn-botao-cheio" onClick={lancarOp}>
                  Lançar OP
                </Botao>
                {opsLancadas}
                <Botao icone={mdiPackageVariantClosed} className="acn-botao-cheio" onClick={async () => { if (tabDir !== 'entregas' && !await podeSairSemGravar({ aba: true })) return; setTabDir('entregas'); if (modoSplit === 'esquerda') setModoSplit(janelaEstreita ? 'direita' : 'dividido'); }}>
                  Contrato e Entregas — registrar pedidos e gerar OPs
                </Botao>
                <Botao data-acn-salvar icone={mdiContentSaveOutline} className="acn-botao-cheio" onClick={salvarForm} disabled={salvandoForm}>
                  {salvandoForm ? 'Salvando...' : 'Salvar Alterações'}
                </Botao>
                <Botao className="acn-botao-cheio" onClick={pedirParaFechar}>
                  Fechar
                </Botao>
              </div>
            )}

            {confirmStatus && (
              <div className="acn-quadro tom-atencao acn-lic-confirma">
                <div className="acn-forte">
                  Mover para: <span className="acn-lic-status-cor" data-acn-familia={FAMILIA_STATUS_LICIT[confirmStatus] || 'neutro'}>{confirmStatus}</span>
                </div>
                {confirmStatus === 'Vencida' && parceiros.length > 0 && (
                  <div className="acn-lic-parc-venc">
                    <div className="acn-label">Parceiro vencedor *</div>
                    <Chips ativo={vencedorSel} onChange={setVencedorSel} rotulo="Parceiro vencedor"
                      itens={[...parceiros.map((p) => ({ id: p.id, rotulo: p.nome })), { id: 'direta', rotulo: 'Venda direta (sem parceiro)' }]} />
                  </div>
                )}
                <RichTextInput value={obsEncerramento} onChange={(html: string)=>setObsEncerramento(html)}
                  placeholder="Observação (opcional)... (selecione um trecho pra formatar)" minHeight={36}
                  className="cheio" />
                <div className="acn-lic-form-botoes">
                  <Botao variante="primario" icone={mdiCheck} className="acn-lic-cresce" onClick={() => mudarStatus(confirmStatus)} disabled={salvando || (confirmStatus === 'Vencida' && parceiros.length > 0 && !vencedorSel)}>
                    {salvando ? '...' : 'Confirmar'}
                  </Botao>
                  <Botao onClick={() => { setConfirmStatus(null); setObsEncerramento(''); setVencedorSel(''); }}>
                    Cancelar
                  </Botao>
                </div>
              </div>
            )}

            {!showAcoesVencida && !confirmStatus && (
              <>
                {/* Botão principal da tela — único em evidência para salvar o
                    registro. Os demais "salvar" (Área Livre, nota de andamento,
                    contato) ficam discretos de propósito: cada um grava um
                    sub-recurso à parte (Área Livre já autosalva sozinha). */}
                <Botao data-acn-salvar variante="primario" icone={mdiContentSaveOutline} className="acn-lic-salvar" onClick={salvarForm} disabled={salvandoForm}>
                  {salvandoForm ? 'Salvando...' : 'Salvar Alterações'}
                </Botao>

                {/* Licitação Vencida: lançar a OP pelo mesmo caminho do Comercial (09/10/2026) */}
                {ehVencida && (
                  <>
                    <Botao icone={mdiClipboardTextOutline} onClick={lancarOp}>Lançar OP</Botao>
                    {opsLancadas}
                  </>
                )}

                {btnProximo && (
                  <Botao icone={mdiRocketLaunchOutline} onClick={() => setConfirmStatus(btnProximo.next)}>
                    {btnProximo.label}
                  </Botao>
                )}

                {/* Era 5 botões lado a lado (quebrava em 2 linhas) — virou select
                    pra ocupar uma linha só (pedido do usuário em 24/09/2026). */}
                {s === 'Em Andamento' && isAnalista && (
                  <select value="" onChange={e => { if (e.target.value) setConfirmStatus(e.target.value); }} className="acn-input acn-lic-cheio acn-lic-mudar" aria-label="Mudar status para">
                    <option value="">Mudar status para...</option>
                    {['Vencida','Finalizada','Perdida','Descartada','Suspenso'].map(ns => (
                      <option key={ns} value={ns}>
                        {ns === 'Vencida' ? '🏆 Vencida' : ns === 'Finalizada' ? '🏁 Finalizada' : ns === 'Perdida' ? '😞 Perdida' : ns === 'Descartada' ? '🗑️ Descartada' : '⏸️ Suspenso'}
                      </option>
                    ))}
                  </select>
                )}

                {statusAnterior() && (
                  <Botao pequeno icone={mdiArrowLeft} onClick={voltarFase} disabled={salvando} title={`Voltar para "${statusAnterior()}"`}>
                    Voltar Fase (para {statusAnterior()})
                  </Botao>
                )}
                {['Vencida','Finalizada'].includes(s) && herdadoTravado && <p className="acn-ajuda">{motivoQueTravaALicitacao(listaDeInstrumentos.length)}</p>}

                {/* "Solicitar Análise" saiu daqui: fica só o do Andamento (corpo do card) */}
                <div className="acn-lic-rodape-fim">
                  {podeExcluirLicitacao(currentUser) && (
                    <Botao variante="perigo-sec" pequeno icone={mdiTrashCanOutline} onClick={onExcluir}>
                      Excluir
                    </Botao>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* ══ DIVISOR REDIMENSIONÁVEL ══ */}
        <div className={'acn-lic-divisor' + (isDragging ? ' arrastando' : '')} onMouseDown={onDividerMouseDown} style={estSplit.divisor}>
          <div className="acn-lic-divisor-marca" />
        </div>

        {/* ══ PAINEL DIREITO: Abas ══ */}
        <div className="acn-lic-dir" style={estSplit.direita}>

          {/* Tab bar — quebra em linhas em vez de rolar horizontalmente, pra caber tudo na tela */}
          <div className="acn-lic-abas-barra">
            <Abas className="acn-lic-abas" ativa={tabDir} onChange={async k => { if (k !== tabDir && !await podeSairSemGravar({ aba: true })) return; setTabDir(k); marcarAbaLida(k); }}
              itens={(ehVencida ? [...TABS_DIREITO, { key:'entregas', label:'📦 Contrato e Entregas' }] : TABS_DIREITO).map(t => {
                const destacada = tabDir !== t.key && (isAbaDestacada(t.key) || camposNaoLidos.has(t.key));
                return { id: t.key, rotulo: <>{t.label}{destacada && <i className="acn-lic-aba-ponto" />}</>, classe: destacada ? 'destacada' : '' };
              })} />
            {modoSplit === 'direita' && (
              <div className="acn-lic-abas-fim">
                <span title={licit.numero} className="acn-lic-abas-num">{licit.numero}</span>
                <SeletorModoSplit modo={modoSplit} onModo={setModoSplit} estreita={janelaEstreita} />
                <Botao variante="discreto" pequeno icone={mdiLink} title="Copiar o link desta licitação para colar numa mensagem ou e-mail" aria-label="Copiar o link desta licitação" onClick={() => copiarLinkDoRegistroComAviso('licitacoes', 'licitacao', licit.id, 'da licitação')} />
                <Botao variante="discreto" pequeno icone={mdiWindowMinimize} title="Minimizar" aria-label="Minimizar" onClick={() => setMinimized(true)} />
                <Botao variante="discreto" pequeno icone={mdiClose} title="Fechar" aria-label="Fechar" onClick={pedirParaFechar} />
              </div>
            )}
          </div>

          {/* Conteúdo da aba */}
          <div className="acn-lic-dir-corpo">

            {/* ── FORMAÇÃO DE PREÇOS (embutida, já vinculada a este processo) ── */}
            {(tabDir === 'formacao_precos' || formacaoMontada) && (
              <div className={tabDir === 'formacao_precos' ? undefined : 'acn-lic-oculto'}>
                <FormacaoPrecosTab
                  currentUser={currentUser}
                  vinculo={{ tipo:'licitacao', id: licit.id }}
                  rotulo={licit.numero || licit.nome_projeto || ''}
                  embutido
                />
                {/* Rodapé: cotações dos fornecedores usadas para montar os custos */}
                <div className="acn-lic-form-rodape">
                  <SubQuadroDocumentos licitacaoId={licit.id} categoria="cotacoes_fornecedores" label="🧾 Cotações de Fornecedores"
                    currentUser={currentUser} podeExcluir={podeExcluirAnexos}
                    areasLivres={areasLivres} onAreasLivresChange={setAreasLivres}
                    itemNaoLido={itemNaoLido} areaLivreNaoLida={camposNaoLidos.has('area_livre_processo:cotacoes_fornecedores')} />
                </div>
              </div>
            )}

            {/* ── CONTRATO E ENTREGAS (só Vencida) ── usa o fluxo/prazo do formulário,
                que é o valor atual; `licit` é a cópia da abertura */}
            {tabDir === 'entregas' && ehVencida && (
              <DentroDaAba><ContratoEntregas currentUser={currentUser}
                licit={{ ...licit, fluxo_entrega: formEdit.fluxo_entrega, prazo_entrega: formEdit.prazo_entrega }} /></DentroDaAba>
            )}

            {/* ── ARQUIVOS DE LICITAÇÃO — sub-quadros por categoria fixa ── */}
            {tabDir === 'processo' && (
              <div className="acn-lic-processo"><DentroDaAba>
                {SUBQUADROS_ARQUIVOS.map((linha, i) => (
                  <div key={i} className="acn-lic-processo-linha">
                    {linha.map(sq => (
                      <SubQuadroDocumentos key={sq.categoria}
                        licitacaoId={licit.id} categoria={sq.categoria} label={sq.label}
                        currentUser={currentUser} podeExcluir={podeExcluirAnexos}
                        areasLivres={areasLivres} onAreasLivresChange={setAreasLivres}
                        itemNaoLido={itemNaoLido} areaLivreNaoLida={camposNaoLidos.has(`area_livre_processo:${sq.categoria}`)} />
                    ))}
                  </div>
                ))}
              </DentroDaAba></div>
            )}

            {/* ── ABAS DE DOCUMENTOS (demais abas — Docs Enviados, Fase Contrato, Atestados) ── */}
            {tabDir !== 'formacao_precos' && tabDir !== 'processo' && tabDir !== 'entregas' && (
            <div className="acn-lic-docs-aba">
                {/* Upload */}
                <div className="acn-quadro acn-lic-upload">
                  <div className="acn-quadro-titulo acn-lic-upload-tit">
                    <Icone path={mdiPlus} size={14} />Adicionar em {TABS_DIREITO.find(t=>t.key===tabDir)?.label}
                  </div>
                  <input type="file" ref={uploadRef} multiple
                    accept={`.pdf,.doc,.docx,${EXT_PLANILHAS},.txt,.png,.jpg,.jpeg,.gif,.webp,.zip,.rar`}
                    onChange={e => setUploadFiles(Array.from(e.target.files||[]))}
                    className="acn-lic-arquivo" />
                  {uploadFiles.length > 0 && (
                    <div className="acn-lic-doc-anexos"><Icone path={mdiPaperclip} size={13} />{uploadFiles.length} arquivo(s) selecionado(s)</div>
                  )}
                  <input type="text" placeholder="Descrição / legenda (opcional)" aria-label="Descrição ou legenda do arquivo (opcional)"
                    value={uploadDesc} onChange={e=>setUploadDesc(e.target.value)}
                    className="acn-input acn-lic-cheio" />
                  <Botao variante="primario" icone={mdiPlus} className="acn-lic-doc-add" onClick={salvarDoc} disabled={salvandoDoc||(uploadFiles.length===0&&!uploadDesc.trim())}>
                    {salvandoDoc ? 'Salvando...' : 'Adicionar'}
                  </Botao>
                </div>

                {/* Lista */}
                {loadingDocs && <div className="acn-ajuda acn-lic-centro">Carregando...</div>}
                {erroDocs && (
                  <Faixa tom="erro" acao={<Botao pequeno onClick={fetchDocs}>Tentar de novo</Botao>}>Não foi possível ler os documentos desta categoria ({erroDocs}). Isso não quer dizer que não haja nenhum.</Faixa>
                )}
                {!loadingDocs && docs.length === 0 && !erroDocs && (
                  <div className="acn-empty acn-lic-vazio">Nenhum documento nesta categoria.</div>
                )}
                <GrupoDeArquivos zip={`${licit.numero || licit.nome_projeto || 'Licitacao'} - ${(TABS_DIREITO.find(t => t.key === tabDir)?.label || 'documentos').replace(/^[^A-Za-zÀ-ú]+/, '')}`}>
                {docs.map((d) => (
                  <div key={d.id} className={'acn-lic-doc' + (itemNaoLido(d.id) ? ' nao-lido' : '')}>
                    <div className="acn-lic-doc-corpo">
                      {d.url ? (
                        <LinkDeArquivo semBaixar valor={d.url} className="acn-lic-link-info acn-lic-doc-link">
                          <Icone path={mdiPaperclip} size={13} />{d.nome}
                        </LinkDeArquivo>
                      ) : (
                        <div className="acn-forte">{d.nome}</div>
                      )}
                      {d.conteudo && <div className="acn-ajuda acn-lic-doc-txt"><Linkify text={d.conteudo} /></div>}
                      <div className="acn-ajuda acn-lic-doc-meta">
                        <Icone path={mdiAccountOutline} size={12} />{d.criado_por_nome||'—'} · <Icone path={mdiClockOutline} size={12} />{fmtDT(d.criado_em)}
                      </div>
                    </div>
                    {d.url && <BotaoBaixarArquivo valor={d.url} nome={d.nome} texto="Baixar" />}
                    {podeExcluirAnexos && (
                      <Botao variante="perigo-sec" pequeno icone={mdiClose} title="Remover documento" aria-label="Remover documento"
                        onClick={() => excluirDoc(d.id,'licitacao_documentos')} />
                    )}
                  </div>
                ))}
                </GrupoDeArquivos>
                {/* Área Livre genérica por aba removida daqui — fica só em
                    Andamento (painel esquerdo). "Arquivos de Licitação" ganha
                    áreas livres próprias, estruturadas em sub-quadros. */}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal Solicitar Análise */}
      {showModalSolicitar && (
        <ModalSolicitarAnalise
          origem="licitacao"
          origemId={licit.id}
          origemTitulo={licit.nome_projeto}
          origemNumero={licit.numero}
          currentUser={currentUser}
          onClose={() => setShowModalSolicitar(false)}
          onSaved={() => {}}
        />
      )}
    </div>
  </>);
}

// ─────────────────────────────────────────────────────────────────────────────
// Campo de edição de LicitacaoModal — definido FORA do componente (mesmo
// bug/fix que ModalNovaInput logo abaixo já resolve: se ficasse dentro de
// LicitacaoModal, uma nova função seria criada a cada re-render/tecla
// digitada, fazendo o React desmontar e remontar o <input> e tirar o foco).
// ─────────────────────────────────────────────────────────────────────────────
function FInput({ label, value, onChange, type='text', placeholder, disabled }: { label:string; value:string | number | null | undefined; onChange:(v:string)=>void; type?:string; placeholder?:string; disabled?:boolean }) {
  const id = useId();   // L1 (30/11/2026): o rótulo passa a estar ligado ao campo
  if (type === 'money') {
    return (
      <div>
        <label className="acn-label" htmlFor={id}>{label}</label>
        <input id={id} type="text" inputMode="decimal" placeholder="0,00" value={fmtMoedaBR(value!)} className="acn-input acn-lic-cheio"
          onChange={e=>onChange(maskMoedaBR(e.target.value).raw)} />
      </div>
    );
  }
  return (
    <div>
      <label className="acn-label" htmlFor={id}>{label}</label>
      <input id={id} type={type} value={value||''} onChange={e=>onChange(e.target.value)} placeholder={placeholder} className="acn-input acn-lic-cheio" disabled={disabled} />
    </div>
  );
}
