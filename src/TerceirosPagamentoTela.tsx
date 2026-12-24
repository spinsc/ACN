// Serviços de terceiros, fatia T5 (23/11/2026): a janela "Pedir pagamento" e a caixa que diz como está o pagamento do serviço (PLANO_SERVICOS_TERCEIROS.md).
// 02/12/2026: o pedido abre um CARTÃO no quadro "Pagamentos de terceiros" do Financeiro (não mais uma demanda avulsa) e leva a nota fiscal: um campo próprio de arquivo, com aviso se faltar.
// Decidido com o usuário em 23/11/2026: UM pedido por visita ou ordem. A janela abre já preenchida com o prestador (favorecido e CNPJ ou CPF); quem pede completa o vencimento e os dados para pagar.
// O valor NÃO é digitado aqui: o banco soma o valor final dos serviços (TerceirosPagamento.ts), então a tela e o Financeiro nunca divergem. Quem não vê valores também pede (não vê o total).
// A caixa `CaixaDoPagamento` vale para um serviço, para os carros marcados de um grupo e para os serviços de uma ordem: mostra quantos já foram pagos, quantos estão com o Financeiro e quantos ainda podem ser pedidos.
import React, { useState } from 'react';
import { mdiClose, mdiCashMultiple } from '@mdi/js';
import { Botao, Faixa, Chips, Selo } from './Interface';
import { TIPOS_DE_CUSTO, FORMAS_DE_PAGAMENTO } from './PagamentoDeTerceiro';
import { reaisDoServico, veValores, situacaoDoPagamento } from './TerceirosFluxo';
import { resumoDosServicos } from './TerceirosAcoes';
import { momentoBR } from './TerceirosPecas';
import { anexarAoPagamento, erroDosArquivos, LIMITE_DE_ARQUIVOS, LIMITE_DO_ARQUIVO_MB } from './PagamentosTerceirosDados';
import type { ArquivoParaSubir, TipoDeAnexo } from './PagamentosTerceirosDados';
import { formInicialDoPagamento, erroDoPedidoDePagamento, motivoQueNaoPedePagamento, pedirPagamento, somaDosValoresFinais } from './TerceirosPagamento';
import type { UsuarioLogado } from './UsuarioLogado';
import type { ServicoDeTerceiro } from './TerceirosFluxo';
import type { Livre } from './LivreTipos';
import type { PagamentoPedido } from './TerceirosPagamento';
import type { TipoDeServico } from './TerceirosModelo';
import type { PrestadorDeTerceiros } from './TerceirosModelo';

// ═══ A JANELA ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
/**
 * `servicos` são os que o pedido cobre (já conferidos pela tela: realizados, do mesmo prestador, sem pedido aberto); o banco confere tudo de novo.
 * `aoGravar(resposta, servicosDeAntes)` recebe o que o banco confirmou (o cartão, o total e as linhas dos serviços).
 */
export function ModalPedirPagamento({ servicos, prestador, tipos, currentUser, onClose, aoGravar, aoRecarregar, notaDoFechamento }: { notaDoFechamento?: { numero: string; total: number }; servicos: ServicoDeTerceiro[]; prestador: PrestadorDeTerceiros | null; tipos: TipoDeServico[]; currentUser: UsuarioLogado; onClose: () => void; aoGravar?: (p: PagamentoPedido, antes: ServicoDeTerceiro[], arquivos?: number) => void; aoRecarregar?: () => void }) {
  const tipoDe = (s: Livre) => tipos.find((t: Livre) => t.id === s.tipo_id);
  const ids = servicos.map((s: Livre) => s.id);
  const verV = veValores(currentUser);
  const [f, setF] = useState(() => ({ ...formInicialDoPagamento(prestador), ...(notaDoFechamento ? { nota_fiscal: notaDoFechamento.numero } : {}) }));
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [arquivos, setArquivos] = useState<ArquivoParaSubir[]>([]);   // nota fiscal (campo próprio) e outros arquivos (planilha de controle…): sobem para o cartão depois que o pedido é gravado
  const notas = arquivos.filter(a => a.tipo === 'nota_fiscal');
  const juntar = (tipo: TipoDeAnexo, novos: File[]) => setArquivos(a => [...a, ...novos.map(arquivo => ({ arquivo, tipo }))]);
  const varios = servicos.length > 1;
  const titulo = `Pedir pagamento${varios ? ` (${servicos.length} serviços)` : ''}`;   // o nome da janela para o leitor de tela é o mesmo título que a pessoa vê
  const set = (k: string, v: string) => setF((a) => ({ ...a, [k]: v }));
  const total = somaDosValoresFinais(servicos);
  const ligacoes = [...new Set(servicos.map((s: Livre) => s.ligacao_rotulo ? `${String(s.ligacao_tipo || '').toUpperCase()} ${s.ligacao_rotulo}`.trim() : '').filter(Boolean))];

  const gravar = async () => {
    if (ocupado) return;
    const e = erroDoPedidoDePagamento(f) || motivoQueNaoPedePagamento(servicos, currentUser, tipoDe);
    const eArq = erroDosArquivos(arquivos.map(a => a.arquivo));
    if (e || eArq) { setErro(e || eArq || ''); return; }
    setErro(''); setOcupado(true);
    const r = await pedirPagamento(ids, f);
    if (!r.ok) { setOcupado(false); setErro(r.erro); if (r.reler) aoRecarregar?.(); return; }
    // o pedido já está feito: se um arquivo falhar, o pedido fica e a pessoa é avisada de quais anexar de novo (pelo cartão, na aba do Financeiro, ou pedindo ao Financeiro)
    let subiram = 0;
    if (arquivos.length) {
      const a = await anexarAoPagamento(r.dados.pagamento_id, arquivos, currentUser?.nome);
      subiram = a.enviados.length;
      if (a.falhas.length) alert(`O pagamento foi pedido, mas não foi possível anexar estes arquivos:\n\n${a.falhas.join('\n')}\n\nAvise o Financeiro: o cartão ${r.dados.numero} está sem eles e aparece com o aviso "Sem nota fiscal".`);
    }
    setOcupado(false);
    // O banco soma de novo os valores gravados: se alguém mudou um valor entre a conferência e o pedido, o total já não é o da nota
    if (notaDoFechamento && Math.round(r.dados.total * 100) !== Math.round(notaDoFechamento.total * 100)) alert(`Atenção: o pedido ${r.dados.numero} foi feito, mas o total não bate com a nota ${notaDoFechamento.numero}. Algum valor mudou depois da conferência. Avise o Financeiro antes do pagamento.`);
    aoGravar!(r.dados, servicos, subiram);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-box acn-modal-cadastro acn-terc-box-p" role="dialog" aria-label={titulo}>
        <div className="acn-modal-cab">
          <span className="modal-title">{titulo}</span>
          <Botao pequeno variante="discreto" icone={mdiClose} aria-label="Fechar" onClick={onClose} />
        </div>
        <div className="acn-modal-corpo acn-form-cheio">
          <div className="acn-terc-resumo">{resumoDosServicos(servicos, tipoDe)}</div>
          {notaDoFechamento && <p className="acn-terc-dica">Fechamento do mês: a nota {notaDoFechamento.numero}{verV ? ` de ${reaisDoServico(notaDoFechamento.total)}` : ''} foi conferida com estes serviços.</p>}
          {/* 01/12/2026: o prestador emite UMA nota por período com vários serviços de várias OPs; a janela mostra o que entra no pedido, OP por OP, para conferir contra a nota */}
          {varios && (
            <details className="acn-terc-lote-lista" open={servicos.length <= 4}>   {/* 01/12/2026: com muitos serviços a lista vem fechada, para o campo de arquivos não ficar escondido embaixo */}
              <summary>{servicos.length} serviços em {ligacoes.length || 1} {ligacoes.length === 1 ? 'OP' : 'OPs ou OS'}{verV ? ` · ${reaisDoServico(total)}` : ''}</summary>
              <ul className="acn-terc-det-lista">
                {[...(servicos as ServicoDeTerceiro[])].sort((a, b) => String(a.ligacao_rotulo || a.numero).localeCompare(String(b.ligacao_rotulo || b.numero), 'pt-BR', { numeric: true })).map((s) => (
                  <li key={s.id}><strong>{s.ligacao_rotulo ? `${String(s.ligacao_tipo || '').toUpperCase()} ${s.ligacao_rotulo}` : s.numero}</strong> · {tipoDe(s)?.nome || 'serviço'} · {s.numero}{verV ? ` · ${reaisDoServico(s.valor_final)}` : ''}</li>
                ))}
              </ul>
            </details>
          )}
          <p className="acn-terc-dica">
            O pedido abre UM cartão no quadro Pagamentos de terceiros do Financeiro, já ligado a {ligacoes.length ? ligacoes.slice(0, 3).join(', ') + (ligacoes.length > 3 ? ' e outras' : '') : 'este serviço'}.
            {verV ? ` O valor é a soma dos valores finais: ${reaisDoServico(total)}${varios ? ` (${servicos.length} serviços)` : ''}.` : ' O valor é a soma dos valores finais dos serviços e vai sozinho ao Financeiro.'}
          </p>
          {/* os arquivos ficam no alto, junto do resumo do pedido: embaixo do formulário comprido o botão passava despercebido (visto em 01/12/2026) */}
          <div className="acn-terc-campo"><span className="acn-label">Nota fiscal do prestador</span>
            <label className="acn-b acn-b-secundario acn-b-p acn-flx-anexar">
              <input type="file" multiple accept=".pdf,.xml,image/*" className="acn-cmp-oculto" aria-label="Anexar a nota fiscal ao pedido"
                onChange={e => { const novos = Array.from(e.target.files || []); if (novos.length) juntar('nota_fiscal', novos); e.target.value = ''; }} />
              📎 Anexar a nota fiscal
            </label>
            <span className="acn-ajuda acn-flx-anexar-dica">PDF, XML ou foto da nota. Vai para o Financeiro junto com o pedido.</span>
            {notas.length === 0 && <p className="acn-terc-dica acn-pgt-sem-nota" role="note">Sem a nota fiscal, o cartão chega ao Financeiro com o aviso vermelho "Sem nota fiscal" e ele pode devolver o pedido.</p>}
          </div>
          <div className="acn-terc-campo"><span className="acn-label">Outros arquivos (planilha de controle, comprovantes…)</span>
            <label className="acn-b acn-b-secundario acn-b-p acn-flx-anexar">
              <input type="file" multiple className="acn-cmp-oculto" aria-label="Anexar outros arquivos ao pedido"
                onChange={e => { const novos = Array.from(e.target.files || []); if (novos.length) juntar('outro', novos); e.target.value = ''; }} />
              📎 Anexar outros arquivos
            </label>
            <span className="acn-ajuda acn-flx-anexar-dica">Até {LIMITE_DE_ARQUIVOS} arquivos de {LIMITE_DO_ARQUIVO_MB} MB, somando os dois campos.</span>
          </div>
          {arquivos.length > 0 && (
            <div className="acn-flx-arquivos">
              {arquivos.map((a, i) => (
                <div key={`${a.arquivo.name}-${a.arquivo.size}-${i}`} className="acn-flx-arquivo">
                  <span className="acn-flx-arquivo-nome" title={a.arquivo.name}>📄 {a.arquivo.name}</span>
                  <span className="acn-ajuda">{a.tipo === 'nota_fiscal' ? 'nota fiscal · ' : ''}{a.arquivo.size >= 1048576 ? `${(a.arquivo.size / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(a.arquivo.size / 1024))} KB`}</span>
                  <Botao pequeno variante="discreto" icone={mdiClose} aria-label={`Tirar ${a.arquivo.name} da lista`} disabled={ocupado} onClick={() => setArquivos(l => l.filter((_, j) => j !== i))} />
                </div>
              ))}
            </div>
          )}
          <div className="acn-terc-campo"><label className="acn-label" htmlFor="terc-pg-fav">Favorecido (quem recebe) *</label>
            <input id="terc-pg-fav" className="acn-input" value={f.favorecido} onChange={e => set('favorecido', e.target.value)} autoFocus />
          </div>
          <div className="acn-terc-campo"><label className="acn-label" htmlFor="terc-pg-doc">CNPJ ou CPF</label>
            <input id="terc-pg-doc" className="acn-input" inputMode="numeric" value={f.documento} onChange={e => set('documento', e.target.value)} placeholder="só números" />
            {!f.documento && <p className="acn-terc-dica">O cadastro do prestador não tem o documento: o Financeiro vai pedir se faltar.</p>}
          </div>
          <div className="acn-terc-campo"><label className="acn-label" htmlFor="terc-pg-venc">Vencimento *</label>
            <input id="terc-pg-venc" className="acn-input" type="date" value={f.vencimento} onChange={e => set('vencimento', e.target.value)} />
            <p className="acn-terc-dica">O dia em que o pagamento precisa sair: é com ele que o Financeiro programa.</p>
          </div>
          <div className="acn-terc-campo"><span className="acn-label">Tipo de custo</span>
            <Chips rotulo="Tipo de custo" ativo={f.tipo} onChange={(id: string) => set('tipo', id || 'servico')} itens={TIPOS_DE_CUSTO} />
          </div>
          <div className="acn-terc-campo"><span className="acn-label">Forma de pagamento</span>
            <Chips rotulo="Forma de pagamento" ativo={f.forma} onChange={(id: string) => set('forma', id || 'pix')} itens={FORMAS_DE_PAGAMENTO} />
          </div>
          <div className="acn-terc-campo"><label className="acn-label" htmlFor="terc-pg-dados">Dados para pagar</label>
            <input id="terc-pg-dados" className="acn-input" value={f.dados_pagamento} onChange={e => set('dados_pagamento', e.target.value)} placeholder="Chave Pix, linha digitável do boleto, banco e conta…" />
          </div>
          <div className="acn-terc-campo"><label className="acn-label" htmlFor="terc-pg-nf">Nº da nota fiscal</label>
            <input id="terc-pg-nf" className="acn-input" value={f.nota_fiscal || ''} onChange={e => set('nota_fiscal', e.target.value)} placeholder="O número da nota que o prestador emitiu" />
            {varios && <p className="acn-terc-dica">Os {servicos.length} serviços entram num cartão só no Financeiro, ligado a cada OP, com este número de nota.</p>}
          </div>
          <div className="acn-terc-campo"><label className="acn-label" htmlFor="terc-pg-obs">Observações</label>
            <input id="terc-pg-obs" className="acn-input" value={f.observacao} onChange={e => set('observacao', e.target.value)} placeholder="Combinado com o prestador…" />
          </div>
          {erro && <Faixa tom="erro">{erro}</Faixa>}
        </div>
        <div className="acn-modal-rodape">
          <Botao variante="secundario" onClick={onClose}>Cancelar</Botao>
          <Botao variante="primario" icone={mdiCashMultiple} disabled={ocupado} onClick={gravar}>{ocupado ? 'Pedindo…' : 'Pedir ao Financeiro'}</Botao>
        </div>
      </div>
    </div>
  );
}

// ═══ A CAIXA DO PAGAMENTO ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
/**
 * Como está o pagamento do que já foi realizado (um serviço, os marcados de um grupo ou os de uma ordem). Só aparece se algum já foi realizado.
 * `aoPedir(servicos)` abre a janela acima com os serviços que podem ser pedidos agora; sem esse recado a caixa só informa.
 */
export function CaixaDoPagamento({ servicos, currentUser, tipoDe, aoPedir }: { servicos: ServicoDeTerceiro[]; currentUser: UsuarioLogado; tipoDe?: (s: ServicoDeTerceiro) => TipoDeServico | undefined; aoPedir?: (servicos: ServicoDeTerceiro[]) => void }) {
  const feitos = servicos.filter((s: Livre) => s.status === 'realizado');
  if (!feitos.length) return null;
  const verValor = veValores(currentUser);
  const unico = feitos.length === 1 ? feitos[0] : null;
  const por = (sit: string) => feitos.filter((s: Livre) => situacaoDoPagamento(s) === sit);
  const pagos = por('pago'), pedidos = por('pedido'), duvida = por('desconhecido'), semPedido = por('nenhum');
  const semValor = semPedido.filter((s: Livre) => !(Number(s.valor_final) > 0));
  const pediveis = semPedido.filter((s: Livre) => Number(s.valor_final) > 0);
  const motivo = pediveis.length ? motivoQueNaoPedePagamento(pediveis, currentUser, tipoDe!) : null;
  const de = (n: number) => (feitos.length > 1 ? ` (${n})` : '');
  const pedidoAntigoCancelado = !!unico && !!unico.pagamento_demanda_id && situacaoDoPagamento(unico) === 'nenhum';

  return (
    <div className="acn-terc-caixa" role="group" aria-label="Pagamento ao prestador">
      <div className="acn-terc-caixa-linha">
        {pagos.length > 0 && <Selo familia="ok" title="O Financeiro marcou o pedido como pago.">Pago{de(pagos.length)}</Selo>}
        {pedidos.length > 0 && <Selo familia="info" title="O pagamento foi pedido e ainda está com o Financeiro.">Pagamento pedido{de(pedidos.length)}</Selo>}
        {duvida.length > 0 && <Selo familia="neutro" title="O pagamento foi pedido, mas não foi possível ler a situação do pedido agora.">Pagamento pedido, situação não lida{de(duvida.length)}</Selo>}
        {pediveis.length > 0 && <Selo familia="atencao" title="O serviço foi feito e o pagamento ainda não foi pedido ao Financeiro.">{verValor ? 'A pagar' : 'Pagamento ainda não pedido'}{de(pediveis.length)}</Selo>}
        {semValor.length > 0 && <span className="acn-fraco">{semValor.length === 1 && feitos.length === 1 ? 'Sem valor final: nada a pagar.' : `${semValor.length} sem valor final (nada a pagar).`}</span>}
      </div>
      {unico && situacaoDoPagamento(unico) !== 'nenhum' && unico.pagamento_pedido_em && (
        <p className="acn-terc-dica">Pedido em {momentoBR(unico.pagamento_pedido_em)}{unico.pagamento_pedido_por ? ` por ${unico.pagamento_pedido_por}` : ''}. {situacaoDoPagamento(unico) === 'pago' ? 'O Financeiro marcou como pago.' : 'O cartão está na aba Pagamentos de terceiros do Financeiro; quando o Financeiro pagar, aqui passa a "Pago".'}</p>
      )}
      {pedidoAntigoCancelado && <p className="acn-terc-dica">O pedido anterior foi devolvido ou cancelado (o motivo está no histórico do serviço): dá para pedir de novo.</p>}
      {pediveis.length > 0 && aoPedir && (motivo === null
        ? (
          <div>
            <Botao pequeno variante="primario" icone={mdiCashMultiple} onClick={() => aoPedir(pediveis)}>
              Pedir pagamento{pediveis.length > 1 ? ` (${pediveis.length} serviços)` : ''}{verValor ? ` · ${reaisDoServico(somaDosValoresFinais(pediveis))}` : ''}
            </Botao>
          </div>
        )
        : <p className="acn-terc-dica">{motivo}</p>)}
    </div>
  );
}
