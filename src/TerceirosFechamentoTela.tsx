// A janela "Fechar o mês" de um prestador (24/12/2026): reúne os serviços realizados e ainda sem pedido, confere com o número e o total da nota e só então abre o pedido de
// pagamento de sempre, já preenchido. Quando a soma não bate, a diferença aparece em vermelho e o botão fica desligado ("corrigir antes", decisão do Matheus). Regras em TerceirosFechamento.ts.
import React, { useMemo, useState } from 'react';
import { mdiCashMultiple, mdiClose } from '@mdi/js';
import { Botao, Faixa } from './Interface';
import { CampoMoeda } from './CampoMoeda';
import { reaisDoServico, type ServicoDeTerceiro } from './TerceirosFluxo';
import { motivoQueNaoPedePagamento } from './TerceirosPagamento';
import { contaDoFechamento, erroDoFechamento, mesDoServico, mesesComPendencia, prestadoresDoMes, rotuloDoMes, servicosDoFechamento, textoDaDiferenca } from './TerceirosFechamento';
import type { PrestadorDeTerceiros, TipoDeServico } from './TerceirosModelo';
import type { UsuarioLogado } from './UsuarioLogado';

const diaBR = (d: string | null): string => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : '—');
/** O mês de partida: o último que já acabou e tem o que fechar; sem isso, o mais novo. */
const mesDePartida = (meses: string[], hoje: string): string => meses.find(m => m < hoje.slice(0, 7)) || meses[0] || '';

export function JanelaDoFechamento({ servicos, prestadores, tipos, currentUser, hoje, onClose, aoPedir }: {
  servicos: ServicoDeTerceiro[]; prestadores: PrestadorDeTerceiros[]; tipos: TipoDeServico[]; currentUser: UsuarioLogado; hoje: string; onClose: () => void;
  aoPedir: (servicos: ServicoDeTerceiro[], numeroDaNota: string, totalDaNota: number) => void;
}) {
  const meses = useMemo(() => mesesComPendencia(servicos), [servicos]);
  const [mesEscolhido, setMes] = useState('');
  const mes = meses.includes(mesEscolhido) ? mesEscolhido : mesDePartida(meses, hoje);
  const doMes = useMemo(() => (mes ? prestadoresDoMes(servicos, mes) : []), [servicos, mes]);
  const [prestadorEscolhido, setPrestador] = useState('');
  const prestador = doMes.some(p => p.id === prestadorEscolhido) ? prestadorEscolhido : doMes.length === 1 ? doMes[0].id : '';
  const listas = useMemo(() => (prestador ? servicosDoFechamento(servicos, prestador, mes) : { doMes: [], anteriores: [] }), [servicos, prestador, mes]);
  const [mudados, setMudados] = useState<Record<string, boolean>>({});   // o que a pessoa marcou ou desmarcou (os do mês vêm marcados)
  const marcado = (s: ServicoDeTerceiro) => mudados[s.id] ?? mesDoServico(s) === mes;
  const marcados = [...listas.doMes, ...listas.anteriores].filter(marcado);
  const [numero, setNumero] = useState('');
  const [total, setTotal] = useState<number | null>(null);
  const [totalTexto, setTotalTexto] = useState('');

  const nomeDe = (id: string) => prestadores.find(p => p.id === id)?.nome || 'Prestador removido';
  const tipoDe = (s: ServicoDeTerceiro) => tipos.find(t => t.id === s.tipo_id);
  const conta = contaDoFechamento(marcados, total);
  const impedimento = erroDoFechamento(marcados, numero, total) || (marcados.length ? motivoQueNaoPedePagamento(marcados, currentUser, tipoDe) || '' : '');

  const linha = (s: ServicoDeTerceiro) => (
    <tr key={s.id} data-servico={s.numero}>
      <td data-rotulo="Na nota"><input type="checkbox" className="acn-terc-marcar" checked={marcado(s)} aria-label={`${s.numero} está na nota`} onChange={e => setMudados(m => ({ ...m, [s.id]: e.target.checked }))} /></td>
      <td data-rotulo="Serviço"><strong>{s.numero}</strong><div className="acn-ajuda">{tipoDe(s)?.nome || ''}</div></td>
      <td data-rotulo="OP ou OS">{s.ligacao_rotulo ? `${String(s.ligacao_tipo || '').toUpperCase()} ${s.ligacao_rotulo}` : '—'}<div className="acn-ajuda">{s.descricao}</div></td>
      <td data-rotulo="Feito em">{diaBR(s.data_realizada)}</td>
      <td data-rotulo="Valor final">{reaisDoServico(s.valor_final)}</td>
    </tr>
  );

  return (
    <div className="modal-overlay">
      <div className="modal-box acn-modal-cadastro acn-terc-fech-box" role="dialog" aria-label="Fechar o mês de um prestador">
        <div className="acn-modal-cab"><span className="modal-title">Fechar o mês de um prestador</span><Botao pequeno variante="discreto" icone={mdiClose} aria-label="Fechar" onClick={onClose} /></div>
        <div className="acn-modal-corpo acn-form-cheio">
          {!meses.length && <Faixa tom="info">Não há serviço realizado, com valor e sem pedido de pagamento. Os de mais de 120 dias aparecem depois de "Mostrar todos" na Lista.</Faixa>}
          {!!meses.length && (
            <>
              <div className="acn-terc-fech-escolha">
                <label className="acn-terc-campo"><span className="acn-label">Mês</span>
                  <select className="acn-input" data-fech="mes" value={mes} onChange={e => { setMes(e.target.value); setMudados({}); }}>
                    {meses.map(m => <option key={m} value={m}>{rotuloDoMes(m)}</option>)}
                  </select>
                </label>
                <label className="acn-terc-campo"><span className="acn-label">Prestador</span>
                  <select className="acn-input" data-fech="prestador" value={prestador} onChange={e => { setPrestador(e.target.value); setMudados({}); }}>
                    <option value="">Escolha o prestador</option>
                    {doMes.map(p => <option key={p.id} value={p.id}>{nomeDe(p.id)} ({p.servicos} no mês · {reaisDoServico(p.centavos / 100)})</option>)}
                  </select>
                </label>
              </div>
              {prestador && (
                <>
                  <div className="acn-rolagem">
                    <table className="acn-tabela acn-terc-fech-tabela">
                      <thead><tr><th>Na nota</th><th>Serviço</th><th>OP ou OS</th><th>Feito em</th><th>Valor final</th></tr></thead>
                      <tbody>
                        {listas.doMes.map(linha)}
                        {!!listas.anteriores.length && <tr className="acn-terc-fech-sep"><td colSpan={5}>De meses anteriores, ainda sem pedido (marque se a nota os cobre)</td></tr>}
                        {listas.anteriores.map(linha)}
                      </tbody>
                    </table>
                  </div>
                  <div className="acn-terc-fech-escolha">
                    <label className="acn-terc-campo"><span className="acn-label">Número da nota</span>
                      <input className="acn-input" data-fech="numero" value={numero} onChange={e => setNumero(e.target.value)} />
                    </label>
                    <label className="acn-terc-campo"><span className="acn-label">Total da nota</span>
                      <CampoMoeda value={totalTexto} onChange={(t, n) => { setTotalTexto(t); setTotal(n); }} />
                    </label>
                  </div>
                  <dl className="acn-terc-fech-conta" data-fech="conta">
                    <div><dt>{marcados.length} serviço(s) marcado(s)</dt><dd>{reaisDoServico(conta.somaCentavos / 100)}</dd></div>
                    <div><dt>Total da nota</dt><dd>{conta.notaCentavos == null ? '—' : reaisDoServico(conta.notaCentavos / 100)}</dd></div>
                    <div className={conta.diferencaCentavos ? 'acn-terc-fech-ruim' : ''}><dt>Diferença</dt><dd>{conta.diferencaCentavos == null ? '—' : reaisDoServico(conta.diferencaCentavos / 100)}</dd></div>
                  </dl>
                  {!!conta.diferencaCentavos && <Faixa tom="erro">{textoDaDiferenca(conta.diferencaCentavos)}</Faixa>}
                  {impedimento && !conta.diferencaCentavos && <p className="acn-terc-dica">{impedimento}</p>}
                </>
              )}
            </>
          )}
        </div>
        <div className="acn-modal-rodape">
          <Botao onClick={onClose}>Fechar</Botao>
          <Botao variante="primario" icone={mdiCashMultiple} disabled={!prestador || !!impedimento} title={impedimento || 'Abre o pedido de pagamento com os serviços marcados e a nota'}
            onClick={() => aoPedir(marcados, numero.trim(), total as number)}>Pedir pagamento da nota</Botao>
        </div>
      </div>
    </div>
  );
}
