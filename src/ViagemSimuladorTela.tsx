// ─────────────────────────────────────────────────────────────────────────────
// VIAGENS — a tela do Simulador de orçamento (pedido do usuário em 09/12/2026). As regras estão em ViagemSimulador.ts e a conta é a de ViagemCalculo.ts.
// Nada é gravado: a simulação vive só no estado da tela. Só os últimos valores digitados (combustível, consumo, diária…) ficam no navegador, para a próxima simulação já partir deles.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useMemo } from 'react';
import { Botao, Faixa } from './Interface';
import { confirmar, mostrarAviso } from './Feedback';
import Icone from './Icone';
import { calcularRota, nomeCurto } from './ViagemRota';
import { calcularViagem, fmtKm, fmtHoras, fmtReais } from './ViagemCalculo';
import { CampoNumero } from './ViagemCampos';
import { BuscaDeEndereco, ColarEnderecos, ListaDeLinhas, abrirImpressao } from './ViagemEntradas';
import { lerFrota, placaParaMostrar } from './ViagemProvisionamento';
import { permissoesDaViagem } from './ViagemFluxo';
import {
  CHAVE_DOS_VALORES_LEMBRADOS, lerValoresLembrados, valoresParaLembrar, simulacaoVazia, faltaParaSimular, rotaDesatualizada, comRotaCalculada, dadosParaCriarViagem, textoDaSimulacao, TITULO_DA_IMPRESSAO,
} from './ViagemSimulador';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';
import { mdiClose, mdiArrowUp, mdiArrowDown, mdiRefresh, mdiContentCopy, mdiPrinterOutline, mdiMapMarker, mdiPlus, mdiEraser } from '@mdi/js';

const lerLembrados = () => { try { return lerValoresLembrados(localStorage.getItem(CHAVE_DOS_VALORES_LEMBRADOS)); } catch { return {}; } };

export default function SimuladorDeViagem({ currentUser, aoCriarViagem }: { currentUser: UsuarioLogado; aoCriarViagem?: (dados: Livre) => unknown }) {
  const [v, setV] = useState<Livre>(() => simulacaoVazia(lerLembrados()));
  const [calculando, setCalculando] = useState(false);
  const [erroRota, setErroRota] = useState('');
  const [frota, setFrota] = useState<Livre[]>([]);
  const [erroFrota, setErroFrota] = useState('');
  const [veiculoId, setVeiculoId] = useState('');
  const mexeu = React.useRef(false);   // só guarda os valores lembrados depois de a pessoa mexer (abrir a tela não regrava o que já estava guardado)
  useEffect(() => { lerFrota().then(r => { setFrota(r.lista.filter(x => x.ativo)); setErroFrota(r.erro); }); }, []);
  useEffect(() => {
    if (!mexeu.current) return;
    try { localStorage.setItem(CHAVE_DOS_VALORES_LEMBRADOS, valoresParaLembrar(v.custos)); } catch { /* sem armazenamento: a simulação segue, só não lembra */ }
  }, [v.custos]);

  const set = (campo: string, valor: unknown) => { mexeu.current = true; setV((x) => ({ ...x, [campo]: valor })); };
  const setCusto = (campo: string, valor: unknown) => { mexeu.current = true; setV((x) => ({ ...x, custos: { ...x.custos, [campo]: valor } })); };
  const r = useMemo(() => calcularViagem(v), [v]);
  const falta = faltaParaSimular(v);
  const velha = rotaDesatualizada(v);
  const c = v.custos;
  const carro = frota.find(x => x.id === veiculoId);
  const veiculoTexto = carro ? [carro.apelido, carro.modelo, placaParaMostrar(carro.placa)].filter(Boolean).join(' · ') : '';

  const mover = (i: number, d: number) => setV((x: Livre) => {
    const l = [...x.paradas]; const j = i + d;
    if (j < 0 || j >= l.length) return x;
    [l[i], l[j]] = [l[j], l[i]];
    return { ...x, paradas: l };
  });
  const mudarParada = (id: string, campo: string, valor: unknown) => set('paradas', v.paradas.map((p: Livre) => (p.id === id ? { ...p, [campo]: valor } : p)));

  const calcular = async () => {
    setErroRota(''); setCalculando(true);
    try {
      const rota = await calcularRota({ origem: v.origem, paradas: v.paradas, idaEVolta: v.ida_e_volta, otimizar: v.otimizar_ordem });
      mexeu.current = true;
      setV((x: Livre) => comRotaCalculada(x, rota));
    } catch (e: any) { // any-ok: erro qualquer, só se lê a mensagem
      setErroRota('Não foi possível calcular a rota: ' + (e?.message || e)); }
    finally { setCalculando(false); }
  };

  const copiar = async () => {
    try { await navigator.clipboard.writeText(textoDaSimulacao(v, r, veiculoTexto)); mostrarAviso('Simulação copiada. É só colar na mensagem ou no e-mail.', 'ok'); }
    catch { mostrarAviso('Não foi possível copiar automaticamente. Use "Imprimir" ou selecione o texto na tela.', 'atencao'); }
  };
  const limpar = async () => {
    const alterada = v.origem || v.paradas.length || v.titulo || (c.pedagios || []).length || (c.outros || []).length;
    if (alterada && !await confirmar('Limpar a simulação? O ponto de saída, as paradas e os custos digitados nesta tela saem (os valores de partida lembrados ficam).')) return;
    setV(simulacaoVazia(lerLembrados())); setErroRota(''); setVeiculoId('');
  };
  const criar = () => {
    if (!aoCriarViagem) return;
    aoCriarViagem(dadosParaCriarViagem(v));
  };
  const podeCriar = !!aoCriarViagem && permissoesDaViagem(currentUser).base;

  return (
    <div className="acn-vg-corpo acn-vg-sim">
      <Faixa tom="info">Simulador de orçamento: use para estimar o custo de uma viagem <strong>sem criar a viagem</strong>. Nada que você preenche aqui é gravado no sistema; o combustível, o consumo, a diária e os demais valores que você digitar ficam lembrados neste computador para a próxima simulação.</Faixa>
      <div className="acn-vg-sim-cols">
        <div className="acn-vg-sim-entrada">
          <div className="acn-quadro">
            <div className="acn-quadro-titulo">DADOS DA SIMULAÇÃO</div>
            <div className="acn-vg-grade">
              <div className="acn-vg-campo acn-vg-largo"><label className="acn-label">Título (opcional)</label>
                <input className="acn-input" aria-label="Título da simulação" placeholder="Ex.: Entrega e treinamento — Prefeitura de Sorocaba" value={v.titulo} onChange={e => set('titulo', e.target.value)} /></div>
              <div className="acn-vg-campo"><label className="acn-label">Data de saída</label>
                <input type="date" className="acn-input" aria-label="Data de saída" value={v.data_saida || ''} onChange={e => set('data_saida', e.target.value)} /></div>
              <div className="acn-vg-campo"><label className="acn-label">Horário de saída</label>
                <input type="time" className="acn-input" aria-label="Horário de saída de cada dia" value={c.hora_saida || '08:00'} onChange={e => setCusto('hora_saida', e.target.value || '08:00')} />
                <div className="acn-ajuda">Vale para todos os dias do roteiro.</div></div>
              <CampoNumero rotulo="Pessoas" valor={v.pessoas} inteiro onChange={(n: number) => set('pessoas', Math.max(1, n || 1))} />
              <div className="acn-vg-campo"><label className="acn-label" htmlFor="vg-sim-veiculo">Veículo (só para constar)</label>
                <select id="vg-sim-veiculo" className="acn-input" value={veiculoId} onChange={e => setVeiculoId(e.target.value)} disabled={!frota.length}>
                  <option value="">{frota.length ? 'Sem veículo definido' : 'Sem veículos na frota'}</option>
                  {frota.map(x => <option key={x.id} value={x.id}>{x.apelido} ({placaParaMostrar(x.placa)})</option>)}
                </select>
                <div className="acn-ajuda">A frota não guarda o consumo: digite o do carro em "Consumo do veículo".</div>
                {erroFrota && <div className="acn-vg-erro">Não foi possível ler a frota ({erroFrota}).</div>}</div>
            </div>
          </div>

          <div className="acn-quadro">
            <div className="acn-quadro-titulo">ROTEIRO</div>
            <div className="acn-vg-campo"><label className="acn-label">Saída (origem) *</label>
              {v.origem
                ? <div className="acn-vg-ponto"><Icone path={mdiMapMarker} size={15} /> <span title={v.origem.texto}>{nomeCurto(v.origem.texto)}</span>
                    <Botao variante="discreto" pequeno onClick={() => set('origem', null)}>trocar</Botao></div>
                : <BuscaDeEndereco rotulo="Buscar o ponto de saída" placeholder="Endereço ou cidade de saída, ex.: Itatiba, SP" onEscolher={(p: Livre) => set('origem', p)} />}
            </div>
            <div className="acn-vg-campo"><label className="acn-label">Paradas ({v.paradas.length})</label>
              {v.paradas.map((p: Livre, i: number) => (
                <div key={p.id} className="acn-vg-parada">
                  <span className="acn-vg-n">{i + 1}</span>
                  <span className="acn-vg-parada-nome" title={p.texto}>{nomeCurto(p.texto)}</span>
                  <div className="acn-vg-parada-dias"><CampoNumero rotulo="" valor={p.dias || 0} inteiro sufixo="dia(s) no local" onChange={(n: number) => mudarParada(p.id, 'dias', Math.max(0, n))} /></div>
                  <Botao variante="discreto" pequeno icone={mdiArrowUp} aria-label={`Subir a parada ${i + 1}`} title="Subir" disabled={i === 0} onClick={() => mover(i, -1)} />
                  <Botao variante="discreto" pequeno icone={mdiArrowDown} aria-label={`Descer a parada ${i + 1}`} title="Descer" disabled={i === v.paradas.length - 1} onClick={() => mover(i, 1)} />
                  <Botao variante="discreto" pequeno icone={mdiClose} aria-label={`Tirar a parada ${i + 1}`} title="Tirar" onClick={() => set('paradas', v.paradas.filter((x: Livre) => x.id !== p.id))} />
                </div>
              ))}
              <BuscaDeEndereco rotulo="Buscar uma parada" placeholder="Cidade ou endereço da parada, ex.: Campinas, SP" onEscolher={(p: Livre) => set('paradas', [...v.paradas, { ...p, dias: 0 }])} />
              <ColarEnderecos onAdicionar={(lista: Livre[]) => { mexeu.current = true; setV((x: Livre) => ({ ...x, paradas: [...x.paradas, ...lista] })); }} />
              <div className="acn-ajuda">"Dias no local" contam o dia da chegada como o dia 1: com 3 dias a equipe chega e trabalha no dia 1, dorme lá duas noites e sai no fim do dia 3.</div>
            </div>
            <div className="acn-vg-opcoes">
              <label className="acn-vg-check"><input type="checkbox" checked={!!v.ida_e_volta} onChange={e => set('ida_e_volta', e.target.checked)} /> Ida e volta (retorna ao ponto de saída)</label>
              <label className="acn-vg-check"><input type="checkbox" checked={!!v.otimizar_ordem} onChange={e => set('otimizar_ordem', e.target.checked)} /> Achar a melhor ordem das paradas</label>
            </div>
            <div className="acn-vg-acoes">
              <Botao variante="primario" icone={mdiRefresh} disabled={calculando || !v.origem || !v.paradas.length} onClick={calcular}>{calculando ? 'Calculando…' : 'Calcular rota'}</Botao>
              {v.rota && <span className="acn-ajuda">Calculada em {new Date(v.rota.calculada_em).toLocaleString('pt-BR')} · {v.rota.provedor}{v.rota.otimizada ? ' · melhor ordem' : ''}</span>}
            </div>
            {erroRota && <Faixa tom="erro">{erroRota}</Faixa>}
            {velha && !erroRota && <Faixa tom="erro">O roteiro mudou depois do último cálculo: recalcule a rota para o km, o tempo e os custos valerem.</Faixa>}
            {v.rota && (
              <table className="acn-tabela acn-vg-pernas">
                <thead><tr><th>De</th><th>Para</th><th className="dir">Distância</th><th className="dir">Tempo</th></tr></thead>
                <tbody>
                  {v.rota.pernas.map((p: Livre, i: number) => (
                    <tr key={i}><td>{nomeCurto(p.de)}</td><td>{nomeCurto(p.para)}</td><td className="dir acn-num">{fmtKm(p.km)}</td><td className="dir acn-num">{fmtHoras(p.horas)}</td></tr>
                  ))}
                  <tr className="total"><td colSpan={2}><strong>Total{v.ida_e_volta ? ' (ida e volta)' : ''}</strong></td><td className="dir acn-num"><strong>{fmtKm(v.rota.km)}</strong></td><td className="dir acn-num"><strong>{fmtHoras(v.rota.horas)}</strong></td></tr>
                </tbody>
              </table>
            )}
          </div>

          <div className="acn-quadro">
            <div className="acn-quadro-titulo">CUSTOS</div>
            <div className="acn-vg-grade">
              <CampoNumero rotulo="Consumo do veículo" valor={c.consumo_km_l} sufixo="km/l" onChange={(n: number) => setCusto('consumo_km_l', n)} />
              <CampoNumero rotulo="Combustível" valor={c.preco_combustivel} sufixo="R$/l" onChange={(n: number) => setCusto('preco_combustivel', n)} />
              <CampoNumero rotulo="Desgaste do veículo" valor={c.custo_km_desgaste} sufixo="R$/km" ajuda="Pneus, manutenção, depreciação." onChange={(n: number) => setCusto('custo_km_desgaste', n)} />
              <CampoNumero rotulo="Direção por dia" valor={c.horas_por_dia} sufixo="h/dia" ajuda="Define quantos dias de estrada." onChange={(n: number) => setCusto('horas_por_dia', n)} />
              <CampoNumero rotulo="Diária do quarto" valor={c.diaria_quarto} sufixo="R$" onChange={(n: number) => setCusto('diaria_quarto', n)} />
              <CampoNumero rotulo="Quartos" valor={c.quartos} inteiro onChange={(n: number) => setCusto('quartos', n)} />
              <CampoNumero rotulo="Noites de hotel" valor={c.noites} vazioNulo inteiro placeholder={`automático (${r.noitesSugeridas})`} ajuda={`Em branco = automático: dias − 1 (hoje ${r.noitesSugeridas}).`} onChange={(n: number | null) => setCusto('noites', n)} />
              <CampoNumero rotulo="Alimentação" valor={c.alimentacao_pessoa_dia} sufixo="R$/pessoa/dia" onChange={(n: number) => setCusto('alimentacao_pessoa_dia', n)} />
              <CampoNumero rotulo="Valor do km rodado" valor={c.valor_km_rodado} vazioNulo sufixo="R$/km" placeholder={`custo real (${fmtReais(r.custoPorKm)})`} ajuda="O que se cobra ou reembolsa por km. Em branco = o custo real por km." onChange={(n: number | null) => setCusto('valor_km_rodado', n)} />
              <CampoNumero rotulo="Margem sobre o custo" valor={c.margem_pct} sufixo="%" onChange={(n: number) => setCusto('margem_pct', n)} />
            </div>
            <ListaDeLinhas titulo="Pedágios" linhas={c.pedagios} placeholder="Ex.: Rodovia dos Bandeirantes (ida e volta)" ajuda="Lançados à mão: as fontes gratuitas de mapa não informam pedágio." onChange={(l: Livre[]) => setCusto('pedagios', l)} />
            <ListaDeLinhas titulo="Outros custos" linhas={c.outros} placeholder="Ex.: estacionamento, balsa, aluguel de carro" onChange={(l: Livre[]) => setCusto('outros', l)} />
          </div>
        </div>

        <div className="acn-vg-sim-saida">
          <div className="acn-quadro tom-info acn-vg-resumo">
            <div className="acn-quadro-titulo">ORÇAMENTO SIMULADO</div>
            {falta.length > 0 && !velha && <Faixa tom="atencao">Para o orçamento ter km, tempo, combustível, noites e alimentação falta: {falta.join(', ')}. Os custos lançados à mão já entram no total.</Faixa>}
            <table className="acn-tabela">
              <tbody>
                {r.temRota && <tr><td>Percurso</td><td className="dir acn-num">{fmtKm(r.km)} · {fmtHoras(r.horasDirecao)} de direção · {r.dias} dia(s) · {r.noites} noite(s)</td></tr>}
                <tr><td>Combustível</td><td className="dir acn-num">{fmtReais(r.combustivel)}</td></tr>
                <tr><td>Desgaste do veículo</td><td className="dir acn-num">{fmtReais(r.desgaste)}</td></tr>
                <tr><td>Hospedagem</td><td className="dir acn-num">{fmtReais(r.hospedagem)}</td></tr>
                <tr><td>Alimentação</td><td className="dir acn-num">{fmtReais(r.alimentacao)}</td></tr>
                <tr><td>Pedágios</td><td className="dir acn-num">{fmtReais(r.pedagios)}</td></tr>
                <tr><td>Outros</td><td className="dir acn-num">{fmtReais(r.outros)}</td></tr>
                <tr className="total"><td><strong>Custo total</strong></td><td className="dir acn-num"><strong>{fmtReais(r.custoTotal)}</strong></td></tr>
                {c.margem_pct > 0 && <tr><td>Margem ({c.margem_pct}%)</td><td className="dir acn-num">{fmtReais(r.margem)}</td></tr>}
                {c.margem_pct > 0 && <tr className="total"><td><strong>Valor do orçamento</strong></td><td className="dir acn-num"><strong>{fmtReais(r.orcamento)}</strong></td></tr>}
                {r.temRota && <tr><td>Km rodado: {fmtReais(r.valorKmRodado)}/km × {fmtKm(r.km)}</td><td className="dir acn-num">{fmtReais(r.kmRodadoTotal)}</td></tr>}
              </tbody>
            </table>
            <div className="acn-ajuda">O desgaste do veículo é custo calculado, não sai dinheiro; o valor do orçamento é o custo total mais a margem.</div>
            <div className="acn-vg-acoes">
              <Botao pequeno icone={mdiContentCopy} onClick={copiar}>Copiar texto</Botao>
              <Botao pequeno icone={mdiPrinterOutline} onClick={() => abrirImpressao(v, r, { titulo: TITULO_DA_IMPRESSAO, texto: textoDaSimulacao(v, r, veiculoTexto) })}>Imprimir</Botao>
              <Botao pequeno variante="discreto" icone={mdiEraser} onClick={limpar}>Limpar simulação</Botao>
            </div>
            {podeCriar && (
              <div className="acn-vg-acoes">
                <Botao variante="primario" icone={mdiPlus} title="Abre a Nova viagem já com o roteiro, a rota e os custos desta simulação; nada é gravado até você salvar" onClick={criar}>Criar a viagem a partir desta simulação</Botao>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
