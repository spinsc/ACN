// O PDF na entrada de documentos (08/12/2026): o que foi solto, o quadro "PDF" das janelas da nota e do frete e o registro do documento que só veio em PDF.
import { useRef, useState } from 'react';
import { mdiPaperclip, mdiFilePlusOutline } from '@mdi/js';
import { Botao, Faixa, Selo, type Familia } from './Interface';
import { LinkDeArquivo, GrupoDeArquivos } from './ArquivoPrivadoTela';
import { JanelaFis } from './FiscalPecasVn';
import { ParteVn } from './VisualNovo';
import { CampoMoeda } from './CampoMoeda';
import { EscolhaDeEmpresa } from './EscolhaDeEmpresa';
import { codigoDaEmpresa } from './Empresas';
import { formatarDocumento } from './ComprasFornecedores';
import { dataCurta } from './FiscalEntradaComum';
import type { LinhaDoPdf, DocumentoSoEmPdf, SituacaoDoPdf } from './FiscalPdf';
import type { PdfGuardado, FormSoPdf } from './FiscalPdfDados';

const LIMITE_NA_TELA = 200;
const nomeDoDocumento = (chave: string) => `${chave.slice(20, 22) === '55' ? 'NF' : 'CT-e'} ${Number(chave.slice(25, 34))}`;

const ROTULO: Record<SituacaoDoPdf, { texto: string; familia: Familia; explica: string }> = {
  vai: { texto: 'Vai junto', familia: 'ok', explica: 'É anexado ao documento quando você clicar em "Guardar".' },
  ja_anexado: { texto: 'Já anexado', familia: 'neutro', explica: 'Este arquivo já está no documento.' },
  sem_documento: { texto: 'Falta o XML', familia: 'atencao', explica: 'Não há XML deste documento. Solte o XML ou registre só pelo PDF.' },
  sem_chave: { texto: 'Sem chave', familia: 'atencao', explica: 'Não achei a chave de acesso (PDF que é só imagem, ou de outro tipo). Anexe pela janela do documento.' },
  nao_auxiliar: { texto: 'Não é DANFE/DACTE', familia: 'atencao', explica: 'Cita a chave, mas não parece o documento. Se quiser guardá-lo, anexe pela janela do documento.' },
};

// ═══ Os PDFs soltos ═════════════════════════════════════════════════════════════════════════
export function PdfsLidos({ linhas, semXml, podeRegistrar, onRegistrar }: { linhas: LinhaDoPdf[]; semXml: DocumentoSoEmPdf[]; podeRegistrar: boolean; onRegistrar: (d: DocumentoSoEmPdf) => void }) {
  // o que pede atenção vem primeiro: um mês traz centenas de PDFs que "vão junto"
  const ordem: SituacaoDoPdf[] = ['sem_documento', 'sem_chave', 'nao_auxiliar', 'vai', 'ja_anexado'];
  const ordenadas = [...linhas].sort((a, b) => ordem.indexOf(a.situacao) - ordem.indexOf(b.situacao));
  return (
    <>
      <h3 className="acn-fis-tit">PDFs lidos ({linhas.length})</h3>
      {semXml.length > 0 && (
        <div className="acn-fcad-resultado">
          <Faixa tom="atencao">{semXml.length} documento(s) só apareceu(ram) em PDF. Se o XML não vai chegar, registre pelo PDF: o número e o fornecedor saem da chave, e você confere o dia e o valor.</Faixa>
          {semXml.map(d => (
            <div key={d.chave} className="acn-fcad-achado">
              <Selo familia="atencao" ponto={false}>{d.tipo === 'nota' ? 'NF' : 'CT-e'} {d.numero}</Selo>
              <span>CNPJ {formatarDocumento(d.cnpj)} · {d.arquivos[0]}</span>
              {podeRegistrar && <Botao pequeno icone={mdiFilePlusOutline} onClick={() => onRegistrar(d)}>Registrar só pelo PDF</Botao>}
            </div>
          ))}
        </div>
      )}
      <div className="acn-rolagem">
        <table className="acn-tabela acn-densa">
          <thead><tr><th>Arquivo</th><th>Documento</th><th>O que acontece</th></tr></thead>
          <tbody>
            {ordenadas.slice(0, LIMITE_NA_TELA).map(l => (
              <tr key={l.hash}>
                <td>{l.arquivo}</td>
                <td className="acn-fcad-num">{l.chaves.map(nomeDoDocumento).join(' · ') || '—'}</td>
                <td><div className="acn-fcad-achado"><Selo familia={ROTULO[l.situacao].familia} ponto={false}>{ROTULO[l.situacao].texto}</Selo><span className="acn-fraco">{l.erro || ROTULO[l.situacao].explica}</span></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {ordenadas.length > LIMITE_NA_TELA && <Faixa tom="atencao">Mostrando {LIMITE_NA_TELA} de {ordenadas.length} PDFs (os que pedem atenção vêm primeiro); o botão Guardar leva todos.</Faixa>}
    </>
  );
}

// ═══ O quadro "PDF" da janela de um documento ═══════════════════════════════════════════════
export function PdfsDoDocumento({ pdfs, erro, podeAnexar, onAnexar }: { pdfs: PdfGuardado[]; erro: string; podeAnexar: boolean; onAnexar: (arquivos: File[]) => Promise<string> }) {
  const campo = useRef<HTMLInputElement>(null);
  const [enviando, setEnviando] = useState(false);
  const [falha, setFalha] = useState('');
  const anexar = async (arquivos: File[]) => {
    if (!arquivos.length || enviando) return;
    setEnviando(true); setFalha('');
    setFalha(await onAnexar(arquivos));
    setEnviando(false);
  };
  return (
    <ParteVn titulo="PDF"><div className="acn-fcad-resultado">
      {erro ? <Faixa tom="erro">Não foi possível ler os PDFs ({erro}).</Faixa> : !pdfs.length && <p className="acn-fcad-dica">Nenhum PDF anexado.</p>}
      <GrupoDeArquivos zip="pdfs-do-documento">
        {pdfs.map(p => <div key={p.hash} className="acn-fcad-achado"><LinkDeArquivo valor={p.arquivo} nome={p.nome}>{p.nome}</LinkDeArquivo><span className="acn-fraco">anexado em {dataCurta(p.anexado_em)}</span></div>)}
      </GrupoDeArquivos>
      {falha && <Faixa tom="erro">{falha}</Faixa>}
      {podeAnexar && (
        <div data-acn-nao-suja>{/* sobe na hora: não é algo por salvar */}
          <input ref={campo} className="acn-fcad-arquivo" type="file" accept=".pdf,application/pdf" multiple aria-label="Escolher o PDF do documento" onChange={e => { anexar([...(e.target.files || [])]); e.target.value = ''; }} />
          <Botao pequeno icone={mdiPaperclip} disabled={enviando} onClick={() => campo.current?.click()}>{enviando ? 'Enviando…' : 'Anexar PDF'}</Botao>
        </div>
      )}
    </div></ParteVn>
  );
}

// ═══ Registrar o documento que só veio em PDF ═══════════════════════════════════════════════
export function RegistrarSoPdfModal({ doc, nomeSugerido, onClose, onRegistrar }: { doc: DocumentoSoEmPdf; nomeSugerido: string; onClose: () => void; onRegistrar: (f: FormSoPdf) => Promise<string> }) {
  const frete = doc.tipo === 'frete';
  const [nome, setNome] = useState(nomeSugerido);
  const [dia, setDia] = useState('');
  const [valor, setValor] = useState('');
  const [empresa, setEmpresa] = useState<ReturnType<typeof codigoDaEmpresa>>(null);
  const [pago, setPago] = useState<boolean | null>(null);
  const [gravando, setGravando] = useState(false);
  const [erro, setErro] = useState('');
  const [ano, mes] = doc.mes.split('-').map(Number);
  const ultimo = `${doc.mes}-${String(new Date(ano, mes, 0).getDate()).padStart(2, '0')}`;
  const falta = [!nome.trim() && 'o nome de quem emitiu', !dia && 'o dia de emissão', !(Number(valor) > 0) && 'o valor', !empresa && 'a empresa', frete && pago === null && 'quem paga o frete'].filter(Boolean);
  const gravar = async () => {
    if (falta.length || gravando || !empresa) return;
    setGravando(true); setErro('');
    const e = await onRegistrar({ chave: doc.chave, empresa, emitente_nome: nome.trim(), emissao_dia: dia, valor, pago_por_nos: frete ? pago : null, nfe_chaves: doc.notasCitadas, arquivo: doc.arquivos[0] });
    setGravando(false);
    if (e) setErro(e); else onClose();
  };
  return (
    <JanelaFis titulo={`Registrar só pelo PDF · ${frete ? 'CT-e' : 'NF'} ${doc.numero}`} onClose={onClose}
      rodape={<><Botao variante="primario" disabled={!!falta.length || gravando} onClick={gravar}>{gravando ? 'Registrando…' : 'Registrar'}</Botao><Botao onClick={onClose}>Cancelar</Botao></>}>
      <p className="acn-fcad-dica">Sem o XML o sistema não tem itens, parcelas nem a resposta da SEFAZ. O documento fica marcado como "Só PDF" e, se o XML chegar depois, é substituído por ele.</p>
      <dl className="acn-fcad-dados">
        <div><dt>CNPJ de quem emitiu (da chave)</dt><dd>{formatarDocumento(doc.cnpj)}</dd></div>
        <div><dt>Mês (da chave)</dt><dd>{String(mes).padStart(2, '0')}/{ano}</dd></div>
        <div><dt>Arquivo</dt><dd>{doc.arquivos[0]}</dd></div>
      </dl>
      <label className="acn-fcad-campo"><span>Nome de quem emitiu</span><input className="acn-input" value={nome} onChange={e => setNome(e.target.value)} aria-label="Nome de quem emitiu" /></label>
      <label className="acn-fcad-campo"><span>Dia de emissão</span><input className="acn-input" type="date" min={`${doc.mes}-01`} max={ultimo} value={dia} onChange={e => setDia(e.target.value)} aria-label="Dia de emissão" /></label>
      <label className="acn-fcad-campo"><span>{frete ? 'Valor do frete' : 'Valor da nota'}</span><CampoMoeda value={valor} onChange={v => setValor(v)} aria-label="Valor do documento" className="acn-input" /></label>
      <EscolhaDeEmpresa rotulo={frete ? 'Empresa do frete' : 'Empresa que recebeu a nota'} valor={empresa} onChange={setEmpresa} />
      {frete && (
        <fieldset className="acn-fis-escolha"><legend>Quem paga o frete?</legend>
          <label><input type="radio" name="pago" checked={pago === true} onChange={() => setPago(true)} /> Nós pagamos</label>
          <label><input type="radio" name="pago" checked={pago === false} onChange={() => setPago(false)} /> O outro lado paga</label>
        </fieldset>
      )}
      {frete && doc.notasCitadas.length > 0 && <p className="acn-fcad-dica">O PDF cita a(s) nota(s) {doc.notasCitadas.map(k => Number(k.slice(25, 34))).join(', ')}, que ficam ligadas a este frete.</p>}
      {erro && <Faixa tom="erro">{erro}</Faixa>}
      {!erro && falta.length > 0 && <p className="acn-fcad-dica">Falta: {falta.join(', ')}.</p>}
    </JanelaFis>
  );
}
