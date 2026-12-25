import React, { useMemo, useState, useEffect } from 'react';
import { anexarValoresDasOps } from './OpValores';
import { Botao } from './Interface';
import { JanelaVn } from './VisualNovoJanela';
import { CartaoVn, FaixaVn, LinhaVn, SeloVn } from './VisualNovo';
import './visual-novo-config.css';
import { mdiPackageVariantClosed, mdiSendOutline } from '@mdi/js';
import { STATUS_AGUARDANDO_LIBERACAO_COMERCIAL, fluxoLabel } from './FluxoEntrega';
import { loteTemEnvioEProducao, ehUnidadeDeEnvio, resumoDosFluxosDoLote, fluxoDaOp } from './FluxoMisto';
import { podeVerValores } from './utils/permissoes';
import { textosDasOps, legendaDasUnidades } from './TextosDaOp';
import type { ItemDemanda } from './DemandaItens';
import type { Opl } from './OpTipo';
import type { UsuarioLogado } from './UsuarioLogado';

// ─────────────────────────────────────────────────────────────────────────────
// RESUMO DO LOTE — pedido do usuário em 08/10/2026
// Lote de OPs (A1560.2608/01 … /15) é UMA venda de vários carros: em vez de abrir uma por uma, este cartão mostra o lote como uma coisa só — cliente, quantas unidades, em que etapa
// cada uma está, valor por veículo e do lote, os itens vendidos (e se são os mesmos em todas as unidades) e o que falta cadastrar. Abrir unidade por unidade continua existindo para quem
// precisa (Almoxarifado, Adaptação). As ações do lote inteiro (pedido de compra, liberar para o Fiscal) saem daqui também.
// ─────────────────────────────────────────────────────────────────────────────
const reais = (v: unknown) => (v == null || Number.isNaN(Number(v))) ? '—' : 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dia = (d: string) => !d ? '' : /^\d{4}-\d{2}-\d{2}$/.test(String(d)) ? String(d).split('-').reverse().join('/') : new Date(d).toLocaleDateString('pt-BR');
const vazio = (v: unknown) => v == null || String(v).trim() === '' || String(v).trim() === '—';

/** Assinatura dos itens vendidos de uma unidade: dois carros com a mesma assinatura têm exatamente os mesmos itens (nome, código e quantidade). */
export const assinaturaDeItens = (o: Opl): string => JSON.stringify(
  (Array.isArray(o?.itens_vendidos) ? o.itens_vendidos : [])
    .map((i: ItemDemanda) => [String(i.produto_codigo || i.item_id || '').trim(), String(i.nome || '').trim().toLowerCase(), Number(i.quantidade) || 0])
    .sort((a: unknown[], b: unknown[]) => `${a[0]}${a[1]}`.localeCompare(`${b[0]}${b[1]}`)));

/** Todas as unidades têm os mesmos itens vendidos? (usado também pelo Engenharia/PCP para tratar o lote como uma coisa só) */
export const lotePedidoIgual = (irmaos: Opl[]): boolean => {
  if (!irmaos?.length) return false;
  const a = assinaturaDeItens(irmaos[0]);
  return irmaos.every((o: Opl) => assinaturaDeItens(o) === a);
};

export default function ResumoLoteOpl({ base, irmaos: irmaosDaTela, onClose, onCompra, onLiberarFiscal, onAbrirUnidade, desde, currentUser }: {
  base: string; irmaos: Opl[]; currentUser: UsuarioLogado; onClose: () => void; onCompra?: () => void; onLiberarFiscal?: () => unknown; onAbrirUnidade?: (o: Opl) => void; desde?: string;
}) {
  // o valor da OP mora em `oples_valores` (V2b do "ver valores no banco", 24/11/2026): as listas das telas não o trazem, então o resumo o lê ao abrir
  const [irmaosComValor, setIrmaosComValor] = useState<Opl[] | null>(null);
  useEffect(() => {
    let vivo = true;
    anexarValoresDasOps(irmaosDaTela).then(r => { if (vivo && !r.erro) setIrmaosComValor(r.ops); });
    return () => { vivo = false; };
  }, [irmaosDaTela.map((o: Opl) => o.id).join(',')]);   // as telas passam uma lista nova a cada desenho: a chave são os ids
  const irmaos = irmaosComValor || irmaosDaTela;
  const dados = useMemo(() => {
    const n = irmaos.length;
    const porStatus: Record<string, number> = {};
    irmaos.forEach((o: Opl) => { const s = o.status_geral || '—'; porStatus[s] = (porStatus[s] || 0) + 1; });
    // 30/10/2026 (pedido do usuário, lote A1226.2610): o valor de cada unidade é o valor DAQUELA OP (é o que a janela da OP mostra; a Nova OP e a cópia gravam assim), então o lote vale a
    // soma das unidades e o valor por veículo é essa soma ÷ unidades, igual ao Dossiê do lote. Antes, valores iguais eram lidos como "o lote inteiro repetido": mostrava o valor de um
    // carro como total do lote e ainda o dividia pelas unidades. (A conta de comissão em OpLotes.ts ainda trata o lote antigo assim; não foi mexida.)
    const vals = irmaos.map((o: Opl) => o.valor_total).filter((v: unknown) => v != null).map(Number);
    const totalLote = vals.length ? vals.reduce((s: number, v: number) => s + v, 0) : null;
    const porVeiculo = totalLote != null ? totalLote / n : null;
    const grupos: Record<string, Opl[]> = {};
    irmaos.forEach((o: Opl) => { (grupos[assinaturaDeItens(o)] ||= []).push(o); });
    const gruposOrdenados = Object.values(grupos).sort((a, b) => b.length - a.length);
    const previsoes = irmaos.map((o: Opl) => o.data_prevista_entrega).filter(Boolean).sort();
    // fluxo misto (M2, 27/10/2026): a unidade de envio não tem chassi nem placa, então não entra na conta do que falta cadastrar
    const comVeiculo = loteTemEnvioEProducao(irmaos) ? irmaos.filter((o: Opl) => !ehUnidadeDeEnvio(o)) : irmaos;
    return {
      n, porStatus, totalLote, porVeiculo, gruposOrdenados,
      semChassi: comVeiculo.filter((o: Opl) => vazio(o.chassi)).length, semPlaca: comVeiculo.filter((o: Opl) => vazio(o.placa)).length, semModelo: comVeiculo.filter((o: Opl) => vazio(o.modelo)).length,
      prevMin: previsoes[0], prevMax: previsoes[previsoes.length - 1],
      prontasFiscal: irmaos.filter((o: Opl) => o.status_geral === STATUS_AGUARDANDO_LIBERACAO_COMERCIAL).length,
    };
  }, [irmaos]);
  const rep = irmaos[0] || {};
  const fluxos = resumoDosFluxosDoLote(irmaos);
  const principal = dados.gruposOrdenados[0] || [];
  const itensPrincipal = Array.isArray(principal[0]?.itens_vendidos) ? principal[0].itens_vendidos : [];
  const modelos = [...new Set(irmaos.map((o: Opl) => String(o.modelo || '').trim()).filter(Boolean))];
  const tecnicos = [...new Set(irmaos.map((o: Opl) => o.tecnico || o.tecnico_producao_2_nome).filter(Boolean))];

  // 22/10/2026: os textos da OP (resumo dos serviços, especificações, observações) também aparecem no resumo do lote
  const textos = useMemo(() => textosDasOps(irmaos, (o) => '/' + (String(o.opl || '').match(/\/(\d+)$/) || [])[1]), [irmaos]);
  const linha = (rot: string, v: string) => (vazio(v) ? null : <LinhaVn nome={rot}>{v}</LinhaVn>);
  const faltaCadastro = [dados.semModelo && dados.semModelo + ' sem modelo', dados.semChassi && dados.semChassi + ' sem chassi', dados.semPlaca && dados.semPlaca + ' sem placa'].filter(Boolean).join(' · ');
  const lado = (
    <>
      <CartaoVn titulo="O lote">
        {linha('Cliente', rep.cliente_nome)}
        {linha('Faturamento', rep.faturamento_empresa || 'ACN')}
        {linha('Modelo(s)', modelos.join(' · '))}
        {fluxos.misto && linha('Fluxo de entrega', 'Misto — ' + fluxos.texto)}
        {/* R7 (13/10/2026): quem está com a marca "ver valores" desligada no Admin não vê o valor do lote */}
        {podeVerValores(currentUser) && linha('Valor por veículo', dados.porVeiculo != null ? reais(dados.porVeiculo) : '')}
        {podeVerValores(currentUser) && linha('Valor do lote', dados.totalLote != null ? reais(dados.totalLote) : '')}
        {linha('Previsão de entrega', dados.prevMin ? (dados.prevMin === dados.prevMax ? dia(dados.prevMin) : dia(dados.prevMin) + ' a ' + dia(dados.prevMax)) : '')}
        {linha('Técnico(s)', tecnicos.join(', '))}
        {desde && <LinhaVn nome="Parada">a unidade mais parada: {desde}</LinhaVn>}
      </CartaoVn>
      <CartaoVn titulo="Em que etapa está">
        <div className="acn-rlo-selos">
          {Object.entries(dados.porStatus).sort((a, b) => b[1] - a[1]).map(([s, q]) => <SeloVn key={s}>{q}× {s}</SeloVn>)}
        </div>
        <LinhaVn nome="Cadastro dos veículos" tom={faltaCadastro ? 'ruim' : undefined}>{faltaCadastro || <span className="acn-txt-ok">✓ dados completos</span>}</LinhaVn>
      </CartaoVn>
    </>
  );
  return (
    <JanelaVn nome={'Resumo do lote ' + base} titulo={`Lote ${base}`} selos={<SeloVn>{dados.n} unidades</SeloVn>} sub={rep.cliente_nome} className="acn-rlo-jan" onFechar={onClose} lado={lado}
      acoes={<>
        {onLiberarFiscal && dados.prontasFiscal > 0 && <Botao variante="primario" icone={mdiSendOutline} onClick={onLiberarFiscal} title="Libera para o Fiscal as unidades que aguardam a liberação comercial">Liberar {dados.prontasFiscal} ao Fiscal</Botao>}
        {onCompra && <Botao icone={mdiPackageVariantClosed} onClick={onCompra} title="Um pedido de compra para o lote inteiro">Pedido de compra do lote</Botao>}
      </>}>
      {textos.length > 0 && (
        <div data-textos-op>
          <CartaoVn titulo="Descrição e observações">
            {textos.map((t) => t.grupos.map((g, k: number) => {
              const legenda = legendaDasUnidades(g, dados.n);
              return (
                <div key={t.campo + k} className="acn-rlo-texto">
                  <b className={t.atencao ? 'acn-txt-erro' : undefined}>{t.rotulo}{legenda ? <span className="acn-fraco"> ({legenda})</span> : null}</b>
                  <p>{g.texto}</p>
                </div>
              );
            }))}
          </CartaoVn>
        </div>
      )}
      <CartaoVn titulo={'Itens vendidos' + (dados.gruposOrdenados.length === 1 ? ' (os mesmos em todas as ' + dados.n + ' unidades)' : '')}>
        {dados.gruposOrdenados.length > 1 && (
          <FaixaVn tom="atencao">As unidades NÃO têm todas os mesmos itens: {dados.gruposOrdenados.map(g => g.length + ' unidade(s)').join(' · ')}. Abaixo, o grupo maior ({principal.length} unidades); abra as outras uma a uma.</FaixaVn>
        )}
        {itensPrincipal.length === 0 ? <div className="acn-fraco">Nenhum item vendido registrado.</div> : (
          <div className="acn-rolagem">
            <table className="acn-tabela">
              <thead><tr><th>Código</th><th>Item</th><th className="acn-dir">Qtd. por veículo</th><th className="acn-dir">Qtd. no lote</th></tr></thead>
              <tbody>{itensPrincipal.map((i: ItemDemanda, k: number) => (
                <tr key={k}><td>{i.produto_codigo || '—'}</td><td className="acn-texto-longo">{i.nome}{i.descricao ? <span className="acn-fraco"> — {i.descricao}</span> : null}</td>
                  <td className="acn-dir acn-num">{Number(i.quantidade) || 0}</td><td className="acn-dir acn-num acn-forte">{(Number(i.quantidade) || 0) * principal.length}</td></tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </CartaoVn>
      <CartaoVn titulo="Unidades">
        <div className="acn-rolagem">
          <table className="acn-tabela">
            <thead><tr><th>OP</th><th>Etapa</th>{fluxos.misto && <th>Fluxo</th>}<th>Modelo</th><th>Chassi</th><th>Placa</th></tr></thead>
            <tbody>{[...irmaos].sort((a, b) => String(a.opl).localeCompare(String(b.opl), 'pt-BR', { numeric: true })).map((o) => (
              <tr key={o.id}>
                <td className="acn-forte">{onAbrirUnidade ? <Botao variante="discreto" pequeno className="acn-rlo-abrir" onClick={() => onAbrirUnidade(o)}>{o.opl}</Botao> : o.opl}</td>
                <td>{o.status_geral}</td>
                {fluxos.misto && <td>{fluxoLabel(fluxoDaOp(o))}</td>}
                <td>{o.modelo || <span className="acn-txt-erro">—</span>}</td>
                {fluxos.misto && ehUnidadeDeEnvio(o)
                  ? <td colSpan={2} className="acn-fraco">envio: sem chassi nem placa</td>
                  : <><td>{o.chassi || <span className="acn-txt-erro">—</span>}</td><td>{o.placa || <span className="acn-txt-erro">—</span>}</td></>}
              </tr>
            ))}</tbody>
          </table>
        </div>
      </CartaoVn>
    </JanelaVn>
  );
}
