// ─────────────────────────────────────────────────────────────────────────────
// PONTO (PLANO_PONTO_SECULLUM.md, 19/11/2026): o ponto dos CLT da Detech, vindo da Secullum (só leitura).
//
// Cada pessoa vê o próprio ponto ("Meu ponto"); RH, Admin e gerentes veem a equipe: quem está trabalhando agora, o resumo do mês e as horas extras.
// A tela só lê a CÓPIA no nosso banco, atualizada pela rotina das 8h30 e das 20h30 e pelo botão "Atualizar ponto agora" (só RH e Admin): quem decide
// quem vê o quê é o banco (políticas de `ponto_dias` e `ponto_totais`), então uma leitura recusada aparece como aviso, nunca como tela vazia.
// 26/12/2026 (visual novo, etapa 22): as três partes da equipe em Lista (a pessoa ao lado, com o mês dela) ou Tabela; "Meu ponto" é uma página.
// As regras de conta (horas, situação do dia, extras) estão em PontoSecullum.ts.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAbaNoEndereco } from './AbaNoEndereco';   // 26/11/2026 (Fase 5, parte 2): a visão tem endereço (#/<tela>/<visão>)
import { useFiltroNoEndereco } from './FiltroNoEndereco';   // 26/11/2026 (Fase 5, parte 3): o filtro tem endereço (#/<tela>?filtro=valor)
import { mdiRefresh } from '@mdi/js';
import { Chips, Botao, BotaoLink, Faixa, Selo, hojeISO, type Familia } from './Interface';
import { BarraVn, DadosVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { useListaOuTabela } from './VisualNovoUso';
import { AbaFis, VisoesFis } from './FiscalPecasVn';
import { Indicadores, InicioRh, SobreRh } from './RhPecasVn';
import type { UsuarioLogado } from './UsuarioLogado';
import {
  lerPermissoes, lerMesesComDados, lerTotais, lerDiasDaPessoa, lerDiaDeTodos, lerPessoas, lerUltimasRodadas, lerPessoasSemUsuario, atualizarPontoAgora,
  paresDoDia, situacaoDoDia, resumoDoMes, extrasDoMes, paraMinutos, paraTexto, rotuloDoDia, rotuloDoMes, primeiroDiaDoMes, quandoFoi, horasDesde,
  ehFimDeSemana, HORAS_PARA_AVISAR_QUE_NAO_RODOU,
} from './PontoSecullum';
import { horarioDaPessoa, useMinutoAgora } from './PontoHorario';
import './ponto.css';

// O que esta tela lê (as colunas da Secullum chegam pelo nome, todas em texto)
type Valores = Record<string, string | null>;
type DiaLido = { rh_id?: string; dia: string; valores: Valores };
type TotaisLidos = { rh_id: string; valores: Valores; ate_dia: string; atualizado_em: string };
type PessoaLida = { nome?: string; departamento?: string; jornada_entrada?: string | null; jornada_saida?: string | null };
type Rodada = { id: string; iniciada_em: string; terminada_em: string | null; origem: string; por: string | null; ok: boolean; pessoas: number; consultas_calculo: number; erro: string | null; detalhes: { sem_par?: string[] } | null };
type LinhaDeHoje = { id: string; pessoa?: PessoaLida; dia?: DiaLido };
type LinhaDoMes = { id: string; pessoa?: PessoaLida; ateDia: string; r: ReturnType<typeof resumoDoMes>; extras: ReturnType<typeof extrasDoMes> };
type Situacao = { id: string; rotulo: string; familia: Familia; dica?: string };

const nomeCurto = (n: unknown) => String(n || '(sem nome)');
const textoDosPares = (pares: ReturnType<typeof paresDoDia>) => pares.length ? pares.map((p) => `${p.entrada || '—'} – ${p.saida || '…'}`).join(' · ') : '—';

const tom = { ok: 'ok', erro: 'erro', atencao: 'atencao', info: 'info' };

export const Carregando = () => <div className="acn-empty">Carregando…</div>;

// ── O mês de UMA pessoa: totais e dia a dia ──────────────────────────────────────────────────────────────────────────────────────────────
export function PontoDaPessoa({ rhId, mes, versao, ehMeu = false }: { rhId: string; mes: string; versao?: unknown; ehMeu?: unknown }) {
  const hoje = hojeISO();
  const [estado, setEstado] = useState<{ chave: string; carregando: boolean; erro: string; totais: TotaisLidos | null; dias: DiaLido[] }>({ chave: '', carregando: true, erro: '', totais: null, dias: [] });
  const chave = `${rhId}|${mes}`;
  useEffect(() => {
    let vivo = true;
    setEstado(e => ({ ...e, carregando: true }));
    (async () => {
      const [t, d] = await Promise.all([lerTotais(mes, rhId), lerDiasDaPessoa(rhId, mes)]);
      if (!vivo) return;
      setEstado({ chave, carregando: false, erro: t.erro || d.erro || '', totais: (t.dados[0] as TotaisLidos) || null, dias: d.dados as DiaLido[] });
    })();
    return () => { vivo = false; };
  }, [rhId, mes, versao]);

  if (estado.chave !== chave) return <Carregando />;
  if (estado.erro) return <Faixa tom="erro">Não foi possível ler o ponto: {estado.erro}</Faixa>;
  if (!estado.totais && !estado.dias.length) {
    return ehMeu
      ? <Faixa tom="info">Não há ponto seu guardado em {rotuloDoMes(mes)}. Só os funcionários da Detech batem ponto na Secullum; se você é da Detech e deveria aparecer, peça ao RH para conferir o seu CPF no cadastro (ele é o que liga o seu cadastro à Secullum). O ponto novo aparece depois da próxima atualização (8h30 e 20h30).</Faixa>
      : <Faixa tom="info">Ainda não há ponto guardado de {rotuloDoMes(mes)} para esta pessoa. Ele aparece depois da próxima atualização (8h30 e 20h30).</Faixa>;
  }
  const r = resumoDoMes(estado.totais?.valores || {});
  const extras = extrasDoMes(estado.totais?.valores || {});
  const usaTerceiroPar = estado.dias.some((d) => (paresDoDia(d.valores).length > 2));
  const colunasDePares = usaTerceiroPar ? 3 : 2;
  const falhas = estado.dias.filter((d) => situacaoDoDia(d.valores, String(d.dia).slice(0, 10), hoje).familia === 'erro').length;
  const trabalhados = estado.dias.filter((d) => paresDoDia(d.valores).length > 0).length;

  return (
    <>
      <Indicadores itens={[
        { l: 'Dias trabalhados', v: trabalhados, tom: tom.info, dica: 'Dias do mês com pelo menos uma batida' },
        { l: 'Horas normais', v: paraTexto(r.normais), tom: tom.ok },
        { l: 'Horas extras', v: paraTexto(r.extras), tom: extras.total ? tom.atencao : undefined, dica: extras.partes.map(p => `${p.rotulo}: ${paraTexto(p.min)}`).join('\n') || 'Sem hora extra no mês' },
        { l: 'Faltas', v: paraTexto(r.faltas), tom: r.faltas ? tom.erro : undefined },
        { l: 'Atrasos', v: paraTexto(r.atrasos), tom: r.atrasos ? tom.atencao : undefined },
        { l: 'Banco de horas', v: paraTexto(r.bancoSaldo, true), tom: r.bancoSaldo < 0 ? tom.erro : tom.info, dica: `Crédito no mês ${paraTexto(r.bancoCredito)} · débito ${paraTexto(r.bancoDebito)}` },
        { l: 'Dias com problema', v: falhas, tom: falhas ? tom.erro : tom.ok, dica: 'Dias que já passaram com batida incompleta ou sem nenhuma batida' },
      ]} />
      <div className="acn-rolagem">
        <table className="acn-tabela">
          <thead>
            <tr>
              <th>Dia</th>
              {Array.from({ length: colunasDePares }).flatMap((_, i) => [<th key={`e${i}`}>Entrada {i + 1}</th>, <th key={`s${i}`}>Saída {i + 1}</th>])}
              <th className="num">Normais</th><th className="num">Extras</th><th className="num">Banco do dia</th><th>Situação</th>
            </tr>
          </thead>
          <tbody>
            {estado.dias.map((d) => {
              const dia = String(d.dia).slice(0, 10), v = d.valores || {};
              const pares = paresDoDia(v), sit = situacaoDoDia(v, dia, hoje), ex = extrasDoMes(v).total, banco = paraMinutos(v['BTotal']);
              return (
                <tr key={dia} className={sit.familia === 'erro' ? 'acn-linha-alerta' : (sit.id === 'sem_jornada' || ehFimDeSemana(dia) && !pares.length ? 'acn-linha-inativa' : '')}>
                  <td className="acn-ponto-dia">{rotuloDoDia(dia)}{dia === hoje && <b className="acn-ponto-hoje">hoje</b>}</td>
                  {Array.from({ length: colunasDePares }).flatMap((_, i) => [<td key={`e${i}`} className="num">{pares[i]?.entrada || ''}</td>, <td key={`s${i}`} className="num">{pares[i]?.saida || ''}</td>])}
                  <td className="num">{v['Normais'] || ''}</td>
                  <td className="num">{ex ? paraTexto(ex) : ''}</td>
                  <td className={'num' + (banco < 0 ? ' acn-ponto-negativo' : '')}>{banco ? paraTexto(banco, true) : ''}</td>
                  <td><Selo familia={sit.familia} title={sit.dica}>{sit.rotulo}</Selo></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="acn-ponto-rodape">Os valores são os que a Secullum calculou (o sistema não refaz a conta). Atualizado em {quandoFoi(estado.totais?.atualizado_em || '')}.</p>
    </>
  );
}

/** Lista (com a pessoa ao lado) ou Tabela: o que as três partes da equipe recebem da tela. */
type NaLista = { ligada: boolean; escolhido: string | null; escolher: (id: string | null) => void; mesDaPessoa: (id: string, comMes?: boolean) => React.ReactNode; rodadas: React.ReactNode };

/** Sem ninguém para listar (lendo, leitura recusada, nada no mês): as últimas atualizações continuam à vista, que é quando mais servem. */
const SemLista = ({ lista, children }: { lista: NaLista; children: React.ReactNode }) => lista.ligada ? <div className="acn-rh-so">{children}{lista.rodadas}</div> : <>{children}</>;

// ── Equipe hoje ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const PESO_DA_SITUACAO: Record<string, number> = { ainda_nao_bateu: 0, antes_do_horario: 0.5, incompleto: 1, sem_batida: 1, falta: 1, trabalhando: 2, saiu: 3, completo: 3, justificado: 4, marcado: 5, sem_jornada: 6 };

function EquipeHoje({ versao, abrirPessoa, lista }: { lista: NaLista; versao?: unknown; abrirPessoa: (id: string, nome: unknown) => void }) {
  const hoje = hojeISO();
  const [estado, setEstado] = useState<{ lido: boolean; erro: string; linhas: LinhaDeHoje[]; atualizadoEm: string | null }>({ lido: false, erro: '', linhas: [], atualizadoEm: null });
  const agoraMin = useMinutoAgora();   // 30/11/2026: o horário de cada pessoa decide se ela "ainda não bateu" ou se ainda não é a hora dela
  useEffect(() => {
    let vivo = true;
    (async () => {
      const [t, d] = await Promise.all([lerTotais(primeiroDiaDoMes(hoje)), lerDiaDeTodos(hoje)]);
      const ids = [...new Set([...t.dados.map(x => x.rh_id), ...d.dados.map(x => x.rh_id)])];
      const p = await lerPessoas(ids);
      if (!vivo) return;
      const doDia = new Map(d.dados.map(x => [x.rh_id, x]));
      const linhas = ids.map(id => ({ id: String(id), pessoa: p.dados.get(id) as PessoaLida | undefined, dia: doDia.get(id) as DiaLido | undefined }));
      const quando = t.dados.reduce((m, x) => (x.atualizado_em > m ? x.atualizado_em : m), '');
      setEstado({ lido: true, erro: t.erro || d.erro || p.erro || '', linhas, atualizadoEm: quando });
    })();
    return () => { vivo = false; };
  }, [versao]);

  // a situação é calculada na hora (e de novo a cada minuto), porque depende do minuto de agora e do horário de cada pessoa
  const linhasComSituacao = useMemo(() => estado.linhas.map((l): LinhaDeHoje & { sit: Situacao } => ({
    ...l,
    sit: l.dia ? situacaoDoDia(l.dia.valores, hoje, hoje, { horario: horarioDaPessoa(l.pessoa), agoraMin }) : { id: 'sem_dados', rotulo: 'Sem dados do dia', familia: 'neutro' },
  })).sort((a, b) => (PESO_DA_SITUACAO[a.sit.id] ?? 7) - (PESO_DA_SITUACAO[b.sit.id] ?? 7) || nomeCurto(a.pessoa?.nome).localeCompare(nomeCurto(b.pessoa?.nome), 'pt-BR')), [estado.linhas, hoje, agoraMin]);

  const semLista = (f: React.ReactNode) => <SemLista lista={lista}>{f}</SemLista>;
  if (!estado.lido) return semLista(<Carregando />);
  if (estado.erro) return semLista(<Faixa tom="erro">Não foi possível ler o ponto da equipe: {estado.erro}</Faixa>);
  if (!estado.linhas.length) return semLista(<Faixa tom="info">Ainda não há ponto guardado. A primeira atualização é às 8h30 ou pelo botão "Atualizar ponto agora".</Faixa>);
  const conta = (ids: string[]) => linhasComSituacao.filter((l) => ids.includes(l.sit.id)).length;
  const numeros = (
      <Indicadores itens={[
        { l: 'Trabalhando', v: conta(['trabalhando']), tom: tom.info },
        { l: 'Já saíram', v: conta(['saiu', 'completo']), tom: tom.ok },
        { l: 'Ainda não bateram', v: conta(['ainda_nao_bateu']), tom: conta(['ainda_nao_bateu']) ? tom.atencao : undefined, dica: 'Já passaram da hora de entrada e ainda não bateram o ponto' },
        { l: 'Ainda não é a hora', v: conta(['antes_do_horario']), dica: 'Têm jornada hoje, mas a hora de entrada deles ainda não chegou' },
        { l: 'Folga, férias ou sem jornada', v: conta(['marcado', 'sem_jornada', 'justificado']) },
      ]} />
  );
  const rodape = <p className="acn-ponto-rodape">Dados da última atualização: {quandoFoi(estado.atualizadoEm || '') || '—'}. A Secullum só entrega o que foi batido até esse momento.</p>;
  const batidas = (l: LinhaDeHoje) => l.dia ? textoDosPares(paresDoDia(l.dia.valores)) : '—';
  if (lista.ligada) return (
    <ListaDetalhe<LinhaDeHoje & { sit: Situacao }> itens={linhasComSituacao} chave={l => String(l.id)} escolhido={lista.escolhido} onEscolher={lista.escolher} rotulo="lista da equipe"
      ferramentas={<SobreRh>{numeros}{rodape}{lista.rodadas}</SobreRh>}
      linha={l => <ItemVn codigo={nomeCurto(l.pessoa?.nome)} selo={<Selo familia={l.sit.familia} title={l.sit.dica}>{l.sit.rotulo}</Selo>} sub={[batidas(l) !== '—' && batidas(l), l.pessoa?.departamento].filter(Boolean).join(' · ') || 'sem batida hoje'} />}
      semEscolha={<InicioRh dica="Escolha uma pessoa para ver o dia e o mês dela.">{numeros}{rodape}{lista.rodadas}</InicioRh>}
      detalhe={l => (<>
        <TituloVn selos={<Selo familia={l.sit.familia} title={l.sit.dica}>{l.sit.rotulo}</Selo>} sub={l.pessoa?.departamento}>{nomeCurto(l.pessoa?.nome)}</TituloVn>
        <DadosVn dados={[{ rotulo: 'Batidas de hoje', valor: batidas(l) }]} />
        {lista.mesDaPessoa(l.id, true)}
      </>)} />
  );
  return (
    <>
      {numeros}
      <div className="acn-rolagem">
        <table className="acn-tabela">
          <thead><tr><th>Pessoa</th><th>Departamento</th><th>Batidas de hoje</th><th>Situação</th></tr></thead>
          <tbody>
            {linhasComSituacao.map((l) => (
              <tr key={l.id} className={l.sit.familia === 'erro' ? 'acn-linha-alerta' : ''}>
                <td><BotaoLink tom="texto" onClick={() => abrirPessoa(l.id, l.pessoa?.nome)}>{nomeCurto(l.pessoa?.nome)}</BotaoLink></td>
                <td>{l.pessoa?.departamento || '—'}</td>
                <td className="num">{l.dia ? textoDosPares(paresDoDia(l.dia.valores)) : '—'}</td>
                <td><Selo familia={l.sit.familia} title={l.sit.dica}>{l.sit.rotulo}</Selo></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rodape}
    </>
  );
}

// ── Resumo do mês e horas extras (a mesma leitura, duas tabelas) ──────────────────────────────────────────────────────────────────────────
function EquipeNoMes({ mes, versao, abrirPessoa, soExtras = false, lista }: { lista: NaLista; mes: string; versao?: unknown; abrirPessoa: (id: string, nome: unknown) => void; soExtras?: boolean }) {
  const [estado, setEstado] = useState<{ mes: string; erro: string; linhas: LinhaDoMes[] }>({ mes: '', erro: '', linhas: [] });
  useEffect(() => {
    let vivo = true;
    (async () => {
      const t = await lerTotais(mes);
      const p = await lerPessoas(t.dados.map(x => x.rh_id));
      if (!vivo) return;
      const linhas = t.dados.map(x => ({ id: x.rh_id, pessoa: p.dados.get(x.rh_id), valores: x.valores, ateDia: x.ate_dia, atualizadoEm: x.atualizado_em, r: resumoDoMes(x.valores), extras: extrasDoMes(x.valores) }));
      setEstado({ mes, erro: t.erro || p.erro || '', linhas });
    })();
    return () => { vivo = false; };
  }, [mes, versao]);

  const linhas = useMemo(() => {
    const base = soExtras ? estado.linhas.filter((l) => l.extras.total !== 0) : estado.linhas;
    return [...base].sort((a, b) => soExtras ? b.extras.total - a.extras.total : nomeCurto(a.pessoa?.nome).localeCompare(nomeCurto(b.pessoa?.nome), 'pt-BR'));
  }, [estado.linhas, soExtras]);

  const semLista = (f: React.ReactNode) => <SemLista lista={lista}>{f}</SemLista>;
  if (estado.mes !== mes) return semLista(<Carregando />);
  if (estado.erro) return semLista(<Faixa tom="erro">Não foi possível ler os totais do mês: {estado.erro}</Faixa>);
  if (!estado.linhas.length) return semLista(<Faixa tom="info">Não há ponto guardado de {rotuloDoMes(mes)}.</Faixa>);
  const ate = estado.linhas.reduce((m: string, l) => (l.ateDia > m ? l.ateDia : m), '');
  const somaExtras = linhas.reduce((s, l) => s + l.extras.total, 0);
  const topo = <p className="acn-ponto-rodape acn-ponto-topo">{rotuloDoMes(mes)}, até {String(ate).split('-').reverse().join('/')}.{soExtras && linhas.length > 0 && ` Total da equipe: ${paraTexto(somaExtras)}.`}</p>;
  const rodape = <p className="acn-ponto-rodape">Banco de horas é o saldo acumulado que a Secullum informa. O total de extras soma as colunas de hora extra que vierem preenchidas.</p>;
  if (lista.ligada && linhas.length) return (
    <ListaDetalhe<LinhaDoMes> itens={linhas} chave={l => String(l.id)} escolhido={lista.escolhido} onEscolher={lista.escolher} rotulo="lista da equipe"
      ferramentas={<>{topo}<SobreRh>{rodape}{lista.rodadas}</SobreRh></>}
      linha={l => soExtras
        ? <ItemVn codigo={nomeCurto(l.pessoa?.nome)} selo={<strong className="acn-num">{paraTexto(l.extras.total)}</strong>} sub={[l.pessoa?.departamento, l.extras.partes.map((p) => `${p.rotulo} ${paraTexto(p.min)}`).join(', ')].filter(Boolean).join(' · ')} />
        : <ItemVn codigo={nomeCurto(l.pessoa?.nome)} selo={l.r.faltas ? <Selo familia="erro" ponto={false}>{paraTexto(l.r.faltas)} de falta</Selo> : undefined} sub={[l.pessoa?.departamento, `normais ${paraTexto(l.r.normais)}`, l.r.extras && `extras ${paraTexto(l.r.extras)}`, l.r.atrasos && `atrasos ${paraTexto(l.r.atrasos)}`, `banco ${paraTexto(l.r.bancoSaldo, true)}`].filter(Boolean).join(' · ')} />}
      semEscolha={<InicioRh dica="Escolha uma pessoa para ver o mês dela, dia a dia.">{topo}{rodape}{lista.rodadas}</InicioRh>}
      detalhe={l => (<>
        <TituloVn sub={l.pessoa?.departamento}>{nomeCurto(l.pessoa?.nome)}</TituloVn>
        {soExtras && <DadosVn dados={l.extras.partes.map((p) => ({ rotulo: p.rotulo, valor: paraTexto(p.min) }))} />}
        {lista.mesDaPessoa(l.id)}
      </>)} />
  );

  return (
    <>
      {topo}
      {soExtras && !linhas.length ? (
        <SemLista lista={lista}><Faixa tom="ok">Ninguém tem hora extra em {rotuloDoMes(mes)} (até o dia {String(ate).split('-').reverse().join('/')}).</Faixa></SemLista>
      ) : (
        <div className="acn-rolagem">
          <table className="acn-tabela">
            <thead>
              {soExtras ? (
                <tr><th>Pessoa</th><th>Departamento</th><th className="num">Total de extras</th><th>De que tipo</th></tr>
              ) : (
                <tr><th>Pessoa</th><th>Departamento</th><th className="num">Normais</th><th className="num">Extras</th><th className="num">Faltas</th><th className="num">Atrasos</th><th className="num">Banco de horas</th></tr>
              )}
            </thead>
            <tbody>
              {linhas.map(l => (
                <tr key={l.id}>
                  <td><BotaoLink tom="texto" onClick={() => abrirPessoa(l.id, l.pessoa?.nome)}>{nomeCurto(l.pessoa?.nome)}</BotaoLink></td>
                  <td>{l.pessoa?.departamento || '—'}</td>
                  {soExtras ? (
                    <>
                      <td className="num">{paraTexto(l.extras.total)}</td>
                      <td>{l.extras.partes.map((p) => `${p.rotulo} ${paraTexto(p.min)}`).join(' · ')}</td>
                    </>
                  ) : (
                    <>
                      <td className="num">{paraTexto(l.r.normais)}</td>
                      <td className="num">{l.r.extras ? paraTexto(l.r.extras) : '—'}</td>
                      <td className={'num' + (l.r.faltas ? ' acn-ponto-negativo' : '')}>{l.r.faltas ? paraTexto(l.r.faltas) : '—'}</td>
                      <td className="num">{l.r.atrasos ? paraTexto(l.r.atrasos) : '—'}</td>
                      <td className={'num' + (l.r.bancoSaldo < 0 ? ' acn-ponto-negativo' : '')}>{paraTexto(l.r.bancoSaldo, true)}</td>
                    </>
                  )}
                </tr>
              ))}
              {soExtras && (
                <tr className="acn-linha-total"><td>Total da equipe</td><td></td><td className="num">{paraTexto(somaExtras)}</td><td></td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      {rodape}
    </>
  );
}

// ── A tela ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
export default function PontoTab({ currentUser }: { currentUser: UsuarioLogado }) {
  const hoje = hojeISO();
  const [perm, setPerm] = useState<Awaited<ReturnType<typeof lerPermissoes>> | null>(null);
  const [meses, setMeses] = useState<string[]>([]);
  // o mês aberto no endereço (`#/ponto/mes?mes=2026-10-01`); o mês de agora é o padrão e não aparece. Só vale mês que já começou e de 2020 em diante (a lista de meses com dados chega depois)
  const [mes, setMes] = useFiltroNoEndereco({ tela: 'ponto', chave: 'mes', padrao: primeiroDiaDoMes(hoje), validar: v => /^\d{4}-\d{2}-01$/.test(v) && v >= '2020-01-01' && v <= primeiroDiaDoMes(hoje) });
  // as partes da tela têm endereço: `#/ponto` é a equipe hoje (a padrão), `#/ponto/mes`, `#/ponto/extras` e `#/ponto/meu`. Quem só vê o próprio ponto tem uma parte só: mostra `meu` e,
  // se o link era de uma parte da equipe (ou o `#/ponto/meu`), a barra volta a `#/ponto` sem passo novo (decidido na Fase 5, parte 2, 26/11/2026)
  const [visaoDoEndereco, setVisao, trocarSemPasso] = useAbaNoEndereco({ tela: 'ponto' }) as [string, (v: unknown) => void, (v: string) => void];
  const visao = !perm ? '' : perm.verTodos ? visaoDoEndereco : 'meu';
  useEffect(() => {
    if (perm && !perm.verTodos && visaoDoEndereco !== 'hoje') trocarSemPasso('hoje');
  }, [perm, visaoDoEndereco]);
  const [pessoaAberta, setAberta] = useState<{ id: string; nome: string } | null>(null); // { id, nome }: na Tabela, a equipe abre o mês de uma pessoa no lugar dela
  const [ver, troca] = useListaOuTabela('ponto');
  const [escolhido, setEscolhido] = useState<string | null>(null);
  useEffect(() => { setEscolhido(null); }, [visao]);
  useEffect(() => { if (visao === 'extras') setEscolhido(null); }, [mes]);   // quem tem extra num mês pode não ter no outro
  const daEquipe = visao !== '' && visao !== 'meu';
  const naLista = daEquipe && ver === 'lista';
  const aberta = naLista ? null : pessoaAberta;
  const [rodadas, setRodadas] = useState<Rodada[]>([]);
  const [semPar, setSemPar] = useState([]);
  const [semUsuario, setSemUsuario] = useState([]);
  const [ultima, setUltima] = useState('');
  const [atualizando, setAtualizando] = useState(false);
  const [aviso, setAviso] = useState<Awaited<ReturnType<typeof atualizarPontoAgora>> | null>(null);
  const [versao, setVersao] = useState(0);

  const carregar = useCallback(async () => {
    const p0 = await lerPermissoes();
    // 20/11/2026: quem tem a aba RH cuida do ponto da equipe em RH › Relógio Ponto; aqui fica o "Meu ponto" (e a equipe, para o gerente que não é do RH)
    const p = { ...p0, verTodos: p0.verTodos && !p0.ehRh };
    setPerm(p);
    const [m, t] = await Promise.all([lerMesesComDados(), lerTotais(primeiroDiaDoMes(hoje))]);
    setMeses(m.dados);
    setUltima(t.dados.reduce((mx, x) => (x.atualizado_em > mx ? x.atualizado_em : mx), ''));
    if (p.verTodos) {
      const r = await lerUltimasRodadas(5);
      setRodadas(r.dados as Rodada[]);
      const ult = r.dados.find(x => x.terminada_em);
      const ids = ult?.detalhes?.sem_par || [];
      if (ids.length) { const n = await lerPessoas(ids); setSemPar(ids.map((id: string) => nomeCurto(n.dados.get(id)?.nome))); } else setSemPar([]);
    }
  }, [hoje]);
  useEffect(() => { carregar(); }, [carregar]);

  const atualizar = async () => {
    setAtualizando(true); setAviso(null);
    const r = await atualizarPontoAgora();
    setAviso(r); setAtualizando(false);
    if (r.ok) { setAberta(null); setVersao(v => v + 1); carregar(); }
  };

  if (!perm) return <AbaFis className="acn-rh" rola><Carregando /></AbaFis>;

  const opcoes = [
    ...(perm.verTodos ? [{ id: 'hoje', rotulo: 'Equipe hoje' }, { id: 'mes', rotulo: 'Resumo do mês' }, { id: 'extras', rotulo: 'Horas extras' }] : []),
    { id: 'meu', rotulo: 'Meu ponto' },
  ];
  const mostraMes = visao !== 'hoje' || aberta;
  const listaDeMeses = [...new Set([primeiroDiaDoMes(hoje), ...meses])].sort().reverse().slice(0, 4);
  const ultimaOk = rodadas.find(r => r.terminada_em && r.ok);
  const falhouAgora = rodadas[0] && rodadas[0].terminada_em && !rodadas[0].ok;
  const naoRodou = perm.verTodos && (!ultimaOk || horasDesde(ultimaOk.iniciada_em) > HORAS_PARA_AVISAR_QUE_NAO_RODOU);

  const botoesDeMes = listaDeMeses.length > 1 && <Chips ativo={mes} onChange={setMes} rotulo="Mês" itens={listaDeMeses.map(m => ({ id: m, rotulo: rotuloDoMes(m) }))} />;
  const ultimas = perm.verTodos && rodadas.length > 0 && (
    <details className="acn-ponto-rodadas">
      <summary>Últimas atualizações</summary>
      <ul>
        {rodadas.map(r => (
          <li key={r.id}>
            {quandoFoi(r.iniciada_em)} · {r.origem === 'rotina' ? 'automática' : `pedida por ${r.por || '—'}`} ·{' '}
            {!r.terminada_em ? 'em andamento' : r.ok ? `${r.pessoas} pessoa(s), ${r.consultas_calculo} consulta(s)` : `falhou: ${r.erro || 'sem detalhe'}`}
          </li>
        ))}
      </ul>
    </details>
  );
  const lista: NaLista = {
    ligada: naLista, escolhido, escolher: id => { if (id && visao === 'hoje') setMes(primeiroDiaDoMes(hoje)); setEscolhido(id); }, rodadas: ultimas,
    mesDaPessoa: (id, comMes) => <section className="acn-rh-mes"><h3>Ponto de {rotuloDoMes(mes)}</h3>{comMes && botoesDeMes && <div className="acn-rh-meses" data-acn-nao-suja="">{botoesDeMes}</div>}<PontoDaPessoa rhId={id} mes={mes} versao={versao} /></section>,
  };

  return (
    <AbaFis className="acn-rh acn-ponto-tela" rola={!naLista} aberta={naLista && !!escolhido}
      visoes={<VisoesFis ativo={aberta ? '' : visao} onChange={(v) => { setVisao(v); setAberta(null); }} itens={opcoes} rotulo="Parte do ponto" />}
      barra={
        <BarraVn direita={<>
          {daEquipe && troca}
          {perm.ehRh && (
            <Botao variante="primario" onClick={() => { window.__acnDeepLink = { rhAba: 'ponto' }; window.dispatchEvent(new CustomEvent('acn:ir-para-aba', { detail: { aba: 'rh' } })); }}
              title="O ponto da equipe, as ocorrências a tratar, as horas extras e o botão de atualizar ficam na aba RH">
              Abrir RH › Relógio Ponto
            </Botao>
          )}
        </>}>
          {mostraMes && botoesDeMes}
          <span className="acn-ajuda">{ultima ? `Atualizado em ${quandoFoi(ultima)} · a Secullum é lida às 8h30 e às 20h30` : 'Ponto dos funcionários da Detech, vindo da Secullum (só leitura)'}</span>
        </BarraVn>
      }
      faixas={<>
        {aviso && <Faixa tom={aviso.ok ? 'ok' : 'erro'}>{aviso.mensagem}</Faixa>}
        {perm.erro && <Faixa tom="erro">Não foi possível conferir as suas permissões do ponto: {perm.erro}</Faixa>}
        {naoRodou && <Faixa tom="erro">A atualização automática do ponto não rodou há mais de {HORAS_PARA_AVISAR_QUE_NAO_RODOU} horas{ultimaOk ? ` (a última boa foi em ${quandoFoi(ultimaOk.iniciada_em)})` : ''}. {falhouAgora && rodadas[0].erro ? `Último erro: ${rodadas[0].erro}` : 'Use "Atualizar ponto agora" e, se o erro continuar, avise o desenvolvimento.'}</Faixa>}
        {!naoRodou && falhouAgora && <Faixa tom="atencao">A última atualização falhou: {rodadas[0].erro || 'sem detalhe'}. Os dados mostrados são os da atualização anterior.</Faixa>}
        {perm.verTodos && semPar.length > 0 && (
          <Faixa tom="atencao">Não foram achadas na Secullum, pelo CPF, {semPar.length} pessoa(s) do RH (CLT da Detech): {semPar.join(', ')}. Confira o CPF no cadastro do RH ou na Secullum; enquanto isso elas ficam sem ponto aqui.</Faixa>
        )}
        {perm.ehRh && <Faixa tom="info">Esta é a sua folha de ponto. A equipe toda, as ocorrências a tratar, as horas extras e a conferência de quem está ligado a quem ficam em RH › Relógio Ponto.</Faixa>}
      </>}>
      {aberta ? (
        <>
          <div className="acn-ponto-voltar">
            <Botao pequeno variante="discreto" onClick={() => setAberta(null)}>← Voltar para a equipe</Botao>
            <strong>{aberta.nome}</strong>
          </div>
          <PontoDaPessoa rhId={aberta.id} mes={mes} versao={versao} />
        </>
      ) : visao === 'hoje' ? (
        <EquipeHoje lista={lista} versao={versao} abrirPessoa={(id: string, nome: unknown) => { setMes(primeiroDiaDoMes(hoje)); setAberta({ id, nome: nomeCurto(nome) }); }} />
      ) : visao === 'mes' ? (
        <EquipeNoMes lista={lista} mes={mes} versao={versao} abrirPessoa={(id: string, nome: unknown) => setAberta({ id, nome: nomeCurto(nome) })} />
      ) : visao === 'extras' ? (
        <EquipeNoMes lista={lista} mes={mes} versao={versao} soExtras abrirPessoa={(id: string, nome: unknown) => setAberta({ id, nome: nomeCurto(nome) })} />
      ) : perm.meuRhId ? (
        <PontoDaPessoa rhId={perm.meuRhId} mes={mes} versao={versao} ehMeu />
      ) : (
        <Faixa tom="atencao">
          O sistema não achou a sua ficha do RH, ou você não bate ponto na Secullum (só os funcionários da Detech batem). Se deveria aparecer aqui, peça ao RH para conferir
          se o seu nome (ou e-mail) na ficha do RH é igual ao do seu usuário.
        </Faixa>
      )}
      {!naLista && ultimas}
    </AbaFis>
  );
}
