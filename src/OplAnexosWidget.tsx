import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { bancoOp as supabase } from './banco';
import { enviarArquivoPrivado } from './ArquivoPrivado';   // 26/11/2026 (plano do bucket privado, B2)
import { LinkDeArquivo, GrupoDeArquivos, BotaoBaixarArquivo } from './ArquivoPrivadoTela';   // 26/11/2026 (plano do bucket privado, B2)
import { contarAnexosDaOp } from './ContagemAnexos';
import { registrarFalhaDeEnvio, motivoDoUltimoEnvio } from './ErroDeArquivo';
import { EXT_PLANILHAS, contentTypeUpload } from './FormatosArquivo';
import { confirmar } from './Feedback';
import { Botao } from './Interface';
import { explicarErroDoBanco } from './ErroDoBanco';
import { FaixaVn, SeloVn } from './VisualNovo';
import { JanelaVn } from './VisualNovoJanela';
import './visual-novo-op.css';
import Icone from './Icone';
import { mdiPaperclip, mdiClose, mdiClipboardTextOutline, mdiCurrencyUsd, mdiFileDocumentOutline, mdiImageOutline, mdiCheckCircleOutline, mdiFolderOutline } from '@mdi/js';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';
import type { Opl } from './OpTipo';

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const fmtDT = (v: string) =>
  v ? new Date(v).toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', year:'2-digit', hour:'2-digit', minute:'2-digit' }) : '—';

// 12e49 (09/10/2026): o ícone vem de TIPO_ICONE (antes era um emoji dentro do rótulo) e a cor de cada tipo saiu daqui para o design.css ([data-anx-opl] define --acn-anx-cor)
const TIPO_LABEL: Record<string, string> = {
  'proposta':          'Proposta',
  'orcamento':         'Orçamento',
  'documento':         'Documento',
  'foto':              'Foto',
  'checklist_entrega': 'Checklist Entrega',
  'foto_envio':        'Foto do envio',
};
const TIPO_ICONE: Record<string, string> = {
  'proposta':          mdiClipboardTextOutline,
  'orcamento':         mdiCurrencyUsd,
  'documento':         mdiFileDocumentOutline,
  'foto':              mdiImageOutline,
  'checklist_entrega': mdiCheckCircleOutline,
  'foto_envio':        mdiImageOutline,
};

function sanitizeFileName(name: string): string {
  const dotIdx = name.lastIndexOf('.');
  const ext  = dotIdx >= 0 ? name.slice(dotIdx).toLowerCase() : '';
  const base = dotIdx >= 0 ? name.slice(0, dotIdx) : name;
  const safeBase = base.replace(/[^a-zA-Z0-9_\-]/g, '_').replace(/_+/g, '_').slice(0, 80);
  return safeBase + ext;
}

async function uploadOplAnexo(file: File, oplNumero: string): Promise<string | null> {
  const safe = oplNumero.replace(/[^a-zA-Z0-9-]/g, '_');
  const safeName = sanitizeFileName(file.name);
  const path = `opl-anexos/${safe}/${Date.now()}_${safeName}`;
  // Office/planilhas sobem como octet-stream — ver FormatosArquivo.ts
  const contentType = contentTypeUpload(file);
  // bucket privado (plano do bucket privado, B2, 26/11/2026): o banco guarda "privado:<caminho>"
  const { valor, erro: error } = await enviarArquivoPrivado(path, file, contentType);
  if (error || !valor) { console.error('Upload erro Supabase:', error?.message); registrarFalhaDeEnvio(error, file); return null; }
  return valor;
}

// ─────────────────────────────────────────────────────────────────────────────
// MODAL DE ANEXOS
// ─────────────────────────────────────────────────────────────────────────────
export function ModalAnexos({ opl, setor, currentUser, tipo: tipoFixo, onClose }: { opl: Opl; setor: string; currentUser: UsuarioLogado; tipo?: string | null; onClose: () => void }) {
  const [anexos, setAnexos] = useState<Livre[]>([]);
  const [loading, setLoading] = useState(true);
  const [naoLeu, setNaoLeu] = useState('');   // leitura recusada nunca vale como "nenhum arquivo"
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from('opl_anexos')
      .select('*').eq('opl_id', opl.id)
      .order('criado_em', { ascending: false });
    setNaoLeu(error ? explicarErroDoBanco(error) : '');
    if (!error) setAnexos(data || []);
    setLoading(false);
  }, [opl.id]);

  useEffect(() => { reload(); }, [reload]);

  // Os tipos que esta janela aceita: os mesmos do seletor "Anexar" (o arquivo solto vale pela mesma regra do escolhido).
  const aceitos = (tipoFixo === 'checklist_entrega' ? '.pdf' : (tipoFixo === 'proposta' || tipoFixo === 'orcamento') ? `.doc,.docx,${EXT_PLANILHAS},.pdf,.txt` : `.pdf,.doc,.docx,${EXT_PLANILHAS},.png,.jpg,.jpeg,.gif,.webp,.txt`);

  // Arrastar e soltar (pedido do Comercial, 27/11/2026): soltar arquivos em qualquer ponto da janela anexa, como o botão "Anexar".
  // O contador evita que a marca de "solte aqui" pisque quando o arquivo passa por cima dos elementos de dentro da janela.
  const [arrastando, setArrastando] = useState(false);
  const sobreJanela = useRef(0);
  const temArquivos = (e: React.DragEvent) => Array.from(e.dataTransfer?.types || []).includes('Files');
  const aoEntrar = (e: React.DragEvent) => { if (!temArquivos(e)) return; e.preventDefault(); sobreJanela.current++; setArrastando(true); };
  const aoSair = (e: React.DragEvent) => { if (!temArquivos(e)) return; sobreJanela.current = Math.max(0, sobreJanela.current - 1); if (!sobreJanela.current) setArrastando(false); };
  const aoPassar = (e: React.DragEvent) => { if (!temArquivos(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = uploading ? 'none' : 'copy'; };
  const aoSoltar = (e: React.DragEvent) => {
    if (!temArquivos(e)) return;
    e.preventDefault(); sobreJanela.current = 0; setArrastando(false);
    if (uploading) return;   // já tem um envio andando: não mistura
    const lista = Array.from(e.dataTransfer.files || []);
    const ext = (n: string) => (n.lastIndexOf('.') >= 0 ? n.slice(n.lastIndexOf('.')).toLowerCase() : '');
    const permitidas = aceitos.split(',');
    const valem = lista.filter(f => permitidas.includes(ext(f.name)));
    const recusados = lista.filter(f => !permitidas.includes(ext(f.name))).map(f => f.name + ' (tipo de arquivo não aceito aqui)');
    if (valem.length) upload(valem, recusados);
    else if (recusados.length) alert('Estes arquivos NÃO foram anexados:\n\n' + recusados.join('\n'));
  };

  const upload = async (files: FileList | File[], recusados: string[] = []) => {
    setUploading(true);
    const falhas: string[] = [...recusados];   // 16/10/2026: o envio que falhava era ignorado, o arquivo só não aparecia na lista
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const url = await uploadOplAnexo(f, opl.opl);
      if (!url) { falhas.push(f.name + ' (' + motivoDoUltimoEnvio() + ')'); continue; }
      const isImg = f.type.startsWith('image/');
      const { error: erroReg } = await supabase.from('opl_anexos').insert([{
        opl_id:     opl.id,
        opl_numero: opl.opl,
        setor,
        tipo:       tipoFixo || (isImg ? 'foto' : 'documento'),
        nome:       f.name,
        url,
        criado_por: currentUser?.nome,
      }]);
      if (erroReg) falhas.push(f.name + ' (o arquivo subiu, mas não foi registrado na OP: ' + erroReg.message + ')');
    }
    if (fileRef.current) fileRef.current.value = '';
    setUploading(false);
    if (falhas.length) alert('Estes arquivos NÃO foram anexados:\n\n' + falhas.join('\n'));
    reload();
  };

  const excluir = async (id: string) => {
    if (!await confirmar('Remover este arquivo?')) return;
    await supabase.from('opl_anexos').delete().eq('id', id);
    reload();
  };

  const isChecklistMode = tipoFixo === 'checklist_entrega';

  const tituloModal = isChecklistMode ? 'Checklist de Entrega' : tipoFixo === 'proposta' ? 'Propostas' : tipoFixo === 'orcamento' ? 'Orçamentos' : 'Arquivos';
  return (
    <JanelaVn nome={tituloModal} titulo={`${tituloModal} — ${opl.opl}`} tamanho="media" classeFundo="acn-anx-ov" className={'acn-jop-form acn-anx-vn' + (arrastando ? ' arrastando' : '')} onFechar={onClose}
      sub={[opl.chassi ? `Chassi: ${opl.chassi}` : '', opl.tipo_projeto].filter(Boolean).join(' · ')}
      selos={!loading && !naoLeu && <SeloVn>{anexos.length} arquivo{anexos.length !== 1 ? 's' : ''}</SeloVn>}
      caixa={{ onDragEnter: aoEntrar, onDragOver: aoPassar, onDragLeave: aoSair, onDrop: aoSoltar }}
      rodape={<Botao onClick={onClose}>Fechar</Botao>}>
      <div className="acn-anx-soltar">
        <label className={'acn-b acn-b-primario acn-anx-anexar' + (uploading ? ' ocupado' : '')}>
          {uploading ? 'Enviando...'
            : <><Icone path={mdiPaperclip} size={18} />{isChecklistMode ? 'Anexar Checklist (PDF)' : tipoFixo === 'proposta' ? 'Anexar Proposta (Word / planilha)' : tipoFixo === 'orcamento' ? 'Anexar Orçamento (Word / planilha)' : 'Anexar Arquivo'}</>}
          <input ref={fileRef} type="file" multiple
            accept={aceitos}
            onChange={e => { if (e.target.files?.length) upload(e.target.files); }}
            hidden disabled={uploading} />
        </label>
        <div>
          <b>{arrastando ? 'Solte os arquivos para anexar.' : 'Ou arraste os arquivos para dentro desta janela.'}</b>
          {isChecklistMode && <div className="acn-ajuda">Aceita apenas PDF</div>}
          {(tipoFixo === 'proposta' || tipoFixo === 'orcamento') && (
            <div className="acn-ajuda">Word (.doc/.docx), PDF e planilhas (.xlsx, .xlsm, .xlsb, .xls, .ods, .csv...)</div>
          )}
        </div>
      </div>

      {naoLeu && <FaixaVn tom="ruim" acao={<Botao pequeno onClick={() => { void reload(); }}>Tentar de novo</Botao>}>Não foi possível ler os arquivos: {naoLeu}</FaixaVn>}
      {loading ? (
        <div className="acn-empty">Carregando...</div>
      ) : anexos.length === 0 ? (
        !naoLeu && <div className="acn-empty">{isChecklistMode ? 'Nenhum checklist anexado.' : 'Nenhum arquivo anexado.'}</div>
      ) : (
        <GrupoDeArquivos zip={`OP ${opl.opl} - anexos`}>
          {/* quantos de cada tipo (somente modo geral) */}
          {!isChecklistMode && (
            <div className="acn-anx-tipos">
              {[...new Set(anexos.map(a => a.tipo))].map(t => (
                <SeloVn key={t} icone={TIPO_ICONE[t] || mdiFileDocumentOutline}>{TIPO_LABEL[t] || t} ({anexos.filter(a => a.tipo === t).length})</SeloVn>
              ))}
            </div>
          )}
          <ul className="acn-anx-arquivos">
            {anexos.map(a => (
              <li key={a.id} data-anexo={a.id}>
                <Icone path={TIPO_ICONE[a.tipo] || mdiFileDocumentOutline} size={22} title={TIPO_LABEL[a.tipo] || a.tipo} />
                <div>
                  <LinkDeArquivo semBaixar valor={a.url} className="acn-anx-titulo">{a.nome}</LinkDeArquivo>
                  <small>{a.setor} · {a.criado_por} · {fmtDT(a.criado_em)}</small>
                </div>
                {/* tirar grava na hora: o clicar fora não pergunta por causa dele */}
                <div className="acn-anx-fazer" data-acn-imediato="">
                  <LinkDeArquivo semBaixar valor={a.url} className="acn-b acn-b-secundario acn-b-p">Abrir</LinkDeArquivo>
                  <BotaoBaixarArquivo valor={a.url} nome={a.nome} texto="Baixar" />
                  <Botao variante="perigo-sec" pequeno icone={mdiClose} aria-label="Remover arquivo" onClick={() => excluir(a.id)} />
                </div>
              </li>
            ))}
          </ul>
        </GrupoDeArquivos>
      )}
    </JanelaVn>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTE EXPORTADO — botões de anexar + ver arquivos
// Props:
//   opl        — objeto da OPL (id, opl, chassi, tipo_projeto)
//   setor      — nome do setor que está fazendo o upload
//   currentUser
//   tipoFixo   — (opcional) força um tipo: 'checklist_entrega'
//   compact    — (opcional) modo compacto para tabelas
// ─────────────────────────────────────────────────────────────────────────────
// Só a contagem de anexos da OP (para mostrar "3 anexos" onde o botão foi para o menu ⋯)
export function useContagemAnexos(oplId: unknown): [number | null, () => void] {
  const [count, setCount] = useState<number | null>(null);
  const recarregar = useCallback(async () => {
    if (!oplId) return;
    // 26/11/2026: a contagem sai em lote com a dos outros cartões da tela (ContagemAnexos.ts); se o banco recusar, fica "…" em vez de "0"
    try { setCount(await contarAnexosDaOp(oplId)); } catch { /* segue sem número */ }
  }, [oplId]);
  useEffect(() => { recarregar(); }, [recarregar]);
  return [count, recarregar];
}

export default function OplAnexosWidget({ opl, setor, currentUser, tipoFixo = null, compact = true }: { opl: Opl; setor: string; currentUser: UsuarioLogado; tipoFixo?: string | null; compact?: boolean }) {
  const [count, setCount] = useState<number | null>(null);
  const [modal, setModal] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const loadCount = useCallback(async () => {
    try { setCount(await contarAnexosDaOp(opl.id)); } catch { /* segue sem número: mostra "…" */ }
  }, [opl.id]);

  useEffect(() => { loadCount(); }, [loadCount]);

  const uploadDireto = async (files: FileList) => {
    setUploading(true);
    const falhas: string[] = [];   // 16/10/2026: o envio que falhava era ignorado, o arquivo só não aparecia na lista
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const url = await uploadOplAnexo(f, opl.opl);
      if (!url) { falhas.push(f.name + ' (' + motivoDoUltimoEnvio() + ')'); continue; }
      const isImg = f.type.startsWith('image/');
      const { error: erroReg } = await supabase.from('opl_anexos').insert([{
        opl_id:     opl.id,
        opl_numero: opl.opl,
        setor,
        tipo:       tipoFixo || (isImg ? 'foto' : 'documento'),
        nome:       f.name,
        url,
        criado_por: currentUser?.nome,
      }]);
      if (erroReg) falhas.push(f.name + ' (o arquivo subiu, mas não foi registrado na OP: ' + erroReg.message + ')');
    }
    if (fileRef.current) fileRef.current.value = '';
    setUploading(false);
    if (falhas.length) alert('Estes arquivos NÃO foram anexados:\n\n' + falhas.join('\n'));
    loadCount();
  };

  const isChecklist = tipoFixo === 'checklist_entrega';
  const isProposta  = tipoFixo === 'proposta';
  const isOrcamento = tipoFixo === 'orcamento';

  const btnIcone   = isChecklist ? mdiCheckCircleOutline : isProposta ? mdiClipboardTextOutline : isOrcamento ? mdiCurrencyUsd : mdiPaperclip;
  const btnTexto   = uploading ? '...' : isChecklist ? 'PDF' : isProposta ? 'Prop.' : isOrcamento ? 'Orc.' : '';
  const acceptAttr = isChecklist ? '.pdf'
    : (isProposta || isOrcamento) ? `.doc,.docx,${EXT_PLANILHAS},.pdf,.txt`
    : `.pdf,.doc,.docx,.png,.jpg,.jpeg,.gif,.webp,${EXT_PLANILHAS},.txt`;

  return (
    <>
      <div className="acn-anx-mini">
        {/* Botão Anexar */}
        <label title={TIPO_LABEL[tipoFixo || 'documento'] || 'Anexar arquivo'}
          className={'acn-b acn-b-primario acn-anx-anexar' + (compact ? ' acn-b-p' : '') + (uploading ? ' ocupado' : '')} data-anx-opl={tipoFixo || 'documento'}>
          {!uploading && <Icone path={btnIcone} size={compact ? 13 : 15} />}{btnTexto}
          <input ref={fileRef} type="file" multiple
            accept={acceptAttr}
            onChange={e => { if (e.target.files?.length) uploadDireto(e.target.files); }}
            hidden disabled={uploading} />
        </label>

        {/* Botão Ver arquivos */}
        <Botao pequeno={compact} variante={count && count > 0 ? 'primario' : 'secundario'} className="acn-anx-ver" data-anx-opl={tipoFixo || ''}
          icone={TIPO_ICONE[tipoFixo || ''] || mdiFolderOutline} onClick={() => setModal(true)} title="Ver arquivos">
          {count !== null ? count : '…'}
        </Botao>
      </div>

      {/* direto na página: dentro da coluna "Ações", que é fixa, as outras linhas da lista ficavam por cima da janela */}
      {modal && createPortal(
        <ModalAnexos
          opl={opl}
          setor={setor}
          currentUser={currentUser}
          tipo={tipoFixo}
          onClose={() => { setModal(false); loadCount(); }}
        />, document.body)}
    </>
  );
}
