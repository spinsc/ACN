// RH (visual novo desde 26/12/2026, etapa 22): a tela, a Visão geral, as horas lançadas à mão e as autorizações. As outras partes moram em arquivos próprios:
// RhColaboradores.tsx, RelogioPonto.tsx, RhComissoes.tsx, RhRelatorios.tsx, RhJanelas.tsx (as janelas) e RhImpressos.ts (os papéis).
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { intervaloVisivel } from './IntervaloVisivel';
import { bancoRh as supabase } from './banco';
import { logChange } from './AuditSystem';
import { combinaBusca } from './SearchUtils';
import { lerTudo } from './LerPaginado';
import { confirmar } from './Feedback';
import { hojeISO, Botao, Selo, Faixa } from './Interface';
import { lerDepartamentos, anexarDepartamentos, type DepartamentoRH } from './RhDepartamentos';
import { ModalDepartamentos } from './DepartamentosRH';
import { lerCargos, anexarCargos, type CargoRH } from './RhCargos';
import type { Funcionario, LinhaFuncionario, Lancamento, Autorizacao } from './RhTipos';
import { ModalCargos } from './CargosRH';
import RelogioPonto from './RelogioPonto';
import { deveBaterPonto } from './PontoRh';
import { horarioDaPessoa, useMinutoAgora } from './PontoHorario';
import { lerDiaDeTodos, situacaoDoDia } from './PontoSecullum';
import { useAbaNoEndereco } from './AbaNoEndereco';
import { mdiChartBoxOutline, mdiChevronDown, mdiChevronUp, mdiPrinterOutline, mdiTimerOutline } from '@mdi/js';
import { AbasVn, AcoesVn, BarraVn, BuscaVn, CartaoVn, LinhaVn, TelaVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { BlocoVn } from './VisualNovoBloco';
import { useListaOuTabela } from './VisualNovoUso';
import { AbaFis } from './FiscalPecasVn';
import { Indicadores, InicioRh, SelectMesAno } from './RhPecasVn';
import { FAMILIA_LANCAMENTO, JORNADA_MIN, TIPOS_LANCAMENTO, fmtDate, fmtMin, mesNome, sinalDoTipo } from './RhComum';
import { ModalAutorizacao, ModalDesligar, ModalFuncionario, ModalLancamento } from './RhJanelas';
import { imprimirAutorizacao } from './RhImpressos';
import { Colaboradores, faltasDoCadastro } from './RhColaboradores';
import { ComissoesRH } from './RhComissoes';
import { RelatoriosDoRh } from './RhRelatorios';
import type { UsuarioLogado } from './UsuarioLogado';

export { ComissoesTecnicosStandalone } from './RhComissoes';   // a tela "Comissões" do menu (DashboardTab.tsx)

const ANOS = [2024,2025,2026,2027];

// ─────────────────────────────────────────────────────────────────────────────
// VISÃO GERAL (20/11/2026, pedido do usuário): a primeira aba do RH. Responde, de relance, "quem está onde hoje", "o ponto de hoje está em dia?",
// "quem faz aniversário" e "que cadastro está incompleto". Só mostra o que o RH já tem: nada aqui é dado novo, e cada cartão leva à aba que trata o assunto.
function PontoDeHojeNaVisaoGeral({ funcionarios, onIrPara }: { funcionarios: Funcionario[]; onIrPara: (aba: string) => void }) {
  const hoje = hojeISO();
  const devem = funcionarios.filter(deveBaterPonto);
  const [e, setE] = useState<{ carregando: boolean; erro: string; linhas: Awaited<ReturnType<typeof lerDiaDeTodos>>['dados'] }>({ carregando: true, erro: '', linhas: [] });
  useEffect(() => {
    let vivo = true;
    lerDiaDeTodos(hoje).then(r => { if (vivo) setE({ carregando: false, erro: r.erro || '', linhas: r.dados }); });
    return () => { vivo = false; };
  }, [hoje]);
  const agoraMin = useMinutoAgora();   // 30/11/2026: cada pessoa vale pelo SEU horário (quem entra à tarde não é "ainda não bateu" de manhã)
  const sit = (p: Funcionario) => { const l = e.linhas.find((x) => x.rh_id === p.id); return l ? situacaoDoDia(l.valores, hoje, hoje, { horario: horarioDaPessoa(p), agoraMin }).id : 'sem_dados'; };
  const conta = (ids: string[]) => devem.filter((p) => ids.includes(sit(p))).length;
  return (
    <CartaoVn titulo="Ponto de hoje" extra={<Botao pequeno variante="discreto" onClick={() => onIrPara('ponto')}>Abrir o Relógio Ponto</Botao>}>
      {!devem.length ? <p className="acn-rh-vazio">Nenhum CLT da Detech ativo no cadastro.</p>
        : e.carregando ? <p className="acn-rh-vazio">Carregando…</p>
        : e.erro ? <Faixa tom="erro">Não foi possível ler o ponto de hoje: {e.erro}</Faixa>
        : (
          <Indicadores itens={[
            { l: 'Trabalhando', v: conta(['trabalhando']), tom: 'info' },
            { l: 'Já saíram', v: conta(['saiu', 'completo']), tom: 'ok' },
            { l: 'Ainda não bateram', v: conta(['ainda_nao_bateu']), tom: conta(['ainda_nao_bateu']) ? 'atencao' : undefined },
            { l: 'Ainda não é a hora', v: conta(['antes_do_horario']) },
            { l: 'Outros', v: devem.length - conta(['trabalhando', 'saiu', 'completo', 'ainda_nao_bateu', 'antes_do_horario']) },
          ]} />
        )}
    </CartaoVn>
  );
}

function VisaoGeralRH({ resumo, funcionarios, incompletos, parada, onAbrirFicha, onIrPara }: { parada: boolean; resumo: { ativos: number; viagem: number; folga: number; ferias: number; afastados: number }; funcionarios: Funcionario[]; incompletos: { f: Funcionario; falta: string[] }[]; onAbrirFicha: (f: Funcionario) => void; onIrPara: (aba: string) => void }) {
  const hoje = hojeISO();
  const mes = hoje.slice(5, 7);
  const aniversariantes = funcionarios.filter((f) => String(f.data_nascimento || '').slice(5, 7) === mes)
    .map((f) => ({ f, dia: Number(String(f.data_nascimento).slice(8, 10)) })).sort((a, b) => a.dia - b.dia || String(a.f.nome).localeCompare(String(b.f.nome), 'pt-BR'));
  const diaHoje = Number(hoje.slice(8, 10));
  return (
    <AbaFis className="acn-rh" rola>
      <Indicadores itens={[
        { l: 'Ativos',     v: resumo.ativos,    tom: 'ok' },
        { l: 'Viagem',     v: resumo.viagem,    tom: 'info' },
        { l: 'Folga',      v: resumo.folga,     tom: 'info' },
        { l: 'Férias',     v: resumo.ferias,    tom: 'marca' },
        { l: 'Afastados',  v: resumo.afastados, tom: resumo.afastados ? 'atencao' : undefined },
        { l: 'Cadastros incompletos', v: incompletos.length, tom: incompletos.length ? 'atencao' : 'ok' },
      ]} />
      <div className="acn-rh-grade2">
        <PontoDeHojeNaVisaoGeral funcionarios={funcionarios} onIrPara={onIrPara} />
        <CartaoVn titulo="Aniversariantes do mês" extra={<Botao pequeno variante="discreto" onClick={() => onIrPara('relatorios')}>Relatórios</Botao>}>
          {!aniversariantes.length ? <p className="acn-rh-vazio">Ninguém com a data de nascimento neste mês no cadastro.</p> : (
            <ul className="acn-rh-lista">
              {aniversariantes.map(({ f, dia }) => (
                <li key={f.id} className={dia < diaHoje ? 'passou' : ''}>
                  <span>{f.nome}</span>
                  <span>{dia === diaHoje ? <Selo familia="marca">hoje</Selo> : `dia ${dia}`}</span>
                </li>
              ))}
            </ul>
          )}
        </CartaoVn>
      </div>
      <CartaoVn titulo="Cadastros a completar" className="acn-rh-solta">
        <p className="acn-ajuda">CPF, nascimento, admissão, e-mail, departamento e cargo</p>
        {!incompletos.length ? <Faixa tom="ok">Todas as fichas ativas estão completas.</Faixa> : (
          <div className="acn-rolagem">
            <table className="acn-tabela">
              <thead><tr><th>Pessoa</th><th>O que falta</th><th></th></tr></thead>
              <tbody>
                {incompletos.map(({ f, falta }) => (
                  <tr key={f.id}>
                    <td>{f.nome}</td>
                    <td className="acn-rh-selos">{falta.map((x) => <Selo key={x} familia={x === 'CPF' ? 'erro' : 'atencao'} ponto={false}>{x}</Selo>)}</td>
                    <td><Botao pequeno disabled={parada} onClick={() => onAbrirFicha(f)}>Abrir ficha</Botao></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CartaoVn>
    </AbaFis>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SEÇÃO — BANCO DE HORAS
// ─────────────────────────────────────────────────────────────────────────────
function BancoHoras({ funcionarios, lancamentos, currentUser, onRefresh, parada }: { /** relendo, ou as horas não foram lidas: o saldo pode ser o de antes */ parada: boolean; funcionarios: Funcionario[]; lancamentos: Lancamento[]; currentUser: UsuarioLogado; onRefresh: () => void }) {
  const hoje = new Date();
  const [mes, setMes] = useState(hoje.getMonth()+1);
  const [ano, setAno] = useState(hoje.getFullYear());
  const [fechando, setFechando] = useState<string|null>(null);

  // Calcula saldo para cada funcionário no mês/ano selecionado
  const lancsMes = lancamentos.filter((l) => Number(l.mes) === mes && Number(l.ano) === ano);

  const fecharMes = async (funcId: string, saldo: number) => {
    if (!await confirmar(`Fechar banco de horas de ${mesNome(mes)}/${ano} para este funcionário? Saldo atual: ${fmtMin(saldo)}`)) return;
    setFechando(funcId);
    const { error } = await supabase.from('rh_fechamentos').upsert([{
      funcionario_id: funcId, ano, mes, saldo_minutos: saldo,
      fechado_por: currentUser?.nome, fechado_em: new Date().toISOString(),
    }], { onConflict: 'funcionario_id,ano,mes' });
    setFechando(null);
    if (error) { alert('Não foi possível fechar o mês: ' + error.message); return; }
    onRefresh();
  };

  return (
    <BlocoVn icone={mdiTimerOutline} titulo="Banco de Horas" teste="rh-banco-de-horas" extra={<SelectMesAno mes={mes} ano={ano} setMes={setMes} setAno={setAno} anos={ANOS} />}>
      <div className="acn-rolagem">
        <table className="acn-tabela">
          <thead><tr>
            <th>Funcionário</th><th>Cargo</th>
            <th className="acn-dir">Hora Extra</th>
            <th className="acn-dir">Atrasos/Débitos</th>
            <th className="acn-dir">Saldo</th>
            <th>Fechar Mês</th>
          </tr></thead>
          <tbody>
            {funcionarios.filter((f)=>f.ativo).map((f)=>{
              const lancs = lancsMes.filter((l)=>l.funcionario_id===f.id);
              const credito = lancs.filter((l)=>sinalDoTipo(l.tipo)>0).reduce((a,l)=>a+l.minutos,0);
              const debito  = lancs.filter((l)=>sinalDoTipo(l.tipo)<0).reduce((a,l)=>a+l.minutos,0);
              const saldo   = credito - debito;
              return (
                <tr key={f.id}>
                  <td className="acn-forte">{f.nome}</td>
                  <td className="acn-fraco">{f.cargo||'—'}</td>
                  <td className="acn-dir acn-txt-ok acn-num">{fmtMin(credito)}</td>
                  <td className="acn-dir acn-txt-erro acn-num">{fmtMin(-debito)}</td>
                  <td className={'acn-dir acn-num ' + (saldo>=0 ? 'acn-txt-ok' : 'acn-txt-erro')}>
                    {fmtMin(saldo)}
                  </td>
                  <td>
                    <Botao pequeno onClick={()=>fecharMes(f.id, saldo)} disabled={fechando===f.id || parada}>
                      {fechando===f.id ? 'Fechando…' : 'Fechar'}
                    </Botao>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </BlocoVn>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SEÇÃO — KPI / RELATÓRIO COM GRÁFICO
// ─────────────────────────────────────────────────────────────────────────────
function KpiRH({ funcionarios, lancamentos }: { funcionarios: Funcionario[]; lancamentos: Lancamento[] }) {
  const hoje = new Date();
  const [filtroFunc, setFiltroFunc] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('');
  const [filtroMes, setFiltroMes] = useState(hoje.getMonth()+1);
  const [filtroAno, setFiltroAno] = useState(hoje.getFullYear());
  // começa só com os totais; gráfico e lista abrem no clique
  const [detalhes, setDetalhes] = useState(false);

  const filtered = lancamentos.filter((l) =>
    (!filtroFunc || l.funcionario_id === filtroFunc) &&
    (!filtroTipo || l.tipo === filtroTipo) &&
    (Number(l.mes) === filtroMes && Number(l.ano) === filtroAno)
  );

  // Absenteísmo = faltas + declarações (como % dos dias úteis estimados ~22 dias)
  const DIAS_UTEIS_MES = 22;
  const MINUTOS_MES = DIAS_UTEIS_MES * JORNADA_MIN;

  // Agrupado por funcionário para gráfico
  const porFunc = funcionarios.filter((f)=>f.ativo).map((f)=>{
    const ls = lancamentos.filter((l)=>l.funcionario_id===f.id && Number(l.mes)===filtroMes && Number(l.ano)===filtroAno);
    return {
      nome: f.nome, // nome completo conforme cadastro
      faltas: ls.filter((l)=>l.tipo==='Falta').reduce((a,l)=>a+l.minutos,0),
      atestados: ls.filter((l)=>l.tipo==='Atestado').reduce((a,l)=>a+l.minutos,0),
      atrasos: ls.filter((l)=>l.tipo==='Atraso').reduce((a,l)=>a+l.minutos,0),
      extras: ls.filter((l)=>l.tipo==='Hora Extra').reduce((a,l)=>a+l.minutos,0),
    };
  });

  const maxMin = Math.max(...porFunc.map((p)=>Math.max(p.faltas+p.atestados+p.atrasos, p.extras)), 1);
  const soma = (k: 'faltas' | 'atestados' | 'atrasos' | 'extras') => (filtroFunc ? porFunc.filter((p) => funcionarios.find((f) => f.id === filtroFunc)?.nome === p.nome) : porFunc).reduce((a, p) => a + p[k], 0);
  const ausencia = soma('faltas') + soma('atestados');
  const base = MINUTOS_MES * (filtroFunc ? 1 : Math.max(1, porFunc.length));
  const numero = (k: 'faltas' | 'atestados' | 'atrasos' | 'extras', tom?: string) => ({ v: fmtMin(soma(k)), tom: soma(k) ? tom : undefined });

  return (
    <BlocoVn icone={mdiChartBoxOutline} titulo="KPI — Absenteísmo & Horas" teste="rh-kpi-horas" extra={<div className="acn-rh-filtros-bloco">
      <select className="acn-input acn-select-mini" aria-label="Funcionário" value={filtroFunc} onChange={e=>setFiltroFunc(e.target.value)}>
        <option value="">Todos os funcionários</option>
        {funcionarios.filter((f)=>f.ativo).map((f)=><option key={f.id} value={f.id}>{f.nome}</option>)}
      </select>
      <select className="acn-input acn-select-mini" aria-label="Tipo de lançamento" value={filtroTipo} onChange={e=>setFiltroTipo(e.target.value)}>
        <option value="">Todos os tipos</option>
        {TIPOS_LANCAMENTO.map(t=><option key={t.v} value={t.v}>{t.v}</option>)}
      </select>
      <SelectMesAno mes={filtroMes} ano={filtroAno} setMes={setFiltroMes} setAno={setFiltroAno} anos={ANOS} />
    </div>}>
      <Indicadores itens={[
        { l: 'Faltas', ...numero('faltas', 'erro') }, { l: 'Atestados', ...numero('atestados') }, { l: 'Atrasos', ...numero('atrasos', 'atencao') }, { l: 'Horas extras', ...numero('extras') },
        { l: 'Absenteísmo', v: `${((ausencia / base) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%` },
      ]} />
      <Botao pequeno icone={detalhes ? mdiChevronUp : mdiChevronDown} aria-expanded={detalhes} onClick={()=>setDetalhes(c=>!c)}>
        {detalhes ? 'Recolher detalhes' : 'Ver gráfico e lançamentos'}
      </Botao>

      {/* Gráfico de barras simples (as larguras vêm do dado; as cores, das famílias do design system) */}
      {detalhes && porFunc.length > 0 && (
        <div className="acn-grafico">
          <div className="acn-grafico-titulo">
            Gráfico — {mesNome(filtroMes)}/{filtroAno}
          </div>
          <div className="acn-grafico-leg">
            {['faltas', 'atestados', 'atrasos', 'extras'].map(k => (
              <span key={k}>
                <i className={'acn-barra-seg ' + k}></i>
                {k.charAt(0).toUpperCase()+k.slice(1)}
              </span>
            ))}
          </div>
          <div className="acn-grafico-linhas">
            {porFunc.map((p)=>(
              <div key={p.nome} className="acn-grafico-linha">
                <div className="acn-grafico-nome">{p.nome}</div>
                <div className="acn-grafico-barras">
                  {/* Débitos */}
                  <div className="acn-barra-trilho">
                    {(['faltas', 'atestados', 'atrasos'] as const).map(k => (
                      p[k]>0 ? <div key={k} className={'acn-barra-seg ' + k} style={{ width:`${(p[k]/maxMin)*100}%` }} title={`${k}: ${fmtMin(p[k])}`}></div> : null
                    ))}
                  </div>
                  {/* Extras */}
                  <div className="acn-barra-trilho">
                    {p.extras > 0 && <div className="acn-barra-seg extras" style={{ width:`${(p.extras/maxMin)*100}%` }} title={`Hora Extra: ${fmtMin(p.extras)}`}></div>}
                  </div>
                </div>
                <div className="acn-grafico-resumo">
                  {p.faltas+p.atestados+p.atrasos > 0 && <div className="acn-txt-erro">↓ {fmtMin(p.faltas+p.atestados+p.atrasos)}</div>}
                  {p.extras > 0 && <div className="acn-txt-ok">↑ {fmtMin(p.extras)}</div>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tabela de lançamentos filtrados */}
      {detalhes && <div className="acn-rolagem">
        {filtered.length === 0 ? (
          <div className="acn-empty">Nenhum lançamento encontrado.</div>
        ) : (
          <table className="acn-tabela">
            <thead><tr>
              <th>Data</th><th>Funcionário</th><th>Tipo</th><th className="acn-dir">Duração</th><th>Observação</th>
            </tr></thead>
            <tbody>
              {filtered.map((l)=>{
                const func = funcionarios.find((f)=>f.id===l.funcionario_id);
                const sinal = sinalDoTipo(l.tipo);
                return (
                  <tr key={l.id}>
                    <td className="acn-num">{fmtDate(l.data)}</td>
                    <td>{func?.nome||'—'}</td>
                    <td><Selo familia={FAMILIA_LANCAMENTO[l.tipo] || 'neutro'} ponto={false}>{l.tipo}</Selo></td>
                    <td className={'acn-dir acn-num ' + (sinal>0 ? 'acn-txt-ok' : sinal<0 ? 'acn-txt-erro' : 'acn-fraco')}>
                      {sinal!==0 ? fmtMin(sinal*l.minutos) : '—'}
                    </td>
                    <td className="acn-fraco">{l.obs||'—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>}
    </BlocoVn>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SEÇÃO — AUTORIZAÇÕES REGISTRADAS
// ─────────────────────────────────────────────────────────────────────────────
const AS_MAIS_NOVAS = 50;
function Autorizacoes({ funcionarios, autorizacoes, erro, podeAutorizar, onNova }: { funcionarios: Funcionario[]; autorizacoes: Autorizacao[]; erro: boolean; podeAutorizar: boolean; onNova: () => void }) {
  const [ver, troca] = useListaOuTabela('rh', 'autorizacoes');
  const [busca, setBusca] = useState('');
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const naLista = ver === 'lista';
  const pessoa = (a: Autorizacao) => funcionarios.find((f)=>f.id===a.funcionario_id);
  // a busca olha todas; sem busca aparecem as mais novas, como sempre
  const achadas = busca.trim() ? autorizacoes.filter(a => combinaBusca([pessoa(a)?.nome, a.tipo, a.motivo, a.aprovado_por, fmtDate(a.data)].filter(Boolean).join(' '), busca)) : autorizacoes;
  const vistas = achadas.slice(0, AS_MAIS_NOVAS);
  const nada = <div className={naLista ? 'acn-pcp-aviso' : 'acn-empty'}>{erro ? 'Não foi possível ler as autorizações.' : busca.trim() ? 'Nenhuma autorização com essa busca.' : 'Nenhuma autorização registrada.'}</div>;
  const contagem = <p className="acn-ajuda acn-rh-contagem">{achadas.length > vistas.length ? `As ${vistas.length} mais novas de ${achadas.length}: procure para ver as outras.` : `${achadas.length} ${achadas.length === 1 ? 'autorização' : 'autorizações'}`}</p>;
  const selo = (a: Autorizacao) => <Selo familia={(a.tipo||'').includes('Saída') ? 'atencao' : 'info'} ponto={false}>{a.tipo}</Selo>;
  return (
    <AbaFis className="acn-rh" rola={!naLista} aberta={!!escolhida} barra={
      <BarraVn direita={<>{troca}{podeAutorizar && <Botao variante="primario" icone={mdiPrinterOutline} onClick={onNova}>Nova autorização</Botao>}</>}>
        <BuscaVn valor={busca} onChange={setBusca} dica="Pessoa, motivo ou data" aria-label="Procurar autorização" />
      </BarraVn>}>
      {naLista ? (
        <ListaDetalhe<Autorizacao> itens={vistas} chave={a => a.id} escolhido={escolhida} onEscolher={setEscolhida} rotulo="lista de autorizações"
          ferramentas={contagem} aviso={vistas.length ? undefined : nada}
          linha={a => <ItemVn codigo={fmtDate(a.data)} selo={selo(a)} titulo={pessoa(a)?.nome || '—'} sub={a.motivo || '—'} />}
          semEscolha={<InicioRh dica="Escolha uma autorização para ver tudo e imprimir de novo.">{null}</InicioRh>}
          detalhe={a => {
            const func = pessoa(a), saida = (a.tipo||'').includes('Saída');
            return (
              <div className="acn-rh-ficha" data-autorizacao={a.id}>
                <TituloVn selos={selo(a)} sub={fmtDate(a.data)}>{func?.nome || '—'}</TituloVn>
                <AcoesVn><Botao variante="primario" icone={mdiPrinterOutline} aria-label={`Imprimir autorização de ${func?.nome || 'colaborador'}`} onClick={() => imprimirAutorizacao(a, func)}>Imprimir</Botao></AcoesVn>
                <CartaoVn titulo="A autorização" className="acn-rh-solta">
                  <LinhaVn nome={saida ? 'Saída' : 'Entrada'}>{a.hora_saida || '—'}</LinhaVn>
                  <LinhaVn nome={saida ? 'Retorno' : 'Saída normal'}>{a.hora_retorno || '—'}</LinhaVn>
                  <LinhaVn nome="Motivo">{a.motivo || '—'}</LinhaVn>
                  <LinhaVn nome="Aprovado por">{a.aprovado_por || '—'}</LinhaVn>
                </CartaoVn>
              </div>
            );
          }} />
      ) : (<>
        {contagem}
        {!vistas.length ? nada : (
          <div className="acn-rolagem">
          <table className="acn-tabela">
            <thead><tr>
              <th>Data</th><th>Funcionário</th><th>Tipo</th><th>Saída</th><th>Retorno</th><th>Motivo</th><th>Aprovado por</th><th></th>
            </tr></thead>
            <tbody>
              {vistas.map((a)=>{
                const func = pessoa(a);
                return (
                  <tr key={a.id}>
                    <td className="acn-num">{fmtDate(a.data)}</td>
                    <td>{func?.nome||'—'}</td>
                    <td><Selo familia={(a.tipo||'').includes('Saída') ? 'atencao' : 'info'} ponto={false}>{a.tipo}</Selo></td>
                    <td>{a.hora_saida||'—'}</td>
                    <td>{a.hora_retorno||'—'}</td>
                    <td className="acn-texto-longo acn-texto-medio acn-fraco">{a.motivo||'—'}</td>
                    <td>{a.aprovado_por||'—'}</td>
                    <td>
                      <Botao pequeno icone={mdiPrinterOutline} title="Imprimir" aria-label={`Imprimir autorização de ${func?.nome || 'colaborador'}`} onClick={()=>imprimirAutorizacao(a, func)} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        )}
      </>)}
    </AbaFis>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTE PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
export default function RHTab({ currentUser }: { currentUser: UsuarioLogado }) {
  const [funcionarios, setFuncionarios]   = useState<Funcionario[]>([]);
  const [desligados, setDesligados]       = useState<Funcionario[]>([]);
  const [modalDesligar, setModalDesligar] = useState<{ func: Funcionario; corrigindo: boolean } | null>(null);
  const [lancamentos, setLancamentos]     = useState<Lancamento[]>([]);
  const [autorizacoes, setAutorizacoes]   = useState<Autorizacao[]>([]);
  const [loading, setLoading]             = useState(true);
  const [departamentos, setDepartamentos] = useState<DepartamentoRH[]>([]);
  const [erroDeptos, setErroDeptos]       = useState('');
  const [modalDeptos, setModalDeptos]     = useState(false);
  const [cargos, setCargos]               = useState<CargoRH[]>([]);
  const [erroCargos, setErroCargos]       = useState('');
  const [modalCargos, setModalCargos]     = useState(false);

  const [modalFunc, setModalFunc]         = useState<'new' | Funcionario | null>(null);
  const [modalLanc, setModalLanc]         = useState(false);
  const [modalAut, setModalAut]           = useState(false);
  const [erroLeitura, setErroLeitura]     = useState('');       // o que a última leitura não trouxe ('' = trouxe tudo)
  const [erros, setErros]                 = useState({ pessoas: false, autorizacoes: false, horas: false });
  const [relendo, setRelendo]             = useState(false);    // relendo depois de gravar: não se muda por cima do que pode ser o de antes
  // 20/11/2026: o RH é um sistema de abas. Quem chega pelo botão da tela Ponto (window.__acnDeepLink.rhAba) cai direto na aba pedida.
  // 25/11/2026: o aviso de ponto do Calendário leva direto à parte "A tratar" do Relógio Ponto (`pontoVisao`); lido ANTES do rhAba, que limpa o pedido
  const [visaoDoPonto] = useState(() => String(window.__acnDeepLink?.pontoVisao || ''));
  // 26/11/2026 (Fase 4 do plano de endereços): a aba tem endereço (#/rh/ponto…); Visão geral é a padrão. O recado rhAba é só a aba de partida: se o endereço já traz uma aba, é ele que vale
  // (o recado é lido e apagado do mesmo jeito).
  const [aba, setAba] = useAbaNoEndereco({ tela: 'rh', inicial: () => {
    const pedida = window.__acnDeepLink?.rhAba;
    if (pedida) { window.__acnDeepLink = null; return ['geral','colaboradores','ponto','comissoes','relatorios','autorizacoes'].includes(pedida) ? pedida : 'geral'; }
    return 'geral';
  } });

  const podeAutorizar = currentUser?.perfil === 'Admin' || currentUser?.pode_autorizar_rh === true;

  const pedidas = useRef(0), aplicada = useRef(0);
  const fetch = useCallback(async () => {
    const vez = ++pedidas.current;
    const [fRes, lRes, aRes, dRes, depRes, carRes] = await Promise.all([
      supabase.from('rh_funcionarios').select('*').eq('ativo', true).order('nome'),
      // 27/12/2026: em blocos até o fim. O banco devolve no máximo 1.000 linhas por consulta: passando disso, as mais antigas sumiam dos relatórios sem aviso
      lerTudo<Lancamento>(() => supabase.from('rh_lancamentos').select('*').order('data', { ascending: false }).order('id')),
      lerTudo<Autorizacao>(() => supabase.from('rh_autorizacoes').select('*').order('data', { ascending: false }).order('id')),
      supabase.from('rh_funcionarios').select('*').eq('status_presenca', 'Desligado')
        .order('data_desligamento', { ascending: false, nullsFirst: false }).order('nome'),
      lerDepartamentos(),
      lerCargos(),
    ]);
    if (vez < aplicada.current) return;   // uma releitura começada antes de gravar não passa por cima da de depois
    aplicada.current = vez;
    // 14/10/2026: cada pessoa recebe os departamentos dela; se a leitura dos departamentos falhar, a lista de pessoas continua e a ficha avisa
    // 16/11/2026: o mesmo com os cargos
    setDepartamentos(depRes.departamentos); setErroDeptos(depRes.erro || '');
    setCargos(carRes.cargos); setErroCargos(carRes.erro || '');
    const comVinculos = (lista: LinhaFuncionario[]) => anexarCargos(anexarDepartamentos(lista, depRes.departamentos, depRes.vinculos), carRes.cargos, carRes.vinculos);
    // leitura recusada nunca vira "ninguém": o que já estava na tela fica, e a faixa diz o que não veio
    if (!fRes.error) setFuncionarios(comVinculos(fRes.data || []));
    if (!dRes.error) setDesligados(comVinculos(dRes.data || []));
    if (!lRes.error) setLancamentos(lRes.data || []);
    if (!aRes.error) setAutorizacoes(aRes.data || []);
    const naoVeio = ([[fRes, 'os colaboradores'], [dRes, 'os desligados'], [lRes, 'as horas lançadas'], [aRes, 'as autorizações']] as const).filter(([r]) => r.error);
    setErros({ pessoas: !!(fRes.error || dRes.error), autorizacoes: !!aRes.error, horas: !!lRes.error });
    setErroLeitura(naoVeio.length ? naoVeio.map(([, nome]) => nome).join(', ') + ': ' + naoVeio[0][0].error!.message : '');
    setLoading(false);
  }, []);
  const reler = useCallback(async () => { setRelendo(true); await fetch(); setRelendo(false); }, [fetch]);
  const parada = relendo || erros.pessoas;

  useEffect(() => { void fetch(); const t = intervaloVisivel(()=>void fetch(), 60000); return () => clearInterval(t); }, [fetch]);

  // Horas, autorizações e comissões antigas apontam para gente que já saiu: para mostrar o nome (e o percentual)
  // delas, essas telas recebem os desligados junto. As listas de trabalho usam só `funcionarios` (ativo).
  const comDesligados = [...funcionarios, ...desligados];
  const reativar = async (f: Funcionario) => {
    if (!await confirmar(`Reativar "${f.nome}"?\n\nEla volta para as listas de trabalho com o status Ativo.`)) return;
    const novo = { status_presenca: 'Ativo', ativo: true, data_desligamento: null as string | null, motivo_desligamento: null as string | null };
    const { error } = await supabase.from('rh_funcionarios').update(novo).eq('id', f.id);
    if (error) { alert('Não foi possível reativar: ' + error.message); return; }
    logChange({ module: 'rh', entityType: 'rh_funcionarios', entityId: f.id, changeType: 'UPDATE',
      oldRow: f, newRow: { ...f, ...novo }, user: currentUser });
    void reler();
  };

  const resumo = {
    ativos:    funcionarios.filter(f=>f.status_presenca==='Ativo').length,
    viagem:    funcionarios.filter(f=>f.status_presenca==='Em Viagem').length,
    folga:     funcionarios.filter(f=>f.status_presenca==='Folga').length,
    ferias:    funcionarios.filter(f=>f.status_presenca==='Férias').length,
    afastados: funcionarios.filter(f=>f.status_presenca==='Afastado').length,
  };
  const incompletos = funcionarios.map(f => ({ f, falta: faltasDoCadastro(f) })).filter(x => x.falta.length > 0);
  // quem chama pode ter guardado a pessoa de antes de uma gravação: a janela abre sempre com a de agora
  const abrirFicha = (f: Funcionario) => setModalFunc(comDesligados.find(x => x.id === f.id) || f);

  // 20/11/2026 (pedido do usuário): o RH vira um sistema de ABAS, como o Comercial, em vez de uma coluna única com 12 quadros.
  const itensAbas = [
    { id: 'geral', rotulo: 'Visão geral', contagem: incompletos.length || null, titulo: 'Quem está onde hoje, o ponto de hoje, aniversariantes e cadastros a completar' },
    { id: 'colaboradores', rotulo: 'Colaboradores', contagem: funcionarios.length, titulo: 'Fichas, situação de presença, departamentos, cargos e desligados' },
    { id: 'ponto', rotulo: 'Relógio Ponto', titulo: 'O ponto da Secullum, o que tratar, horas extras, horas lançadas e vínculos' },
    { id: 'comissoes', rotulo: 'Comissões', titulo: 'Comissão dos técnicos e o histórico dos fechamentos' },
    { id: 'relatorios', rotulo: 'Relatórios', titulo: 'Relatórios de horas, uniformes e os que você monta' },
    { id: 'autorizacoes', rotulo: 'Autorizações', titulo: 'Autorizações de saída e outras, para imprimir' },
  ];
  const excluir = async (f: Funcionario) => {
    if (!await confirmar(`Excluir o funcionário "${f.nome}"?\n\nEsta ação irá desativá-lo do sistema.`)) return;
    const { data: gravadas, error } = await supabase.from('rh_funcionarios').update({ ativo: false }).eq('id', f.id).select('id');
    if (error || !gravadas?.length) { alert('Não foi possível desativar ' + f.nome + ': ' + (error?.message || 'nada foi gravado') + '.'); return; }
    logChange({ module: 'rh', entityType: 'rh_funcionarios', entityId: f.id, changeType: 'DELETE', oldRow: f, user: currentUser });
    void reler();
  };

  return (
    <TelaVn className="acn-fis-moldura acn-rh-tela" abas={<AbasVn itens={itensAbas} ativa={aba} onChange={setAba} />}
      barra={erroLeitura && <div className="acn-pcp-faixas"><Faixa tom="erro" acao={<Botao pequeno disabled={relendo} onClick={() => void reler()}>Tentar de novo</Botao>}>Não foi possível ler {erroLeitura}. O que está na tela pode ser o de antes.</Faixa></div>}>
      {loading ? (
        <div className="acn-empty">Carregando...</div>
      ) : aba === 'geral' ? (
        <VisaoGeralRH resumo={resumo} funcionarios={funcionarios} incompletos={incompletos} parada={parada} onAbrirFicha={abrirFicha} onIrPara={setAba} />
      ) : aba === 'colaboradores' ? (
        <Colaboradores funcionarios={funcionarios} desligados={desligados} parada={parada} erro={erros.pessoas && !funcionarios.length} currentUser={currentUser} aoGravar={reler}
          onNovo={()=>setModalFunc('new')} onDepartamentos={()=>setModalDeptos(true)} onCargos={()=>setModalCargos(true)}
          onEditar={abrirFicha} onExcluir={excluir} onReativar={reativar}
          onDesligar={(f)=>setModalDesligar({ func: f, corrigindo: false })} onCorrigir={(f)=>setModalDesligar({ func: f, corrigindo: true })} />
      ) : aba === 'ponto' ? (
        <RelogioPonto visaoInicial={visaoDoPonto} funcionarios={funcionarios} desligados={desligados} currentUser={currentUser} parada={parada}
          onAbrirFicha={abrirFicha} onMudou={reler} onLancarHoras={()=>setModalLanc(true)}
          horasLancadas={(
            <>
              <KpiRH funcionarios={comDesligados} lancamentos={lancamentos} />
              <BancoHoras funcionarios={comDesligados} lancamentos={lancamentos} currentUser={currentUser} onRefresh={reler} parada={parada || erros.horas} />
            </>
          )}
        />
      ) : aba === 'comissoes' ? (
        <ComissoesRH funcionarios={comDesligados} ativos={funcionarios} currentUser={currentUser} semPessoas={erros.pessoas} />
      ) : aba === 'relatorios' ? (
        <RelatoriosDoRh funcionarios={funcionarios} desligados={desligados} lancamentos={lancamentos} departamentos={departamentos} />
      ) : (
        <Autorizacoes funcionarios={comDesligados} autorizacoes={autorizacoes} erro={erros.autorizacoes && !autorizacoes.length} podeAutorizar={podeAutorizar} onNova={()=>setModalAut(true)} />
      )}

      {/* Modais */}
      {modalFunc && (
        <ModalFuncionario
          func={modalFunc === 'new' ? null : modalFunc}
          onClose={()=>setModalFunc(null)}
          onSaved={reler}
          currentUser={currentUser}
          departamentos={departamentos}
          erroDepartamentos={erroDeptos}
          cargos={cargos}
          erroCargos={erroCargos}
        />
      )}
      {modalCargos && (
        <ModalCargos cargos={cargos} erroCargos={erroCargos} funcionarios={comDesligados} currentUser={currentUser}
          onClose={()=>setModalCargos(false)} onMudou={reler} />
      )}
      {modalDeptos && (
        <ModalDepartamentos departamentos={departamentos} funcionarios={comDesligados} currentUser={currentUser}
          onClose={()=>setModalDeptos(false)} onMudou={reler} />
      )}
      {modalLanc && (
        <ModalLancamento
          funcionarios={funcionarios}
          lancEdit={null}
          onClose={()=>setModalLanc(false)}
          onSaved={reler}
        />
      )}
      {modalAut && (
        <ModalAutorizacao
          funcionarios={funcionarios}
          onClose={()=>setModalAut(false)}
          onSaved={reler}
        />
      )}
      {modalDesligar && (
        <ModalDesligar
          func={modalDesligar.func}
          corrigindo={modalDesligar.corrigindo}
          onClose={()=>setModalDesligar(null)}
          onSalvo={()=>{ setModalDesligar(null); void reler(); }}
          currentUser={currentUser}
        />
      )}
    </TelaVn>
  );
}
