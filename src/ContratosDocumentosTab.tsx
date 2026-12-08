// A aba "Documentos" da página da ata ou do contrato (L4c, 01/12/2026, PLANO_LICITACOES_CONTRATOS.md): o PDF assinado, as notas de empenho, os termos aditivos, a garantia, os ofícios e os comprovantes
// de entrega, cada um com o seu tipo (lista fixa de sete) e, se a pessoa quiser, ligado a UM registro da ata (um empenho, uma entrega, um aditivo ou uma nota). O documento que mostra valores em reais
// (os quatro primeiros tipos sempre; os outros três quando quem anexa marca) só aparece para quem tem a caixa "Ver valores": os outros veem só "N documentos ocultos". Os documentos chegam lidos da página
// (uma leitura só para todas as abas) e a janela de cada um (anexar, ver, corrigir e cancelar) mora aqui. Nada se apaga: o documento errado se cancela, com motivo, e o arquivo continua guardado.
import React, { useMemo, useState } from 'react';
import { mdiEyeOutline, mdiPaperclip, mdiPencilOutline, mdiPlus, mdiRefresh } from '@mdi/js';
import { Botao, Chips, Faixa, Selo } from './Interface';
import Icone from './Icone';
import { CampoRotulado } from './CampoRotulado';
import { LinkDeArquivo, GrupoDeArquivos } from './ArquivoPrivadoTela';
import { ModalDoDocumento } from './ContratosDocumentosForm';
import { dataBR, type Instrumento } from './ContratosAtas';
import {
  TIPOS_DE_DOCUMENTO, documentoCombinaComABusca, ordenarDocumentos, passaNoFiltroDeDocumentos, resumoDosDocumentos, rotuloDaLigacao, rotuloDoTipoDeDocumento,
  type AvisoDoDocumento, type DocumentoDaAta, type MostrarDocumentos, type RegistrosDaAta, type TipoDeDocumento,
} from './ContratosDocumentos';
import './contratos.css';

type Props = {
  instrumento: Instrumento;
  /** O que a ata tem para um documento apontar (empenhos com as entregas, aditivos e notas). */
  registros: RegistrosDaAta;
  /** Os documentos que esta pessoa pode ver (ativos e cancelados). */
  documentos: DocumentoDaAta[];
  /** Quantos documentos ativos ela NÃO vê (mostram valores); 0 para quem vê valores. */
  ocultos: number;
  /** O banco disse que a pessoa vê valores: só então ela anexa e vê os documentos que mostram valores. */
  verValores: boolean;
  podeEditar: boolean;
  carregando: boolean;
  erro: string;
  /** A página já leu os documentos e os registros: sem isso não se anexa (a janela precisa deles para a ligação e para o aviso da ata duplicada). */
  pronto: boolean;
  /** Relê a página (itens, empenhos, aditivos, notas, documentos e o histórico do instrumento). */
  aoRecarregar: () => void;
};

export function ContratosDocumentosTab({ instrumento, registros, documentos, ocultos, verValores, podeEditar, carregando, erro, pronto, aoRecarregar }: Props) {
  const [busca, setBusca] = useState('');
  const [mostrar, setMostrar] = useState<MostrarDocumentos>('ativos');
  const [tipo, setTipo] = useState<'todos' | TipoDeDocumento>('todos');
  // o documento aberto é o retrato de quando a janela abriu: o carimbo dele é o que vai ao banco, e se outra pessoa mexeu depois o banco recusa em vez de apagar o trabalho dela
  const [aberto, setAberto] = useState<{ documento: DocumentoDaAta | null } | null>(null);
  const [aviso, setAviso] = useState<{ titulo: string; avisos: AvisoDoDocumento[] } | null>(null);

  const ehAta = instrumento.tipo === 'ata_srp';
  const resumo = useMemo(() => resumoDosDocumentos(documentos, ocultos), [documentos, ocultos]);
  const ordenados = useMemo(() => ordenarDocumentos(documentos), [documentos]);
  // sem leitura os números não afirmam zero nem "nenhum": "…" enquanto lê e "—" quando a leitura falhou e não há nada da última que deu certo (leitura recusada nunca vale como "vazio")
  const semLeitura = !!erro && !documentos.length;
  const lido = (!carregando && !semLeitura) || documentos.length > 0;
  const marca = semLeitura ? '—' : '…';
  const subSemLeitura = semLeitura ? 'sem leitura' : 'lendo…';

  const visiveis = ordenados.filter(d => passaNoFiltroDeDocumentos(d, mostrar, tipo) && documentoCombinaComABusca(d, busca, registros));
  const filtrando = !!busca.trim() || mostrar !== 'ativos' || tipo !== 'todos';
  const contarMostrar = (m: MostrarDocumentos) => documentos.filter(d => passaNoFiltroDeDocumentos(d, m, tipo)).length;
  const contarTipo = (t: TipoDeDocumento) => documentos.filter(d => passaNoFiltroDeDocumentos(d, mostrar, t)).length;

  const depoisDeGravar = (avisos: AvisoDoDocumento[], titulo: string) => {
    setAberto(null);
    setAviso(avisos.length ? { titulo, avisos } : null);
    aoRecarregar();
  };

  return (
    <div className="acn-ct-aba-interna">
      {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={aoRecarregar}>Tentar de novo</Botao>}>Não foi possível ler os documentos ({erro}). Isso não quer dizer que não haja nenhum{documentos.length ? '; o que aparece abaixo é da última leitura que deu certo' : ''}.</Faixa>}
      {aviso && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={() => setAviso(null)}>Entendi</Botao>}>
          <strong>«{aviso.titulo}» foi gravado, mas atenção:</strong>
          <ul className="acn-ct-avisos">{aviso.avisos.map((a, n) => <li key={`${a.codigo}-${n}`}>{a.texto}</li>)}</ul>
        </Faixa>
      )}
      {!erro && lido && ocultos > 0 && (
        <Faixa tom="info">
          {ocultos === 1 ? '1 documento oculto' : `${ocultos} documentos ocultos`}: {ocultos === 1 ? 'ele mostra' : 'eles mostram'} valores em reais e {ocultos === 1 ? 'só aparece' : 'só aparecem'} para quem tem a caixa "Ver valores".
        </Faixa>
      )}

      <div className="acn-kpis" role="group" aria-label="Resumo dos documentos">
        <div className="acn-kpi"><span className="rot">Documentos ativos</span><span className="val acn-num">{!lido ? marca : resumo.ativos}</span>
          <span className="sub">{!lido ? subSemLeitura : resumo.cancelados ? `${resumo.cancelados} cancelado${resumo.cancelados === 1 ? '' : 's'}` : 'nenhum cancelado'}{lido && ocultos > 0 ? ` · ${ocultos} oculto${ocultos === 1 ? '' : 's'}` : ''}</span></div>
        <div className="acn-kpi"><span className="rot">Ata ou contrato assinado</span>
          <span className="val acn-num">{!lido ? marca : resumo.ataAssinada === 'anexada' ? 'Anexada' : resumo.ataAssinada === 'falta' ? 'Falta anexar' : '—'}</span>
          <span className="sub">
            {!lido ? subSemLeitura
              : resumo.ataAssinada === 'anexada' ? `${resumo.atasAtivas} ${resumo.atasAtivas === 1 ? 'arquivo ativo' : 'arquivos ativos'} deste tipo`
              : resumo.ataAssinada === 'falta' ? `Anexe o PDF assinado ${ehAta ? 'da ata' : 'do contrato'} aqui; os arquivos antigos da fase de contrato seguem na janela da licitação`
              : 'este tipo mostra valores: pode estar entre os documentos ocultos'}
          </span></div>
      </div>

      <div className="sec-card acn-ct-filtros">
        <div className="acn-filtros" role="group" aria-label="Filtros dos documentos">
          <CampoRotulado rotulo="Buscar" className="acn-ct-campo-busca">{id => <input id={id} type="search" className="acn-input acn-ct-busca" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Título, tipo, arquivo, observação, registro ligado…" autoComplete="off" />}</CampoRotulado>
          <CampoRotulado rotulo="Tipo">{id => (
            <select id={id} className="acn-input" value={tipo} onChange={e => setTipo(e.target.value as 'todos' | TipoDeDocumento)}>
              <option value="todos">Todos os tipos</option>
              {TIPOS_DE_DOCUMENTO.map(x => <option key={x.id} value={x.id}>{x.rotulo} ({contarTipo(x.id)})</option>)}
            </select>
          )}</CampoRotulado>
          <Chips rotulo="Mostrar" ativo={mostrar} onChange={id => setMostrar(id as MostrarDocumentos)}
            itens={[{ id: 'ativos', rotulo: 'Ativos', contagem: contarMostrar('ativos') }, { id: 'cancelados', rotulo: 'Cancelados', contagem: contarMostrar('cancelados') }, { id: 'todos', rotulo: 'Todos', contagem: contarMostrar('todos') }]} />
          {filtrando && <Botao pequeno variante="discreto" onClick={() => { setBusca(''); setMostrar('ativos'); setTipo('todos'); }}>Limpar filtros</Botao>}
          <div className="acn-ct-barra-acoes">
            <Botao pequeno variante="discreto" icone={mdiRefresh} onClick={aoRecarregar} title="Ler os documentos de novo" aria-label="Ler os documentos de novo" />
            {podeEditar && <Botao pequeno variante="primario" icone={mdiPlus} onClick={() => setAberto({ documento: null })} disabled={!pronto}
              title={!pronto ? 'Espere a leitura da página (ou use "Tentar de novo")' : 'Anexar um documento a esta ata ou a este contrato'}>Anexar documento</Botao>}
          </div>
        </div>
      </div>

      <div className="sec-card acn-ct-cartao">
        <p className="acn-ajuda acn-ct-contagem" role="status">{visiveis.length} {visiveis.length === 1 ? 'documento' : 'documentos'}{filtrando ? ` de ${documentos.length}` : ''}</p>
        {carregando && !documentos.length ? <div className="acn-empty">Carregando...</div>
          : !visiveis.length ? (
            <div className="acn-empty">
              {erro ? 'Não foi possível ler os documentos (veja o aviso acima).'
                : !documentos.length && ocultos > 0 ? 'Os documentos desta ata mostram valores em reais e só aparecem para quem tem a caixa "Ver valores".'
                : !documentos.length ? `Nenhum documento anexado ainda. Anexe aqui o PDF assinado ${ehAta ? 'da ata' : 'do contrato'}, as notas de empenho, os termos aditivos, a garantia, os ofícios e os comprovantes de entrega.`
                : 'Nenhum documento com os filtros de agora.'}
            </div>
          ) : (
            <div className="acn-rolagem">
              <GrupoDeArquivos zip="Documentos do contrato">
              <table className="acn-tabela">
                <thead><tr>
                  <th scope="col">Documento</th>
                  <th scope="col">Tipo</th>
                  <th scope="col" title="O registro desta ata a que o documento se liga (opcional)">Ligado a</th>
                  <th scope="col">Anexado</th>
                  <th scope="col">Situação</th>
                  <th scope="col">Ações</th>
                </tr></thead>
                <tbody>
                  {visiveis.map(d => {
                    const cancelado = d.situacao === 'cancelado';
                    const ligacao = rotuloDaLigacao(d, registros);
                    return (
                      <tr key={d.id} className={cancelado ? 'acn-ct-retirado' : undefined}>
                        <td className="acn-ct-desc">
                          <strong>{d.titulo}</strong>
                          {d.mostra_valores ? <> <Selo familia="info" ponto={false} title={'Só quem tem a caixa "Ver valores" vê este documento'}>Restrito</Selo></> : null}
                          <div className="acn-ct-nota-arquivos">
                            {d.arquivo ? <LinkDeArquivo nome={d.arquivo_nome || d.titulo} valor={d.arquivo} className="acn-lic-link-info" title="Abrir o arquivo em outra aba"><Icone path={mdiPaperclip} size={13} />{d.arquivo_nome || 'Arquivo'}</LinkDeArquivo> : '—'}
                          </div>
                        </td>
                        <td>{rotuloDoTipoDeDocumento(d.tipo)}</td>
                        <td>{ligacao || '—'}</td>
                        <td>{d.criado_em ? dataBR(d.criado_em.slice(0, 10)) : '—'}{d.criado_por_nome ? <div className="acn-ajuda">{d.criado_por_nome}</div> : null}</td>
                        <td>{cancelado ? <Selo familia="neutro" title={d.motivo_cancelamento || undefined}>Cancelado</Selo> : <Selo familia="ok">Ativo</Selo>}</td>
                        <td>
                          <div className="acn-ct-acoes-linha">
                            <Botao pequeno variante="discreto" icone={cancelado || !podeEditar ? mdiEyeOutline : mdiPencilOutline} onClick={() => setAberto({ documento: d })}
                              title={cancelado || !podeEditar ? `Ver o documento «${d.titulo}»` : `Abrir o documento «${d.titulo}»`}>{cancelado || !podeEditar ? 'Ver' : 'Abrir'}</Botao>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </GrupoDeArquivos>
            </div>
          )}
        <p className="acn-ajuda">O arquivo de um documento não se troca: para trocar, anexe o documento novo e cancele o antigo (com motivo). O documento cancelado e o arquivo dele continuam guardados.
          Os arquivos só abrem para quem entrou no sistema.
          {!verValores ? ' Você anexa ofício, comprovante de entrega e outros documentos que não mostram valores em reais; os que mostram (ata ou contrato assinado, nota de empenho, termo aditivo e garantia) são só de quem tem a caixa "Ver valores".' : ' O documento com o selo "Restrito" mostra valores em reais e fica escondido de quem não tem a caixa "Ver valores".'}</p>
      </div>

      {aberto && (
        <ModalDoDocumento instrumento={instrumento} registros={registros} documentos={documentos} documento={aberto.documento} verValores={verValores} podeEditar={podeEditar}
          aoConcluir={depoisDeGravar} aoAtualizar={aoRecarregar} aoReler={() => { setAberto(null); aoRecarregar(); }} aoFechar={() => setAberto(null)} />
      )}
    </div>
  );
}
