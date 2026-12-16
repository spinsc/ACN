// A aba "Cartões" do Financeiro (16/12/2026, fatia C1): o que cai em cada fatura, o cadastro dos cartões, o gasto lançado direto no cartão e o que acertar entre as duas empresas.
// A conferência com o arquivo do banco e a fatura virando um título a pagar são as fatias seguintes.
import React, { useCallback, useEffect, useState } from 'react';
import { mdiRefresh, mdiDownload, mdiPlus, mdiCreditCardOutline } from '@mdi/js';
import { Botao, Faixa, Selo, Chips, hojeISO, diaBR } from './Interface';
import { confirmar, mostrarAviso, pedirTexto } from './Feedback';
import { baixarPlanilha } from './ExportarPlanilha';
import { OPCOES_DE_EMPRESA, OPCOES_DO_FILTRO_DE_EMPRESA, filtroDeEmpresaValido, passaNoFiltroDeEmpresa, type FiltroDeEmpresa } from './Empresas';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { podeCuidarDosCartoes, podeVerValores } from './utils/permissoes';
import {
  faturasDoMes, mesesComFatura, nomeDoMes, nomeDoCartao, entreEmpresas, erroDoCartao, erroDoPagamento, formVazio, type Cartao, type FormDoCartao, type FormDoPagamento, type LancamentoDoCartao,
} from './CartoesRegras';
import { lerCartoes, lerLancamentosDoCartao, salvarCartao, mudarAtivoDoCartao, gravarPagamento, cancelarPagamento } from './CartoesDados';
import { CamposDoPagamento, JanelaDoCartao, dinheiroBR } from './CartoesPecas';
import type { UsuarioLogado } from './UsuarioLogado';
import './cartoes.css';
import './fiscal.css';

export default function CartoesTela({ currentUser }: { currentUser: UsuarioLogado }) {
  const hoje = hojeISO();
  const [cartoes, setCartoes] = useState<Cartao[]>([]);
  const [lancamentos, setLancamentos] = useState<LancamentoDoCartao[] | null>(null);
  const [erro, setErro] = useState('');
  const [lendo, setLendo] = useState(true);
  const [cadastro, setCadastro] = useState(false);
  const [avulso, setAvulso] = useState(false);
  const [mes, setMes] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'cartoes', chave: 'fatura', padrao: hoje.slice(0, 7) + '-01', validar: v => /^\d{4}-\d{2}-01$/.test(v) });
  const [empresa, setEmpresa] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'cartoes', chave: 'empresa', padrao: 'todas', validar: filtroDeEmpresaValido });
  const cuida = podeCuidarDosCartoes(currentUser);
  const ver = podeVerValores(currentUser);

  const ler = useCallback(async () => {
    setLendo(true);
    const [c, l] = await Promise.all([lerCartoes(), lerLancamentosDoCartao()]);
    setLendo(false);
    setErro(c.erro || l.erro);
    if (!c.erro) setCartoes(c.cartoes);
    if (!l.erro) setLancamentos(l.lancamentos);
  }, []);
  useEffect(() => { void ler(); }, [ler]);

  const daEmpresa = (lancamentos || []).filter(l => passaNoFiltroDeEmpresa(l.empresa, empresa as FiltroDeEmpresa));
  const faturas = faturasDoMes(daEmpresa, mes);
  const acertos = (lancamentos || []).filter(l => entreEmpresas(l.empresa, l.empresa_compra) && (empresa === 'todas' || l.empresa === empresa || l.empresa_compra === empresa));
  const meses = [...new Set([...mesesComFatura(lancamentos || [], hoje), mes])].sort();
  const cartaoDe = (id: string) => cartoes.find(c => c.id === id);
  const total = faturas.reduce((s, f) => s + Math.round(f.total * 100), 0) / 100;

  const tirar = async (l: LancamentoDoCartao) => {
    const motivo = await pedirTexto(`Tirar "${l.descricao || l.fornecedor}" do cartão?\n\nEscreva o motivo:`);
    if (motivo === null) return;
    if (motivo.trim().length < 5) { mostrarAviso('Escreva o motivo (5 letras ou mais).', 'erro'); return; }
    const r = await cancelarPagamento(l.id, motivo.trim(), currentUser);
    if (r.erro) { mostrarAviso(r.erro, 'erro'); return; }
    await ler();
  };

  const planilha = async () => {
    await baixarPlanilha(`Fatura_dos_cartoes_${mes.slice(0, 7)}`, [{
      nome: 'Fatura', colunas: ['Cartão', 'Empresa', 'Dia da compra', 'Pedido', 'Fornecedor ou gasto', 'Parcela', 'Valor', 'Vence em', 'Mercado Livre', 'Comprou'].map(rotulo => ({ rotulo, formato: rotulo === 'Valor' ? 'moeda' as const : undefined })),
      linhas: faturas.flatMap(f => f.itens.map(i => [cartaoDe(f.cartao_id)?.apelido || '', i.lancamento.empresa, diaBR(i.lancamento.dia_compra), i.lancamento.numero_pedido, i.lancamento.descricao || i.lancamento.fornecedor, `${i.parcela.n}/${i.lancamento.parcelas}`, i.valor, diaBR(i.parcela.vencimento), i.lancamento.mercado_livre ? 'Sim' : '', i.lancamento.empresa_compra])),
    }]);
  };

  return (
    <div className="acn-cart">
      <Faixa tom="erro">Por enquanto, a nota de uma compra paga no cartão ainda vira título nas Contas a pagar. Não pague por lá o que já está na fatura do cartão.</Faixa>
      {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={() => void ler()}>Tentar de novo</Botao>}>Não foi possível ler os cartões: {erro}</Faixa>}
      <div className="acn-cart-barra">
        <select className="acn-input" aria-label="Fatura do mês" value={mes} onChange={e => setMes(e.target.value)}>
          {meses.map(m => <option key={m} value={m}>Fatura de {nomeDoMes(m)}</option>)}
        </select>
        <Chips rotulo="Empresa" ativo={empresa} onChange={setEmpresa} itens={[...OPCOES_DO_FILTRO_DE_EMPRESA]} />
        {cuida && ver && <Botao pequeno variante="primario" icone={mdiPlus} onClick={() => setAvulso(true)}>Lançar gasto no cartão</Botao>}
        <Botao pequeno icone={mdiCreditCardOutline} onClick={() => setCadastro(true)}>Cartões cadastrados</Botao>
        <Botao pequeno icone={mdiRefresh} onClick={() => void ler()} disabled={lendo}>{lendo ? 'Lendo…' : 'Atualizar'}</Botao>
        <Botao pequeno icone={mdiDownload} onClick={() => void planilha()} disabled={!faturas.length}>Planilha</Botao>
      </div>
      {ver && faturas.length > 1 && <p className="acn-cart-previa">Todas as faturas do mês: <strong>{dinheiroBR(total)}</strong></p>}
      {lancamentos && !faturas.length && !erro && <p className="acn-fcad-dica">Nada lançado na fatura de {nomeDoMes(mes)}.</p>}
      {faturas.map(f => {
        const c = cartaoDe(f.cartao_id);
        return (
          <div className="acn-cart-fatura" key={f.cartao_id}>
            <h3>{c ? nomeDoCartao(c) : 'Cartão'}<span className="acn-cart-previa">vence em {diaBR(f.vencimento)}</span>{ver && <span>{dinheiroBR(f.total)}{f.semValor > 0 && ` (+ ${f.semValor} sem valor)`}</span>}</h3>
            <div className="acn-rolagem">
              <table className="acn-tabela acn-densa">
                <thead><tr><th>Dia da compra</th><th>Pedido</th><th>Fornecedor ou gasto</th><th>Parcela</th>{ver && <th>Valor</th>}<th>Marcas</th><th>Ações</th></tr></thead>
                <tbody>
                  {f.itens.map(i => (
                    <tr key={i.lancamento.id + i.parcela.n}>
                      <td>{diaBR(i.lancamento.dia_compra)}</td>
                      <td>{i.lancamento.numero_pedido || '—'}</td>
                      <td>{i.lancamento.descricao || i.lancamento.fornecedor || '—'}</td>
                      <td className="acn-fcad-num">{i.parcela.n}/{i.lancamento.parcelas}</td>
                      {ver && <td className="acn-fcad-num">{dinheiroBR(i.valor)}</td>}
                      <td>
                        {i.lancamento.pedido_fora && <Selo familia="erro" ponto={false}>o pedido não está mais como comprado</Selo>}{' '}
                        {i.lancamento.mercado_livre && <Selo familia="info" ponto={false}>Mercado Livre</Selo>}{' '}
                        {entreEmpresas(i.lancamento.empresa, i.lancamento.empresa_compra) && <Selo familia="erro" ponto={false}>comprou a {i.lancamento.empresa_compra}</Selo>}
                      </td>
                      <td>{(!i.lancamento.pedido_id || i.lancamento.pedido_fora) && cuida ? <Botao pequeno onClick={() => void tirar(i.lancamento)}>Tirar</Botao> : <span className="acn-fraco">pelo pedido</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
      {acertos.length > 0 && (
        <div className="acn-cart-fatura" data-teste="entre-empresas">
          <h3>Acertar entre as duas empresas<span className="acn-cart-previa">cartão de uma, compra da outra (todas as datas)</span></h3>
          {acertos.map(l => (
            <div className="acn-cart-linha" key={l.id}>
              <Selo familia="erro" ponto={false}>{l.empresa} pagou pela {l.empresa_compra}</Selo>
              <span>{diaBR(l.dia_compra)} · {l.numero_pedido || l.descricao} · {l.fornecedor}{ver && ` · ${dinheiroBR(l.valor)}`}</span>
            </div>
          ))}
        </div>
      )}
      {cadastro && <CadastroDosCartoes cartoes={cartoes} cuida={cuida} currentUser={currentUser} onClose={() => setCadastro(false)} aoMudar={ler} />}
      {avulso && <GastoAvulso cartoes={cartoes} currentUser={currentUser} onClose={() => setAvulso(false)} aoSalvar={async () => { setAvulso(false); await ler(); }} />}
    </div>
  );
}

const CARTAO_EM_BRANCO: FormDoCartao = { empresa: '', apelido: '', banco: '', final4: '', dia_fechamento: '', dia_vencimento: '' };

function CadastroDosCartoes({ cartoes, cuida, currentUser, onClose, aoMudar }: { cartoes: Cartao[]; cuida: boolean; currentUser: UsuarioLogado; onClose: () => void; aoMudar: () => Promise<void> }) {
  const [editando, setEditando] = useState<string | null>(null);
  const [form, setForm] = useState<FormDoCartao>(CARTAO_EM_BRANCO);
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const set = (k: keyof FormDoCartao, v: string) => setForm(f => ({ ...f, [k]: v }));
  const editar = (c: Cartao) => { setEditando(c.id); setErro(''); setForm({ empresa: c.empresa, apelido: c.apelido, banco: c.banco, final4: c.final4, dia_fechamento: String(c.dia_fechamento), dia_vencimento: String(c.dia_vencimento) }); };
  const novo = () => { setEditando(null); setErro(''); setForm(CARTAO_EM_BRANCO); };
  const salvar = async () => {
    if (ocupado) return;
    const recusa = erroDoCartao(form);
    setErro(recusa);
    if (recusa) return;
    setOcupado(true);
    const r = await salvarCartao(form, editando, currentUser);
    setOcupado(false);
    if (r.erro) { setErro(r.erro); return; }
    novo();
    await aoMudar();
  };
  const ativar = async (c: Cartao) => {
    if (c.ativo && !await confirmar(`Desativar o cartão ${nomeDoCartao(c)}? Ele sai da lista na compra; o que já foi lançado continua.`)) return;
    const r = await mudarAtivoDoCartao(c.id, !c.ativo, currentUser);
    if (r.erro) { mostrarAviso(r.erro, 'erro'); return; }
    await aoMudar();
  };
  return (
    <JanelaDoCartao titulo="Cartões cadastrados" onClose={onClose}
      rodape={<><Botao onClick={onClose}>Fechar</Botao>{cuida && <Botao variante="primario" onClick={() => void salvar()} disabled={ocupado} data-acn-parte>{ocupado ? 'Salvando…' : editando ? 'Salvar o cartão' : 'Cadastrar cartão'}</Botao>}</>}>
      {cartoes.map(c => (
        <div className="acn-cart-linha" key={c.id}>
          <span><strong>{nomeDoCartao(c)}</strong> · fecha dia {c.dia_fechamento} · vence dia {c.dia_vencimento}{c.banco && ` · ${c.banco}`}</span>
          {!c.ativo && <Selo familia="neutro" ponto={false}>Desativado</Selo>}
          {cuida && <><Botao pequeno onClick={() => editar(c)}>Editar</Botao><Botao pequeno onClick={() => void ativar(c)}>{c.ativo ? 'Desativar' : 'Reativar'}</Botao></>}
        </div>
      ))}
      {!cartoes.length && <p className="acn-fcad-dica">Nenhum cartão cadastrado.</p>}
      {cuida && (
        <>
          <div className="acn-cart-forn">{editando ? 'Editar o cartão' : 'Novo cartão'}{editando && <> <Botao pequeno variante="discreto" onClick={novo}>cancelar a edição</Botao></>}</div>
          {erro && <Faixa tom="erro">{erro}</Faixa>}
          <p className="acn-fcad-dica">Só os 4 últimos dígitos: o número inteiro do cartão não entra no sistema.</p>
          <div className="acn-cart-pag">
            <label>Empresa *
              <select className="acn-input" value={form.empresa} onChange={e => set('empresa', e.target.value)}>
                <option value="">Escolha…</option>
                {OPCOES_DE_EMPRESA.map(o => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
              </select>
            </label>
            <label>Nome do cartão *<input className="acn-input" value={form.apelido} onChange={e => set('apelido', e.target.value)} /></label>
            <label>Banco<input className="acn-input" value={form.banco} onChange={e => set('banco', e.target.value)} /></label>
            <label>4 últimos dígitos *<input className="acn-input" value={form.final4} inputMode="numeric" maxLength={4} onChange={e => set('final4', e.target.value.replace(/\D/g, ''))} /></label>
            <label>Dia do fechamento *<input className="acn-input" type="number" min={1} max={31} value={form.dia_fechamento} onChange={e => set('dia_fechamento', e.target.value)} /></label>
            <label>Dia do vencimento *<input className="acn-input" type="number" min={1} max={31} value={form.dia_vencimento} onChange={e => set('dia_vencimento', e.target.value)} /></label>
          </div>
        </>
      )}
    </JanelaDoCartao>
  );
}

function GastoAvulso({ cartoes, currentUser, onClose, aoSalvar }: { cartoes: Cartao[]; currentUser: UsuarioLogado; onClose: () => void; aoSalvar: () => Promise<void> }) {
  const hoje = hojeISO();
  const [descricao, setDescricao] = useState('');
  const [fornecedor, setFornecedor] = useState('');
  const [form, setForm] = useState<FormDoPagamento>(() => ({ ...formVazio(hoje), forma: 'credito' }));
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const salvar = async () => {
    if (ocupado) return;
    const recusa = !descricao.trim() ? 'Escreva o que é o gasto.' : erroDoPagamento(form, hoje, true);
    setErro(recusa);
    if (recusa) return;
    setOcupado(true);
    const r = await gravarPagamento({ pedido_id: null, cotacao_id: null, fornecedor: fornecedor.trim(), descricao: descricao.trim() }, form, currentUser);
    setOcupado(false);
    if (r.erro) { setErro(r.erro); return; }
    await aoSalvar();
  };
  return (
    <JanelaDoCartao titulo="Lançar gasto no cartão" onClose={onClose}
      rodape={<><Botao onClick={onClose}>Cancelar</Botao><Botao variante="primario" onClick={() => void salvar()} disabled={ocupado}>{ocupado ? 'Salvando…' : 'Salvar'}</Botao></>}>
      <p className="acn-fcad-dica">Para o que não passa pelo Compras: seguro, assinatura, cupom. Compra antiga com parcelas a vencer também: informe o dia em que ela foi feita.</p>
      {erro && <Faixa tom="erro">{erro}</Faixa>}
      <label className="acn-fcad-campo"><span>O que é *</span><input className="acn-input" value={descricao} onChange={e => setDescricao(e.target.value)} /></label>
      <label className="acn-fcad-campo"><span>Fornecedor</span><input className="acn-input" value={fornecedor} onChange={e => setFornecedor(e.target.value)} /></label>
      <CamposDoPagamento form={form} onChange={setForm} cartoes={cartoes} empresaDaCompra={null} verValores soCredito desabilitado={ocupado} />
    </JanelaDoCartao>
  );
}
