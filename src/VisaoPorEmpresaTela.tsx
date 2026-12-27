// Financeiro › Por empresa (25/12/2026, decisões do Matheus Spinelli): faturamento e gastos da ACN e da DETECH, mês a mês. Só mostra; nada é gravado.
// 26/12/2026 (visual novo, etapa 20): continua uma página com a tabela, porque comparar os meses e as empresas lado a lado é a função dela.
import React, { useCallback, useEffect, useState } from 'react';
import { mdiChevronDown, mdiChevronUp, mdiDownload, mdiRefresh } from '@mdi/js';
import Icone from './Icone';
import { Botao, Faixa, Selo } from './Interface';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { OPCOES_DO_FILTRO_DE_EMPRESA, TODAS_AS_EMPRESAS, filtroDeEmpresaValido, type FiltroDeEmpresa } from './Empresas';
import { podeVerContasAPagar } from './utils/permissoes';
import { lerVisaoPorEmpresa, type VisaoLida } from './VisaoPorEmpresaDados';
import { PRIMEIRO_MES_COMPLETO, ROTULO_DA_ORIGEM, nomeDoMes, temSemEmpresa, totalDaCelula, type Celula, type MesDaVisao, type Tipo } from './VisaoPorEmpresa';
import type { UsuarioLogado } from './UsuarioLogado';
import { AbaFis, VisoesFis } from './FiscalPecasVn';
import './contasapagar.css';
import './visual-novo-financeiro.css';
import './visaoporempresa.css';

const reais = (centavos: number) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const ou = (centavos: number) => (centavos ? reais(centavos) : '—');
type Coluna = { chave: keyof Celula | 'total'; rotulo: string };

export default function VisaoPorEmpresaTela({ currentUser }: { currentUser?: UsuarioLogado | null }) {
  const pode = podeVerContasAPagar(currentUser || {});
  const [lida, setLida] = useState<VisaoLida | null>(null);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [aberto, setAberto] = useState<Record<string, boolean>>({});
  const [empresaTxt, setEmpresa] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'por_empresa', chave: 'empresa', padrao: TODAS_AS_EMPRESAS, validar: v => filtroDeEmpresaValido(v) });
  const empresa = empresaTxt as FiltroDeEmpresa;

  const carregar = useCallback(async () => {
    setCarregando(true);
    const r = await lerVisaoPorEmpresa();
    setCarregando(false);
    if (!r.lida) { setErro(r.erro || 'não foi possível montar a visão'); return; }
    setErro(''); setLida(r.lida);
  }, []);
  useEffect(() => { if (pode) carregar(); }, [pode, carregar]);

  if (!pode) return <Faixa tom="erro">Você não tem acesso a estes números. Eles são de quem vê as contas a pagar: a aba Financeiro com "Ver valores".</Faixa>;

  const visao = lida?.visao;
  const todas = empresa === TODAS_AS_EMPRESAS;
  const colunas = (tipo: Tipo): Coluna[] => (!todas ? [{ chave: empresa as keyof Celula, rotulo: tipo === 'faturamento' ? 'Faturamento' : 'Gastos' }] : [
    { chave: 'ACN', rotulo: 'ACN' }, { chave: 'DETECH', rotulo: 'DETECH' },
    ...(visao && temSemEmpresa(visao, tipo) ? [{ chave: 'sem' as const, rotulo: 'Sem empresa' }] : []),
    { chave: 'total', rotulo: 'Total' },
  ]);
  const fat = colunas('faturamento'), gas = colunas('gasto');
  const valorDa = (c: Celula, col: Coluna) => (col.chave === 'total' ? totalDaCelula(c, TODAS_AS_EMPRESAS) : c[col.chave]);
  const meses = visao?.meses ?? [];
  const atual = meses[0];
  const semLeitura = !lida;

  const exportar = async () => {
    if (!visao) return;
    const { baixarPlanilha } = await import('./ExportarPlanilha');
    const linha = (m: MesDaVisao, rotulo: string, fc: Celula | null, gc: Celula | null) => [rotulo, m.parcial ? 'sim' : '',
      ...fat.map(c => (fc ? valorDa(fc, c) / 100 : '')), ...gas.map(c => (gc ? valorDa(gc, c) / 100 : ''))];
    await baixarPlanilha(`Por_empresa_${new Date().toLocaleDateString('pt-BR').replace(/\//g, '-')}`, [{
      nome: 'Por empresa',
      colunas: [{ rotulo: 'Mês', largura: 40 }, { rotulo: 'Gastos incompletos', largura: 16 },
        ...fat.map(c => ({ rotulo: `Faturamento${todas ? ` ${c.rotulo}` : ''}`, formato: 'moeda' as const, largura: 18 })),
        ...gas.map(c => ({ rotulo: `Gastos${todas ? ` ${c.rotulo}` : ''}`, formato: 'moeda' as const, largura: 18 }))],
      linhas: visao.meses.flatMap(m => [linha(m, nomeDoMes(m.mes), m.fat, m.gas),
        ...m.origens.map(o => linha(m, `   ${ROTULO_DA_ORIGEM[o.origem]}`, o.tipo === 'faturamento' ? o.celula : null, o.tipo === 'gasto' ? o.celula : null))]),
    }]);
  };

  return (
    <div className="acn-vpe acn-cap-aba" data-visao-por-empresa="1">
      <AbaFis embutida visoes={(
        <div className="acn-cap-visoes">
          <VisoesFis rotulo="Empresa" ativo={empresa} onChange={v => setEmpresa(v)} itens={OPCOES_DO_FILTRO_DE_EMPRESA.map(o => ({ id: o.id, rotulo: o.rotulo }))} />
          <div className="acn-cap-acoes acn-crc-acoes">
            <Botao pequeno icone={mdiRefresh} onClick={carregar} disabled={carregando}>{carregando ? 'Lendo…' : 'Atualizar'}</Botao>
            <Botao pequeno icone={mdiDownload} onClick={exportar} disabled={semLeitura || !meses.length}>Baixar planilha</Botao>
          </div>
        </div>
      )} faixas={<>
        {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível montar a visão ({erro}).{lida ? ' O que está abaixo é da última leitura que funcionou.' : ''}</Faixa>}
      {!!visao && (visao.entre.faturamento > 0 || visao.entre.gasto > 0) && <Faixa tom="atencao">Fora da soma, por ser entre a ACN e a DETECH: faturamento {reais(visao.entre.faturamento)} e gastos {reais(visao.entre.gasto)}.</Faixa>}
      {!!visao && visao.semData > 0 && <Faixa tom="atencao">{visao.semData} lançamento(s) sem data ficaram de fora.</Faixa>}
      </>}>
      <div className="acn-cap acn-vpe-corpo">
      <div className="acn-ajuda">Faturamento e gastos de cada CNPJ, mês a mês, <strong>lado a lado</strong>. O faturamento conta no dia da nota (o aluguel de rádios, sem nota, no mês em que o rádio esteve alugado); o gasto, no mês da nota ou no mês de referência da conta. <strong>Salários não estão no sistema</strong>, e antes de {nomeDoMes(PRIMEIRO_MES_COMPLETO)} os gastos estão incompletos, por isso não há conta de "sobra".</div>
      <div className="acn-kpis">
        {([
          ['faturado', `Faturado em ${atual ? nomeDoMes(atual.mes) : 'o mês'}`, atual ? atual.fat : null],
          ['gasto', `Gastos de ${atual ? nomeDoMes(atual.mes) : 'o mês'}`, atual ? atual.gas : null],
          ['aberto', 'A pagar em aberto hoje', lida ? lida.aberto : null],
        ] as const).map(([chave, rotulo, c]) => (
          <div key={chave} className="acn-kpi" data-kpi-vpe={chave}>
            <span className="rot"><i data-acn-familia="neutro" />{rotulo}</span>
            <span className="val acn-num">{c ? reais(totalDaCelula(c, empresa)) : '—'}</span>
            {c && todas && <span className="acn-fraco">ACN {reais(c.ACN)} · DETECH {reais(c.DETECH)}{c.sem ? ` · sem empresa ${reais(c.sem)}` : ''}</span>}
          </div>
        ))}
      </div>

      <div className="acn-rolagem">
        <table className="acn-tabela acn-densa acn-tab-livre acn-vpe-tabela">
          <thead>
            <tr><th rowSpan={2}>Mês</th><th colSpan={fat.length} className="acn-centro acn-vpe-grupo">Faturamento</th><th colSpan={gas.length} className="acn-centro acn-vpe-grupo">Gastos</th></tr>
            <tr>{fat.map(c => <th key={'f' + c.chave} className="acn-dir acn-vpe-sub">{todas ? c.rotulo : ''}</th>)}{gas.map(c => <th key={'g' + c.chave} className="acn-dir acn-vpe-sub">{todas ? c.rotulo : ''}</th>)}</tr>
          </thead>
          <tbody>
            {meses.map(m => (
              <React.Fragment key={m.mes}>
                <tr data-mes-vpe={m.mes}>
                  <td className="acn-vpe-mes">
                    <button type="button" className="acn-vpe-abrir" aria-expanded={!!aberto[m.mes]} onClick={() => setAberto(a => ({ ...a, [m.mes]: !a[m.mes] }))} disabled={!m.origens.length}>
                      <Icone path={aberto[m.mes] ? mdiChevronUp : mdiChevronDown} size={16} />
                      <strong>{nomeDoMes(m.mes)}</strong>
                    </button>
                    {m.parcial && <Selo familia="atencao" ponto={false}>gastos incompletos</Selo>}
                  </td>
                  {fat.map(c => <td key={'f' + c.chave} className={`acn-dir acn-num${c.chave === 'total' ? ' acn-forte' : ''}`}>{ou(valorDa(m.fat, c))}</td>)}
                  {gas.map(c => <td key={'g' + c.chave} className={`acn-dir acn-num${c.chave === 'total' ? ' acn-forte' : ''}`}>{ou(valorDa(m.gas, c))}</td>)}
                </tr>
                {aberto[m.mes] && m.origens.filter(o => todas || o.celula[empresa as keyof Celula]).map(o => (
                  <tr key={o.tipo + o.origem} className="acn-vpe-origem" data-origem-vpe={o.origem}>
                    <td>{ROTULO_DA_ORIGEM[o.origem]}</td>
                    {fat.map(c => <td key={'f' + c.chave} className="acn-dir acn-num">{o.tipo === 'faturamento' ? ou(valorDa(o.celula, c)) : ''}</td>)}
                    {gas.map(c => <td key={'g' + c.chave} className="acn-dir acn-num">{o.tipo === 'gasto' ? ou(valorDa(o.celula, c)) : ''}</td>)}
                  </tr>
                ))}
              </React.Fragment>
            ))}
            {!meses.length && <tr><td colSpan={1 + fat.length + gas.length} className="acn-centro acn-fraco">{carregando ? 'Lendo o faturamento, as contas e as despesas…' : semLeitura ? 'Nada foi montado.' : 'Sem lançamentos.'}</td></tr>}
          </tbody>
        </table>
      </div>
      {!!visao && visao.futuros > 0 && <div className="acn-fraco">{visao.futuros} conta(s) de meses que ainda não chegaram não aparecem.</div>}
      </div>
      </AbaFis>
    </div>
  );
}
