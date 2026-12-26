// A aba "Veículos" do Fiscal e do Financeiro (16/12/2026, pedido do setor financeiro): cada carro que chega com nota de remessa precisa sair com a nota de retorno.
// A baixa vem sozinha quando o XML do retorno é guardado no Conferidor de XML; enquanto isso, o número se digita aqui. Regras em FiscalVeiculos.ts.
// Visual novo (etapa 21, 26/12/2026): no Fiscal, Lista com o carro ao lado, ou Tabela. No Financeiro, que ainda não migrou (etapa 20), só a Tabela.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { mdiRefresh, mdiDownload } from '@mdi/js';
import { Botao, Faixa, Selo, Chips, MenuAcoes, hojeISO, diaBR, type Familia, type ItemMenu } from './Interface';
import { pedirTexto, mostrarAviso } from './Feedback';
import { baixarPlanilha } from './ExportarPlanilha';
import { AcoesVn, BarraVn, BuscaVn, DadosVn, SeloVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import type { TomVn } from './VisualNovoRegras';
import { useListaOuTabela } from './VisualNovoUso';
import { AbaFis, JanelaFis, SobreFis, VisoesFis } from './FiscalPecasVn';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { abrirOpPeloEndereco } from './OpNoEndereco';
import { LinkDeArquivo } from './ArquivoPrivadoTela';
import { OPCOES_DE_EMPRESA, OPCOES_DO_FILTRO_DE_EMPRESA, filtroDeEmpresaValido, passaNoFiltroDeEmpresa, type FiltroDeEmpresa } from './Empresas';
import {
  montarLinhas, opsSemRemessa, resumoDosVeiculos, porConcessionaria, passaNoMostrar, ordenarLinhas, combinaComABusca, textoDaLinha, diasDesde, chassiValido,
  erroDoRetornoDigitado, erroDoMotivoDoVeiculo, mostrarValido, MOSTRAR_VEICULOS, URGENTES, ROTULO_DA_SITUACAO, ROTULO_DA_NATUREZA,
  type LeituraDosVeiculos, type LinhaDeVeiculo, type Mostrar, type OpSemRemessa, type Situacao,
} from './FiscalVeiculos';
import { lerVeiculos, registrarNoControle, cancelarRegistroDoVeiculo, procurarOps, type OpAchada } from './FiscalVeiculosDados';
import type { UsuarioLogado } from './UsuarioLogado';

type Visao = 'veiculos' | 'sem_nota' | 'concessionarias';
const VISOES: { id: Visao; rotulo: string }[] = [{ id: 'veiculos', rotulo: 'Veículos' }, { id: 'sem_nota', rotulo: 'OPs sem nota' }, { id: 'concessionarias', rotulo: 'Por concessionária' }];
const NATUREZAS = [{ id: 'todas', rotulo: 'Todas as remessas' }, { id: 'industrializacao', rotulo: 'Industrialização' }, { id: 'demonstracao', rotulo: 'Demonstração' }, { id: 'outra', rotulo: 'Outras' }];
const FAMILIA: Record<Situacao, Familia> = { falta_faturada: 'erro', falta_cancelada: 'erro', em_posse: 'atencao', retornado: 'ok', remessa_cancelada: 'neutro' };
const TOM: Record<Situacao, TomVn> = { falta_faturada: 'ruim', falta_cancelada: 'ruim', em_posse: 'atencao', retornado: 'bom', remessa_cancelada: 'neutro' };

export default function FiscalVeiculosTela({ currentUser, tela }: { currentUser: UsuarioLogado; tela: 'fiscal' | 'financeiro' }) {
  const [lido, setLido] = useState<LeituraDosVeiculos | null>(null);
  const [erro, setErro] = useState('');
  const [lendo, setLendo] = useState(true);
  const [busca, setBusca] = useState('');
  const [retornoDe, setRetornoDe] = useState<LinhaDeVeiculo | null>(null);
  const [ligarDe, setLigarDe] = useState<LinhaDeVeiculo | null>(null);
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [ver, troca] = useListaOuTabela(tela, 'veiculos');
  const embutida = tela !== 'fiscal';
  const [visao, setVisao] = useFiltroNoEndereco({ tela, aba: 'veiculos', chave: 'visao', padrao: 'veiculos', validar: v => VISOES.some(x => x.id === v) });
  const mudarVisao = (v: string) => { setEscolhido(null); setVisao(v); };
  const [mostrar, setMostrar] = useFiltroNoEndereco({ tela, aba: 'veiculos', chave: 'mostrar', padrao: 'faltam', validar: mostrarValido });
  const [empresa, setEmpresa] = useFiltroNoEndereco({ tela, aba: 'veiculos', chave: 'empresa', padrao: 'todas', validar: filtroDeEmpresaValido });
  const [natureza, setNatureza] = useFiltroNoEndereco({ tela, aba: 'veiculos', chave: 'natureza', padrao: 'todas', validar: v => NATUREZAS.some(n => n.id === v) });

  const ler = useCallback(async () => {
    setLendo(true);
    const r = await lerVeiculos(null);
    setLendo(false);
    setErro(r.erro);
    if (r.dados) setLido(r.dados);
  }, []);
  useEffect(() => { void ler(); }, [ler]);

  const hoje = hojeISO();
  const linhas = useMemo(() => (lido ? ordenarLinhas(montarLinhas(lido)) : []), [lido]);
  const daEmpresa = useMemo(() => linhas.filter(l => passaNoFiltroDeEmpresa(l.empresa, empresa as FiltroDeEmpresa) && (natureza === 'todas' || l.natureza === natureza)), [linhas, empresa, natureza]);
  const resumo = useMemo(() => resumoDosVeiculos(daEmpresa), [daEmpresa]);
  const semNota = useMemo(() => (lido ? opsSemRemessa(lido, linhas).filter(o => passaNoFiltroDeEmpresa(o.op.empresa, empresa as FiltroDeEmpresa)) : []), [lido, linhas, empresa]);
  const visiveis = daEmpresa.filter(l => passaNoMostrar(l, mostrar as Mostrar) && combinaComABusca(busca, ...textoDaLinha(l)));
  const semNotaVisiveis = semNota.filter(o => combinaComABusca(busca, o.op.opl, o.op.cliente, o.op.chassi));
  const semNotaAbertas = semNota.filter(o => !o.semNotaId).length;

  const gravar = async (p: Record<string, string | null>, dito: string) => {
    const r = await registrarNoControle(p, currentUser);
    if (!r.ok) { mostrarAviso(r.erro, 'erro'); return false; }
    mostrarAviso(dito, 'ok');
    await ler();
    return true;
  };
  const tirar = async (id: string, pergunta: string) => {
    const motivo = await pedirTexto(pergunta + '\n\nEscreva o motivo:');
    if (motivo === null) return;
    const recusa = erroDoMotivoDoVeiculo(motivo);
    if (recusa) { mostrarAviso(recusa, 'erro'); return; }
    const r = await cancelarRegistroDoVeiculo(id, motivo.trim(), currentUser);
    if (!r.ok) { mostrarAviso(r.erro, 'erro'); return; }
    await ler();
  };
  const naoVeioNota = async (o: OpSemRemessa) => {
    const motivo = await pedirTexto(`OP ${o.op.opl}: a concessionária não enviou nota de remessa?\n\nEscreva o que aconteceu:`);
    if (motivo === null) return;
    const recusa = erroDoMotivoDoVeiculo(motivo);
    if (recusa) { mostrarAviso(recusa, 'erro'); return; }
    await gravar({ tipo: 'sem_remessa', op_id: o.op.id, motivo: motivo.trim() }, 'Anotado: esse carro veio sem nota.');
  };

  const menuDaLinha = (l: LinhaDeVeiculo): ItemMenu[] => [
    { rotulo: 'Informar o retorno', onClick: () => setRetornoDe(l), oculto: !!l.retorno || l.situacao === 'remessa_cancelada' },
    { rotulo: 'Tirar o retorno digitado', onClick: () => void tirar(l.retorno!.registroId, `Tirar o retorno nº ${l.retorno!.numero} do chassi ${l.chassi}?`), oculto: !l.retorno?.manual, perigo: true },
    { rotulo: 'Ligar a uma OP', onClick: () => setLigarDe(l), oculto: !!l.vinculoId },
    { rotulo: 'Desfazer a ligação à OP', onClick: () => void tirar(l.vinculoId, `Desfazer a ligação do chassi ${l.chassi} à OP ${l.op?.opl || ''}?`), oculto: !l.vinculoId, perigo: true },
    { rotulo: 'Tirar o anexo do controle', onClick: () => void tirar(l.registroId, 'Tirar esta nota anexada do controle? O arquivo continua nos anexos da OP.'), oculto: l.origem !== 'anexo', perigo: true },
  ];

  const planilha = async () => {
    await baixarPlanilha(`Veiculos_remessa_e_retorno_${hoje}`, [
      { nome: 'Veículos', colunas: ['Situação', 'Chassi', 'Empresa', 'Nota de remessa', 'Dia da remessa', 'Dias', 'Concessionária', 'Tipo', 'OP', 'Cliente', 'Nota de retorno', 'Dia do retorno', 'Nota de venda'].map(rotulo => ({ rotulo })),
        linhas: visiveis.map(l => [ROTULO_DA_SITUACAO[l.situacao], l.chassi, l.empresa, l.numero, diaBR(l.dia), diasDesde(l.dia, hoje) ?? '', l.emitente, ROTULO_DA_NATUREZA[l.natureza], l.op?.opl || '', l.op?.cliente || '', l.retorno?.numero || '', l.retorno ? diaBR(l.retorno.dia) : '', l.op?.numero_nf || '']) },
      { nome: 'OPs sem nota', colunas: ['OP', 'Cliente', 'Chassi', 'Etapa', 'Anotação'].map(rotulo => ({ rotulo })), linhas: semNota.map(o => [o.op.opl, o.op.cliente, o.op.chassi, o.op.status, o.motivo]) },
    ]);
  };

  const cartao = (rot: string, val: number, sub: string, destino: Mostrar, alerta = false) => (
    <button type="button" className={'acn-kpi clicavel acn-fveic-kpi' + (alerta && val ? ' acn-fveic-alerta' : '')} onClick={() => { if (visao !== 'veiculos') mudarVisao('veiculos'); setMostrar(destino); }}>
      <span className="rot">{rot}</span><span className="val">{lido ? val : '—'}</span><span className="sub">{sub}</span>
    </button>
  );
  const linkOp = (opl: string) => <button type="button" className="acn-fveic-op" onClick={() => abrirOpPeloEndereco(opl)}>{opl}</button>;

  const botaoSemNota = (o: OpSemRemessa, pequeno = true) => (o.semNotaId
    ? <Botao pequeno={pequeno} onClick={() => void tirar(o.semNotaId, `Desfazer a anotação de que a OP ${o.op.opl} veio sem nota?`)}>Desfazer</Botao>
    : <Botao pequeno={pequeno} onClick={() => void naoVeioNota(o)}>Não veio nota</Botao>);
  const naLista = !embutida && ver === 'lista' && visao !== 'concessionarias';
  const vazio = (nada: string) => (lendo ? 'Lendo…' : erro ? 'Sem leitura.' : nada);
  const remessaHa = (l: LinhaDeVeiculo) => (!URGENTES.includes(l.situacao) && l.situacao !== 'em_posse' ? '' : `há ${diasDesde(l.dia, hoje) ?? '?'} dia(s)`);
  const ajuda = <p className="acn-fcad-dica">Cada carro que chega com nota de remessa precisa sair com a nota de retorno. A baixa vem sozinha quando o XML do retorno é guardado no Conferidor de XML; antes disso, informe o número aqui.</p>;
  const ajudaSemNota = <p className="acn-fcad-dica">OPs de adaptação na matriz com chassi e nenhuma nota de remessa no sistema. É só um aviso: às vezes a concessionária não envia. Se a nota existe, anexe-a na janela da OP ou guarde o XML em Notas de entrada.</p>;
  const cartoes = (
    <div className="acn-kpis">
      {cartao('Carros com remessa', resumo.recebidos, `${resumo.comRetorno} já com retorno`, 'todas')}
      {cartao('Falta o retorno', resumo.faltam, 'ainda sem nota de devolução', 'faltam')}
      {cartao('Saiu sem retorno', resumo.urgentes, 'OP faturada ou cancelada', 'urgentes', true)}
      {cartao('Remessa sem OP', resumo.semOp, 'ligue à OP', 'sem_op')}
    </div>
  );

  return (
    <AbaFis className="acn-fveic" embutida={embutida} rola={!naLista} aberta={!!escolhido}
      visoes={<VisoesFis rotulo="Visão" ativo={visao} onChange={mudarVisao} itens={VISOES.map(v => ({ ...v, contagem: v.id === 'sem_nota' && semNotaAbertas ? semNotaAbertas : null }))} />}
      barra={<BarraVn direita={<>
        <Botao pequeno icone={mdiRefresh} onClick={() => void ler()} disabled={lendo}>{lendo ? 'Lendo…' : 'Atualizar'}</Botao>
        <Botao pequeno icone={mdiDownload} onClick={() => void planilha()} disabled={!lido}>Planilha</Botao>
        {!embutida && visao !== 'concessionarias' && troca}
      </>}>
        <BuscaVn valor={busca} onChange={setBusca} dica="Buscar chassi, OP, cliente ou nota" />
        {visao !== 'sem_nota' && <select className="acn-input acn-select-mini" aria-label="Tipo de remessa" value={natureza} onChange={e => setNatureza(e.target.value)}>{NATUREZAS.map(n => <option key={n.id} value={n.id}>{n.rotulo}</option>)}</select>}
        <Chips rotulo="Empresa" ativo={empresa} onChange={setEmpresa} itens={[...OPCOES_DO_FILTRO_DE_EMPRESA]} />
        {visao === 'veiculos' && <Chips rotulo="Mostrar" ativo={mostrar} onChange={setMostrar} itens={MOSTRAR_VEICULOS.map(m => ({ ...m, contagem: m.id === 'urgentes' && resumo.urgentes ? resumo.urgentes : null }))} />}
        {naLista && lido && <p className="acn-fis-resumo">{resumo.recebidos} carros com remessa, {resumo.comRetorno} já com retorno · {resumo.faltam} sem retorno · {resumo.urgentes} saíram sem retorno · {resumo.semOp} sem OP</p>}
      </BarraVn>}
      faixas={erro && <Faixa tom="erro" acao={<Botao pequeno onClick={() => void ler()}>Tentar de novo</Botao>}>Não foi possível ler o controle dos veículos: {erro}</Faixa>}>

      {naLista && visao === 'veiculos' && (
        <ListaDetalhe<LinhaDeVeiculo> itens={visiveis} chave={l => l.id} escolhido={escolhido} onEscolher={setEscolhido} rotulo="lista de carros"
          linha={l => <ItemVn codigo={l.chassi} selo={<SeloVn tom={TOM[l.situacao]}>{ROTULO_DA_SITUACAO[l.situacao]}</SeloVn>} titulo={l.emitente || '—'}
            sub={[`nota ${l.numero || '—'} de ${diaBR(l.dia) || 'sem dia'}`, remessaHa(l), l.op ? l.op.opl : 'sem OP', l.retorno ? `retorno ${l.retorno.numero}` : ''].filter(Boolean).join(' · ')} />}
          detalhe={visto => { const l = linhas.find(x => x.id === visto.id) ?? visto; return (<>
            <TituloVn selos={<><SeloVn tom={TOM[l.situacao]}>{ROTULO_DA_SITUACAO[l.situacao]}</SeloVn>{!l.op && <SeloVn tom="atencao">Sem OP</SeloVn>}</>} sub={l.emitente || undefined}>{l.chassi}</TituloVn>
            <DadosVn dados={[
              { rotulo: 'Nota de remessa', valor: <>nº {l.numero || '—'}<small>{[diaBR(l.dia) || 'sem dia', l.empresa, ROTULO_DA_NATUREZA[l.natureza], remessaHa(l), l.origem === 'anexo' && 'anexada na OP'].filter(Boolean).join(' · ')}</small></> },
              { rotulo: 'Nota de retorno', valor: l.retorno ? <>nº {l.retorno.numero}<small>{diaBR(l.retorno.dia)}{l.retorno.manual && ` · digitado por ${l.retorno.por || '—'}`}</small></> : '—' },
              { rotulo: 'Nota de venda', valor: l.op?.numero_nf || '—' },
              { rotulo: 'OP', valor: l.op ? <>{linkOp(l.op.opl)}<small>{l.op.cliente}{l.outrasOps > 0 && ` · +${l.outrasOps} OP(s) com este chassi`}</small></> : '—' },
            ]} />
            {l.arquivo && <p><LinkDeArquivo valor={l.arquivo} nome={`remessa-${l.numero || l.chassi}`}>ver arquivo</LinkDeArquivo></p>}
            <AcoesVn>{menuDaLinha(l).filter(m => !m.oculto).map((m, n) => <Botao key={String(m.rotulo)} variante={m.perigo ? 'perigo-sec' : n === 0 ? 'primario' : 'secundario'} onClick={m.onClick}>{m.rotulo}</Botao>)}</AcoesVn>
          </>); }}
          aviso={!visiveis.length && <div className="acn-empty">{vazio('Nenhum carro nesta lista.')}</div>}
          semEscolha={<div className="acn-pcp-inicio">{ajuda}{cartoes}</div>}
          ferramentas={<SobreFis>{ajuda}{cartoes}</SobreFis>} />
      )}
      {naLista && visao === 'sem_nota' && (
        <ListaDetalhe<OpSemRemessa> itens={semNotaVisiveis} chave={o => o.op.id} escolhido={escolhido} onEscolher={setEscolhido} rotulo="lista de OPs"
          linha={o => <ItemVn codigo={o.op.opl} selo={<>{o.semNotaId && <SeloVn>Veio sem nota</SeloVn>}{o.chassiRuim && <SeloVn tom="atencao">Chassi incompleto</SeloVn>}</>} titulo={o.op.cliente || '—'} sub={[o.op.chassi, o.op.status].filter(Boolean).join(' · ')} />}
          detalhe={visto => { const o = semNota.find(x => x.op.id === visto.op.id) ?? visto; return (<>
            <TituloVn selos={o.semNotaId ? <SeloVn>Veio sem nota</SeloVn> : <SeloVn tom="atencao">Sem nota de remessa</SeloVn>} sub={o.op.cliente || undefined}>{linkOp(o.op.opl)}</TituloVn>
            <DadosVn dados={[{ rotulo: 'Chassi', valor: <>{o.op.chassi}{o.chassiRuim && <small>Chassi incompleto</small>}</>, tom: o.chassiRuim ? 'atencao' : undefined }, { rotulo: 'Etapa', valor: o.op.status }, { rotulo: 'Anotação', valor: o.semNotaId ? <>{o.motivo}<small>{o.por}</small></> : '—' }]} />
            <AcoesVn>{botaoSemNota(o, false)}</AcoesVn>
          </>); }}
          aviso={!semNotaVisiveis.length && <div className="acn-empty">{vazio('Nenhuma OP nesta lista.')}</div>}
          semEscolha={<div className="acn-pcp-inicio">{ajudaSemNota}{cartoes}</div>}
          ferramentas={<SobreFis>{ajudaSemNota}{cartoes}</SobreFis>} />
      )}

      {!naLista && <>{ajuda}{cartoes}</>}
      {!naLista && visao === 'veiculos' && (
          <div className="acn-rolagem">
            <table className="acn-tabela acn-densa">
              <thead><tr><th>Situação</th><th>Chassi</th><th>Nota de remessa</th><th>Concessionária</th><th>OP</th><th>Nota de retorno</th><th>Nota de venda</th><th>Ações</th></tr></thead>
              <tbody>
                {visiveis.map(l => (
                  <tr key={l.id}>
                    <td><Selo familia={FAMILIA[l.situacao]}>{ROTULO_DA_SITUACAO[l.situacao]}</Selo></td>
                    <td className="acn-fcad-mono">{l.chassi}</td>
                    <td>
                      <div>nº {l.numero || '—'} · {diaBR(l.dia) || 'sem dia'}{l.empresa && ` · ${l.empresa}`}</div>
                      <div className="acn-fraco">{ROTULO_DA_NATUREZA[l.natureza]}{!URGENTES.includes(l.situacao) && l.situacao !== 'em_posse' ? '' : ` · há ${diasDesde(l.dia, hoje) ?? '?'} dia(s)`}{l.origem === 'anexo' && ' · anexada na OP'}</div>
                      {l.arquivo && <LinkDeArquivo valor={l.arquivo} nome={`remessa-${l.numero || l.chassi}`}>ver arquivo</LinkDeArquivo>}
                    </td>
                    <td>{l.emitente || '—'}</td>
                    <td>{l.op ? <>{linkOp(l.op.opl)}<div className="acn-fraco">{l.op.cliente}</div>{l.outrasOps > 0 && <div className="acn-fraco">+{l.outrasOps} OP(s) com este chassi</div>}</> : <Selo familia="atencao" ponto={false}>Sem OP</Selo>}</td>
                    <td>{l.retorno ? <><div>nº {l.retorno.numero} · {diaBR(l.retorno.dia)}</div>{l.retorno.manual && <div className="acn-fraco">digitado por {l.retorno.por || '—'}</div>}</> : '—'}</td>
                    <td>{l.op?.numero_nf || '—'}</td>
                    <td><MenuAcoes itens={menuDaLinha(l)} /></td>
                  </tr>
                ))}
                {!visiveis.length && <tr><td colSpan={8} className="acn-centro acn-fraco">{lendo ? 'Lendo…' : erro ? 'Sem leitura.' : 'Nenhum carro nesta lista.'}</td></tr>}
              </tbody>
            </table>
          </div>
      )}

      {!naLista && visao === 'sem_nota' && (
        <>
          {ajudaSemNota}
          <div className="acn-rolagem">
            <table className="acn-tabela acn-densa">
              <thead><tr><th>OP</th><th>Cliente</th><th>Chassi</th><th>Etapa</th><th>Anotação</th><th>Ações</th></tr></thead>
              <tbody>
                {semNotaVisiveis.map(o => (
                  <tr key={o.op.id}>
                    <td>{linkOp(o.op.opl)}</td><td>{o.op.cliente || '—'}</td>
                    <td className="acn-fcad-mono">{o.op.chassi}{o.chassiRuim && <div><Selo familia="atencao" ponto={false}>Chassi incompleto</Selo></div>}</td>
                    <td>{o.op.status}</td>
                    <td>{o.semNotaId ? <span>{o.motivo}<span className="acn-fraco"> ({o.por})</span></span> : '—'}</td>
                    <td>{botaoSemNota(o)}</td>
                  </tr>
                ))}
                {!semNotaVisiveis.length && <tr><td colSpan={6} className="acn-centro acn-fraco">{lendo ? 'Lendo…' : erro ? 'Sem leitura.' : 'Nenhuma OP nesta lista.'}</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}

      {visao === 'concessionarias' && (
        <div className="acn-rolagem">
          <table className="acn-tabela acn-densa">
            <thead><tr><th>Concessionária</th><th>Carros com remessa</th><th>Com retorno</th><th>Falta o retorno</th><th>Saiu sem retorno</th></tr></thead>
            <tbody>
              {porConcessionaria(daEmpresa).filter(g => combinaComABusca(busca, g.nome)).map(g => (
                <tr key={g.nome}>
                  <td>{g.nome}</td><td className="acn-fcad-num">{g.recebidos}</td><td className="acn-fcad-num">{g.comRetorno}</td><td className="acn-fcad-num">{g.faltam}</td>
                  <td className="acn-fcad-num">{g.urgentes ? <Selo familia="erro" ponto={false}>{g.urgentes}</Selo> : 0}</td>
                </tr>
              ))}
              {!daEmpresa.length && <tr><td colSpan={5} className="acn-centro acn-fraco">{lendo ? 'Lendo…' : erro ? 'Sem leitura.' : 'Nenhuma remessa guardada.'}</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {retornoDe && <ModalDoRetorno linha={retornoDe} hoje={hoje} onClose={() => setRetornoDe(null)} aoSalvar={async (numero, dia, emp) => {
        if (await gravar({ tipo: 'retorno', chassi: retornoDe.chassi, remessa_chave: retornoDe.chave || null, empresa: emp, numero, dia }, 'Retorno registrado.')) setRetornoDe(null);
      }} />}
      {ligarDe && <ModalDeLigar linha={ligarDe} onClose={() => setLigarDe(null)} aoLigar={async opId => {
        if (await gravar({ tipo: 'vinculo_op', chassi: ligarDe.chassi, remessa_chave: ligarDe.chave || null, op_id: opId }, 'Carro ligado à OP.')) setLigarDe(null);
      }} />}
    </AbaFis>
  );
}

function ModalDoRetorno({ linha, hoje, onClose, aoSalvar }: { linha: LinhaDeVeiculo; hoje: string; onClose: () => void; aoSalvar: (numero: string, dia: string, empresa: string) => Promise<void> }) {
  const [numero, setNumero] = useState('');
  const [dia, setDia] = useState(hoje);
  const [empresa, setEmpresa] = useState(linha.empresa);
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const salvar = async () => {
    if (ocupado) return;
    const recusa = erroDoRetornoDigitado({ numero, dia, empresa }, hoje);
    setErro(recusa);
    if (recusa) return;
    setOcupado(true);
    await aoSalvar(numero.trim(), dia, empresa);
    setOcupado(false);
  };
  return (
    <JanelaFis pequena titulo={`Nota de retorno · ${linha.chassi}`} onClose={onClose}
      rodape={<><Botao onClick={onClose}>Cancelar</Botao><Botao variante="primario" onClick={() => void salvar()} disabled={ocupado}>{ocupado ? 'Salvando…' : 'Salvar'}</Botao></>}>
      <p className="acn-fcad-dica">Remessa nº {linha.numero || '—'} de {linha.emitente || 'concessionária'}.</p>
      {erro && <Faixa tom="erro">{erro}</Faixa>}
      <label className="acn-fcad-campo"><span>Número da nota de retorno</span><input className="acn-input" value={numero} onChange={e => setNumero(e.target.value)} inputMode="numeric" autoFocus /></label>
      <label className="acn-fcad-campo"><span>Dia da nota</span><input className="acn-input" type="date" value={dia} max={hoje} onChange={e => setDia(e.target.value)} /></label>
      <label className="acn-fcad-campo"><span>Empresa que emitiu</span>
        <select className="acn-input" value={empresa} onChange={e => setEmpresa(e.target.value)}>
          <option value="">Escolha…</option>
          {OPCOES_DE_EMPRESA.map(o => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
        </select>
      </label>
    </JanelaFis>
  );
}

function ModalDeLigar({ linha, onClose, aoLigar }: { linha: LinhaDeVeiculo; onClose: () => void; aoLigar: (opId: string) => Promise<void> }) {
  const [busca, setBusca] = useState(linha.chassi.slice(-6));
  const [achado, setAchado] = useState<{ termo: string; ops: OpAchada[]; erro: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => {
    let vale = true;   // a resposta atrasada de uma busca antiga não passa por cima da nova
    const espera = setTimeout(() => { void procurarOps(busca).then(r => { if (vale) setAchado({ termo: busca, ...r }); }); }, 350);
    return () => { vale = false; clearTimeout(espera); };
  }, [busca]);
  const curta = busca.trim().length < 3;
  const procurando = !curta && achado?.termo !== busca;
  const achadas = curta || procurando ? [] : achado?.ops || [];
  const escolher = async (id: string) => { if (ocupado) return; setOcupado(true); await aoLigar(id); setOcupado(false); };
  return (
    <JanelaFis titulo={`Ligar a uma OP · ${linha.chassi}`} onClose={onClose} rodape={<Botao onClick={onClose}>Fechar</Botao>}>
      <p className="acn-fcad-dica">Procure pelo número da OP, pelo cliente ou pelo chassi (3 letras ou mais). {!chassiValido(linha.chassi) && 'O chassi da nota está incompleto.'}</p>
      {!procurando && achado?.erro && <Faixa tom="erro">Não foi possível procurar a OP: {achado.erro}</Faixa>}
      <input className="acn-input acn-fis-larga" placeholder="Buscar OP, cliente ou chassi" aria-label="Buscar OP, cliente ou chassi" value={busca} onChange={e => setBusca(e.target.value)} data-acn-nao-suja autoFocus />
      <ul className="acn-fveic-ops">
        {achadas.map(o => (
          <li key={o.id}>
            <span><strong>{o.opl}</strong> {o.cliente} <span className="acn-fcad-mono">{o.chassi}</span></span>
            <Botao pequeno onClick={() => void escolher(o.id)} disabled={ocupado} data-acn-imediato>Ligar</Botao>
          </li>
        ))}
        {!achadas.length && <li className="acn-fraco">{curta ? 'Digite ao menos 3 letras.' : procurando ? 'Procurando…' : achado?.erro ? 'Sem leitura.' : 'Nenhuma OP encontrada.'}</li>}
      </ul>
    </JanelaFis>
  );
}
