// A janela do EMPENHO (nota de empenho, NE) da ata ou do contrato (L3a, 30/11/2026, PLANO_LICITACOES_CONTRATOS.md): registrar, corrigir, ver e cancelar.
// O saldo de cada item aparece AO VIVO enquanto se digita a quantidade (o que sobra se este empenho for gravado), e o empenho que passa do saldo não vai ao banco. Mas o saldo da tela pode estar
// velho (outra pessoa pode ter empenhado depois que a janela abriu): quem decide é o banco, que trava a ata, confere de verdade e, se passou, devolve o saldo certo (LE030) — o botão
// "Atualizar os saldos" relê a página sem perder o que foi digitado. A adesão (carona) não gasta o saldo: tem conta própria, e o que passa dos limites só AVISA (a tela mostra antes; o banco repete ao gravar).
// Cancelar devolve o saldo à ata e nunca apaga a linha (motivo obrigatório); o empenho cancelado só se lê. Gravar: só pelas funções do banco, que confirmam antes de a janela se fechar.
import React, { useMemo, useRef, useState } from 'react';
import { mdiCancel, mdiClose, mdiContentSaveOutline, mdiFileDocumentOutline, mdiReceiptTextOutline, mdiTruckDeliveryOutline } from '@mdi/js';
import { Botao, Faixa, Selo, hojeISO } from './Interface';
import Icone from './Icone';
import { CampoRotulado } from './CampoRotulado';
import { useJanelaDialogo } from './JanelaDialogo';
import { confirmar, mostrarAviso, pedirTexto } from './Feedback';
import { cancelarEmpenho, gravarEmpenho } from './ContratosItensDados';
import { dataBR, fmtReais, nomeDoInstrumento, type Instrumento } from './ContratosAtas';
import {
  FORMAS_DO_EMPENHO, avisosDeAdesaoDoForm, contasDosItens, dataLimiteSugerida, erroDoEmpenho, estourosDoEmpenho, formDoEmpenho, formDoEmpenhoMudou, formDoNovoEmpenho,
  itemCombinaComABusca, ordenarItens, payloadDoEmpenho, previaDoEmpenho, qtdBR, rotuloDoItem, textoDaEntradaDoEmpenho,
  type AvisoDoEmpenho, type Empenho, type FormEmpenho, type ItemDoInstrumento,
} from './ContratosItens';
import { entregasAtivas, faltaDoEmpenho, motivoQueNaoCancelaOEmpenho } from './ContratosEntregas';
import { motivoQueNaoCancelaOEmpenhoPorNotas, type Nota } from './ContratosNotas';
import './contratos.css';

type Props = {
  instrumento: Instrumento;
  /** Todos os itens (ativos e retirados) e todos os empenhos da página: o saldo se calcula sobre eles. */
  itens: ItemDoInstrumento[];
  empenhos: Empenho[];
  /** Sem ele, registra um empenho novo; com ele, corrige (ou só lê, se está cancelado). */
  empenho: Empenho | null;
  verValores: boolean;
  podeEditar: boolean;
  /** O banco confirmou (gravou ou cancelou): quem chama relê a página, fecha a janela e mostra os avisos. */
  aoConcluir: (avisos: AvisoDoEmpenho[], numeroNe: string) => void;
  /** Só relê a página (os saldos), sem fechar a janela nem perder o digitado. */
  aoAtualizarSaldos: () => void;
  /** Outra pessoa mexeu no empenho: quem chama fecha a janela e relê. */
  aoReler: () => void;
  aoFechar: () => void;
  /** L3b: leva à janela das entregas deste empenho (fechando esta). Sem ele (empenho novo), nada a ver. */
  aoVerEntregas?: () => void;
  /** L4b: as notas fiscais da ata (o empenho com nota ativa não se cancela: a tela explica antes de pedir o motivo) e o atalho para a aba delas, já filtrada por este empenho (fechando esta janela). */
  notas?: Nota[];
  aoVerNotas?: () => void;
};

const SEM_NOTAS: Nota[] = [];

export function ModalDoEmpenho({ instrumento, itens, empenhos, empenho, verValores, podeEditar, aoConcluir, aoAtualizarSaldos, aoReler, aoFechar, aoVerEntregas, notas = SEM_NOTAS, aoVerNotas }: Props) {
  const editando = !!empenho;
  const cancelado = empenho?.situacao === 'cancelado';
  const somenteLeitura = cancelado || !podeEditar;
  const ehAta = instrumento.tipo === 'ata_srp';
  const inicial = useRef<FormEmpenho>(empenho ? formDoEmpenho(empenho) : formDoNovoEmpenho(instrumento, hojeISO()));
  const [form, setForm] = useState<FormEmpenho>(inicial.current);
  const [erro, setErro] = useState('');
  // 'entregas' e 'notas' = o erro se resolve nas entregas ou nas notas do empenho (o botão da faixa leva à janela ou à aba delas)
  const [precisaReler, setPrecisaReler] = useState<'' | 'saldos' | 'fechar' | 'entregas' | 'notas'>('');
  const [salvando, setSalvando] = useState(false);
  const [busca, setBusca] = useState('');
  const [soEscolhidos, setSoEscolhidos] = useState(false);
  const emAcao = useRef(false);   // o clique duplo não grava duas vezes
  const caixaRef = useRef<HTMLDivElement>(null);
  const set = <K extends keyof FormEmpenho>(k: K, v: FormEmpenho[K]) => setForm(f => ({ ...f, [k]: v }));
  const setQtd = (itemId: string, v: string) => setForm(f => ({ ...f, quantidades: { ...f.quantidades, [itemId]: v } }));

  useJanelaDialogo(caixaRef, { aoPedirFechar: async () => {
    if (!somenteLeitura && formDoEmpenhoMudou(form, inicial.current) && !await confirmar('O que foi digitado ainda não foi gravado e se perde.\nFechar mesmo assim?')) return;
    aoFechar();
  } });

  // o saldo que ESTE empenho pode pedir é o que sobra sem ele (ao corrigir, as quantidades dele já estão nas contas)
  const jaNoEmpenho = useMemo(() => (empenho ? empenho.linhas.map(l => l.item_id) : []), [empenho]);
  // L3b: o que as entregas ativas deste empenho já levaram de cada item (ele não pode pedir menos que isso: LE043) e se ele ainda pode ser cancelado (LE042)
  const entregue = useMemo(() => (empenho ? Object.fromEntries(faltaDoEmpenho(empenho).map(f => [f.item_id, f.entregue])) : {}), [empenho]);
  const porqueNaoCancela = empenho ? motivoQueNaoCancelaOEmpenho(empenho) : '';
  const nEntregas = empenho ? entregasAtivas(empenho).length : 0;
  // L4b: o empenho com nota fiscal ativa também não se cancela (LE044); a conta da tela vem antes da das entregas, como a do banco
  const porqueNaoCancelaPorNotas = empenho ? motivoQueNaoCancelaOEmpenhoPorNotas(empenho, notas) : '';
  const nNotas = empenho ? notas.filter(n => n.empenho_id === empenho.id && n.situacao === 'ativa').length : 0;
  const contasSemEste = useMemo(() => contasDosItens(itens, empenhos, empenho?.id ?? null), [itens, empenhos, empenho?.id]);
  // quem só lê (empenho cancelado, ou pessoa sem permissão para gravar) vê apenas o que o empenho pede; quem grava vê a lista ativa e mais o que o empenho já tem (item retirado depois de empenhado)
  const soOsDele = editando && somenteLeitura;
  const itensDaJanela = useMemo(() => ordenarItens(itens.filter(i => (soOsDele ? jaNoEmpenho.includes(i.id) : i.situacao === 'ativo' || jaNoEmpenho.includes(i.id)))), [itens, soOsDele, jaNoEmpenho]);
  const previa = useMemo(() => previaDoEmpenho(form, itensDaJanela, contasSemEste), [form, itensDaJanela, contasSemEste]);
  const estouros = useMemo(() => estourosDoEmpenho(form, { itens: itensDaJanela, contasSemEste }), [form, itensDaJanela, contasSemEste]);
  const avisosDaAdesao = useMemo(() => avisosDeAdesaoDoForm(instrumento, form, itensDaJanela, contasSemEste), [instrumento, form, itensDaJanela, contasSemEste]);
  const escolhidos = previa.filter(p => p.pede !== null || p.invalido).length;
  const visiveis = previa.filter(p => itemCombinaComABusca(p.item, busca) && (!soEscolhidos || p.pede !== null || p.invalido));
  const sugestao = dataLimiteSugerida(form.recebida_em, form.prazo_dias, form.prazo_unidade);

  // o valor previsto: a quantidade × o preço que a linha já guarda (linha antiga) ou o preço de hoje do item (linha nova); só para quem vê valores
  const valorPrevisto = useMemo(() => {
    if (!verValores) return null;
    let total = 0, semPreco = 0;
    for (const p of previa) {
      if (p.pede === null) continue;
      const linha = empenho?.linhas.find(l => l.item_id === p.item.id);
      const preco = linha && linha.valor_unitario !== undefined ? linha.valor_unitario : p.item.valor_unitario;
      if (preco === null || preco === undefined) { semPreco++; continue; }
      total += p.pede * Number(preco);
    }
    return { total: Math.round(total * 100) / 100, semPreco };
  }, [verValores, previa, empenho]);

  const salvar = async () => {
    const falta = erroDoEmpenho(form, { tipo: instrumento.tipo, itens: itensDaJanela, contasSemEste, jaNoEmpenho, entregue });
    if (falta) { setErro(falta); setPrecisaReler(''); return; }
    if (emAcao.current) return;
    emAcao.current = true; setSalvando(true); setErro(''); setPrecisaReler('');
    try {
      const r = await gravarEmpenho(empenho ? empenho.id : null, payloadDoEmpenho(form, { tipo: instrumento.tipo, itens: itensDaJanela }, empenho ? undefined : instrumento.id), empenho ? empenho.atualizado_em : null);
      if (!r.ok) {
        setErro(r.erro || 'O banco não confirmou a gravação.');
        // o saldo passou: a tela estava velha e a mensagem já diz o saldo de verdade; o botão relê sem fechar. Outra pessoa mexeu no empenho: tem de reler fechando.
        // LE043 (pediu menos do que já foi entregue) também: a entrega é de depois que a janela abriu e esta página não a conhece (o banco não marca `reler` nesse código).
        setPrecisaReler(r.codigo === 'LE030' ? 'saldos' : r.reler || r.codigo === 'LE043' ? 'fechar' : '');
        return;
      }
      mostrarAviso(r.semMudanca ? 'Nada mudou neste empenho.' : editando ? 'Empenho corrigido.' : 'Empenho registrado.', 'ok');
      aoConcluir(r.avisos || [], form.numero_ne.trim());
    } finally { emAcao.current = false; setSalvando(false); }
  };

  const cancelar = async () => {
    if (!empenho || emAcao.current) return;
    // o banco recusa (LE044) o empenho que já tem nota fiscal ativa; a tela explica antes e leva às notas
    if (porqueNaoCancelaPorNotas) { setErro(porqueNaoCancelaPorNotas); setPrecisaReler(aoVerNotas ? 'notas' : ''); return; }
    // o banco recusa (LE042) o empenho que já tem entrega ativa; a tela explica antes e leva às entregas
    if (porqueNaoCancela) { setErro(porqueNaoCancela); setPrecisaReler(aoVerEntregas ? 'entregas' : ''); return; }
    const motivo = await pedirTexto(`Cancelar o empenho ${empenho.numero_ne}?\nO saldo dele volta para ${ehAta ? 'a ata' : 'o contrato'} e a linha continua guardada, com o motivo.\n\nDiga o motivo do cancelamento (5 letras ou mais):`);
    if (motivo === null) return;
    if (motivo.trim().length < 5) { setErro('Diga o motivo do cancelamento (5 letras ou mais).'); setPrecisaReler(''); return; }
    emAcao.current = true; setSalvando(true); setErro(''); setPrecisaReler('');
    try {
      const r = await cancelarEmpenho(empenho.id, motivo.trim(), empenho.atualizado_em);
      // LE042 e LE044: alguém registrou uma entrega ou lançou uma nota depois que a janela abriu; a mensagem do banco já diz o que fazer, e a página precisa ser lida de novo (ela não sabia)
      if (!r.ok) { setErro(r.erro || 'O banco não confirmou o cancelamento.'); setPrecisaReler(r.reler ? 'fechar' : ''); return; }
      mostrarAviso(`Empenho ${empenho.numero_ne} cancelado: o saldo voltou para ${ehAta ? 'a ata' : 'o contrato'}.`, 'ok');
      aoConcluir([], empenho.numero_ne);
    } finally { emAcao.current = false; setSalvando(false); }
  };

  // vai à janela das entregas deste empenho; o que foi digitado aqui e não foi gravado se perde, então pergunta antes
  const verEntregas = async () => {
    if (!aoVerEntregas || emAcao.current) return;
    if (!somenteLeitura && formDoEmpenhoMudou(form, inicial.current) && !await confirmar('O que foi digitado ainda não foi gravado e se perde.\nVer as entregas mesmo assim?')) return;
    aoVerEntregas();
  };
  // vai à aba das notas fiscais, já filtrada por este empenho (a janela fecha); o que foi digitado aqui e não foi gravado se perde, então pergunta antes
  const verNotas = async () => {
    if (!aoVerNotas || emAcao.current) return;
    if (!somenteLeitura && formDoEmpenhoMudou(form, inicial.current) && !await confirmar('O que foi digitado ainda não foi gravado e se perde.\nVer as notas mesmo assim?')) return;
    aoVerNotas();
  };

  // o nome da janela para o leitor de tela é o mesmo título que se vê, com o "· cancelado" (achado ao testar a janela do empenho cancelado, 30/11/2026)
  const titulo = (editando ? `Empenho ${empenho!.numero_ne}` : 'Registrar empenho') + (cancelado ? ' · cancelado' : '');
  const historico = (empenho && Array.isArray(empenho.historico) ? [...empenho.historico] : []).reverse();

  return (
    <div className="modal-overlay acn-vn acn-lic-overlay acn-ct-ov">
      <div ref={caixaRef} className="modal-box acn-modal-cadastro acn-lic-jan acn-ct-form acn-ct-form-larga" role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1}>
        <div className="acn-modal-cab">
          <span className="modal-title"><Icone path={mdiFileDocumentOutline} size={18} />{titulo}</span>
          <Botao variante="discreto" pequeno icone={mdiClose} title="Fechar" aria-label="Fechar" onClick={aoFechar} />
        </div>

        <div className="acn-modal-corpo acn-form-cheio">
          <p className="acn-ajuda acn-ct-origem">Da <strong>{nomeDoInstrumento(instrumento)}</strong>{instrumento.orgao_gerenciador ? ` · ${instrumento.orgao_gerenciador}` : ''}.{!editando && ' O número do empenho (NE) é o que vem na nota que o órgão mandou.'}</p>

          {cancelado && empenho && (
            <Faixa tom="erro">Empenho cancelado{empenho.cancelado_em ? ` em ${new Date(empenho.cancelado_em).toLocaleString('pt-BR')}` : ''}{empenho.cancelado_por_nome ? ` por ${empenho.cancelado_por_nome}` : ''}.
              {empenho.motivo_cancelamento ? ` Motivo: ${empenho.motivo_cancelamento}.` : ''} Ele não gasta mais o saldo e não se altera; se precisar dele, registre um empenho novo.</Faixa>
          )}
          {erro && (
            <Faixa tom="erro" acao={precisaReler === 'saldos' ? <Botao pequeno onClick={aoAtualizarSaldos}>Atualizar os saldos</Botao> : precisaReler === 'fechar' ? <Botao pequeno onClick={aoReler}>Fechar e ler de novo</Botao> : precisaReler === 'entregas' ? <Botao pequeno onClick={verEntregas}>Ver as entregas</Botao> : precisaReler === 'notas' ? <Botao pequeno onClick={verNotas}>Ver as notas</Botao> : undefined}>{erro}</Faixa>
          )}
          {!somenteLeitura && !itensDaJanela.length && <Faixa tom="erro">{ehAta ? 'Esta ata ainda não tem itens' : 'Este contrato ainda não tem itens'}: cadastre os itens na aba "Itens e saldo" antes de registrar um empenho.</Faixa>}

          <fieldset className="acn-ct-grupo" disabled={somenteLeitura}>
            <legend>Dados do empenho</legend>
            <div className="acn-grade-2 acn-ct-grade">
              <CampoRotulado rotulo="Número do empenho (NE) *">{id => <input id={id} className="acn-input acn-lic-cheio" value={form.numero_ne} onChange={e => set('numero_ne', e.target.value)} placeholder="Ex.: 2026NE000123" autoComplete="off" />}</CampoRotulado>
              {ehAta && (
                <CampoRotulado rotulo="Forma *" dica={<span className="acn-ajuda">{FORMAS_DO_EMPENHO.find(f => f.valor === form.forma)?.ajuda || 'Quem emitiu o empenho: o gerenciador, um órgão participante ou um órgão que aderiu (carona).'}</span>}>{id => (
                  <select id={id} className="acn-input acn-lic-cheio" value={form.forma} onChange={e => set('forma', e.target.value)}>
                    <option value="">— Escolha —</option>
                    {FORMAS_DO_EMPENHO.map(f => <option key={f.valor} value={f.valor}>{f.rotulo}</option>)}
                  </select>
                )}</CampoRotulado>
              )}
              {ehAta && (form.forma === 'participante' || form.forma === 'adesao') && (
                <CampoRotulado rotulo={form.forma === 'adesao' ? 'Órgão que aderiu *' : 'Órgão participante *'} dica={<span className="acn-ajuda">A conta {form.forma === 'adesao' ? 'da adesão' : 'do participante'} é por órgão.</span>}>{id => (
                  <input id={id} className="acn-input acn-lic-cheio" value={form.orgao} onChange={e => set('orgao', e.target.value)} autoComplete="off" />
                )}</CampoRotulado>
              )}
              <CampoRotulado rotulo="Data de emissão">{id => <input id={id} type="date" className="acn-input acn-lic-cheio" value={form.data_emissao} onChange={e => set('data_emissao', e.target.value)} />}</CampoRotulado>
              <CampoRotulado rotulo="Dia em que recebemos o empenho" dica={<span className="acn-ajuda">É de onde o prazo de entrega começa a contar.</span>}>{id => <input id={id} type="date" className="acn-input acn-lic-cheio" value={form.recebida_em} onChange={e => set('recebida_em', e.target.value)} />}</CampoRotulado>
              <CampoRotulado rotulo="Prazo de entrega (dias)">{id => <input id={id} inputMode="numeric" className="acn-input acn-lic-cheio" value={form.prazo_dias} onChange={e => set('prazo_dias', e.target.value.replace(/\D/g, ''))} placeholder="Ex.: 30" />}</CampoRotulado>
              <CampoRotulado rotulo="Contagem do prazo">{id => (
                <select id={id} className="acn-input acn-lic-cheio" value={form.prazo_unidade} onChange={e => set('prazo_unidade', e.target.value)} disabled={somenteLeitura || !form.prazo_dias.trim()}>
                  <option value="corridos">Dias corridos</option>
                  <option value="uteis">Dias úteis</option>
                </select>
              )}</CampoRotulado>
              <CampoRotulado rotulo="Data limite de entrega" dica={
                !somenteLeitura && sugestao && sugestao !== form.data_limite ? (
                  <span className="acn-ajuda acn-ct-sugestao">Pelo prazo ({form.prazo_dias} dias {form.prazo_unidade === 'uteis' ? 'úteis' : 'corridos'} depois de {dataBR(form.recebida_em)}), a data seria {dataBR(sugestao)}.{' '}
                    <Botao pequeno variante="discreto" onClick={() => set('data_limite', sugestao)}>Usar essa data</Botao></span>
                ) : <span className="acn-ajuda">Quem manda é a data que você digita (o aviso de prazo usa esta).</span>
              }>{id => <input id={id} type="date" className="acn-input acn-lic-cheio" value={form.data_limite} onChange={e => set('data_limite', e.target.value)} />}</CampoRotulado>
              <CampoRotulado rotulo="Local de entrega">{id => <input id={id} className="acn-input acn-lic-cheio" value={form.local_entrega} onChange={e => set('local_entrega', e.target.value)} autoComplete="off" />}</CampoRotulado>
            </div>
            <CampoRotulado rotulo="Observação">{id => <textarea id={id} className="acn-input acn-lic-cheio" rows={2} value={form.observacao} onChange={e => set('observacao', e.target.value)} />}</CampoRotulado>
          </fieldset>

          <fieldset className="acn-ct-grupo" disabled={somenteLeitura}>
            <legend>O que o empenho pede de cada item</legend>
            <div className="acn-filtros" role="group" aria-label="Filtros dos itens do empenho">
              <CampoRotulado rotulo="Procurar item" className="acn-ct-campo-busca">{id => <input id={id} type="search" className="acn-input acn-ct-busca" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Número ou descrição…" autoComplete="off" />}</CampoRotulado>
              <label className="acn-ct-marca"><input type="checkbox" checked={soEscolhidos} onChange={e => setSoEscolhidos(e.target.checked)} /> Só os que estou empenhando ({escolhidos})</label>
            </div>
            {form.forma === 'adesao' && <p className="acn-ajuda">A adesão não gasta o saldo da {ehAta ? 'ata' : 'contrato'}: o que importa é o limite de adesão, e ele só avisa.</p>}
            {estouros.length > 0 && <Faixa tom="erro">Passou do saldo {ehAta ? 'da ata' : 'do contrato'}. {estouros.join(' ')}</Faixa>}
            {avisosDaAdesao.length > 0 && <Faixa tom="erro">{avisosDaAdesao.map((a, n) => <div key={n}>{a}</div>)}<div className="acn-ajuda">Isto só avisa: o empenho de adesão grava mesmo assim.</div></Faixa>}
            {!itensDaJanela.length ? <div className="acn-empty">Sem itens para empenhar.</div> : !visiveis.length ? <div className="acn-empty">Nenhum item com o filtro de agora.</div> : (
              <div className="acn-rolagem acn-ct-rolagem-linhas">
                <table className="acn-tabela">
                  {/* cabeçalhos de uma palavra de propósito (30/11/2026): no celular a tabela vira cartões e um rótulo de duas ou três linhas invadia a linha de baixo; a explicação longa fica no title */}
                  <thead><tr>
                    <th scope="col">Nº</th><th scope="col">Descrição</th><th scope="col">Un</th><th scope="col">{ehAta ? 'Registrada' : 'Contratada'}</th>
                    <th scope="col" title="O que sobra do item sem contar este empenho">Disponível</th><th scope="col" title="Quanto este empenho pede do item">Quantidade</th><th scope="col" title={form.forma === 'adesao' ? 'A adesão não gasta o saldo: este é o saldo do item' : 'O que sobra do item depois de gravar este empenho'}>{form.forma === 'adesao' ? 'Saldo' : 'Sobra'}</th>
                  </tr></thead>
                  <tbody>
                    {visiveis.map(p => {
                      const i = p.item;
                      const retirado = i.situacao === 'retirado';
                      return (
                        <tr key={i.id} className={p.estoura || p.invalido ? 'acn-linha-alerta' : retirado ? 'acn-ct-retirado' : undefined}>
                          <td className="acn-num">{rotuloDoItem(i)}</td>
                          <td className="acn-ct-desc">{i.descricao}{retirado ? <> <Selo familia="neutro" ponto={false}>Retirado</Selo></> : null}</td>
                          <td>{i.unidade}</td>
                          <td className="acn-num">{qtdBR(i.quantidade_registrada)}</td>
                          <td className="acn-num">{qtdBR(p.saldoAntes)}</td>
                          <td>
                            <input className="acn-input acn-ct-qtd" inputMode="decimal" value={form.quantidades[i.id] ?? ''} disabled={somenteLeitura}
                              aria-label={`Quantidade do item ${rotuloDoItem(i)}`} aria-invalid={p.estoura || p.invalido || undefined} autoComplete="off"
                              onChange={e => setQtd(i.id, e.target.value.replace(/[^\d.,]/g, ''))} />
                          </td>
                          <td className="acn-num">
                            {p.invalido ? <span className="acn-txt-erro">número inválido</span>
                              : p.pede === null ? '—'
                              : form.forma === 'adesao' ? qtdBR(p.saldoAntes)
                              : <span className={p.estoura ? 'acn-txt-erro' : undefined}>{p.estoura ? `faltam ${qtdBR(-(p.saldoDepois ?? 0))}` : qtdBR(p.saldoDepois)}</span>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {valorPrevisto && escolhidos > 0 && (
              <p className="acn-ajuda">Valor deste empenho: <strong>{fmtReais(valorPrevisto.total)}</strong>{valorPrevisto.semPreco ? ` (${valorPrevisto.semPreco} ${valorPrevisto.semPreco === 1 ? 'item sem preço' : 'itens sem preço'}: o total é parcial)` : ''}.</p>
            )}
          </fieldset>

          {editando && (
            <fieldset className="acn-ct-grupo">
              <legend>Histórico do empenho</legend>
              {!historico.length ? <div className="acn-empty">Nenhuma alteração registrada.</div> : (
                <ol className="acn-ct-historico">
                  {historico.map((h, n) => (
                    <li key={n}>
                      <span className="acn-ct-hist-quando">{h.em ? new Date(h.em).toLocaleString('pt-BR') : '—'}</span>
                      <span><strong>{h.por || '—'}</strong> {textoDaEntradaDoEmpenho(h)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </fieldset>
          )}
        </div>

        <div className="acn-modal-rodape acn-ct-rodape-empenho">
          {!somenteLeitura && <Botao data-acn-salvar variante="primario" icone={mdiContentSaveOutline} onClick={salvar} disabled={salvando || !itensDaJanela.length}>{salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Registrar empenho'}</Botao>}
          <Botao onClick={aoFechar}>{somenteLeitura ? 'Fechar' : 'Cancelar'}</Botao>
          {editando && aoVerEntregas && !cancelado && <Botao icone={mdiTruckDeliveryOutline} onClick={verEntregas} disabled={salvando}>{nEntregas ? `Entregas (${nEntregas})` : 'Entregas'}</Botao>}
          {editando && aoVerNotas && !cancelado && <Botao icone={mdiReceiptTextOutline} onClick={verNotas} disabled={salvando}>{nNotas ? `Notas (${nNotas})` : 'Notas'}</Botao>}
          <span className="acn-ct-rodape-espaco" />
          {editando && !somenteLeitura && <Botao variante="perigo-sec" icone={mdiCancel} onClick={cancelar} disabled={salvando}>Cancelar este empenho</Botao>}
        </div>
      </div>
    </div>
  );
}
