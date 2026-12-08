import React from 'react';
import { Botao, Selo, BotaoFechar } from './Interface';
import { mdiMessageTextOutline, mdiLink } from '@mdi/js';
import { copiarLinkDoRegistroComAviso } from './RegistroNoEndereco';   // 26/11/2026 (Fase 3 do plano de endereços): "Copiar link" da OS
import { QuadroComprasLigadas } from './ComprasLigadas';
import { QuadroServicosLigados } from './TerceirosLigados';
import { progressoDaOS } from './SacFluxo';
import { LinkDeArquivo, GrupoDeArquivos } from './ArquivoPrivadoTela';   // 26/11/2026 (Etapa 17, onda 5b): assinatura no bucket privado, aberta por endereço assinado
import { ViagensLigadas } from './ViagemVinculos';
import type { Livre } from './LivreTipos';

// ─────────────────────────────────────────────────────────────────────────────
// RESUMO COMPLETO DA OS — pedido do usuário em 08/10/2026
// No Kanban do SAC, clicar no card abre este painel com TUDO que está registrado na OS, agrupado por assunto (quem é o cliente, o que é o equipamento ou veículo, andamento
// com as datas, valores, itens da cotação, responsáveis, observações, arquivos). Só aparece o campo que tem valor: a OS recém-aberta não mostra dezenas de "—".
// É só leitura: as ações (cotação, aprovação, execução…) continuam nos botões do card, como sempre.
// 01/12/2026 (pedido do usuário: "tornar o modal da OS mais parecido com o modal da OP"): a janela passou a ter o desenho da janela da OP (`OplDetalheModal`): painel grande de duas colunas,
// cabeçalho com a empresa, o número, o status e o essencial numa linha, as ações à direita, a barra de andamento no alto e o resto em cartões (o que é e o que fazer na coluna principal;
// quem, quando e quanto na lateral). Os cartões, os campos e as linhas de data são as MESMAS classes da OP (`acn-opl-*`); nenhum campo foi tirado nem inventado.
// ─────────────────────────────────────────────────────────────────────────────
const dia = (d: string) => !d ? '' : /^\d{4}-\d{2}-\d{2}$/.test(String(d)) ? String(d).split('-').reverse().join('/') : new Date(d).toLocaleDateString('pt-BR');
const diaHora = (d: string) => !d ? '' : new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const reais = (v: unknown) => (v == null || v === '' || Number.isNaN(Number(v))) ? '' : 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const horas = (v: unknown) => (v == null || v === '' || Number.isNaN(Number(v))) ? '' : String(Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 })) + ' h';
const sim = (v: unknown) => v === true ? 'Sim' : v === false ? 'Não' : '';
const lista = (v: unknown): Livre[] => Array.isArray(v) ? v : [];
const temValor = (v: unknown) => v !== '' && v != null && v !== false;
/** Texto comprido (defeito, resumo, observação) ocupa a linha inteira do cartão; o curto fica em duas colunas, como na OP. */
const ehLongo = (v: unknown) => typeof v === 'string' && (v.length > 48 || v.includes('\n'));

/** Um cartão como os da OP: título com emoji, e os campos que têm valor (em duas colunas, ou em linhas "rótulo … valor" para datas e valores). Sem nenhum campo e sem filhos, não aparece. */
/** Uma linha de dado: o rótulo e o valor (vazio ou falso = a linha não aparece). */
type Linha = [string, React.ReactNode];
function Grupo({ titulo, linhas, modo = 'campos', children }: { titulo: string; linhas?: Linha[]; modo?: 'campos' | 'linhas'; children?: React.ReactNode }) {
  const comValor = (linhas || []).filter(([, v]) => temValor(v));
  if (!comValor.length && !children) return null;
  return (
    <section className="acn-opl-card">
      <header className="acn-opl-card-cab"><span>{titulo}</span></header>
      <div className="acn-opl-card-corpo">
        {comValor.length > 0 && (modo === 'linhas'
          ? (
            <div className="acn-opl-prazos">
              {comValor.map(([rot, v]) => (
                <div key={rot} className="acn-opl-prazo"><span className="acn-opl-rot">{rot}</span><span className="acn-opl-val">{v}</span></div>
              ))}
            </div>
          )
          : (
            <div className="acn-opl-campos">
              {comValor.map(([rot, v]) => (
                <div key={rot} className={'acn-opl-campo' + (ehLongo(v) ? ' cheio' : '')}><div className="acn-opl-rot">{rot}</div><div className="acn-opl-val">{v}</div></div>
              ))}
            </div>
          ))}
        {children}
      </div>
    </section>
  );
}

export default function SacResumoOS({ os, onClose, onAcompanhamento, currentUser = null, fichaNumero = '', onAbrirFicha = null }: Livre) {
  if (!os) return null;
  const progresso = progressoDaOS(os);   // S5 (29/10/2026): onde a OS está no caminho dela (Laboratório ou veículo, cobrada ou sem cobrança)
  const veicular = !!os.is_manutencao_veicular;
  const itens = lista(os.itens_revisados).length ? lista(os.itens_revisados) : lista(os.itens_cotacao);
  const equipamentos = lista(os.equipamentos_lista);
  const acessorios = lista(os.acessorios);
  const materiais = lista(os.materiais_utilizados);
  const arquivos = lista(os.arquivos_os);
  const nomeDe = (x: Livre) => typeof x === 'string' ? x : (x?.descricao || x?.nome || x?.equipamento || x?.produto || JSON.stringify(x));
  const logsEng = lista(os.logs_acompanhamento_eng);
  const previsao = dia(os.data_prevista_entrega);
  // o essencial numa linha, como o cabeçalho da OP: quem é o cliente, o que é, quantos, e a entrega
  const fatos = [os.cliente_nome, os.equipamento_nome || os.veiculo_modelo || os.modelo, os.quantidade > 1 ? `${os.quantidade} un` : null].filter(Boolean);
  const comDocumentos = arquivos.length > 0 || lista(os.fotos_entrada).length > 0 || lista(os.fotos_saida).length > 0 || os.assinatura_aprovacao_url || os.assinatura_saida_url;
  const descricaoDaOS = `${os.numero_os || ''} — ${os.cliente_nome || os.equipamento_nome || ''}`.replace(/ — $/, '');

  return (
    <div className="acn-opl-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="acn-opl" role="dialog" aria-label={'Resumo da OS ' + os.numero_os}>

        {/* ── Cabeçalho: quem é a OS, o essencial em uma linha, o status e as ações ── */}
        <header className="acn-opl-cab acn-opl-cab-op">
          <div className="acn-opl-cab-txt">
            <div className="acn-opl-cab-sup">{os.empresa || 'SAC'} · {veicular ? 'OS de veículo' : 'OS de equipamento'}{os.tipo_servico ? ` · ${os.tipo_servico}` : ''}</div>
            <div className="acn-opl-cab-tit">
              <span>OS {os.numero_os}</span>
              <Selo familia="neutro" ponto={false}>{os.status}</Selo>
            </div>
            {(fatos.length > 0 || previsao) && <div className="acn-opl-cab-fatos">{fatos.join(' · ')}{previsao && ` · entrega ${previsao}`}</div>}
          </div>
          <div className="acn-opl-cab-acoes">
            {onAcompanhamento && <Botao variante="primario" icone={mdiMessageTextOutline} onClick={onAcompanhamento} title="O que foi anotado no andamento desta OS, com @menção">Acompanhamento</Botao>}
            <Botao variante="discreto" icone={mdiLink} aria-label="Copiar o link desta OS" title="Copiar o link desta OS para colar numa mensagem ou e-mail" onClick={() => copiarLinkDoRegistroComAviso('sac', 'os', os.id, 'da OS')}>Copiar link</Botao>
            <BotaoFechar onClick={onClose} />
          </div>
        </header>

        <div className="acn-opl-corpo">
          {/* ── Situação: onde a OS está no caminho dela (a barra de andamento) ── */}
          {(progresso || (os.garantia_id && onAbrirFicha)) && (
            <div className="acn-opl-situacao">
              {progresso && (
                <>
                  <div className="acn-opl-rot">Andamento da OS — etapa {progresso.indice + 1} de {progresso.total}</div>
                  <ol className="acn-sac-passos" aria-label="Etapas da OS">
                    {progresso.passos.map(p => <li key={p.nome} className={p.estado} aria-current={p.estado === 'atual' ? 'step' : undefined}>{p.nome}</li>)}
                  </ol>
                </>
              )}
              {os.garantia_id && onAbrirFicha && (
                <div className="acn-opl-aviso ok">
                  <div className="acn-opl-aviso-txt"><strong>🛡️ Garantia</strong><span>Esta OS nasceu da ficha do atendimento em garantia.</span></div>
                  <Botao pequeno variante="secundario" onClick={onAbrirFicha}>Abrir a ficha {fichaNumero}</Botao>
                </div>
              )}
            </div>
          )}

          {/* ═════════ Coluna principal: o que é e o que tem que ser feito ═════════ */}
          <div className="acn-opl-col">
            <Grupo titulo="🔧 Serviço" linhas={[
              ['Tipo de serviço', os.tipo_servico], ['Tipo de projeto', os.tipo_projeto], ['Atendimento', os.tipo_avaliacao],
              ['Lote', os.lote_id ? (os.lote_descricao || 'Faz parte de um lote de OS') : ''], ['Setor de execução', os.setor_execucao],
              ['Defeito reclamado', os.defeito_reclamado], ['Resumo dos serviços', os.resumo_servicos],
              ['Acompanhamento da engenharia', os.acompanhamento_engenharia ? 'Sim' : ''], ['Aberta por', os.criado_por_nome],
            ]} />

            <Grupo titulo={veicular ? '🚗 Veículo' : '📦 Equipamento'} linhas={[
              [veicular ? 'Veículo' : 'Equipamento', os.equipamento_nome], ['Marca', os.marca], ['Modelo', os.modelo], ['Modelo do veículo', os.veiculo_modelo],
              ['Chassi', os.chassi], ['Nº de série', os.numero_serie], ['Quantidade', os.quantidade > 1 ? os.quantidade : ''],
            ]}>
              {equipamentos.length > 0 && (
                <div className="acn-opl-bloco"><div className="acn-opl-rot">Lista de equipamentos ({equipamentos.length})</div>
                  <ul className="acn-srs-lista">{equipamentos.map((x, i: number) => <li key={i}>{typeof x === 'string' ? x : [x.nome || x.equipamento, x.modelo, x.numero_serie && 'SN ' + x.numero_serie].filter(Boolean).join(' · ') || nomeDe(x)}</li>)}</ul>
                </div>
              )}
              {acessorios.length > 0 && (
                <div className="acn-opl-bloco"><div className="acn-opl-rot">Acessórios</div><span className="acn-srs-selos">
                  {acessorios.map((a, i: number) => <Selo key={i} familia={a.presente === false ? 'erro' : 'ok'} ponto={false}>{a.presente === false ? '✗ ' : '✓ '}{nomeDe(a)}</Selo>)}
                </span></div>
              )}
            </Grupo>

            {itens.length > 0 && (
              <section className="acn-opl-card">
                <header className="acn-opl-card-cab"><span>🧾 Itens da cotação{lista(os.itens_revisados).length ? ' (revisados)' : ''}</span></header>
                <div className="acn-opl-card-corpo">
                  <div className="acn-rolagem">
                    <table className="acn-opl-tab">
                      <thead><tr><th>Código</th><th>Descrição</th><th className="acn-dir">Qtd.</th><th className="acn-dir">Unitário</th><th className="acn-dir">Total</th></tr></thead>
                      <tbody>{itens.map((i, k: number) => (
                        <tr key={k}><td>{i.codigo || '—'}</td><td>{i.descricao || '—'}</td><td className="acn-dir acn-num">{i.quantidade ?? ''}</td>
                          <td className="acn-dir acn-num">{reais(i.valor_unitario)}</td><td className="acn-dir acn-num acn-forte">{reais((Number(i.quantidade) || 0) * (Number(i.valor_unitario) || 0))}</td></tr>
                      ))}</tbody>
                    </table>
                  </div>
                </div>
              </section>
            )}

            {materiais.length > 0 && (
              <Grupo titulo="🧰 Materiais utilizados">
                <ul className="acn-srs-lista nu">{materiais.map((m, i: number) => <li key={i}>{typeof m === 'string' ? m : [m.descricao || m.nome, m.quantidade != null && '× ' + m.quantidade].filter(Boolean).join(' ')}</li>)}</ul>
              </Grupo>
            )}

            {/* 05/11/2026: a viagem ligada à OS (a que nasceu dela, a que gerou a OS ou a ligada à mão); a faixa some se não há nenhuma */}
            <ViagensLigadas tipo="os" id={os.id} />

            {/* 26/10/2026: o SAC pede compra a partir da OS e vê aqui o andamento (a compra fica ligada à OS pelo vínculo; ver ComprasLigadas.tsx) */}
            <QuadroComprasLigadas vinculoTipo="os" vinculoId={os.id} descricao={descricaoDaOS}
              titulo="Compras desta OS" origemSetor="SAC" currentUser={currentUser} podePedir={!['Entregue', 'Cancelada'].includes(os.status)} />

            {/* 23/11/2026 (T5 de Serviços de terceiros): os serviços de quem é de fora ligados a esta OS, com a situação; o botão do menu ⋯ da OS continua valendo */}
            <QuadroServicosLigados ligacaoTipo="os" ligacaoId={os.id} descricao={descricaoDaOS}
              currentUser={currentUser} podePedir={os.status !== 'Cancelada'} titulo="Serviços de terceiros desta OS" />

            <Grupo titulo="📝 Observações" linhas={[
              ['Observações', os.observacoes], ['Observações do laboratório', os.observacoes_lab], ['Observações da manutenção', os.observacoes_manutencao],
            ]}>
              {logsEng.length > 0 && <div className="acn-fraco">{logsEng.length} registro(s) de acompanhamento da engenharia — abra "Acompanhamento" para ler.</div>}
            </Grupo>

            {comDocumentos && (
              <Grupo titulo="📎 Arquivos e fotos">
                <GrupoDeArquivos zip={`${os.numero_os || 'OS'} - arquivos`}>
                <div className="acn-srs-arquivos">
                  {arquivos.map((a, i: number) => <LinkDeArquivo nome={a.nome} key={'a' + i} valor={a.url}>{a.nome || 'Arquivo ' + (i + 1)}</LinkDeArquivo>)}
                  {os.assinatura_aprovacao_url && <LinkDeArquivo nome="Assinatura da aprovacao" valor={os.assinatura_aprovacao_url}>Assinatura da aprovação</LinkDeArquivo>}
                  {os.assinatura_saida_url && <LinkDeArquivo nome="Assinatura da saida" valor={os.assinatura_saida_url}>Assinatura da saída</LinkDeArquivo>}
                  {lista(os.fotos_entrada).map((f, i: number) => <LinkDeArquivo key={'e' + i} valor={typeof f === 'string' ? f : f?.url} nome={`foto de entrada ${i + 1}`}>Foto de entrada {i + 1}</LinkDeArquivo>)}
                  {lista(os.fotos_saida).map((f, i: number) => <LinkDeArquivo key={'s' + i} valor={typeof f === 'string' ? f : f?.url} nome={`foto de saída ${i + 1}`}>Foto de saída {i + 1}</LinkDeArquivo>)}
                </div>
                </GrupoDeArquivos>
              </Grupo>
            )}
          </div>

          {/* ═════════ Lateral: quem, quando e quanto ═════════ */}
          <div className="acn-opl-col">
            <Grupo titulo="👤 Cliente" linhas={[
              ['Cliente', os.cliente_nome], ['Empresa / órgão', os.empresa_orgao], ['CPF / CNPJ', os.cpf_cnpj], ['Telefone', os.telefone], ['E-mail', os.email], ['Endereço', os.endereco],
              ['Faturar para', os.razao_social_faturamento], ['CNPJ de faturamento', os.cnpj_faturamento], ['Endereço de faturamento', os.endereco_faturamento],
            ]} />

            <Grupo titulo="📅 Andamento" modo="linhas" linhas={[
              ['Abertura', diaHora(os.data_abertura)], ['Previsão de chegada do veículo', dia(os.previsao_chegada_veiculo)], ['Chegada do veículo', diaHora(os.data_chegada_veiculo)], ['Início do diagnóstico', diaHora(os.data_inicio_diagnostico)],
              ['Orçamento finalizado', diaHora(os.data_finalizacao_orcamento)], ['Prazo do orçamento', dia(os.prazo_orcamento)], ['Orçamento enviado ao cliente', diaHora(os.data_envio_orcamento)],
              ['Aprovação', os.aprovado === true ? [sim(os.aprovado), os.aprovador_nome && 'por ' + os.aprovador_nome, os.data_aprovacao && diaHora(os.data_aprovacao)].filter(Boolean).join(' · ') : os.aprovado === false ? 'Reprovado' : ''],
              ['Motivo da reprovação', os.motivo_reprovacao], ['Retirada após reprovação', [os.nome_retirada_reprovacao, dia(os.data_retirada_reprovacao)].filter(Boolean).join(' · ')],
              ['Provisionamento', [dia(os.data_provisionamento), os.periodo_provisionamento].filter(Boolean).join(' · ')],
              ['Previsão de entrega', dia(os.data_prevista_entrega)], ['Previsão pós-aprovação', dia(os.data_prevista_pos_aprovacao)],
              ['Início da execução', diaHora(os.data_inicio_execucao_lab || os.data_inicio_manutencao)], ['Execução finalizada', diaHora(os.data_finalizacao_execucao || os.data_conclusao_manutencao)],
              ['Saída', [diaHora(os.data_saida), os.nome_retirada_saida && 'retirado por ' + os.nome_retirada_saida].filter(Boolean).join(' · ')],
              ['Controle de qualidade', [os.resultado_cq, os.cq_auditor && 'por ' + os.cq_auditor, os.data_cq && diaHora(os.data_cq)].filter(Boolean).join(' · ')], ['Obs. da reprovação no CQ', os.obs_reprovacao_cq],
              ['Faturamento', [dia(os.data_faturamento), os.numero_nf && 'NF ' + os.numero_nf, os.numero_nf_servico && 'NFS-e ' + os.numero_nf_servico, os.data_emissao_nf && 'emitida em ' + diaHora(os.data_emissao_nf)].filter(Boolean).join(' · ')],
              ['Revisão de orçamento pendente', os.revisao_pendente ? 'Sim' : ''],
            ]} />

            {/* 30/10/2026: o atendimento que o SAC registrou como já realizado fora da fábrica (a OS foi direto a "Concluído") */}
            {os.atendimento_externo && (
              <Grupo titulo="🛠️ Atendimento já realizado (fora da fábrica)" linhas={[
                ['Feito em', dia(os.atendimento_externo.data)], ['Quem fez', os.atendimento_externo.executor], ['O que foi feito', os.atendimento_externo.observacao],
                ['Registrado por', [os.atendimento_externo.registrado_por, os.atendimento_externo.registrado_em && diaHora(os.atendimento_externo.registrado_em)].filter(Boolean).join(' · ')],
                ['Etapa antes do registro', os.atendimento_externo.etapa_de_antes],
              ]} />
            )}

            <Grupo titulo="💰 Valores" modo="linhas" linhas={[
              ['Orçamento', reais(os.valor_orcamento)], ['Orçamento revisado', reais(os.valor_orcamento_revisado)], ['Valor total', reais(os.valor_total)], ['Mão de obra', reais(os.valor_mao_de_obra)],
              ['Deslocamento', reais(os.despesa_deslocamento)], ['Hospedagem', reais(os.despesa_hospedagem)], ['Alimentação', reais(os.despesa_alimentacao)], ['Total de despesas', reais(os.total_despesas)],
              ['Condições de pagamento', os.condicoes_pagamento], ['Horas cobradas na cotação', horas(os.horas_cobradas_cotacao)],
              ['Horas do orçamento (KPI)', horas(os.kpi_orcamento_horas)], ['Horas da execução (KPI)', horas(os.kpi_execucao_horas)],
            ]} />

            <Grupo titulo="👥 Responsáveis" linhas={[
              ['Responsável da OS', os.responsavel_nome], ['Técnico', os.tecnico_responsavel], ['Segundo técnico', os.tecnico_producao_2_nome],
              ['Equipe', os.equipe_nome], ['Modo de execução', os.modo_execucao], ['Fiscal', os.responsavel_fiscal],
            ]} />
          </div>
        </div>
      </div>
    </div>
  );
}
