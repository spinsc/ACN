// Relatório de Comissões: Vendedores e Produção, Serralheria e Adaptação. Saiu do RelatoriosTab.tsx na etapa 24 do visual novo (27/12/2026), com as mesmas leituras e contas.
import React, { useState, useEffect } from 'react';
import { mdiFilePdfBox } from '@mdi/js';
import { bancoOp as supabase } from './banco';
import { baseOplDe, lerDivisorPorBaseDeLote } from './OpLotes';
import { anexarValoresDasOps, valorSemFrete } from './OpValores';
import { diaISO, Botao, Chips, Selo, Faixa } from './Interface';
import { aprovadoComOutroValor } from './RhComum';
import { aprovadosSemItem, fraseDosSemItem, frasesDasRepetidas } from './ComissaoEmDobro';
import { podeVerComissoesAprovadas, podeVerValores } from './utils/permissoes';
import { montarModeloVendedores, montarModeloTecnicos, emitirDocumento, dataBR } from './ComissaoDocumento';
import { calcularComissaoTecnicos, rotuloComissaoTecnicos, percentualDoVendedor, regraDoVendedor } from './ComissaoCalculo';
import { tratarFalhaDeArquivoNovo } from './VersaoNova';
import { lerDepartamentos, anexarDepartamentos, departamentosTexto, departamentoPrincipal } from './RhDepartamentos';
import { BlocoVn } from './VisualNovoBloco';
import { CabecaDoRelatorio, Numeros, NumeroDaOp, useMesDoRelatorio } from './RelatoriosPecas';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './RelatoriosTipos';
import type { TecnicoDaComissao } from './ComissaoCalculo';
import type { FechamentoComissao } from './RhTipos';

// 27/12/2026: quem não tem "Ver valores" recebe as OPs sem valor, sem erro nenhum: tudo saía como R$ 0,00. A lista fica, o dinheiro vira ***
const emReais = (v: unknown, verValores: boolean) => !verValores ? '***' : v != null ? `R$ ${Number(v).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}` : '—';
const SEM_VALORES = 'Seu acesso não tem "Ver valores": o documento sairia com R$ 0,00';

// ── RELATÓRIO DE COMISSÕES ──
export function RelComissoes({ currentUser }: { currentUser: UsuarioLogado }) {
  const verValores = podeVerValores(currentUser);
  const [mes, setMes] = useMesDoRelatorio('comissoes');
  const [funcionarios, setFuncionarios] = useState<Livre[]>([]);
  const [ops, setOps] = useState<Livre[]>([]);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [divisorLote, setDivisorLote] = useState<Record<string, number>>({});
  const [emitindo, setEmitindo] = useState(false);
  const [tipoPorOp, setTipoPorOp] = useState<Record<string, string | null>>({});   // opId → tipo de negócio do card do CRM
  // 06/10/2026 (pedido do usuário): a tela só calculava a comissão dos VENDEDORES; o pessoal da Produção, Serralheria e Adaptação aparecia como blocos vazios ("Nenhuma OP faturada"). Agora são duas visões
  // do mesmo mês: Vendedores (como sempre) e Produção (a mesma conta do RH › Comissões de Técnicos, vinda de ComissaoCalculo.ts).
  const [visao, setVisao] = useState<'vendedores'|'producao'>('vendedores');

  const fmtR = (v: unknown) => emReais(v, verValores);

  useEffect(() => {
    let vivo = true;   // 27/12/2026: trocou de mês antes de a leitura acabar: a que chega atrasada não escreve na tela (mostrava as OPs de um mês com o nome de outro, também no PDF)
    const carregar = async () => {
      setErro('');
      if (!/^\d{4}-\d{2}$/.test(mes)) { setFuncionarios([]); setOps([]); setLoading(false); return; }   // campo de mês apagado: nada a consultar
      setLoading(true);
      // Etapa 7.19 (01/10/2026, R15): (1) o fim do mês era pedido como "AAAA-MM-31": em mês de 30 dias (e fevereiro) o banco RECUSAVA o pedido (data que não existe) e o relatório aparecia vazio,
      // sem aviso; em mês de 31 dias, data_emissao_nf é data-e-hora e "até o dia 31" vira meia-noite UTC — o dia 31 depois das 21h de Brasília ficava de fora. Agora o período é
      // [dia 1 às 00h, dia 1 do mês seguinte às 00h) em Brasília (-03:00, sem horário de verão desde 2019), como na Etapa 7.17. (2) Só contava a OP na situação exatamente "Faturado", e ela sai do
      // relatório ao avançar para "Faturado e Disponivel para Entrega" (em setembro, 3 OPs com NF emitida e nenhuma aparecia): por decisão do usuário, conta TODA OP com NF emitida no mês, em
      // qualquer situação — o mesmo critério da Comissão de Técnicos. (3) O erro do banco passa a ser avisado em vez de virar um relatório vazio.
      const [anoM, mesM] = mes.split('-').map(Number);
      const proximoMes = mesM === 12 ? `${anoM + 1}-01` : `${anoM}-${String(mesM + 1).padStart(2, '0')}`;
      const [resFuncs, resOps, divisores, dep] = await Promise.all([
        supabase.from('rh_funcionarios_basico').select('id,nome,cargo,departamento,ativo,percentual_comissao,percentuais_por_tipo,incide_em,recebe_comissao').eq('recebe_comissao', true),
        // Documento detalhado (05/10/2026): o número da NF e as datas de conclusão e de entrega vão junto, para o PDF mostrar as datas de cada comissão
        supabase.from('oples').select('id,opl,crm_oportunidade_id,responsavel_comercial,cliente_nome,status_geral,data_emissao_nf,numero_nf,nfe,numero_nf_servico,data_conclusao_producao,data_entrega')
          .gte('data_emissao_nf', `${mes}-01T00:00:00-03:00`)
          .lt('data_emissao_nf', `${proximoMes}-01T00:00:00-03:00`),
        lerDivisorPorBaseDeLote().then(mapa => ({ mapa, erro: '' }), (e: Error) => ({ mapa: {}, erro: e.message })),
        lerDepartamentos(),
      ]);
      if (!vivo) return;
      // 27/12/2026: sem o divisor cada carro entraria com o valor do lote inteiro (e a exceção prendia a tela em "Carregando")
      if (divisores.erro) { setErro(divisores.erro); setFuncionarios([]); setOps([]); setLoading(false); return; }
      const falha = resFuncs.error || resOps.error;
      if (falha) setErro(falha.message);
      // 14/10/2026: os departamentos vêm da lista do RH (se a leitura falhar, vale o texto antigo, que continua no cadastro) — "é do Comercial?" decide quem aparece sem ter vendido
      setFuncionarios(resFuncs.data ? (dep.erro ? resFuncs.data : anexarDepartamentos(resFuncs.data as { id: string }[], dep.departamentos, dep.vinculos)) : []);
      // o valor da OP mora em `oples_valores` (V2b, 24/11/2026); leitura recusada é avisada, nunca vira comissão zerada
      const opsComValor = await anexarValoresDasOps(resOps.data || []);
      if (!vivo) return;
      if (opsComValor.erro) setErro('Não foi possível ler os valores das OPs: ' + opsComValor.erro);
      setOps(opsComValor.ops);
      // 08/10/2026: tipo de negócio (Revenda/Venda/Pós-vendas) de cada OP = o do card do CRM a que ela está ligada; decide qual percentual do vendedor vale
      const idsCrm = [...new Set((resOps.data || []).map((x) => x.crm_oportunidade_id).filter(Boolean))];
      const tiposCrm: Record<string, string> = {};
      if (idsCrm.length) {
        const { data: cards, error: erroCards } = await supabase.from('crm_oportunidades_basico').select('id,tipo_negocio').in('id', idsCrm);
        if (!vivo) return;
        // sem o tipo do card valeria o percentual geral do vendedor, sem ninguém saber
        if (erroCards) setErro('Não foi possível ler o tipo de negócio dos cards: ' + erroCards.message);
        (cards || []).forEach((c: Livre) => { if (c.tipo_negocio) tiposCrm[c.id] = c.tipo_negocio; });
      }
      setTipoPorOp(Object.fromEntries((resOps.data || []).map((x: Livre) => [x.id, tiposCrm[x.crm_oportunidade_id] || null])));
      setDivisorLote(divisores.mapa);
      setLoading(false);
    };
    carregar();
    return () => { vivo = false; };
  }, [mes]);

  // Etapa 7.25 (01/10/2026, pedido do usuário): OP de lote (vários veículos) guarda em cada veículo o valor do LOTE inteiro — a base da comissão é o valor de UM veículo, como na
  // Comissão de Técnicos do RH (OpLotes.ts). Exemplo real: o lote 1560.2608 tem 16 veículos de R$ 46.636,32 e só o /15 foi faturado: a base é R$ 2.914,77, não os R$ 46.636,32.
  const divisorDe = (o: Livre) => divisorLote[baseOplDe(o.opl)] || 1;
  // 10/12/2026 (decisão do Matheus): o frete cobrado do cliente soma no valor da OP, mas não entra na comissão do vendedor
  const valorDe = (o: Livre) => { const v = valorSemFrete(o); return v != null ? v / divisorDe(o) : v; };

  // Calcular comissão por vendedor
  const comissoes = funcionarios.map((f): Livre => {
    const opsVendedor = ops.filter(o =>
      (o.responsavel_comercial || '').toLowerCase().trim() === (f.nome || '').toLowerCase().trim()
    );
    // cada OP carrega o tipo de negócio, o percentual que valeu e se foi o do tipo (_porTipo); a comissão é a soma OP a OP
    const opsVendedorPct = opsVendedor.map(o => { const r = percentualDoVendedor(f, tipoPorOp[o.id]); return { ...o, _tipo: r.tipo, _pct: r.pct, _porTipo: r.porTipo }; });
    const baseTotal = opsVendedor.reduce((s, o) => s + (Number(valorDe(o)) || 0), 0);
    const comissao  = opsVendedorPct.reduce((s, o) => s + (Number(valorDe(o)) || 0) * (o._pct / 100), 0);
    return { ...f, opsVendedor: opsVendedorPct, baseTotal, comissao };
  });

  // Vendedores com OPs faturadas mas sem cadastro no RH (aviso)
  const vendedoresOps = [...new Set(ops.map(o => o.responsavel_comercial).filter(Boolean))];
  const semCadastro   = vendedoresOps.filter(v =>
    !funcionarios.some(f => f.nome.toLowerCase().trim() === v.toLowerCase().trim())
  );

  const totalComissoes = comissoes.reduce((s, c) => s + c.comissao, 0);
  const totalBase      = comissoes.reduce((s, c) => s + c.baseTotal, 0);

  // 05/10/2026 (ao testar a comissão de outubro): a OP de um vendedor sem "Recebe comissão" no RH (ou sem vendedor na OP) não entrava em bloco nenhum — só o nome do vendedor
  // aparecia num aviso, e parecia que a tela "não trazia" a nota. Agora cada uma dessas OPs aparece numa tabela com o motivo; e o vendedor com comissão mas SEM percentual
  // (a comissão sai R$ 0,00) é avisado. Quem cadastra o percentual continua sendo o RH.
  const nomeNorm = (s: unknown) => String(s || '').toLowerCase().trim();
  const opsSemComissao = ops.filter(o => !funcionarios.some(f => nomeNorm(f.nome) === nomeNorm(o.responsavel_comercial)));
  const vendedoresSemPercentual = comissoes.filter(c => c.opsVendedor.length > 0 && c.opsVendedor.some((o: Livre) => !(o._pct > 0)));
  // Quem tem "Recebe comissão" mas não vendeu nada no mês e NÃO é do Comercial/Licitações é técnico (Produção, Serralheria, Adaptação): a comissão dele está na visão Produção, e o bloco vazio aqui só confundia.
  // (14/10/2026: quem já foi desligado só aparece se vendeu no mês — o bloco vazio de um desligado ficaria na tela para sempre)
  const ehDoComercial = (f: Livre) => f.ativo !== false && /COMERCIAL|LICITA/i.test(departamentosTexto(f, ' '));
  const comissoesVisiveis = comissoes.filter(c => c.opsVendedor.length > 0 || ehDoComercial(c));
  const foraDaVisao = comissoes.filter(c => !comissoesVisiveis.includes(c));

  const [anoLabel, mesNumLabel] = mes.split('-');
  const nomesMes = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  const labelMes = `${nomesMes[Number(mesNumLabel)-1]}/${anoLabel}`;
  const mesesLongos = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];

  // Documento detalhado em PDF (pedido do usuário em 05/10/2026): por vendedor, cada OP com NF, as datas (conclusão, emissão da NF, entrega), a base, o % e a comissão
  const emitirDocumentoPdf = async () => {
    setEmitindo(true);
    try {
      let usuario: UsuarioLogado = {} as UsuarioLogado; try { usuario = JSON.parse(localStorage.getItem('user') || '{}'); } catch {}
      const modelo = montarModeloVendedores({ mesLabel: `${mesesLongos[Number(mesNumLabel)-1]} de ${anoLabel}`, comissoes, ops, valorDe, divisorDe, emitidoPor: usuario?.nome });
      await emitirDocumento(modelo);
    } catch (e: any) { // any-ok: erro qualquer, só se lê a mensagem
      if (!tratarFalhaDeArquivoNovo(e)) alert('Não foi possível gerar o documento: ' + (e?.message || e)); }
    setEmitindo(false);
  };

  return (
    <>
      <CabecaDoRelatorio titulo="Comissões" sub={visao === 'vendedores' && !loading && !erro && `${ops.length} OP(s) faturada(s) em ${labelMes} · ${comissoesVisiveis.length} vendedor(es) com comissão cadastrada`}
        acoes={visao === 'vendedores' && (
          <Botao variante="primario" icone={mdiFilePdfBox} onClick={emitirDocumentoPdf} disabled={emitindo || loading || !!erro || !verValores} title={verValores ? undefined : SEM_VALORES}>
            {emitindo ? 'Gerando…' : 'Emitir documento detalhado (PDF)'}
          </Botao>
        )}>
        <div className="form-group">
          <label className="acn-label">Mês de Referência</label>
          <input type="month" className="acn-input" aria-label="Mês de Referência" value={mes} onChange={e=>setMes(e.target.value)} />
        </div>
        <Chips ativo={visao} onChange={id => setVisao(id as typeof visao)} rotulo="Quem aparece no relatório" itens={[
          { id:'vendedores', rotulo:'Vendedores' },
          { id:'producao',   rotulo:'Produção, Serralheria e Adaptação' },
        ]} />
      </CabecaDoRelatorio>
      {!verValores && <Faixa tom="atencao">Seu acesso não tem "Ver valores": as OPs aparecem, e os valores e as comissões ficam como ***.</Faixa>}

      {visao === 'producao' ? (
        <RelComissoesProducao verValores={verValores} veAprovadas={podeVerComissoesAprovadas(currentUser)} mes={mes} labelMes={labelMes} periodo={`${(mesesLongos[Number(mesNumLabel)-1] || '').replace(/^./, s => s.toUpperCase())}/${anoLabel}`} />
      ) : loading ? (
        <div className="acn-empty">Carregando...</div>
      ) : erro ? (
        <Faixa tom="erro">Não consegui ler as OPs faturadas de {labelMes}: {erro}</Faixa>
      ) : (
        <>
          {/* Cards de resumo */}
          <Numeros itens={[
            { l:'Total Faturado (Base)', v:fmtR(totalBase) },
            { l:'Total Comissões', v:fmtR(totalComissoes) },
            { l:'OPs Faturadas', v:ops.length },
          ]} />

          {/* Aviso de vendedores sem cadastro */}
          {semCadastro.length > 0 && (
            <Faixa tom="atencao">
              <strong>Vendedores com OPs faturadas mas sem comissão cadastrada no RH:</strong>{' '}
              {semCadastro.join(', ')}
            </Faixa>
          )}

          {vendedoresSemPercentual.length > 0 && (
            <Faixa tom="atencao">
              <strong>Vendedor com OPs faturadas mas sem percentual de comissão cadastrado (a comissão sai R$ 0,00):</strong>{' '}
              {vendedoresSemPercentual.map(c => c.nome).join(', ')}. O percentual se cadastra em RH → Funcionários.
            </Faixa>
          )}

          {opsSemComissao.length > 0 && (
            <BlocoVn tom="atencao" titulo={`OPs faturadas em ${labelMes} que NÃO geraram comissão (${opsSemComissao.length})`}>
              <div className="acn-rolagem">
                <table className="acn-tabela">
                  <thead><tr><th>OP</th><th>Cliente</th><th>Vendedor na OP</th><th>Motivo</th><th className="acn-dir">Valor Total</th><th>NF em</th></tr></thead>
                  <tbody>
                    {opsSemComissao.map(o => (
                      <tr key={o.id}>
                        <td><NumeroDaOp opl={o.opl} /></td>
                        <td>{o.cliente_nome || '—'}</td>
                        <td>{o.responsavel_comercial || '—'}</td>
                        <td className="acn-fraco">{String(o.responsavel_comercial || '').trim() ? 'vendedor sem comissão cadastrada no RH (Recebe comissão)' : 'OP sem vendedor (responsável comercial vazio)'}</td>
                        <td className="acn-dir acn-num">{fmtR(valorDe(o))}</td>
                        <td className="acn-fraco">{o.data_emissao_nf ? new Date(o.data_emissao_nf).toLocaleDateString('pt-BR') : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </BlocoVn>
          )}

          {foraDaVisao.length > 0 && (
            <div className="acn-ajuda" title={foraDaVisao.map(c => c.nome).join(', ')}>
              {foraDaVisao.length} pessoa(s) com comissão cadastrada não aparece(m) aqui por não terem vendido em {labelMes} (passe o mouse para ver os nomes):
              a comissão dos técnicos da Produção, Serralheria e Adaptação está na visão <strong>Produção, Serralheria e Adaptação</strong>.
            </div>
          )}

          {/* Tabela de comissões */}
          {comissoes.length === 0 ? (
            <div className="acn-empty">
              Nenhum vendedor com comissão cadastrada encontrado. Configure em RH → Funcionários → Recebe Comissão.
            </div>
          ) : (
            comissoesVisiveis.map(c => (
              <BlocoVn key={c.id} titulo={<>{c.nome}{c.cargo && <span className="acn-fraco"> {c.cargo}</span>}</>} extra={<>
                <Selo familia="info" ponto={false}>{regraDoVendedor(c)}</Selo>
                <span className="acn-relv-soma"><span className="acn-fraco">Base: <strong>{fmtR(c.baseTotal)}</strong></span> <strong className="acn-forte">Comissão: {fmtR(c.comissao)}</strong></span>
              </>}>
                {/* OPs do vendedor */}
                {c.opsVendedor.length === 0 ? (
                  <div className="acn-empty">Nenhuma OP faturada em {labelMes}.</div>
                ) : (
                  <div className="acn-rolagem">
                    <table className="acn-tabela">
                      <thead>
                        <tr>
                          <th>OP</th>
                          <th>Cliente</th>
                          <th>Tipo</th>
                          <th className="acn-dir">Valor Total</th>
                          <th className="acn-dir">%</th>
                          <th className="acn-dir">Comissão</th>
                          <th>NF em</th>
                        </tr>
                      </thead>
                      <tbody>
                        {c.opsVendedor.map((o: Livre) => {
                          const comOp = (Number(valorDe(o))||0) * ((Number(o._pct)||0)/100);
                          return (
                            <tr key={o.id}>
                              <td><NumeroDaOp opl={o.opl} /></td>
                              <td>{o.cliente_nome || '—'}</td>
                              <td className="acn-fraco">{o._tipo || '—'}</td>
                              <td className="acn-dir acn-num">
                                {fmtR(valorDe(o))}
                                {divisorDe(o) > 1 && (
                                  <Selo familia="neutro" ponto={false} title={`Lote de ${divisorDe(o)} veículos — valor unitário (total do lote ÷ ${divisorDe(o)})`}>lote/{divisorDe(o)}</Selo>
                                )}
                              </td>
                              <td className="acn-dir acn-num" title={o._porTipo ? 'Percentual do tipo ' + o._tipo : 'Percentual geral'}>{String(o._pct).replace('.', ',')}%{o._porTipo ? '*' : ''}</td>
                              <td className="acn-dir acn-num acn-forte">{fmtR(comOp)}</td>
                              <td className="acn-fraco">
                                {o.data_emissao_nf ? new Date(o.data_emissao_nf).toLocaleDateString('pt-BR') : '—'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </BlocoVn>
            ))
          )}
        </>
      )}
    </>
  );
}

// ── COMISSÃO DA PRODUÇÃO, SERRALHERIA E ADAPTAÇÃO ──
// 06/10/2026 (pedido do usuário): o relatório só trazia os vendedores. Esta visão usa a MESMA conta do RH › Comissões de Técnicos (ComissaoCalculo.ts) — o número daqui é o de lá;
// o crédito vem de quem foi apontado em "Equipe" da OP/OS (responsaveis_producao). Aprovar o fechamento continua sendo no RH.
function RelComissoesProducao({ mes, labelMes, periodo, verValores, veAprovadas }: { mes: string; labelMes: string; periodo: string; verValores: boolean; veAprovadas: boolean }) {
  const [situacao, setSituacao] = useState<'faturada'|'a_faturar'>('faturada');
  const [origem, setOrigem] = useState<'todos'|'adaptacao'>('todos');
  const [res, setRes] = useState<Livre | null>(null);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [emitindo, setEmitindo] = useState(false);

  const fmtR = (v: unknown) => emReais(v, verValores);

  useEffect(() => {
    let vivo = true;
    (async () => {
      setErro('');
      if (!/^\d{4}-\d{2}$/.test(mes)) { setRes(null); return; }   // campo de mês apagado: nada a consultar
      setLoading(true);
      try {
        const { data: funcs, error } = await supabase.from('rh_funcionarios_basico').select('id,nome,cargo,departamento,percentual_comissao,incide_em,recebe_comissao');
        if (error) throw error;
        const dep = await lerDepartamentos();   // 14/10/2026: o técnico é agrupado pelo departamento da lista do RH; se a leitura falhar, vale o texto antigo do cadastro
        const funcsComDep = dep.erro ? (funcs || []) : anexarDepartamentos((funcs || []) as { id: string }[], dep.departamentos, dep.vinculos);
        const [a, m] = mes.split('-').map(Number);
        const r = await calcularComissaoTecnicos({
          funcionarios: funcsComDep, inicio: `${mes}-01`, fim: diaISO(new Date(a, m, 0)),
          modoFatura: situacao, filtroOrigem: origem, fechamento: { mes: m, ano: a },
        });
        if (!vivo) return;
        if (r.erro) setErro(r.erro);
        setRes(r);
      } catch (e: any) { // any-ok: erro qualquer, só se lê a mensagem
      if (vivo) setErro(e?.message || String(e)); }
      if (vivo) setLoading(false);
    })();
    return () => { vivo = false; };
  }, [mes, situacao, origem]);

  const dados: Livre[] = res?.dados || [];
  const grupos: Livre[] = res?.grupos || [];
  const semTecnico: Livre[] = res?.semTecnico || [];
  const jaPagas = res?.jaPagas || {};
  // 27/12/2026: sem acesso às aprovadas o banco devolve a lista vazia, e a tela e o documento diziam "Em cálculo" para quem já foi aprovado
  const semAprovacoes = situacao === 'faturada' && !veAprovadas;
  // com "Só Adaptação" quem só tem OS avulsa sai da lista de propósito
  const semItem = { lista: situacao === 'faturada' && origem === 'todos' && !loading && !erro ? aprovadosSemItem(dados as TecnicoDaComissao[], (res?.fechamentos || []) as FechamentoComissao[]) : [], mes: Number(mes.slice(5)), ano: Number(mes.slice(0, 4)) };
  const aprovados: Record<string, Livre> = {};
  (res?.fechamentos || []).filter((f: Livre) => f.status === 'aprovado').forEach((f: Livre) => { aprovados[f.tecnico_id] = f; });

  const ORDEM = ['PRODUÇÃO', 'SERRALHERIA'];
  // 14/10/2026: antes lia o texto livre do cadastro, que trazia nome de empresa de prestador ("LIFE WORK BRASIL CONSULT", "DETECH COMERCIO…") e grafias (RADIO) como se fossem departamentos
  const depto = (t: Livre) => String(departamentoPrincipal(t.func, ORDEM)).trim().toUpperCase() || 'SEM DEPARTAMENTO';
  const deptos = [...new Set(dados.map(depto))].sort((a, b) => {
    const ia = ORDEM.indexOf(a), ib = ORDEM.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || String(a).localeCompare(String(b), 'pt-BR');
  });
  const comissaoDoItem = (i: Livre, t: Livre) => i.papel === 'apoio' ? i.base * 0.001 : i.base * (Number(t.percentual) || 0) / 100;
  const totalBase = dados.reduce((s, t) => s + t.totalBase, 0);
  const totalComissao = dados.reduce((s, t) => s + t.totalComissao, 0);
  const qtdItens = new Set(dados.flatMap(t => [...t.ops, ...t.oss].map(i => i.id))).size;
  const semPercentual = dados.filter(t => !(Number(t.percentual) > 0) && [...t.ops, ...t.oss].some(i => i.papel !== 'apoio'));

  const emitirDocumentoPdf = async () => {
    setEmitindo(true);
    try {
      let usuario: UsuarioLogado = {} as UsuarioLogado; try { usuario = JSON.parse(localStorage.getItem('user') || '{}'); } catch {}
      const modelo = montarModeloTecnicos({ periodo, ...rotuloComissaoTecnicos({ modoFatura: situacao, filtroOrigem: origem }), tecnicos: dados, grupos, semTecnico, aprovados, semAprovacoes: semAprovacoes ? 'acesso' : '', jaPagas, semItem, emitidoPor: usuario?.nome });
      await emitirDocumento(modelo);
    } catch (e: any) { // any-ok: erro qualquer, só se lê a mensagem
      if (!tratarFalhaDeArquivoNovo(e)) alert('Não foi possível gerar o documento: ' + (e?.message || e)); }
    setEmitindo(false);
  };

  return (
    <>
      <div className="acn-relv-parte">
        <div className="acn-filtros acn-filtros-campos acn-relv-filtros">
          <Chips ativo={situacao} onChange={id => setSituacao(id as typeof situacao)} rotulo="Situação da nota fiscal" itens={[
            { id:'faturada',  rotulo:'Faturada',  titulo:'OPs/OSs com NF emitida dentro do mês' },
            { id:'a_faturar', rotulo:'A Faturar', titulo:'Produção concluída dentro do mês, NF ainda não emitida (valores estimados)' },
          ]} />
          <select className="acn-input acn-select-mini" aria-label="Origem" value={origem} onChange={e => setOrigem(e.target.value as typeof origem)}>
            <option value="todos">Todas as origens</option>
            <option value="adaptacao">Só Adaptação (veículos)</option>
          </select>
          <Botao variante="primario" icone={mdiFilePdfBox} onClick={emitirDocumentoPdf} disabled={emitindo || loading || !!erro || !verValores || (dados.length === 0 && semTecnico.length === 0)}
            title={verValores ? 'PDF com cada OP/OS, as datas, a base e a comissão de cada técnico do mês' : SEM_VALORES}>
            {emitindo ? 'Gerando…' : 'Emitir documento detalhado (PDF)'}
          </Botao>
        </div>
        <div className="acn-ajuda">
          {situacao === 'faturada' ? `OPs/OSs com NF emitida em ${labelMes}` : `OPs/OSs concluídas na produção em ${labelMes}, NF ainda não emitida (valores estimados)`}
          {origem === 'adaptacao' && <> · só OPs (transformação veicular) + OS de manutenção veicular</>}
          {' '}· mesma conta do RH › Comissões de Técnicos; a aprovação do fechamento é feita lá.
        </div>
      </div>

      {loading ? (
        <div className="acn-empty">Carregando...</div>
      ) : erro ? (
        <Faixa tom="erro">Não consegui calcular a comissão da produção de {labelMes}: {erro}</Faixa>
      ) : (
        <>
          {semItem.lista.length > 0 && <Faixa tom="erro"><strong>Confira:</strong> {fraseDosSemItem(semItem.lista, semItem, fmtR)}.</Faixa>}
          {semAprovacoes && <Faixa tom="info">Seu acesso não mostra as comissões aprovadas no RH: aqui não dá para saber quem já foi aprovado.</Faixa>}
          <Numeros itens={[
            { l:'Base de cálculo', v:fmtR(totalBase) },
            { l:'Total Comissões', v:fmtR(totalComissao) },
            { l:'Técnicos', v:dados.length },
            { l:'OPs/OSs', v:qtdItens },
          ]} />

          {semTecnico.length > 0 && (
            <Faixa tom="atencao">
              <strong>{semTecnico.length} OP/OS do período SEM técnico apontado (não geram comissão de produção):</strong>{' '}
              {semTecnico.slice(0, 12).map(i => i.numero).join(', ')}{semTecnico.length > 12 ? ` e mais ${semTecnico.length - 12}` : ''}.
              {' '}Aponte quem trabalhou em "Equipe" da OP/OS (Produção) e abra de novo.
            </Faixa>
          )}
          {semPercentual.length > 0 && (
            <Faixa tom="atencao">
              <strong>Técnico com OP/OS mas sem percentual de comissão cadastrado (a comissão como responsável sai R$ 0,00):</strong>{' '}
              {semPercentual.map(t => t.tecnicoNome).join(', ')}. O percentual se cadastra em RH → Funcionários.
            </Faixa>
          )}

          {dados.length === 0 ? (
            <div className="acn-empty">Nenhuma OP/OS com técnico apontado {situacao === 'faturada' ? `faturada em ${labelMes}` : `concluída em ${labelMes} e ainda sem NF`}.</div>
          ) : (
            <>
              {grupos.length > 0 && (
                <BlocoVn titulo="OP/OS por técnico, dupla e equipe">
                    <div className="acn-pipeline">
                      {grupos.map(g => (
                        <div key={g.chave} className="acn-pipe-card">
                          <Selo familia={g.tipo==='equipe' ? 'marca' : g.tipo==='dupla' ? 'info' : 'neutro'} ponto={false}>{g.tipo==='equipe' ? 'Equipe' : g.tipo==='dupla' ? 'Dupla' : 'Individual'}</Selo>
                          <div className="acn-pipe-nome">{g.label}</div>
                          <div className="acn-pipe-qtd">{g.qtdTotal} <span>OP/OS</span></div>
                          <div className="acn-pipe-apoio">
                            {g.qtdComApoio>0 && <span className="acn-txt-atencao">{g.qtdComApoio} c/ apoio</span>}
                            {g.qtdComApoio>0 && g.qtdSemApoio>0 && ' · '}
                            {g.qtdSemApoio>0 && <span>{g.qtdSemApoio} sem apoio</span>}
                          </div>
                          <div className="acn-txt-ok">{fmtR(g.totalComissao)}</div>
                        </div>
                      ))}
                    </div>
                </BlocoVn>
              )}

              {deptos.map(d => {
                const doDepto = dados.filter(t => depto(t) === d);
                return (
                  <BlocoVn key={d} titulo={`${d} (${doDepto.length} técnico(s))`} extra={
                    <span className="acn-relv-soma"><span className="acn-fraco">Base: <strong>{fmtR(doDepto.reduce((s, t) => s + t.totalBase, 0))}</strong></span> <strong className="acn-forte">Comissão: {fmtR(doDepto.reduce((s, t) => s + t.totalComissao, 0))}</strong></span>}>
                      {doDepto.map(tec => {
                        const aprov = aprovados[tec.tecnicoId], outro = verValores ? aprovadoComOutroValor(aprov, tec.totalComissao) : null;
                        const itens = [...tec.ops, ...tec.oss];
                        return (
                          <div key={tec.tecnicoId} className={'acn-com-tec' + (aprov ? ' aprovado' : '')}>
                            <div className="acn-com-cab">
                              <div className="acn-com-id">
                                <div className="acn-forte">{tec.tecnicoNome}{tec.func?.cargo && <span className="acn-fraco"> {tec.func.cargo}</span>}</div>
                                <div className="acn-ajuda">
                                  Incide em: <strong>{tec.incideEm}</strong> · Percentual: <strong className="acn-txt-info">{tec.percentual}%</strong> ·
                                  {tec.ops.length > 0 && <> {tec.ops.length} OP</>}
                                  {tec.oss.length > 0 && <> · {tec.oss.length} OS</>}
                                </div>
                              </div>
                              <div className="acn-com-valores">
                                <div>Base: <strong>{fmtR(tec.totalBase)}</strong></div>
                                <div className={'acn-com-total' + (aprov ? ' ok' : '')}>Comissão: {fmtR(tec.totalComissao)}</div>
                                {aprov && <div className="acn-aprovado">Aprovado por {aprov.aprovado_por}</div>}
                                {outro !== null && <div className="acn-txt-erro">Aprovada no valor de {fmtR(outro)}: a conta de hoje dá outro</div>}
                              </div>
                            </div>
                            {!!jaPagas[tec.tecnicoId]?.length && <Faixa tom="erro"><strong>Comissão em dobro:</strong> {frasesDasRepetidas(jaPagas[tec.tecnicoId]).join('; ')}.</Faixa>}
                            <div className="acn-rolagem">
                              <table className="acn-tabela acn-compacta">
                                <thead><tr>
                                  <th>Tipo</th><th>Nº</th><th>Cliente</th><th>NF</th>
                                  <th className="acn-centro">Concluída</th><th className="acn-centro">{situacao === 'faturada' ? 'NF emitida' : 'Concluída (A Faturar)'}</th><th className="acn-centro">Entrega</th>
                                  <th className="acn-dir">Valor Total</th><th className="acn-dir">Mão de Obra</th><th className="acn-dir">Base</th><th className="acn-dir">Comissão</th>
                                </tr></thead>
                                <tbody>
                                  {itens.map((i, k) => {
                                    const mdo = i.papel === 'serralheria' ? i.valor_mao_de_obra_serralheria : i.valor_mao_de_obra;
                                    return (
                                      <tr key={k}>
                                        <td>
                                          <Selo familia={i.tipo === 'OP' ? 'ok' : 'info'} ponto={false}>{i.tipo}</Selo>
                                          {i.papel === 'apoio' && <Selo familia="atencao" ponto={false}>APOIO</Selo>}
                                          {i.papel === 'serralheria' && <Selo familia="marca" ponto={false}>SERRALHERIA</Selo>}
                                        </td>
                                        <td className="acn-forte">
                                          {i.tipo === 'OP' ? <NumeroDaOp opl={i.numero} /> : i.numero || '—'}
                                          {i.qtdVeiculosLote > 1 && <Selo familia="neutro" ponto={false} title={`Lote de ${i.qtdVeiculosLote} veículos — valor unitário (total do lote ÷ ${i.qtdVeiculosLote})`}>lote/{i.qtdVeiculosLote}</Selo>}
                                        </td>
                                        <td className="acn-texto-longo">{i.cliente || '—'}</td>
                                        <td className="acn-fraco">{[i.nf, i.nf_servico ? `NFS-e ${i.nf_servico}` : ''].filter(Boolean).join(' · ') || '—'}</td>
                                        <td className="acn-centro acn-num">{dataBR(i.data_conclusao)}</td>
                                        <td className="acn-centro acn-num">{dataBR(i.data_faturamento)}</td>
                                        <td className="acn-centro acn-num">{dataBR(i.data_entrega)}</td>
                                        <td className="acn-dir acn-num">{fmtR(i.valor_total)}</td>
                                        <td className="acn-dir acn-num">{fmtR(mdo)}</td>
                                        <td className="acn-dir acn-num acn-forte">{fmtR(i.base)}</td>
                                        <td className="acn-dir acn-num acn-txt-info">{fmtR(comissaoDoItem(i, tec))}</td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        );
                      })}
                  </BlocoVn>
                );
              })}
            </>
          )}
        </>
      )}
    </>
  );
}

