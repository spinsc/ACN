// As janelas das ENTREGAS de um empenho (L3b, 30/11/2026, PLANO_LICITACOES_CONTRATOS.md): a lista (o que falta entregar de cada item e as entregas já feitas) e o formulário de uma entrega.
// Uma entrega é o que o órgão recebeu num dia, parcial ou total, contra UM empenho. O que falta aparece AO VIVO enquanto se digita a quantidade, e a entrega que passa do que falta não vai ao
// banco. Mas o que a tela mostra pode estar velho (outra pessoa pode ter entregado depois que a janela abriu): quem decide é o banco, que trava a ata, confere de verdade e, se passou, devolve
// quanto falta (LG030) — o botão "Atualizar os saldos" relê a página sem perder o que foi digitado. O dia da entrega fora do esperado (antes de recebermos o empenho, depois da data limite) só AVISA.
// Cancelar devolve o que a entrega tinha levado e nunca apaga a linha (motivo obrigatório); a entrega cancelada só se lê. Gravar: só pelas funções do banco, que confirmam antes de a janela se fechar.
import React, { useMemo, useRef, useState } from 'react';
import { mdiCancel, mdiCheckAll, mdiClose, mdiContentSaveOutline, mdiEyeOutline, mdiPencilOutline, mdiPlus, mdiTruckDeliveryOutline } from '@mdi/js';
import { Botao, Faixa, Selo, hojeISO } from './Interface';
import Icone from './Icone';
import { CampoRotulado } from './CampoRotulado';
import { useJanelaDialogo } from './JanelaDialogo';
import { confirmar, mostrarAviso, pedirTexto } from './Feedback';
import { cancelarEntrega, gravarEntrega, type ResultadoDaEntrega } from './ContratosItensDados';
import { dataBR, nomeDoInstrumento, type Instrumento } from './ContratosAtas';
import { distanciaDoDia, qtdBR, rotuloDoItem, type Empenho, type Entrega, type ItemDoInstrumento } from './ContratosItens';
import {
  avisosDaEntregaDoForm, entregasParaMostrar, erroDaEntrega, estourosDaEntrega, formDaEntrega, formDaEntregaMudou, formDaNovaEntrega, itensDaEntrega, motivoQueNaoRegistraEntrega,
  payloadDaEntrega, previaDaEntrega, quantidadesDeTudoQueFalta, resumoDasLinhasDaEntrega, rotuloDaEntrega, situacaoDaEntrega, textoDaEntradaDaEntrega, textoDaSituacaoDeEntrega,
  type AvisoDaEntrega, type FormEntrega,
} from './ContratosEntregas';
import { motivoQueNaoCancelaAEntregaPorNotas, type Nota } from './ContratosNotas';
import './contratos.css';

const SEM_NOTAS: Nota[] = [];

// ── o formulário de UMA entrega ──
type PropsDaEntrega = {
  instrumento: Instrumento;
  /** Todos os itens (ativos e retirados): o nome e a unidade de cada linha do empenho saem daqui. */
  itens: ItemDoInstrumento[];
  empenho: Empenho;
  /** Sem ela, registra uma entrega nova; com ela, corrige (ou só lê, se está cancelada). É o retrato de quando a janela abriu: o carimbo dele é o que vai ao banco. */
  entrega: Entrega | null;
  podeEditar: boolean;
  /** O banco confirmou (gravou ou cancelou): quem chama relê a página, fecha a janela e mostra os avisos. */
  aoConcluir: (r: ResultadoDaEntrega, numero: number) => void;
  /** Só relê a página (o que falta entregar), sem fechar a janela nem perder o digitado. */
  aoAtualizarSaldos: () => void;
  /** Outra pessoa mexeu na entrega: quem chama fecha a janela e relê. */
  aoReler: () => void;
  aoFechar: () => void;
  /** L4b: as notas fiscais da ata (a entrega ligada a uma nota ativa não se cancela: a tela explica antes de pedir o motivo). */
  notas?: Nota[];
};

export function ModalDaEntrega({ instrumento, itens, empenho, entrega, podeEditar, aoConcluir, aoAtualizarSaldos, aoReler, aoFechar, notas = SEM_NOTAS }: PropsDaEntrega) {
  const editando = !!entrega;
  const cancelada = entrega?.situacao === 'cancelada';
  const somenteLeitura = cancelada || !podeEditar;
  const hoje = useRef(hojeISO()).current;
  const inicial = useRef<FormEntrega>(entrega ? formDaEntrega(entrega) : formDaNovaEntrega(hoje));
  const [form, setForm] = useState<FormEntrega>(inicial.current);
  const [erro, setErro] = useState('');
  const [precisaReler, setPrecisaReler] = useState<'' | 'saldos' | 'fechar'>('');
  const [salvando, setSalvando] = useState(false);
  const emAcao = useRef(false);   // o clique duplo não grava duas vezes
  const caixaRef = useRef<HTMLDivElement>(null);
  const set = <K extends keyof FormEntrega>(k: K, v: FormEntrega[K]) => setForm(f => ({ ...f, [k]: v }));
  const setQtd = (itemId: string, v: string) => setForm(f => ({ ...f, quantidades: { ...f.quantidades, [itemId]: v } }));

  useJanelaDialogo(caixaRef, { aoPedirFechar: async () => {
    if (!somenteLeitura && formDaEntregaMudou(form, inicial.current) && !await confirmar('O que foi digitado ainda não foi gravado e se perde.\nFechar mesmo assim?')) return;
    aoFechar();
  } });

  // o que a entrega pode levar é o que falta SEM ela (ao corrigir, as quantidades dela já estão nas contas)
  const ctx = useMemo(() => ({ empenho, itens, entregaId: entrega?.id ?? null, hoje }), [empenho, itens, entrega?.id, hoje]);
  const previa = useMemo(() => previaDaEntrega(form, ctx), [form, ctx]);
  const estouros = useMemo(() => estourosDaEntrega(form, ctx), [form, ctx]);
  const avisosDoDia = useMemo(() => avisosDaEntregaDoForm(form, empenho), [form, empenho]);
  const escolhidos = previa.filter(p => p.entrega !== null || p.invalido).length;

  const salvar = async () => {
    const falta = erroDaEntrega(form, ctx);
    if (falta) { setErro(falta); setPrecisaReler(''); return; }
    if (emAcao.current) return;
    emAcao.current = true; setSalvando(true); setErro(''); setPrecisaReler('');
    try {
      const r = await gravarEntrega(entrega ? entrega.id : null, payloadDaEntrega(form, ctx, entrega ? undefined : empenho.id), entrega ? entrega.atualizado_em : null);
      if (!r.ok) {
        setErro(r.erro || 'O banco não confirmou a gravação.');
        // passou do que falta: a tela estava velha e a mensagem já diz quanto falta de verdade; o botão relê sem fechar. Outra pessoa mexeu na entrega (ou no empenho): tem de reler fechando.
        setPrecisaReler(r.codigo === 'LG030' ? 'saldos' : r.reler ? 'fechar' : '');
        return;
      }
      mostrarAviso(r.semMudanca ? 'Nada mudou nesta entrega.' : editando ? 'Entrega corrigida.' : 'Entrega registrada.', 'ok');
      aoConcluir(r, r.numero ?? entrega?.numero ?? 0);
    } finally { emAcao.current = false; setSalvando(false); }
  };

  const cancelar = async () => {
    if (!entrega || emAcao.current) return;
    // o banco recusa (LG042) a entrega ligada a uma nota fiscal ativa; a tela explica antes, sem pedir o motivo
    const ligada = motivoQueNaoCancelaAEntregaPorNotas(entrega, notas);
    if (ligada) { setErro(ligada); setPrecisaReler(''); return; }
    const motivo = await pedirTexto(`Cancelar a entrega ${entrega.numero} do empenho ${empenho.numero_ne}?\nO que ela tinha entregue volta a faltar e a linha continua guardada, com o motivo.\n\nDiga o motivo do cancelamento (5 letras ou mais):`);
    if (motivo === null) return;
    if (motivo.trim().length < 5) { setErro('Diga o motivo do cancelamento (5 letras ou mais).'); setPrecisaReler(''); return; }
    emAcao.current = true; setSalvando(true); setErro(''); setPrecisaReler('');
    try {
      const r = await cancelarEntrega(entrega.id, motivo.trim(), entrega.atualizado_em);
      if (!r.ok) { setErro(r.erro || 'O banco não confirmou o cancelamento.'); setPrecisaReler(r.reler ? 'fechar' : ''); return; }
      mostrarAviso(`Entrega ${entrega.numero} cancelada: o que ela tinha entregue voltou a faltar.`, 'ok');
      aoConcluir(r, entrega.numero);
    } finally { emAcao.current = false; setSalvando(false); }
  };

  // o nome da janela para o leitor de tela é o mesmo título que se vê, com o "· cancelada"
  const titulo = (editando ? `${rotuloDaEntrega(entrega!)} do empenho ${empenho.numero_ne}` : `Registrar entrega do empenho ${empenho.numero_ne}`) + (cancelada ? ' · cancelada' : '');
  const historico = (entrega && Array.isArray(entrega.historico) ? [...entrega.historico] : []).reverse();
  const nenhumItemComFalta = !somenteLeitura && !editando && previa.every(p => p.faltaAntes <= 0);

  return (
    <div className="modal-overlay acn-vn acn-lic-overlay acn-ct-ov acn-ct-ov-topo">
      <div ref={caixaRef} className="modal-box acn-modal-cadastro acn-lic-jan acn-ct-form acn-ct-form-larga" role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1}>
        <div className="acn-modal-cab">
          <span className="modal-title"><Icone path={mdiTruckDeliveryOutline} size={18} />{titulo}</span>
          <Botao variante="discreto" pequeno icone={mdiClose} title="Fechar" aria-label="Fechar" onClick={aoFechar} />
        </div>

        <div className="acn-modal-corpo acn-form-cheio">
          <p className="acn-ajuda acn-ct-origem">Da <strong>{nomeDoInstrumento(instrumento)}</strong>{instrumento.orgao_gerenciador ? ` · ${instrumento.orgao_gerenciador}` : ''}.{!editando && ' Registre o que o órgão recebeu: pode ser só uma parte do empenho.'}</p>

          {cancelada && entrega && (
            <Faixa tom="erro">Entrega cancelada{entrega.cancelado_em ? ` em ${new Date(entrega.cancelado_em).toLocaleString('pt-BR')}` : ''}{entrega.cancelado_por_nome ? ` por ${entrega.cancelado_por_nome}` : ''}.
              {entrega.motivo_cancelamento ? ` Motivo: ${entrega.motivo_cancelamento}.` : ''} O que ela tinha entregue voltou a faltar e ela não se altera; se precisar dela, registre uma entrega nova.</Faixa>
          )}
          {erro && (
            <Faixa tom="erro" acao={precisaReler === 'saldos' ? <Botao pequeno onClick={aoAtualizarSaldos}>Atualizar os saldos</Botao> : precisaReler === 'fechar' ? <Botao pequeno onClick={aoReler}>Fechar e ler de novo</Botao> : undefined}>{erro}</Faixa>
          )}
          {nenhumItemComFalta && <Faixa tom="info">Tudo o que o empenho pediu já foi entregue: não há o que registrar.</Faixa>}

          <fieldset className="acn-ct-grupo" disabled={somenteLeitura}>
            <legend>Dados da entrega</legend>
            <div className="acn-grade-2 acn-ct-grade">
              <CampoRotulado rotulo="Dia da entrega *" dica={<span className="acn-ajuda">O dia em que o órgão recebeu (não pode ser depois de hoje).</span>}>{id => (
                <input id={id} type="date" className="acn-input acn-lic-cheio" value={form.data_entrega} max={hoje} onChange={e => set('data_entrega', e.target.value)} />
              )}</CampoRotulado>
              <CampoRotulado rotulo="Quem recebeu no órgão">{id => <input id={id} className="acn-input acn-lic-cheio" value={form.quem_recebeu} onChange={e => set('quem_recebeu', e.target.value)} placeholder="Nome de quem assinou o recebimento" autoComplete="off" />}</CampoRotulado>
            </div>
            <CampoRotulado rotulo="Observação">{id => <textarea id={id} className="acn-input acn-lic-cheio" rows={2} value={form.observacao} onChange={e => set('observacao', e.target.value)} />}</CampoRotulado>
            {!somenteLeitura && avisosDoDia.length > 0 && <Faixa tom="erro">{avisosDoDia.map((a, n) => <div key={n}>{a}</div>)}<div className="acn-ajuda">Isto só avisa: a entrega grava mesmo assim.</div></Faixa>}
          </fieldset>

          <fieldset className="acn-ct-grupo" disabled={somenteLeitura}>
            <legend>O que foi entregue de cada item</legend>
            {!somenteLeitura && (
              <div className="acn-filtros" role="group" aria-label="Atalhos das quantidades">
                <Botao data-acn-altera pequeno icone={mdiCheckAll} onClick={() => setForm(f => ({ ...f, quantidades: quantidadesDeTudoQueFalta(ctx) }))} title="Preenche cada item com o que ainda falta entregar dele">Entregou tudo o que faltava</Botao>
                <Botao data-acn-altera pequeno variante="discreto" onClick={() => setForm(f => ({ ...f, quantidades: {} }))} disabled={!escolhidos}>Limpar quantidades</Botao>
                <span className="acn-ajuda">{escolhidos} {escolhidos === 1 ? 'item' : 'itens'} nesta entrega</span>
              </div>
            )}
            {estouros.length > 0 && <Faixa tom="erro">Passou do que falta entregar do empenho {empenho.numero_ne}. {estouros.join(' ')}</Faixa>}
            {!previa.length ? <div className="acn-empty">Este empenho não tem itens.</div> : (
              <div className="acn-rolagem acn-ct-rolagem-linhas">
                <table className="acn-tabela">
                  {/* cabeçalhos de uma palavra de propósito: no celular a tabela vira cartões e um rótulo de duas linhas invadia a de baixo; a explicação longa fica no title */}
                  <thead><tr>
                    <th scope="col">Nº</th><th scope="col">Descrição</th><th scope="col">Un</th><th scope="col" title="O que o empenho pediu do item">Pedido</th>
                    <th scope="col" title="O que as outras entregas já levaram do item">Entregue</th><th scope="col" title="O que ainda falta entregar do item, sem contar esta entrega">Falta</th>
                    <th scope="col" title="Quanto o órgão recebeu do item nesta entrega">Quantidade</th><th scope="col" title="O que falta do item depois desta entrega">Sobra</th>
                  </tr></thead>
                  <tbody>
                    {previa.map(p => {
                      const i = p.item;
                      const retirado = i.situacao === 'retirado';
                      const completo = p.faltaAntes <= 0 && !(form.quantidades[i.id] ?? '').trim();
                      return (
                        <tr key={i.id} className={p.estoura || p.invalido ? 'acn-linha-alerta' : retirado || completo ? 'acn-ct-retirado' : undefined}>
                          <td className="acn-num">{rotuloDoItem(i)}</td>
                          <td className="acn-ct-desc">{i.descricao}{retirado ? <> <Selo familia="neutro" ponto={false}>Retirado</Selo></> : null}{completo ? <> <Selo familia="ok" ponto={false}>Entregue</Selo></> : null}</td>
                          <td>{i.unidade}</td>
                          <td className="acn-num">{qtdBR(p.pedido)}</td>
                          <td className="acn-num">{qtdBR(p.entregueNasOutras)}</td>
                          <td className="acn-num">{qtdBR(p.faltaAntes)}</td>
                          <td>
                            <input className="acn-input acn-ct-qtd" inputMode="decimal" value={form.quantidades[i.id] ?? ''} disabled={somenteLeitura || completo}
                              aria-label={`Quantidade entregue do item ${rotuloDoItem(i)}`} aria-invalid={p.estoura || p.invalido || undefined} autoComplete="off"
                              onChange={e => setQtd(i.id, e.target.value.replace(/[^\d.,]/g, ''))} />
                          </td>
                          <td className="acn-num">
                            {p.invalido ? <span className="acn-txt-erro">número inválido</span>
                              : p.entrega === null ? '—'
                              : <span className={p.estoura ? 'acn-txt-erro' : undefined}>{p.estoura ? `passa ${qtdBR(-(p.faltaDepois ?? 0))}` : qtdBR(p.faltaDepois)}</span>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </fieldset>

          {editando && (
            <fieldset className="acn-ct-grupo">
              <legend>Histórico da entrega</legend>
              {!historico.length ? <div className="acn-empty">Nenhuma alteração registrada.</div> : (
                <ol className="acn-ct-historico">
                  {historico.map((h, n) => (
                    <li key={n}>
                      <span className="acn-ct-hist-quando">{h.em ? new Date(h.em).toLocaleString('pt-BR') : '—'}</span>
                      <span><strong>{h.por || '—'}</strong> {textoDaEntradaDaEntrega(h)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </fieldset>
          )}
        </div>

        <div className="acn-modal-rodape acn-ct-rodape-empenho">
          {!somenteLeitura && <Botao data-acn-salvar variante="primario" icone={mdiContentSaveOutline} onClick={salvar} disabled={salvando || nenhumItemComFalta}>{salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Registrar entrega'}</Botao>}
          <Botao onClick={aoFechar}>{somenteLeitura ? 'Fechar' : 'Cancelar'}</Botao>
          <span className="acn-ct-rodape-espaco" />
          {editando && !somenteLeitura && <Botao variante="perigo-sec" icone={mdiCancel} onClick={cancelar} disabled={salvando}>Cancelar esta entrega</Botao>}
        </div>
      </div>
    </div>
  );
}

// ── a lista das entregas de UM empenho ──
type PropsDasEntregas = {
  instrumento: Instrumento;
  itens: ItemDoInstrumento[];
  /** O empenho como a página o leu agora (a janela acompanha a página: depois de cada gravação a página relê e este empenho chega novo). */
  empenho: Empenho;
  podeEditar: boolean;
  /** Relê a página (as entregas mudam o que falta entregar e o histórico do instrumento). */
  aoRecarregar: () => void;
  aoFechar: () => void;
  /** L4b: as notas fiscais da ata (para a janela de cada entrega saber se ela está ligada a uma). */
  notas?: Nota[];
};

export function ModalDasEntregas({ instrumento, itens, empenho, podeEditar, aoRecarregar, aoFechar, notas = SEM_NOTAS }: PropsDasEntregas) {
  const hoje = hojeISO();
  const caixaRef = useRef<HTMLDivElement>(null);
  const [aberta, setAberta] = useState<Entrega | 'nova' | null>(null);
  const [aviso, setAviso] = useState<{ numero: number; avisos: AvisoDaEntrega[]; completa: boolean } | null>(null);
  useJanelaDialogo(caixaRef, { aoPedirFechar: aoFechar });

  const situacao = useMemo(() => situacaoDaEntrega(empenho, hoje), [empenho, hoje]);
  const texto = textoDaSituacaoDeEntrega(empenho, situacao);
  const faltas = useMemo(() => itensDaEntrega({ empenho, itens, entregaId: null }), [empenho, itens]);
  const entregas = useMemo(() => entregasParaMostrar(empenho), [empenho]);
  const porque = motivoQueNaoRegistraEntrega(empenho, situacao);
  const cancelado = empenho.situacao === 'cancelado';
  const titulo = `Entregas do empenho ${empenho.numero_ne}`;

  const depoisDeGravar = (r: ResultadoDaEntrega, numero: number) => {
    setAberta(null);
    setAviso((r.avisos && r.avisos.length) || r.completa ? { numero, avisos: r.avisos || [], completa: !!r.completa } : null);
    aoRecarregar();
  };

  // a janela do formulário vem DEPOIS da lista no documento (e não dentro dela): o Esc e o Tab são da janela de cima (JanelaDialogo.ts)
  return (
    <>
    <div className="modal-overlay acn-vn acn-lic-overlay acn-ct-ov">
      <div ref={caixaRef} className="modal-box acn-modal-cadastro acn-lic-jan acn-ct-form acn-ct-form-larga" role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1}>
        <div className="acn-modal-cab">
          <span className="modal-title"><Icone path={mdiTruckDeliveryOutline} size={18} />{titulo}</span>
          <Botao variante="discreto" pequeno icone={mdiClose} title="Fechar" aria-label="Fechar" onClick={aoFechar} />
        </div>

        <div className="acn-modal-corpo acn-form-cheio">
          <p className="acn-ajuda acn-ct-origem">Da <strong>{nomeDoInstrumento(instrumento)}</strong>{instrumento.orgao_gerenciador ? ` · ${instrumento.orgao_gerenciador}` : ''}. Cada entrega registra o que o órgão recebeu num dia; o que falta de cada item sai daqui.</p>

          {cancelado && <Faixa tom="erro">O empenho {empenho.numero_ne} está cancelado e não recebe entrega.</Faixa>}
          {aviso && (
            <Faixa tom={aviso.avisos.length ? 'erro' : 'ok'} acao={<Botao pequeno onClick={() => setAviso(null)}>Entendi</Botao>}>
              <strong>A entrega {aviso.numero} foi gravada{aviso.avisos.length ? ', mas atenção' : ''}.</strong>
              {aviso.avisos.length > 0 && <ul className="acn-ct-avisos">{aviso.avisos.map((a, n) => <li key={`${a.codigo}-${n}`}>{a.texto}</li>)}</ul>}
              {aviso.completa && <div>O empenho {empenho.numero_ne} ficou todo entregue.</div>}
            </Faixa>
          )}

          <div className="acn-ct-entrega-resumo">
            {texto ? <Selo familia={texto.familia}>{texto.selo}</Selo> : null}
            <span className="acn-ajuda">
              {empenho.data_limite ? `Data limite ${dataBR(empenho.data_limite)}${!cancelado && situacao.aberto ? ` (${distanciaDoDia(empenho.data_limite, hoje)})` : ''}` : 'Sem data limite'}
              {empenho.recebida_em ? ` · recebido em ${dataBR(empenho.recebida_em)}` : ''}{empenho.local_entrega ? ` · ${empenho.local_entrega}` : ''}
            </span>
          </div>

          <fieldset className="acn-ct-grupo">
            <legend>O que falta entregar</legend>
            {!faltas.length ? <div className="acn-empty">Este empenho não tem itens.</div> : (
              <div className="acn-rolagem">
                <table className="acn-tabela">
                  <thead><tr><th scope="col">Nº</th><th scope="col">Descrição</th><th scope="col">Un</th><th scope="col">Pedido</th><th scope="col">Entregue</th><th scope="col">Falta</th></tr></thead>
                  <tbody>
                    {faltas.map(x => (
                      <tr key={x.item.id} className={x.item.situacao === 'retirado' ? 'acn-ct-retirado' : undefined}>
                        <td className="acn-num">{rotuloDoItem(x.item)}</td>
                        <td className="acn-ct-desc">{x.item.descricao}{x.item.situacao === 'retirado' ? <> <Selo familia="neutro" ponto={false}>Retirado</Selo></> : null}</td>
                        <td>{x.item.unidade}</td>
                        <td className="acn-num">{qtdBR(x.pedido)}</td>
                        <td className="acn-num">{qtdBR(x.entregueNasOutras)}</td>
                        <td className="acn-num">{x.faltaSemEsta > 0 ? qtdBR(x.faltaSemEsta) : <Selo familia="ok" ponto={false}>Entregue</Selo>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </fieldset>

          <fieldset className="acn-ct-grupo">
            <legend>Entregas registradas</legend>
            {!entregas.length ? <div className="acn-empty">Nenhuma entrega registrada ainda. Quando o órgão receber o material, registre aqui o dia e o que foi entregue.</div> : (
              <div className="acn-rolagem">
                <table className="acn-tabela">
                  <thead><tr><th scope="col">Entrega</th><th scope="col">Dia</th><th scope="col">Quem recebeu</th><th scope="col" title="Número do item: quantidade entregue">Itens</th><th scope="col">Situação</th><th scope="col">Ações</th></tr></thead>
                  <tbody>
                    {entregas.map(g => {
                      const cancelada = g.situacao === 'cancelada';
                      const soLer = cancelada || !podeEditar;
                      return (
                        <tr key={g.id} className={cancelada ? 'acn-ct-retirado' : undefined}>
                          <td><strong>{rotuloDaEntrega(g)}</strong></td>
                          <td className="acn-num">{dataBR(g.data_entrega)}</td>
                          <td>{g.quem_recebeu || '—'}{g.observacao ? <div className="acn-ajuda">{g.observacao}</div> : null}</td>
                          <td className="acn-ct-desc" title={itens.length ? g.linhas.map(l => { const i = itens.find(x => x.id === l.item_id); return i ? `${rotuloDoItem(i)} · ${i.descricao}: ${qtdBR(l.quantidade)} ${i.unidade}` : `?: ${qtdBR(l.quantidade)}`; }).join('\n') : undefined}>
                            {resumoDasLinhasDaEntrega(g, itens)}
                          </td>
                          <td>{cancelada ? <Selo familia="neutro">Cancelada</Selo> : <Selo familia="ok">Ativa</Selo>}</td>
                          <td>
                            <Botao pequeno variante="discreto" icone={soLer ? mdiEyeOutline : mdiPencilOutline} onClick={() => setAberta(g)}
                              title={soLer ? `Ver a ${rotuloDaEntrega(g).toLowerCase()}` : `Abrir a ${rotuloDaEntrega(g).toLowerCase()}`}>{soLer ? 'Ver' : 'Abrir'}</Botao>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </fieldset>
        </div>

        <div className="acn-modal-rodape acn-ct-rodape-empenho">
          {podeEditar && <Botao variante="primario" icone={mdiPlus} onClick={() => setAberta('nova')} disabled={!!porque} title={porque || 'Registrar o que o órgão recebeu'}>Registrar entrega</Botao>}
          <Botao onClick={aoFechar}>Fechar</Botao>
          {porque && podeEditar && <span className="acn-ajuda">{porque}</span>}
          <span className="acn-ct-rodape-espaco" />
        </div>
      </div>
    </div>

    {aberta && (
      <ModalDaEntrega instrumento={instrumento} itens={itens} empenho={empenho} entrega={aberta === 'nova' ? null : aberta} podeEditar={podeEditar} notas={notas}
        aoConcluir={depoisDeGravar} aoAtualizarSaldos={aoRecarregar} aoReler={() => { setAberta(null); aoRecarregar(); }} aoFechar={() => setAberta(null)} />
    )}
    </>
  );
}
