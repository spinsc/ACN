// A visão "Conferir com o SAT" da aba Notas de entrada (04/12/2026, pedido do Matheus). A pessoa solta o Excel que a consulta de documentos fiscais do SAT gera (todas as notas
// emitidas contra a empresa no mês) e a tela cruza, pela chave de acesso, com os XMLs guardados: o que está na Fazenda e ainda não tem XML, o que foi cancelado lá e vale aqui, e o
// que está guardado com valor diferente. A planilha é lida NESTE computador e NADA dela é gravado nem enviado (regras puras em FiscalEntradaSat.ts).
import React, { useMemo, useRef, useState } from 'react';
import { mdiMagnify, mdiDownload, mdiContentCopy, mdiFileUploadOutline, mdiDeleteOutline } from '@mdi/js';
import Icone from './Icone';
import { Botao, Faixa, Selo, Chips, type Familia } from './Interface';
import { baixarPlanilha } from './ExportarPlanilha';
import { copiarTexto } from './CopiarTexto';
import { mostrarAviso } from './Feedback';
import { formatarDocumento } from './ComprasFornecedores';
import {
  lerRelacaoDoSat, empresaDaRelacao, compararComOSat, guardadasForaDaRelacao, resumoDaConferencia, faltamPorFornecedor, filtrarConferencia, fraseDeQuemFalta,
  ROTULO_DO_ESTADO, FILTRO_VAZIO_DA_CONFERENCIA, type RelacaoDoSat, type EmpresaNossa, type NotaGuardada, type EstadoNaConferencia, type FiltroDaConferencia,
} from './FiscalEntradaSat';
import './fiscal.css';

const LIMITE_NA_TELA = 300;
const dinheiro = (v: number | null | undefined) => (v == null || Number.isNaN(v) ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
const dataCurta = (iso: string | null | undefined) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : '—'; };
const FAMILIA_DO_ESTADO: Record<EstadoNaConferencia, Familia> = { falta: 'erro', guardada: 'ok', cancelada_vale: 'erro', cancelada: 'neutro', outra: 'neutro' };

/** Lê a primeira folha do arquivo como linhas com os títulos das colunas. A biblioteca de planilha só é baixada aqui, no clique (não entra no pacote de abertura). */
export async function lerLinhasDaPlanilha(arquivo: File): Promise<Record<string, unknown>[]> {
  const XLSX = await import('xlsx');
  const csv = /\.csv$/i.test(arquivo.name);
  // no CSV a chave de 44 dígitos viraria número e perderia os últimos dígitos: `raw` mantém o texto
  const pasta = csv ? XLSX.read(await arquivo.text(), { type: 'string', raw: true }) : XLSX.read(await arquivo.arrayBuffer(), { type: 'array' });
  const folha = pasta.Sheets[pasta.SheetNames[0]];
  if (!folha) return [];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(folha, { raw: true, defval: '' });
}

export function ConferenciaComOSat({ notasGuardadas, erroDasGuardadas, carregando, canceladas, valores, empresas, verValores, onTentarDeNovo }: {
  notasGuardadas: NotaGuardada[];
  /** a leitura das notas guardadas falhou: sem ela a conferência não pode dizer o que falta */
  erroDasGuardadas: boolean;
  carregando: boolean;
  canceladas: Set<string>;
  /** o valor guardado por chave; `null` = a pessoa não vê valores, ou a leitura dos valores falhou */
  valores: Map<string, number | null> | null;
  empresas: EmpresaNossa[];
  verValores: boolean;
  onTentarDeNovo: () => void;
}) {
  const [arquivo, setArquivo] = useState<{ nome: string; relacao: RelacaoDoSat } | null>(null);
  const [lendo, setLendo] = useState(false);
  const [erroDeLeitura, setErroDeLeitura] = useState('');
  const [sobre, setSobre] = useState(false);
  const [filtro, setFiltro] = useState<FiltroDaConferencia>(FILTRO_VAZIO_DA_CONFERENCIA);
  const entrada = useRef<HTMLInputElement>(null);

  const ler = async (lista: File[]) => {
    const f = lista.find(x => /\.(xlsx|xls|csv)$/i.test(x.name));
    if (!f) { if (lista.length) setErroDeLeitura('Solte a planilha do SAT (arquivo .xlsx, .xls ou .csv).'); return; }
    setLendo(true); setErroDeLeitura(''); setArquivo(null);
    try {
      const relacao = lerRelacaoDoSat(await lerLinhasDaPlanilha(f));
      setArquivo({ nome: f.name, relacao });
      setFiltro(FILTRO_VAZIO_DA_CONFERENCIA);
    } catch {
      setErroDeLeitura(`Não foi possível ler o arquivo "${f.name}". Confira se é a planilha que o SAT gerou e tente de novo.`);
    }
    setLendo(false);
  };
  const soltar = (e: React.DragEvent) => { e.preventDefault(); setSobre(false); ler([...e.dataTransfer.files]); };
  const limpar = () => { setArquivo(null); setErroDeLeitura(''); };

  const relacao = arquivo?.relacao || null;
  const dono = useMemo(() => (relacao ? empresaDaRelacao(relacao, empresas) : null), [relacao, empresas]);
  const pronto = !!relacao && !!dono && !dono.erro && !erroDasGuardadas && !carregando;
  const linhas = useMemo(() => (pronto && relacao ? compararComOSat(relacao.notas, notasGuardadas, canceladas, valores) : []), [pronto, relacao, notasGuardadas, canceladas, valores]);
  const resumo = useMemo(() => resumoDaConferencia(linhas), [linhas]);
  const porFornecedor = useMemo(() => faltamPorFornecedor(linhas), [linhas]);
  const fora = useMemo(() => (pronto && relacao && dono ? guardadasForaDaRelacao(relacao, dono.empresa, notasGuardadas) : []), [pronto, relacao, dono, notasGuardadas]);
  const filtradas = useMemo(() => filtrarConferencia(linhas, filtro), [linhas, filtro]);
  const atencao = resumo.canceladasQueValem + resumo.valoresDiferentes;
  const set = (p: Partial<FiltroDaConferencia>) => setFiltro(f => ({ ...f, ...p }));

  const exportar = async () => {
    await baixarPlanilha(`Conferencia_SAT_${dono?.empresa?.codigo || ''}_${relacao?.periodo?.de || ''}`, [
      {
        nome: 'Notas', colunas: [{ rotulo: 'Número' }, { rotulo: 'Série' }, { rotulo: 'Emissão', largura: 12 }, { rotulo: 'Fornecedor', largura: 40 }, { rotulo: 'CNPJ do fornecedor', largura: 20 }, { rotulo: 'UF' },
          ...(verValores ? [{ rotulo: 'Valor na Fazenda', formato: 'moeda' as const }, { rotulo: 'Valor guardado', formato: 'moeda' as const }] : []),
          { rotulo: 'Na Fazenda', largura: 14 }, { rotulo: 'Manifestação', largura: 26 }, { rotulo: 'No sistema', largura: 34 }, { rotulo: 'Chave', largura: 48 }],
        linhas: filtradas.map(l => [l.numero, l.serie, dataCurta(l.dia), l.emitNome, formatarDocumento(l.emitCnpj), l.emitUf,
          ...(verValores ? [l.valor ?? '', l.valorGuardado ?? ''] : []), l.situacaoTexto, l.manifestacao, ROTULO_DO_ESTADO[l.estado] + (l.valorDiverge ? ' (valor diferente)' : ''), l.chave]),
      },
      {
        nome: 'Falta por fornecedor', colunas: [{ rotulo: 'Fornecedor', largura: 40 }, { rotulo: 'CNPJ', largura: 20 }, { rotulo: 'UF' }, { rotulo: 'Notas sem XML', formato: 'inteiro' as const },
          ...(verValores ? [{ rotulo: 'Valor', formato: 'moeda' as const }] : [])],
        linhas: porFornecedor.map(f => [f.nome, formatarDocumento(f.cnpj), f.uf, f.notas, ...(verValores ? [f.valor] : [])]),
      },
    ]);
  };
  const copiarChaves = async () => {
    const chaves = linhas.filter(l => l.estado === 'falta').map(l => l.chave);
    const ok = await copiarTexto(chaves.join('\n'));
    mostrarAviso(ok ? `${chaves.length} chave(s) copiada(s): uma por linha, das notas que estão sem XML.` : 'Falha ao copiar as chaves. Use "Baixar planilha".', ok ? 'ok' : 'erro');
  };

  return (
    <div>
      <div className="acn-ajuda">Solte aqui a <strong>planilha que o SAT gera</strong> com as notas emitidas contra a empresa (consulta de documentos fiscais, botão do Excel, um CNPJ por vez). A tela cruza a relação com os XMLs guardados
        e mostra <strong>o que está na Fazenda e ainda não tem XML</strong>. A planilha é lida neste computador: nada dela é gravado nem enviado. Ela não substitui o XML, que é o que traz os itens e as parcelas.</div>

      <div className="acn-fcad-soltar" data-sobre={sobre ? '1' : '0'} data-teste="sat-soltar"
        onDragOver={e => { e.preventDefault(); setSobre(true); }} onDragLeave={() => setSobre(false)} onDrop={soltar}>
        <Icone path={mdiFileUploadOutline} size={28} />
        <div><strong>Solte a planilha do SAT aqui</strong> ou escolha no computador</div>
        <input ref={entrada} className="acn-fcad-arquivo" type="file" accept=".xlsx,.xls,.csv" aria-label="Escolher a planilha do SAT"
          onChange={e => { ler([...(e.target.files || [])]); e.target.value = ''; }} />
        <div className="acn-fcad-acoes">
          <Botao variante="primario" disabled={lendo} onClick={() => entrada.current?.click()}>{lendo ? 'Lendo…' : 'Escolher a planilha'}</Botao>
          {arquivo && <Botao icone={mdiDeleteOutline} onClick={limpar}>Limpar</Botao>}
        </div>
      </div>

      {erroDeLeitura && <Faixa tom="erro">{erroDeLeitura}</Faixa>}
      {relacao && dono?.erro && <Faixa tom="erro">{dono.erro}</Faixa>}
      {relacao && !dono?.erro && erroDasGuardadas && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={onTentarDeNovo}>Tentar de novo</Botao>}>Não foi possível ler as notas guardadas no sistema. Sem essa leitura a conferência não pode dizer o que falta: nada foi comparado.</Faixa>
      )}
      {relacao && !dono?.erro && !erroDasGuardadas && carregando && <Faixa tom="info">Lendo as notas guardadas para comparar…</Faixa>}

      {pronto && relacao && dono?.empresa && (
        <>
          <Faixa tom="info">
            <strong>{arquivo?.nome}</strong>: {relacao.notas.length} nota(s) emitida(s) contra a <strong>{dono.empresa.codigo}</strong>{relacao.periodo ? `, de ${dataCurta(relacao.periodo.de)} a ${dataCurta(relacao.periodo.ate)}` : ''}.
            {relacao.semChave > 0 && ` ${relacao.semChave} linha(s) sem chave válida ficaram de fora.`}{relacao.repetidas > 0 && ` ${relacao.repetidas} linha(s) repetida(s) foram contadas uma vez.`}
          </Faixa>
          <div className="acn-kpis">
            <div className="acn-kpi"><span className="rot">Na relação da Fazenda</span><span className="val acn-num">{resumo.naRelacao}</span><span className="sub">{resumo.autorizadas} autorizada(s) · {resumo.canceladas} cancelada(s){resumo.outras ? ` · ${resumo.outras} outra(s)` : ''}</span></div>
            <div className="acn-kpi"><span className="rot">Com XML guardado</span><span className="val acn-num">{resumo.guardadas}</span><span className="sub">de {resumo.autorizadas} autorizada(s)</span></div>
            <div className="acn-kpi" data-teste="sat-faltam"><span className="rot"><i data-acn-familia={resumo.faltam ? 'erro' : 'ok'} />Falta o XML</span><span className="val acn-num">{resumo.faltam}</span>
              <span className="sub">{resumo.faltam ? `${resumo.fornecedoresQueFaltam} fornecedor(es)${verValores ? ` · ${dinheiro(resumo.valorQueFalta)}` : ''}` : 'todas as autorizadas têm XML'}</span></div>
            <div className="acn-kpi"><span className="rot"><i data-acn-familia={atencao ? 'erro' : 'ok'} />Pedem atenção</span><span className="val acn-num">{atencao}</span>
              <span className="sub">{resumo.canceladasQueValem} cancelada(s) que valem no sistema{valores ? ` · ${resumo.valoresDiferentes} com valor diferente` : ''}</span></div>
          </div>
          {resumo.faltam > 0 && <Faixa tom="erro"><strong>{resumo.faltam} nota(s) autorizada(s) na Fazenda ainda não têm XML guardado.</strong> Quem mais deve: {fraseDeQuemFalta(porFornecedor)}. Peça os XMLs e lance-os na visão "Notas".</Faixa>}
          {resumo.faltam === 0 && resumo.autorizadas > 0 && <Faixa tom="ok">Todas as {resumo.autorizadas} notas autorizadas desta relação têm o XML guardado.</Faixa>}
          {resumo.canceladasQueValem > 0 && <Faixa tom="erro">{resumo.canceladasQueValem} nota(s) foram canceladas na Fazenda e continuam valendo no sistema. Lance o XML do cancelamento (o evento) na visão "Notas" para o sistema saber.</Faixa>}
          {fora.length > 0 && <Faixa tom="atencao">{fora.length} nota(s) guardada(s) da {dono.empresa.codigo}, emitidas no período, não estão nesta relação: {fora.slice(0, 5).map(g => `${g.numero ?? '?'} (${g.emitente_nome || formatarDocumento(g.emitente_cnpj || '')})`).join('; ')}{fora.length > 5 ? '…' : ''}. Pode ser nota de outro período de referência: confira.</Faixa>}

          <div className="acn-fcad-barra">
            <div className="acn-cmp-busca-geral"><Icone path={mdiMagnify} size={14} /><input className="acn-input" type="search" value={filtro.busca} onChange={e => set({ busca: e.target.value })} aria-label="Buscar na relação" placeholder="Número, fornecedor, CNPJ, chave…" /></div>
            <Botao pequeno icone={mdiDownload} onClick={exportar} disabled={!filtradas.length}>Baixar planilha</Botao>
            <Botao pequeno icone={mdiContentCopy} onClick={copiarChaves} disabled={!resumo.faltam} title="Copia a chave de acesso de cada nota sem XML, uma por linha">Copiar as chaves que faltam</Botao>
          </div>
          <div className="acn-fcad-barra"><Chips rotulo="Mostrar" ativo={filtro.estado} onChange={v => set({ estado: v as FiltroDaConferencia['estado'] })} itens={[
            { id: 'falta', rotulo: 'Falta o XML', contagem: resumo.faltam || null },
            { id: 'atencao', rotulo: 'Pedem atenção', contagem: atencao || null },
            { id: 'guardada', rotulo: 'Guardadas' },
            { id: 'cancelada', rotulo: 'Canceladas' },
            { id: 'todas', rotulo: 'Todas' },
          ]} /></div>
          {filtradas.length > LIMITE_NA_TELA && <Faixa tom="atencao">Mostrando as primeiras {LIMITE_NA_TELA} de {filtradas.length} notas. Use a busca; a planilha leva todas.</Faixa>}
          <div className="acn-rolagem">
            <table className="acn-tabela acn-densa" data-teste="sat-tabela">
              <thead><tr><th>Nota</th><th>Emissão</th><th>Fornecedor</th>{verValores && <th>Valor</th>}<th>Na Fazenda</th><th>Manifestação</th><th>No sistema</th></tr></thead>
              <tbody>
                {filtradas.slice(0, LIMITE_NA_TELA).map(l => (
                  <tr key={l.chave}>
                    <td className="acn-fcad-num"><strong>{l.numero}</strong> / série {l.serie}</td>
                    <td className="acn-fcad-num">{dataCurta(l.dia)}</td>
                    <td>{l.emitNome || '—'}<div className="acn-fraco acn-fcad-num">{formatarDocumento(l.emitCnpj)}{l.emitUf ? ` · ${l.emitUf}` : ''}</div></td>
                    {verValores && <td className="acn-fcad-num">{dinheiro(l.valor)}{l.valorDiverge && <div className="acn-fraco">guardado: {dinheiro(l.valorGuardado)}</div>}</td>}
                    <td>{l.situacaoTexto || '—'}</td>
                    <td>{l.manifestacao || '—'}</td>
                    <td><Selo familia={FAMILIA_DO_ESTADO[l.estado]} ponto={false}>{ROTULO_DO_ESTADO[l.estado]}</Selo>{l.valorDiverge && <> <Selo familia="atencao" ponto={false}>Valor diferente</Selo></>}</td>
                  </tr>
                ))}
                {!filtradas.length && <tr><td colSpan={verValores ? 7 : 6} className="acn-centro acn-fraco">{filtro.estado === 'falta' && !filtro.busca ? 'Nenhuma nota sem XML nesta relação.' : 'Nenhuma nota com esse filtro.'}</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
