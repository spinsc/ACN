// A janela da NOTA FISCAL da ata ou do contrato (L4b, 01/12/2026, PLANO_LICITACOES_CONTRATOS.md): lançar, ver, corrigir, registrar o pagamento e cancelar.
// A nota é lançada à mão contra UM empenho (e, se a pessoa quiser, contra a entrega dele que ela cobre); o PDF e o XML dela sobem ao bucket privado, na pasta desta ata, ANTES da gravação (e o
// arquivo já enviado é reaproveitado se o banco recusar a nota e a pessoa tentar de novo). O pagamento são três campos (previsto até, pago em e valor recebido) e a situação (A receber, Atrasada,
// Paga) é derivada deles: aqui só se mostra, sem alerta. Valor da nota e valor recebido só aparecem e só vão ao banco para quem vê valores.
// L4c (01/12/2026): o PDF e o XML trazem o valor da nota, então só quem vê valores os vê e os anexa (o banco recusa os outros, LN031): para os outros a janela diz isso e nem mostra o campo.
// Na EDIÇÃO só vai ao banco o que mudou (o banco só mexe no que vem na chave). O empenho da nota não se muda: para trocar, cancela-se a nota e lança-se outra. Nada se apaga; a nota paga não se
// cancela de uma vez (tire o pagamento antes). Gravar: só pelas funções do banco, e a janela só se fecha quando o banco confirmou.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { mdiCancel, mdiClose, mdiContentSaveOutline, mdiFileDocumentOutline, mdiFilePlusOutline, mdiPaperclip } from '@mdi/js';
import { Botao, Faixa, Selo, hojeISO } from './Interface';
import Icone from './Icone';
import { CampoRotulado } from './CampoRotulado';
import { CampoMoeda } from './CampoMoeda';
import { useJanelaDialogo } from './JanelaDialogo';
import { confirmar, mostrarAviso, pedirTexto } from './Feedback';
import { LinkDeArquivo } from './ArquivoPrivadoTela';
import { cancelarNota, enviarArquivoDaNota, gravarNota } from './ContratosNotasDados';
import { dataBR, nomeDoInstrumento, type Instrumento } from './ContratosAtas';
import type { Empenho } from './ContratosItens';
import {
  EMPRESAS_DA_NOTA, entregasParaANota, erroDaNota, erroDoArquivoDaNota, erroDoMotivoDoCancelamentoDaNota, formDaNota, formDaNotaMudou, formDaNovaNota, modoDeReleituraDaNota,
  motivoQueNaoCancelaANota, motivoQueNaoLancaNota, nomeDaNota, payloadDaNota, rotuloDaEntregaDaNota, textoDaEntradaDaNota, textoDoPagamento,
  type ArquivoParaGravar, type AvisoDaNota, type FormNota, type Nota, type TipoDeArquivoDaNota,
} from './ContratosNotas';
import './contratos.css';

/** O que a pessoa quer fazer com um dos arquivos: deixar como está, retirar o que está gravado ou trocar (ou pôr) um arquivo novo, que só sobe ao salvar. */
type EscolhaDeArquivo = { acao: 'manter' } | { acao: 'retirar' } | { acao: 'trocar'; arquivo: File };
const tamanhoBR = (bytes: number): string => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

function CampoDoArquivo({ tipo, atual, escolha, erro, desligado, aoEscolher, aoMudarEscolha }: {
  tipo: TipoDeArquivoDaNota;
  /** O que a nota já tem gravado (`null` = nada). */
  atual: { arquivo: string; nome: string | null } | null;
  escolha: EscolhaDeArquivo;
  erro: string;
  desligado: boolean;
  aoEscolher: (arquivo: File) => void;
  aoMudarEscolha: (e: EscolhaDeArquivo) => void;
}) {
  const rotulo = tipo === 'pdf' ? 'PDF' : 'XML';
  return (
    <div className="acn-ct-arquivo">
      <span className="acn-ct-arquivo-rotulo">{tipo === 'pdf' ? 'PDF da nota (DANFE)' : 'XML da nota'}</span>
      {atual && escolha.acao === 'manter' && (
        <div className="acn-ct-arquivo-atual">
          <LinkDeArquivo nome={atual.nome} valor={atual.arquivo} className="acn-lic-link-info" title={`Abrir o ${rotulo} em outra aba`}><Icone path={mdiPaperclip} size={13} />{atual.nome || `Arquivo ${rotulo}`}</LinkDeArquivo>
          {!desligado && <Botao pequeno variante="discreto" onClick={() => aoMudarEscolha({ acao: 'retirar' })}>Retirar</Botao>}
        </div>
      )}
      {escolha.acao === 'retirar' && (
        <div className="acn-ct-arquivo-atual">
          <span className="acn-txt-erro">O {rotulo} será retirado da nota ao salvar.</span>
          <Botao pequeno variante="discreto" onClick={() => aoMudarEscolha({ acao: 'manter' })}>Desfazer</Botao>
        </div>
      )}
      {escolha.acao === 'trocar' && (
        <div className="acn-ct-arquivo-atual">
          <Icone path={mdiPaperclip} size={13} /><strong>{escolha.arquivo.name}</strong><span className="acn-ajuda">{tamanhoBR(escolha.arquivo.size)} · sobe ao salvar</span>
          <Botao pequeno variante="discreto" onClick={() => aoMudarEscolha({ acao: 'manter' })}>Desfazer</Botao>
        </div>
      )}
      {!desligado && escolha.acao !== 'retirar' && (
        <input type="file" className="acn-input acn-ct-arquivo-campo" aria-label={atual ? `Trocar o ${rotulo} da nota` : `Escolher o ${rotulo} da nota`}
          accept={tipo === 'pdf' ? '.pdf,application/pdf' : '.xml,text/xml,application/xml'}
          onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) aoEscolher(f); }} />
      )}
      {erro && <span className="acn-txt-erro" role="alert">{erro}</span>}
    </div>
  );
}

type Props = {
  instrumento: Instrumento;
  /** Todos os empenhos da ata (ativos e cancelados), com as entregas. */
  empenhos: Empenho[];
  /** Todas as notas da ata: a repetição se confere contra elas antes de ir ao banco. */
  notas: Nota[];
  /** Sem ela, lança uma nota nova; com ela, mostra, corrige, registra o pagamento e cancela (ou só lê, se está cancelada). */
  nota: Nota | null;
  /** A nota nova já nasce com este empenho escolhido (o botão "Lançar nota" de um empenho). */
  empenhoInicial?: string;
  /** "Registrar pagamento": a janela abre com o cursor no dia do pagamento. */
  foco?: '' | 'pagamento';
  /** O banco disse que a pessoa vê valores: só então o valor da nota e o valor recebido aparecem. */
  verValores: boolean;
  podeEditar: boolean;
  /** O banco confirmou (lançou, corrigiu ou cancelou): quem chama relê a página, fecha a janela e mostra os avisos do banco. */
  aoConcluir: (avisos: AvisoDaNota[], nome: string) => void;
  /** Só relê a página (empenhos, entregas e notas), sem fechar a janela nem perder o digitado. */
  aoAtualizar: () => void;
  /** Outra pessoa mexeu na nota: quem chama fecha a janela e relê. */
  aoReler: () => void;
  aoFechar: () => void;
};

export function ModalDaNota({ instrumento, empenhos, notas, nota, empenhoInicial = '', foco = '', verValores, podeEditar, aoConcluir, aoAtualizar, aoReler, aoFechar }: Props) {
  const editando = !!nota;
  const cancelada = nota?.situacao === 'cancelada';
  const somenteLeitura = editando && (cancelada || !podeEditar);
  const ehAta = instrumento.tipo === 'ata_srp';
  const hoje = hojeISO();
  const inicial = useRef<FormNota>(nota ? formDaNota(nota) : formDaNovaNota(instrumento, hoje, empenhos, empenhoInicial));
  const [form, setForm] = useState<FormNota>(inicial.current);
  const [pdf, setPdf] = useState<EscolhaDeArquivo>({ acao: 'manter' });
  const [xml, setXml] = useState<EscolhaDeArquivo>({ acao: 'manter' });
  const [erroDeArquivo, setErroDeArquivo] = useState({ pdf: '', xml: '' });
  const [erro, setErro] = useState('');
  // 'atualizar' = a página estava velha e o que foi digitado vale (o botão a lê de novo sem fechar); 'fechar' = a nota mudou: fecha e lê de novo
  const [releitura, setReleitura] = useState<'' | 'atualizar' | 'fechar'>('');
  const [salvando, setSalvando] = useState(false);
  const emAcao = useRef(false);   // o clique duplo não grava duas vezes
  // o arquivo que já subiu e o banco recusou a nota: na tentativa seguinte vale o mesmo, sem subir de novo
  const enviados = useRef<{ pdf?: { arquivo: File; valor: string; nome: string }; xml?: { arquivo: File; valor: string; nome: string } }>({});
  const caixaRef = useRef<HTMLDivElement>(null);
  const set = <K extends keyof FormNota>(k: K, v: FormNota[K]) => setForm(f => ({ ...f, [k]: v }));
  // tirar o pagamento tira o valor recebido junto (a mesma regra do banco: nota sem dia de pagamento não tem valor recebido)
  const setPago = (v: string) => setForm(f => ({ ...f, pago_em: v, valor_pago: v.trim() ? f.valor_pago : '' }));
  const setEmpenho = (v: string) => setForm(f => ({ ...f, empenho_id: v, entrega_id: '' }));

  const mudou = formDaNotaMudou(form, inicial.current) || pdf.acao !== 'manter' || xml.acao !== 'manter';
  useJanelaDialogo(caixaRef, { aoPedirFechar: async () => {
    if (!somenteLeitura && mudou && !await confirmar('O que foi digitado ainda não foi gravado e se perde.\nFechar mesmo assim?')) return;
    aoFechar();
  } });

  const empenhoDaNota = empenhos.find(e => e.id === (nota ? nota.empenho_id : form.empenho_id));
  const opcoesDeEmpenho = nota ? empenhos.filter(e => e.id === nota.empenho_id) : empenhos.filter(e => e.situacao === 'ativo');
  const entregas = useMemo(() => entregasParaANota(empenhoDaNota, nota ? nota.entrega_id : null), [empenhoDaNota, nota]);
  // Achado ao testar os documentos (D6, 01/12/2026), o mesmo defeito vale aqui: depois de "Ler os dados de novo" a entrega escolhida pode ter saído da lista (outra pessoa a cancelou). O campo cai em
  // "Nenhuma entrega em especial" na tela, mas o valor guardado seguia o da entrega cancelada e a nota era recusada de novo por um motivo que a pessoa não via (e escolher "Nenhuma" não muda nada, porque
  // já é o que o campo mostra). Aqui o valor volta ao de partida da janela (o da nota que está sendo corrigida, ou nenhum): o que se vê no campo é o que vai ao banco.
  useEffect(() => {
    if (!form.entrega_id || entregas.some(g => g.id === form.entrega_id)) return;
    setForm(f => (f.entrega_id && !entregas.some(g => g.id === f.entrega_id) ? { ...f, entrega_id: inicial.current.entrega_id } : f));
  }, [entregas, form.entrega_id]);
  const semEmpenho = !editando ? motivoQueNaoLancaNota(empenhos) : '';
  const porqueNaoCancela = nota && !cancelada ? motivoQueNaoCancelaANota(nota) : '';
  const pagamento = nota && cancelada ? null : textoDoPagamento({ situacao: 'ativa', pago_em: form.pago_em.trim() || null, pagamento_previsto_em: form.pagamento_previsto_em.trim() || null }, hoje);

  const aposRecusa = (r: { erro?: string; codigo?: string; reler?: boolean }, padrao: string) => {
    setErro(r.erro || padrao);
    setReleitura(modoDeReleituraDaNota(r.codigo, r.reler));
  };

  const escolherArquivo = (tipo: TipoDeArquivoDaNota, arquivo: File) => {
    const falta = erroDoArquivoDaNota(tipo, arquivo);
    setErroDeArquivo(e => ({ ...e, [tipo]: falta }));
    if (falta) return;
    (tipo === 'pdf' ? setPdf : setXml)({ acao: 'trocar', arquivo });
  };
  const mudarEscolha = (tipo: TipoDeArquivoDaNota, e: EscolhaDeArquivo) => {
    setErroDeArquivo(x => ({ ...x, [tipo]: '' }));
    (tipo === 'pdf' ? setPdf : setXml)(e);
  };

  /** O que gravar do arquivo: `undefined` = não mexe, `null` = retira, com valor = o que acabou de subir; 'falhou' = o envio não deu certo (a faixa vermelha já diz por quê). */
  const prepararArquivo = async (tipo: TipoDeArquivoDaNota, escolha: EscolhaDeArquivo): Promise<ArquivoParaGravar | 'falhou'> => {
    if (escolha.acao === 'manter') return undefined;
    if (escolha.acao === 'retirar') return null;
    const ja = enviados.current[tipo];
    if (ja && ja.arquivo === escolha.arquivo) return { valor: ja.valor, nome: ja.nome };
    const r = await enviarArquivoDaNota(instrumento.licitacao_id, instrumento.id, tipo, escolha.arquivo);
    if (!r.ok || !r.valor || !r.nome) { setErro(r.erro || `Falha ao enviar o ${tipo === 'pdf' ? 'PDF' : 'XML'}.`); setReleitura(''); return 'falhou'; }
    enviados.current[tipo] = { arquivo: escolha.arquivo, valor: r.valor, nome: r.nome };
    return { valor: r.valor, nome: r.nome };
  };

  const salvar = async () => {
    const falta = erroDaNota(form, { empenhos, original: nota, veValores: verValores, hoje, notas });
    if (falta) { setErro(falta); setReleitura(''); return; }
    if (emAcao.current) return;
    emAcao.current = true; setSalvando(true); setErro(''); setReleitura('');
    try {
      // quem não vê valores nem tem o campo do arquivo na janela: o PDF e o XML da nota trazem o valor e o banco os recusa dele
      const doPdf = verValores ? await prepararArquivo('pdf', pdf) : undefined;
      if (doPdf === 'falhou') return;
      const doXml = verValores ? await prepararArquivo('xml', xml) : undefined;
      if (doXml === 'falhou') return;
      const r = await gravarNota(nota ? nota.id : null, payloadDaNota(form, { original: nota, veValores: verValores, pdf: doPdf, xml: doXml }), nota ? nota.atualizado_em : null);
      if (!r.ok) { aposRecusa(r, 'O banco não confirmou a gravação.'); return; }
      const nome = nomeDaNota({ numero: form.numero.trim(), serie: form.serie.trim() || null });
      mostrarAviso(r.semMudanca ? 'Nada mudou nesta nota.' : nota ? `${nome} corrigida.` : `${nome} lançada.`, 'ok');
      aoConcluir(r.avisos || [], nome);
    } finally { emAcao.current = false; setSalvando(false); }
  };

  const cancelar = async () => {
    if (!nota || emAcao.current) return;
    // o botão já vem desligado nesse caso; a conferência fica aqui também porque a tela pode ter ficado velha entre o desenho e o clique
    if (porqueNaoCancela) { setErro(porqueNaoCancela); setReleitura('atualizar'); return; }
    const motivo = await pedirTexto(`Cancelar a ${nomeDaNota(nota).toLowerCase()}?\nA linha continua guardada, com o motivo, e o número dela fica livre para ser lançado de novo.\n\nDiga o motivo do cancelamento (5 letras ou mais):`);
    if (motivo === null) return;
    const falta = erroDoMotivoDoCancelamentoDaNota(motivo);
    if (falta) { setErro(falta); setReleitura(''); return; }
    emAcao.current = true; setSalvando(true); setErro(''); setReleitura('');
    try {
      const r = await cancelarNota(nota.id, motivo.trim(), nota.atualizado_em);
      if (!r.ok) { aposRecusa(r, 'O banco não confirmou o cancelamento.'); return; }
      mostrarAviso(`${nomeDaNota(nota)} cancelada.`, 'ok');
      aoConcluir([], nomeDaNota(nota));
    } finally { emAcao.current = false; setSalvando(false); }
  };

  const titulo = (editando ? nomeDaNota(nota!) : 'Lançar nota fiscal') + (cancelada ? ' · cancelada' : '');
  const historico = (nota && Array.isArray(nota.historico) ? [...nota.historico] : []).reverse();

  return (
    <div className="modal-overlay acn-vn acn-lic-overlay acn-ct-ov">
      <div ref={caixaRef} className="modal-box acn-modal-cadastro acn-lic-jan acn-ct-form" role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1}>
        <div className="acn-modal-cab">
          <span className="modal-title"><Icone path={editando ? mdiFileDocumentOutline : mdiFilePlusOutline} size={18} />{titulo}</span>
          <Botao variante="discreto" pequeno icone={mdiClose} title="Fechar" aria-label="Fechar" onClick={aoFechar} />
        </div>

        <div className="acn-modal-corpo acn-form-cheio">
          <p className="acn-ajuda acn-ct-origem">
            Da <strong>{nomeDoInstrumento(instrumento)}</strong>{instrumento.orgao_gerenciador ? ` · ${instrumento.orgao_gerenciador}` : ''}.
            {!editando && ` A nota fiscal é lançada contra um empenho: diga qual é, o número, o dia da emissão e, quando houver, o pagamento.${verValores ? ' Os arquivos da nota (PDF e XML) são opcionais e ficam guardados com segurança.' : ''}`}
          </p>

          {cancelada && nota && (
            <Faixa tom="erro">Nota cancelada{nota.cancelado_em ? ` em ${new Date(nota.cancelado_em).toLocaleString('pt-BR')}` : ''}{nota.cancelado_por_nome ? ` por ${nota.cancelado_por_nome}` : ''}.
              {nota.motivo_cancelamento ? ` Motivo: ${nota.motivo_cancelamento}.` : ''} Ela não se altera, e o número dela ficou livre; se a nota existe de verdade, lance-a de novo.</Faixa>
          )}
          {semEmpenho && <Faixa tom="erro">{semEmpenho}</Faixa>}
          {erro && (
            <Faixa tom="erro" acao={releitura === 'atualizar' ? <Botao pequeno onClick={aoAtualizar}>Ler os dados de novo</Botao> : releitura === 'fechar' ? <Botao pequeno onClick={aoReler}>Fechar e ler de novo</Botao> : undefined}>{erro}</Faixa>
          )}

          <fieldset className="acn-ct-grupo" disabled={somenteLeitura}>
            <legend>A nota</legend>
            <div className="acn-grade-2 acn-ct-grade">
              <CampoRotulado rotulo="Empenho *" dica={editando ? <span className="acn-ajuda">O empenho da nota não se muda: para trocar, cancele a nota e lance outra.</span> : undefined}>{id => (
                <select id={id} className="acn-input acn-lic-cheio" value={form.empenho_id} disabled={editando} onChange={e => setEmpenho(e.target.value)}>
                  {!editando && <option value="">Escolha o empenho…</option>}
                  {opcoesDeEmpenho.map(e => <option key={e.id} value={e.id}>{e.numero_ne}{e.situacao === 'cancelado' ? ' (cancelado)' : ''}</option>)}
                </select>
              )}</CampoRotulado>
              <CampoRotulado rotulo="Entrega que a nota cobre (opcional)" dica={<span className="acn-ajuda">{!empenhoDaNota ? 'Escolha o empenho primeiro.' : !entregas.length ? 'Este empenho ainda não tem entrega registrada.' : 'Deixe vazio se a nota cobre o empenho em geral.'}</span>}>{id => (
                <select id={id} className="acn-input acn-lic-cheio" value={form.entrega_id} disabled={!entregas.length} onChange={e => set('entrega_id', e.target.value)}>
                  <option value="">Nenhuma entrega em especial</option>
                  {entregas.map(g => <option key={g.id} value={g.id}>{rotuloDaEntregaDaNota(g)}</option>)}
                </select>
              )}</CampoRotulado>
            </div>
            <div className="acn-grade-2 acn-ct-grade">
              <CampoRotulado rotulo="Número da nota *">{id => <input id={id} className="acn-input acn-lic-cheio" value={form.numero} maxLength={20} autoComplete="off" onChange={e => set('numero', e.target.value)} />}</CampoRotulado>
              <CampoRotulado rotulo="Série (opcional)">{id => <input id={id} className="acn-input acn-lic-cheio" value={form.serie} maxLength={10} autoComplete="off" onChange={e => set('serie', e.target.value)} />}</CampoRotulado>
            </div>
            <div className="acn-grade-2 acn-ct-grade">
              <CampoRotulado rotulo="Empresa que emitiu *">{id => (
                <select id={id} className="acn-input acn-lic-cheio" value={form.empresa} onChange={e => set('empresa', e.target.value as FormNota['empresa'])}>
                  {EMPRESAS_DA_NOTA.map(x => <option key={x} value={x}>{x}</option>)}
                </select>
              )}</CampoRotulado>
              <CampoRotulado rotulo="Dia da emissão *">{id => <input id={id} type="date" className="acn-input acn-lic-cheio" value={form.data_emissao} max={hoje} onChange={e => set('data_emissao', e.target.value)} />}</CampoRotulado>
            </div>
            {verValores && (
              <CampoRotulado rotulo="Valor da nota (R$) *">{id => <CampoMoeda id={id} className="acn-input acn-lic-cheio" value={form.valor_total} onChange={reais => set('valor_total', reais)} />}</CampoRotulado>
            )}
          </fieldset>

          <fieldset className="acn-ct-grupo" disabled={somenteLeitura}>
            <legend>Pagamento</legend>
            <div className="acn-grade-2 acn-ct-grade">
              <CampoRotulado rotulo="Pagamento previsto até" dica={<span className="acn-ajuda">Quando o órgão deve pagar. Sem data, a nota fica "a receber" sem prazo.</span>}>{id => (
                <input id={id} type="date" className="acn-input acn-lic-cheio" value={form.pagamento_previsto_em} min={form.data_emissao || undefined} onChange={e => set('pagamento_previsto_em', e.target.value)} />
              )}</CampoRotulado>
              <CampoRotulado rotulo="Pago em" dica={<span className="acn-ajuda">O dia em que o pagamento entrou. Com ele a nota fica "paga"; apague para tirar o pagamento.</span>}>{id => (
                <input id={id} type="date" className="acn-input acn-lic-cheio" value={form.pago_em} min={form.data_emissao || undefined} max={hoje} autoFocus={foco === 'pagamento'} onChange={e => setPago(e.target.value)} />
              )}</CampoRotulado>
            </div>
            {verValores && (
              <CampoRotulado rotulo="Valor recebido (R$)" dica={<span className="acn-ajuda">Deixe vazio se o órgão pagou o valor da nota. Preencha só se entrou menos (retenção de imposto, por exemplo).</span>}>{id => (
                <CampoMoeda id={id} className="acn-input acn-lic-cheio" value={form.valor_pago} disabled={!form.pago_em.trim()} onChange={reais => set('valor_pago', reais)} />
              )}</CampoRotulado>
            )}
            {pagamento && (
              <p className="acn-ajuda acn-ct-pgto-linha">Situação do pagamento: <Selo familia={pagamento.familia}>{pagamento.selo}</Selo>{pagamento.detalhe ? <span>{pagamento.detalhe}</span> : null}</p>
            )}
          </fieldset>

          {verValores ? (
            <fieldset className="acn-ct-grupo" disabled={somenteLeitura}>
              <legend>Arquivos da nota</legend>
              <CampoDoArquivo tipo="pdf" atual={nota && nota.pdf_arquivo ? { arquivo: nota.pdf_arquivo, nome: nota.pdf_nome ?? null } : null} escolha={pdf} erro={erroDeArquivo.pdf} desligado={somenteLeitura}
                aoEscolher={f => escolherArquivo('pdf', f)} aoMudarEscolha={e => mudarEscolha('pdf', e)} />
              <CampoDoArquivo tipo="xml" atual={nota && nota.xml_arquivo ? { arquivo: nota.xml_arquivo, nome: nota.xml_nome ?? null } : null} escolha={xml} erro={erroDeArquivo.xml} desligado={somenteLeitura}
                aoEscolher={f => escolherArquivo('xml', f)} aoMudarEscolha={e => mudarEscolha('xml', e)} />
              {!somenteLeitura && <p className="acn-ajuda">Cada arquivo tem até 20 MB. Eles ficam nesta nota, na pasta {ehAta ? 'da ata' : 'do contrato'}, e só abrem para quem tem a caixa "Ver valores" (o PDF e o XML trazem o valor da nota).</p>}
            </fieldset>
          ) : (
            <p className="acn-ajuda">O PDF e o XML da nota trazem o valor da nota: só quem tem a caixa "Ver valores" os vê e os anexa.</p>
          )}

          <fieldset className="acn-ct-grupo" disabled={somenteLeitura}>
            <legend>Observação</legend>
            <CampoRotulado rotulo="Observação (opcional)">{id => <textarea id={id} className="acn-input acn-lic-cheio" rows={2} value={form.observacao} onChange={e => set('observacao', e.target.value)} />}</CampoRotulado>
          </fieldset>

          {editando && !cancelada && podeEditar && (
            <p className="acn-ajuda">{porqueNaoCancela ? `Esta nota não pode ser cancelada agora: ${porqueNaoCancela}` : 'Cancelar guarda o motivo e libera o número para ser lançado de novo; nada se apaga.'}</p>
          )}

          {editando && (
            <fieldset className="acn-ct-grupo">
              <legend>Histórico da nota</legend>
              {!historico.length ? <div className="acn-empty">Nenhuma alteração registrada.</div> : (
                <ol className="acn-ct-historico">
                  {historico.map((h, n) => (
                    <li key={n}>
                      <span className="acn-ct-hist-quando">{h.em ? new Date(h.em).toLocaleString('pt-BR') : '—'}</span>
                      <span><strong>{h.por || '—'}</strong> {textoDaEntradaDaNota(h)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </fieldset>
          )}
          {editando && nota && <p className="acn-ajuda">Lançada por {nota.criado_por_nome || '—'}{nota.criado_em ? ` em ${dataBR(nota.criado_em.slice(0, 10))}` : ''}.</p>}
        </div>

        <div className="acn-modal-rodape acn-ct-rodape-empenho">
          {!somenteLeitura && (
            <Botao data-acn-salvar variante="primario" icone={mdiContentSaveOutline} onClick={salvar} disabled={salvando || (!editando && !!semEmpenho)}>
              {salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Lançar nota'}
            </Botao>
          )}
          <Botao onClick={aoFechar}>{somenteLeitura ? 'Fechar' : 'Cancelar'}</Botao>
          <span className="acn-ct-rodape-espaco" />
          {editando && !somenteLeitura && <Botao variante="perigo-sec" icone={mdiCancel} onClick={cancelar} disabled={salvando || !!porqueNaoCancela} title={porqueNaoCancela || 'Cancela esta nota e libera o número dela'}>Cancelar esta nota</Botao>}
        </div>
      </div>
    </div>
  );
}
