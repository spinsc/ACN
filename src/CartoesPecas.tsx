// A forma de pagamento da compra (16/12/2026, fatia C1 dos cartões): os campos, usados na confirmação da compra, no Resumo do pedido e na aba Cartões do Financeiro.
import React, { useCallback, useEffect, useState } from 'react';
import { mdiClose } from '@mdi/js';
import { Botao, Faixa, Selo, hojeISO, diaBR } from './Interface';
import { CampoMoeda } from './CampoMoeda';
import { mostrarAviso } from './Feedback';
import { entregasPlanejadas } from './ComprasEntregas';
import { podeInformarPagamento, podeVerValores } from './utils/permissoes';
import {
  FORMAS_DE_PAGAMENTO, rotuloDaForma, nomeDoCartao, nomeDoMes, erroDoPagamento, entreEmpresas, parcelasDaCompra, valoresDasParcelas, formVazio,
  type Cartao, type FormDoPagamento, type FormaDePagamento,
} from './CartoesRegras';
import { ehMercadoLivre } from './MercadoLivreRegras';
import { lerCartoes, lerPagamentosDoPedido, gravarPagamento, type Pagamento, type PedidoDoPagamento } from './CartoesDados';
import type { PedidoCompra } from './PedidoCompraTipo';
import type { UsuarioLogado } from './UsuarioLogado';
import './cartoes.css';

export const dinheiroBR = (v: number | null | undefined) => (v == null ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));

export function CamposDoPagamento({ form, onChange, cartoes, empresaDaCompra, verValores, desabilitado = false, soCredito = false, semParcelas = false }: {
  form: FormDoPagamento; onChange: (f: FormDoPagamento) => void; cartoes: Cartao[]; empresaDaCompra: string | null; verValores: boolean; desabilitado?: boolean; soCredito?: boolean; semParcelas?: boolean;
}) {
  const hoje = hojeISO();
  const set = (parte: Partial<FormDoPagamento>) => onChange({ ...form, ...parte });
  const cartao = cartoes.find(c => c.id === form.cartao_id);
  const parcelas = semParcelas ? 1 : Number(form.parcelas);
  const previa = cartao && Number.isInteger(parcelas) && parcelas >= 1 && parcelas <= 48 ? parcelasDaCompra(form.dia_compra, cartao.dia_fechamento, cartao.dia_vencimento, parcelas) : [];
  const valores = verValores ? valoresDasParcelas(Number(form.valor), parcelas) : [];
  return (
    <div className="acn-cart-pag">
      {!soCredito && (
        <label>Forma de pagamento *
          <select className="acn-input" value={form.forma} disabled={desabilitado} onChange={e => set({ forma: e.target.value as FormaDePagamento | '' })}>
            <option value="">Selecione…</option>
            {FORMAS_DE_PAGAMENTO.map(f => <option key={f.id} value={f.id}>{f.rotulo}</option>)}
          </select>
        </label>
      )}
      {form.forma === 'credito' && (
        <>
          {!cartoes.some(c => c.ativo) && <div className="acn-cart-largo"><Faixa tom="erro">Nenhum cartão para escolher: o Financeiro cadastra em Financeiro › Cartões.</Faixa></div>}
          <label>Cartão *
            <select className="acn-input" value={form.cartao_id} disabled={desabilitado} onChange={e => set({ cartao_id: e.target.value })}>
              <option value="">{cartoes.some(c => c.ativo) ? 'Selecione…' : 'Nenhum cartão cadastrado'}</option>
              {cartoes.filter(c => c.ativo).map(c => <option key={c.id} value={c.id}>{nomeDoCartao(c)}</option>)}
            </select>
          </label>
          {!semParcelas && (
            <label>Em quantas vezes *
              <input className="acn-input" type="number" min={1} max={48} step={1} inputMode="numeric" value={form.parcelas} disabled={desabilitado} onChange={e => set({ parcelas: e.target.value })} />
            </label>
          )}
          <label>Dia da compra no cartão *
            <input className="acn-input" type="date" max={hoje} value={form.dia_compra} disabled={desabilitado} onChange={e => set({ dia_compra: e.target.value })} />
          </label>
          {verValores && <label>Valor no cartão *<CampoMoeda value={form.valor} onChange={v => set({ valor: v })} disabled={desabilitado} /></label>}
          {cartao && entreEmpresas(cartao.empresa, empresaDaCompra) && (
            <div className="acn-cart-largo"><Faixa tom="erro">O cartão é da {cartao.empresa} e quem compra é a {empresaDaCompra}. Vai ficar na lista do que acertar entre as duas empresas.</Faixa></div>
          )}
          {previa.length > 0 && (
            <div className="acn-cart-largo acn-cart-previa" data-teste="previa-parcelas">
              {previa.length === 1 ? 'Cai' : `${previa.length} parcelas; a primeira cai`} na fatura de {nomeDoMes(previa[0].fatura_mes)} (vence em {diaBR(previa[0].vencimento)}){previa.length > 1 && `, a última na de ${nomeDoMes(previa[previa.length - 1].fatura_mes)}`}.
              {valores.length > 1 && ` Primeira de ${dinheiroBR(valores[0])}, demais de ${dinheiroBR(valores[1])}.`}
            </div>
          )}
        </>
      )}
      {!!form.forma && <label className="acn-cart-marca"><input type="checkbox" checked={form.mercado_livre} disabled={desabilitado} onChange={e => set({ mercado_livre: e.target.checked })} /> Compra no Mercado Livre</label>}
    </div>
  );
}

export function JanelaDoCartao({ titulo, onClose, children, rodape }: { titulo: string; onClose: () => void; children?: React.ReactNode; rodape?: React.ReactNode }) {
  return (
    <div className="modal-overlay">
      <div className="modal-box acn-modal-cadastro" role="dialog" aria-label={titulo}>
        <div className="acn-modal-cab"><span className="modal-title">{titulo}</span><Botao pequeno variante="discreto" icone={mdiClose} aria-label="Fechar" onClick={onClose} /></div>
        <div className="acn-modal-corpo acn-form-cheio">{children}</div>
        {rodape && <div className="acn-modal-rodape">{rodape}</div>}
      </div>
    </div>
  );
}

/** A janela de informar ou corrigir a forma de pagamento de um fornecedor de um pedido. */
export function JanelaDoPagamento({ de, anterior, empresaDaCompra, valorSugerido, cartoes, currentUser, onClose, aoSalvar }: {
  de: PedidoDoPagamento; anterior: Pagamento | null; empresaDaCompra: string | null; valorSugerido: string; cartoes: Cartao[]; currentUser: UsuarioLogado; onClose: () => void; aoSalvar: () => void;
}) {
  const hoje = hojeISO();
  const ver = podeVerValores(currentUser);
  const [form, setForm] = useState<FormDoPagamento>(() => (anterior
    ? { forma: anterior.forma as FormaDePagamento, cartao_id: anterior.cartao_id, parcelas: String(anterior.parcelas), dia_compra: anterior.dia_compra || hoje, mercado_livre: anterior.mercado_livre, valor: anterior.valor != null ? String(anterior.valor) : valorSugerido }
    : { ...formVazio(hoje, valorSugerido), mercado_livre: ehMercadoLivre(de.fornecedor) }));
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const salvar = async () => {
    if (ocupado) return;
    const recusa = erroDoPagamento(form, hoje, ver) || (anterior && motivo.trim().length < 5 ? 'Escreva o motivo da correção (5 letras ou mais).' : '');
    setErro(recusa);
    if (recusa) return;
    setOcupado(true);
    const r = await gravarPagamento(de, form, currentUser, anterior?.id || null, motivo.trim());
    setOcupado(false);
    if (r.erro) { setErro(r.erro); return; }
    mostrarAviso('Forma de pagamento gravada.', 'ok');
    aoSalvar();
  };
  return (
    <JanelaDoCartao titulo={`${anterior ? 'Corrigir' : 'Informar'} pagamento · ${de.fornecedor}`} onClose={onClose}
      rodape={<><Botao onClick={onClose}>Cancelar</Botao><Botao variante="primario" onClick={() => void salvar()} disabled={ocupado}>{ocupado ? 'Salvando…' : 'Salvar'}</Botao></>}>
      {erro && <Faixa tom="erro">{erro}</Faixa>}
      <CamposDoPagamento form={form} onChange={setForm} cartoes={cartoes} empresaDaCompra={empresaDaCompra} verValores={ver} desabilitado={ocupado} />
      {anterior && <label className="acn-fcad-campo"><span>Por que está corrigindo *</span><input className="acn-input" value={motivo} onChange={e => setMotivo(e.target.value)} /></label>}
    </JanelaDoCartao>
  );
}

/** No Resumo de um pedido comprado ou recebido: como cada fornecedor foi pago. */
export function PagamentoDoResumo({ pedido, currentUser }: { pedido: PedidoCompra; currentUser: UsuarioLogado }) {
  const [lidos, setLidos] = useState<Pagamento[] | null>(null);
  const [cartoes, setCartoes] = useState<Cartao[]>([]);
  const [erro, setErro] = useState('');
  const [aberto, setAberto] = useState<{ de: PedidoDoPagamento; anterior: Pagamento | null; valor: string } | null>(null);
  const mostra = ['Comprado', 'Recebido'].includes(pedido.status_compra || '') && podeInformarPagamento(currentUser);
  const ler = useCallback(async () => {
    const [p, c] = await Promise.all([lerPagamentosDoPedido(pedido.id), lerCartoes()]);
    setErro(p.erro || c.erro);
    if (!p.erro) setLidos(p.pagamentos);
    if (!c.erro) setCartoes(c.cartoes);
  }, [pedido.id]);
  useEffect(() => { if (mostra) void ler(); }, [mostra, ler]);
  if (!mostra) return null;
  const vencedoras = Array.isArray(pedido.vencedoras) ? pedido.vencedoras : [];
  const fornecedores = entregasPlanejadas(pedido);
  const valorDe = (cotacao: string | null) => {
    const v = vencedoras.find(x => String(x?.cotacao_id) === cotacao)?.valor ?? (fornecedores.length === 1 ? pedido.valor_compra : null);
    return v == null || v === '' ? '' : String(v);
  };
  return (
    <div className="acn-cart-resumo" data-teste="pagamento-do-pedido">
      <div className="acn-cart-forn">Forma de pagamento</div>
      {erro && <Faixa tom="erro">Não foi possível ler a forma de pagamento: {erro}</Faixa>}
      {!erro && lidos === null && <div className="acn-ajuda">Lendo…</div>}
      {lidos && fornecedores.map((f, n) => {
        const atual = lidos.find(x => (x.cotacao_id || null) === (f.cotacao_id || null)) || null;
        const cartao = cartoes.find(c => c.id === atual?.cartao_id);
        return (
          <div className="acn-cart-linha" key={f.cotacao_id || n}>
            <span><strong>{f.fornecedor}</strong>: {atual
              ? <>{rotuloDaForma(atual.forma)}{atual.forma === 'credito' && ` · ${cartao ? nomeDoCartao(cartao) : 'cartão'} · ${atual.parcelas}x · compra em ${diaBR(atual.dia_compra)}`}{atual.valor != null && ` · ${dinheiroBR(atual.valor)}`}</>
              : <em>não informada</em>}</span>
            {atual?.mercado_livre && <Selo familia="info" ponto={false}>Mercado Livre</Selo>}
            {atual && entreEmpresas(atual.empresa, atual.empresa_compra) && <Selo familia="erro" ponto={false}>{atual.empresa} pagou compra da {atual.empresa_compra}</Selo>}
            <Botao pequeno onClick={() => setAberto({ de: { pedido_id: pedido.id, cotacao_id: f.cotacao_id, fornecedor: f.fornecedor }, anterior: atual, valor: valorDe(f.cotacao_id) })}>{atual ? 'Corrigir' : 'Informar'}</Botao>
          </div>
        );
      })}
      {aberto && <JanelaDoPagamento de={aberto.de} anterior={aberto.anterior} valorSugerido={aberto.valor} empresaDaCompra={pedido.empresa || null} cartoes={cartoes} currentUser={currentUser}
        onClose={() => setAberto(null)} aoSalvar={() => { setAberto(null); void ler(); }} />}
    </div>
  );
}
