// A visão "Notas de serviço" da aba Contas a pagar (24/12/2026; decisões do Matheus Spinelli). A nota de serviço guardada vira título sozinha; aqui ficam as de prestador que já
// é pago por outro caminho, para o Financeiro ligar a uma conta que existe, dizer que é outra cobrança (criar o título) ou que não vira conta. Nada se apaga. A leitura vem da aba
// (ContasAPagarTela), que relê depois de cada mudança. Regras em NotasDeServicoAPagar.ts; o banco confere e grava.
import React, { useMemo, useState } from 'react';
import { mdiCheckDecagram, mdiCloseCircleOutline, mdiLinkVariant, mdiMagnify, mdiUndo, mdiPlus } from '@mdi/js';
import Icone from './Icone';
import { Botao, Chips, Faixa, Selo, type Tom } from './Interface';
import { confirmar, pedirTexto } from './Feedback';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { OPCOES_DO_FILTRO_DE_EMPRESA, rotuloDaEmpresa, TODAS_AS_EMPRESAS, type FiltroDeEmpresa } from './Empresas';
import { centavos, dataBR, formatarReais } from './ContasAPagar';
import { gravarNotaDeServico, type LeituraDaFila, type PedidoDaNota } from './ContasAPagarDados';
import {
  acoesDaNota, avisoDeValor, erroDoMotivoDaNota, filtrarFila, MOSTRAR_NA_FILA, nomeDaNotaDeServico, resumoDaFila, ROTULO_DO_MOSTRAR_NA_FILA, rotuloDaConta,
  type MostrarNaFila, type NotaNaFila,
} from './NotasDeServicoAPagar';
import type { UsuarioLogado } from './UsuarioLogado';

const LIMITE_NA_TELA = 300;
const reais = (v: number | null) => (v == null ? '—' : formatarReais(centavos(v)));
const formatarDoc = (d: string) => (d.length === 14 ? d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5') : d.length === 11 ? d.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4') : d);
const ROTULO_DO_PEDIDO: Record<string, string> = { solicitado: 'solicitado', em_analise: 'em análise', aceito: 'aceito', programado: 'programado' };

export function NotasDeServicoAPagarTela({ lida, carregando, empresa, setEmpresa, currentUser, onMudou, onReler, onAbrirTitulo }: {
  lida: LeituraDaFila | null; carregando: boolean; empresa: FiltroDeEmpresa; setEmpresa: (v: string) => void; currentUser: UsuarioLogado;
  onMudou: (texto: string, tom?: Tom) => void; onReler: () => void; onAbrirTitulo: (id: string) => void;
}) {
  const [mostrarTxt, setMostrar] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_pagar', chave: 'fila', padrao: 'esperando', validar: v => (MOSTRAR_NA_FILA as string[]).includes(v) });
  const [busca, setBusca] = useState('');
  const [escolhida, setEscolhida] = useState<Record<string, string>>({});
  const [ocupado, setOcupado] = useState('');
  const [erro, setErro] = useState<{ texto: string; reler: boolean } | null>(null);
  const mostrar = mostrarTxt as MostrarNaFila;
  const semLeitura = !lida?.lida;
  const todas = useMemo(() => lida?.lida?.notas ?? [], [lida]);
  const resumo = useMemo(() => resumoDaFila(todas), [todas]);
  const filtradas = useMemo(() => filtrarFila(todas, mostrar, busca, empresa), [todas, mostrar, busca, empresa]);

  // a conta já vem marcada só quando o valor bate com o líquido: o resto a pessoa escolhe
  const contaDe = (n: NotaNaFila): string => escolhida[n.chave] ?? (n.contas.find(c => n.valor_liquido != null && centavos(c.valor) === centavos(n.valor_liquido))?.id || '');

  const gravar = async (n: NotaNaFila, pedido: PedidoDaNota, feito: (numero: string | null) => string) => {
    setErro(null); setOcupado(n.chave);
    const r = await gravarNotaDeServico(n, pedido, currentUser);
    setOcupado('');
    if (!r.ok) { setErro({ texto: r.erro, reler: r.reler }); return; }
    onMudou(feito(r.numero));
  };

  const ligar = async (n: NotaNaFila) => {
    if (ocupado) return;
    const conta = n.contas.find(c => c.id === contaDe(n));
    if (!conta) { setErro({ texto: 'Escolha a conta para ligar. Nada foi gravado.', reler: false }); return; }
    const aviso = avisoDeValor(n, conta);
    if (aviso && !(await confirmar(`${aviso} Ligar ${nomeDaNotaDeServico(n)} à conta ${conta.numero} assim mesmo?`))) return;
    await gravar(n, { acao: 'ligar', titulo_id: conta.id }, numero => `${nomeDaNotaDeServico(n)} ligada à conta ${numero || conta.numero}.`);
  };

  const criar = async (n: NotaNaFila) => {
    if (ocupado) return;
    if (!(await confirmar(`Criar um título de ${reais(n.valor_liquido)} para ${nomeDaNotaDeServico(n)}? Faça só se for outra cobrança: o que já vem por pedido de pagamento ou conta lançada seria pago duas vezes.`))) return;
    await gravar(n, { acao: 'criar' }, numero => `Título ${numero || ''} criado para ${nomeDaNotaDeServico(n)}.`);
  };

  const dispensar = async (n: NotaNaFila) => {
    if (ocupado) return;
    const motivo = await pedirTexto(`Por que ${nomeDaNotaDeServico(n)} não vira conta a pagar? (ex.: paga no cartão, paga em dinheiro na hora.) Fica no histórico.`);
    if (motivo == null) return;
    const e = erroDoMotivoDaNota(motivo);
    if (e) { setErro({ texto: `${e} Nada foi gravado.`, reler: false }); return; }
    await gravar(n, { acao: 'dispensar', motivo: motivo.trim() }, () => `${nomeDaNotaDeServico(n)} não vira conta.`);
  };

  const desfazer = async (n: NotaNaFila) => {
    if (ocupado) return;
    if (!(await confirmar(n.situacao === 'ligada' ? `Desligar ${nomeDaNotaDeServico(n)} da conta ${n.conta?.numero || ''}? Ela volta a esperar.` : `${nomeDaNotaDeServico(n)} volta a esperar. Continuar?`))) return;
    await gravar(n, { acao: 'voltar', motivo: '' }, () => `${nomeDaNotaDeServico(n)} voltou para a fila.`);
  };

  return (
    <div className="acn-cap" data-notas-de-servico="1">
      <div className="acn-ajuda">A nota de serviço guardada <strong>vira título sozinha</strong>, pelo valor líquido. Ficam aqui as de prestador que <strong>já é pago por outro caminho</strong> (Serviços de terceiros, conta fixa ou conta lançada), para não pagar duas vezes: <strong>ligue</strong> à conta que já existe, diga que é <strong>outra cobrança</strong> ou que <strong>não vira conta</strong>.</div>
      {lida?.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={onReler}>Tentar de novo</Botao>}>Não foi possível ler as notas de serviço ({lida.erro}).</Faixa>}
      {erro && <Faixa tom="erro" acao={erro.reler ? <Botao pequeno onClick={() => { setErro(null); onReler(); }}>Ler de novo</Botao> : undefined}>{erro.texto}</Faixa>}

      <div className="acn-kpis">
        <div className="acn-kpi" data-kpi-nfse="esperando"><span className="rot"><i data-acn-familia={resumo.esperando ? 'atencao' : 'ok'} />Esperando você</span><span className="val acn-num">{semLeitura ? '—' : resumo.esperando}</span><span className="sub">{semLeitura ? 'sem leitura' : `${formatarReais(resumo.centavosEsperando)} em notas`}</span></div>
        <div className="acn-kpi" data-kpi-nfse="ligadas"><span className="rot">Ligadas a uma conta</span><span className="val acn-num">{semLeitura ? '—' : resumo.ligadas}</span><span className="sub">{semLeitura ? 'sem leitura' : 'já contadas na conta'}</span></div>
        <div className="acn-kpi" data-kpi-nfse="dispensadas"><span className="rot">Não viraram conta</span><span className="val acn-num">{semLeitura ? '—' : resumo.dispensadas}</span><span className="sub">{semLeitura ? 'sem leitura' : 'com o motivo'}</span></div>
      </div>

      <div className="acn-fcad-barra">
        <div className="acn-cmp-busca-geral"><Icone path={mdiMagnify} size={14} /><input className="acn-input" type="search" value={busca} onChange={e => setBusca(e.target.value)} aria-label="Buscar nota de serviço" placeholder="Prestador, CNPJ, número da nota, título…" /></div>
      </div>
      <div className="acn-fcad-barra">
        <Chips rotulo="Mostrar" ativo={mostrar} onChange={v => setMostrar(v)} itens={MOSTRAR_NA_FILA.map(m => ({ id: m, rotulo: ROTULO_DO_MOSTRAR_NA_FILA[m], contagem: semLeitura || m !== 'esperando' ? null : resumo.esperando || null }))} />
        <Chips rotulo="Quem deve" ativo={empresa} onChange={v => setEmpresa(v)} itens={OPCOES_DO_FILTRO_DE_EMPRESA.map(o => ({ id: o.id, rotulo: o.rotulo }))} />
      </div>
      {filtradas.length > LIMITE_NA_TELA && <Faixa tom="atencao">Mostrando as {LIMITE_NA_TELA} primeiras de {filtradas.length}. Use a busca.</Faixa>}

      <div className="acn-rolagem">
        <table className="acn-tabela acn-densa acn-cap-tabela acn-prev-tabela">
          <thead><tr><th>Nota</th><th>Prestador e situação</th><th className="acn-dir">Líquido</th><th>Ações</th></tr></thead>
          <tbody>
            {filtradas.slice(0, LIMITE_NA_TELA).map(n => {
              const a = acoesDaNota(n);
              const conta = n.contas.find(c => c.id === contaDe(n)) || null;
              const aviso = a.ligar ? avisoDeValor(n, conta) : n.situacao === 'ligada' ? avisoDeValor(n, n.conta) : '';
              const parada = !!ocupado;
              return (
                <tr key={n.chave} data-nota-de-servico={n.numero ?? ''}>
                  <td className="acn-nowrap"><strong>NFS-e {n.numero ?? '—'}</strong> <Selo familia="neutro" ponto={false}>{rotuloDaEmpresa(n.empresa)}</Selo>
                    <div className="acn-fraco">{dataBR(n.emissao_dia)}</div></td>
                  <td className="acn-fpro-desc">{n.prestador_nome}<div className="acn-fraco">{formatarDoc(n.prestador_doc)}{n.descricao ? ` · ${n.descricao.slice(0, 120)}` : ''}</div>
                    {n.cancelada && <div><Selo familia="erro" ponto={false}>Nota cancelada</Selo></div>}
                    {n.situacao === 'segurada' && <div>{n.motivo_segurada}</div>}
                    {n.situacao === 'segurada' && n.pedidos.map(p => <div key={p.numero} className="acn-fraco">Pedido de pagamento {p.numero} ({ROTULO_DO_PEDIDO[p.status] || p.status}, {reais(p.valor)}): quando o Financeiro aceitar, ligue a nota ao título dele.</div>)}
                    {n.situacao === 'ligada' && <div>Ligada à conta {n.conta ? <button type="button" className="acn-cap-link" onClick={() => onAbrirTitulo(n.conta!.id)}>{n.conta.numero}</button> : '—'}{n.conta ? ` (${reais(n.conta.valor)})` : ''} por {n.decidido_por || '—'}</div>}
                    {n.situacao === 'dispensada' && <div>Não vira conta, por {n.decidido_por || '—'}: {n.motivo}</div>}
                    {aviso && <div className="acn-txt-erro">{aviso}</div>}
                  </td>
                  <td className="acn-dir acn-num acn-nowrap">{reais(n.valor_liquido)}{!!n.total_retencoes && <div className="acn-fraco">retido {reais(n.total_retencoes)}</div>}</td>
                  <td><div className="acn-cap-nfse-acoes">
                    {a.ligar && <>
                      <select className="acn-input" aria-label={`Conta para ${nomeDaNotaDeServico(n)}`} value={contaDe(n)} onChange={e => setEscolhida(x => ({ ...x, [n.chave]: e.target.value }))} disabled={parada}>
                        <option value="">Escolha a conta…</option>
                        {n.contas.map(c => <option key={c.id} value={c.id}>{rotuloDaConta(c)}</option>)}
                      </select>
                      <Botao pequeno variante="primario" icone={mdiLinkVariant} onClick={() => ligar(n)} disabled={parada || !contaDe(n)}>{ocupado === n.chave ? 'Gravando…' : 'Ligar'}</Botao>
                    </>}
                    {a.criar && <Botao pequeno icone={mdiPlus} onClick={() => criar(n)} disabled={parada}>É outra: criar título</Botao>}
                    {a.dispensar && <Botao pequeno variante="discreto" icone={mdiCloseCircleOutline} onClick={() => dispensar(n)} disabled={parada}>Não vira conta…</Botao>}
                    {a.desfazer && <Botao pequeno variante="discreto" icone={mdiUndo} onClick={() => desfazer(n)} disabled={parada}>Desfazer</Botao>}
                  </div></td>
                </tr>
              );
            })}
            {!filtradas.length && <tr><td colSpan={4} className="acn-centro acn-fraco">{carregando ? 'Lendo as notas de serviço…' : semLeitura ? 'As notas de serviço não foram lidas.' : mostrar === 'esperando' ? <><Icone path={mdiCheckDecagram} size={14} /> Nenhuma nota esperando.</> : 'Nenhuma nota com esse filtro.'}</td></tr>}
          </tbody>
        </table>
      </div>
      {!semLeitura && empresa !== TODAS_AS_EMPRESAS && <div className="acn-fraco">Mostrando só {rotuloDaEmpresa(empresa)}. Os números do alto contam as duas.</div>}
    </div>
  );
}
