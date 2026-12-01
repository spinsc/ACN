// Serviços de terceiros, fatia T5 (23/11/2026): a janela "Pedir pagamento" e a caixa que diz como está o pagamento do serviço (PLANO_SERVICOS_TERCEIROS.md).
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
import { anexarArquivosAoPedido, erroDosArquivosDoPedido, LIMITE_DE_ARQUIVOS_DO_PEDIDO, LIMITE_DO_ARQUIVO_MB } from './TerceirosPagamentoAnexos';
import { formInicialDoPagamento, erroDoPedidoDePagamento, motivoQueNaoPedePagamento, pedirPagamento, somaDosValoresFinais } from './TerceirosPagamento';
import type { UsuarioLogado } from './UsuarioLogado';
import type { ServicoDeTerceiro } from './TerceirosFluxo';

// ═══ A JANELA ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
/**
 * `servicos` são os que o pedido cobre (já conferidos pela tela: realizados, do mesmo prestador, sem pedido aberto); o banco confere tudo de novo.
 * `aoGravar(resposta, servicosDeAntes)` recebe o que o banco confirmou (a demanda, o total e as linhas dos serviços).
 */
export function ModalPedirPagamento({ servicos, prestador, tipos, currentUser, onClose, aoGravar, aoRecarregar }: { servicos?: any; prestador?: any; tipos?: any; currentUser: UsuarioLogado; onClose: () => void; aoGravar?: any; aoRecarregar?: any }) {
  const tipoDe = (s: any) => tipos.find((t: any) => t.id === s.tipo_id);
  const ids = servicos.map((s: any) => s.id);
  const verV = veValores(currentUser);
  const [f, setF] = useState(() => formInicialDoPagamento(prestador));
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [arquivos, setArquivos] = useState<File[]>([]);   // 01/12/2026: planilha de controle, nota fiscal… sobem para a demanda do Financeiro depois que o pedido é gravado
  const varios = servicos.length > 1;
  const titulo = `Pedir pagamento${varios ? ` (${servicos.length} serviços)` : ''}`;   // o nome da janela para o leitor de tela é o mesmo título que a pessoa vê
  const set = (k: string, v: string) => setF((a) => ({ ...a, [k]: v }));
  const total = somaDosValoresFinais(servicos);
  const ligacoes = [...new Set(servicos.map((s: any) => s.ligacao_rotulo ? `${String(s.ligacao_tipo || '').toUpperCase()} ${s.ligacao_rotulo}`.trim() : '').filter(Boolean))];

  const gravar = async () => {
    if (ocupado) return;
    const e = erroDoPedidoDePagamento(f) || motivoQueNaoPedePagamento(servicos, currentUser, tipoDe);
    const eArq = erroDosArquivosDoPedido(arquivos);
    if (e || eArq) { setErro(e || eArq || ''); return; }
    setErro(''); setOcupado(true);
    const r = await pedirPagamento(ids, f);
    if (!r.ok) { setOcupado(false); setErro(r.erro); if (r.reler) aoRecarregar?.(); return; }
    // o pedido já está feito: se um arquivo falhar, o pedido fica e a pessoa é avisada de quais anexar na demanda do Financeiro
    let subiram = 0;
    if (arquivos.length) {
      const a = await anexarArquivosAoPedido(r.dados.demanda_id, arquivos, currentUser?.nome);
      subiram = a.enviados.length;
      if (a.falhas.length) alert(`O pagamento foi pedido, mas não foi possível anexar estes arquivos:\n\n${a.falhas.join('\n')}\n\nAbra a demanda no Financeiro (aba Demandas) e anexe por lá.`);
    }
    setOcupado(false);
    aoGravar(r.dados, servicos, subiram);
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
            O pedido abre UMA demanda no Financeiro (aba Demandas), já ligada a {ligacoes.length ? ligacoes.slice(0, 3).join(', ') + (ligacoes.length > 3 ? ' e outras' : '') : 'este serviço'}.
            {verV ? ` O valor é a soma dos valores finais: ${reaisDoServico(total)}${varios ? ` (${servicos.length} serviços)` : ''}.` : ' O valor é a soma dos valores finais dos serviços e vai sozinho ao Financeiro.'}
          </p>
          {/* 01/12/2026: os arquivos ficam no alto, junto do resumo do pedido: embaixo do formulário comprido o botão passava despercebido (visto no pedido de vários serviços) */}
          <div className="acn-terc-campo"><span className="acn-label">Arquivos (nota fiscal, planilha de controle…)</span>
            <label className="acn-b acn-b-secundario acn-b-p acn-flx-anexar">
              <input type="file" multiple className="acn-cmp-oculto" aria-label="Anexar arquivos ao pedido"
                onChange={e => { const novos = Array.from(e.target.files || []); if (novos.length) setArquivos(a => [...a, ...novos]); e.target.value = ''; }} />
              📎 Anexar arquivos
            </label>
            <span className="acn-ajuda acn-flx-anexar-dica">Até {LIMITE_DE_ARQUIVOS_DO_PEDIDO} arquivos de {LIMITE_DO_ARQUIVO_MB} MB. Vão para a demanda do Financeiro.</span>
            {arquivos.length > 0 && (
              <div className="acn-flx-arquivos">
                {arquivos.map((a, i) => (
                  <div key={`${a.name}-${a.size}-${i}`} className="acn-flx-arquivo">
                    <span className="acn-flx-arquivo-nome" title={a.name}>📄 {a.name}</span>
                    <span className="acn-ajuda">{a.size >= 1048576 ? `${(a.size / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(a.size / 1024))} KB`}</span>
                    <Botao pequeno variante="discreto" icone={mdiClose} aria-label={`Tirar ${a.name} da lista`} disabled={ocupado} onClick={() => setArquivos(l => l.filter((_, j) => j !== i))} />
                  </div>
                ))}
              </div>
            )}
          </div>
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
            <input id="terc-pg-nf" className="acn-input" value={f.nota_fiscal || ''} onChange={e => set('nota_fiscal', e.target.value)} placeholder="A nota que o prestador emitiu cobrindo estes serviços" />
            {varios && <p className="acn-terc-dica">Os {servicos.length} serviços entram numa demanda só no Financeiro, ligada a cada OP, com este número de nota.</p>}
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
export function CaixaDoPagamento({ servicos, currentUser, tipoDe, aoPedir }: { servicos?: any; currentUser: UsuarioLogado; tipoDe?: any; aoPedir?: any }) {
  const feitos = servicos.filter((s: any) => s.status === 'realizado');
  if (!feitos.length) return null;
  const verValor = veValores(currentUser);
  const unico = feitos.length === 1 ? feitos[0] : null;
  const por = (sit: string) => feitos.filter((s: any) => situacaoDoPagamento(s) === sit);
  const pagos = por('pago'), pedidos = por('pedido'), duvida = por('desconhecido'), semPedido = por('nenhum');
  const semValor = semPedido.filter((s: any) => !(Number(s.valor_final) > 0));
  const pediveis = semPedido.filter((s: any) => Number(s.valor_final) > 0);
  const motivo = pediveis.length ? motivoQueNaoPedePagamento(pediveis, currentUser, tipoDe) : null;
  const de = (n: number) => (feitos.length > 1 ? ` (${n})` : '');
  const pedidoAntigoCancelado = !!unico && !!unico.pagamento_demanda_id && situacaoDoPagamento(unico) === 'nenhum';

  return (
    <div className="acn-terc-caixa" role="group" aria-label="Pagamento ao prestador">
      <div className="acn-terc-caixa-linha">
        {pagos.length > 0 && <Selo familia="ok" title="O Financeiro concluiu a demanda de pagamento.">Pago{de(pagos.length)}</Selo>}
        {pedidos.length > 0 && <Selo familia="info" title="O pagamento foi pedido e a demanda ainda está aberta no Financeiro.">Pagamento pedido{de(pedidos.length)}</Selo>}
        {duvida.length > 0 && <Selo familia="neutro" title="O pagamento foi pedido, mas não foi possível ler a situação da demanda agora.">Pagamento pedido, situação não lida{de(duvida.length)}</Selo>}
        {pediveis.length > 0 && <Selo familia="atencao" title="O serviço foi feito e o pagamento ainda não foi pedido ao Financeiro.">{verValor ? 'A pagar' : 'Pagamento ainda não pedido'}{de(pediveis.length)}</Selo>}
        {semValor.length > 0 && <span className="acn-fraco">{semValor.length === 1 && feitos.length === 1 ? 'Sem valor final: nada a pagar.' : `${semValor.length} sem valor final (nada a pagar).`}</span>}
      </div>
      {unico && situacaoDoPagamento(unico) !== 'nenhum' && unico.pagamento_pedido_em && (
        <p className="acn-terc-dica">Pedido em {momentoBR(unico.pagamento_pedido_em)}{unico.pagamento_pedido_por ? ` por ${unico.pagamento_pedido_por}` : ''}. {situacaoDoPagamento(unico) === 'pago' ? 'O Financeiro concluiu a demanda.' : 'A demanda está na aba Demandas do Financeiro; quando for concluída, aqui passa a "Pago".'}</p>
      )}
      {pedidoAntigoCancelado && <p className="acn-terc-dica">O pedido anterior foi cancelado no Financeiro: dá para pedir de novo.</p>}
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
