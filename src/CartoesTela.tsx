// A aba "Cartões" do Financeiro (16/12/2026): o que cai em cada fatura, o cadastro dos cartões, o gasto lançado direto no cartão (com o centro de custo), o fechamento da
// fatura, que vira um título a pagar (fatia C2), e o que acertar entre as duas empresas. A conferência com o arquivo do banco é a fatia seguinte.
import React, { useCallback, useEffect, useState } from 'react';
import { mdiRefresh, mdiDownload, mdiPlus, mdiCreditCardOutline } from '@mdi/js';
import { Botao, Faixa, Selo, Chips, hojeISO, diaBR } from './Interface';
import { confirmar, mostrarAviso, pedirTexto } from './Feedback';
import { baixarPlanilha } from './ExportarPlanilha';
import { OPCOES_DE_EMPRESA, OPCOES_DO_FILTRO_DE_EMPRESA, filtroDeEmpresaValido, passaNoFiltroDeEmpresa, type FiltroDeEmpresa } from './Empresas';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { podeCuidarDosCartoes, podeVerValores } from './utils/permissoes';
import {
  faturasDoMes, mesesComFatura, nomeDoMes, nomeDoCartao, entreEmpresas, erroDoCartao, erroDoPagamento, formVazio, chaveDaFatura, motivoQueNaoFecha,
  formDoEstornoDaCompra, type Cartao, type FormDoCartao, type FormDoPagamento, type LancamentoDoCartao, type TituloDaFatura, type Fatura, type EstornoEsperado, type FormDoEstorno,
} from './CartoesRegras';
import { lerCartoes, lerLancamentosDoCartao, salvarCartao, mudarAtivoDoCartao, gravarGastoNoCartao, cancelarPagamento, lerTitulosDasFaturas, fecharFatura, lerEstornos } from './CartoesDados';
import { EstornosEsperados, JanelaDoValorDaLinha } from './CartoesEstornoTela';
import { CamposDoPagamento, JanelaDoCartao, dinheiroBR } from './CartoesPecas';
import { CamposDoRateio } from './ContasAPagarAvulsoTela';
import { lerApoioDaConta, type ApoioDaConta } from './ContasAPagarAvulsoDados';
import { rateioParaGravar, erroDoRateio, type ParteDigitada } from './ContasAPagarAvulso';
import { abrirTituloNasContas } from './ContasAPagarEndereco';
import './contasapagar.css';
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
  const [avulso, setAvulso] = useState<{ cartao_id: string; fatura_mes: string } | null>(null);
  const [titulos, setTitulos] = useState<Map<string, TituloDaFatura>>(new Map());
  const [erroTitulos, setErroTitulos] = useState('');
  const [fechando, setFechando] = useState('');
  const [estornos, setEstornos] = useState<EstornoEsperado[] | null>(null);
  const [erroEstornos, setErroEstornos] = useState('');
  const [estornoDaCompra, setEstornoDaCompra] = useState<FormDoEstorno | null>(null);
  const [valorDaLinha, setValorDaLinha] = useState<LancamentoDoCartao | null>(null);
  const [mes, setMes] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'cartoes', chave: 'fatura', padrao: hoje.slice(0, 7) + '-01', validar: v => /^\d{4}-\d{2}-01$/.test(v) });
  const [empresa, setEmpresa] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'cartoes', chave: 'empresa', padrao: 'todas', validar: filtroDeEmpresaValido });
  const cuida = podeCuidarDosCartoes(currentUser);
  const ver = podeVerValores(currentUser);

  const ler = useCallback(async () => {
    setLendo(true);
    const [c, l, t, es] = await Promise.all([lerCartoes(), lerLancamentosDoCartao(), lerTitulosDasFaturas(), cuida && ver ? lerEstornos() : Promise.resolve({ estornos: [] as EstornoEsperado[], erro: '' })]);
    setLendo(false);
    setErroEstornos(es.erro);
    if (!es.erro) setEstornos(es.estornos);
    setErro(c.erro || l.erro);
    setErroTitulos(t.erro);
    if (!t.erro) setTitulos(t.titulos);
    if (!c.erro) setCartoes(c.cartoes);
    if (!l.erro) setLancamentos(l.lancamentos);
  }, [cuida, ver]);
  useEffect(() => { void ler(); }, [ler]);
  const consumirEstornoDaCompra = useCallback(() => setEstornoDaCompra(null), []);

  const daEmpresa = (lancamentos || []).filter(l => passaNoFiltroDeEmpresa(l.empresa, empresa as FiltroDeEmpresa));
  const faturas = faturasDoMes(daEmpresa, mes);
  const acertos = (lancamentos || []).filter(l => entreEmpresas(l.empresa, l.empresa_compra) && (empresa === 'todas' || l.empresa === empresa || l.empresa_compra === empresa));
  const meses = [...new Set([...mesesComFatura(lancamentos || [], hoje), mes])].sort();
  const cartaoDe = (id: string) => cartoes.find(c => c.id === id);
  const total = faturas.reduce((s, f) => s + Math.round(f.total * 100), 0) / 100;
  const ligadoAoEstorno = new Map((estornos || []).filter(e => e.situacao === 'recebido' && e.credito_id).map(e => [e.credito_id, e.numero]));

  const tirar = async (l: LancamentoDoCartao) => {
    const motivo = await pedirTexto(`Tirar "${l.descricao || l.fornecedor}" do cartão?\n\nEscreva o motivo:`);
    if (motivo === null) return;
    if (motivo.trim().length < 5) { mostrarAviso('Escreva o motivo (5 letras ou mais).', 'erro'); return; }
    const r = await cancelarPagamento(l.id, motivo.trim(), currentUser);
    if (r.erro) { mostrarAviso(r.erro, 'erro'); return; }
    await ler();
  };

  const fechar = async (f: Fatura) => {
    const c = cartaoDe(f.cartao_id);
    if (!c || fechando) return;
    if (!await confirmar(`Fechar a fatura de ${nomeDoMes(f.fatura_mes)} do cartão ${nomeDoCartao(c)}?\n\nNasce um título de ${dinheiroBR(f.total)} nas Contas a pagar, com vencimento em ${diaBR(f.vencimento)}. ${f.itens.some(i => i.lancamento.conta_fixa_id) ? `\n\nHá ${f.itens.filter(i => i.lancamento.conta_fixa_id).length} linha(s) de assinatura com o valor combinado: se o banco cobrou outro, use Corrigir valor antes de fechar.\n\n` : ''}Confira antes com o PDF do banco: depois as linhas não mudam.`)) return;
    setFechando(f.cartao_id);
    const r = await fecharFatura(f.cartao_id, f.fatura_mes, currentUser);
    setFechando('');
    if (r.erro) { mostrarAviso(r.erro, 'erro'); await ler(); return; }
    mostrarAviso(`Fatura fechada: título ${r.numero} nas Contas a pagar.`, 'ok');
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
      <p className="acn-cart-previa">A nota de compra paga no cartão tem o título tirado das Contas a pagar sozinho, quando está ligada ao pedido. Nota sem pedido: abra o título e use <strong>Está no cartão</strong>.</p>
      {erroTitulos && <Faixa tom="erro">Não foi possível saber quais faturas estão fechadas: {erroTitulos}</Faixa>}
      {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={() => void ler()}>Tentar de novo</Botao>}>Não foi possível ler os cartões: {erro}</Faixa>}
      <div className="acn-cart-barra">
        <select className="acn-input" aria-label="Fatura do mês" value={mes} onChange={e => setMes(e.target.value)}>
          {meses.map(m => <option key={m} value={m}>Fatura de {nomeDoMes(m)}</option>)}
        </select>
        <Chips rotulo="Empresa" ativo={empresa} onChange={setEmpresa} itens={[...OPCOES_DO_FILTRO_DE_EMPRESA]} />
        {cuida && ver && <Botao pequeno variante="primario" icone={mdiPlus} onClick={() => setAvulso({ cartao_id: '', fatura_mes: '' })}>Lançar gasto no cartão</Botao>}
        <Botao pequeno icone={mdiCreditCardOutline} onClick={() => setCadastro(true)}>Cartões cadastrados</Botao>
        <Botao pequeno icone={mdiRefresh} onClick={() => void ler()} disabled={lendo}>{lendo ? 'Lendo…' : 'Atualizar'}</Botao>
        <Botao pequeno icone={mdiDownload} onClick={() => void planilha()} disabled={!faturas.length}>Planilha</Botao>
      </div>
      {ver && faturas.length > 1 && <p className="acn-cart-previa">Todas as faturas do mês: <strong>{dinheiroBR(total)}</strong></p>}
      {lancamentos && !faturas.length && !erro && <p className="acn-fcad-dica">Nada lançado na fatura de {nomeDoMes(mes)}.</p>}
      {faturas.map(f => {
        const c = cartaoDe(f.cartao_id);
        const titulo = titulos.get(chaveDaFatura(f.cartao_id, f.fatura_mes));
        const porque = c ? motivoQueNaoFecha(f, c.dia_fechamento, hoje) : 'Cartão não lido.';
        const podeAgir = cuida && ver && !erroTitulos && !titulo;
        return (
          <div className="acn-cart-fatura" key={f.cartao_id} data-fatura={f.cartao_id}>
            <h3>{c ? nomeDoCartao(c) : 'Cartão'}<span className="acn-cart-previa">vence em {diaBR(f.vencimento)}</span>{ver && <span>{dinheiroBR(f.total)}{f.semValor > 0 && ` (+ ${f.semValor} sem valor)`}</span>}</h3>
            <div className="acn-cart-barra">
              {titulo && <><Selo familia="ok">{titulo.situacao === 'pago' ? 'Paga' : 'Fechada'} · {titulo.numero}</Selo><Botao pequeno onClick={() => abrirTituloNasContas(titulo.numero)}>Abrir o título</Botao></>}
              {podeAgir && <Botao pequeno onClick={() => setAvulso({ cartao_id: f.cartao_id, fatura_mes: f.fatura_mes })}>Lançar diferença</Botao>}
              {podeAgir && <Botao pequeno variante="primario" disabled={!!porque || fechando === f.cartao_id} onClick={() => void fechar(f)}>{fechando === f.cartao_id ? 'Fechando…' : 'Fechar fatura'}</Botao>}
              {podeAgir && porque && <span className="acn-cart-previa">{porque}</span>}
            </div>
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
                        {i.lancamento.estorno && <Selo familia="ok" ponto={false}>Estorno</Selo>}{' '}
                        {i.lancamento.conta_fixa_id && <Selo familia="info" ponto={false} title="Linha que a assinatura gerou sozinha, com o valor combinado: confira com o PDF do banco ao fechar a fatura.">Assinatura</Selo>}{' '}
                        {ligadoAoEstorno.get(i.lancamento.id) && <Selo familia="ok" ponto={false}>veio de {ligadoAoEstorno.get(i.lancamento.id)}</Selo>}{' '}
                        {i.lancamento.pedido_fora && <Selo familia="erro" ponto={false}>o pedido não está mais como comprado</Selo>}{' '}
                        {i.lancamento.mercado_livre && <Selo familia="info" ponto={false}>Mercado Livre</Selo>}{' '}
                        {entreEmpresas(i.lancamento.empresa, i.lancamento.empresa_compra) && <Selo familia="erro" ponto={false}>comprou a {i.lancamento.empresa_compra}</Selo>}
                      </td>
                      <td>
                        <div className="acn-fcad-acoes">
                          {cuida && ver && !titulo && i.lancamento.conta_fixa_id && <Botao pequeno onClick={() => setValorDaLinha(i.lancamento)}>Corrigir valor</Botao>}
                          {cuida && ver && !i.lancamento.estorno && <Botao pequeno variante="discreto" onClick={() => setEstornoDaCompra(formDoEstornoDaCompra(i.lancamento))}>Esperar estorno</Botao>}
                          {(!i.lancamento.pedido_id || i.lancamento.pedido_fora) && cuida && !titulo ? <Botao pequeno onClick={() => void tirar(i.lancamento)}>Tirar</Botao> : <span className="acn-fraco">{titulo ? 'fatura fechada' : 'pelo pedido'}</span>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
      {cuida && ver && (
        <EstornosEsperados cartoes={cartoes} lancamentos={lancamentos || []} estornos={estornos} erro={erroEstornos} empresa={empresa} currentUser={currentUser}
          abrirCom={estornoDaCompra} aoConsumir={consumirEstornoDaCompra} aoMudar={ler} />
      )}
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
      {valorDaLinha && <JanelaDoValorDaLinha lancamento={valorDaLinha} valorAtual={valorDaLinha.valor} currentUser={currentUser} onClose={() => setValorDaLinha(null)} aoSalvar={async () => { setValorDaLinha(null); await ler(); }} />}
      {cadastro && <CadastroDosCartoes cartoes={cartoes} cuida={cuida} currentUser={currentUser} onClose={() => setCadastro(false)} aoMudar={ler} />}
      {avulso && <GastoAvulso cartoes={cartoes} currentUser={currentUser} preset={avulso} onClose={() => setAvulso(null)} aoSalvar={async () => { setAvulso(null); await ler(); }} />}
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

export function GastoAvulso({ cartoes, currentUser, preset, inicial, onClose, aoSalvar }: {
  cartoes: Cartao[]; currentUser: UsuarioLogado; preset: { cartao_id: string; fatura_mes: string }; inicial?: { descricao: string; fornecedor: string; valor: string };
  onClose: () => void; aoSalvar: () => Promise<void> | void;
}) {
  const hoje = hojeISO();
  const [descricao, setDescricao] = useState(inicial?.descricao || '');
  const [fornecedor, setFornecedor] = useState(inicial?.fornecedor || '');
  const [form, setForm] = useState<FormDoPagamento>(() => ({ ...formVazio(hoje, inicial?.valor || ''), forma: 'credito', cartao_id: preset.cartao_id }));
  const [estorno, setEstorno] = useState(false);
  const [dividir, setDividir] = useState(false);
  const [partes, setPartes] = useState<ParteDigitada[]>([{ centro_custo_id: '', pct: '100' }]);
  const [apoio, setApoio] = useState<ApoioDaConta | null>(null);
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => { let vale = true; void lerApoioDaConta().then(a => { if (vale) setApoio(a); }); return () => { vale = false; }; }, []);
  const centavos = Number(form.valor) > 0 ? Math.round(Number(form.valor) * 100) : null;
  const salvar = async () => {
    if (ocupado) return;
    const rateio = rateioParaGravar(partes, dividir);
    const recusa = !descricao.trim() ? 'Escreva o que é o gasto.' : erroDoPagamento(estorno ? { ...form, parcelas: '1' } : form, hoje, true) || erroDoRateio(rateio);
    setErro(recusa);
    if (recusa) return;
    setOcupado(true);
    const r = await gravarGastoNoCartao({ descricao: descricao.trim(), fornecedor: fornecedor.trim(), estorno, fatura_mes: preset.fatura_mes, rateio }, form, currentUser);
    setOcupado(false);
    if (r.erro) { setErro(r.erro); return; }
    await aoSalvar();
  };
  return (
    <JanelaDoCartao titulo={preset.fatura_mes ? `Lançar diferença na fatura de ${nomeDoMes(preset.fatura_mes)}` : 'Lançar gasto no cartão'} onClose={onClose}
      rodape={<><Botao onClick={onClose}>Cancelar</Botao><Botao variante="primario" onClick={() => void salvar()} disabled={ocupado}>{ocupado ? 'Salvando…' : 'Salvar'}</Botao></>}>
      <p className="acn-fcad-dica">{preset.fatura_mes ? 'Para o que o PDF do banco tem e o sistema não: anuidade, juros, IOF, compra que ninguém lançou, ou um estorno. Entra nesta fatura, qualquer que seja o dia.' : 'Para o que não passa pelo Compras: seguro, assinatura, cupom. Compra antiga com parcelas a vencer também: informe o dia em que ela foi feita.'}</p>
      {erro && <Faixa tom="erro">{erro}</Faixa>}
      {apoio?.erro && <Faixa tom="erro">{apoio.erro}</Faixa>}
      <div className="acn-cart-pag">
        <label>Tipo *
          <select className="acn-input" value={estorno ? 'estorno' : 'cobranca'} onChange={e => setEstorno(e.target.value === 'estorno')} disabled={ocupado}>
            <option value="cobranca">Cobrança</option>
            <option value="estorno">Estorno ou crédito</option>
          </select>
        </label>
      </div>
      <label className="acn-fcad-campo"><span>O que é *</span><input className="acn-input" value={descricao} onChange={e => setDescricao(e.target.value)} /></label>
      <label className="acn-fcad-campo"><span>Fornecedor</span><input className="acn-input" value={fornecedor} onChange={e => setFornecedor(e.target.value)} /></label>
      <CamposDoPagamento form={form} onChange={setForm} cartoes={cartoes} empresaDaCompra={null} verValores soCredito desabilitado={ocupado} semParcelas={estorno} />
      <CamposDoRateio apoio={apoio} dividir={dividir} partes={partes} centavos={centavos} prefixo="cart" onDividir={setDividir} onPartes={setPartes} />
    </JanelaDoCartao>
  );
}
