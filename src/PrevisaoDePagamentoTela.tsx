// A visão "Previsão dos pedidos" da aba Contas a pagar (P3a, 10/12/2026; decisões do Matheus Spinelli, plano local MODULO_FISCAL/PLANO_CONTAS_A_PAGAR.md, seção 10).
// Uma linha por fornecedor de cada pedido de compra comprado ou recebido desde 01/12/2026 que ainda não tem nota ligada, com as parcelas previstas pela condição de pagamento.
// A previsão NÃO é dívida: os números daqui ficam à parte dos títulos. Cada linha tem "Ligar a nota" (a janela da conferência nota × pedido; ligada, a previsão sai sozinha)
// e "Dispensar" (com motivo; "Voltar a prever" desfaz). A leitura vem da aba (ContasAPagarTela), que relê depois de cada mudança. Regras em PrevisaoDePagamento.ts.
import React, { useMemo, useState } from 'react';
import { mdiMagnify, mdiDownload, mdiLinkVariant, mdiEyeOffOutline, mdiUndo } from '@mdi/js';
import Icone from './Icone';
import { Botao, Chips, Faixa, Selo, hojeISO, type Tom } from './Interface';
import { pedirTexto } from './Feedback';
import { baixarPlanilha } from './ExportarPlanilha';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { OPCOES_DO_FILTRO_DE_EMPRESA, passaNoFiltroDeEmpresa, rotuloDaEmpresa, TODAS_AS_EMPRESAS, type FiltroDeEmpresa } from './Empresas';
import { podeVerValores } from './utils/permissoes';
import { LigarNotaDoPedido } from './ComprasConferenciaTela';
import {
  dataCurta, desenhoDaPrevisao, erroDoMotivoDaDispensa, MOSTRAR_PREVISAO, MOTIVO_MINIMO_DA_DISPENSA, nomeDaPrevisao, ordenarPrevisoes, passaNoMostrarPrevisao,
  prazoDaParcela, previsaoCombinaComABusca, resumoDaPrevisao, selosDaPrevisao, textoDaCondicao, type MostrarPrevisao, type Previsao, type SomaPrevista,
} from './PrevisaoDePagamento';
import { dispensarPrevisao, type LeituraDasPrevisoes } from './ContasAPagarDados';
import type { UsuarioLogado } from './UsuarioLogado';

const LIMITE_NA_TELA = 300;
const reais = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const somaEmTexto = (s: SomaPrevista) => `${s.qtd} parcela(s)`;
const formatarDoc = (d: string | null) => { const s = String(d || '').replace(/\D/g, ''); return s.length === 14 ? s.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5') : s.length === 11 ? s.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4') : (d || ''); };
const chaveDaPrevisao = (p: Previsao) => `${p.pedido_id}|${p.cotacao_id || ''}`;
const ROTULO_DO_MOSTRAR: Record<MostrarPrevisao, string> = {
  todas: 'Todas', atrasadas: 'Data passou', semana: 'Próximos 7 dias', mes: 'Próximos 30 dias', sem_data: 'Sem data', nao_lida: 'Condição não lida', sem_empresa: 'Sem empresa', dispensadas: 'Dispensadas',
};

export function PrevisaoDosPedidos({ lida, carregando, empresa, setEmpresa, currentUser, onMudou, onReler }: {
  lida: LeituraDasPrevisoes | null; carregando: boolean; empresa: FiltroDeEmpresa; setEmpresa: (v: string) => void; currentUser: UsuarioLogado;
  onMudou: (texto: string, tom?: Tom) => void; onReler: () => void;
}) {
  const [mostrarTxt, setMostrar] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'contas_a_pagar', chave: 'prever', padrao: 'todas', validar: v => (MOSTRAR_PREVISAO as string[]).includes(v) });
  const [busca, setBusca] = useState('');
  const [ligando, setLigando] = useState<Previsao | null>(null);
  const [ocupado, setOcupado] = useState('');
  const [erro, setErro] = useState<{ texto: string; reler: boolean } | null>(null);
  const mostrar = mostrarTxt as MostrarPrevisao;
  const hoje = lida?.lidas?.hoje || hojeISO();
  const semLeitura = !lida?.lidas;
  const todas = useMemo(() => lida?.lidas?.previsoes ?? [], [lida]);
  // o pedido sem empresa aparece em "Todas" como pendência; com uma empresa escolhida, só os dela
  const daEmpresa = useMemo(() => todas.filter(p => (empresa === TODAS_AS_EMPRESAS ? true : !!p.empresa && passaNoFiltroDeEmpresa(p.empresa, empresa))), [todas, empresa]);
  const resumo = useMemo(() => resumoDaPrevisao(daEmpresa, hoje), [daEmpresa, hoje]);
  const filtradas = useMemo(() => ordenarPrevisoes(daEmpresa.filter(p => passaNoMostrarPrevisao(p, mostrar, hoje) && previsaoCombinaComABusca(p, busca))), [daEmpresa, mostrar, hoje, busca]);
  const somaFiltradas = filtradas.reduce((s, p) => s + desenhoDaPrevisao(p).centavos, 0);
  const porEmpresa = Object.entries(resumo.porEmpresa).sort(([a], [b]) => a.localeCompare(b));

  const dispensar = async (p: Previsao) => {
    if (ocupado) return;
    const voltar = !!p.dispensa;
    const motivo = await pedirTexto(voltar
      ? `Voltar a prever o pagamento de ${nomeDaPrevisao(p)}? Diga o motivo (${MOTIVO_MINIMO_DA_DISPENSA} letras ou mais; fica no histórico).`
      : `Dispensar a previsão de ${nomeDaPrevisao(p)} (${reais(desenhoDaPrevisao(p).centavos)})? Ela sai das contas, mas fica em "Dispensadas". Diga o motivo (${MOTIVO_MINIMO_DA_DISPENSA} letras ou mais; ex.: pago no cartão, nota de outro pedido).`);
    if (motivo == null) return;
    const e = erroDoMotivoDaDispensa(motivo);
    if (e) { setErro({ texto: e + ' Nada foi gravado.', reler: false }); return; }
    setErro(null); setOcupado(chaveDaPrevisao(p));
    const r = await dispensarPrevisao(p, motivo.trim(), currentUser);
    setOcupado('');
    if (!r.ok) { setErro({ texto: r.erro, reler: r.reler }); return; }
    onMudou(voltar ? `${nomeDaPrevisao(p)}: a previsão voltou.` : `${nomeDaPrevisao(p)}: previsão dispensada.`);
  };

  const exportar = async () => {
    const linhas: (string | number)[][] = [];
    for (const p of filtradas) {
      const d = desenhoDaPrevisao(p);
      for (const x of d.parcelas) {
        linhas.push([p.numero_pedido || '', p.numero_oc || '', p.empresa ? rotuloDaEmpresa(p.empresa) : 'Sem empresa', p.fornecedor, formatarDoc(p.cnpj), p.descricao || '',
          d.base ? dataCurta(d.base) : '', d.baseEh === 'recebimento' ? 'recebido' : d.baseEh === 'previsto' ? 'previsto' : '', p.condicao || '', `${x.n} de ${x.de}`,
          x.dia ? dataCurta(x.dia) : '', x.centavos / 100, p.dispensa ? `Dispensada: ${p.dispensa.motivo}` : selosDaPrevisao(p, hoje).map(s => s.texto).join(' · ')]);
      }
    }
    await baixarPlanilha('Previsao_dos_pedidos', [{
      nome: 'Previsão', colunas: [{ rotulo: 'Pedido' }, { rotulo: 'OC' }, { rotulo: 'Empresa' }, { rotulo: 'Fornecedor', largura: 34 }, { rotulo: 'CNPJ/CPF', largura: 20 },
        { rotulo: 'Descrição', largura: 34 }, { rotulo: 'Recebimento', largura: 12 }, { rotulo: 'Real ou previsto', largura: 14 }, { rotulo: 'Condição', largura: 18 },
        { rotulo: 'Parcela', largura: 10 }, { rotulo: 'Data prevista', largura: 12 }, { rotulo: 'Valor', formato: 'moeda' as const }, { rotulo: 'Avisos', largura: 40 }],
      linhas,
    }]);
  };

  return (
    <div className="acn-cap" data-previsao-dos-pedidos="1">
      <div className="acn-ajuda">O que <strong>ainda vamos pagar</strong> pelos pedidos de compra que não têm nota no sistema: os comprados e ainda não recebidos e os recebidos desde 01/12/2026. Uma linha por fornecedor do pedido, com as parcelas pela <strong>condição de pagamento da cotação</strong>, contadas do recebimento (o real ou o previsto). <strong>Não é dívida</strong>: quando a nota é ligada ao pedido (botão "Ligar a nota"), os títulos dela nascem e a previsão sai sozinha. O que não vai virar nota (pago no cartão, nota de outro pedido) se dispensa com motivo.</div>
      {lida?.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={onReler}>Tentar de novo</Botao>}>Não foi possível ler a previsão dos pedidos ({lida.erro}).</Faixa>}
      {!!lida?.noCartao && <div className="acn-ajuda">{lida.noCartao} linha(s) paga(s) no cartão não entram aqui: estão na aba <strong>Cartões</strong>.</div>}
      {lida?.avisoDoCartao && <Faixa tom="erro">Não foi possível conferir o que foi pago no cartão ({lida.avisoDoCartao}): a previsão pode repetir o que já está na fatura.</Faixa>}
      {erro && <Faixa tom="erro" acao={erro.reler ? <Botao pequeno onClick={() => { setErro(null); onReler(); }}>Ler de novo</Botao> : undefined}>{erro.texto}</Faixa>}

      <div className="acn-kpis">
        <div className="acn-kpi" data-kpi-prev="total"><span className="rot">Previsto</span><span className="val acn-num">{semLeitura ? '—' : reais(resumo.total.centavos)}</span><span className="sub">{semLeitura ? 'sem leitura' : `${resumo.pedidos} pedido(s), ${somaEmTexto(resumo.total)}`}</span></div>
        <div className="acn-kpi" data-kpi-prev="atrasadas"><span className="rot"><i data-acn-familia={resumo.atrasadas.qtd ? 'erro' : 'ok'} />Data passou</span><span className="val acn-num">{semLeitura ? '—' : reais(resumo.atrasadas.centavos)}</span><span className="sub">{semLeitura ? 'sem leitura' : `${somaEmTexto(resumo.atrasadas)} sem a nota`}</span></div>
        <div className="acn-kpi" data-kpi-prev="semana"><span className="rot"><i data-acn-familia="atencao" />Próximos 7 dias</span><span className="val acn-num">{semLeitura ? '—' : reais(resumo.hoje.centavos + resumo.semana.centavos)}</span><span className="sub">{semLeitura ? 'sem leitura' : `${resumo.hoje.qtd + resumo.semana.qtd} parcela(s), contando hoje`}</span></div>
        <div className="acn-kpi" data-kpi-prev="mes"><span className="rot">Próximos 30 dias</span><span className="val acn-num">{semLeitura ? '—' : reais(resumo.mes.centavos)}</span><span className="sub">{semLeitura ? 'sem leitura' : `${somaEmTexto(resumo.mes)}, contando os 7 dias`}</span></div>
        <div className="acn-kpi" data-kpi-prev="pendencias"><span className="rot"><i data-acn-familia={resumo.semEmpresa || resumo.naoLidas ? 'erro' : 'ok'} />Para conferir</span><span className="val acn-num">{semLeitura ? '—' : resumo.semEmpresa + resumo.naoLidas}</span><span className="sub">{semLeitura ? 'sem leitura' : `${resumo.semEmpresa} sem empresa · ${resumo.naoLidas} sem condição lida`}</span></div>
      </div>
      {!semLeitura && (
        <div className="acn-cap-empresas" data-previsto-por-empresa="1">
          <span className="acn-fraco">Previsto por empresa:</span>
          {porEmpresa.length ? porEmpresa.map(([emp, s]) => <span key={emp}><strong>{rotuloDaEmpresa(emp)}</strong> {reais(s.centavos)}</span>) : <span>nada</span>}
          {resumo.semEmpresa > 0 && <span className="acn-txt-erro">{resumo.semEmpresa} linha(s) sem empresa (o pedido não diz quem compra): ficam fora das empresas{empresa === TODAS_AS_EMPRESAS ? '' : ' e desta lista'}</span>}
          {resumo.dispensadas > 0 && <span className="acn-fraco">{resumo.dispensadas} dispensada(s), fora das contas</span>}
        </div>
      )}

      <div className="acn-fcad-barra">
        <div className="acn-cmp-busca-geral"><Icone path={mdiMagnify} size={14} /><input className="acn-input" type="search" value={busca} onChange={e => setBusca(e.target.value)} aria-label="Buscar previsão" placeholder="Pedido, OC, fornecedor, CNPJ, centro de custo…" /></div>
        <Botao pequeno icone={mdiDownload} onClick={exportar} disabled={carregando || !filtradas.length}>Baixar planilha</Botao>
      </div>
      <div className="acn-fcad-barra">
        <Chips rotulo="Mostrar" ativo={mostrar} onChange={v => setMostrar(v)} itens={MOSTRAR_PREVISAO.map(m => ({
          id: m, rotulo: ROTULO_DO_MOSTRAR[m],
          contagem: semLeitura ? null : m === 'sem_empresa' ? resumo.semEmpresa || null : m === 'nao_lida' ? resumo.naoLidas || null : m === 'dispensadas' ? resumo.dispensadas || null : null,
        }))} />
        <Chips rotulo="Quem compra" ativo={empresa} onChange={v => setEmpresa(v)} itens={OPCOES_DO_FILTRO_DE_EMPRESA.map(o => ({ id: o.id, rotulo: o.rotulo }))} />
      </div>
      {filtradas.length > LIMITE_NA_TELA && <Faixa tom="atencao">Mostrando as {LIMITE_NA_TELA} primeiras de {filtradas.length}. Use a busca; a planilha leva todas.</Faixa>}

      <div className="acn-rolagem">
        <table className="acn-tabela acn-densa acn-cap-tabela acn-prev-tabela">
          <thead><tr><th>Pedido</th><th>Fornecedor</th><th>Recebimento</th><th>Condição e parcelas</th><th className="acn-dir">Valor</th><th>Ações</th></tr></thead>
          <tbody>
            {filtradas.slice(0, LIMITE_NA_TELA).map(p => {
              const d = desenhoDaPrevisao(p);
              const selos = selosDaPrevisao(p, hoje);
              const k = chaveDaPrevisao(p);
              return (
                <tr key={k} data-previsao={`${p.numero_pedido || ''}|${p.fornecedor}`} className={p.dispensa ? 'acn-cap-cancelado' : undefined}>
                  <td className="acn-nowrap"><strong>{p.numero_pedido || '—'}</strong> {p.empresa ? <Selo familia="neutro" ponto={false}>{rotuloDaEmpresa(p.empresa)}</Selo> : null}
                    <div className="acn-fraco">{p.numero_oc || ''}{p.centro_custo ? ` · ${p.centro_custo}` : ''}</div></td>
                  <td className="acn-fpro-desc">{p.fornecedor}<div className="acn-fraco">{formatarDoc(p.cnpj)}{p.descricao ? `${p.cnpj ? ' · ' : ''}${p.descricao}` : ''}</div></td>
                  <td className="acn-nowrap">{d.base ? dataCurta(d.base) : '—'}<div className="acn-fraco">{d.baseEh === 'recebimento' ? 'recebido' : d.baseEh === 'previsto' ? 'previsto' : 'sem data'}</div></td>
                  <td className="acn-fpro-desc">
                    <div>{p.condicao ? `"${p.condicao}"` : '—'} <span className="acn-fraco">({textoDaCondicao(d.condicao)})</span></div>
                    <ul className="acn-prev-parcelas">{d.parcelas.map(x => (
                      <li key={x.n} className={prazoDaParcela(x.dia, hoje) === 'atrasada' && !p.dispensa ? 'acn-txt-erro' : undefined}>{x.de > 1 ? `${x.n}/${x.de} · ` : ''}{x.dia ? dataCurta(x.dia) : 'sem data'} · {reais(x.centavos)}</li>
                    ))}</ul>
                    {selos.length > 0 && <div className="acn-prev-selos">{selos.map(s => <Selo key={s.texto} familia={s.familia} ponto={false}>{s.texto}</Selo>)}</div>}
                    {p.dispensa && <div className="acn-fraco">Dispensada por {p.dispensa.por || '—'}: {p.dispensa.motivo}</div>}
                  </td>
                  <td className="acn-dir acn-num acn-nowrap">{d.semValor ? '—' : reais(d.centavos)}</td>
                  <td><div className="acn-fcad-acoes">
                    {!p.dispensa && <Botao pequeno icone={mdiLinkVariant} onClick={() => { setErro(null); setLigando(p); }} disabled={!!ocupado}>Ligar a nota…</Botao>}
                    <Botao pequeno variante="discreto" icone={p.dispensa ? mdiUndo : mdiEyeOffOutline} onClick={() => dispensar(p)} disabled={!!ocupado}>{ocupado === k ? 'Gravando…' : p.dispensa ? 'Voltar a prever…' : 'Dispensar…'}</Botao>
                  </div></td>
                </tr>
              );
            })}
            {!filtradas.length && <tr><td colSpan={6} className="acn-centro acn-fraco">{carregando ? 'Lendo a previsão dos pedidos…' : semLeitura ? 'A previsão dos pedidos não foi lida.' : !todas.length ? 'Nenhum pedido esperando nota: todos os comprados e recebidos desde 01/12 já têm nota ligada.' : 'Nenhuma previsão com esse filtro.'}</td></tr>}
          </tbody>
          {filtradas.length > 0 && <tfoot><tr className="acn-linha-total"><td colSpan={4}>{filtradas.length} previsão(ões) · {ROTULO_DO_MOSTRAR[mostrar].toLowerCase()}{empresa !== TODAS_AS_EMPRESAS ? ` · ${rotuloDaEmpresa(empresa)}` : ''}</td><td className="acn-dir acn-num acn-nowrap">{reais(somaFiltradas)}</td><td /></tr></tfoot>}
        </table>
      </div>

      {ligando && <LigarNotaDoPedido pedidoId={ligando.pedido_id} cotacaoId={ligando.cotacao_id} rotulo={nomeDaPrevisao(ligando)} currentUser={currentUser} verValores={podeVerValores(currentUser)}
        onClose={() => { setLigando(null); onReler(); }} onMudou={(texto, tom) => { setLigando(null); onMudou(texto, tom); }} />}
    </div>
  );
}
