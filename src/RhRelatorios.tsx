// RH › Relatórios: as horas lançadas (individual, por período e consolidado), os uniformes e os relatórios que a pessoa monta. Saiu do RHTab.tsx em 26/12/2026 (etapa 22 do visual novo):
// os três eram quadros empilhados; agora cada um é uma parte. O que já foi escolhido numa parte continua lá ao passar por outra.
import React, { useRef, useState } from 'react';
import { mdiAccountOutline, mdiCalendarRange, mdiChartBoxOutline, mdiPrinterOutline } from '@mdi/js';
import { Botao, Chips, Selo } from './Interface';
import type { DepartamentoRH } from './RhDepartamentos';
import type { Funcionario, Lancamento } from './RhTipos';
import RelatorioPersonalizadoRH from './RelatorioPersonalizadoRH';
import { AbaFis, VisoesFis } from './FiscalPecasVn';
import { SelectMesAno } from './RhPecasVn';
import { FAMILIA_LANCAMENTO, fmtDate, fmtMin, mesNome } from './RhComum';
import { TAMANHOS_CALCA, TAMANHOS_CAMISETA, TAMANHOS_SAPATO } from './RhJanelas';
import { calcLinhas, escHtml, imprimirRelatorio, somarTotais, type LinhaDeHoras } from './RhImpressos';

const PARTES = [
  { id: 'horas', rotulo: 'Horas lançadas', titulo: 'Fechamento individual, por período e consolidado' },
  { id: 'uniformes', rotulo: 'Uniformes', titulo: 'Quantos de cada tamanho, por sexo, e a lista para assinar' },
  { id: 'montar', rotulo: 'Personalizados', titulo: 'Aniversariantes, admissões, funções e o que você montar' },
];

export function RelatoriosDoRh({ funcionarios, desligados, lancamentos, departamentos }: { funcionarios: Funcionario[]; desligados: Funcionario[]; lancamentos: Lancamento[]; departamentos: DepartamentoRH[] }) {
  const [parte, setParte] = useState('horas');
  const abertas = useRef(new Set<string>());
  abertas.current.add(parte);
  const mostrar = (id: string, conteudo: React.ReactNode) => abertas.current.has(id) && <div hidden={parte !== id} data-parte={id}>{conteudo}</div>;
  return (
    <AbaFis className="acn-rh acn-rh-relatorios" rola visoes={<VisoesFis ativo={parte} onChange={setParte} rotulo="Parte dos relatórios" itens={PARTES} />}>
      {mostrar('horas', <RelatoriosDeHoras funcionarios={funcionarios} lancamentos={lancamentos} />)}
      {mostrar('uniformes', <RelatorioUniformes funcionarios={funcionarios} />)}
      {mostrar('montar', <RelatorioPersonalizadoRH funcionarios={funcionarios} desligados={desligados} departamentos={departamentos} />)}
    </AbaFis>
  );
}

// TabelaPreview fica em escopo de MODULO: dentro do componente, cada render
// criava uma funcao nova e o React remontava a tabela inteira em vez de
// atualiza-la. So depende de props e de helpers de modulo (somarTotais,
// fmtMin), entao subir e a correcao certa.
const TabelaPreview = ({ linhas }: { linhas: LinhaDeHoras[] }) => {
  if (linhas.length === 0) return <div className="acn-empty">Selecione os filtros acima.</div>;
  const totais = somarTotais(linhas);
  // Etapa 12c3 (01/10/2026): só aparência. Contas, colunas e textos são os de antes. Cada contagem vira o selo da família do tipo de
  // lançamento (a mesma de FAMILIA_LANCAMENTO: Faltas erro, Atestados neutro, Declarações e Saídas Ant. atenção, Entradas Ant. ok) e os
  // valores em hora usam a cor de crédito/débito das outras tabelas do RH.
  const contagem = (n: number, tipo: string) => n > 0 ? <Selo familia={FAMILIA_LANCAMENTO[tipo]} ponto={false}>{n}</Selo> : '—';
  return (
    <div className="acn-rolagem">
      <table className="acn-tabela">
        <thead><tr>
          <th>Funcionário</th>
          <th className="acn-centro">Créditos</th>
          <th className="acn-centro">Débitos</th>
          <th className="acn-centro">Saldo</th>
          <th className="acn-centro">Faltas</th>
          <th className="acn-centro">Atestados</th>
          <th className="acn-centro">Declarações</th>
          <th className="acn-centro">Saídas Ant.</th>
          <th className="acn-centro">Entradas Ant.</th>
        </tr></thead>
        <tbody>
          {linhas.map((l,i) => (
            <tr key={i}>
              <td className="acn-forte">{l.nome}</td>
              <td className="acn-centro acn-num acn-txt-ok">{fmtMin(l.credito)}</td>
              <td className="acn-centro acn-num acn-txt-erro">{l.debito>0?fmtMin(-l.debito):'—'}</td>
              <td className={'acn-centro acn-num ' + (l.saldo>=0 ? 'acn-txt-ok' : 'acn-txt-erro')}>{fmtMin(l.saldo)}</td>
              <td className="acn-centro">{contagem(l.faltas, 'Falta')}</td>
              <td className="acn-centro">{contagem(l.atestados, 'Atestado')}</td>
              <td className="acn-centro">{contagem(l.declaracoes, 'Declaração')}</td>
              <td className="acn-centro">{contagem(l.saidasAnt, 'Saída Antecipada')}</td>
              <td className="acn-centro">{contagem(l.entradasAnt, 'Entrada Antecipada')}</td>
            </tr>
          ))}
          {linhas.length > 1 && (
            <tr className="acn-linha-total">
              <td>TOTAL</td>
              <td className="acn-centro acn-num acn-txt-ok">{fmtMin(totais.credito)}</td>
              <td className="acn-centro acn-num acn-txt-erro">{totais.debito>0?fmtMin(-totais.debito):'—'}</td>
              <td className={'acn-centro acn-num ' + (totais.saldo>=0 ? 'acn-txt-ok' : 'acn-txt-erro')}>{fmtMin(totais.saldo)}</td>
              <td className="acn-centro">{totais.faltas||'—'}</td>
              <td className="acn-centro">{totais.atestados||'—'}</td>
              <td className="acn-centro">{totais.declaracoes||'—'}</td>
              <td className="acn-centro">{totais.saidasAnt||'—'}</td>
              <td className="acn-centro">{totais.entradasAnt||'—'}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

function contarTamanhos(funcs: Funcionario[], campo: 'tamanho_camiseta' | 'tamanho_calca' | 'tamanho_sapato', ordem: string[]) {
  const cont: Record<string, number> = {};
  funcs.forEach(f => { const t = f[campo]; if (t) cont[t] = (cont[t] || 0) + 1; });
  return Object.entries(cont).sort((a, b) => {
    const ia = ordem.indexOf(a[0]), ib = ordem.indexOf(b[0]);
    return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib) || a[0].localeCompare(b[0]);
  });
}
// 14/10/2026 (PLANO_RH_DEPARTAMENTOS_ENVIOS.md, fatia 4): o resumo por tamanho sai separado por sexo — MASCULINO e FEMININO (pedido do usuário: "MASCULINO 5 G, 5 GG… FEMININO 2 P, 2 M…"),
// porque a compra da grade é por sexo. Quem ainda não tem o sexo informado fica num grupo à parte, com aviso; o resumo de antes (todos juntos) continua no fim, como "Total geral".
const GRUPOS_SEXO: [string, string][] = [['Masculino', 'MASCULINO'], ['Feminino', 'FEMININO'], ['', 'SEXO NÃO INFORMADO']];
const totaisDeUniformes = (pessoas: Funcionario[]) => [
  ['Camiseta', contarTamanhos(pessoas, 'tamanho_camiseta', TAMANHOS_CAMISETA)],
  ['Calça', contarTamanhos(pessoas, 'tamanho_calca', TAMANHOS_CALCA)],
  ['Sapato', contarTamanhos(pessoas, 'tamanho_sapato', TAMANHOS_SAPATO)],
] as [string, [string, number][]][];
function RelatorioUniformes({ funcionarios }: { funcionarios: Funcionario[] }) {
  const [tipo, setTipo] = useState('todos');
  const lista = funcionarios.filter((f) => tipo === 'todos' || (f.tipo_colaborador || 'Funcionário') === tipo);
  const semTamanho = lista.filter((f) => !f.tamanho_camiseta && !f.tamanho_calca && !f.tamanho_sapato).length;
  const totais = totaisDeUniformes(lista);
  const grupos = GRUPOS_SEXO.map(([chave, rotulo]) => ({ chave, rotulo, pessoas: lista.filter((f) => (f.sexo || '') === chave) })).filter(g => g.pessoas.length > 0)
    .map(g => ({ ...g, totais: totaisDeUniformes(g.pessoas) }));
  const semSexo = lista.filter((f) => !f.sexo).length;

  const imprimir = () => {
    const linhaHtml = (f: Funcionario) => `<tr><td>${escHtml(f.nome)}</td><td>${escHtml(f.cargo || '')}</td><td class="c">${escHtml(f.tamanho_camiseta || '—')}</td>` +
      `<td class="c">${escHtml(f.tamanho_calca || '—')}</td><td class="c">${escHtml(f.tamanho_sapato || '—')}</td><td class="ass"></td></tr>`;
    const rows = grupos.map(g => `<tr class="grp"><td colspan="6">${g.rotulo} (${g.pessoas.length})</td></tr>` + g.pessoas.map(linhaHtml).join('')).join('');
    const blocos = (tt: [string, [string, number][]][]) => tt.map(([peca, t]) =>
      `<div class="bloco"><strong>${peca}</strong> ${t.length ? t.map(([tam, n]) => `${escHtml(tam)}: <b>${n}</b>`).join(' · ') : '—'}</div>`).join('');
    const resumo = grupos.map(g => `<div class="gr"><div class="gt">${g.rotulo} — ${g.pessoas.length} pessoa(s)</div>${blocos(g.totais)}</div>`).join('') +
      (grupos.length > 1 ? `<div class="gr"><div class="gt">TOTAL GERAL — ${lista.length} pessoa(s)</div>${blocos(totais)}</div>` : '');
    const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><title>Relatorio de Uniformes</title>` +
      `<style>body{font-family:Arial,sans-serif;font-size:11px;margin:25px;}h2{text-align:center;font-size:14px;margin-bottom:2px}` +
      `.sub{text-align:center;font-size:10px;color:#555;margin-bottom:14px;}.bloco{margin:3px 0;font-size:11px}.resumo{border:1px solid #cbd5e1;padding:8px 10px;margin-bottom:14px}` +
      `.gr{margin-bottom:8px}.gt{font-weight:bold;font-size:10px;letter-spacing:.4px;color:#334155;margin-bottom:2px}` +
      `table{width:100%;border-collapse:collapse;}th{background:#1e293b;color:#fff;padding:6px 8px;text-align:left;font-size:10px;}` +
      `td{padding:5px 8px;border-bottom:1px solid #e2e8f0;font-size:11px;}.c{text-align:center}th.c{text-align:center}.ass{width:160px}` +
      `tr.grp td{background:#e2e8f0;font-weight:bold;font-size:10px;letter-spacing:.4px}` +
      `@media print{body{margin:12mm;}}</style></head><body>` +
      `<h2>ACN SINAL VERDE — TAMANHOS DE UNIFORME</h2>` +
      `<div class="sub">${lista.length} colaborador(es)${tipo !== 'todos' ? ' · ' + escHtml(tipo) : ''}${semSexo > 0 ? ' · ' + semSexo + ' sem sexo informado' : ''} · Emitido em ${new Date().toLocaleString('pt-BR')}</div>` +
      `<div class="resumo">${resumo}</div>` +
      `<table><thead><tr><th>Nome</th><th>Cargo</th><th class="c">Camiseta</th><th class="c">Calça</th><th class="c">Sapato</th><th>Assinatura (recebido)</th></tr></thead>` +
      `<tbody>${rows}</tbody></table>` +
      `<scr` + `ipt>window.onload=function(){window.print()}<\/scr` + `ipt></body></html>`;
    const w = window.open('', '_blank');
    if (w) { w.document.write(html); w.document.close(); }
  };

  return (
    <>
      <div className="acn-rel-filtros">
        <select className="acn-input acn-select-mini" value={tipo} onChange={e=>setTipo(e.target.value)} aria-label="Tipo de colaborador">
          <option value="todos">Todos</option><option value="Funcionário">Funcionários</option><option value="Terceiro">Terceiros</option>
        </select>
        <Botao variante="primario" icone={mdiPrinterOutline} onClick={imprimir}>Imprimir</Botao>
      </div>
      {/* resumo no topo: quantos de cada tamanho, separado por sexo (e o total geral no fim) */}
      {grupos.map(g => (
        <div key={g.chave || 'sem-sexo'} className="acn-uni-grupo">
          <div className="acn-uni-grupo-titulo">{g.rotulo} · {g.pessoas.length} {g.pessoas.length === 1 ? 'pessoa' : 'pessoas'}</div>
          <div className="acn-pecas">
            {g.totais.map(([peca, t]) => (
              <div key={peca} className="acn-peca">
                <strong>{peca}</strong>{' '}
                {t.length ? t.map(([tam, n]) => <span key={tam}>{tam}: <b>{n}</b></span>) : <span className="acn-fraco">—</span>}
              </div>
            ))}
          </div>
        </div>
      ))}
      {grupos.length > 1 && (
        <div className="acn-uni-grupo">
          <div className="acn-uni-grupo-titulo">TOTAL GERAL · {lista.length} {lista.length === 1 ? 'pessoa' : 'pessoas'}</div>
          <div className="acn-pecas">
            {totais.map(([peca, t]) => (
              <div key={peca} className="acn-peca">
                <strong>{peca}</strong>{' '}
                {t.length ? t.map(([tam, n]) => <span key={tam}>{tam}: <b>{n}</b></span>) : <span className="acn-fraco">—</span>}
              </div>
            ))}
          </div>
        </div>
      )}
      {(semTamanho > 0 || semSexo > 0) && (
        <div className="acn-pecas">
          {semTamanho > 0 && <span className="acn-ajuda atencao">{semTamanho} sem tamanho cadastrado</span>}
          {semSexo > 0 && <span className="acn-ajuda atencao">{semSexo} sem sexo informado (preencha na ficha do colaborador)</span>}
        </div>
      )}
      <div className="acn-rolagem">
        <table className="acn-tabela">
          <thead><tr><th>Nome</th><th>Cargo</th><th>Camiseta</th><th>Calça</th><th>Sapato</th></tr></thead>
          <tbody>
            {grupos.map(g => (
              <React.Fragment key={g.chave || 'sem-sexo'}>
                <tr className="acn-linha-total"><td colSpan={5}>{g.rotulo} ({g.pessoas.length})</td></tr>
                {g.pessoas.map((f) => (
                  <tr key={f.id}>
                    <td className="acn-forte">{f.nome}</td><td>{f.cargo || '—'}</td>
                    <td>{f.tamanho_camiseta || '—'}</td><td>{f.tamanho_calca || '—'}</td><td>{f.tamanho_sapato || '—'}</td>
                  </tr>
                ))}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function RelatoriosDeHoras({ funcionarios, lancamentos }: { funcionarios: Funcionario[]; lancamentos: Lancamento[] }) {
  const hoje = new Date();
  const [aba, setAba]           = useState<'individual'|'parcial'|'consolidado'>('individual');
  const [mes, setMes]           = useState(hoje.getMonth()+1);
  const [ano, setAno]           = useState(hoje.getFullYear());
  const [funcId, setFuncId]     = useState('');
  const [dtInicio, setDtInicio] = useState('');
  const [dtFim, setDtFim]       = useState('');

  const anos  = [2024,2025,2026,2027];

  // ── Filtros por aba ──────────────────────────────────────────────────────
  const lancsMenoAno = lancamentos.filter((l) => Number(l.mes)===mes && Number(l.ano)===ano);

  const lancsPeriodo = (inicio: string, fim: string) => {
    if (!inicio || !fim) return lancamentos;
    return lancamentos.filter((l) => l.data >= inicio && l.data <= fim);
  };

  // ── Preview em tela ──────────────────────────────────────────────────────
  const linhasIndividual = (() => {
    if (!funcId) return [];
    const f = funcionarios.find((f)=>f.id===funcId);
    if (!f) return [];
    const ls = lancsMenoAno.filter((l)=>l.funcionario_id===funcId || l.funcionario_id==funcId);
    return calcLinhas([f], ls);
  })();

  const linhasParcial = (() => {
    const ls = funcId
      ? lancsPeriodo(dtInicio,dtFim).filter((l)=>l.funcionario_id===funcId)
      : lancsPeriodo(dtInicio,dtFim);
    const funcs = funcId ? funcionarios.filter((f)=>f.id===funcId) : funcionarios;
    return calcLinhas(funcs, ls);
  })();

  const linhasConsolidado = calcLinhas(funcionarios, lancsMenoAno);

  // Etapa 12c3 (01/10/2026): só aparência. As abas viram o seletor em pílulas do sistema, os filtros usam os campos padrão e o "Imprimir" é o
  // botão principal da linha. As validações (funcionário / período) e o que cada impressão gera são os de antes.
  const selectMesAno = () => (
    <div className="acn-cab-filtros">
      <SelectMesAno mes={mes} ano={ano} setMes={setMes} setAno={setAno} anos={anos} />
    </div>
  );

  const selectFuncionario = (label='Funcionário') => (
    <select className="acn-input acn-select-mini" aria-label="Funcionário" value={funcId} onChange={e=>setFuncId(e.target.value)}>
      <option value="">{label}</option>
      {funcionarios.filter((f)=>f.ativo).map((f)=><option key={f.id} value={f.id}>{f.nome}</option>)}
    </select>
  );

  return (
    <>
      {/* Abas */}
      <div className="acn-rel-abas">
        <Chips ativo={aba} onChange={id=>setAba(id as typeof aba)} rotulo="Tipo de relatório" itens={[
          { id:'individual',  rotulo:'Individual',          icone:mdiAccountOutline },
          { id:'parcial',     rotulo:'Parcial por Período', icone:mdiCalendarRange },
          { id:'consolidado', rotulo:'Consolidado',         icone:mdiChartBoxOutline },
        ]} />
      </div>

      {/* ── INDIVIDUAL ── */}
      {aba === 'individual' && (
        <div>
          <div className="acn-rel-filtros">
            {selectFuncionario('Selecione o funcionário...')}
            {selectMesAno()}
            <Botao variante="primario" icone={mdiPrinterOutline}
              onClick={() => {
                if (!funcId) { alert('Selecione um funcionário!'); return; }
                const f = funcionarios.find((f)=>f.id===funcId);
                imprimirRelatorio(
                  `Fechamento Individual — ${f?.nome}`,
                  `${mesNome(mes)}/${ano}`,
                  linhasIndividual
                );
              }}>
              Imprimir
            </Botao>
          </div>
          <TabelaPreview linhas={linhasIndividual} />
        </div>
      )}

      {/* ── PARCIAL POR PERÍODO ── */}
      {aba === 'parcial' && (
        <div>
          <div className="acn-rel-filtros">
            {selectFuncionario('Todos os funcionários')}
            <div className="acn-cab-filtros">
              <span className="acn-fraco">De</span>
              <input type="date" className="acn-input acn-select-mini" aria-label="Data inicial" value={dtInicio} onChange={e=>setDtInicio(e.target.value)} />
              <span className="acn-fraco">até</span>
              <input type="date" className="acn-input acn-select-mini" aria-label="Data final" value={dtFim} onChange={e=>setDtFim(e.target.value)} />
            </div>
            <Botao variante="primario" icone={mdiPrinterOutline}
              onClick={() => {
                if (!dtInicio || !dtFim) { alert('Selecione o período!'); return; }
                const f = funcId ? funcionarios.find((f)=>f.id===funcId) : null;
                imprimirRelatorio(
                  `Fechamento Parcial${f?` — ${f.nome}`:''}`,
                  `${fmtDate(dtInicio)} a ${fmtDate(dtFim)}`,
                  linhasParcial
                );
              }}>
              Imprimir
            </Botao>
          </div>
          <TabelaPreview linhas={linhasParcial} />
        </div>
      )}

      {/* ── CONSOLIDADO ── */}
      {aba === 'consolidado' && (
        <div>
          <div className="acn-rel-filtros">
            {selectMesAno()}
            <Botao variante="primario" icone={mdiPrinterOutline}
              onClick={() => imprimirRelatorio(
                'Fechamento Consolidado — Todos os Funcionários',
                `${mesNome(mes)}/${ano}`,
                linhasConsolidado
              )}>
              Imprimir
            </Botao>
          </div>
          <TabelaPreview linhas={linhasConsolidado} />
        </div>
      )}
    </>
  );
}
