// VISTORIAS DE PÁTIO no visual novo (etapa 13 do PLANO_VISUAL_NOVO.md, 25/12/2026): a ficha (na janela e ao lado da Lista), a linha da Lista e as duas tabelas.
// Só mostra: quem lê, grava e gera o PDF é a VistoriasPatio.tsx. As regras da lista estão em VistoriasRegras.ts.
import React, { useEffect, useRef } from 'react';
import { mdiCarArrowRight, mdiFilePdfBox, mdiLink, mdiOpenInNew } from '@mdi/js';
import { Botao, diaISO, hojeISO } from './Interface';
import { AcoesVn, DadosVn, ParteVn, SeloVn, TituloVn } from './VisualNovo';
import { BlocoVn } from './VisualNovoBloco';
import { ItemVn } from './VisualNovoLista';
import { JanelaVn } from './VisualNovoJanela';
import { BotaoBaixarArquivo, GrupoDeArquivos, ImagemPrivada, LinkDeArquivo } from './ArquivoPrivadoTela';
import { useFieldHighlight } from './AuditSystem';
import { copiarLinkDoRegistroComAviso } from './RegistroNoEndereco';
import { estaAtrasada, jaVoltou, situacaoDaVistoria, type Vistoria } from './VistoriasRegras';
import type { UsuarioLogado } from './UsuarioLogado';

// A previsão de retorno é coluna "date" (AAAA-MM-DD). new Date('2026-09-30') é meia-noite de Londres, que no
// Brasil ainda é 29/09: a lista, a janela e o PDF mostravam o dia anterior (R16, decidida em 01/10/2026: o dia
// sai direto do texto, nunca de new Date(texto)).
export const fmtDia = (d: unknown) => d ? new Date(String(d).slice(0, 10) + 'T12:00:00').toLocaleDateString('pt-BR') : '—';
export const fmtDt = (d: string | null | undefined) => d ? new Date(d).toLocaleString('pt-BR') : '—';

const fotosDe = (v: Vistoria): string[] => (Array.isArray(v.fotos_saida) ? v.fotos_saida : []);
const copiarLink = (v: Vistoria) => copiarLinkDoRegistroComAviso('vistorias', 'vistoria', v.id, 'da vistoria');

export function SeloDaVistoria({ v }: { v: Vistoria }) {
  const s = situacaoDaVistoria(v, hojeISO());
  return <SeloVn tom={s.tom}>{s.texto}</SeloVn>;
}

/** Tudo da vistoria. O campo que outra pessoa mudou e este usuário ainda não viu vem realçado (`novos`). */
function Ficha({ v, novos }: { v: Vistoria; novos: Set<unknown> }) {
  const linha = ([campo, nome, valor]: [string, string, React.ReactNode]) => (
    <div key={campo} className="acn-vn-linha" data-novo={novos.has(campo) ? '' : undefined} title={novos.has(campo) ? 'Alterado desde a última vez que você abriu' : undefined}><span>{nome}</span><span>{valor || '—'}</span></div>
  );
  const assinaturas = ([['Assinatura Envio', 'Assinatura envio', v.assinatura_envio_url], ['Assinatura Recebimento', 'Assinatura recebimento', v.assinatura_recebimento_url], ['Assinatura Retorno', 'Assinatura retorno', v.assinatura_retorno_url]] as const)
    .filter(a => a[2]);
  return (
    <>
      <div className="acn-pcp-duas">
        <ParteVn titulo="O veículo e o serviço"><div className="acn-pcp-caixa">{([
          ['tipo_servico', 'Tipo de serviço', v.tipo_servico], ['veiculo_placa', 'Placa', v.veiculo_placa], ['veiculo_modelo', 'Modelo', v.veiculo_modelo],
          ['numero_documento', v.tipo_documento || 'Documento', v.numero_documento], ['solicitante', 'Solicitante', v.solicitante], ['destino', 'Destino', v.destino],
        ] as [string, string, React.ReactNode][]).map(linha)}</div></ParteVn>
        <ParteVn titulo="Saída"><div className="acn-pcp-caixa">{([
          ['data_saida', 'Data da saída', fmtDt(v.data_saida)], ['km_saida', 'KM na saída', v.km_saida], ['responsavel_envio', 'Resp. pelo envio', v.responsavel_envio],
          ['previsao_retorno', 'Previsão de retorno', fmtDia(v.previsao_retorno)], ['status', 'Situação', v.status], ['observacoes', 'Observações', v.observacoes],
        ] as [string, string, React.ReactNode][]).map(linha)}</div></ParteVn>
        {jaVoltou(v) && <ParteVn titulo="Retorno"><div className="acn-pcp-caixa">{([
          ['data_retorno', 'Data do retorno', fmtDt(v.data_retorno)], ['km_retorno', 'KM no retorno', v.km_retorno], ['responsavel_recebimento', 'Resp. pelo recebimento', v.responsavel_recebimento],
          ['obs_retorno', 'Observações do retorno', v.obs_retorno],
        ] as [string, string, React.ReactNode][]).map(linha)}</div></ParteVn>}
      </div>
      {fotosDe(v).length > 0 && (
        <ParteVn titulo={`Fotos de saída (${fotosDe(v).length})`}>
          <GrupoDeArquivos zip="Fotos da saida">
            <div className="acn-vis-fotos">
              {fotosDe(v).map((url, i) => (
                <LinkDeArquivo key={i} valor={url} nome={`foto ${i + 1}`} foto><ImagemPrivada valor={url} alt={`foto ${i + 1} da saída`} className="acn-foto-grande" /></LinkDeArquivo>
              ))}
            </div>
          </GrupoDeArquivos>
        </ParteVn>
      )}
      {assinaturas.length > 0 && (
        <ParteVn titulo="Assinaturas">
          <div className="acn-vis-sigs">
            {assinaturas.map(([rotulo, nome, url]) => (
              <div key={nome}>
                <div className="acn-ajuda">{rotulo}: <BotaoBaixarArquivo valor={url} nome={nome} /></div>
                <ImagemPrivada valor={url} alt={nome} className="acn-vis-sig-ver" />
              </div>
            ))}
          </div>
        </ParteVn>
      )}
    </>
  );
}

/** A janela Ver, que tem endereço próprio (`#/vistorias/vistoria/<código>`). Fechar conta as alterações como vistas. */
export function JanelaDaVistoria({ v, currentUser, onFechar, aoGerarPDF }: { v: Vistoria; currentUser: UsuarioLogado; onFechar: () => void; aoGerarPDF: (v: Vistoria) => void }) {
  const { camposNaoLidos, marcarComoLido } = useFieldHighlight('vistorias_patio', v.id, currentUser);
  const fechar = () => { marcarComoLido(); onFechar(); };
  return (
    <JanelaVn className="acn-vis-jan" tamanho="media" titulo={`Vistoria — ${v.veiculo_placa || '—'}`} selos={<SeloDaVistoria v={v} />} sub={[v.tipo_servico, v.destino].filter(Boolean).join(' · ')} onFechar={fechar}
      acoes={<Botao variante="discreto" pequeno icone={mdiLink} aria-label="Copiar o link desta vistoria" title="Copiar o link desta vistoria para colar numa mensagem ou e-mail" onClick={() => copiarLink(v)} />}
      rodape={<><Botao variante="primario" icone={mdiFilePdfBox} onClick={() => aoGerarPDF(v)}>Gerar PDF</Botao><Botao onClick={fechar}>Fechar</Botao></>}>
      <Ficha v={v} novos={camposNaoLidos} />
    </JanelaVn>
  );
}

type Acoes = { /** a lista está sendo relida: o retorno espera a situação de agora */ relendo: boolean; aoVer: (v: Vistoria) => void; aoRetornar: (v: Vistoria) => void; aoGerarPDF: (v: Vistoria) => void };

/** A vistoria ao lado da Lista. Sair dela conta as alterações como vistas, como fechar a janela. */
export function DetalheDaVistoria({ v, currentUser, relendo, aoVer, aoRetornar, aoGerarPDF }: Acoes & { v: Vistoria; currentUser: UsuarioLogado }) {
  const { camposNaoLidos, temNaoLidos, marcarComoLido } = useFieldHighlight('vistorias_patio', v.id, currentUser);
  const marcar = useRef<(() => void) | null>(null);
  useEffect(() => { marcar.current = temNaoLidos ? marcarComoLido : null; });
  useEffect(() => () => marcar.current?.(), []);   // só o que apareceu realçado conta como visto; sem novidade lida, nada se grava
  const atrasada = estaAtrasada(v, hojeISO());
  return (
    <div className="acn-vis-detalhe" data-teste="detalhe-da-vistoria">
      <TituloVn selos={<SeloDaVistoria v={v} />} sub={[v.veiculo_modelo, v.tipo_servico].filter(Boolean).join(' · ')}>{v.veiculo_placa || '—'}</TituloVn>
      <AcoesVn fim={<>
        <Botao variante="discreto" icone={mdiOpenInNew} onClick={() => aoVer(v)}>Abrir numa janela</Botao>
        <Botao variante="discreto" icone={mdiLink} onClick={() => copiarLink(v)}>Copiar o link</Botao>
      </>}>
        {!jaVoltou(v) && <Botao variante="primario" icone={mdiCarArrowRight} onClick={() => aoRetornar(v)} disabled={relendo}>Registrar retorno</Botao>}
        <Botao variante={jaVoltou(v) ? 'primario' : 'secundario'} icone={mdiFilePdfBox} onClick={() => aoGerarPDF(v)}>Gerar PDF</Botao>
      </AcoesVn>
      <DadosVn dados={[
        { rotulo: 'Destino', valor: v.destino || '—' }, { rotulo: 'Saiu em', valor: fmtDt(v.data_saida) },
        jaVoltou(v) ? { rotulo: 'Voltou em', valor: fmtDt(v.data_retorno) } : { rotulo: 'Previsão de retorno', valor: fmtDia(v.previsao_retorno), tom: atrasada ? 'ruim' : undefined },
      ]} />
      <Ficha v={v} novos={camposNaoLidos} />
    </div>
  );
}

export function LinhaDaVistoria({ v, naoLida }: { v: Vistoria; naoLida: boolean }) {
  return (
    <ItemVn codigo={v.veiculo_placa || '—'} selo={<SeloDaVistoria v={v} />} titulo={[v.tipo_servico, v.destino].filter(Boolean).join(' — ')}
      sub={[v.veiculo_modelo, v.numero_documento && `${v.tipo_documento}: ${v.numero_documento}`, jaVoltou(v) ? `voltou em ${fmtDia(v.data_retorno && diaISO(new Date(v.data_retorno)))}` : v.previsao_retorno && `volta em ${fmtDia(v.previsao_retorno)}`].filter(Boolean).join(' · ')}
      extra={naoLida && <small className="acn-vis-novidade">Alterada desde a última vez que você viu</small>} />
  );
}

const MAXIMO_DE_RETORNOS = 30;
/** As duas tabelas, com todas as colunas de antes: o que está em campo e os retornados. */
export function TabelasDeVistorias({ vistorias, naoLidas, relendo, aoVer, aoRetornar, aoGerarPDF }: Acoes & { vistorias: Vistoria[]; naoLidas: Set<unknown> }) {
  const hoje = hojeISO();
  const pendentes = vistorias.filter(v => !jaVoltou(v)), concluidas = vistorias.filter(jaVoltou);
  return (
    <>
      {pendentes.length > 0 && (
        <BlocoVn titulo={`Veículos e serviços em campo (${pendentes.length})`}>
          <div className="acn-rolagem"><table className="acn-tabela acn-densa" data-teste="vistorias-em-campo">
            <thead><tr><th>Tipo de serviço</th><th>Documento</th><th>Solicitante</th><th>Placa</th><th>Modelo</th><th>Destino</th><th>Saída</th><th>Prev. retorno</th><th>Situação</th><th>Ações</th></tr></thead>
            <tbody>
              {pendentes.map(v => (
                <tr key={v.id} className={naoLidas.has(String(v.id)) ? 'acn-linha-nova' : undefined}>
                  <td>{v.tipo_servico}</td>
                  <td className="acn-nowrap">{v.tipo_documento}: <strong className="acn-forte">{v.numero_documento || '—'}</strong></td>
                  <td>{v.solicitante || '—'}</td>
                  <td className="acn-nowrap"><strong className="acn-forte">{v.veiculo_placa}</strong></td>
                  <td>{v.veiculo_modelo || '—'}</td>
                  <td>{v.destino || '—'}</td>
                  <td>{fmtDt(v.data_saida)}</td>
                  {/* a cor vai num span: a regra geral das tabelas pinta o próprio td por cima de qualquer classe */}
                  <td className="acn-nowrap"><span className={estaAtrasada(v, hoje) ? 'acn-txt-erro' : undefined} title={estaAtrasada(v, hoje) ? 'Retorno atrasado' : undefined}>{fmtDia(v.previsao_retorno)}</span></td>
                  <td><SeloDaVistoria v={v} /></td>
                  <td>
                    <div className="acn-acoes-linha">
                      <Botao pequeno variante="primario" onClick={() => aoRetornar(v)} disabled={relendo}>Retorno</Botao>
                      <Botao pequeno onClick={() => aoVer(v)}>Ver</Botao>
                      <Botao pequeno onClick={() => aoGerarPDF(v)}>PDF</Botao>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </BlocoVn>
      )}
      {concluidas.length > 0 && (
        <BlocoVn titulo={`Histórico: retornados (${concluidas.length})`}>
          <div className="acn-rolagem"><table className="acn-tabela acn-densa" data-teste="vistorias-retornadas">
            <thead><tr><th>Tipo de serviço</th><th>Placa</th><th>Modelo</th><th>Destino</th><th>Saída</th><th>Retorno</th><th>Resp. retorno</th><th>Ações</th></tr></thead>
            <tbody>
              {concluidas.slice(0, MAXIMO_DE_RETORNOS).map(v => (
                <tr key={v.id} className={naoLidas.has(String(v.id)) ? 'acn-linha-nova' : undefined}>
                  <td>{v.tipo_servico}</td>
                  <td className="acn-nowrap"><strong className="acn-forte">{v.veiculo_placa}</strong></td>
                  <td>{v.veiculo_modelo || '—'}</td>
                  <td>{v.destino || '—'}</td>
                  <td>{fmtDt(v.data_saida)}</td>
                  <td>{fmtDt(v.data_retorno)}</td>
                  <td>{v.responsavel_recebimento || '—'}</td>
                  <td>
                    <div className="acn-acoes-linha">
                      <Botao pequeno onClick={() => aoVer(v)}>Ver</Botao>
                      <Botao pequeno onClick={() => aoGerarPDF(v)}>PDF</Botao>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
          {concluidas.length > MAXIMO_DE_RETORNOS && <div className="acn-ajuda acn-vis-nota">Mostrando os {MAXIMO_DE_RETORNOS} retornos mais recentes de {concluidas.length}. A Lista mostra todos.</div>}
        </BlocoVn>
      )}
    </>
  );
}
