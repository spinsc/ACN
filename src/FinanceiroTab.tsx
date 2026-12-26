import { nomeDoPedido } from './NomeDoPedido';
import type { Fechamento } from './CentroCustoFechamento';
import type { PedidoCompra } from './PedidoCompraTipo';
import React, { useState, useEffect, useCallback } from 'react';
import { bancoFinanceiro as supabase } from './banco';
import { anexarValoresDosPedidos } from './PedidoValores';
import { anexarValoresDoFaturamento } from './FreteValores';
import { LinkDeArquivo } from './ArquivoPrivadoTela';
import { imprimirOrdemCompra } from './ComprasTab';
import { ETAPAS_COMPRA } from './ComprasFluxo';
import { labelHierarquico, ModalLancarMedicao,
  ModalEditarLancamento, ModalEditarPedidoCompra, podeEditarLancamento } from './CentroCustoShared';
import { CentrosCustoManager } from './CentroCustoFicha';
import { ModalComprasSemCentro, FAMILIA_COMPRA } from './CentroCustoUso';
import { PainelCentroCusto, carregarOrcamentoDoAno, normalizarMovimentos, avaliarAlertasDeConsumo } from './CentroCustoPainel';
import { lerContasAPagarDosCentros } from './ContasAPagarAvulsoDados';
import { useUnreadMap, useMarkAsRead } from './AuditSystem';
import ConciliacaoBancaria from './ConciliacaoBancaria';
import FinanceiroKanban from './FinanceiroKanban';
import { hojeISO, diaBR, Abas, Botao, Faixa, Selo, type Familia } from './Interface';
import Icone from './Icone';
import CustoPorOp from './CustoEMargemPorOpTela';
import PendenciasDoFinanceiro from './PendenciasFinanceiroTela';
import PagamentosTerceirosTab from './PagamentosTerceirosTab';   // 02/12/2026: o quadro dos pagamentos de serviços de terceiros
import { contarSolicitados } from './PagamentosTerceirosDados';
import { intervaloVisivel } from './IntervaloVisivel';
import { lerPendenciasDoFinanceiro, EVENTO_PENDENCIAS } from './PendenciasFinanceiro';
import ModalFechamentoMes from './CentroCustoFechamentoTela';
import { lerFechamentos, fechamentoVigente, nomeDoMes } from './CentroCustoFechamento';
import { baixarPlanilha } from './ExportarPlanilha';
import { mdiCashPlus, mdiFileExcelOutline, mdiLockOutline, mdiTagOutline, mdiBankOutline, mdiFormatListChecks, mdiReceiptTextOutline,
  mdiCashMultiple, mdiRefresh, mdiChartBar, mdiFolderOutline, mdiFileDocumentOutline, mdiCartOutline, mdiPencilOutline,
  mdiPrinterOutline, mdiAlertOutline, mdiClipboardCheckOutline, mdiCreditCardOutline, mdiCarOutline, mdiClipboardTextOutline, mdiCashClock, mdiChartTimelineVariant, mdiDomain } from '@mdi/js';
import { podeVerContasAPagar, podeVerSaldos } from './utils/permissoes';
import { contarVencidos } from './ContasAPagarDados';
import { contarVencidasAReceber } from './ContasAReceberDados';
import DemandaAvulsaPanel from './DemandaAvulsaPanel';
import { useAbaNoEndereco } from './AbaNoEndereco';
import { telaSobDemanda, TelaSobDemanda } from './CarregarTela';
// 03/12/2026: a aba de notas de entrada é a mesma peça do Fiscal (`FiscalEntradaTela`); só baixa o arquivo quando a aba abre.
const FiscalEntradaTela = telaSobDemanda(() => import('./FiscalEntradaTela'));
const CartoesTela = telaSobDemanda(() => import('./CartoesTela'));   // 16/12/2026: os cartões de crédito
const MercadoLivreTela = telaSobDemanda(() => import('./MercadoLivreTela'));   // 17/12/2026: as compras do Mercado Livre e as notas dos vendedores
const FiscalVeiculosTela = telaSobDemanda(() => import('./FiscalVeiculosTela'));   // 16/12/2026: remessa e retorno dos carros (mesma peça do Fiscal)
// 10/12/2026 (Contas a pagar, P1): os títulos a pagar que nascem das notas de entrada; só para o Financeiro com "Ver valores" e o Admin. Só baixa o arquivo quando a aba abre.
const ContasAPagarTela = telaSobDemanda(() => import('./ContasAPagarTela'));
// 24/12/2026 (Contas a receber, R1): as contas que nascem do XML das notas emitidas; mesma permissão das contas a pagar.
const ContasAReceberTela = telaSobDemanda(() => import('./ContasAReceberTela'));
const FluxoDeCaixaTela = telaSobDemanda(() => import('./FluxoDeCaixaTela'));   // 24/12/2026 (R4)
const VisaoPorEmpresaTela = telaSobDemanda(() => import('./VisaoPorEmpresaTela'));   // 25/12/2026: faturamento e gastos de cada CNPJ
import { aoMudarEndereco, enderecoAtual } from './EnderecoDoNavegador';
import { registroDaTelaNoEndereco } from './Rotas';
import { useFiltroNoEndereco } from './FiltroNoEndereco';   // 26/11/2026 (Fase 5, parte 3): o filtro tem endereço (#/<tela>?filtro=valor)
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';

// Abas do Financeiro: centros de custo (o que já existia), conciliação bancária, o kanban de tarefas e (Etapa 15e) o custo por OP.
// Etapa 12e9 (05/10/2026): o seletor escuro escrito à mão virou as abas do guia (`Abas`); os nomes e a ordem são os de antes.
// 04/11/2026: a aba "Pendências" (viagens que esperam o Financeiro) vem primeiro e mostra a contagem; fica em vermelho quando algo é urgente. A tela inicial continua sendo a de centros de custo.
function AbasFinanceiro({ aba, setAba, currentUser }: Livre) {
  const [pend, setPend] = useState<Livre | null>(null);
  const verContas = podeVerContasAPagar(currentUser);
  const [vencidos, setVencidos] = useState<number | null>(null);   // títulos a pagar já vencidos (dentro do período): o número vermelho da aba
  const [aReceberVencidas, setAReceberVencidas] = useState<number | null>(null);   // contas a receber vencidas: o número vermelho da outra aba
  useEffect(() => {
    if (!verContas) return;
    let vivo = true;
    const contar = () => {
      void contarVencidos(hojeISO()).then(n => { if (vivo) setVencidos(n); });
      void contarVencidasAReceber(hojeISO()).then(n => { if (vivo) setAReceberVencidas(n); });
    };
    contar();
    const timer = intervaloVisivel(contar, 60000);   // duas contagens pequenas por minuto (a pagar e a receber, só o número das vencidas, por índice), só com a aba à vista
    return () => { vivo = false; clearInterval(timer); };
  }, [verContas]);
  const [novosPagamentos, setNovosPagamentos] = useState<number | null>(null);   // pedidos de pagamento de terceiros esperando o Financeiro olhar (Solicitado)
  useEffect(() => {
    let vivo = true;
    const contar = () => { void contarSolicitados().then(n => { if (vivo) setNovosPagamentos(n); }); };
    contar();
    const timer = intervaloVisivel(contar, 60000);   // uma consulta pequena por minuto, só com a aba à vista
    const parar = () => { vivo = false; clearInterval(timer); };
    const ouvir = (e: Livre) => setPend(e.detail);
    window.addEventListener(EVENTO_PENDENCIAS, ouvir);
    lerPendenciasDoFinanceiro(hojeISO()).then(r => { if (vivo && !r.erro) setPend({ total: r.lista.length, urgentes: r.lista.filter((p) => p.urgente).length }); });
    return () => { parar(); window.removeEventListener(EVENTO_PENDENCIAS, ouvir); };
  }, []);
  return (
    <Abas ativa={aba} onChange={setAba} itens={[
      { id: 'pendencias', rotulo: 'Pendências', icone: mdiClipboardCheckOutline, contagem: pend?.total || null, classe: pend?.urgentes ? 'alerta' : '' },
      ...(verContas ? [{ id: 'contas_a_pagar', rotulo: 'Contas a pagar', icone: mdiCashClock, contagem: vencidos || null, classe: vencidos ? 'alerta' : '' }] : []),   // 10/12/2026: o número é o de títulos vencidos
      ...(verContas ? [{ id: 'contas_a_receber', rotulo: 'Contas a receber', icone: mdiCashPlus, contagem: aReceberVencidas || null, classe: aReceberVencidas ? 'alerta' : '' }] : []),   // 24/12/2026
      ...(verContas ? [{ id: 'fluxo_de_caixa', rotulo: 'Fluxo de caixa', icone: mdiChartTimelineVariant }] : []),   // 24/12/2026 (R4)
      ...(verContas ? [{ id: 'por_empresa', rotulo: 'Por empresa', icone: mdiDomain }] : []),   // 25/12/2026
      { id: 'pagamentos', rotulo: 'Pagamentos de terceiros', icone: mdiCashMultiple, contagem: novosPagamentos || null },   // 02/12/2026: o número é o de pedidos novos (Solicitado)
      { id: 'centros', rotulo: 'Centros de custo', icone: mdiTagOutline },
      ...(podeVerSaldos(currentUser) ? [{ id: 'conciliacao', rotulo: 'Conciliação bancária', icone: mdiBankOutline }] : []),   // 26/12/2026: "Ver saldos e extratos"
      { id: 'cartoes', rotulo: 'Cartões', icone: mdiCreditCardOutline },   // 16/12/2026: faturas e cadastro dos cartões
      { id: 'mercado_livre', rotulo: 'Mercado Livre', icone: mdiCartOutline },   // 17/12/2026
      { id: 'kanban', rotulo: 'Tarefas', icone: mdiFormatListChecks },
      { id: 'custoop', rotulo: 'Custo por OP', icone: mdiReceiptTextOutline },
      { id: 'entrada', rotulo: 'Notas de entrada', icone: mdiReceiptTextOutline },   // 03/12/2026: notas dos fornecedores contra a ACN e a DETECH (mesma peça do Fiscal)
      { id: 'veiculos', rotulo: 'Veículos', icone: mdiCarOutline },   // 16/12/2026: notas de remessa e retorno dos carros
      { id: 'demandas', rotulo: 'Demandas', icone: mdiClipboardTextOutline },   // 05/11/2026: demandas gerais do Financeiro (desde 02/12/2026 o pedido de pagamento de terceiros mora na aba Pagamentos de terceiros)
    ]} />
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
const fmtR = (v: number) =>
  `R$ ${Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// new Date('2026-09-25') é lido como meia-noite UTC, que no Brasil vira 21h do
// dia ANTERIOR — todo lançamento aparecia um dia mais cedo do que foi gravado.
// Fatiar e fixar meio-dia tira o fuso do caminho (corrigido em 24/09/2026).
// Etapa 7.46 (05/10/2026): a mesma conta errava do outro lado para a data COM hora
// (`data_criacao` da compra é timestamptz): fatiar o texto UTC mostrava o dia seguinte para
// quem criou depois das 21h em Brasília (10 de 54 compras reais). `diaBR` separa os dois
// casos: data pura sai do texto, data com hora sai no dia de quem está olhando.
const fmtDt = (d: string) => diaBR(d);

// As cores das etapas da compra vêm de ComprasFluxo (COR_ETAPA_COMPRA), a mesma
// da tela de Compras. Aqui havia uma cópia própria que ficou com a chave
// 'Concluído' — nome antigo, trocado por 'Recebido' em 22/09/2026 — e sem a cor
// de 'Recebido': as compras recebidas apareciam em cinza (corrigido em
// 29/09/2026, Etapa 5.2 do PLANO_UX_FLUXO_TRABALHO.md).
// Etapa 12e9 (05/10/2026): a etapa agora é um `Selo` do guia, na família de `FAMILIA_COMPRA`
// (CentroCustoUso), a mesma da tela "Compras sem centro".

// ─── Modal CRUD de Centros de Custo ──────────────────────────────────────────
function ModalCentros({ onClose, onAtualizar, currentUser }: Livre) {
  const fechar = () => { onAtualizar(); onClose(); };
  return (
    <div className="modal-overlay acn-fin-sobre-centros" onClick={e => { if (e.target === e.currentTarget) fechar(); }}>
      {/* 1080, não 560: a lista de centros tem código, nome, hierarquia e ações
          na mesma linha, e em 560 tudo se amassava (28/09/2026). */}
      <div className="modal-box acn-modal-cadastro acn-fin-centros" role="dialog" aria-label="Gerenciar Centros de Custo">
        <div className="acn-modal-cab">
          <span className="modal-title"><Icone path={mdiTagOutline} size={16} /> Gerenciar Centros de Custo</span>
        </div>
        <div className="acn-modal-corpo">
          <CentrosCustoManager embutido currentUser={currentUser} />
        </div>
        <div className="acn-modal-rodape acn-sac-rodape">
          <Botao onClick={fechar}>Fechar</Botao>
        </div>
      </div>
    </div>
  );
}

// ─── Modal: compras de um centro de custo ─────────────────────────────────────
function ModalComprasCentro({ centro, compras, todasDespesas, onClose, currentUser, onAtualizar }: Livre) {
  const total = compras.reduce((s: number, p: Livre) => s + (Number(p.despesaAvulsa ? p.valor : p.valor_compra) || 0), 0);
  const [modalMedicao, setModalMedicao] = useState<Livre | null>(null); // contrato "Parcelado" selecionado
  const [modalEditar, setModalEditar] = useState<Livre | null>(null);   // lançamento sendo corrigido
  const [modalPedido, setModalPedido] = useState<Livre | null>(null);   // pedido de compra sendo corrigido
  // soma de medições por contrato — feito no cliente. Antes somava só as medições que estavam nesta lista, e a
  // lista respeita o filtro de mês: um contrato com parcelas pagas em outros meses aparecia com o "pago" menor
  // (e o aviso de "total abaixo do já pago" ao editar também). Agora soma TODAS as medições do contrato, em
  // qualquer mês (corrigido em 29/09/2026, junto com o "pagas x de N", que precisa da contagem certa).
  const pagoPorContrato: Record<string, number> = {};
  const medicoesPorContrato: Record<string, number> = {};   // quantas parcelas já foram lançadas (29/09/2026)
  (todasDespesas || compras.filter((p: Livre) => p.despesaAvulsa)).forEach((p: Livre) => {
    if (p.despesa_pai_id) {
      pagoPorContrato[p.despesa_pai_id] = (pagoPorContrato[p.despesa_pai_id] || 0) + (Number(p.valor) || 0);
      medicoesPorContrato[p.despesa_pai_id] = (medicoesPorContrato[p.despesa_pai_id] || 0) + 1;
    }
  });
  return (
    <div className="modal-overlay acn-fin-sobre-compras" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      {/* 1180, não 700: são 8 colunas e em 700 a tabela rolava na horizontal
          (28/09/2026). */}
      <div className="modal-box acn-modal-cadastro acn-fin-compras" role="dialog" aria-label="Compras do centro de custo">
        <div className="acn-modal-cab">
          <div>
            <span className="modal-title"><Icone path={mdiCartOutline} size={16} /> Compras — {centro.nome || centro}</span>
            <div className="acn-ajuda">{compras.length} lançamento(s) · Total: {fmtR(total)}</div>
          </div>
        </div>
        <div className="acn-modal-corpo">
          {compras.length === 0 ? (
            <div className="acn-empty">Nenhuma compra neste centro de custo.</div>
          ) : (
            <div className="acn-rolagem">
              <table className="acn-tabela acn-compacta">
                <thead>
                  <tr>
                    {['Nº Pedido', 'Descrição', 'Fornecedor', 'Status', 'Ordem de Compra', 'Valor', 'Data', 'Ações'].map(h => (
                      <th key={h} className={h === 'Valor' ? 'acn-dir' : undefined}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {compras.map((p: Livre) => p.despesaAvulsa ? (
                    <tr key={p.id}>
                      <td className="acn-forte">—</td>
                      {/* A DESCRIÇÃO NÃO PODE ESTICAR A LINHA (28/09/2026)
                          Uma despesa com texto longo quebrava uma palavra por
                          linha, a linha ficava mais alta que o modal inteiro e o
                          cabeçalho parecia travado no topo. Agora mostra duas
                          linhas e o resto vem no rótulo, passando o mouse. */}
                      <td title={[p.despesa_pai_id ? 'Medição —' : '', p.descricao || 'Despesa avulsa'].filter(Boolean).join(' ')}>
                        <div className="acn-fin-2linhas">
                          {p.despesa_pai_id ? <span className="acn-fraco">↳ medição — </span> : null}
                          {p.descricao || 'Despesa avulsa'}
                        </div>
                      </td>
                      <td className="acn-fraco">{p.criado_por_nome || '—'}</td>
                      <td>
                        {p.parcelado ? (
                          (() => {
                            const totalNeg = Number(p.valor_total_negociado) || 0;
                            const pago = pagoPorContrato[p.id] || 0;
                            const pct = totalNeg > 0 ? Math.min(100, Math.round(pago / totalNeg * 100)) : 0;
                            const estouro = pago > totalNeg;
                            return (
                              <div className="acn-fin-contrato">
                                <div className={estouro ? 'acn-txt-erro' : 'acn-txt-ok'}>
                                  Pago {fmtR(pago)} de {fmtR(totalNeg)} ({pct}%)
                                </div>
                                <div className="acn-fin-progresso"><i className={estouro ? 'estouro' : ''} style={{ width: `${pct}%` }} /></div>
                                {/* "pagas x de N" — só quando o número de parcelas foi combinado (29/09/2026) */}
                                {(Number(p.num_parcelas) > 0 || medicoesPorContrato[p.id] > 0) && (
                                  <div className={Number(p.num_parcelas) > 0 && medicoesPorContrato[p.id] > Number(p.num_parcelas) ? 'acn-txt-erro' : 'acn-fraco'}>
                                    {Number(p.num_parcelas) > 0
                                      ? `${medicoesPorContrato[p.id] || 0} de ${p.num_parcelas} parcelas`
                                      : `${medicoesPorContrato[p.id]} medição(ões)`}
                                  </div>
                                )}
                              </div>
                            );
                          })()
                        ) : p.despesa_pai_id ? (
                          <Selo familia="neutro" ponto={false}>Medição</Selo>
                        ) : p.titulo_id ? (
                          // P3b das contas a pagar (11/12/2026): a despesa nasceu da baixa de uma conta a pagar; corrige-se pela conta (estorno), não aqui
                          <Selo familia="neutro" ponto={false} title="Nasceu da baixa de uma conta a pagar (Financeiro › Contas a pagar)">Conta paga</Selo>
                        ) : (
                          <Selo familia="atencao" ponto={false}>Despesa avulsa</Selo>
                        )}
                      </td>
                      <td className="acn-fraco">—</td>
                      <td className="acn-dir acn-nowrap acn-num">
                        {p.parcelado ? '—' : fmtR(Number(p.valor) || 0)}
                      </td>
                      <td className="acn-nowrap">{fmtDt(p.data)}</td>
                      <td>
                        <div className="acn-acoes-linha">
                          {p.parcelado && (
                            <Botao pequeno variante="primario" onClick={() => setModalMedicao(p)}>+ Medição</Botao>
                          )}
                          {/* corrigir valor, descrição, data ou centro errado —
                              só Admin e gerente, e tudo vai para a auditoria */}
                          {podeEditarLancamento(currentUser) && !p.titulo_id && (
                            <Botao pequeno icone={mdiPencilOutline} onClick={() => setModalEditar(p)} title="Editar ou excluir este lançamento">Editar</Botao>
                          )}
                          {p.titulo_id && <span className="acn-fraco" title="Para corrigir, estorne a baixa da conta em Contas a pagar">pela conta a pagar</span>}
                        </div>
                      </td>
                    </tr>
                  ) : (
                    <tr key={p.id}>
                      <td className="acn-forte">{p.numero_pedido || '—'}</td>
                      <td title={nomeDoPedido(p)}>
                        <div className="acn-fin-2linhas">{nomeDoPedido(p) || '—'}</div>
                      </td>
                      <td className="acn-fraco">{p.fornecedor || '—'}</td>
                      <td><Selo familia={FAMILIA_COMPRA[p.status_compra] || 'neutro'} ponto={false}>{p.status_compra || '—'}</Selo></td>
                      <td>
                        {p.numero_oc ? (
                          <div className="acn-fin-oc">
                            <span className="acn-forte">✓ {p.numero_oc}</span>
                            <Botao pequeno variante="discreto" icone={mdiPrinterOutline} onClick={() => imprimirOrdemCompra(p as PedidoCompra)} title="Imprimir Ordem de Compra" aria-label="Imprimir Ordem de Compra" />
                          </div>
                        ) : (
                          <span className="acn-fraco">— aguardando aprovação</span>
                        )}
                      </td>
                      <td className="acn-dir acn-nowrap acn-num">
                        {p.valor_compra ? fmtR(Number(p.valor_compra)) : '—'}
                      </td>
                      <td className="acn-nowrap">{fmtDt(p.data_criacao)}</td>
                      {/* O pedido de compra também precisa de ação: é nele que
                          aparece o erro de centro errado ou valor diferente do
                          pago, e até 28/09/2026 esta célula ficava vazia. */}
                      <td>
                        {podeEditarLancamento(currentUser) && (
                          <div className="acn-acoes-linha">
                            <Botao pequeno icone={mdiPencilOutline} onClick={() => setModalPedido(p)} title="Corrigir centro, valor, descrição ou data">Editar</Botao>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
                {/* TOTAL LEGÍVEL (28/09/2026) — o valor só aparecia ao passar o mouse (texto escuro sobre faixa escura).
                    Etapa 12e9: a linha de total é a do guia (`acn-linha-total`), clara nos dois modos. */}
                <tfoot>
                  <tr className="acn-linha-total">
                    <td colSpan={5} className="acn-dir">TOTAL</td>
                    <td className="acn-dir acn-nowrap acn-num">{fmtR(total)}</td>
                    <td />
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
        <div className="acn-modal-rodape acn-sac-rodape">
          <Botao onClick={onClose}>Fechar</Botao>
        </div>
      </div>
      {modalMedicao && (
        <ModalLancarMedicao contrato={modalMedicao} currentUser={currentUser}
          onClose={() => setModalMedicao(null)}
          onSaved={() => { setModalMedicao(null); onAtualizar?.(); onClose(); }} />
      )}
      {modalEditar && (
        <ModalEditarLancamento lancamento={modalEditar} currentUser={currentUser}
          jaPago={pagoPorContrato[modalEditar.id] || 0} medicoes={medicoesPorContrato[modalEditar.id] || 0}
          onClose={() => setModalEditar(null)}
          // fecha a lista junto: o valor ou o centro podem ter mudado, e a
          // lista aberta mostraria número velho até alguém reabrir
          onSalvo={() => { setModalEditar(null); onAtualizar?.(); onClose(); }} />
      )}
      {modalPedido && (
        <ModalEditarPedidoCompra pedido={modalPedido} currentUser={currentUser}
          onClose={() => setModalPedido(null)}
          onSalvo={() => { setModalPedido(null); onAtualizar?.(); onClose(); }} />
      )}
    </div>
  );
}

// ─── Faturamento de Compras (Fase 3 — Conferência Técnica) ───────────────────
// Etapa 12e9: cada situação é um `Selo` do guia (o emoji decorativo de antes saiu; o texto é o mesmo)
const STATUS_FAT_LABEL: Record<string, { label: string; familia: Familia }> = {
  aguardando_recebimento: { label: 'Aguardando recebimento', familia: 'neutro' },
  liberado:                { label: 'Liberado p/ pagamento',  familia: 'info' },
  pago:                    { label: 'Pago',                   familia: 'ok' },
};

// P4 das contas a pagar (11/12/2026, decisão do Matheus: "vira consulta"): o botão "Pago" desta lista saiu. Compra se paga pelos títulos que nascem das notas de entrada
// (Contas a pagar), e a linha passa a "Pago" sozinha quando todos os títulos das notas ligadas ao pedido são pagos (`pago_por_titulos_em`). As linhas pagas antes à mão ficam como estão.
function LinhaFaturamento({ f, currentUser, naoLido, marcarLidoLocal }: Livre) {
  const marcarComoLido = useMarkAsRead('pcp_pedidos_faturamento', f.id, currentUser);
  // Não há tela de detalhe pra este registro, então "visto" aqui significa "o usuário clicou na linha".
  const marcarVisto = () => { if (naoLido) { marcarComoLido(); marcarLidoLocal?.(f.id); } };
  const st = STATUS_FAT_LABEL[f.status_faturamento] || STATUS_FAT_LABEL.aguardando_recebimento;

  return (
    <tr onClick={marcarVisto} className={naoLido ? 'acn-linha-nova' : undefined}>
      <td className="acn-nowrap acn-forte">{f.numero_oc || '—'}</td>
      <td className="acn-nowrap">{f.numero_pedido || '—'}</td>
      <td className="acn-fraco">{f.fornecedor || '—'}</td>
      <td className="acn-fraco">{f.centro_custo || '—'}</td>
      <td className="acn-dir acn-nowrap acn-num">{fmtR(f.valor)}</td>
      <td><Selo familia={st.familia} ponto={false}>{st.label}</Selo></td>
      <td className="acn-fin-acao" data-faturamento-situacao={f.status_faturamento}>
        {!f.recebimento_confirmado ? (
          <span className="acn-fraco">—</span>
        ) : f.status_faturamento === 'pago' && f.pago_por_titulos_em ? (
          <span className="acn-txt-ok">Pago pelos títulos em {fmtDt(f.pago_por_titulos_em)}</span>
        ) : f.status_faturamento === 'pago' ? (
          <span className="acn-txt-ok">
            NF {f.nf_fornecedor_numero} · pago em {fmtDt(f.data_pagamento)}
            {f.nf_fornecedor_url && <> · <LinkDeArquivo nome={`NF ${f.nf_fornecedor_numero || ''}`} valor={f.nf_fornecedor_url}>ver</LinkDeArquivo></>}
          </span>
        ) : (
          <span className="acn-fraco">Pague pelos títulos das notas nas Contas a pagar</span>
        )}
      </td>
    </tr>
  );
}

function SecaoFaturamentoCompras({ faturamentos, currentUser, aoAbrirContas }: Livre) {
  const [filtro, setFiltro] = useState('');
  const { naoLidoSet, marcarLidoLocal } = useUnreadMap('pcp_pedidos_faturamento', faturamentos.map((f: Livre) => f.id), currentUser);
  const filtrados = filtro ? faturamentos.filter((f: Livre) => f.status_faturamento === filtro) : faturamentos;

  return (
    <div className="sec-card" data-faturamento-compras="consulta">
      <Faixa tom="info" acao={aoAbrirContas ? <Botao pequeno onClick={aoAbrirContas}>Abrir as Contas a pagar</Botao> : undefined}>
        Esta lista ficou só para consulta: a compra se paga pelos títulos das notas de entrada, nas Contas a pagar, e passa a "Pago" sozinha quando todos os títulos das notas ligadas ao pedido são pagos.
      </Faixa>
      <div className="sec-hdr no-collapse">
        <span className="acn-cab-titulo"><Icone path={mdiFileDocumentOutline} size={16} /> Faturamento de Compras — NF do Fornecedor</span>
        <select className="acn-input acn-select-mini" value={filtro} onChange={e => setFiltro(e.target.value)} aria-label="Situação do faturamento">
          <option value="">Todos os status</option>
          <option value="aguardando_recebimento">Aguardando recebimento</option>
          <option value="liberado">Liberado p/ pagamento</option>
          <option value="pago">Pago</option>
        </select>
      </div>
      {filtrados.length === 0 ? (
        <div className="acn-empty">Nenhum registro de faturamento.</div>
      ) : (
        <div className="acn-rolagem">
          <table className="acn-tabela acn-compacta">
            <thead>
              <tr>
                {['OC', 'Nº Pedido', 'Fornecedor', 'Centro de Custo', 'Valor', 'Status', 'Ação'].map(h => (
                  <th key={h} className={h === 'Valor' ? 'acn-dir' : undefined}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtrados.map((f: Livre) => <LinhaFaturamento key={f.id} f={f} currentUser={currentUser}
                naoLido={naoLidoSet.has(String(f.id))} marcarLidoLocal={marcarLidoLocal} />)}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── Componente principal ─────────────────────────────────────────────────────
export default function FinanceiroTab({ currentUser }: { currentUser: UsuarioLogado }) {
  const [centros,  setCentros]  = useState<Livre[]>([]);
  const [compras,  setCompras]  = useState<Livre[]>([]);
  const [despesas, setDespesas] = useState<Livre[]>([]);
  const [faturamentos, setFaturamentos] = useState<Livre[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [modalCentros, setModalCentros] = useState(false);
  const [modalCompras, setModalCompras] = useState<Livre | null>(null);
  // 26/11/2026 (Fase 4 do plano de endereços): a aba tem endereço (#/financeiro/pendencias…); Centros de custo é a padrão e fica sem nome na barra
  const [abaFin, setAbaFin] = useAbaNoEndereco({ tela: 'financeiro', permitida: a => (a === 'conciliacao' ? podeVerSaldos(currentUser) : (a !== 'contas_a_pagar' && a !== 'contas_a_receber' && a !== 'fluxo_de_caixa' && a !== 'por_empresa') || podeVerContasAPagar(currentUser)),inicial: () => registroDaTelaNoEndereco(enderecoAtual(), 'financeiro')?.tipo === 'tarefa' ? 'kanban' : null });
  // Fase 6 (26/11/2026): a tarefa do Financeiro (`#/financeiro/tarefa/<código>`) mora na aba Tarefas: com a tela já aberta, um endereço de tarefa (Voltar, Avançar, link ou aviso) troca para essa aba, que lê o endereço e abre a tarefa.
  useEffect(() => {
    const sincronizar = () => { if (registroDaTelaNoEndereco(enderecoAtual(), 'financeiro')?.tipo === 'tarefa') setAbaFin('kanban'); };
    sincronizar();
    return aoMudarEndereco(sincronizar, { internas: true });
  }, []);
  const [painelCentro, setPainelCentro] = useState<string | null>(null); // Etapa 15b: id do centro com o painel aberto
  const [semCentroAberto, setSemCentroAberto] = useState(false);            // Etapa 15c: tela "Compras sem centro"
  const [modalFechamento, setModalFechamento] = useState(false);            // Etapa 15e-2: janela "Fechamento do mês"
  const [fechamentos, setFechamentos] = useState<Fechamento[]>([]);                // Etapa 15e-2: para a faixa "mês fechado" (a trava de verdade é conferida no banco, ao gravar)
  const [erroCarga, setErroCarga] = useState('');                           // Etapa 7.46: mensagem da leitura que falhou ('' = a última deu certo)
  const [carregouUmaVez, setCarregouUmaVez] = useState(false);              // Etapa 7.46: já houve uma leitura boa? (sem ela, não se mostram zeros no lugar dos números)

  // Filtros
  const now = new Date();
  // os três filtros da aba Centros de custo moram no endereço (`#/financeiro?mes=10&ano=2026&etapa=Comprado`); o mês e o ano de agora são o padrão e não aparecem; "Todos" (vazio na tela) vira `todos`
  const [mesNoEndereco, setMesNoEndereco] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'centros', chave: 'mes', padrao: String(now.getMonth() + 1).padStart(2, '0'), validar: v => v === 'todos' || /^(0[1-9]|1[0-2])$/.test(v) });
  const [anoNoEndereco, setAnoNoEndereco] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'centros', chave: 'ano', padrao: String(now.getFullYear()), validar: v => v === 'todos' || /^\d{4}$/.test(v) });
  const [filtroStatus, setFiltroStatus] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'centros', chave: 'etapa', padrao: '', validar: v => ETAPAS_COMPRA.includes(v) });
  const filtroMes = mesNoEndereco === 'todos' ? '' : mesNoEndereco;
  const filtroAno = anoNoEndereco === 'todos' ? '' : anoNoEndereco;
  const setFiltroMes = (v: string) => setMesNoEndereco(v === '' ? 'todos' : v);
  const setFiltroAno = (v: string) => setAnoNoEndereco(v === '' ? 'todos' : v);

  const isAdmin = ['Admin', 'Gerente', 'Compras'].includes(currentUser?.perfil);

  const carregar = useCallback(async () => {
    setLoading(true);
    // Etapa 7.46 (05/10/2026): a leitura que falhava era tratada como "não tem nada" — a tela zerava os
    // quatro números e dizia "Nenhuma compra encontrada no período". Agora, se QUALQUER das quatro falhar,
    // a tela mantém o que já tinha, avisa e oferece "Tentar de novo" (meia leitura daria um total errado).
    let leituras: Livre[] = [];
    try {
      leituras = await Promise.all([
        supabase.from('centros_custo').select('*').order('codigo'),
        supabase.from('pcp_pedidos_compra').select('*').order('data_criacao', { ascending: false }),
        supabase.from('pcp_pedidos_faturamento').select('*').order('criado_em', { ascending: false }),
        supabase.from('centro_custo_despesas').select('*').order('data', { ascending: false }),
      ]);
    // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
    } catch (e: any) { leituras = [{ error: { message: e?.message || 'sem conexão' } }]; }
    const falha = leituras.find((r) => r?.error);
    if (falha) {
      setErroCarga(falha.error.message || 'erro desconhecido');
      setLoading(false);
      return;
    }
    const [{ data: cData }, { data: pData }, { data: fData }, { data: dData }] = leituras;
    setErroCarga('');
    setCarregouUmaVez(true);
    setCentros(cData || []);
    const comValor = await anexarValoresDosPedidos(pData || [], true);   // V3b: o valor da compra mora em `pcp_pedidos_compra_valores`
    if (comValor.erro) { setErroCarga('Não foi possível ler os valores das compras: ' + comValor.erro); setLoading(false); return; }
    // V4b (26/11/2026): idem o valor de cada pagamento (`pcp_pedidos_faturamento_valores`)
    const fatComValor = await anexarValoresDoFaturamento<Livre>(fData || [], true);
    if (fatComValor.erro) { setErroCarga('Não foi possível ler os valores dos pagamentos: ' + fatComValor.erro); setLoading(false); return; }
    setCompras(comValor.pedidos);
    setFaturamentos(fatComValor.faturamentos);
    setDespesas(dData || []);
    setLoading(false);
    // Etapa 15e-2: a faixa "mês fechado" — se a leitura falhar, só não mostra a faixa (a trava é conferida no banco ao gravar)
    lerFechamentos().then(setFechamentos).catch(() => setFechamentos([]));
    // Etapa 15b (05/10/2026): centro com responsável e orçamento no mês, a partir de 80% / 100% → menção, uma vez por faixa e mês.
    // Só avisa. Falha aqui não pode atrapalhar a tela: o aviso tenta de novo na próxima vez que o Financeiro abrir.
    try {
      const hoje = new Date();
      if ((cData || []).some((c: Livre) => c.ativo && c.responsavel_email)) {
        const orcLinhas = await carregarOrcamentoDoAno(hoje.getFullYear());
        // 26/11/2026: o aviso lia `pData`/`fData` (sem o dinheiro, que saiu das colunas antigas na V3d) e subestimava o consumo do orçamento; lê as listas com os valores recolocados
        const contas = await lerContasAPagarDosCentros();   // P3b: a conta a pagar em aberto é comprometido do centro
        const itens = normalizarMovimentos({ compras: comValor.pedidos, faturamentos: fatComValor.faturamentos, despesas: dData || [], contas });
        await avaliarAlertasDeConsumo({ centros: cData || [], itens, orcLinhas, ano: hoje.getFullYear(), mes: hoje.getMonth() + 1 });
      }
    } catch (e) { console.warn('Aviso de consumo do orçamento não avaliado:', e); }
  }, []);

  // a menção "orçamento do centro" abre o painel do centro (a caixa de menções guarda o destino no global e dispara este evento)
  useEffect(() => {
    const abrir = (d: Livre) => { if (d?.contexto === 'centro_custo' && d?.contextoId) setPainelCentro(String(d.contextoId)); };
    abrir(window.__acnDeepLink);
    const ouvir = (e: Livre) => abrir(e?.detail);
    window.addEventListener('acn:abrir-registro', ouvir);
    return () => window.removeEventListener('acn:abrir-registro', ouvir);
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  // Filtra compras pelo período + status
  const comprasFiltradas = compras.filter(p => {
    const dt = p.data_criacao ? new Date(p.data_criacao) : null;
    const okMes = !filtroMes || !dt || String(dt.getMonth() + 1).padStart(2, '0') === filtroMes;
    const okAno = !filtroAno || !dt || String(dt.getFullYear()) === filtroAno;
    const okStatus = !filtroStatus || p.status_compra === filtroStatus;
    return okMes && okAno && okStatus;
  });

  // Despesas avulsas do mesmo período: pela COMPETÊNCIA (o mês a que a despesa pertence — Etapa 15d, 05/10/2026); sem competência (as de antes), pela data
  const despesasFiltradas = despesas.filter(d => {
    const ref = d.competencia || d.data;
    const dt = ref ? new Date(String(ref).slice(0, 10) + 'T12:00:00') : null;
    const okMes = !filtroMes || !dt || String(dt.getMonth() + 1).padStart(2, '0') === filtroMes;
    const okAno = !filtroAno || !dt || String(dt.getFullYear()) === filtroAno;
    return okMes && okAno;
  });

  // Agrupa por centro de custo — prioriza a FK real (centro_custo_id, com
  // cadeia hierárquica no rótulo) sobre o texto livre legado. Soma tanto
  // pedidos de compra quanto despesas avulsas, e propaga cada valor também
  // para todos os ANCESTRAIS do centro (um pedido/despesa de um centro
  // filho conta também no total do pai, do avô, etc — até a raiz).
  const centrosPorId = Object.fromEntries(centros.map((c: Livre) => [c.id, c]));
  const ancestraisEDe = (centroId: string) => {
    const cadeia: Livre[] = [];
    let atual = centrosPorId[centroId];
    let guarda = 0;
    while (atual && guarda++ < 10) { cadeia.push(atual); atual = atual.parent_id ? centrosPorId[atual.parent_id] : null; }
    return cadeia;
  };
  const porCentro: Record<string, { nome: string; total: number; count: number; compras: Livre[]; centroId?: string }> = {};
  const addAoCentro = (centro: Livre, valor: number, item: Livre) => {
    const key = labelHierarquico(centro, centros) + ' — ' + centro.nome;
    if (!porCentro[key]) porCentro[key] = { nome: key, total: 0, count: 0, compras: [], centroId: centro.id };
    porCentro[key].total += valor;
    porCentro[key].count++;
    porCentro[key].compras.push(item);
  };
  for (const p of comprasFiltradas) {
    if (p.centro_custo_id && centrosPorId[p.centro_custo_id]) {
      ancestraisEDe(p.centro_custo_id).forEach(c => addAoCentro(c, Number(p.valor_compra) || 0, p));
    } else {
      const key = p.centro_custo || '(Sem Centro)';
      if (!porCentro[key]) porCentro[key] = { nome: key, total: 0, count: 0, compras: [] };
      porCentro[key].total += Number(p.valor_compra) || 0;
      porCentro[key].count++;
      porCentro[key].compras.push(p);
    }
  }
  for (const d of despesasFiltradas) {
    if (centrosPorId[d.centro_custo_id]) {
      ancestraisEDe(d.centro_custo_id).forEach(c => addAoCentro(c, Number(d.valor) || 0, { ...d, despesaAvulsa: true }));
    }
  }
  const listacentros = Object.entries(porCentro)
    .map(([k, v]) => ({ key: k, ...v }))
    .sort((a, b) => b.total - a.total);

  // KPIs — total gasto soma compras + despesas avulsas do período
  const totalGastoCompras  = comprasFiltradas.reduce((s, p) => s + (Number(p.valor_compra) || 0), 0);
  const totalGastoDespesas = despesasFiltradas.reduce((s, d) => s + (Number(d.valor) || 0), 0);
  const totalGasto    = totalGastoCompras + totalGastoDespesas;
  // 'Recebido' é o nome da última etapa da compra desde 22/09/2026 (era
  // 'Concluído'). Este contador tinha ficado com o nome antigo e por isso
  // mostrava zero enquanto havia compras recebidas (corrigido em 24/09/2026).
  // O rótulo na tela também passou a dizer "Recebidas" (29/09/2026): "Concluídas"
  // era o mesmo conceito com o nome antigo, e ainda se confundia com o
  // "Concluído" das tarefas do Kanban desta mesma aba, que é outra coisa.
  const totalRecebidas = comprasFiltradas.filter(p => p.status_compra === 'Recebido').length;
  const totalPendentes  = comprasFiltradas.filter(p => p.status_compra === 'Pendente').length;
  // Etapa 15c (05/10/2026): "sem centro" passa a ser o que a tela de correção lista — compra SEM VÍNCULO com centro (centro_custo_id), em qualquer período,
  // sem as descartadas. Antes contava o texto vazio, dentro do período, e misturava compras que têm centro com compras que não têm.
  const totalSemCentro  = compras.filter(p => !p.centro_custo_id && p.status_compra !== 'Descartada').length;

  // Barras do gráfico: o comprimento é o total do centro em relação ao maior (Etapa 12e9: todas na cor da marca;
  // as 8 cores de antes só diferenciavam uma barra da outra, e o nome do centro já faz isso)
  const maxBarVal = listacentros.length > 0 ? Math.max(...listacentros.map(c => c.total)) : 1;

  const anos = Array.from({ length: 5 }, (_, i) => String(now.getFullYear() - i));

  if (abaFin === 'pendencias') {
    return (
      <div className="acn-fin">
        <AbasFinanceiro aba={abaFin} setAba={setAbaFin} currentUser={currentUser} />
        <PendenciasDoFinanceiro currentUser={currentUser} />
      </div>
    );
  }

  if (abaFin === 'contas_a_pagar') {
    return (
      <div className="acn-fin">
        <AbasFinanceiro aba={abaFin} setAba={setAbaFin} currentUser={currentUser} />
        <TelaSobDemanda><ContasAPagarTela currentUser={currentUser} /></TelaSobDemanda>
      </div>
    );
  }

  if (abaFin === 'por_empresa') {
    return (
      <div className="acn-fin">
        <AbasFinanceiro aba={abaFin} setAba={setAbaFin} currentUser={currentUser} />
        <TelaSobDemanda><VisaoPorEmpresaTela currentUser={currentUser} /></TelaSobDemanda>
      </div>
    );
  }

  if (abaFin === 'fluxo_de_caixa') {
    return (
      <div className="acn-fin">
        <AbasFinanceiro aba={abaFin} setAba={setAbaFin} currentUser={currentUser} />
        <TelaSobDemanda><FluxoDeCaixaTela currentUser={currentUser} /></TelaSobDemanda>
      </div>
    );
  }
  if (abaFin === 'contas_a_receber') {
    return (
      <div className="acn-fin">
        <AbasFinanceiro aba={abaFin} setAba={setAbaFin} currentUser={currentUser} />
        <TelaSobDemanda><ContasAReceberTela currentUser={currentUser} /></TelaSobDemanda>
      </div>
    );
  }

  if (abaFin === 'pagamentos') {
    return (
      <div className="acn-fin">
        <AbasFinanceiro aba={abaFin} setAba={setAbaFin} currentUser={currentUser} />
        <PagamentosTerceirosTab currentUser={currentUser} />
      </div>
    );
  }

  if (abaFin === 'entrada') {
    return (
      <div className="acn-fin">
        <AbasFinanceiro aba={abaFin} setAba={setAbaFin} currentUser={currentUser} />
        <TelaSobDemanda><FiscalEntradaTela currentUser={currentUser} /></TelaSobDemanda>
      </div>
    );
  }

  if (abaFin === 'cartoes') {
    return (
      <div className="acn-fin">
        <AbasFinanceiro aba={abaFin} setAba={setAbaFin} currentUser={currentUser} />
        <TelaSobDemanda><CartoesTela currentUser={currentUser} /></TelaSobDemanda>
      </div>
    );
  }

  if (abaFin === 'mercado_livre') {
    return (
      <div className="acn-fin">
        <AbasFinanceiro aba={abaFin} setAba={setAbaFin} currentUser={currentUser} />
        <TelaSobDemanda><MercadoLivreTela currentUser={currentUser} tela="financeiro" /></TelaSobDemanda>
      </div>
    );
  }

  if (abaFin === 'veiculos') {
    return (
      <div className="acn-fin">
        <AbasFinanceiro aba={abaFin} setAba={setAbaFin} currentUser={currentUser} />
        <TelaSobDemanda><FiscalVeiculosTela currentUser={currentUser} tela="financeiro" /></TelaSobDemanda>
      </div>
    );
  }

  if (abaFin === 'conciliacao') {
    return (
      <div className="acn-fin">
        <AbasFinanceiro aba={abaFin} setAba={setAbaFin} currentUser={currentUser} />
        <ConciliacaoBancaria currentUser={currentUser} />
      </div>
    );
  }

  if (abaFin === 'kanban') {
    return (
      <div className="acn-fin">
        <AbasFinanceiro aba={abaFin} setAba={setAbaFin} currentUser={currentUser} />
        <FinanceiroKanban currentUser={currentUser} />
      </div>
    );
  }

  if (abaFin === 'demandas') {
    return (
      <div className="acn-fin">
        <AbasFinanceiro aba={abaFin} setAba={setAbaFin} currentUser={currentUser} />
        <Faixa tom="info" acao={<Botao pequeno onClick={() => setAbaFin('pagamentos')}>Abrir Pagamentos de terceiros</Botao>}>
          O pedido de pagamento de serviço de terceiro não nasce mais aqui: ele chega como cartão na aba Pagamentos de terceiros, com a nota fiscal anexada.
        </Faixa>
        <DemandaAvulsaPanel currentUser={currentUser} setor="Financeiro" />
      </div>
    );
  }

  if (abaFin === 'custoop') {
    return (
      <div className="acn-fin">
        <AbasFinanceiro aba={abaFin} setAba={setAbaFin} currentUser={currentUser} />
        <CustoPorOp currentUser={currentUser} />
      </div>
    );
  }

  // Etapa 15e (05/10/2026): a tabela "Consolidado por Centro" como está na tela (com o total) numa planilha
  const exportarConsolidado = async () => {
    try {
      await baixarPlanilha(`Consolidado_por_centro_${filtroAno || 'todos'}${filtroMes ? '-' + filtroMes : ''}`, [{
        nome: 'Consolidado por centro',
        colunas: [{ rotulo: 'Centro de Custo', largura: 48 }, { rotulo: 'Qtd. Compras', formato: 'inteiro' }, { rotulo: 'Total Gasto', formato: 'moeda' }, { rotulo: 'Recebidas', formato: 'inteiro' }, { rotulo: 'Pendentes', formato: 'inteiro' }],
        linhas: [
          ...listacentros.map(c => [c.nome, c.count, c.total, c.compras.filter((p) => p.status_compra === 'Recebido').length, c.compras.filter((p) => p.status_compra === 'Pendente').length]),
          ['TOTAL GERAL', comprasFiltradas.length + despesasFiltradas.length, totalGasto, null, null],
        ],
      }]);
    // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
    } catch (e: any) { alert('Não foi possível gerar a planilha: ' + (e?.message || e)); }
  };

  const kpis = [
    { label: 'Total Gasto', value: fmtR(totalGasto), sub: 'no período filtrado', tom: 'ok' },
    { label: 'Centros Ativos', value: String(centros.filter(c => c.ativo).length), sub: 'centros de custo', tom: 'info' },
    { label: 'Recebidas', value: String(totalRecebidas), sub: 'compras recebidas', tom: 'ok' },
    { label: 'Pendentes', value: String(totalPendentes), sub: 'aguardando', tom: 'atencao' },
    { label: 'Sem Centro', value: String(totalSemCentro), sub: 'sem centro vinculado — clique para corrigir', tom: 'erro', onClick: () => setSemCentroAberto(true) },
  ];

  return (
    <div className="acn-fin">
      <AbasFinanceiro aba={abaFin} setAba={setAbaFin} currentUser={currentUser} />

      {/* Header */}
      <div className="sec-card">
        <div className="sec-hdr no-collapse">
          <div>
            <span className="acn-cab-titulo"><Icone path={mdiCashMultiple} size={16} /> Financeiro — Centro de Custos</span>
            <div className="acn-ajuda">Controle de despesas de compras por centro de custo</div>
          </div>
          <div className="acn-cab-filtros">
            {isAdmin && (
              <Botao pequeno variante="primario" icone={mdiTagOutline} onClick={() => setModalCentros(true)}>Gerenciar Centros</Botao>
            )}
            <Botao pequeno icone={mdiLockOutline} onClick={() => setModalFechamento(true)} title="Fechar o mês (trava despesas e a correção de compras) ou ver o que já foi fechado">Fechamento do mês</Botao>
            <Botao pequeno icone={mdiRefresh} onClick={carregar} title="Atualizar" aria-label="Atualizar" />
          </div>
        </div>
      </div>

      {/* Etapa 15e-2: o mês que o filtro mostra está fechado? */}
      {(() => {
        const f = filtroMes && filtroAno ? fechamentoVigente(fechamentos, { ano: Number(filtroAno), mes: Number(filtroMes) }) : null;
        return f ? (
          <div className="acn-fin-espaco">
            <Faixa tom="info">{nomeDoMes({ ano: f.ano, mes: f.mes })} está <strong>fechado</strong>{f.fechado_por_nome ? ` (por ${f.fechado_por_nome}, em ${new Date(f.fechado_em).toLocaleDateString('pt-BR')})` : ''}: despesas avulsas, a correção das compras criadas nele, as contas a pagar e a receber do mês e as baixas com data dentro dele estão travadas. Só o Admin reabre (Fechamento do mês).</Faixa>
          </div>
        ) : null;
      })()}

      {/* Filtros */}
      <div className="sec-card">
        <div className="acn-filtros">
          <span className="acn-label">Filtrar por:</span>
          <select className="acn-input acn-select-mini" value={filtroMes} onChange={e => setFiltroMes(e.target.value)} aria-label="Mês">
            <option value="">Todos os meses</option>
            {['01','02','03','04','05','06','07','08','09','10','11','12'].map(m => (
              <option key={m} value={m}>{new Date(2000, Number(m)-1, 1).toLocaleString('pt-BR',{month:'long'})}</option>
            ))}
          </select>
          <select className="acn-input acn-select-mini" value={filtroAno} onChange={e => setFiltroAno(e.target.value)} aria-label="Ano">
            <option value="">Todos os anos</option>
            {anos.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
          <select className="acn-input acn-select-mini" value={filtroStatus} onChange={e => setFiltroStatus(e.target.value)} aria-label="Etapa da compra">
            <option value="">Todos os status</option>
            {/* lista vinda de ComprasFluxo em vez de copiada: era a cópia que
                ficava para trás quando uma etapa mudava de nome (24/09/2026) */}
            {ETAPAS_COMPRA.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          {/* Etapa 7.46: sem nenhuma leitura boa, "0 compra(s)" seria mentira */}
          {!(erroCarga && !carregouUmaVez) && (
            <span className="acn-ajuda acn-filtros-dir">
              {comprasFiltradas.length} compra(s) no período
            </span>
          )}
        </div>
      </div>

      {/* Etapa 7.46: a leitura falhou — avisa em vez de mostrar zeros */}
      {erroCarga && (
        <div className="acn-fin-espaco">
          <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>
            Não foi possível ler o Financeiro ({erroCarga}). Isso não quer dizer que não haja compras ou despesas.{carregouUmaVez ? ' Os números abaixo são os da última leitura que deu certo.' : ''}
          </Faixa>
        </div>
      )}

      {loading ? (
        <div className="acn-empty">Carregando...</div>
      ) : (erroCarga && !carregouUmaVez) ? null : (
        <>
          {/* KPI Cards */}
          <div className="acn-kpis">
            {kpis.map((k) => (
              <div key={k.label} className={'acn-kpi' + (k.onClick ? ' clicavel' : '')}
                {...(k.onClick ? { onClick: k.onClick, role: 'button', tabIndex: 0, 'aria-label': `${k.label}: ${k.value}. ${k.sub}`, onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); k.onClick(); } } } : {})}>
                <span className="rot"><i data-acn-familia={k.tom} />{k.label}</span>
                <span className="val acn-num">{k.value}</span>
                <span className="sub">{k.sub}</span>
              </div>
            ))}
          </div>

          {/* Gráfico de barras */}
          {listacentros.length > 0 && (
            <div className="sec-card">
              <div className="sec-hdr no-collapse">
                <span className="acn-cab-titulo"><Icone path={mdiChartBar} size={16} /> Despesas por Centro de Custo</span>
              </div>
              <div className="sec-body">
                <div className="acn-fin-barras">
                  {listacentros.slice(0, 10).map(c => (
                    <div key={c.key} className="acn-fin-barra">
                      <div className="acn-fin-barra-nome">{c.nome}</div>
                      <div className="acn-fin-barra-trilho">
                        <i className={c.total > 0 ? 'tem' : ''} style={{ width: `${maxBarVal > 0 ? (c.total / maxBarVal * 100) : 0}%` }} />
                      </div>
                      <div className="acn-fin-barra-valor acn-num">{fmtR(c.total)}</div>
                      <div className="acn-fin-barra-qtd">{c.count}pc</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tabela de centros */}
          <div className="sec-card">
            <div className="sec-hdr no-collapse">
              <span className="acn-cab-titulo"><Icone path={mdiFolderOutline} size={16} /> Consolidado por Centro de Custo</span>
              <div className="acn-cab-filtros">
                <span className="acn-ajuda">
                  Clique em um centro para ver o painel (orçado × realizado × comprometido); "Ver" abre as compras
                </span>
                <Botao pequeno icone={mdiFileExcelOutline} onClick={exportarConsolidado} disabled={listacentros.length === 0}>Exportar para Excel</Botao>
              </div>
            </div>

            {listacentros.length === 0 ? (
              <div className="acn-empty">Nenhuma compra encontrada no período.</div>
            ) : (
              <div className="acn-rolagem">
                <table className="acn-tabela acn-compacta">
                  <thead>
                    <tr>
                      {['Centro de Custo', 'Qtd. Compras', 'Total Gasto', 'Recebidas', 'Pendentes', 'Ver'].map(h => (
                        <th key={h} className={h === 'Total Gasto' ? 'acn-dir' : (h === 'Centro de Custo' ? undefined : 'acn-fin-c')}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {listacentros.map(c => {
                      const recebidas = c.compras.filter(p => p.status_compra === 'Recebido').length;
                      const pend  = c.compras.filter(p => p.status_compra === 'Pendente').length;
                      const semCC = c.key === '(Sem Centro)';
                      return (
                        <tr key={c.key} className="acn-fin-linha"
                          title={c.centroId ? 'Abrir o painel deste centro' : undefined}
                          onClick={() => (c.centroId ? setPainelCentro(c.centroId) : setModalCompras({ centro: { nome: c.nome }, compras: c.compras }))}>
                          <td>
                            <div className="acn-fin-centro">
                              {semCC && <span className="acn-txt-erro"><Icone path={mdiAlertOutline} size={16} /></span>}
                              <div>
                                <div className={semCC ? 'acn-txt-erro' : 'acn-cc-codigo'}>
                                  {c.nome}
                                </div>
                                {semCC && <div className="acn-fraco">Sem centro de custo alocado</div>}
                              </div>
                            </div>
                          </td>
                          <td className="acn-fin-c">{c.count}</td>
                          <td className="acn-dir acn-nowrap acn-num"><strong className="acn-forte">{fmtR(c.total)}</strong></td>
                          <td className="acn-fin-c">
                            {recebidas > 0 && <Selo familia="ok" ponto={false}>{recebidas}</Selo>}
                          </td>
                          <td className="acn-fin-c">
                            {pend > 0 && <Selo familia="atencao" ponto={false}>{pend}</Selo>}
                          </td>
                          <td className="acn-fin-c">
                            <Botao pequeno onClick={e => { e.stopPropagation(); setModalCompras({ centro: { nome: c.nome }, compras: c.compras }); }}>Ver</Botao>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="acn-linha-total">
                      <td>TOTAL GERAL</td>
                      <td className="acn-fin-c">{comprasFiltradas.length + despesasFiltradas.length}</td>
                      <td className="acn-dir acn-nowrap acn-num">{fmtR(totalGasto)}</td>
                      <td colSpan={3} />
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>

          <SecaoFaturamentoCompras faturamentos={faturamentos} currentUser={currentUser} aoAbrirContas={podeVerContasAPagar(currentUser) ? () => setAbaFin('contas_a_pagar') : undefined} />
        </>
      )}

      {/* Modais */}
      {modalCentros && (
        <ModalCentros
          currentUser={currentUser}
          onClose={() => setModalCentros(false)}
          onAtualizar={carregar}
        />
      )}

      {modalFechamento && <ModalFechamentoMes currentUser={currentUser} onClose={() => setModalFechamento(false)} onMudou={carregar} />}

      {semCentroAberto && <ModalComprasSemCentro currentUser={currentUser} onClose={() => setSemCentroAberto(false)} onGravou={carregar} />}

      {painelCentro && (
        <PainelCentroCusto centroId={painelCentro} centros={centros} currentUser={currentUser} onClose={() => setPainelCentro(null)}
          onVerLancamentos={(centro: Livre) => {
            const chave = labelHierarquico(centro, centros) + ' — ' + centro.nome;
            const linha = porCentro[chave];
            setPainelCentro(null);
            setModalCompras({ centro: { nome: chave }, compras: linha?.compras || [] });
          }} />
      )}

      {modalCompras && (
        <ModalComprasCentro
          centro={modalCompras.centro}
          compras={modalCompras.compras}
          todasDespesas={despesas}
          currentUser={currentUser}
          onAtualizar={carregar}
          onClose={() => setModalCompras(null)}
        />
      )}
    </div>
  );
}
