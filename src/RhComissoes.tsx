// RH › Comissões: o cálculo da comissão dos técnicos, o histórico dos fechamentos e as OS e OPs de cada técnico. Saiu do RHTab.tsx em 26/12/2026 (etapa 22 do visual novo):
// Lista (o técnico ao lado) ou Tabela. As contas, os filtros, o Aprovar e o que se grava são os de antes. A tela "Comissões" do menu (acesso restrito) é a mesma, sem a parte dos técnicos.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CSS_DO_PAPEL } from './VisualNovoImpresso';
import { escDados } from './EscaparHtml';
import { bancoRh as supabase } from './banco';
import { combinaBusca } from './SearchUtils';
import { lerTudo } from './LerPaginado';
import { explicarErroDoBanco } from './ErroDoBanco';
import { montarModeloTecnicos, emitirDocumento, dataBR as dataDocBR } from './ComissaoDocumento';
import { calcularComissaoTecnicos, lerAprovadasCom, rotuloComissaoTecnicos } from './ComissaoCalculo';
import { aprovadosSemItem, fraseDosSemItem, frasesDasRepetidas, itensJaPagos, type Repetida } from './ComissaoEmDobro';
import { tratarFalhaDeArquivoNovo } from './VersaoNova';
import { diaISO, Botao, Selo, Chips, Faixa, type Familia } from './Interface';
import { departamentosTexto } from './RhDepartamentos';
import type { Funcionario, FechamentoComissao } from './RhTipos';
import Icone from './Icone';
import { mdiFilePdfBox, mdiPrinterOutline, mdiChartBoxOutline, mdiCheck, mdiAccountOutline, mdiMagnify, mdiCheckCircleOutline, mdiClockOutline, mdiAccountGroupOutline, mdiAccountMultipleOutline, mdiRefresh } from '@mdi/js';
import { AcoesVn, BarraVn, BuscaVn, CartaoVn, DadosVn, ParteVn, TelaVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { useListaOuTabela } from './VisualNovoUso';
import { AbaFis, VisoesFis } from './FiscalPecasVn';
import { InicioRh, SelectMesAno, SobreRh } from './RhPecasVn';
import { aprovadoComOutroValor, porQueOValorMudou, mesNome, mesQueSeAprova, reais, type CalculoDaComissao } from './RhComum';
import { confirmar, mostrarAviso } from './Feedback';
import { podeVerValores } from './utils/permissoes';
import type { UsuarioLogado } from './UsuarioLogado';

// O relatório por técnico (OS e OPs de cada um) e o resultado do cálculo da comissão
type EntradaTecnico = { tipo: 'os' | 'op'; id: string; numero: string | null; cliente: string | null; status: string | null; inicio: string | null | undefined; fim?: string | null; avaliacao?: string | null; veiculo?: string | null };
type Tecnico = { nome: string; semResp?: boolean; os: EntradaTecnico[]; op: EntradaTecnico[]; func: Funcionario | null | undefined; totalOS: number; totalOP: number };
type LinhaOs = { id: string; numero_os: string | null; cliente_nome: string | null; status: string | null; tecnico_responsavel?: string | null; data_inicio_manutencao?: string | null; data_conclusao_manutencao?: string | null; tipo_avaliacao?: string | null; veiculo_modelo?: string | null };
type LinhaOp = { id: string; opl: string; cliente_nome: string | null; status_geral: string | null; responsavel_comercial: string | null; data_entrada: string | null };
type ResultadoComissao = Awaited<ReturnType<typeof calcularComissaoTecnicos>>;
type Calculado = ResultadoComissao['dados'][number];
const SEM_NINGUEM: Funcionario[] = [];

/** Lê as OS e as OPs quando a parte Técnicos é aberta e no botão Atualizar. Antes relia TODAS as OPs a cada minuto, junto com a lista de pessoas (27/12/2026). */
function useTecnicos(funcionarios: Funcionario[], ligado: boolean) {
  const [lido, setLido] = useState<{ os: LinhaOs[] | null; op: LinhaOp[] | null; em: Date | null } | null>(null);   // nulo = essa parte nunca foi lida
  const deAntes = useRef(lido);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [pedido, setPedido] = useState(0);
  const atualizar = useCallback(() => setPedido(n => n + 1), []);

  useEffect(() => {
    if (!ligado) return;
    let vivo = true;
    const load = async () => {
      setLoading(true);
      // R13 (resposta do usuário em 01/10/2026): TODAS as OPs, sem o corte de 200 (o relatório mostrava, por exemplo, 119 das 234 da Tatiana). O servidor devolve no máximo 1.000 linhas
      // por consulta, então a leitura é em blocos até acabar; a ordem leva o id como desempate — sem ele a mesma linha pode cair em dois blocos ou em nenhum.
      const [osRes, opRes] = await Promise.all([
        lerTudo<LinhaOs>(() => supabase.from('sac_ordens_servico')
          .select('id,numero_os,cliente_nome,status,tecnico_responsavel,data_inicio_manutencao,data_conclusao_manutencao,tipo_avaliacao,veiculo_modelo')
          .not('tecnico_responsavel','is',null)
          .order('data_inicio_manutencao', { ascending: false }).order('id')),
        lerTudo<LinhaOp>(() => supabase.from('oples')
          .select('id,opl,cliente_nome,status_geral,responsavel_comercial,data_entrada')
          .order('data_entrada', { ascending: false }).order('id', { ascending: false })),
      ]);
      if (!vivo) return;
      // sem as OPs (ou as OS) o relatório sairia incompleto sem ninguém saber: a leitura que falhou é avisada. O que já tinha sido lido antes continua na tela.
      const falhas = [osRes.error && 'as OS', opRes.error && 'as OPs'].filter(Boolean), antes = deAntes.current;
      const os = osRes.data ?? antes?.os ?? null, op = opRes.data ?? antes?.op ?? null;
      const resto = os && op ? 'As da tela são da leitura anterior.' : !os && !op ? 'Clique em Atualizar para tentar de novo.' : `Só ${os ? 'as OS' : 'as OPs'} aparecem no relatório até a leitura funcionar.`;
      setErro(falhas.length ? `Não foi possível ler ${falhas.join(' e ')} (${(opRes.error || osRes.error)!.message}). ${resto}` : '');
      deAntes.current = { os, op, em: !falhas.length ? new Date() : antes?.em ?? (os || op ? new Date() : null) };
      setLido(deAntes.current);
      setLoading(false);
    };
    void load();
    return () => { vivo = false; };
  }, [ligado, pedido]);

  // R14: as OPs sem responsável (nulo, vazio ou só espaços) não ficam mais de fora: entram numa linha "Sem responsável" que pede para informar o responsável (o cadastro não é mexido).
  const dados = useMemo(() => {
    if (!lido) return [];
    const mapa: Record<string, Pick<Tecnico, 'nome' | 'os' | 'op'>> = {};
    const addEntry = (nome: string | null | undefined, entry: EntradaTecnico) => {
      if (!nome) return;
      const key = nome.trim().toLowerCase();
      if (!mapa[key]) mapa[key] = { nome: nome.trim(), os: [], op: [] };
      if (entry.tipo === 'os') mapa[key].os.push(entry);
      else mapa[key].op.push(entry);
    };

    lido.os?.forEach(os => addEntry(os.tecnico_responsavel, {
      tipo:'os', id:os.id, numero:os.numero_os, cliente:os.cliente_nome,
      status:os.status, inicio:os.data_inicio_manutencao, fim:os.data_conclusao_manutencao,
      avaliacao:os.tipo_avaliacao, veiculo:os.veiculo_modelo,
    }));
    const opsSemResponsavel: EntradaTecnico[] = [];
    lido.op?.forEach(op => {
      const entrada = { tipo:'op' as const, id:op.id, numero:op.opl, cliente:op.cliente_nome, status:op.status_geral, inicio:op.data_entrada };
      if (!String(op.responsavel_comercial ?? '').trim()) opsSemResponsavel.push(entrada);
      else addEntry(op.responsavel_comercial, entrada);
    });

    const result: Tecnico[] = Object.values(mapa).map((tec) => {
      const func = funcionarios.find((f) => f.nome.trim().toLowerCase() === tec.nome.toLowerCase());
      return { ...tec, func, totalOS: tec.os.length, totalOP: tec.op.length };
    });
    result.sort((a,b) => (b.totalOS+b.totalOP) - (a.totalOS+a.totalOP));
    // a linha "Sem responsável" vem primeiro: é a que pede ação
    if (opsSemResponsavel.length) result.unshift({ nome: 'Sem responsável', semResp: true, os: [], op: opsSemResponsavel, func: null, totalOS: 0, totalOP: opsSemResponsavel.length });
    return result;
  }, [lido, funcionarios]);
  return { dados, loading, erro, lidoEm: lido?.em ?? null, opsLidas: !!lido?.op, faltou: !lido || (lido.os && lido.op) ? '' : lido.os ? 'as OPs' : 'as OS', atualizar };
}

// Etapa 7.15 (01/10/2026): oples.data_entrada é do tipo DATE ("2026-09-30"). new Date("2026-09-30") é meia-noite de Londres, que no Brasil
// ainda é o dia anterior: as 200 OPs do relatório (e o HTML da impressão) mostravam um dia a menos. Texto só com a data: o dia sai direto
// do texto. Data com hora (as OS têm) continua pelo fuso de quem usa. Mesmo erro já corrigido na Logística (Etapa 7.10).
const fmtDt = (d: string | null | undefined) => !d ? '—' : /^\d{4}-\d{2}-\d{2}$/.test(String(d)) ? String(d).split('-').reverse().join('/') : new Date(d).toLocaleDateString('pt-BR');
// Etapa 12c3 (01/10/2026): a cor do status da OS vem da família do selo. O jeito de reconhecer o status (pela primeira palavra) é o de antes.
const FAMILIA_STATUS_OS: Record<string, Familia> = { 'Em Execucao':'info', 'Manutencao Concluida':'ok', 'Aguardando Inicio':'atencao' };
const familiaStatusOS = (s: string | null | undefined) => { for (const k of Object.keys(FAMILIA_STATUS_OS)) if (s && s.includes(k.split(' ')[0])) return FAMILIA_STATUS_OS[k]; return 'neutro'; };

const desligado = (t: Tecnico) => t.func?.status_presenca === 'Desligado';
/** `faltou` = o que não pôde ser lido ("as OS", "as OPs") e `semPessoas` = o cadastro dos colaboradores não veio: a folha diz, porque no papel ninguém vê a faixa da tela. */
const imprimirTecnicos = (filtrado: Tecnico[], faltou: string, lidoEm: Date | null, semPessoas: boolean) => {
  const semCadastro = semPessoas && filtrado.some(t => !t.func && !t.semResp);
  const rows = escDados(filtrado).map(tec =>
    `<tr style="background:#e7f2f5"><td colspan="5" style="padding:8px 10px;font-weight:700;font-size:12px;border-top:2px solid #0f5f78">` +
    `${tec.semResp ? 'SEM RESPONSÁVEL — informar o responsável nestas OPs' : tec.nome + ' ' + (tec.func ? '— ' + (tec.func.cargo||'') + (desligado(tec) ? ' (desligado)' : '') : semPessoas ? '(cadastro não lido)' : '(nao cadastrado)')}` +
    ` <span style="font-size:10px;color:#52606b">${tec.totalOS} OS · ${tec.totalOP} OP</span></td></tr>` +
    tec.os.map((o) =>
      `<tr><td style="padding:4px 10px 4px 24px">${o.numero}</td><td>OS</td>` +
      `<td>${o.cliente}</td><td>${o.status}</td><td>${fmtDt(o.inicio)}${o.fim ? ' > ' + fmtDt(o.fim) : ''}</td></tr>`
    ).join('') +
    tec.op.map((o) =>
      `<tr><td style="padding:4px 10px 4px 24px">${o.numero||'—'}</td><td>OP</td>` +
      `<td>${o.cliente||'—'}</td><td>${o.status||'—'}</td><td>${fmtDt(o.inicio)}</td></tr>`
    ).join('')
  ).join('');
  const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><title>Relatorio Tecnicos</title>` +
    `<style>${CSS_DO_PAPEL}body{font-size:11px;margin:25px}h2{font-size:16px}.sub{font-size:10px;color:#52606b;margin-bottom:18px}` +
    `th{font-size:10px}td{padding:3px 8px;font-size:10px}@media print{body{margin:12mm}}</style></head><body>` +
    `<h2>ACN SINAL VERDE — RELATORIO DE TECNICOS</h2>` +
    `<div class="sub">Emitido em ${new Date().toLocaleString('pt-BR')}${lidoEm ? ` · dados lidos em ${lidoEm.toLocaleString('pt-BR')}` : ''}</div>` +
    (faltou ? `<p style="color:#b3261e;font-weight:700">FOLHA INCOMPLETA: ${faltou} não puderam ser lidas e não estão aqui.</p>` : '') +
    (semCadastro ? `<p style="color:#b3261e;font-weight:700">FOLHA INCOMPLETA: o cadastro dos colaboradores não pôde ser lido. Quem está como "cadastro não lido" pode estar cadastrado no RH.</p>` : '') +
    `<table><thead><tr><th>Nr</th><th>Tipo</th><th>Cliente</th><th>Status</th><th>Periodo</th></tr></thead>` +
    `<tbody>${rows}</tbody></table>` +
    `<scr` + `ipt>window.onload=function(){window.print()}<\/scr` + `ipt></body></html>`;
  const w = window.open('','_blank')!; w.document.write(html); w.document.close();
};

const situacaoNoRh = (t: Tecnico, semPessoas: boolean) => desligado(t) ? <Selo familia="neutro" ponto={false}>Desligado</Selo> : t.func ? <Selo familia={t.func.tipo_colaborador==='Terceiro' ? 'atencao' : 'info'} ponto={false}>{t.func.tipo_colaborador||'Funcionário'}</Selo>
  : <Selo familia={semPessoas && !t.semResp ? 'neutro' : 'atencao'} ponto={false}>{t.semResp ? 'Informar o responsável' : semPessoas ? 'Cadastro não lido' : 'Não cadastrado no RH'}</Selo>;
const quantas = (t: Tecnico) => [t.totalOS > 0 && `${t.totalOS} OS`, t.totalOP > 0 && `${t.totalOP} OP`].filter(Boolean).join(' · ');

function FichaDoTecnico({ tec, semPessoas }: { tec: Tecnico; semPessoas: boolean }) {
  return (
    <div className="acn-rh-ficha" data-tecnico={tec.nome}>
      <TituloVn selos={situacaoNoRh(tec, semPessoas)} sub={tec.func ? [tec.func.cargo, departamentosTexto(tec.func)].filter(Boolean).join(' · ') || '—' : undefined}>{tec.nome}</TituloVn>
        {tec.semResp && (
          <Faixa tom="atencao">Estas OPs estão sem responsável comercial. Abra cada OP e informe quem é o responsável; o cadastro de pessoas não foi alterado.</Faixa>
        )}
        {tec.os.length > 0 && (
          <>
            <ParteVn titulo="Ordens de Serviço" />
            <div className="acn-rolagem">
              <table className="acn-tabela">
                <thead><tr>
                  <th>OS</th>
                  <th>Cliente / Veículo</th>
                  <th>Tipo</th>
                  <th>Status</th>
                  <th>Início</th>
                  <th>Conclusão</th>
                </tr></thead>
                <tbody>
                  {tec.os.map((o, i)=>(
                    <tr key={i}>
                      <td className="acn-forte">{o.numero}</td>
                      <td>{o.cliente}{o.veiculo ? ' — '+o.veiculo : ''}</td>
                      <td><Selo familia={o.avaliacao==='Remota' ? 'info' : 'marca'} ponto={false}>{o.avaliacao||'—'}</Selo></td>
                      <td>{o.status ? <Selo familia={familiaStatusOS(o.status)} ponto={false}>{o.status}</Selo> : ''}</td>
                      <td className="acn-num">{fmtDt(o.inicio)}</td>
                      <td className="acn-num">{fmtDt(o.fim)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        {tec.op.length > 0 && (
          <>
            <ParteVn titulo="Ordens de Produção" />
            <div className="acn-rolagem">
              <table className="acn-tabela">
                <thead><tr>
                  <th>OP</th>
                  <th>Cliente</th>
                  <th>Status</th>
                  <th>Data</th>
                </tr></thead>
                <tbody>
                  {tec.op.map((o, i)=>(
                    <tr key={i}>
                      <td className="acn-forte">{o.numero||'—'}</td>
                      <td>{o.cliente||'—'}</td>
                      <td>{o.status||'—'}</td>
                      <td className="acn-num">{fmtDt(o.inicio)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
    </div>
  );
}

export function ComissoesRH({ funcionarios, ativos, currentUser, tela = 'rh', semPessoas = false }: { funcionarios: Funcionario[]; currentUser: UsuarioLogado;
  /** a leitura dos colaboradores falhou: quem não veio sairia sem nome e com R$ 0,00, e daria para aprovar */
  semPessoas?: boolean;
  /** as pessoas ativas: com elas aparece a parte Técnicos (no RH; na tela restrita, não) */
  ativos?: Funcionario[]; tela?: 'rh' | 'comissoes_tecnicos' }) {
  const hoje = new Date();
  const [mes, setMes]     = useState(hoje.getMonth() + 1);
  const [ano, setAno]     = useState(hoje.getFullYear());
  // Período — Mês/Ano (padrão) ou um intervalo de datas livre
  const [modoPeriodo, setModoPeriodo] = useState<'mes'|'intervalo'>('mes');
  const [dataDe, setDataDe] = useState('');
  const [dataAte, setDataAte] = useState('');
  // Faturada (padrão, comportamento de sempre — data_emissao_nf/data_faturamento
  // dentro do período) ou A Faturar (já concluído na produção dentro do
  // período, mas o Fiscal ainda não emitiu a NF — visão do que vem pela frente).
  const [modoFatura, setModoFatura] = useState<'faturada'|'a_faturar'>('faturada');
  // Origem — Adaptação = OPs (fabricação/transformação veicular) + OS de
  // manutenção veicular; exclui só as demais OS de SAC (rádio/equipamento
  // avulso, não é "carro").
  const [filtroOrigem, setFiltroOrigem] = useState<'todos'|'adaptacao'>('todos');
  const [dados, setDados] = useState<ResultadoComissao['dados']>([]);
  const [grupos, setGrupos] = useState<ResultadoComissao['grupos']>([]); // pipeline por técnico/dupla/equipe
  // Documento detalhado (05/10/2026): OP/OS do período SEM técnico apontado (antes sumiam da tela, e parecia que a nota não vinha) e o que foi calculado (para o PDF dizer
  // exatamente o período, a situação e a origem DO CÁLCULO, mesmo que a pessoa mexa nos filtros depois)
  const [semTecnico, setSemTecnico] = useState<ResultadoComissao['semTecnico']>([]);
  // 27/12/2026: o mês, o ano e a situação DO CÁLCULO. O Aprovar grava neles (antes gravava no mês que estivesse no filtro, então calcular um mês e trocar o filtro punha os valores no mês errado)
  const [calculo, setCalculo] = useState<CalculoDaComissao | null>(null);
  const calculoDaTela = useRef<CalculoDaComissao | null>(null);
  const [rotuloCalculo, setRotuloCalculo] = useState<({ periodo: string } & ReturnType<typeof rotuloComissaoTecnicos>) | null>(null);
  const [erroCalculo, setErroCalculo] = useState('');
  const [emitindo, setEmitindo] = useState(false);
  const [fechamentos, setFechamentos] = useState<FechamentoComissao[]>([]);
  const [jaPagas, setJaPagas] = useState<Record<string, Repetida[]>>({});   // por técnico, a OP que já está em outra comissão aprovada (ComissaoEmDobro.ts)
  const [loading, setLoading] = useState(false);
  const [aprovando, setAprovando] = useState<string|null>(null);
  const [abaComissao, setAbaComissao] = useState<'calculo'|'relatorio'|'tecnicos'>('calculo');
  const [ver, troca] = useListaOuTabela(tela, tela === 'rh' ? 'comissoes' : undefined);
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [filtroNome, setFiltroNome] = useState('');
  // 27/12/2026: com os desligados: sem eles, quem saiu da empresa aparecia como "não cadastrado" (os ativos vêm antes, para o caso de nome repetido)
  const doCadastro = useMemo(() => (ativos ? [...ativos, ...funcionarios] : SEM_NINGUEM), [ativos, funcionarios]);
  const tecnicos = useTecnicos(doCadastro, !!ativos && abaComissao === 'tecnicos');

  const anos = [hoje.getFullYear()-1, hoje.getFullYear(), hoje.getFullYear()+1];
  const fmtMoeda = reais;
  // Aqui a data pode vir tanto como 'date' puro (ex: sac_ordens_servico.data_faturamento,
  // "2026-08-15") quanto timestamptz completo (data_emissao_nf, data_conclusao_producao/
  // _manutencao, "2026-08-15T14:32:10+00:00") -- concatenar 'T00:00:00' cegamente nesse
  // segundo caso gerava uma string inválida ("Invalid Date"). Só completa quando falta o T.
  const fmtDt = (d: string | null | undefined) => d ? new Date(String(d).includes('T') ? d : d + 'T00:00:00').toLocaleDateString('pt-BR') : '—';
  const podeAutorizar = currentUser?.perfil === 'Admin' || currentUser?.pode_autorizar_rh === true;

  const calcular = async () => {
    setLoading(true);
    // Período: Mês/Ano (calendário) ou intervalo de datas livre
    let inicio: string, fim: string;
    if (modoPeriodo === 'intervalo') {
      if (!dataDe || !dataAte) { alert('Informe as duas datas do período.'); setLoading(false); return; }
      inicio = dataDe; fim = dataAte;
    } else {
      const mesStr = String(mes).padStart(2,'0');
      inicio = `${ano}-${mesStr}-01`;
      fim    = diaISO(new Date(ano, mes, 0));
    }

    let r: ResultadoComissao;
    try { r = await calcularComissaoTecnicos({ funcionarios, inicio, fim, modoFatura, filtroOrigem, fechamento: modoPeriodo === 'mes' ? { mes, ano } : null }); }
    catch (e) { setErroCalculo((e as Error | undefined)?.message || String(e)); setLoading(false); return; }   // o que já estava na tela fica, sem poder aprovar
    const feito: CalculoDaComissao = { mes, ano, dataDe, dataAte, modoPeriodo, modoFatura, filtroOrigem };
    calculoDaTela.current = feito;
    setCalculo(feito);
    setFechamentos(r.fechamentos);
    setJaPagas(r.jaPagas);
    setSemTecnico(r.semTecnico);
    setRotuloCalculo({
      periodo: modoPeriodo === 'mes' ? `${mesNome(mes)}/${ano}` : `${dataDocBR(dataDe)} a ${dataDocBR(dataAte)}`,
      ...rotuloComissaoTecnicos({ modoFatura, filtroOrigem }),
    });
    setErroCalculo(r.erro || '');
    setDados(r.dados);
    setEscolhido(id => (r.dados.some(t => t.tecnicoId === id) ? id : null));   // quem não tem comissão no período novo não fica aberto com os valores do outro
    setGrupos(r.grupos);
    setLoading(false);
  };

  const aprovar = async (tec: ResultadoComissao['dados'][number]) => {
    if (!podeAutorizar) { alert('Sem permissão para aprovar comissões.'); return; }
    const periodo = mesQueSeAprova(calculo);
    if (!periodo) return;
    setAprovando(tec.tecnicoId);
    // 27/12/2026: a mesma OP pode já estar aprovada para outra pessoa ou em outro mês. Confere na hora (alguém pode ter aprovado com esta tela aberta) e pergunta; sem conferir, não grava
    let repetidas: Repetida[], aprovadas: Awaited<ReturnType<typeof lerAprovadasCom>>;
    try { aprovadas = await lerAprovadasCom([...tec.ops, ...tec.oss].map(i => i.id)); repetidas = itensJaPagos(dados, aprovadas, periodo)[tec.tecnicoId] || []; }
    catch (e) { alert('Não foi possível aprovar a comissão: ' + (e as Error).message + '. Nada foi gravado.'); setAprovando(null); return; }
    setJaPagas(antes => ({ ...antes, [tec.tecnicoId]: repetidas }));
    if (repetidas.length && !await confirmar(`Esta comissão paga de novo ${new Set(repetidas.map(r => r.itemId)).size} OP/OS que já está em outra comissão aprovada\n\n${frasesDasRepetidas(repetidas).join('.\n')}.\n\nConfira a equipe da OP e a data da nota. Aprovar mesmo assim ${fmtMoeda(tec.totalComissao)} para ${tec.tecnicoNome} em ${mesNome(periodo.mes)}/${periodo.ano}? O valor entra inteiro, com a repetição.`, true)) { setAprovando(null); return; }
    const payload = {
      mes: periodo.mes, ano: periodo.ano,
      tecnico_id: tec.tecnicoId,
      tecnico_nome: tec.tecnicoNome,
      incide_em: tec.incideEm,
      percentual: tec.percentual,
      total_base: tec.totalBase,
      total_comissao: tec.totalComissao,
      qtd_ops: tec.ops.length,
      qtd_oss: tec.oss.length,
      detalhes: [...tec.ops, ...tec.oss],
      status: 'aprovado',
      aprovado_por: currentUser?.nome,
      aprovado_em: new Date().toISOString(),
    };
    // 27/12/2026: não grava por cima. Se outra pessoa já aprovou este técnico no mês, o banco não devolve linha nenhuma e a tela diz quem aprovou (antes trocava os valores e o nome sem avisar)
    const { data: gravou, error } = await supabase.from('rh_comissoes_fechamento').upsert([payload], { onConflict: 'mes,ano,tecnico_id', ignoreDuplicates: true }).select('id');
    if (error) { alert('Não foi possível aprovar a comissão: ' + explicarErroDoBanco(error)); setAprovando(null); return; }
    const jaTinha = !gravou?.length;
    const { data: newFech, error: erroFech } = await supabase.from('rh_comissoes_fechamento').select('*').eq('mes', periodo.mes).eq('ano', periodo.ano);
    if (jaTinha) {
      const f = newFech?.find(x => x.tecnico_id === tec.tecnicoId);
      mostrarAviso(`A comissão de ${tec.tecnicoNome} em ${mesNome(periodo.mes)}/${periodo.ano} já tinha sido aprovada${f ? ` por ${f.aprovado_por || 'outra pessoa'} em ${fmtDt(f.aprovado_em)}, no valor de ${fmtMoeda(f.total_comissao)}` : ''}. Nada foi gravado agora.`, 'erro');   // pelo texto ("aprovada") o aviso sairia verde, como se tivesse dado certo
    }
    // calculou outro período enquanto gravava: os fechamentos lidos agora não são os da tela
    if (calculoDaTela.current === calculo) {
      // sem reler as aprovadas, o PDF diria "Em cálculo" para quem acabou de ser aprovado: trava até calcular de novo
      if (erroFech) setErroCalculo('as comissões já aprovadas não puderam ser lidas (' + explicarErroDoBanco(erroFech) + ')');
      if (erroFech && !jaTinha) alert('A comissão foi aprovada, mas não foi possível reler os fechamentos (' + explicarErroDoBanco(erroFech) + '). Clique em Calcular para atualizar a tela.');
      if (!erroFech) setFechamentos(newFech || []);
      // o que vale é o que a outra pessoa aprovou: a OP que não está naquele fechamento não foi paga de novo
      if (!erroFech && jaTinha) setJaPagas(antes => ({ ...antes, [tec.tecnicoId]: itensJaPagos(dados, aprovadas, periodo, newFech || [])[tec.tecnicoId] || [] }));
    }
    setAprovando(null);
  };

  const jaAprovado = (tecId: string) => fechamentos.find((f) => f.tecnico_id === tecId && f.status === 'aprovado');

  // Documento detalhado em PDF (pedido do usuário em 05/10/2026), do que está calculado na tela
  const emitirDocumentoPdf = async () => {
    setEmitindo(true);
    try {
      const aprovados: Record<string, FechamentoComissao> = {};
      fechamentos.filter((f) => f.status === 'aprovado').forEach((f) => { aprovados[f.tecnico_id!] = f; });
      const modelo = montarModeloTecnicos({ ...rotuloCalculo, tecnicos: dados, grupos, semTecnico, aprovados, semAprovacoes: calculo?.modoPeriodo === 'intervalo' && calculo.modoFatura === 'faturada' ? 'periodo' : '', jaPagas, semItem: periodoQueSeAprova && { lista: sumiram, ...periodoQueSeAprova }, emitidoPor: currentUser?.nome });
      await emitirDocumento(modelo);
    } catch (e) { if (!tratarFalhaDeArquivoNovo(e)) alert('Não foi possível gerar o documento: ' + ((e as Error | undefined)?.message || e)); }
    setEmitindo(false);
  };

  // o rótulo do que está na tela agora e o do que foi calculado: se a pessoa mexeu nos filtros depois, a tela diz
  const periodoDaTela = modoPeriodo === 'mes' ? `${mesNome(mes)}/${ano}` : `${dataDocBR(dataDe)} a ${dataDocBR(dataAte)}`;
  const filtrosDaTela = { periodo: periodoDaTela, ...rotuloComissaoTecnicos({ modoFatura, filtroOrigem }) };
  const mudouDepois = !!rotuloCalculo && JSON.stringify(rotuloCalculo) !== JSON.stringify(filtrosDaTela);
  const periodoQueSeAprova = mesQueSeAprova(calculo);
  const daParaAprovar = (aprov: unknown) => podeAutorizar && !aprov && !!periodoQueSeAprova;
  // o que está escrito ao lado dos valores é do cálculo; antes de calcular, dos filtros
  const mostrado: CalculoDaComissao = calculo ?? { mes, ano, dataDe, dataAte, modoPeriodo, modoFatura, filtroOrigem };

  const botaoAprovar = (tec: Calculado, pequeno: boolean) => daParaAprovar(jaAprovado(tec.tecnicoId)) && (
    <Botao variante="primario" pequeno={pequeno} icone={mdiCheck} onClick={()=>aprovar(tec)} disabled={aprovando !== null || loading || !!erroCalculo || !tec.func}
      title={tec.func ? undefined : 'Esta pessoa não está entre os colaboradores do RH: sem o cadastro a comissão sai R$ 0,00'}>
      {aprovando===tec.tecnicoId ? 'Aprovando…' : mudouDepois ? `Aprovar ${mesNome(periodoQueSeAprova!.mes)}/${periodoQueSeAprova!.ano}` : 'Aprovar'}
    </Botao>
  );
  const outroValor = (tec: Calculado) => aprovadoComOutroValor(jaAprovado(tec.tecnicoId), tec.totalComissao);
  const faixaDoAprovado = (tec: Calculado) => { const aprovado = outroValor(tec); return aprovado !== null && (
    <Faixa tom="erro">Aprovada no valor de <strong>{fmtMoeda(aprovado)}</strong>, e a conta de hoje dá {fmtMoeda(tec.totalComissao)}: {porQueOValorMudou(jaAprovado(tec.tecnicoId)!, tec)}. O valor aprovado não muda sozinho.</Faixa>); };
  const faixaDaRepetida = (tec: Calculado) => !!jaPagas[tec.tecnicoId]?.length && (
    <Faixa tom="erro"><strong>Comissão em dobro:</strong> {frasesDasRepetidas(jaPagas[tec.tecnicoId]).join('; ')}. Confira a equipe da OP e a data da nota antes de {jaAprovado(tec.tecnicoId) ? 'pagar' : 'aprovar'}.</Faixa>);
  // com o filtro "Só Adaptação" quem só tem OS avulsa sai da lista de propósito
  const sumiram = periodoQueSeAprova && calculo?.filtroOrigem === 'todos' && !erroCalculo ? aprovadosSemItem(dados, fechamentos) : [];
  const quantidade = (tec: Calculado) => [tec.ops.length > 0 && `${tec.ops.length} OP`, tec.oss.length > 0 && `${tec.oss.length} OS`].filter(Boolean).join(' · ');
  const tabelaDosItens = (tec: Calculado) => {
    const allItems = [...tec.ops, ...tec.oss];
    return (
        <div className="acn-rolagem">
          <table className="acn-tabela">
            <thead><tr>
              <th>Tipo</th>
              <th>Nº</th>
              <th>Cliente</th>
              <th className="acn-dir">Valor Total</th>
              <th className="acn-dir">Mão de Obra</th>
              <th className="acn-dir">Base Cálculo</th>
              <th className="acn-dir">Comissão</th>
              <th className="acn-centro">{mostrado.modoFatura==='faturada' ? 'Fat.' : 'Concl.'}</th>
            </tr></thead>
            <tbody>
              {allItems.map((item, i: number) => {
                const mdo = item.papel==='serralheria' ? item.valor_mao_de_obra_serralheria : item.valor_mao_de_obra;
                return (
                  <tr key={i}>
                    <td>
                      <Selo familia={item.tipo==='OP' ? 'ok' : 'info'} ponto={false}>{item.tipo}</Selo>
                      {item.papel==='apoio' && <Selo familia="atencao" ponto={false}>APOIO</Selo>}
                      {item.papel==='serralheria' && <Selo familia="marca" ponto={false}>SERRALHERIA</Selo>}
                    </td>
                    <td className="acn-forte">
                      {item.numero||'—'}
                      {item.qtdVeiculosLote! > 1 && (
                        <Selo familia="neutro" ponto={false} title={`Lote de ${item.qtdVeiculosLote} veículos — valor unitário (total do lote ÷ ${item.qtdVeiculosLote})`}>
                          lote/{item.qtdVeiculosLote}
                        </Selo>
                      )}
                    </td>
                    <td className="acn-texto-longo">{item.cliente||'—'}</td>
                    <td className="acn-dir acn-num">{item.valor_total != null ? fmtMoeda(item.valor_total) : '—'}</td>
                    <td className="acn-dir acn-num">{mdo != null ? fmtMoeda(mdo) : '—'}</td>
                    <td className="acn-dir acn-num acn-forte">{fmtMoeda(item.base)}</td>
                    <td className="acn-dir acn-num acn-txt-info">
                      {fmtMoeda(item.papel==='apoio' ? item.base * 0.001 : item.base * tec.percentual / 100)}
                    </td>
                    <td className="acn-centro acn-num">{fmtDt(item.data_faturamento)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
    );
  };
  const pipeline = grupos.length > 0 && (
      <div className="acn-com-pipeline acn-rh-pipeline">
        <div className="acn-quadro-titulo"><Icone path={mdiChartBoxOutline} size={14} /> Pipeline — OP/OS por Técnico, Dupla e Equipe</div>
        <div className="acn-pipeline">
          {grupos.map((g) => (
            <div key={g.chave} className="acn-pipe-card">
              <Selo familia={g.tipo==='equipe' ? 'marca' : g.tipo==='dupla' ? 'info' : 'neutro'} ponto={false}>
                <Icone path={g.tipo==='equipe' ? mdiAccountGroupOutline : g.tipo==='dupla' ? mdiAccountMultipleOutline : mdiAccountOutline} size={13} />
                {g.tipo==='equipe' ? 'Equipe' : g.tipo==='dupla' ? 'Dupla' : 'Individual'}
              </Selo>
              <div className="acn-pipe-nome">{g.label}</div>
              <div className="acn-pipe-qtd">{g.qtdTotal} <span>OP/OS</span></div>
              <div className="acn-pipe-apoio">
                {g.qtdComApoio>0 && <span className="acn-txt-atencao">{g.qtdComApoio} c/ apoio</span>}
                {g.qtdComApoio>0 && g.qtdSemApoio>0 && ' · '}
                {g.qtdSemApoio>0 && <span>{g.qtdSemApoio} sem apoio</span>}
              </div>
              <div className="acn-txt-ok">{fmtMoeda(g.totalComissao)}</div>
            </div>
          ))}
        </div>
      </div>
  );
  const faixaSemTecnico = semTecnico.length > 0 && (
      <Faixa tom="atencao">
        <strong>{semTecnico.length} OP/OS com faturamento no período SEM técnico apontado (não geram comissão de produção):</strong>{' '}
        {semTecnico.slice(0, 12).map((i) => i.numero).join(', ')}{semTecnico.length > 12 ? ` e mais ${semTecnico.length - 12}` : ''}.
        {' '}Aponte quem trabalhou em "Equipe" da OP/OS (Produção) e calcule de novo.
      </Faixa>
  );
  const resumo = (
    <p className="acn-ajuda acn-rh-resumo">
      Período: {mostrado.modoPeriodo==='mes' ? `${mesNome(mostrado.mes)}/${mostrado.ano}` : `${dataDocBR(mostrado.dataDe)} até ${dataDocBR(mostrado.dataAte)}`} ·{' '}
      {mostrado.modoFatura==='faturada'
        ? 'OPs/OSs com NF emitida no período'
        : 'OPs/OSs concluídas no período, NF ainda não emitida'}
      {mostrado.filtroOrigem==='adaptacao' && <> · só OPs (transformação veicular) + OS de manutenção veicular</>}
      {mostrado.modoPeriodo==='intervalo' && <> · aprovação de fechamento fica disponível só no modo Mês/Ano</>}
      {mostrado.modoFatura==='a_faturar' && <> · valores estimados — aprovação de fechamento fica disponível só em Faturada</>}
    </p>
  );

  const visoes = (
    <VisoesFis ativo={abaComissao} onChange={id=>{ setAbaComissao(id as typeof abaComissao); setEscolhido(null); }} rotulo="Parte das comissões" itens={[
      { id:'calculo',   rotulo:'Cálculo' },
      { id:'relatorio', rotulo:'Histórico' },
      ...(ativos ? [{ id:'tecnicos', rotulo:'Técnicos', titulo:'As OS e as OPs de cada pessoa' }] : []),
    ]} />
  );

  if (abaComissao === 'relatorio') return <HistoricoComissoes visoes={visoes} />;

  if (abaComissao === 'tecnicos') {
    const filtrado = tecnicos.dados.filter(t => combinaBusca(t.nome, filtroNome));
    return (
      <AbaFis className="acn-rh" visoes={visoes} aberta={!!escolhido} faixas={tecnicos.erro && <Faixa tom="erro">{tecnicos.erro}</Faixa>}
        barra={<BarraVn direita={<>
          <Botao icone={mdiRefresh} disabled={tecnicos.loading} onClick={tecnicos.atualizar} title={tecnicos.lidoEm ? `Lido às ${tecnicos.lidoEm.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : undefined}>{tecnicos.loading ? 'Lendo…' : 'Atualizar'}</Botao>
          <Botao icone={mdiPrinterOutline} disabled={tecnicos.loading || !tecnicos.lidoEm} onClick={() => imprimirTecnicos(filtrado, tecnicos.faltou, tecnicos.lidoEm, semPessoas)}>Imprimir</Botao>
        </>}>
          <BuscaVn valor={filtroNome} onChange={setFiltroNome} dica="Filtrar por nome..." aria-label="Filtrar técnicos por nome" />
        </BarraVn>}>
        <ListaDetalhe<Tecnico> itens={filtrado} chave={t => t.nome} escolhido={escolhido} onEscolher={setEscolhido} rotulo="lista de técnicos"
          aviso={!tecnicos.lidoEm ? <div className="acn-pcp-aviso">{tecnicos.loading ? 'Carregando...' : 'A lista não foi lida.'}</div> : !filtrado.length ? <div className="acn-pcp-aviso">Nenhum técnico designado encontrado.</div> : undefined}
          linha={t => <ItemVn codigo={t.nome} selo={t.semResp || !t.func || desligado(t) ? situacaoNoRh(t, semPessoas) : undefined} sub={[quantas(t), t.func?.cargo].filter(Boolean).join(' · ')} />}
          semEscolha={tecnicos.lidoEm && <InicioRh dica="Escolha uma pessoa para ver as OS e as OPs dela."><DadosVn dados={[{ rotulo: 'Pessoas com OS ou OP', valor: tecnicos.dados.filter(t => !t.semResp).length }, { rotulo: 'OPs sem responsável', valor: tecnicos.opsLidas ? tecnicos.dados.find(t => t.semResp)?.totalOP || 0 : 'não lidas', tom: tecnicos.dados.some(t => t.semResp) ? 'atencao' : undefined }]} /></InicioRh>}
          detalhe={t => <FichaDoTecnico tec={t} semPessoas={semPessoas} />} />
      </AbaFis>
    );
  }

  // sem isto a conta sairia com zero no lugar do que não veio, e daria para aprovar
  const semCalculo = semPessoas ? 'Os colaboradores não foram lidos: o cálculo sairia incompleto' : !podeVerValores(currentUser) ? 'Seu acesso não tem "Ver valores": as OPs entrariam como R$ 0,00. Peça o cálculo a quem vê valores.' : '';
  const naLista = ver === 'lista';
  const vazio = dados.length === 0 && !loading && <div className="acn-pcp-aviso">{erroCalculo ? 'Sem a leitura completa não dá para dizer quem tem comissão.' : rotuloCalculo ? 'Ninguém tem comissão no período calculado.' : 'Clique em Calcular para carregar as comissões do período.'}</div>;
  return (
    <AbaFis className="acn-rh" visoes={visoes} rola={!naLista} aberta={!!escolhido}
      faixas={<>
        {semCalculo && !semPessoas && <Faixa tom="erro">{semCalculo}</Faixa>}
        {erroCalculo && <Faixa tom="erro">A leitura falhou e o cálculo pode estar incompleto: {erroCalculo}. Clique em Calcular para tentar de novo.</Faixa>}
        {mudouDepois && <Faixa tom="atencao">Os valores na tela são de <strong>{rotuloCalculo!.periodo}</strong>, calculados com os filtros de antes. Clique em Calcular para trazer os de agora.</Faixa>}
        {sumiram.length > 0 && <Faixa tom="erro"><strong>Confira:</strong> {fraseDosSemItem(sumiram, periodoQueSeAprova!, fmtMoeda)}.</Faixa>}
        {faixaSemTecnico}
      </>}
      barra={
        <BarraVn direita={<>
          {troca}
          <Botao icone={mdiFilePdfBox} onClick={emitirDocumentoPdf} disabled={emitindo || loading || !!erroCalculo || !rotuloCalculo || (dados.length === 0 && semTecnico.length === 0)}
            title="PDF com cada OP/OS, as datas, a base e a comissão de cada técnico do período calculado">
            {emitindo ? 'Gerando…' : 'Emitir documento (PDF)'}
          </Botao>
          <Botao variante="primario" icone={mdiMagnify} onClick={calcular} disabled={loading || aprovando !== null || !!semCalculo} title={semCalculo || undefined}>
            {loading ? 'Calculando...' : 'Calcular'}
          </Botao>
        </>}>
          <Chips ativo={modoFatura} onChange={id=>setModoFatura(id as typeof modoFatura)} rotulo="Situação da nota fiscal" itens={[
            { id:'faturada',  rotulo:'Faturada',  icone:mdiCheckCircleOutline, titulo:'OPs/OSs com NF emitida dentro do período' },
            { id:'a_faturar', rotulo:'A Faturar', icone:mdiClockOutline,       titulo:'Produção concluída dentro do período, NF ainda não emitida' },
          ]} />
          <Chips ativo={modoPeriodo} onChange={id=>setModoPeriodo(id as typeof modoPeriodo)} rotulo="Tipo de período" itens={[
            { id:'mes',       rotulo:'Mês/Ano' },
            { id:'intervalo', rotulo:'Período (De/Até)' },
          ]} />
          {modoPeriodo === 'mes' ? <SelectMesAno mes={mes} ano={ano} setMes={setMes} setAno={setAno} anos={anos} /> : (
            <span className="acn-fis-datas">
              <input type="date" className="acn-input" aria-label="Data inicial" value={dataDe} onChange={e=>setDataDe(e.target.value)} />
              até
              <input type="date" className="acn-input" aria-label="Data final" value={dataAte} onChange={e=>setDataAte(e.target.value)} />
            </span>
          )}
          <select className="acn-input acn-select-mini" aria-label="Origem" value={filtroOrigem} onChange={e=>setFiltroOrigem(e.target.value as typeof filtroOrigem)}>
            <option value="todos">Todas as origens</option>
            <option value="adaptacao">Só Adaptação (veículos)</option>
          </select>
        </BarraVn>
      }>
      {naLista ? (
        <ListaDetalhe<Calculado> itens={dados} chave={t => t.tecnicoId} escolhido={escolhido} onEscolher={setEscolhido} rotulo="lista de técnicos"
          aviso={vazio || undefined}
          ferramentas={<SobreRh>{resumo}{pipeline}</SobreRh>}
          linha={t => { const aprov = jaAprovado(t.tecnicoId); return <ItemVn codigo={t.tecnicoNome} selo={aprov && outroValor(t) !== null ? <Selo familia="erro" ponto={false}>Aprovado com outro valor</Selo> : jaPagas[t.tecnicoId]?.length ? <Selo familia="erro" ponto={false}>{aprov ? 'Aprovado · ' : ''}OP em outra comissão</Selo> : aprov && (<Selo familia="ok" ponto={false}>Aprovado</Selo>)} titulo={fmtMoeda(t.totalComissao)} sub={`${t.percentual}% · ${t.incideEm} · ${quantidade(t)}`} />; }}
          semEscolha={<InicioRh dica={dados.length ? 'Escolha um técnico para ver cada OP e OS e aprovar.' : 'Escolha o período e clique em Calcular.'}>{resumo}{pipeline}</InicioRh>}
          detalhe={visto => {
            const t = dados.find(x => x.tecnicoId === visto.tecnicoId) || visto, aprov = jaAprovado(t.tecnicoId);
            return (
              <div className="acn-rh-ficha" data-comissao={t.tecnicoId}>
                <TituloVn selos={aprov && <Selo familia="ok" ponto={false}>Aprovado por {aprov.aprovado_por}</Selo>} sub={`Incide em ${t.incideEm} · ${quantidade(t)}`}>{t.tecnicoNome}</TituloVn>
                <DadosVn dados={[{ rotulo: 'Comissão', valor: fmtMoeda(t.totalComissao) }, { rotulo: 'Base', valor: fmtMoeda(t.totalBase) }, { rotulo: 'Percentual', valor: `${t.percentual}%` }]} />
                {faixaDoAprovado(t)}
                {faixaDaRepetida(t)}
                {daParaAprovar(aprov) && <AcoesVn>{botaoAprovar(t, false)}</AcoesVn>}
                <ParteVn titulo="OPs e OSs do período">{tabelaDosItens(t)}</ParteVn>
              </div>
            );
          }} />
      ) : (<>
        {resumo}{pipeline}{vazio}
        {dados.map(tec => {
          const aprov = jaAprovado(tec.tecnicoId);
          return (
            <CartaoVn key={tec.tecnicoId} className="acn-rh-com">
              <div className="acn-com-cab">
                <div className="acn-com-id">
                  <div className="acn-forte">{tec.tecnicoNome}</div>
                  <div className="acn-ajuda">Incide em: <strong>{tec.incideEm}</strong> · Percentual: <strong>{tec.percentual}%</strong> · {quantidade(tec)}</div>
                </div>
                <div className="acn-com-valores">
                  <div>Base: <strong>{fmtMoeda(tec.totalBase)}</strong></div>
                  <div className={'acn-com-total' + (aprov ? ' ok' : '')}>
                    Comissão: {fmtMoeda(tec.totalComissao)}
                  </div>
                  {aprov && <div className="acn-aprovado"><Icone path={mdiCheckCircleOutline} size={13} /> Aprovado por {aprov.aprovado_por}</div>}
                </div>
                {botaoAprovar(tec, true)}
              </div>
              {faixaDoAprovado(tec)}
              {faixaDaRepetida(tec)}
              {tabelaDosItens(tec)}
            </CartaoVn>
          );
        })}
      </>)}
    </AbaFis>
  );
}

function HistoricoComissoes({ visoes }: { visoes: React.ReactNode }) {
  const hoje = new Date();
  const [mes, setMes] = useState(hoje.getMonth()+1);
  const [ano, setAno] = useState(hoje.getFullYear());
  const [dados, setDados] = useState<FechamentoComissao[]>([]);
  const [loading, setLoading] = useState(false);
  // Etapa 7.26 (R20, 01/10/2026): a mensagem "Nenhum fechamento encontrado para o período." aparecia ao abrir, antes de a pessoa buscar. Agora só depois do Buscar; antes, a tela pede o período.
  // Trocar o mês ou o ano volta a "ainda não busquei" (a mensagem de uma busca vazia era do período ANTERIOR); a tabela de uma busca com resultado continua na tela, como sempre.
  const [buscou, setBuscou] = useState(false);
  const anos = [hoje.getFullYear()-1, hoje.getFullYear(), hoje.getFullYear()+1];
  const fmtMoeda = reais;
  const [erro, setErro] = useState('');
  const fmtDt = (d: string | null | undefined) => d ? new Date(d).toLocaleDateString('pt-BR') : '—';

  const buscar = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('rh_comissoes_fechamento').select('*').eq('mes', mes).eq('ano', ano).order('tecnico_nome');
    setLoading(false);
    setErro(error ? error.message : '');
    setDados(data || []);
    setBuscou(!error);
  };

  return (
    <AbaFis className="acn-rh" rola visoes={visoes} faixas={erro && <Faixa tom="erro">Não foi possível ler os fechamentos: {erro}</Faixa>}
      barra={<BarraVn>
        <SelectMesAno mes={mes} ano={ano} anos={anos} setMes={m => { setMes(m); setBuscou(false); }} setAno={a => { setAno(a); setBuscou(false); }} />
        <Botao variante="primario" icone={mdiMagnify} onClick={buscar} disabled={loading}>{loading ? 'Buscando...' : 'Buscar'}</Botao>
      </BarraVn>}>
      {dados.length === 0 && !loading && (buscou
        ? <div className="acn-empty">Nenhum fechamento encontrado para o período.</div>
        : <div className="acn-empty">Escolha o mês e o ano e clique em Buscar.</div>)}
      {dados.length > 0 && (
        <div className="acn-rolagem">
          <table className="acn-tabela">
            <thead><tr>
              <th>Técnico</th>
              <th className="acn-centro">Incide em</th>
              <th className="acn-centro">%</th>
              <th className="acn-dir">OPs</th>
              <th className="acn-dir">OSs</th>
              <th className="acn-dir">Base</th>
              <th className="acn-dir">Comissão</th>
              <th className="acn-centro">Status</th>
              <th>Aprovado por</th>
              <th>Data</th>
            </tr></thead>
            <tbody>
              {dados.map((d) => (
                <tr key={d.id}>
                  <td className="acn-forte">{d.tecnico_nome}</td>
                  <td className="acn-centro">{d.incide_em}</td>
                  <td className="acn-centro acn-num">{d.percentual}%</td>
                  <td className="acn-dir acn-num">{d.qtd_ops}</td>
                  <td className="acn-dir acn-num">{d.qtd_oss}</td>
                  <td className="acn-dir acn-num">{fmtMoeda(d.total_base)}</td>
                  <td className="acn-dir acn-num acn-txt-ok">{fmtMoeda(d.total_comissao)}</td>
                  <td className="acn-centro">
                    <Selo familia={d.status==='aprovado' ? 'ok' : 'atencao'} ponto={false}>{d.status==='aprovado' ? 'Aprovado' : 'Pendente'}</Selo>
                  </td>
                  <td>{d.aprovado_por||'—'}</td>
                  <td className="acn-num">{fmtDt(d.aprovado_em)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AbaFis>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ACESSO RESTRITO — só "💰 Comissões de Técnicos", sem o resto do RH.
// Usado quando o usuário tem permissoes_rh.includes('comissoes_tecnicos') mas
// não a aba "rh" inteira liberada (ver isVisible/SIDEBAR_GROUPS em
// DashboardTab.tsx e a seção "RH — Acesso Restrito" em AdminTab.tsx).
// ─────────────────────────────────────────────────────────────────────────────
export function ComissoesTecnicosStandalone({ currentUser }: { currentUser: UsuarioLogado }) {
  const [funcionarios, setFuncionarios] = useState<Funcionario[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => {
    supabase.from('rh_funcionarios').select('*').or('ativo.eq.true,status_presenca.eq.Desligado').order('nome')
      .then(({ data, error }) => { setErro(error?.message || ''); setFuncionarios(data || []); setLoading(false); });
  }, []);

  if (loading) return <TelaVn><div className="acn-empty">Carregando...</div></TelaVn>;
  // sem as pessoas o cálculo sairia vazio, como se ninguém tivesse comissão
  if (erro) return <TelaVn rola><Faixa tom="erro">Não foi possível ler os colaboradores: {erro}. Atualize a página para tentar de novo.</Faixa></TelaVn>;
  return <ComissoesRH funcionarios={funcionarios} currentUser={currentUser} tela="comissoes_tecnicos" />;
}
