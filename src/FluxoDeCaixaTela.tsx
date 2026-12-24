// A aba "Fluxo de caixa" do Financeiro (R4, 24/12/2026; plano local MODULO_FISCAL/PLANO_FLUXO_DE_CAIXA.md; decisões do Matheus Spinelli no mesmo dia).
// Junta o que já se espera pagar e receber e mostra, por semana ou por dia, o que entra, o que sai e o saldo. A pagar vencida sai hoje; a receber vencida fica à parte, em vermelho.
// Saldo de partida: o do último extrato ou o informado à mão, o mais novo. Sem o saldo de TODAS as contas, a tela não afirma que o saldo fica negativo.
// Só o Financeiro com "Ver valores" e o Admin veem (o banco confere de novo). Regras em FluxoDeCaixa.ts, leitura e gravação em FluxoDeCaixaDados.ts.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { mdiRefresh, mdiDownload, mdiBankOutline } from '@mdi/js';
import { Botao, Chips, Faixa, Selo, hojeISO } from './Interface';
import { CampoMoeda } from './CampoMoeda';
import { Janela } from './JanelaDoReceber';
import { baixarPlanilha, type FolhaPlanilha } from './ExportarPlanilha';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { OPCOES_DO_FILTRO_DE_EMPRESA, filtroDeEmpresaValido, rotuloDaEmpresa, TODAS_AS_EMPRESAS, type FiltroDeEmpresa } from './Empresas';
import { dataBR, formatarReais } from './ContasAPagar';
import {
  ROTULO_DA_ORIGEM, filtrar, levantar, periodos, primeiroDiaNegativo, saldoDePartida, saldoVelho, somarDias, type ContaDoFluxo, type Movimento, type Periodo,
} from './FluxoDeCaixa';
import { informarSaldo, lerFluxoDoBanco, type LeituraDoFluxo } from './FluxoDeCaixaDados';
import type { UsuarioLogado } from './UsuarioLogado';
import './fiscal.css';
import './contasapagar.css';

const HORIZONTES = ['30', '60', '90'];
const AGRUPAR = ['semana', 'dia'];
const PEDIDOS = ['com', 'sem'];
const diaMes = (d: string) => dataBR(d).slice(0, 5);
const soma = (ms: Movimento[]) => ms.reduce((s, m) => s + m.centavos, 0);

function Numero({ rotulo, valor, detalhe, alerta }: { rotulo: string; valor: string; detalhe: string; alerta?: boolean }) {
  return (
    <div className={'acn-kpi' + (alerta ? ' acn-cap-alerta' : '')} data-numero={rotulo}>
      <span className="lbl">{rotulo}</span><strong className={'val' + (alerta ? ' acn-txt-erro' : '')}>{valor}</strong><span className="acn-fraco">{detalhe}</span>
    </div>
  );
}

function Lista({ movimentos }: { movimentos: Movimento[] }) {
  return (
    <div className="acn-rolagem"><table className="acn-tabela acn-densa">
      <thead><tr><th>Dia</th><th>Origem</th><th>Quem</th><th>O quê</th><th>Empresa</th><th className="acn-dir">Valor</th></tr></thead>
      <tbody>{movimentos.map(m => (
        <tr key={m.chave} data-movimento={m.chave}>
          <td className="acn-nowrap">{m.dia ? dataBR(m.dia) : '—'}{m.vencida ? <div className="acn-txt-erro">venceu {diaMes(m.vencimento)}</div> : null}</td>
          <td>{ROTULO_DA_ORIGEM[m.origem]}{m.aConfirmar ? <div><Selo familia="atencao" ponto={false}>a confirmar</Selo></div> : null}</td>
          <td className="acn-fpro-desc">{m.quem}</td>
          <td className="acn-fpro-desc">{m.descricao}</td>
          <td>{m.empresa ? rotuloDaEmpresa(m.empresa) : <span className="acn-txt-erro">sem empresa</span>}</td>
          <td className="acn-dir acn-num acn-nowrap">{m.sentido === 'sai' ? '− ' : '+ '}{formatarReais(m.centavos)}</td>
        </tr>
      ))}</tbody>
    </table></div>
  );
}

function JanelaDoSaldo({ conta, hoje, currentUser, onClose, onGravou }: { conta: ContaDoFluxo; hoje: string; currentUser: UsuarioLogado; onClose: () => void; onGravou: () => void }) {
  const [dia, setDia] = useState(hoje);
  const [valor, setValor] = useState('');
  const [negativo, setNegativo] = useState(false);
  const [observacao, setObservacao] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const gravar = async () => {
    if (ocupado) return;
    const n = Number(valor);
    if (valor === '' || !Number.isFinite(n)) { setErro('Informe o saldo.'); return; }
    if (!dia || dia > hoje) { setErro('Informe o dia do saldo (hoje ou antes).'); return; }
    setOcupado(true); setErro('');
    const r = await informarSaldo({ conta, dia, saldo: negativo ? -n : n, observacao }, currentUser);
    setOcupado(false);
    if (r.erro) { setErro(`Não foi possível gravar o saldo: ${r.erro}`); return; }
    onGravou();
  };
  return (
    <Janela titulo={`Informar saldo — ${conta.apelido} (${rotuloDaEmpresa(conta.empresa)})`} onClose={onClose}
      rodape={<><Botao onClick={onClose}>Cancelar</Botao><Botao variante="primario" onClick={gravar} disabled={ocupado}>{ocupado ? 'Gravando…' : 'Salvar o saldo'}</Botao></>}>
      <div className="acn-ajuda">O saldo no <strong>fim do dia</strong> escolhido, como o banco mostra. Um saldo errado se corrige informando outro.</div>
      {erro && <Faixa tom="erro">{erro}</Faixa>}
      <div className="acn-fcad-grade">
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="fdc-dia">Dia</label><input id="fdc-dia" type="date" className="acn-input" max={hoje} value={dia} onChange={e => setDia(e.target.value)} /></div>
        <div className="acn-fcad-campo"><label className="acn-label" htmlFor="fdc-valor">Saldo (R$)</label><CampoMoeda id="fdc-valor" className="acn-input" value={valor} onChange={v => { setErro(''); setValor(v); }} /></div>
      </div>
      <label className="acn-check"><input type="checkbox" checked={negativo} onChange={e => setNegativo(e.target.checked)} /><span>A conta está no vermelho (saldo negativo)</span></label>
      <div className="acn-fcad-campo"><label className="acn-label" htmlFor="fdc-obs">Observação (opcional)</label><input id="fdc-obs" className="acn-input" value={observacao} onChange={e => setObservacao(e.target.value)} /></div>
    </Janela>
  );
}

export default function FluxoDeCaixaTela({ currentUser }: { currentUser: UsuarioLogado }) {
  const [empresaTxt, setEmpresa] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'fluxo_de_caixa', chave: 'empresa', padrao: TODAS_AS_EMPRESAS, validar: v => filtroDeEmpresaValido(v) });
  const [horizonte, setHorizonte] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'fluxo_de_caixa', chave: 'dias', padrao: '30', validar: v => HORIZONTES.includes(v) });
  const [agrupar, setAgrupar] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'fluxo_de_caixa', chave: 'por', padrao: 'semana', validar: v => AGRUPAR.includes(v) });
  const [pedidos, setPedidos] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'fluxo_de_caixa', chave: 'pedidos', padrao: 'com', validar: v => PEDIDOS.includes(v) });
  const empresa = empresaTxt as FiltroDeEmpresa;
  const [lida, setLida] = useState<LeituraDoFluxo | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [abertos, setAbertos] = useState<Set<string>>(new Set());
  const [informar, setInformar] = useState<ContaDoFluxo | null>(null);
  const hoje = hojeISO();
  const ate = somarDias(hoje, Number(horizonte));

  const carregar = useCallback(async () => { setCarregando(true); setLida(await lerFluxoDoBanco()); setCarregando(false); }, []);
  useEffect(() => { void carregar(); }, [carregar]);

  const tudo = useMemo(() => (lida ? levantar(lida.fontes, hoje, ate) : null), [lida, hoje, ate]);
  const visto = useMemo(() => (tudo ? filtrar(tudo, empresa, pedidos === 'com') : null), [tudo, empresa, pedidos]);
  const partida = useMemo(() => (lida ? saldoDePartida(lida.contas, empresa, lida.extratos, lida.informados) : null), [lida, empresa]);

  if (!lida || !visto || !partida) return <div className="acn-cap"><div className="acn-ajuda">Lendo as contas…</div></div>;

  const saldoInicial = lida.semSaldo ? null : partida.centavos;
  const linhas = periodos(visto.movimentos, hoje, ate, agrupar === 'dia' ? 'dia' : 'semana', saldoInicial);
  // só se afirma que fica negativo com tudo lido e o saldo de todas as contas
  const confiavel = !lida.falhas.length && partida.completo;
  const negativo = confiavel ? primeiroDiaNegativo(visto.movimentos, hoje, ate, saldoInicial) : null;
  const entra = soma(visto.movimentos.filter(m => m.sentido === 'entra'));
  const sai = soma(visto.movimentos.filter(m => m.sentido === 'sai'));
  const semSaldo = partida.linhas.filter(l => !l.saldo).map(l => l.conta.apelido);
  const velhos = partida.linhas.filter(l => l.saldo && saldoVelho(l.saldo.dia, hoje));
  const abrir = (k: string) => setAbertos(a => { const n = new Set(a); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const nomeDoPeriodo = (p: Periodo) => (p.de === p.ate ? (p.de === hoje ? `Hoje, ${diaMes(p.de)}` : diaMes(p.de)) : `${diaMes(p.de)} a ${diaMes(p.ate)}`);
  const valorDoSaldo = (c: number | null) => (c == null ? '—' : formatarReais(c));

  const exportar = () => baixarPlanilha('Fluxo_de_caixa', [
    { nome: 'Lançamentos', colunas: [{ rotulo: 'Dia', largura: 12 }, { rotulo: 'Origem', largura: 22 }, { rotulo: 'Quem', largura: 34 }, { rotulo: 'O quê', largura: 34 }, { rotulo: 'Empresa' }, { rotulo: 'Entra', formato: 'moeda' }, { rotulo: 'Sai', formato: 'moeda' }],
      linhas: [...visto.movimentos, ...visto.vencidasAReceber, ...visto.semData].map(m => [m.dia ? dataBR(m.dia) : 'sem data', ROTULO_DA_ORIGEM[m.origem] + (m.vencida && m.sentido === 'entra' ? ' (vencida, fora do saldo)' : ''), m.quem, m.descricao, m.empresa ? rotuloDaEmpresa(m.empresa) : '',
        m.sentido === 'entra' ? m.centavos / 100 : '', m.sentido === 'sai' ? m.centavos / 100 : '']) },
  ] as FolhaPlanilha[]);

  return (
    <div className="acn-cap" data-fluxo-de-caixa="1">
      <div className="acn-fcad-barra acn-cap-topo">
        <Botao pequeno icone={mdiRefresh} onClick={carregar} disabled={carregando}>Atualizar</Botao>
        <div className="acn-cap-acoes"><Botao pequeno icone={mdiDownload} onClick={exportar} disabled={carregando}>Baixar planilha</Botao></div>
      </div>
      <details className="acn-cap-como">
        <summary>Como funciona</summary>
        <div className="acn-ajuda">Junta as <strong>contas a pagar</strong>, as <strong>contas a receber</strong>, as <strong>faturas de cartão abertas</strong>, as <strong>contas fixas</strong> dos próximos meses e os <strong>pedidos de compra sem nota</strong>. A conta a pagar vencida sai <strong>hoje</strong>; a conta a receber vencida fica à parte e <strong>não soma</strong>; a antecipada já está no saldo do banco. O saldo de partida é o do último extrato ou o informado à mão, o mais novo.</div>
      </details>

      {lida.falhas.length > 0 && <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível ler {lida.falhas.join(', ')}. O fluxo abaixo está incompleto.</Faixa>}
      {negativo && <Faixa tom="erro">O saldo fica negativo em <strong>{dataBR(negativo.dia)}</strong> ({formatarReais(negativo.centavos)}).</Faixa>}
      {visto.vencidasAReceber.length > 0 && <Faixa tom="erro" acao={<Botao pequeno onClick={() => abrir('vencidas')}>{abertos.has('vencidas') ? 'Esconder' : 'Ver quais'}</Botao>}>{formatarReais(soma(visto.vencidasAReceber))} a receber já venceu ({visto.vencidasAReceber.length} conta(s)) e <strong>não está somado</strong> no fluxo.</Faixa>}
      {abertos.has('vencidas') && visto.vencidasAReceber.length > 0 && <Lista movimentos={visto.vencidasAReceber} />}
      {!lida.semSaldo && !partida.linhas.length && <Faixa tom="erro">Nenhuma conta bancária cadastrada{empresa === TODAS_AS_EMPRESAS ? '' : ` para ${rotuloDaEmpresa(empresa)}`}: sem ela não há saldo. Cadastre em Conciliação bancária › Contas bancárias.</Faixa>}
      {!lida.semSaldo && semSaldo.length > 0 && <Faixa tom="erro">Sem saldo: {semSaldo.join(', ')}. Informe o saldo abaixo; até lá o fluxo não diz se o dinheiro vai faltar.</Faixa>}
      {velhos.length > 0 && <Faixa tom="atencao">Saldo antigo: {velhos.map(l => `${l.conta.apelido} (${dataBR(l.saldo!.dia)})`).join(', ')}. O que foi pago ou recebido depois desse dia não está descontado.</Faixa>}
      {(visto.semData.length > 0 || visto.semValor > 0) && <Faixa tom="atencao" acao={visto.semData.length ? <Botao pequeno onClick={() => abrir('semdata')}>{abertos.has('semdata') ? 'Esconder' : 'Ver quais'}</Botao> : undefined}>
        {visto.semData.length > 0 ? `${visto.semData.length} lançamento(s) sem data ficam fora do fluxo. ` : ''}{visto.semValor > 0 ? `${visto.semValor} sem valor não foram somados.` : ''}
      </Faixa>}
      {abertos.has('semdata') && visto.semData.length > 0 && <Lista movimentos={visto.semData} />}

      <div className="acn-fcad-barra acn-cap-filtros">
        <Chips rotulo="Período" ativo={horizonte} onChange={setHorizonte} itens={HORIZONTES.map(d => ({ id: d, rotulo: `${d} dias` }))} />
        <Chips rotulo="Agrupar" ativo={agrupar} onChange={setAgrupar} itens={[{ id: 'semana', rotulo: 'Por semana' }, { id: 'dia', rotulo: 'Por dia' }]} />
        <Chips rotulo="Pedidos sem nota" ativo={pedidos} onChange={setPedidos} itens={[{ id: 'com', rotulo: 'Com pedidos' }, { id: 'sem', rotulo: 'Sem pedidos' }]} />
        <select className="acn-input" aria-label="Empresa" value={empresa} onChange={e => setEmpresa(e.target.value)}>
          {OPCOES_DO_FILTRO_DE_EMPRESA.map(o => <option key={o.id} value={o.id}>{o.id === TODAS_AS_EMPRESAS ? 'Todas as empresas' : o.rotulo}</option>)}
        </select>
      </div>

      <div className="acn-cap-numeros">
        <Numero rotulo="Saldo de partida" valor={valorDoSaldo(saldoInicial)} detalhe={!partida.completo || lida.semSaldo ? 'incompleto' : `${partida.linhas.length} conta(s)`} alerta={saldoInicial != null && saldoInicial < 0} />
        <Numero rotulo="Entra" valor={formatarReais(entra)} detalhe={`até ${dataBR(ate)}`} />
        <Numero rotulo="Sai" valor={formatarReais(sai)} detalhe={`até ${dataBR(ate)}`} />
        <Numero rotulo="Saldo no fim" valor={valorDoSaldo(saldoInicial == null ? null : saldoInicial + entra - sai)} detalhe={confiavel ? 'previsto' : 'incompleto'} alerta={confiavel && saldoInicial != null && saldoInicial + entra - sai < 0} />
      </div>
      {empresa === TODAS_AS_EMPRESAS && visto.entreEmpresas > 0 && <div className="acn-fraco">{visto.entreEmpresas} lançamento(s) entre ACN e DETECH ficam fora do somado.</div>}

      <div className="acn-rolagem">
        <table className="acn-tabela acn-densa">
          <thead><tr><th>{agrupar === 'dia' ? 'Dia' : 'Semana'}</th><th className="acn-dir">Entra</th><th className="acn-dir">Sai</th><th className="acn-dir">Saldo</th><th>Ações</th></tr></thead>
          <tbody>{linhas.map(p => (
            <React.Fragment key={p.de}>
              <tr data-periodo={p.de} className={confiavel && p.saldo != null && p.saldo < 0 ? 'acn-cap-vencido' : undefined}>
                <td className="acn-nowrap"><strong>{nomeDoPeriodo(p)}</strong></td>
                <td className="acn-dir acn-num acn-nowrap">{p.entra ? formatarReais(p.entra) : '—'}</td>
                <td className="acn-dir acn-num acn-nowrap">{p.sai ? formatarReais(p.sai) : '—'}</td>
                <td className={'acn-dir acn-num acn-nowrap' + (p.saldo != null && p.saldo < 0 ? ' acn-txt-erro' : '')}>{valorDoSaldo(p.saldo)}</td>
                <td>{p.movimentos.length ? <Botao pequeno onClick={() => abrir(p.de)} aria-expanded={abertos.has(p.de)}>{abertos.has(p.de) ? 'Esconder' : `Ver ${p.movimentos.length}`}</Botao> : null}</td>
              </tr>
              {abertos.has(p.de) && p.movimentos.length > 0 && <tr className="acn-linha-inteira"><td colSpan={5}><Lista movimentos={p.movimentos} /></td></tr>}
            </React.Fragment>
          ))}</tbody>
        </table>
      </div>

      {partida.linhas.length > 0 && (
        <div className="acn-quadro">
          <div className="acn-quadro-titulo">Saldo das contas</div>
          <div className="acn-rolagem"><table className="acn-tabela acn-densa">
            <thead><tr><th>Conta</th><th>Empresa</th><th>Saldo de</th><th className="acn-dir">Saldo</th><th>Ações</th></tr></thead>
            <tbody>{partida.linhas.map(({ conta, saldo }) => (
              <tr key={conta.id} data-conta-do-banco={conta.apelido}>
                <td><strong>{conta.apelido}</strong></td><td>{rotuloDaEmpresa(conta.empresa)}</td>
                <td>{saldo ? <>{dataBR(saldo.dia)}<div className="acn-fraco">{saldo.fonte === 'extrato' ? 'do extrato' : `informado${saldo.por ? ' por ' + saldo.por : ''}`}</div></> : <span className="acn-txt-erro">sem saldo</span>}</td>
                <td className={'acn-dir acn-num acn-nowrap' + (saldo && saldo.centavos < 0 ? ' acn-txt-erro' : '')}>{saldo ? formatarReais(saldo.centavos) : '—'}</td>
                <td><Botao pequeno icone={mdiBankOutline} onClick={() => setInformar(conta)} disabled={lida.semSaldo}>Informar saldo</Botao></td>
              </tr>
            ))}</tbody>
          </table></div>
        </div>
      )}
      {informar && <JanelaDoSaldo conta={informar} hoje={hoje} currentUser={currentUser} onClose={() => setInformar(null)} onGravou={() => { setInformar(null); void carregar(); }} />}
    </div>
  );
}
