import React, { useState, useEffect, useRef, useCallback } from 'react';
import { bancoOp as supabase } from './banco';
import { enviarArquivoPrivado } from './ArquivoPrivado';   // 26/11/2026 (plano do bucket privado, B2)
import { LinkDeArquivo, GrupoDeArquivos, BotaoBaixarArquivo } from './ArquivoPrivadoTela';   // 26/11/2026 (plano do bucket privado, B2)
import { contarAnexosDaOp } from './ContagemAnexos';
import { registrarFalhaDeEnvio, motivoDoUltimoEnvio } from './ErroDeArquivo';
import { EXT_PLANILHAS, contentTypeUpload } from './FormatosArquivo';
import { confirmar } from './Feedback';
import { Botao } from './Interface';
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
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('opl_anexos')
      .select('*').eq('opl_id', opl.id)
      .order('criado_em', { ascending: false });
    setAnexos(data || []);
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
  const iconeModal = isChecklistMode ? mdiCheckCircleOutline : tipoFixo === 'proposta' ? mdiClipboardTextOutline : tipoFixo === 'orcamento' ? mdiCurrencyUsd : mdiPaperclip;
  return (
    <div className="modal-overlay acn-anx-ov"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={'modal-box acn-modal-cadastro acn-anx-jan' + (arrastando ? ' arrastando' : '')} role="dialog" aria-label={tituloModal}
        onDragEnter={aoEntrar} onDragOver={aoPassar} onDragLeave={aoSair} onDrop={aoSoltar}>

        {/* Header */}
        <div className="acn-modal-cab">
          <div className="acn-anx-cab-txt">
            <span className="modal-title">
              <Icone path={iconeModal} size={18} />{tituloModal} — {opl.opl}
            </span>
            <div className="acn-ajuda">
              {opl.chassi ? `Chassi: ${opl.chassi}` : ''} {opl.tipo_projeto ? `· ${opl.tipo_projeto}` : ''}
            </div>
          </div>
          <Botao variante="discreto" pequeno icone={mdiClose} aria-label="Fechar" onClick={onClose} />
        </div>

        {/* Upload */}
        <div className="acn-anx-upload">
          <div className="acn-anx-envio">
            <label className={'acn-b acn-b-primario acn-anx-anexar' + (uploading ? ' ocupado' : '')} data-anx-opl={tipoFixo || 'documento'}>
              {uploading ? 'Enviando...'
                : isChecklistMode ? <><Icone path={mdiPaperclip} size={14} />Anexar Checklist (PDF)</>
                : tipoFixo === 'proposta' ? <><Icone path={mdiClipboardTextOutline} size={14} />Anexar Proposta (Word / planilha)</>
                : tipoFixo === 'orcamento' ? <><Icone path={mdiCurrencyUsd} size={14} />Anexar Orçamento (Word / planilha)</>
                : <><Icone path={mdiPaperclip} size={14} />Anexar Arquivo</>}
              <input ref={fileRef} type="file" multiple
                accept={aceitos}
                onChange={e => { if (e.target.files?.length) upload(e.target.files); }}
                hidden disabled={uploading} />
            </label>
            <span className="acn-ajuda">{arrastando ? 'Solte os arquivos para anexar.' : 'Ou arraste os arquivos para dentro desta janela.'}</span>
            {isChecklistMode && (
              <span className="acn-ajuda">Aceita apenas PDF</span>
            )}
            {(tipoFixo === 'proposta' || tipoFixo === 'orcamento') && (
              <span className="acn-ajuda">Word (.doc/.docx), PDF e planilhas (.xlsx, .xlsm, .xlsb, .xls, .ods, .csv...)</span>
            )}
          </div>
        </div>

        {/* Lista de anexos */}
        <div className="acn-modal-corpo acn-anx-lista">
          {loading ? (
            <div className="acn-empty">Carregando...</div>
          ) : anexos.length === 0 ? (
            <div className="acn-empty">
              {isChecklistMode ? 'Nenhum checklist anexado.' : 'Nenhum arquivo anexado.'}
            </div>
          ) : (
            <GrupoDeArquivos zip={`OP ${opl.opl} - anexos`}>
            <div className="acn-anx-itens">
              {/* Filtros por tipo (somente modo geral) */}
              {!isChecklistMode && (
                <div className="acn-anx-pills">
                  {[...new Set(anexos.map(a => a.tipo))].map(t => (
                    <span key={t} className="acn-anx-pill" data-anx-opl={t}>
                      <Icone path={TIPO_ICONE[t] || mdiFileDocumentOutline} size={11} /> {TIPO_LABEL[t] || t} ({anexos.filter(a=>a.tipo===t).length})
                    </span>
                  ))}
                </div>
              )}

              {anexos.map(a => (
                <div key={a.id} className="acn-anx-item">
                  <span className="acn-anx-tag grande">
                    <Icone path={TIPO_ICONE[a.tipo] || mdiFileDocumentOutline} size={18} />
                  </span>
                  <div className="acn-anx-info">
                    <LinkDeArquivo semBaixar valor={a.url} className="acn-anx-nome">
                      {a.nome}
                    </LinkDeArquivo>
                    <div className="acn-ajuda">
                      {a.setor} · {a.criado_por} · {fmtDT(a.criado_em)}
                    </div>
                  </div>
                  <div className="acn-anx-acoes">
                    <LinkDeArquivo semBaixar valor={a.url} className="acn-b acn-b-primario acn-b-p">
                      Abrir
                    </LinkDeArquivo>
                    <BotaoBaixarArquivo valor={a.url} nome={a.nome} texto="Baixar" />
                    <Botao variante="perigo-sec" pequeno icone={mdiClose} aria-label="Remover arquivo" onClick={() => excluir(a.id)} />
                  </div>
                </div>
              ))}
            </div>
            </GrupoDeArquivos>
          )}
        </div>

        <div className="acn-modal-rodape acn-anx-rodape">
          <span className="acn-ajuda">{anexos.length} arquivo{anexos.length !== 1 ? 's' : ''}</span>
          <Botao onClick={onClose}>Fechar</Botao>
        </div>
      </div>
    </div>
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

      {modal && (
        <ModalAnexos
          opl={opl}
          setor={setor}
          currentUser={currentUser}
          tipo={tipoFixo}
          onClose={() => { setModal(false); loadCount(); }}
        />
      )}
    </>
  );
}
