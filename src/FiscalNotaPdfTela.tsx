// As peças de tela do PDF da nota emitida (07/12/2026): o campo de anexar ao faturar, os links que abrem o PDF e a janela "Anexar PDF de nota emitida"
// (para as notas faturadas antes da regra). Regras em FiscalNotaPdf.ts, banco em FiscalNotaPdfDados.ts.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { mdiClose, mdiFilePdfBox, mdiPaperclip } from '@mdi/js';
import Icone from './Icone';
import { LinkDeArquivo } from './ArquivoPrivadoTela';
import { Botao, Faixa, Selo } from './Interface';
import { confirmar, mostrarAviso } from './Feedback';
import { logChange } from './AuditSystem';
import { podeVerValores } from './utils/permissoes';
import { dataBR } from './DataDaNota';
import { buscarNotasEmitidas, lerOPsDoMesmoNumero, dasMesmaNota, diaDaNota, descricaoDasNotas } from './CorrecaoDataDaNota';
import { chaveDoPdf, erroDoPdf, nomeDaNotaComNumero, notasDaOpComPdf, notasInformadas, opTemANota, pdfDaNota, ROTULO_DA_NOTA, type TipoDeNota } from './FiscalNotaPdf';
import { anexarPdfsDasNotas, lerPdfsDasNotas, type PdfDaNota } from './FiscalNotaPdfDados';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';

/** O botão de escolher o PDF de uma nota. Com o número digitado e sem arquivo ele fica vermelho: sem o PDF não se fatura. */
export function CampoPdfDaNota({ tipo, numero, arquivo, onChange, desativado, rotulo, botao = 'Anexar PDF' }: {
  tipo: TipoDeNota; numero?: string; arquivo?: File | null; onChange: (a: File | null) => void; desativado?: boolean; rotulo?: string; botao?: string;
}) {
  const campo = useRef<HTMLInputElement>(null);
  const [recusa, setRecusa] = useState('');
  const nome = rotulo || `PDF da ${ROTULO_DA_NOTA[tipo]}`;
  const escolher = (e: React.ChangeEvent<HTMLInputElement>) => {
    const a = e.target.files?.[0] || null;
    e.target.value = '';
    if (!a) return;
    const erro = erroDoPdf(a);
    setRecusa(erro);
    if (!erro) onChange(a);
  };
  return (
    <div className="acn-pdfnf" data-teste="campo-pdf-da-nota">
      <input ref={campo} type="file" accept="application/pdf,.pdf" hidden onChange={escolher} aria-label={nome} />
      {arquivo ? (
        <>
          <span className="acn-pdfnf-nome" title={arquivo.name}><Icone path={mdiFilePdfBox} size={14} /><span>{arquivo.name}</span></span>
          <Botao pequeno variante="discreto" icone={mdiClose} disabled={desativado} onClick={() => onChange(null)} aria-label={'Tirar o ' + nome} title={'Tirar o ' + nome} />
        </>
      ) : (
        <Botao pequeno variante={String(numero || '').trim() ? 'perigo-sec' : 'discreto'} icone={mdiPaperclip} disabled={desativado} onClick={() => campo.current?.click()} title={nome + ' (obrigatório para faturar)'}>
          {botao}
        </Botao>
      )}
      {recusa && <div className="acn-txt-erro acn-pdfnf-recusa">{recusa}</div>}
    </div>
  );
}

/** Os PDFs das OPs da tela. Só relê quando a lista de OPs muda (ou quando se pede): não entra na atualização periódica. */
export function usePdfsDasNotas(oplIds: string[]) {
  const chave = [...oplIds].sort().join(',');
  const [estado, setEstado] = useState<{ linhas: PdfDaNota[]; erro: string }>({ linhas: [], erro: '' });
  const [volta, setVolta] = useState(0);
  useEffect(() => {
    if (!chave) { setEstado({ linhas: [], erro: '' }); return; }
    let vivo = true;
    lerPdfsDasNotas(chave.split(',')).then(r => { if (vivo) setEstado(r); });
    return () => { vivo = false; };
  }, [chave, volta]);
  const recarregar = useCallback(() => setVolta(v => v + 1), []);
  return { ...estado, recarregar };
}

/** O número da nota; com PDF anexado vira o link que o abre. */
export function NumeroComPdf({ texto, pdf, className }: { texto: string; pdf?: PdfDaNota | null; className?: string }) {
  const dentro = <><Icone path={pdf ? mdiFilePdfBox : mdiPaperclip} size={13} /> {texto}</>;
  if (!pdf) return <span className={className}>{texto}</span>;
  return (
    <LinkDeArquivo nome={pdf.nome} valor={pdf.arquivo} className={'acn-pdfnf-link ' + (className || '')} title={`Abrir o PDF (${pdf.nome})`} data-teste="abrir-pdf-da-nota">
      {dentro}
    </LinkDeArquivo>
  );
}

/** Na lista dos faturados: um link por nota com PDF, e o selo "sem PDF" que abre a janela de anexar. */
export function PdfsDaOpFaturada({ op, linhas, currentUser, onAnexar }: { op: Livre; linhas: PdfDaNota[]; currentUser: UsuarioLogado; onAnexar: () => void }) {
  if (!podeVerValores(currentUser)) return null;
  const notas = notasDaOpComPdf(op, linhas);
  if (!notas.length) return null;
  const semPdf = notas.filter(n => !n.pdf);
  return (
    <div className="acn-pdfnf-lista">
      {notas.filter(n => n.pdf).map(n => <NumeroComPdf key={chaveDoPdf(n.nota.tipo, n.nota.numero)} texto={`PDF ${nomeDaNotaComNumero(n.nota)}`} pdf={n.pdf} />)}
      {semPdf.length > 0 && <Selo familia="atencao" ponto={false} onClick={onAnexar} title={'Sem PDF: ' + semPdf.map(n => nomeDaNotaComNumero(n.nota)).join(', ') + '. Clique para anexar.'}>Sem PDF</Selo>}
    </div>
  );
}

/** As OPs que as mesmas notas cobrem: o grupo da NF-e e, quando a OP também tem NFS-e, o grupo dela. */
async function lerOpsDasMesmasNotas(op: Livre): Promise<{ lista: Livre[]; erro: string }> {
  const porNfe = await lerOPsDoMesmoNumero(op as never);
  if (porNfe.erro) return { lista: [op], erro: porNfe.erro };
  const achadas = new Map<string, Livre>(dasMesmaNota(op as never, porNfe.lista).map(o => [String(o.id), o]));
  if (op.numero_nf && op.numero_nf_servico) {
    const soServico = { ...op, numero_nf: '' };
    const porNfs = await lerOPsDoMesmoNumero(soServico as never);
    if (porNfs.erro) return { lista: [...achadas.values()], erro: porNfs.erro };
    const originais = new Map(porNfs.lista.map(o => [String(o.id), o]));
    for (const o of dasMesmaNota(soServico as never, porNfs.lista.map(o => ({ ...o, numero_nf: '' })))) {
      const original = originais.get(String(o.id));
      if (original && !achadas.has(String(o.id))) achadas.set(String(o.id), original);
    }
  }
  return { lista: [...achadas.values()].sort((a, b) => String(a.opl).localeCompare(String(b.opl), 'pt-BR', { numeric: true })), erro: '' };
}

/** "Anexar PDF de nota emitida": acha a nota (OP, número ou cliente), mostra as OPs que ela cobre e liga o PDF a elas. */
export function ModalAnexarPdfDaNota({ currentUser, inicial = null, onClose, onAnexado }: { currentUser: UsuarioLogado; inicial?: Livre | null; onClose: () => void; onAnexado?: () => void }) {
  const [termo, setTermo] = useState('');
  const [busca, setBusca] = useState<{ lista: Livre[]; erro: string; carregando: boolean; feita: boolean }>({ lista: [], erro: '', carregando: false, feita: false });
  const [escolhida, setEscolhida] = useState<Livre | null>(inicial);
  const [grupo, setGrupo] = useState<{ lista: Livre[]; erro: string; pronto: boolean }>({ lista: [], erro: '', pronto: false });
  const [pdfs, setPdfs] = useState<{ linhas: PdfDaNota[]; erro: string }>({ linhas: [], erro: '' });
  const [marcadas, setMarcadas] = useState<Set<string>>(new Set());
  const [arquivos, setArquivos] = useState<Record<string, File | null>>({});
  const [salvando, setSalvando] = useState(false);
  const trava = useRef(false);

  useEffect(() => {
    if (escolhida) return;
    if (termo.trim().length < 2) { setBusca({ lista: [], erro: '', carregando: false, feita: false }); return; }
    let vivo = true;
    setBusca(b => ({ ...b, carregando: true }));
    const t = setTimeout(async () => {
      const r = await buscarNotasEmitidas(termo);
      if (vivo) setBusca({ lista: r.lista as Livre[], erro: r.erro, carregando: false, feita: true });
    }, 350);
    return () => { vivo = false; clearTimeout(t); };
  }, [termo, escolhida]);

  useEffect(() => {
    if (!escolhida) return;
    let vivo = true;
    setGrupo({ lista: [], erro: '', pronto: false });
    setArquivos({});
    (async () => {
      const g = await lerOpsDasMesmasNotas(escolhida);
      const p = await lerPdfsDasNotas(g.lista.map(o => String(o.id)));
      if (!vivo) return;
      setPdfs(p);
      setMarcadas(new Set(g.lista.map(o => String(o.id))));
      setGrupo({ ...g, pronto: true });
    })();
    return () => { vivo = false; };
  }, [escolhida?.id]);

  const notas = escolhida ? notasInformadas(escolhida.numero_nf, escolhida.numero_nf_servico) : [];
  const alvos = grupo.lista.filter(o => marcadas.has(String(o.id)));
  const escolhidos = notas.filter(n => arquivos[chaveDoPdf(n.tipo, n.numero)]);
  const trocaria = escolhidos.filter(n => alvos.some(o => opTemANota(o, n) && pdfDaNota(o, n, pdfs.linhas)));
  const pronto = grupo.pronto && escolhidos.length > 0 && alvos.length > 0 && !salvando;
  const alternar = (id: string) => setMarcadas(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const anexar = async () => {
    if (trava.current || !pronto) return;
    trava.current = true; setSalvando(true);
    try {
      if (trocaria.length && !await confirmar(`Já há PDF anexado para ${trocaria.map(nomeDaNotaComNumero).join(' e ')}. Trocar pelo arquivo novo?`)) return;
      const r = await anexarPdfsDasNotas({ ops: alvos, notas: escolhidos, arquivos: k => arquivos[k], usuario: currentUser, somenteDaOp: true });
      if (r.erro) { mostrarAviso(r.erro, 'erro'); return; }
      for (const o of alvos) {
        const daOp = escolhidos.filter(n => opTemANota(o, n));
        if (daOp.length) logChange({ module: 'fiscal', entityType: 'oples', entityId: String(o.id), changeType: 'UPDATE', oldRow: { pdf_da_nota: null }, newRow: { pdf_da_nota: daOp.map(nomeDaNotaComNumero).join(', ') }, user: currentUser });
      }
      mostrarAviso(`PDF anexado em ${alvos.length === 1 ? 'OP ' + alvos[0].opl : alvos.length + ' OPs'}.`, 'ok');
      onAnexado?.();
      onClose();
    } finally { trava.current = false; setSalvando(false); }
  };

  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget && !salvando && !escolhidos.length) onClose(); }}>
      <div className="modal-box acn-modal-cadastro" role="dialog" aria-label="Anexar PDF de nota emitida" data-teste="anexar-pdf-da-nota">
        <div className="acn-modal-cab">
          <span className="modal-title"><Icone path={mdiFilePdfBox} size={16} /> Anexar PDF de nota emitida</span>
        </div>
        <div className="acn-modal-corpo acn-form-cheio">
          {!escolhida && (
            <>
              <div className="form-group">
                <label className="acn-label" htmlFor="apn-busca">Qual nota?</label>
                <input id="apn-busca" className="acn-input" autoFocus value={termo} onChange={e => setTermo(e.target.value)} placeholder="OP, número da NF-e ou NFS-e, ou cliente" />
                <div className="acn-ajuda">Acha qualquer nota já emitida, inclusive de OP já entregue. Digite pelo menos 2 caracteres.</div>
              </div>
              {busca.carregando && <div className="acn-ajuda">Buscando...</div>}
              {busca.erro && <Faixa tom="erro">Não foi possível buscar as notas ({busca.erro}). Tente de novo.</Faixa>}
              {!busca.carregando && !busca.erro && busca.feita && busca.lista.length === 0 && <div className="acn-ajuda">Nenhuma nota emitida encontrada para "{termo.trim()}".</div>}
              {busca.lista.length > 0 && (
                <div className="acn-rolagem">
                  <table className="acn-tabela acn-densa">
                    <thead><tr><th>OP</th><th>Cliente</th><th>Notas</th><th>Emitida em</th><th></th></tr></thead>
                    <tbody>
                      {busca.lista.map(o => (
                        <tr key={o.id}>
                          <td><strong className="acn-forte">{o.opl}</strong></td>
                          <td>{o.cliente_nome || '—'}</td>
                          <td>{descricaoDasNotas(o)}</td>
                          <td className="acn-num">{dataBR(diaDaNota(o.data_emissao_nf))}</td>
                          <td><Botao pequeno onClick={() => setEscolhida(o)}>Escolher</Botao></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {escolhida && (
            <>
              <div className="acn-ajuda">
                OP <strong>{escolhida.opl}</strong> · {escolhida.cliente_nome || '—'} · {descricaoDasNotas(escolhida)} · emitida em <strong>{dataBR(diaDaNota(escolhida.data_emissao_nf))}</strong>
              </div>
              {!inicial && <div><Botao pequeno variante="discreto" onClick={() => setEscolhida(null)}>← Outra nota</Botao></div>}
              {!grupo.pronto && <div className="acn-ajuda">Conferindo as OPs que esta nota cobre...</div>}
              {grupo.erro && <Faixa tom="erro">Não foi possível conferir se a nota cobre outras OPs ({grupo.erro}). Feche e tente de novo.</Faixa>}
              {pdfs.erro && <Faixa tom="erro">Não foi possível ver os PDFs já anexados ({pdfs.erro}).</Faixa>}
              {grupo.pronto && notas.length === 0 && <Faixa tom="erro">Esta OP não tem número de nota gravado.</Faixa>}
              {grupo.pronto && notas.map(n => {
                const atual = pdfDaNota(escolhida, n, pdfs.linhas);
                const chave = chaveDoPdf(n.tipo, n.numero);
                return (
                  <div key={chave} className="form-group">
                    <div className="acn-label">{nomeDaNotaComNumero(n)}</div>
                    {atual && <div className="acn-ajuda">Já anexado: <NumeroComPdf texto={atual.nome} pdf={atual} /> {atual.anexado_por_nome ? `por ${atual.anexado_por_nome}` : ''}</div>}
                    <CampoPdfDaNota tipo={n.tipo} numero={atual ? '' : n.numero} arquivo={arquivos[chave]} desativado={salvando} rotulo={`PDF da ${nomeDaNotaComNumero(n)}`} botao={atual ? 'Trocar PDF' : 'Anexar PDF'}
                      onChange={a => setArquivos(prev => ({ ...prev, [chave]: a }))} />
                  </div>
                );
              })}
              {grupo.pronto && grupo.lista.length > 1 && (
                <div>
                  <div className="acn-label">Estas notas cobrem {grupo.lista.length} OPs — o PDF vai para as marcadas</div>
                  <div className="acn-rolagem">
                    <table className="acn-tabela acn-densa">
                      <thead><tr><th></th><th>OP</th><th>Cliente</th><th>Notas</th></tr></thead>
                      <tbody>
                        {grupo.lista.map(o => (
                          <tr key={o.id}>
                            <td><input type="checkbox" checked={marcadas.has(String(o.id))} onChange={() => alternar(String(o.id))} aria-label={'Anexar na ' + o.opl} /></td>
                            <td><strong className="acn-forte">{o.opl}</strong></td>
                            <td>{o.cliente_nome || '—'}</td>
                            <td>{descricaoDasNotas(o)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
        <div className="acn-modal-rodape">
          <Botao onClick={onClose} disabled={salvando}>Cancelar</Botao>
          {escolhida && <Botao variante="primario" icone={mdiPaperclip} disabled={!pronto} onClick={anexar}>{salvando ? 'Anexando...' : 'Anexar PDF'}</Botao>}
        </div>
      </div>
    </div>
  );
}
