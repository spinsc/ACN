// A janela do ADITIVO da ata ou do contrato (L4a, 30/11/2026, PLANO_LICITACOES_CONTRATOS.md): registrar (de prazo ou de quantidade), ver, corrigir os textos e cancelar.
// Aditivo de PRAZO (a prorrogação): só diz até quando vai a nova vigência; a tela sugere "mais 12 meses" e o banco, ao gravar, troca o fim da vigência da ata e guarda o de antes.
// Aditivo de QUANTIDADE: por item, acrescenta ou suprime; a prévia mostra a quantidade registrada de agora e a que fica. A supressão não deixa o item abaixo do que já foi empenhado (o banco recusa e diz
// o quanto), e o acréscimo numa ata de registro de preços só AVISA (o banco repete o aviso ao gravar). O saldo da tela pode estar velho: quem decide é o banco, que trava a ata e confere de verdade.
// O que o aditivo FEZ não se edita (só identificação, data de assinatura e observação): o errado se cancela, com motivo, e o efeito dele se desfaz; nada se apaga. Gravar: só pelas funções do banco,
// e a janela só se fecha quando o banco confirmou.
import React, { useMemo, useRef, useState } from 'react';
import { mdiCancel, mdiClose, mdiContentSaveOutline, mdiFileDocumentOutline, mdiFilePlusOutline } from '@mdi/js';
import { Botao, Chips, Faixa, Selo, hojeISO } from './Interface';
import Icone from './Icone';
import { CampoRotulado } from './CampoRotulado';
import { useJanelaDialogo } from './JanelaDialogo';
import { confirmar, mostrarAviso, pedirTexto } from './Feedback';
import { cancelarAditivo, gravarAditivo } from './ContratosAditivosDados';
import { dataBR, nomeDoInstrumento, type Instrumento } from './ContratosAtas';
import {
  SENTIDOS_DA_VARIACAO, TIPOS_DE_ADITIVO, avisosDoAditivoNoForm, edicaoDoAditivoMudou, erroDaEdicaoDoAditivo, erroDoAditivo, erroDoMotivoDoCancelamento, formDaEdicaoDoAditivo, formDoAditivoMudou,
  formDoNovoAditivo, itensDeAditivo, modoDeReleituraDoAditivo, motivoQueNaoCancelaOAditivo, motivoQueNaoRegistraAditivo, nomeDoAditivo, payloadDaEdicaoDoAditivo, payloadDoAditivo,
  previaDoAditivo, problemasDaPreviaDoAditivo, rotuloDoTipoDeAditivo, somarMeses, textoDaEntradaDoAditivo, variacaoEmTexto,
  type Aditivo, type AvisoDoAditivo, type FormAditivo, type FormEdicaoDoAditivo, type LinhaDoFormAditivo, type SentidoDaVariacao, type TipoDeAditivo,
} from './ContratosAditivos';
import { contasDosItens, itemCombinaComABusca, qtdBR, rotuloDoItem, type Empenho, type ItemDoInstrumento } from './ContratosItens';
import './contratos.css';

type Props = {
  instrumento: Instrumento;
  /** Todos os itens (ativos e retirados), os empenhos e os aditivos da página: as contas e as travas se calculam sobre eles. */
  itens: ItemDoInstrumento[];
  empenhos: Empenho[];
  aditivos: Aditivo[];
  /** Sem ele, registra um aditivo novo; com ele, mostra o que o aditivo fez, corrige os textos e cancela (ou só lê, se está cancelado). */
  aditivo: Aditivo | null;
  /** O botão que abriu a janela já sabia o tipo (a faixa "Registrar prorrogação"): a janela nasce com ele escolhido. */
  tipoInicial?: '' | TipoDeAditivo;
  podeEditar: boolean;
  /** O banco confirmou (registrou, corrigiu ou cancelou): quem chama relê a página, fecha a janela e mostra os avisos do banco. */
  aoConcluir: (avisos: AvisoDoAditivo[], nome: string) => void;
  /** Só relê a página (itens, saldos e aditivos), sem fechar a janela nem perder o digitado. */
  aoAtualizar: () => void;
  /** Outra pessoa mexeu no aditivo: quem chama fecha a janela e relê. */
  aoReler: () => void;
  aoFechar: () => void;
};

export function ModalDoAditivo({ instrumento, itens, empenhos, aditivos, aditivo, tipoInicial = '', podeEditar, aoConcluir, aoAtualizar, aoReler, aoFechar }: Props) {
  const editando = !!aditivo;
  const cancelado = aditivo?.situacao === 'cancelado';
  const somenteLeitura = editando && (cancelado || !podeEditar);
  const ehAta = instrumento.tipo === 'ata_srp';
  const hoje = hojeISO();
  const inicialNovo = useRef<FormAditivo>(formDoNovoAditivo(tipoInicial));
  const inicialEdicao = useRef<FormEdicaoDoAditivo>(aditivo ? formDaEdicaoDoAditivo(aditivo) : { identificacao: '', data_assinatura: '', observacao: '' });
  const [form, setForm] = useState<FormAditivo>(inicialNovo.current);
  const [edicao, setEdicao] = useState<FormEdicaoDoAditivo>(inicialEdicao.current);
  const [erro, setErro] = useState('');
  // 'atualizar' = a página estava velha e o que foi digitado vale (o botão a lê de novo sem fechar); 'fechar' = o aditivo mudou: fecha e lê de novo
  const [releitura, setReleitura] = useState<'' | 'atualizar' | 'fechar'>('');
  const [salvando, setSalvando] = useState(false);
  const [busca, setBusca] = useState('');
  const [soEscolhidos, setSoEscolhidos] = useState(false);
  const emAcao = useRef(false);   // o clique duplo não grava duas vezes
  const caixaRef = useRef<HTMLDivElement>(null);
  const set = <K extends keyof FormAditivo>(k: K, v: FormAditivo[K]) => setForm(f => ({ ...f, [k]: v }));
  const setEd = <K extends keyof FormEdicaoDoAditivo>(k: K, v: FormEdicaoDoAditivo[K]) => setEdicao(f => ({ ...f, [k]: v }));
  const setLinha = (itemId: string, mudanca: Partial<LinhaDoFormAditivo>) => setForm(f => {
    const atual: LinhaDoFormAditivo = f.itens[itemId] ?? { sentido: 'acrescimo', quantidade: '' };
    return { ...f, itens: { ...f.itens, [itemId]: { ...atual, ...mudanca } } };
  });

  const mudou = editando ? edicaoDoAditivoMudou(edicao, inicialEdicao.current) : formDoAditivoMudou(form, inicialNovo.current);
  useJanelaDialogo(caixaRef, { aoPedirFechar: async () => {
    if (!somenteLeitura && mudou && !await confirmar('O que foi digitado ainda não foi gravado e se perde.\nFechar mesmo assim?')) return;
    aoFechar();
  } });

  const tipoVisivel: '' | TipoDeAditivo = editando ? aditivo!.tipo : form.tipo;
  const contas = useMemo(() => contasDosItens(itens, empenhos), [itens, empenhos]);
  const itensDoAditivo = useMemo(() => itensDeAditivo(itens), [itens]);
  const previa = useMemo(() => previaDoAditivo(form, itensDoAditivo, contas), [form, itensDoAditivo, contas]);
  const problemas = useMemo(() => problemasDaPreviaDoAditivo(previa), [previa]);
  const avisosDoForm = useMemo(() => avisosDoAditivoNoForm(form, { instrumento, itens: itensDoAditivo }), [form, instrumento, itensDoAditivo]);
  const escolhidos = previa.filter(p => p.variacao !== null || p.invalido).length;
  const visiveis = previa.filter(p => itemCombinaComABusca(p.item, busca) && (!soEscolhidos || p.variacao !== null || p.invalido));
  const sugestao = somarMeses(instrumento.vigencia_fim, 12);
  const encerrado = !editando ? motivoQueNaoRegistraAditivo(instrumento) : '';
  const porqueNaoCancela = aditivo && !cancelado ? motivoQueNaoCancelaOAditivo(aditivo, { aditivos, instrumento, itens, contas }) : '';
  const itensPorId = useMemo(() => new Map(itens.map(i => [i.id, i])), [itens]);
  const larga = tipoVisivel === 'quantidade';

  const aposRecusa = (r: { erro?: string; codigo?: string; reler?: boolean }, padrao: string) => {
    setErro(r.erro || padrao);
    setReleitura(modoDeReleituraDoAditivo(r.codigo, r.reler));
  };

  const salvarNovo = async () => {
    const falta = erroDoAditivo(form, { instrumento, itens: itensDoAditivo, contas, hoje });
    if (falta) { setErro(falta); setReleitura(''); return; }
    if (emAcao.current) return;
    emAcao.current = true; setSalvando(true); setErro(''); setReleitura('');
    try {
      const r = await gravarAditivo(null, payloadDoAditivo(form, instrumento.id, itensDoAditivo), null);
      if (!r.ok) { aposRecusa(r, 'O banco não confirmou a gravação.'); return; }
      const nome = r.numero ? nomeDoAditivo({ numero: r.numero, identificacao: form.identificacao.trim() || null }) : 'O aditivo';
      mostrarAviso(`${nome} registrado.`, 'ok');
      aoConcluir(r.avisos || [], nome);
    } finally { emAcao.current = false; setSalvando(false); }
  };

  const salvarEdicao = async () => {
    if (!aditivo) return;
    const falta = erroDaEdicaoDoAditivo(edicao, hoje);
    if (falta) { setErro(falta); setReleitura(''); return; }
    if (emAcao.current) return;
    emAcao.current = true; setSalvando(true); setErro(''); setReleitura('');
    try {
      const r = await gravarAditivo(aditivo.id, payloadDaEdicaoDoAditivo(edicao), aditivo.atualizado_em);
      if (!r.ok) { aposRecusa(r, 'O banco não confirmou a gravação.'); return; }
      const nome = nomeDoAditivo({ numero: aditivo.numero, identificacao: edicao.identificacao.trim() || null });
      mostrarAviso(r.semMudanca ? 'Nada mudou neste aditivo.' : `${nome} corrigido.`, 'ok');
      aoConcluir(r.avisos || [], nome);
    } finally { emAcao.current = false; setSalvando(false); }
  };

  const cancelar = async () => {
    if (!aditivo || emAcao.current) return;
    // o botão já vem desligado nesse caso; a conferência fica aqui também porque a tela pode ter ficado velha entre o desenho e o clique
    if (porqueNaoCancela) { setErro(porqueNaoCancela); setReleitura('atualizar'); return; }
    const efeito = aditivo.tipo === 'prazo' ? `O fim da vigência volta para ${dataBR(aditivo.vigencia_fim_anterior)}` : 'As quantidades dos itens voltam ao que eram antes dele';
    const motivo = await pedirTexto(`Cancelar o ${nomeDoAditivo(aditivo)}?\n${efeito} e a linha continua guardada, com o motivo.\n\nDiga o motivo do cancelamento (5 letras ou mais):`);
    if (motivo === null) return;
    const falta = erroDoMotivoDoCancelamento(motivo);
    if (falta) { setErro(falta); setReleitura(''); return; }
    emAcao.current = true; setSalvando(true); setErro(''); setReleitura('');
    try {
      const r = await cancelarAditivo(aditivo.id, motivo.trim(), aditivo.atualizado_em);
      if (!r.ok) { aposRecusa(r, 'O banco não confirmou o cancelamento.'); return; }
      mostrarAviso(`${nomeDoAditivo(aditivo)} cancelado: ${aditivo.tipo === 'prazo' ? 'a vigência voltou' : 'as quantidades voltaram'}.`, 'ok');
      aoConcluir([], nomeDoAditivo(aditivo));
    } finally { emAcao.current = false; setSalvando(false); }
  };

  const titulo = (editando ? nomeDoAditivo(aditivo!) : 'Registrar aditivo') + (cancelado ? ' · cancelado' : '');
  const historico = (aditivo && Array.isArray(aditivo.historico) ? [...aditivo.historico] : []).reverse();
  const textos = editando ? edicao : form;

  return (
    <div className="modal-overlay acn-vn acn-lic-overlay acn-ct-ov">
      <div ref={caixaRef} className={'modal-box acn-modal-cadastro acn-lic-jan acn-ct-form' + (larga ? ' acn-ct-form-larga' : '')} role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1}>
        <div className="acn-modal-cab">
          <span className="modal-title"><Icone path={editando ? mdiFileDocumentOutline : mdiFilePlusOutline} size={18} />{titulo}</span>
          <Botao variante="discreto" pequeno icone={mdiClose} title="Fechar" aria-label="Fechar" onClick={aoFechar} />
        </div>

        <div className="acn-modal-corpo acn-form-cheio">
          <p className="acn-ajuda acn-ct-origem">
            Da <strong>{nomeDoInstrumento(instrumento)}</strong>{instrumento.orgao_gerenciador ? ` · ${instrumento.orgao_gerenciador}` : ''}.
            {!editando && ' O aditivo é o termo que muda a ata ou o contrato depois de assinado: diga o que ele mudou e o sistema aplica a mudança e guarda o antes e o depois.'}
          </p>

          {cancelado && aditivo && (
            <Faixa tom="erro">Aditivo cancelado{aditivo.cancelado_em ? ` em ${new Date(aditivo.cancelado_em).toLocaleString('pt-BR')}` : ''}{aditivo.cancelado_por_nome ? ` por ${aditivo.cancelado_por_nome}` : ''}.
              {aditivo.motivo_cancelamento ? ` Motivo: ${aditivo.motivo_cancelamento}.` : ''} O efeito dele foi desfeito e ele não se altera; se precisar da mudança, registre um aditivo novo.</Faixa>
          )}
          {encerrado && <Faixa tom="erro">{encerrado}</Faixa>}
          {erro && (
            <Faixa tom="erro" acao={releitura === 'atualizar' ? <Botao pequeno onClick={aoAtualizar}>Ler os dados de novo</Botao> : releitura === 'fechar' ? <Botao pequeno onClick={aoReler}>Fechar e ler de novo</Botao> : undefined}>{erro}</Faixa>
          )}

          {!editando && (
            <fieldset className="acn-ct-grupo">
              <legend>O que o aditivo muda</legend>
              <Chips rotulo="Tipo do aditivo" ativo={form.tipo} onChange={id => set('tipo', id as TipoDeAditivo)}
                itens={TIPOS_DE_ADITIVO.map(t => ({ id: t.valor, rotulo: t.rotulo, titulo: t.ajuda }))} />
              <p className="acn-ajuda">{TIPOS_DE_ADITIVO.find(t => t.valor === form.tipo)?.ajuda || 'Escolha o tipo: prorrogação (prazo) ou acréscimo e supressão de itens (quantidade).'}</p>
            </fieldset>
          )}

          {editando && aditivo && (
            <fieldset className="acn-ct-grupo">
              <legend>O que o aditivo fez</legend>
              <p className="acn-ajuda"><Selo familia="neutro" ponto={false}>{rotuloDoTipoDeAditivo(aditivo.tipo)}</Selo> Registrado por {aditivo.criado_por_nome || '—'}{aditivo.criado_em ? ` em ${new Date(aditivo.criado_em).toLocaleString('pt-BR')}` : ''}. O que o aditivo fez não se edita: se estiver errado, cancele-o e registre outro.</p>
              {aditivo.tipo === 'prazo' ? (
                <p>Fim da vigência: <strong>{dataBR(aditivo.vigencia_fim_anterior)}</strong> → <strong>{dataBR(aditivo.vigencia_fim_nova)}</strong></p>
              ) : !aditivo.linhas.length ? <div className="acn-empty">Este aditivo não tem itens.</div> : (
                <div className="acn-rolagem">
                  <table className="acn-tabela">
                    <thead><tr>
                      <th scope="col">Nº</th><th scope="col">Descrição</th><th scope="col">Un</th><th scope="col">Antes</th><th scope="col">Variação</th><th scope="col">Depois</th>
                    </tr></thead>
                    <tbody>
                      {aditivo.linhas.map(l => {
                        const i = itensPorId.get(l.item_id);
                        return (
                          <tr key={l.id}>
                            <td className="acn-num">{i ? rotuloDoItem(i) : '?'}</td>
                            <td className="acn-ct-desc">{i ? i.descricao : 'Item que não está mais na lista'}</td>
                            <td>{i?.unidade ?? ''}</td>
                            <td className="acn-num">{qtdBR(l.quantidade_antes)}</td>
                            <td className="acn-num">{variacaoEmTexto(l.variacao)}</td>
                            <td className="acn-num">{qtdBR(l.quantidade_depois)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </fieldset>
          )}

          {!editando && form.tipo === 'prazo' && (
            <fieldset className="acn-ct-grupo">
              <legend>Nova vigência</legend>
              <div className="acn-grade-2 acn-ct-grade">
                <CampoRotulado rotulo="Fim da vigência de hoje">{id => <input id={id} className="acn-input acn-lic-cheio" value={dataBR(instrumento.vigencia_fim)} readOnly aria-readonly="true" />}</CampoRotulado>
                <CampoRotulado rotulo="Novo fim da vigência *" dica={
                  sugestao && sugestao !== form.vigencia_fim_nova ? (
                    <span className="acn-ajuda acn-ct-sugestao">Mais 12 meses seria {dataBR(sugestao)}.{' '}
                      <Botao pequeno variante="discreto" onClick={() => set('vigencia_fim_nova', sugestao)}>Usar essa data</Botao></span>
                  ) : <span className="acn-ajuda">É com ele que o sistema passa a avisar o vencimento.</span>
                }>{id => <input id={id} type="date" className="acn-input acn-lic-cheio" value={form.vigencia_fim_nova} onChange={e => set('vigencia_fim_nova', e.target.value)} />}</CampoRotulado>
              </div>
              {avisosDoForm.length > 0 && <Faixa tom="erro">{avisosDoForm.map(a => <div key={a.codigo}>{a.texto}</div>)}<div className="acn-ajuda">Isto só avisa: o aditivo grava mesmo assim.</div></Faixa>}
              <p className="acn-ajuda">A prorrogação não encerra a ata nem o contrato: ele segue "em vigor" até a nova data.</p>
            </fieldset>
          )}

          {!editando && form.tipo === 'quantidade' && (
            <fieldset className="acn-ct-grupo">
              <legend>O que o aditivo faz com cada item</legend>
              <div className="acn-filtros" role="group" aria-label="Filtros dos itens do aditivo">
                <CampoRotulado rotulo="Procurar item" className="acn-ct-campo-busca">{id => <input id={id} type="search" className="acn-input acn-ct-busca" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Número ou descrição…" autoComplete="off" />}</CampoRotulado>
                <label className="acn-ct-marca"><input type="checkbox" checked={soEscolhidos} onChange={e => setSoEscolhidos(e.target.checked)} /> Só os que estou alterando ({escolhidos})</label>
              </div>
              {problemas.length > 0 && <Faixa tom="erro">{problemas.map((p, n) => <div key={n}>{p}</div>)}</Faixa>}
              {avisosDoForm.length > 0 && <Faixa tom="erro">{avisosDoForm.map(a => <div key={a.codigo}>{a.texto}</div>)}<div className="acn-ajuda">Isto só avisa: o aditivo grava mesmo assim.</div></Faixa>}
              {!itensDoAditivo.length ? <div className="acn-empty">{ehAta ? 'Esta ata não tem itens na lista' : 'Este contrato não tem itens na lista'}: cadastre os itens na aba "Itens e saldo" antes de registrar um aditivo de quantidade.</div>
                : !visiveis.length ? <div className="acn-empty">Nenhum item com o filtro de agora.</div> : (
                <div className="acn-rolagem acn-ct-rolagem-linhas">
                  <table className="acn-tabela acn-densa acn-ct-tab-aditivo">
                    {/* cabeçalhos de uma palavra de propósito (30/11/2026): no celular a tabela vira cartões e um rótulo de duas ou três linhas invadia a linha de baixo; a explicação longa fica no title */}
                    <thead><tr>
                      <th scope="col">Nº</th><th scope="col">Descrição</th><th scope="col">Un</th><th scope="col">{ehAta ? 'Registrada' : 'Contratada'}</th>
                      <th scope="col" title="O que os empenhos ativos já pediram do item: a supressão não pode deixar a quantidade abaixo disso">Empenhada</th>
                      <th scope="col" title="Acrescentar soma à quantidade registrada; suprimir tira dela">Alteração</th><th scope="col" title="Quanto acrescentar ou suprimir do item">Quantidade</th>
                      <th scope="col" title="A quantidade registrada do item se o aditivo for gravado como está">Depois</th>
                    </tr></thead>
                    <tbody>
                      {visiveis.map(p => {
                        const i = p.item;
                        const linha = form.itens[i.id];
                        const problema = p.invalido || p.zerado || p.abaixoDoEmpenhado;
                        return (
                          <tr key={i.id} className={problema ? 'acn-linha-alerta' : undefined}>
                            <td className="acn-num">{rotuloDoItem(i)}</td>
                            <td className="acn-ct-desc">{i.descricao}</td>
                            <td>{i.unidade}</td>
                            <td className="acn-num">{qtdBR(p.registrada)}</td>
                            <td className="acn-num">{qtdBR(p.empenhada)}</td>
                            <td>
                              <select className="acn-input acn-ct-sentido" value={linha?.sentido ?? 'acrescimo'} aria-label={`Acrescentar ou suprimir o item ${rotuloDoItem(i)}`}
                                onChange={e => setLinha(i.id, { sentido: e.target.value as SentidoDaVariacao })}>
                                {SENTIDOS_DA_VARIACAO.map(s => <option key={s.valor} value={s.valor}>{s.rotulo}</option>)}
                              </select>
                            </td>
                            <td>
                              <input className="acn-input acn-ct-qtd" inputMode="decimal" value={linha?.quantidade ?? ''} aria-label={`Quantidade do item ${rotuloDoItem(i)}`}
                                aria-invalid={problema || undefined} autoComplete="off" onChange={e => setLinha(i.id, { quantidade: e.target.value.replace(/[^\d.,]/g, '') })} />
                            </td>
                            <td className="acn-num">
                              {p.invalido ? <span className="acn-txt-erro">número inválido</span>
                                : p.depois === null ? '—'
                                : <span className={p.zerado || p.abaixoDoEmpenhado ? 'acn-txt-erro' : undefined}>{qtdBR(p.depois)}</span>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="acn-ajuda">Depois de gravado, o saldo, o limite de cada empenho e as entregas passam a valer sobre a quantidade nova. A aba "Itens e saldo" mostra, embaixo da quantidade, o que veio do edital e o que os aditivos mudaram.</p>
            </fieldset>
          )}

          {(editando || form.tipo) && (
            <fieldset className="acn-ct-grupo" disabled={somenteLeitura}>
              <legend>Dados do aditivo</legend>
              <div className="acn-grade-2 acn-ct-grade">
                <CampoRotulado rotulo="Identificação (opcional)" dica={<span className="acn-ajuda">Como o papel se chama, por exemplo "1º Termo Aditivo".</span>}>{id => (
                  <input id={id} className="acn-input acn-lic-cheio" value={textos.identificacao} maxLength={120} autoComplete="off"
                    onChange={e => (editando ? setEd('identificacao', e.target.value) : set('identificacao', e.target.value))} />
                )}</CampoRotulado>
                <CampoRotulado rotulo="Data de assinatura">{id => (
                  <input id={id} type="date" className="acn-input acn-lic-cheio" value={textos.data_assinatura} max={hoje}
                    onChange={e => (editando ? setEd('data_assinatura', e.target.value) : set('data_assinatura', e.target.value))} />
                )}</CampoRotulado>
              </div>
              <CampoRotulado rotulo="Observação">{id => (
                <textarea id={id} className="acn-input acn-lic-cheio" rows={2} value={textos.observacao}
                  onChange={e => (editando ? setEd('observacao', e.target.value) : set('observacao', e.target.value))} />
              )}</CampoRotulado>
            </fieldset>
          )}

          {editando && !cancelado && podeEditar && (
            <p className="acn-ajuda">{porqueNaoCancela ? `Este aditivo não pode ser cancelado agora: ${porqueNaoCancela}` : 'Cancelar desfaz o efeito do aditivo e guarda o motivo; nada se apaga.'}</p>
          )}

          {editando && (
            <fieldset className="acn-ct-grupo">
              <legend>Histórico do aditivo</legend>
              {!historico.length ? <div className="acn-empty">Nenhuma alteração registrada.</div> : (
                <ol className="acn-ct-historico">
                  {historico.map((h, n) => (
                    <li key={n}>
                      <span className="acn-ct-hist-quando">{h.em ? new Date(h.em).toLocaleString('pt-BR') : '—'}</span>
                      <span><strong>{h.por || '—'}</strong> {textoDaEntradaDoAditivo(h)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </fieldset>
          )}
        </div>

        <div className="acn-modal-rodape acn-ct-rodape-empenho">
          {!somenteLeitura && (
            <Botao data-acn-salvar variante="primario" icone={mdiContentSaveOutline} onClick={editando ? salvarEdicao : salvarNovo} disabled={salvando || (!editando && (!!encerrado || !form.tipo))}>
              {salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Registrar aditivo'}
            </Botao>
          )}
          <Botao onClick={aoFechar}>{somenteLeitura ? 'Fechar' : 'Cancelar'}</Botao>
          <span className="acn-ct-rodape-espaco" />
          {editando && !somenteLeitura && <Botao variante="perigo-sec" icone={mdiCancel} onClick={cancelar} disabled={salvando || !!porqueNaoCancela} title={porqueNaoCancela || 'Desfaz o efeito deste aditivo'}>Cancelar este aditivo</Botao>}
        </div>
      </div>
    </div>
  );
}
