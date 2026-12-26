// O Conferidor de XML do Fiscal (preparação do módulo fiscal, 26/11/2026): a pessoa solta os XMLs de notas já emitidas e a tela diz o que está errado, pelas regras da
// especificação do Fiscal (FiscalXml.ts). Os arquivos são lidos no próprio navegador e NADA sai do computador a menos que a pessoa clique em "Guardar no arquivo" (aba Notas emitidas):
// só aí as notas vão para o banco da empresa (fiscal_guardar), que não regrava o que já estava guardado.
// Visual novo (etapa 21, 26/12/2026): Lista, com os achados da nota ao lado, ou Tabela.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { mdiDownload, mdiFileUploadOutline, mdiDeleteOutline, mdiArchiveArrowDownOutline } from '@mdi/js';
import Icone from './Icone';
import { Botao, Faixa, Selo, Chips, type Tom } from './Interface';
import { combinaBusca } from './SearchUtils';
import { baixarPlanilha } from './ExportarPlanilha';
import { lerEmitentes, guardarNoArquivo } from './FiscalDados';
import { podeEditarCadastroFiscal, podeVerValores } from './utils/permissoes';
import { lerArquivoFiscal, montarLote, conferirNota, conferirLote, chavesCanceladas, NOMES_DAS_REGRAS } from './FiscalXml';
import FiscalLevantamentoTela from './FiscalLevantamentoTela';
import type { UsuarioLogado } from './UsuarioLogado';
import { BarraVn, BuscaVn, DadosVn, ParteVn, SeloVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { useListaOuTabela } from './VisualNovoUso';
import { AbaFis, VisoesFis } from './FiscalPecasVn';
import type { Livre } from './LivreTipos';
import type { Achado, Arquivo, EmitenteCadastrado } from './FiscalXml';
import type { FiscalEmitente } from './FiscalRegras';

const LIMITE_NA_TELA = 300;
const BLOCO = 25;           // arquivos lidos por vez, para a tela não congelar com milhares de XMLs

const dinheiro = (v: number | null) => (v == null ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
const dataCurta = (iso: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : (iso || '—'); };

/** O conjunto de arquivos é o primeiro da lista: no celular é por ele que se chega ao resumo, aos achados do conjunto e ao Guardar. */
const CONJUNTO = 'conjunto';

const Achados = ({ lista }: { lista: Achado[] }) => (
  <div className="acn-fcad-resultado">
    {lista.map((a, i) => (
      <div key={i} className={'acn-fcad-achado ' + (a.nivel === 'bloqueia' ? 'acn-fcad-achado-b' : 'acn-fcad-achado-a')}>
        <Selo familia={a.nivel === 'bloqueia' ? 'erro' : 'atencao'} ponto={false}>{a.nivel === 'bloqueia' ? 'Bloqueia' : 'Alerta'}</Selo>
        <span><strong>{NOMES_DAS_REGRAS[a.regra] || a.regra}.</strong> {a.texto}</span>
      </div>
    ))}
  </div>
);

export default function FiscalConferidorTela({ currentUser }: { currentUser: UsuarioLogado }) {
  const [arquivos, setArquivos] = useState<(Arquivo & { xml?: string })[]>([]);       // o que foi lido (nota, evento, inutilização, outro)
  const [emitentes, setEmitentes] = useState<EmitenteCadastrado[]>([]);
  const [erroEmit, setErroEmit] = useState('');
  const [progresso, setProgresso] = useState<{ feitos: number; total: number } | null>(null);
  const [sobre, setSobre] = useState(false);
  const [filtro, setFiltro] = useState('todas');
  const [busca, setBusca] = useState('');
  const [visao, setVisao] = useState('conferencia');   // Conferência das notas ou Levantamento do histórico (27/11/2026)
  const [guardando, setGuardando] = useState<{ feitas: number; total: number } | null>(null);
  const [guardou, setGuardou] = useState<{ tom: Tom; texto: string } | null>(null);
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const [ver, troca] = useListaOuTabela('fiscal', 'conferidor');
  const entrada = useRef<HTMLInputElement>(null);
  const cancelar = useRef(false);

  useEffect(() => {
    lerEmitentes().then(r => { setEmitentes((r.lista || []).filter((e) => e.ativo !== false).map((e) => ({ cnpj: e.cnpj, crt: e.crt, codigo: e.codigo })) as EmitenteCadastrado[]); setErroEmit(r.erro || ''); });
  }, []);

  const ler = async (lista: File[]) => {
    const xmls = lista.filter(f => /\.xml$/i.test(f.name));
    if (!xmls.length) return;
    cancelar.current = false;
    setProgresso({ feitos: 0, total: xmls.length });
    const lidos: (Arquivo & { xml?: string })[] = [];
    for (let i = 0; i < xmls.length; i += BLOCO) {
      if (cancelar.current) break;
      const bloco = xmls.slice(i, i + BLOCO);
      const textos = await Promise.all(bloco.map(f => f.text().then(t => ({ f, t })).catch(() => ({ f, t: null as string | null }))));
      for (const { f, t } of textos) lidos.push(t == null ? { tipo: 'outro', arquivo: f.name, motivo: 'não foi possível ler o arquivo' } : { ...lerArquivoFiscal(f.name, t), xml: t });   // o texto fica junto: é o que "Guardar no arquivo" envia
      setProgresso({ feitos: Math.min(i + BLOCO, xmls.length), total: xmls.length });
      await new Promise(r => setTimeout(r, 0));   // devolve a vez à tela entre um bloco e outro
    }
    setArquivos(a => [...a, ...lidos]);
    setProgresso(null);
    setGuardou(null);
  };

  const soltar = (e: React.DragEvent) => { e.preventDefault(); setSobre(false); ler([...e.dataTransfer.files]); };

  // a conferência é derivada: nada é guardado além dos arquivos lidos
  const lote = useMemo(() => montarLote(arquivos), [arquivos]);
  const canceladas = useMemo(() => chavesCanceladas(lote.eventos), [lote]);
  const achadosDoLote = useMemo(() => (arquivos.length ? conferirLote(lote) : []), [lote, arquivos.length]);
  const linhas = useMemo(() => { const vezes = new Map<string, number>(); return lote.notas.map(n => {
    const achados = conferirNota(n, emitentes);
    const base = n.chave || n.arquivo, vez = vezes.get(base) ?? 0; vezes.set(base, vez + 1);   // o mesmo XML solto duas vezes são duas linhas
    return { id: vez ? `${base}#${vez}` : base, n, achados, bloqueios: achados.filter(a => a.nivel === 'bloqueia').length, alertas: achados.filter(a => a.nivel === 'alerta').length, cancelada: canceladas.has(n.chave) };
  }); }, [lote, emitentes, canceladas]);

  const resumo = useMemo(() => ({
    arquivos: arquivos.length, notas: linhas.length,
    comBloqueio: linhas.filter(l => l.bloqueios).length,
    soAlerta: linhas.filter(l => !l.bloqueios && l.alertas).length,
    limpas: linhas.filter(l => !l.bloqueios && !l.alertas).length,
    eventos: lote.eventos.length, ilegiveis: lote.outros.length,
  }), [arquivos.length, linhas, lote]);

  const filtradas = useMemo(() => linhas.filter(l => {
    if (filtro === 'bloqueio' && !l.bloqueios) return false;
    if (filtro === 'alerta' && (l.bloqueios || !l.alertas)) return false;
    if (filtro === 'limpas' && (l.bloqueios || l.alertas)) return false;
    return !busca.trim() || combinaBusca([l.n.numero, l.n.chave, l.n.destNome, l.n.destDoc, l.n.emitNome, l.n.natOp, l.achados.map(a => a.texto).join(' ')].join(' '), busca);
  }), [linhas, filtro, busca]);

  const exportar = async () => {
    await baixarPlanilha('Conferencia_de_XML', [
      { nome: 'Notas', colunas: [{ rotulo: 'Número' }, { rotulo: 'Série' }, { rotulo: 'Emissão', largura: 12 }, { rotulo: 'Emitente', largura: 30 }, { rotulo: 'Destinatário', largura: 34 }, { rotulo: 'Valor', formato: 'moeda' }, { rotulo: 'Situação', largura: 14 }, { rotulo: 'Bloqueios', formato: 'inteiro' }, { rotulo: 'Alertas', formato: 'inteiro' }, { rotulo: 'Chave', largura: 46 }],
        linhas: linhas.map(l => [l.n.numero, l.n.serie, dataCurta(l.n.emissao), l.n.emitNome, l.n.destNome, l.n.valorNF ?? 0, l.cancelada ? 'Cancelada' : (l.n.autorizada === false ? 'Não autorizada' : 'Emitida'), l.bloqueios, l.alertas, l.n.chave]) },
      { nome: 'Achados', colunas: [{ rotulo: 'Nota' }, { rotulo: 'Série' }, { rotulo: 'Nível' }, { rotulo: 'Regra', largura: 34 }, { rotulo: 'O que foi achado', largura: 90 }],
        linhas: [
          ...achadosDoLote.map(a => ['(lote)', '', a.nivel === 'bloqueia' ? 'Bloqueia' : 'Alerta', NOMES_DAS_REGRAS[a.regra] || a.regra, a.texto]),
          ...linhas.flatMap(l => l.achados.map(a => [l.n.numero, l.n.serie, a.nivel === 'bloqueia' ? 'Bloqueia' : 'Alerta', NOMES_DAS_REGRAS[a.regra] || a.regra, a.texto])),
        ] },
    ]);
  };

  const limpar = () => { cancelar.current = true; setArquivos([]); setProgresso(null); setBusca(''); setFiltro('todas'); setGuardou(null); setEscolhida(null); };

  const podeGuardar = podeEditarCadastroFiscal(currentUser) && podeVerValores(currentUser);
  const guardar = async () => {
    if (guardando || !podeGuardar) return;
    setGuardou(null); setGuardando({ feitas: 0, total: 1 });
    const r = await guardarNoArquivo(lote, emitentes, currentUser, (feitas, total) => setGuardando({ feitas, total }));
    setGuardando(null);
    const t = r.totais;
    const partes = [t.novas && `${t.novas} nota(s) nova(s)`, t.atualizadas && `${t.atualizadas} atualizada(s) com o protocolo`, t.repetidas && `${t.repetidas} já estava(m) guardada(s)`,
      t.eventos_novos && `${t.eventos_novos} evento(s)`, t.inutilizacoes_novas && `${t.inutilizacoes_novas} inutilização(ões)`, t.semDado && `${t.semDado} arquivo(s) sem chave ou número que não puderam ser guardados`].filter(Boolean);
    if (!r.ok) setGuardou({ tom: 'erro', texto: `${r.parcial ? 'A gravação parou no meio: ' : 'Falha ao guardar: '}${r.erro}${r.parcial ? ' O que já foi guardado fica; é só repetir (o que já está no arquivo não é regravado).' : ''} ${partes.length ? 'Até aqui: ' + partes.join(', ') + '.' : ''}` });
    else setGuardou({ tom: t.semDado ? 'atencao' : 'ok', texto: partes.length ? 'Guardado no arquivo: ' + partes.join(', ') + '.' : 'Nada novo para guardar.' });
  };

  type Linha = (typeof linhas)[number];
  const chaveDaLinha = (l: Linha) => l.id;
  const temArquivos = arquivos.length > 0, conferindo = temArquivos && visao === 'conferencia', naLista = conferindo && ver === 'lista';
  const situacao = (l: Linha) => (l.cancelada ? <SeloVn>Cancelada</SeloVn> : l.n.autorizada === false ? <SeloVn tom="atencao">Não autorizada</SeloVn> : <SeloVn tom="bom">Emitida</SeloVn>);
  const semNota = lote.notas.length ? 'Nenhuma nota com esse filtro.' : 'Nenhuma nota entre os arquivos lidos (só eventos ou inutilizações).';
  const limite = filtradas.length > LIMITE_NA_TELA && <Faixa tom="atencao">Mostrando as primeiras {LIMITE_NA_TELA} de {filtradas.length} notas. Use a busca ou os filtros; a planilha leva todas.</Faixa>;

  // com arquivos lidos, a área de soltar encolhe para uma linha
  const areaDeSoltar = (
    <div className="acn-fcad-soltar" data-sobre={sobre ? '1' : '0'} data-compacta={temArquivos ? '' : undefined}
      onDragOver={e => { e.preventDefault(); setSobre(true); }} onDragLeave={() => setSobre(false)} onDrop={soltar}>
      <Icone path={mdiFileUploadOutline} size={temArquivos ? 20 : 28} />
      <div>{temArquivos ? <><strong>Solte mais arquivos .xml aqui</strong> ou escolha no computador</> : <><strong>Solte os arquivos .xml aqui</strong> ou escolha no computador</>}</div>
      <input ref={entrada} className="acn-fcad-arquivo" type="file" accept=".xml,text/xml,application/xml" multiple aria-label="Escolher arquivos XML"
        onChange={e => { ler([...(e.target.files || [])]); e.target.value = ''; }} />
      <div className="acn-fcad-acoes">
        <Botao pequeno={temArquivos} variante={temArquivos ? 'secundario' : 'primario'} disabled={!!progresso} onClick={() => entrada.current?.click()}>Escolher arquivos</Botao>
        {(temArquivos || progresso) && <Botao pequeno={temArquivos} icone={mdiDeleteOutline} onClick={limpar}>Limpar</Botao>}
      </div>
      {progresso && (
        <div role="status" className="acn-fcad-prog">
          <div className="acn-fcad-barra-prog"><i style={{ width: `${Math.round(progresso.feitos / progresso.total * 100)}%` }} /></div>
          <div className="acn-fcad-dica">Lendo {progresso.feitos} de {progresso.total}…</div>
        </div>
      )}
    </div>
  );

  // com uma nota aberta ao lado, o resultado de Guardar e os arquivos não lidos vão para o alto
  const recados = (<>
    {guardou && <Faixa tom={guardou.tom}>{guardou.texto}</Faixa>}
    {lote.outros.length > 0 && (
      <Faixa tom="atencao">{lote.outros.length} arquivo(s) não foram lidos como nota, evento ou inutilização: {lote.outros.slice(0, 5).map(o => `${o.arquivo} (${o.motivo})`).join('; ')}{lote.outros.length > 5 ? '…' : ''}</Faixa>
    )}
  </>);
  const notaAberta = naLista && !!escolhida && escolhida !== CONJUNTO;

  const oConjunto = (<>
    <DadosVn dados={[
      { rotulo: 'Arquivos lidos', valor: <>{resumo.arquivos}<small>{resumo.eventos} evento(s) · {resumo.ilegiveis} ilegível(is)</small></> },
      { rotulo: 'Notas', valor: <>{resumo.notas}<small>{resumo.limpas} sem nenhum achado</small></> },
      { rotulo: 'Com bloqueio', tom: resumo.comBloqueio ? 'ruim' : undefined, valor: <>{resumo.comBloqueio}<small>a nota não deveria sair assim</small></> },
      { rotulo: 'Só alerta', tom: resumo.soAlerta ? 'atencao' : undefined, valor: <>{resumo.soAlerta}<small>conferir com o Fiscal</small></> },
    ]} />
    <div className="acn-fcad-guardar">
      <div>
        <strong>Guardar no arquivo da empresa</strong>
        <p className="acn-fcad-dica">Grava {resumo.notas} nota(s), {resumo.eventos} evento(s) e {lote.inutilizacoes.length} inutilização(ões) no banco do sistema, para a aba Notas emitidas achar, ligar à OP e vigiar a numeração. O que já estava guardado não é regravado.</p>
      </div>
      <Botao variante="primario" icone={mdiArchiveArrowDownOutline} disabled={!podeGuardar || !!guardando || !!progresso || (!resumo.notas && !resumo.eventos && !lote.inutilizacoes.length)} onClick={guardar}>
        {guardando ? `Guardando… ${guardando.feitas} de ${guardando.total}` : 'Guardar no arquivo'}
      </Botao>
    </div>
    {!podeGuardar && <Faixa tom="info">Só guarda quem tem a aba Fiscal e vê valores (o XML traz os valores). Você pode conferir os arquivos normalmente.</Faixa>}
    {recados}
    {achadosDoLote.length > 0 && <ParteVn titulo="Achados do conjunto de notas"><Achados lista={achadosDoLote} /></ParteVn>}
  </>);

  const ajuda = <p className="acn-ajuda">Solte aqui os XMLs das notas já emitidas (de qualquer mês, vários de uma vez). A tela confere cada uma pelas regras do Fiscal (CFOP, ICMS, PIS/COFINS, chave, numeração…) e mostra o que está errado. <strong>Os arquivos são lidos neste computador; nada é gravado nem enviado enquanto você não clicar em "Guardar no arquivo".</strong></p>;

  return (
    <AbaFis rola={!naLista} aberta={!!escolhida}
      visoes={temArquivos && <VisoesFis rotulo="Ver" ativo={visao} onChange={setVisao} itens={[{ id: 'conferencia', rotulo: 'Conferência das notas' }, { id: 'levantamento', rotulo: 'Levantamento do histórico' }]} />}
      barra={temArquivos && <>
        {areaDeSoltar}
        {conferindo && (
          <BarraVn direita={<>
            <Botao pequeno icone={mdiDownload} onClick={exportar} disabled={!linhas.length}>Baixar planilha</Botao>
            {troca}
          </>}>
            <BuscaVn valor={busca} onChange={setBusca} aria-label="Buscar nota" dica="Número, cliente, chave, achado…" />
            <Chips rotulo="Mostrar" ativo={filtro} onChange={setFiltro} itens={[
              { id: 'todas', rotulo: 'Todas', contagem: resumo.notas },
              { id: 'bloqueio', rotulo: 'Com bloqueio', contagem: resumo.comBloqueio },
              { id: 'alerta', rotulo: 'Só alerta', contagem: resumo.soAlerta },
              { id: 'limpas', rotulo: 'Sem achados', contagem: resumo.limpas },
            ]} />
          </BarraVn>
        )}
      </>}
      faixas={<>{notaAberta && recados}{erroEmit && <Faixa tom="atencao">Não foi possível ler as empresas emitentes ({erroEmit}). A conferência do regime (CRT) da nota fica de fora.</Faixa>}</>}>

      {!temArquivos && <>{ajuda}{areaDeSoltar}</>}

      {temArquivos && visao === 'levantamento' && <FiscalLevantamentoTela notas={lote.notas} emitentes={emitentes as unknown as FiscalEmitente[]} canceladas={canceladas} currentUser={currentUser} />}

      {naLista && (
        <ListaDetalhe<Linha | typeof CONJUNTO> itens={[CONJUNTO, ...filtradas.slice(0, LIMITE_NA_TELA)]} chave={l => (l === CONJUNTO ? l : chaveDaLinha(l))} escolhido={escolhida} onEscolher={setEscolhida} rotulo="lista de notas"
          linha={l => (l !== CONJUNTO ? (
            <ItemVn codigo={<>{l.n.numero || '—'}{l.n.serie ? ` / série ${l.n.serie}` : ''}</>} selo={situacao(l)} titulo={l.n.destNome || '—'} sub={[dataCurta(l.n.emissao), dinheiro(l.n.valorNF), l.n.emitNome].filter(Boolean).join(' · ')}
              extra={<span className="acn-fis-selos">{l.bloqueios > 0 && <Selo familia="erro" ponto={false}>{l.bloqueios} bloqueio(s)</Selo>}{l.alertas > 0 && <Selo familia="atencao" ponto={false}>{l.alertas} alerta(s)</Selo>}{!l.achados.length && <Selo familia="ok" ponto={false}>Nenhum achado</Selo>}</span>} />
          ) : (
            <ItemVn codigo="Todos os arquivos" selo={achadosDoLote.length > 0 && <SeloVn tom={achadosDoLote.some(a => a.nivel === 'bloqueia') ? 'ruim' : 'atencao'}>{achadosDoLote.length} achado(s) no conjunto</SeloVn>}
              titulo="Resumo e Guardar no arquivo" sub={`${resumo.arquivos} lidos · ${resumo.notas} notas · ${resumo.eventos} evento(s) · ${resumo.ilegiveis} ilegível(is)`} />
          ))}
          detalhe={l => (l !== CONJUNTO ? (<>
            <TituloVn selos={situacao(l)} sub={l.n.destNome || undefined}>Nota {l.n.numero || '—'}{l.n.serie ? ` / série ${l.n.serie}` : ''}</TituloVn>
            <DadosVn dados={[{ rotulo: 'Emissão', valor: dataCurta(l.n.emissao) }, { rotulo: 'Valor', valor: dinheiro(l.n.valorNF) }, { rotulo: 'Emitente', valor: l.n.emitNome || '—' }, { rotulo: 'Destinatário', valor: <>{l.n.destNome || '—'}<small>{l.n.destDoc}{l.n.destUf ? ` · ${l.n.destUf}` : ''}</small></> }]} />
            <ParteVn titulo="Achados">{l.achados.length ? <Achados lista={l.achados} /> : <Selo familia="ok" ponto={false}>Nenhum</Selo>}</ParteVn>
          </>) : (<>
            <TituloVn>Todos os arquivos</TituloVn>
            {oConjunto}
          </>))}
          aviso={!filtradas.length ? <div className="acn-empty">{semNota}</div> : limite}
          semEscolha={<div className="acn-fis-conjunto">{oConjunto}</div>} />
      )}

      {conferindo && !naLista && (<>
        {oConjunto}
        {limite}
        <div className="acn-rolagem">
          <table className="acn-tabela acn-densa">
            <thead><tr><th>Nota</th><th>Emissão</th><th>Destinatário</th><th>Valor</th><th>Situação</th><th>Achados</th></tr></thead>
            <tbody>
              {filtradas.slice(0, LIMITE_NA_TELA).map(l => (
                <tr key={chaveDaLinha(l)}>
                  <td className="acn-fcad-num"><strong>{l.n.numero || '—'}</strong>{l.n.serie ? ` / série ${l.n.serie}` : ''}<div className="acn-fraco">{l.n.emitNome}</div></td>
                  <td className="acn-fcad-num">{dataCurta(l.n.emissao)}</td>
                  <td>{l.n.destNome || '—'}<div className="acn-fraco acn-fcad-num">{l.n.destDoc}{l.n.destUf ? ` · ${l.n.destUf}` : ''}</div></td>
                  <td className="acn-fcad-num">{dinheiro(l.n.valorNF)}</td>
                  <td>{l.cancelada ? <Selo familia="neutro" ponto={false}>Cancelada</Selo> : l.n.autorizada === false ? <Selo familia="atencao" ponto={false}>Não autorizada</Selo> : <Selo familia="ok" ponto={false}>Emitida</Selo>}</td>
                  <td>{!l.achados.length ? <Selo familia="ok" ponto={false}>Nenhum</Selo> : <Achados lista={l.achados} />}</td>
                </tr>
              ))}
              {!filtradas.length && <tr><td colSpan={6} className="acn-centro acn-fraco">{semNota}</td></tr>}
            </tbody>
          </table>
        </div>
      </>)}
    </AbaFis>
  );
}
