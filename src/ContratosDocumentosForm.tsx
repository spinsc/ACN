// A janela do DOCUMENTO da ata ou do contrato (L4c, 01/12/2026, PLANO_LICITACOES_CONTRATOS.md): anexar, ver, corrigir e cancelar.
// O documento tem um tipo (lista fixa de sete), um título, uma observação, a marca "mostra valores em reais" e, se a pessoa quiser, a ligação com UM registro da ata (um empenho, uma entrega, um aditivo
// ou uma nota). O arquivo sobe ao bucket privado, na pasta desta ata, ANTES da gravação (e o arquivo já enviado é reaproveitado se o banco recusar o documento e a pessoa tentar de novo). O arquivo
// NUNCA se troca: para trocar, anexa-se o documento novo e cancela-se o antigo (o histórico fica inteiro). Quem não tem a caixa "Ver valores" só anexa os tipos que não trazem valor e não vê a marca:
// o documento que mostra valores nem chega até ela (o banco o esconde).
// Na CORREÇÃO só vai ao banco o que mudou (o banco só mexe no que vem na chave). Nada se apaga. Gravar: só pelas funções do banco, e a janela só se fecha quando o banco confirmou.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { mdiCancel, mdiClose, mdiContentSaveOutline, mdiFileDocumentOutline, mdiFilePlusOutline, mdiPaperclip } from '@mdi/js';
import { Botao, Faixa } from './Interface';
import Icone from './Icone';
import { CampoRotulado } from './CampoRotulado';
import { useJanelaDialogo } from './JanelaDialogo';
import { confirmar, mostrarAviso, pedirTexto } from './Feedback';
import { LinkDeArquivo } from './ArquivoPrivadoTela';
import { cancelarDocumento, enviarArquivoDoDocumento, gravarDocumento } from './ContratosDocumentosDados';
import { dataBR, nomeDoInstrumento, type Instrumento } from './ContratosAtas';
import {
  ACEITA_DO_DOCUMENTO, LIMITE_DO_ARQUIVO_DO_DOCUMENTO_MB, definicaoDoTipo, erroDoArquivoDoDocumento, erroDoDocumento, erroDoMotivoDoCancelamentoDoDocumento, formDoDocumento, formDoDocumentoMudou,
  formDoNovoDocumento, haOutraAtaAtiva, modoDeReleituraDoDocumento, mostraValoresDeFato, motivoQueNaoCancelaODocumento, opcoesDeLigacao, payloadDoDocumento, textoDaEntradaDoDocumento, tipoTrazValor,
  tiposParaAnexar, tituloSugeridoDoArquivo,
  type ArquivoEnviado, type AvisoDoDocumento, type DocumentoDaAta, type FormDocumento, type OpcaoDeLigacao, type RegistrosDaAta, type TipoDeDocumento,
} from './ContratosDocumentos';
import './contratos.css';

const tamanhoBR = (bytes: number): string => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

type Props = {
  instrumento: Instrumento;
  /** O que a ata tem para o documento apontar (empenhos com as entregas, aditivos e notas), como a página leu. */
  registros: RegistrosDaAta;
  /** Todos os documentos que a pessoa vê: o aviso da "ata ou contrato assinado" repetida se confere contra eles (o banco confere de novo). */
  documentos: DocumentoDaAta[];
  /** Sem ele, anexa um documento novo; com ele, mostra, corrige e cancela (ou só lê, se está cancelado). */
  documento: DocumentoDaAta | null;
  /** O documento novo já nasce ligado a este registro ("empenho:<id>"): reservado para os botões das outras abas. */
  ligacaoInicial?: string;
  /** O banco disse que a pessoa vê valores: só então ela anexa os tipos que trazem valor e vê a marca "mostra valores". */
  verValores: boolean;
  podeEditar: boolean;
  /** O banco confirmou (anexou, corrigiu ou cancelou): quem chama relê a página, fecha a janela e mostra os avisos do banco. */
  aoConcluir: (avisos: AvisoDoDocumento[], titulo: string) => void;
  /** Só relê a página (empenhos, entregas, aditivos, notas e documentos), sem fechar a janela nem perder o digitado. */
  aoAtualizar: () => void;
  /** Outra pessoa mexeu no documento: quem chama fecha a janela e relê. */
  aoReler: () => void;
  aoFechar: () => void;
};

export function ModalDoDocumento({ instrumento, registros, documentos, documento, ligacaoInicial = '', verValores, podeEditar, aoConcluir, aoAtualizar, aoReler, aoFechar }: Props) {
  const editando = !!documento;
  const cancelado = documento?.situacao === 'cancelado';
  const somenteLeitura = editando && (cancelado || !podeEditar);
  const ehAta = instrumento.tipo === 'ata_srp';
  const inicial = useRef<FormDocumento>(documento ? formDoDocumento(documento) : formDoNovoDocumento(ligacaoInicial));
  const [form, setForm] = useState<FormDocumento>(inicial.current);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [erroDoArquivo, setErroDoArquivo] = useState('');
  const [erro, setErro] = useState('');
  // 'atualizar' = a página estava velha e o que foi digitado vale (o botão a lê de novo sem fechar); 'fechar' = o documento mudou: fecha e lê de novo
  const [releitura, setReleitura] = useState<'' | 'atualizar' | 'fechar'>('');
  const [salvando, setSalvando] = useState(false);
  const emAcao = useRef(false);   // o clique duplo não grava duas vezes
  // o arquivo que já subiu e o banco recusou o documento: na tentativa seguinte vale o mesmo, sem subir de novo
  const enviado = useRef<{ arquivo: File; valor: string; nome: string } | null>(null);
  const caixaRef = useRef<HTMLDivElement>(null);
  const set = <K extends keyof FormDocumento>(k: K, v: FormDocumento[K]) => setForm(f => ({ ...f, [k]: v }));

  const mudou = formDoDocumentoMudou(form, inicial.current) || arquivo !== null;
  useJanelaDialogo(caixaRef, { aoPedirFechar: async () => {
    if (!somenteLeitura && mudou && !await confirmar('O que foi digitado ainda não foi gravado e se perde.\nFechar mesmo assim?')) return;
    aoFechar();
  } });

  const tipos = useMemo(() => tiposParaAnexar(verValores), [verValores]);
  // o tipo que o documento já tem sempre aparece (um tipo que a pessoa não anexaria não some do campo de quem só está lendo)
  const tiposDoCampo = useMemo(() => {
    const atual = definicaoDoTipo(form.tipo);
    return atual && !tipos.some(x => x.id === atual.id) ? [...tipos, atual] : tipos;
  }, [tipos, form.tipo]);
  const tipoFixo = tipoTrazValor(form.tipo);
  const mostraDeFato = mostraValoresDeFato(form, verValores);
  const opcoes = useMemo(() => opcoesDeLigacao(registros, inicial.current.ligacao), [registros]);
  const grupos = useMemo(() => {
    const m = new Map<string, OpcaoDeLigacao[]>();
    for (const o of opcoes) m.set(o.grupo, [...(m.get(o.grupo) || []), o]);
    return [...m.entries()];
  }, [opcoes]);
  // Achado pelo teste D6 (01/12/2026): depois de "Ler os dados de novo", o registro que a pessoa tinha escolhido pode ter saído da lista (outra pessoa o cancelou). O campo cai em "Nenhum registro em
  // especial" na tela, mas o valor guardado seguia o antigo e o documento era recusado de novo por um motivo que a pessoa não via. Aqui o valor volta à ligação de partida da janela (a do documento
  // que está sendo corrigido, ou a que o botão já trouxe, ou nenhuma): o que se vê no campo é o que vai ao banco.
  useEffect(() => {
    if (!form.ligacao || opcoes.some(o => o.valor === form.ligacao)) return;
    setForm(f => (f.ligacao && !opcoes.some(o => o.valor === f.ligacao) ? { ...f, ligacao: inicial.current.ligacao } : f));
  }, [opcoes, form.ligacao]);
  const outraAta = form.tipo === 'ata_contrato' && (!documento || documento.tipo !== 'ata_contrato') ? haOutraAtaAtiva(documentos, documento ? documento.id : null) : null;
  const porqueNaoCancela = documento && !cancelado ? motivoQueNaoCancelaODocumento(documento) : '';

  const aposRecusa = (r: { erro?: string; codigo?: string; reler?: boolean }, padrao: string) => {
    setErro(r.erro || padrao);
    setReleitura(modoDeReleituraDoDocumento(r.codigo, r.reler));
  };

  const escolherArquivo = (f: File) => {
    const falta = erroDoArquivoDoDocumento(f);
    setErroDoArquivo(falta);
    if (falta) { setArquivo(null); return; }
    setArquivo(f);
    // a pessoa que ainda não deu título recebe o nome do arquivo como sugestão (ela pode mudar)
    setForm(x => (x.titulo.trim() ? x : { ...x, titulo: tituloSugeridoDoArquivo(f.name) }));
  };

  const salvar = async () => {
    const falta = erroDoDocumento(form, { original: documento, veValores: verValores, registros, arquivo });
    if (falta) { setErro(falta); setReleitura(''); return; }
    if (emAcao.current) return;
    emAcao.current = true; setSalvando(true); setErro(''); setReleitura('');
    try {
      let doArquivo: ArquivoEnviado | undefined;
      if (!documento && arquivo) {
        if (enviado.current && enviado.current.arquivo === arquivo) {
          doArquivo = { valor: enviado.current.valor, nome: enviado.current.nome };
        } else {
          const r = await enviarArquivoDoDocumento(instrumento.licitacao_id, instrumento.id, arquivo);
          if (!r.ok || !r.valor || !r.nome) { setErro(r.erro || 'Falha ao enviar o arquivo.'); return; }
          enviado.current = { arquivo, valor: r.valor, nome: r.nome };
          doArquivo = { valor: r.valor, nome: r.nome };
        }
      }
      const r = await gravarDocumento(documento ? documento.id : null, payloadDoDocumento(form, { original: documento, veValores: verValores, instrumentoId: instrumento.id, arquivo: doArquivo }), documento ? documento.atualizado_em : null);
      if (!r.ok) { aposRecusa(r, 'O banco não confirmou a gravação.'); return; }
      mostrarAviso(r.semMudanca ? 'Nada mudou neste documento.' : documento ? 'Documento corrigido.' : 'Documento anexado.', 'ok');
      aoConcluir(r.avisos || [], form.titulo.trim());
    } finally { emAcao.current = false; setSalvando(false); }
  };

  const cancelar = async () => {
    if (!documento || emAcao.current) return;
    // o botão já vem desligado nesse caso; a conferência fica aqui também porque a tela pode ter ficado velha entre o desenho e o clique
    if (porqueNaoCancela) { setErro(porqueNaoCancela); setReleitura('fechar'); return; }
    const motivo = await pedirTexto(`Cancelar o documento «${documento.titulo}»?\nA linha e o arquivo continuam guardados, com o motivo, mas o documento deixa de valer para ${ehAta ? 'a ata' : 'o contrato'}.\n\nDiga o motivo do cancelamento (5 letras ou mais):`);
    if (motivo === null) return;
    const falta = erroDoMotivoDoCancelamentoDoDocumento(motivo);
    if (falta) { setErro(falta); setReleitura(''); return; }
    emAcao.current = true; setSalvando(true); setErro(''); setReleitura('');
    try {
      const r = await cancelarDocumento(documento.id, motivo.trim(), documento.atualizado_em);
      if (!r.ok) { aposRecusa(r, 'O banco não confirmou o cancelamento.'); return; }
      mostrarAviso(`Documento «${documento.titulo}» cancelado.`, 'ok');
      aoConcluir([], documento.titulo);
    } finally { emAcao.current = false; setSalvando(false); }
  };

  const titulo = (editando ? documento!.titulo : 'Anexar documento') + (cancelado ? ' · cancelado' : '');
  const historico = (documento && Array.isArray(documento.historico) ? [...documento.historico] : []).reverse();
  const ajudaDoTipo = definicaoDoTipo(form.tipo)?.ajuda;

  return (
    <div className="modal-overlay acn-vn acn-lic-overlay acn-ct-ov">
      <div ref={caixaRef} className="modal-box acn-modal-cadastro acn-lic-jan acn-ct-form" role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1}>
        <div className="acn-modal-cab">
          <span className="modal-title"><Icone path={editando ? mdiFileDocumentOutline : mdiFilePlusOutline} size={18} />{titulo}</span>
          <Botao variante="discreto" pequeno icone={mdiClose} title="Fechar" aria-label="Fechar" onClick={aoFechar} />
        </div>

        <div className="acn-modal-corpo acn-form-cheio">
          <p className="acn-ajuda acn-ct-origem">
            {ehAta ? 'Da ata' : 'Do contrato'} <strong>{nomeDoInstrumento(instrumento)}</strong>{instrumento.orgao_gerenciador ? ` · ${instrumento.orgao_gerenciador}` : ''}.
            {!editando && ' Escolha o tipo, dê um título e anexe o arquivo. Se quiser, ligue o documento a um empenho, a uma entrega, a um aditivo ou a uma nota fiscal desta ata.'}
          </p>

          {cancelado && documento && (
            <Faixa tom="erro">Documento cancelado{documento.cancelado_em ? ` em ${new Date(documento.cancelado_em).toLocaleString('pt-BR')}` : ''}{documento.cancelado_por_nome ? ` por ${documento.cancelado_por_nome}` : ''}.
              {documento.motivo_cancelamento ? ` Motivo: ${documento.motivo_cancelamento}.` : ''} Ele não se altera; o arquivo continua guardado e abre pelo link abaixo.</Faixa>
          )}
          {outraAta && !somenteLeitura && (
            <Faixa tom="erro">Já existe outro documento ativo do tipo "Ata ou contrato assinado" nesta ata («{outraAta.titulo}»). Se este é o substituto, anexe-o e depois cancele o antigo (com o motivo).
              Isto só avisa: o documento grava mesmo assim.</Faixa>
          )}
          {erro && (
            <Faixa tom="erro" acao={releitura === 'atualizar' ? <Botao pequeno onClick={aoAtualizar}>Ler os dados de novo</Botao> : releitura === 'fechar' ? <Botao pequeno onClick={aoReler}>Fechar e ler de novo</Botao> : undefined}>{erro}</Faixa>
          )}

          <fieldset className="acn-ct-grupo" disabled={somenteLeitura}>
            <legend>O documento</legend>
            <div className="acn-grade-2 acn-ct-grade">
              <CampoRotulado rotulo="Tipo *" dica={ajudaDoTipo ? <span className="acn-ajuda">{ajudaDoTipo}</span> : undefined}>{id => (
                <select id={id} className="acn-input acn-lic-cheio" value={form.tipo} onChange={e => set('tipo', e.target.value as '' | TipoDeDocumento)}>
                  {!form.tipo && <option value="">Escolha o tipo…</option>}
                  {tiposDoCampo.map(x => <option key={x.id} value={x.id}>{x.rotulo}</option>)}
                </select>
              )}</CampoRotulado>
              <CampoRotulado rotulo="Título *" dica={<span className="acn-ajuda">Como a equipe vai procurar (ex.: "Ata assinada", "NE 2026NE000123").</span>}>{id => (
                <input id={id} className="acn-input acn-lic-cheio" value={form.titulo} maxLength={120} autoComplete="off" onChange={e => set('titulo', e.target.value)} />
              )}</CampoRotulado>
            </div>
            <CampoRotulado rotulo="Ligado a (opcional)" dica={<span className="acn-ajuda">{opcoes.length ? 'Deixe vazio se o documento é da ata ou do contrato em geral.' : 'Esta ata ainda não tem empenho, entrega, aditivo nem nota fiscal para ligar.'}</span>}>{id => (
              <select id={id} className="acn-input acn-lic-cheio" value={form.ligacao} disabled={!opcoes.length && !form.ligacao} onChange={e => set('ligacao', e.target.value)}>
                <option value="">Nenhum registro em especial</option>
                {grupos.map(([grupo, lista]) => (
                  <optgroup key={grupo} label={grupo}>
                    {lista.map(o => <option key={o.valor} value={o.valor}>{o.rotulo}{o.ativo ? '' : ' (cancelado)'}</option>)}
                  </optgroup>
                ))}
              </select>
            )}</CampoRotulado>
            <CampoRotulado rotulo="Observação (opcional)">{id => <textarea id={id} className="acn-input acn-lic-cheio" rows={2} value={form.observacao} onChange={e => set('observacao', e.target.value)} />}</CampoRotulado>
            {verValores ? (
              <div>
                <label className="acn-ct-marca"><input type="checkbox" checked={mostraDeFato} disabled={tipoFixo || somenteLeitura} onChange={e => set('mostra_valores', e.target.checked)} /> Este documento mostra valores em reais</label>
                <p className="acn-ajuda">{tipoFixo ? 'Este tipo de documento sempre mostra valores: só quem tem a caixa "Ver valores" o vê.'
                  : 'Marque se o documento traz preços ou valores em reais. Quem não tem a caixa "Ver valores" não vê os documentos marcados (a tela diz só quantos estão ocultos).'}</p>
              </div>
            ) : (
              <p className="acn-ajuda">Você anexa documentos que não mostram valores em reais (ofício, comprovante de entrega, outros). Ata ou contrato assinado, nota de empenho, termo aditivo e garantia mostram valores: só quem tem a caixa "Ver valores" os anexa.</p>
            )}
          </fieldset>

          <fieldset className="acn-ct-grupo">
            <legend>Arquivo</legend>
            {documento ? (
              <>
                <div className="acn-ct-arquivo-atual">
                  {documento.arquivo ? <LinkDeArquivo nome={documento.arquivo_nome} valor={documento.arquivo} className="acn-lic-link-info" title="Abrir o arquivo em outra aba"><Icone path={mdiPaperclip} size={13} />{documento.arquivo_nome || 'Arquivo'}</LinkDeArquivo> : '—'}
                </div>
                <p className="acn-ajuda">O arquivo de um documento não se troca: para trocar, anexe um documento novo e cancele este (com o motivo).</p>
              </>
            ) : (
              <>
                <div className="acn-ct-arquivo">
                  <span className="acn-ct-arquivo-rotulo">O arquivo do documento (PDF, imagem, Word ou Excel) *</span>
                  {arquivo ? (
                    <div className="acn-ct-arquivo-atual">
                      <Icone path={mdiPaperclip} size={13} /><strong>{arquivo.name}</strong><span className="acn-ajuda">{tamanhoBR(arquivo.size)} · sobe ao salvar</span>
                      <Botao pequeno variante="discreto" onClick={() => { setArquivo(null); setErroDoArquivo(''); }}>Tirar</Botao>
                    </div>
                  ) : (
                    <input type="file" className="acn-input acn-ct-arquivo-campo" aria-label="Escolher o arquivo do documento" accept={ACEITA_DO_DOCUMENTO}
                      onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) escolherArquivo(f); }} />
                  )}
                  {erroDoArquivo && <span className="acn-txt-erro" role="alert">{erroDoArquivo}</span>}
                </div>
                <p className="acn-ajuda">O arquivo tem até {LIMITE_DO_ARQUIVO_DO_DOCUMENTO_MB} MB e fica guardado com segurança {ehAta ? 'nesta ata' : 'neste contrato'}: só abre para quem entrou no sistema{verValores ? ' e, se o documento mostra valores, para quem tem a caixa "Ver valores"' : ''}.</p>
              </>
            )}
          </fieldset>

          {editando && !cancelado && podeEditar && (
            <p className="acn-ajuda">{porqueNaoCancela ? `Este documento não pode ser cancelado agora: ${porqueNaoCancela}` : 'Cancelar guarda o motivo e tira o documento da lista de ativos; a linha e o arquivo continuam guardados.'}</p>
          )}

          {editando && (
            <fieldset className="acn-ct-grupo">
              <legend>Histórico do documento</legend>
              {!historico.length ? <div className="acn-empty">Nenhuma alteração registrada.</div> : (
                <ol className="acn-ct-historico">
                  {historico.map((h, n) => (
                    <li key={n}>
                      <span className="acn-ct-hist-quando">{h.em ? new Date(h.em).toLocaleString('pt-BR') : '—'}</span>
                      <span><strong>{h.por || '—'}</strong> {textoDaEntradaDoDocumento(h)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </fieldset>
          )}
          {editando && documento && <p className="acn-ajuda">Anexado por {documento.criado_por_nome || '—'}{documento.criado_em ? ` em ${dataBR(documento.criado_em.slice(0, 10))}` : ''}.</p>}
        </div>

        <div className="acn-modal-rodape acn-ct-rodape-empenho">
          {!somenteLeitura && (
            <Botao data-acn-salvar variante="primario" icone={mdiContentSaveOutline} onClick={salvar} disabled={salvando}>
              {salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Anexar documento'}
            </Botao>
          )}
          <Botao onClick={aoFechar}>{somenteLeitura ? 'Fechar' : 'Cancelar'}</Botao>
          <span className="acn-ct-rodape-espaco" />
          {editando && !somenteLeitura && <Botao variante="perigo-sec" icone={mdiCancel} onClick={cancelar} disabled={salvando || !!porqueNaoCancela} title={porqueNaoCancela || 'Cancela este documento (o arquivo continua guardado)'}>Cancelar este documento</Botao>}
        </div>
      </div>
    </div>
  );
}
