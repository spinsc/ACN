import React from 'react';
import { mdiMessageTextOutline, mdiLink } from '@mdi/js';
import { Botao, Selo } from './Interface';
import { AcoesVn, FaixaVn, LinhaVn, ParteVn, TituloVn } from './VisualNovo';
import { JanelaVn } from './VisualNovoJanela';
import { copiarLinkDoRegistroComAviso } from './RegistroNoEndereco';   // 26/11/2026 (Fase 3 do plano de endereços): "Copiar link" da OS
import { QuadroComprasLigadas } from './ComprasLigadas';
import { QuadroServicosLigados } from './TerceirosLigados';
import { progressoDaOS, quemTemQueAgir } from './SacFluxo';
import { DiasNaEtapa, StatusDaOS } from './SacPecas';
import { LinkDeArquivo, GrupoDeArquivos } from './ArquivoPrivadoTela';   // 26/11/2026 (Etapa 17, onda 5b): assinatura no bucket privado, aberta por endereço assinado
import { ViagensLigadas } from './ViagemVinculos';
import type { ItemSac, OrdemSac } from './SacTipos';
import type { UsuarioLogado } from './UsuarioLogado';

// ─────────────────────────────────────────────────────────────────────────────
// RESUMO COMPLETO DA OS — pedido do usuário em 08/10/2026
// Tudo que está registrado na OS, agrupado por assunto (quem é o cliente, o que é o equipamento ou veículo, andamento com as datas, valores, itens da cotação, responsáveis, observações,
// arquivos). Só aparece o campo que tem valor: a OS recém-aberta não mostra dezenas de "—". É só leitura: as ações (cotação, aprovação, execução…) são os botões da OS.
// 27/12/2026 (visual novo, etapa 23): o mesmo resumo abre em janela (no Quadro, na Tabela, por link) e ao lado da Lista; o que é e o que fazer na coluna principal; quem, quando e quanto na lateral.
// ─────────────────────────────────────────────────────────────────────────────
type Data = string | null | undefined;
const dia = (d: Data) => !d ? '' : /^\d{4}-\d{2}-\d{2}$/.test(String(d)) ? String(d).split('-').reverse().join('/') : new Date(d).toLocaleDateString('pt-BR');
const diaHora = (d: Data) => !d ? '' : new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const reais = (v: unknown) => (v == null || v === '' || Number.isNaN(Number(v))) ? '' : 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const horas = (v: unknown) => (v == null || v === '' || Number.isNaN(Number(v))) ? '' : String(Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 })) + ' h';
const sim = (v: unknown) => v === true ? 'Sim' : v === false ? 'Não' : '';
const lista = <T,>(v: unknown): T[] => Array.isArray(v) ? v as T[] : [];
const temValor = (v: unknown) => v !== '' && v != null && v !== false;
/** Texto comprido (defeito, resumo, observação) ocupa a linha inteira; o curto fica em "rótulo … valor". */
const ehLongo = (v: unknown) => typeof v === 'string' && (v.length > 48 || v.includes('\n'));

/** Uma linha de dado: o rótulo e o valor (vazio ou falso = a linha não aparece). */
type Linha = [string, React.ReactNode];
/** Um assunto da OS. Sem nenhum campo com valor e sem filhos, não aparece. */
function Grupo({ titulo, linhas, children }: { titulo: string; linhas?: Linha[]; children?: React.ReactNode }) {
  const comValor = (linhas || []).filter(([, v]) => temValor(v));
  if (!comValor.length && !children) return null;
  return (
    <ParteVn titulo={titulo}>
      <div className="acn-pcp-caixa">
        {comValor.map(([rot, v]) => ehLongo(v) ? <div key={rot} className="acn-sacv-longo"><b>{rot}</b><p>{v}</p></div> : <LinhaVn key={rot} nome={rot}>{v}</LinhaVn>)}
        {children}
      </div>
    </ParteVn>
  );
}

// as listas da OS são jsonb e misturam texto solto (OS antiga) com objeto
type Peca = string | { descricao?: string; nome?: string; equipamento?: string; produto?: string; modelo?: string; numero_serie?: string; quantidade?: number; presente?: boolean };
type Arquivo = { nome?: string; url?: string };
const nomeDe = (x: Peca) => typeof x === 'string' ? x : (x?.descricao || x?.nome || x?.equipamento || x?.produto || JSON.stringify(x));
const ausente = (a: Peca) => typeof a !== 'string' && a.presente === false;
const enderecoDa = (f: string | Arquivo) => typeof f === 'string' ? f : f?.url;

type PropsDoResumo = { os: OrdemSac; currentUser?: UsuarioLogado | null; fichaNumero?: string; onAbrirFicha?: (() => void) | null };
const ehVeicular = (os: OrdemSac) => !!os.is_manutencao_veicular;
/** O essencial numa linha: quem é o cliente, o que é, quantos, e a entrega. */
const essencial = (os: OrdemSac) => [os.empresa || 'SAC', ehVeicular(os) ? 'OS de veículo' : 'OS de equipamento', os.tipo_servico, os.cliente_nome, os.equipamento_nome || os.veiculo_modelo || os.modelo,
  os.quantidade! > 1 ? `${os.quantidade} un` : null, os.data_prevista_entrega && `entrega ${dia(os.data_prevista_entrega)}`].filter(Boolean).join(' · ');
const copiarLink = (os: OrdemSac) => copiarLinkDoRegistroComAviso('sac', 'os', os.id, 'da OS');

/** Onde a OS está no caminho dela (Laboratório ou veículo, cobrada ou sem cobrança) e o que falta para andar. */
function Situacao({ os, fichaNumero, onAbrirFicha }: PropsDoResumo) {
  const progresso = progressoDaOS(os), age = quemTemQueAgir(os);
  return <>
    {age && <FaixaVn tom="info" titulo={`Aguarda: ${age.quem}`}>{age.oque}. <DiasNaEtapa os={os} /></FaixaVn>}
    {progresso && (
      <div className="acn-sacv-andamento">
        <b>Andamento da OS — etapa {progresso.indice + 1} de {progresso.total}</b>
        <ol className="acn-sac-passos" aria-label="Etapas da OS">
          {progresso.passos.map(p => <li key={p.nome} className={p.estado} aria-current={p.estado === 'atual' ? 'step' : undefined}>{p.nome}</li>)}
        </ol>
      </div>
    )}
    {os.garantia_id && onAbrirFicha && (
      <FaixaVn tom="info" titulo="Garantia" acao={<Botao pequeno onClick={onAbrirFicha}>Abrir a ficha {fichaNumero}</Botao>}>Esta OS nasceu da ficha do atendimento em garantia.</FaixaVn>
    )}
  </>;
}

/** O que é e o que tem que ser feito. */
function Principal({ os, currentUser = null }: PropsDoResumo) {
  const veicular = ehVeicular(os);
  const itens = lista<ItemSac>(os.itens_revisados).length ? lista<ItemSac>(os.itens_revisados) : lista<ItemSac>(os.itens_cotacao);
  const equipamentos = lista<Peca>(os.equipamentos_lista), acessorios = lista<Peca>(os.acessorios), materiais = lista<Peca>(os.materiais_utilizados);
  const arquivos = lista<Arquivo>(os.arquivos_os), entrada = lista<string | Arquivo>(os.fotos_entrada), saida = lista<string | Arquivo>(os.fotos_saida);
  const logsEng = lista<unknown>(os.logs_acompanhamento_eng);
  const comDocumentos = arquivos.length > 0 || entrada.length > 0 || saida.length > 0 || os.assinatura_aprovacao_url || os.assinatura_saida_url;
  const descricaoDaOS = `${os.numero_os || ''} — ${os.cliente_nome || os.equipamento_nome || ''}`.replace(/ — $/, '');
  return <>
      <Grupo titulo="Serviço" linhas={[
        ['Tipo de serviço', os.tipo_servico], ['Tipo de projeto', os.tipo_projeto], ['Atendimento', os.tipo_avaliacao],
        ['Lote', os.lote_id ? (os.lote_descricao || 'Faz parte de um lote de OS') : ''], ['Setor de execução', os.setor_execucao],
        ['Defeito reclamado', os.defeito_reclamado], ['Resumo dos serviços', os.resumo_servicos],
        ['Acompanhamento da engenharia', os.acompanhamento_engenharia ? 'Sim' : ''], ['Aberta por', os.criado_por_nome],
      ]} />

      <Grupo titulo={veicular ? 'Veículo' : 'Equipamento'} linhas={[
        [veicular ? 'Veículo' : 'Equipamento', os.equipamento_nome], ['Marca', os.marca], ['Modelo', os.modelo], ['Modelo do veículo', os.veiculo_modelo],
        ['Chassi', os.chassi], ['Nº de série', os.numero_serie], ['Quantidade', os.quantidade! > 1 ? os.quantidade : ''],
      ]}>
        {equipamentos.length > 0 && (
          <div className="acn-sacv-longo"><b>Lista de equipamentos ({equipamentos.length})</b>
            <ul className="acn-srs-lista">{equipamentos.map((x, i: number) => <li key={i}>{typeof x === 'string' ? x : [x.nome || x.equipamento, x.modelo, x.numero_serie && 'SN ' + x.numero_serie].filter(Boolean).join(' · ') || nomeDe(x)}</li>)}</ul>
          </div>
        )}
        {acessorios.length > 0 && (
          <div className="acn-sacv-longo"><b>Acessórios</b><span className="acn-srs-selos">
            {acessorios.map((a, i: number) => <Selo key={i} familia={ausente(a) ? 'erro' : 'ok'} ponto={false}>{ausente(a) ? '✗ ' : '✓ '}{nomeDe(a)}</Selo>)}
          </span></div>
        )}
      </Grupo>

      {itens.length > 0 && (
        <ParteVn titulo={`Itens da cotação${lista(os.itens_revisados).length ? ' (revisados)' : ''}`}>
            <div className="acn-rolagem">
              <table className="acn-tabela acn-densa">
                <thead><tr><th>Código</th><th>Descrição</th><th className="acn-dir">Qtd.</th><th className="acn-dir">Unitário</th><th className="acn-dir">Total</th></tr></thead>
                <tbody>{itens.map((i, k: number) => (
                  <tr key={k}><td>{i.codigo || '—'}</td><td>{i.descricao || '—'}</td><td className="acn-dir acn-num">{i.quantidade ?? ''}</td>
                    <td className="acn-dir acn-num">{reais(i.valor_unitario)}</td><td className="acn-dir acn-num acn-forte">{reais((Number(i.quantidade) || 0) * (Number(i.valor_unitario) || 0))}</td></tr>
                ))}</tbody>
              </table>
            </div>
        </ParteVn>
      )}

      {materiais.length > 0 && (
        <Grupo titulo="Materiais utilizados">
          <ul className="acn-srs-lista nu">{materiais.map((m, i: number) => <li key={i}>{typeof m === 'string' ? m : [m.descricao || m.nome, m.quantidade != null && '× ' + m.quantidade].filter(Boolean).join(' ')}</li>)}</ul>
        </Grupo>
      )}

      {/* 05/11/2026: a viagem ligada à OS (a que nasceu dela, a que gerou a OS ou a ligada à mão); a faixa some se não há nenhuma */}
      <ViagensLigadas tipo="os" id={os.id} />

      {/* 26/10/2026: o SAC pede compra a partir da OS e vê aqui o andamento (a compra fica ligada à OS pelo vínculo; ver ComprasLigadas.tsx) */}
      <QuadroComprasLigadas vinculoTipo="os" vinculoId={os.id} descricao={descricaoDaOS}
        titulo="Compras desta OS" origemSetor="SAC" currentUser={currentUser} podePedir={!['Entregue', 'Cancelada'].includes(os.status!)} />

      {/* 23/11/2026 (T5 de Serviços de terceiros): os serviços de quem é de fora ligados a esta OS, com a situação; o botão do menu ⋯ da OS continua valendo */}
      <QuadroServicosLigados ligacaoTipo="os" ligacaoId={os.id} descricao={descricaoDaOS}
        currentUser={currentUser} podePedir={os.status !== 'Cancelada'} titulo="Serviços de terceiros desta OS" />

      <Grupo titulo="Observações" linhas={[
        ['Observações', os.observacoes], ['Observações do laboratório', os.observacoes_lab], ['Observações da manutenção', os.observacoes_manutencao],
      ]}>
        {logsEng.length > 0 && <div className="acn-fraco">{logsEng.length} registro(s) de acompanhamento da engenharia — abra "Acompanhamento" para ler.</div>}
      </Grupo>

      {comDocumentos && (
        <Grupo titulo="Arquivos e fotos">
          <GrupoDeArquivos zip={`${os.numero_os || 'OS'} - arquivos`}>
          <div className="acn-srs-arquivos">
            {arquivos.map((a, i: number) => <LinkDeArquivo nome={a.nome} key={'a' + i} valor={a.url}>{a.nome || 'Arquivo ' + (i + 1)}</LinkDeArquivo>)}
            {os.assinatura_aprovacao_url && <LinkDeArquivo nome="Assinatura da aprovacao" valor={os.assinatura_aprovacao_url}>Assinatura da aprovação</LinkDeArquivo>}
            {os.assinatura_saida_url && <LinkDeArquivo nome="Assinatura da saida" valor={os.assinatura_saida_url}>Assinatura da saída</LinkDeArquivo>}
            {entrada.map((f, i: number) => <LinkDeArquivo key={'e' + i} valor={enderecoDa(f)} nome={`foto de entrada ${i + 1}`}>Foto de entrada {i + 1}</LinkDeArquivo>)}
            {saida.map((f, i: number) => <LinkDeArquivo key={'s' + i} valor={enderecoDa(f)} nome={`foto de saída ${i + 1}`}>Foto de saída {i + 1}</LinkDeArquivo>)}
          </div>
          </GrupoDeArquivos>
        </Grupo>
      )}
  </>;
}

/** Quem, quando e quanto. */
function Lateral({ os }: { os: OrdemSac }) {
  return <>
      <Grupo titulo="Cliente" linhas={[
        ['Cliente', os.cliente_nome], ['Empresa / órgão', os.empresa_orgao], ['CPF / CNPJ', os.cpf_cnpj], ['Telefone', os.telefone], ['E-mail', os.email], ['Endereço', os.endereco],
        ['Faturar para', os.razao_social_faturamento], ['CNPJ de faturamento', os.cnpj_faturamento], ['Endereço de faturamento', os.endereco_faturamento],
      ]} />

      <Grupo titulo="Andamento" linhas={[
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
        <Grupo titulo="Atendimento já realizado (fora da fábrica)" linhas={[
          ['Feito em', dia(os.atendimento_externo.data)], ['Quem fez', os.atendimento_externo.executor], ['O que foi feito', os.atendimento_externo.observacao],
          ['Registrado por', [os.atendimento_externo.registrado_por, os.atendimento_externo.registrado_em && diaHora(os.atendimento_externo.registrado_em)].filter(Boolean).join(' · ')],
          ['Etapa antes do registro', os.atendimento_externo.etapa_de_antes],
        ]} />
      )}

      <Grupo titulo="Valores" linhas={[
        ['Orçamento', reais(os.valor_orcamento)], ['Orçamento revisado', reais(os.valor_orcamento_revisado)], ['Valor total', reais(os.valor_total)], ['Mão de obra', reais(os.valor_mao_de_obra)],
        ['Deslocamento', reais(os.despesa_deslocamento)], ['Hospedagem', reais(os.despesa_hospedagem)], ['Alimentação', reais(os.despesa_alimentacao)], ['Total de despesas', reais(os.total_despesas)],
        ['Condições de pagamento', os.condicoes_pagamento], ['Horas cobradas na cotação', horas(os.horas_cobradas_cotacao)],
        ['Horas do orçamento (KPI)', horas(os.kpi_orcamento_horas)], ['Horas da execução (KPI)', horas(os.kpi_execucao_horas)],
      ]} />

      <Grupo titulo="Responsáveis" linhas={[
        ['Responsável da OS', os.responsavel_nome], ['Técnico', os.tecnico_responsavel], ['Segundo técnico', os.tecnico_producao_2_nome],
        ['Equipe', os.equipe_nome], ['Modo de execução', os.modo_execucao], ['Fiscal', os.responsavel_fiscal],
      ]} />
  </>;
}

/** A janela: no Quadro, na Tabela e por link. */
export default function SacResumoOS({ os, onClose, onAcompanhamento, currentUser = null, fichaNumero = '', onAbrirFicha = null }: PropsDoResumo & { onClose: () => void; onAcompanhamento?: () => void }) {
  return (
    <JanelaVn className="acn-sacv-resumo" titulo={<>OS {os.numero_os}</>} nome={'Resumo da OS ' + os.numero_os} selos={<StatusDaOS os={os} />} sub={essencial(os)} onFechar={onClose} lado={<Lateral os={os} />}
      acoes={<>
        {onAcompanhamento && <Botao variante="primario" icone={mdiMessageTextOutline} onClick={onAcompanhamento} title="O que foi anotado no andamento desta OS, com @menção">Acompanhamento</Botao>}
        <Botao variante="discreto" icone={mdiLink} aria-label="Copiar o link desta OS" title="Copiar o link desta OS para colar numa mensagem ou e-mail" onClick={() => copiarLink(os)}>Copiar link</Botao>
      </>}>
      <Situacao os={os} fichaNumero={fichaNumero} onAbrirFicha={onAbrirFicha} />
      <Principal os={os} currentUser={currentUser} />
    </JanelaVn>
  );
}

/** A OS ao lado da Lista, com os botões dela no alto. */
export function SacResumoAoLado({ os, currentUser, fichaNumero, onAbrirFicha, selos, acoes, menu }: PropsDoResumo & { selos: React.ReactNode; acoes: React.ReactNode; menu: React.ReactNode }) {
  return (
    <div className="acn-sacv-resumo" data-teste="os-ao-lado">
      <TituloVn selos={<><StatusDaOS os={os} />{selos}</>} sub={essencial(os)}
        acoes={<Botao variante="discreto" pequeno icone={mdiLink} aria-label="Copiar o link desta OS" title="Copiar o link desta OS para colar numa mensagem ou e-mail" onClick={() => copiarLink(os)} />}>{os.numero_os}</TituloVn>
      <AcoesVn fim={menu}>{acoes}</AcoesVn>
      <div className="acn-sacv-situacao"><Situacao os={os} fichaNumero={fichaNumero} onAbrirFicha={onAbrirFicha} /></div>
      <div className="acn-sacv-colunas"><div><Principal os={os} currentUser={currentUser} /></div><div><Lateral os={os} /></div></div>
    </div>
  );
}
