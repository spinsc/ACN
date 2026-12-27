// ─────────────────────────────────────────────────────────────────────────────
// FINANCEIRO — a aba "Pendências" (04/11/2026). As regras estão em PendenciasFinanceiro.ts.
// A tela só LISTA o que espera o Financeiro; a janela da viagem é onde o trabalho é feito.
// Visual novo (etapa 20, 26/12/2026): Lista com o resumo da viagem ao lado, ou Tabela.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useCallback } from 'react';
import { Botao, Faixa, Selo, hojeISO } from './Interface';
import { EditorDeViagem } from './ViagensTab';
import { lerPendenciasDoFinanceiro, avisarContagem, ROTULO_DO_TIPO, resumoDaViagem, type Pendencia, type TipoDePendencia } from './PendenciasFinanceiro';
import { mdiRefresh, mdiOpenInNew } from '@mdi/js';
import type { Livre } from './LivreTipos';
import type { UsuarioLogado } from './UsuarioLogado';
import { AcoesVn, BarraVn, CartaoVn, LinhaVn, SeloVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { BlocoVn } from './VisualNovoBloco';
import { AbaFis } from './FiscalPecasVn';
import { useListaOuTabela } from './VisualNovoUso';
import './visual-novo-financeiro.css';

const TIPOS: TipoDePendencia[] = ['verba', 'custo_real', 'comprovante'];
const COMO_FAZER: Record<string, string> = {
  verba: 'Abra a viagem, confira a verba e clique em "Liberar verba". Sem isso a equipe não sai.',
  custo_real: 'Abra a viagem e lance o que foi gasto em "Custo real × orçado".',
  comprovante: 'Abra a viagem e anexe a nota ou o recibo na linha de cada item.',
};

const tomDoPrazo = (p: Pendencia) => (p.urgente ? 'ruim' as const : p.tipo === 'comprovante' ? 'atencao' as const : 'neutro' as const);
const viagemDe = (p: Pendencia) => p.viagem as Livre;

export default function PendenciasDoFinanceiro({ currentUser }: { currentUser: UsuarioLogado }) {
  const [lista, setLista] = useState<Pendencia[]>([]);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [aberta, setAberta] = useState<Livre | null>(null);
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const [ver, visao] = useListaOuTabela('financeiro', 'pendencias');
  const naLista = ver === 'lista';

  const carregar = useCallback(async () => {
    setCarregando(true);
    const r = await lerPendenciasDoFinanceiro(hojeISO());
    setLista(r.lista); setErro(r.erro); setCarregando(false);
    // a viagem ao lado nunca fica com dado velho (a janela abre com a cópia que recebe): resolvida a pendência, passa para a próxima da mesma viagem ou sai do lado
    setEscolhida(c => {
      if (!c || r.lista.some(p => p.chave === c)) return c;
      const viagem = c.slice(c.indexOf(':') + 1);
      return r.lista.find(p => String(viagemDe(p).id) === viagem)?.chave ?? null;
    });
    if (!r.erro) avisarContagem(r.lista);
  }, []);
  useEffect(() => { carregar(); }, [carregar]);

  const fechar = () => { setAberta(null); carregar(); };
  const urgentes = lista.filter(p => p.urgente).length;
  const ajuda = 'Aqui só aparece o que espera o Financeiro nas viagens. Clique no item para abrir a viagem e resolver.';
  const nada = !erro && !carregando && !lista.length && <div className="acn-empty">Nenhuma viagem espera o Financeiro agora: toda verba está liberada e as finalizadas têm custo real e comprovantes.</div>;
  const resumo = (p: Pendencia) => resumoDaViagem(viagemDe(p));

  return (
    <AbaFis className="acn-cap-aba acn-fpd" rola={!naLista} aberta={naLista && !!escolhida} barra={(
      <BarraVn direita={<>
        <Botao pequeno icone={mdiRefresh} onClick={carregar} disabled={carregando}>Atualizar</Botao>
        {visao}
      </>}>
        <strong className="acn-fpd-total" role="status">{carregando ? 'Lendo…' : erro ? 'Não foi possível ler' : lista.length ? `${lista.length} pendência(s) do Financeiro` : 'Nada pendente'}</strong>
        <span className="acn-ajuda">{ajuda}</span>
      </BarraVn>
    )} faixas={<>
      {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível ler as viagens ({erro}); a lista de pendências não vale agora.</Faixa>}
      {!erro && urgentes > 0 && <Faixa tom="erro"><strong>{urgentes} urgente(s).</strong> A equipe sai em 2 dias ou menos sem a verba liberada, ou há viagem finalizada há 7 dias ou mais sem o custo real lançado.</Faixa>}
    </>}>
      {naLista ? (
        <ListaDetalhe<Pendencia> itens={lista} chave={p => p.chave} escolhido={escolhida} onEscolher={setEscolhida} rotulo="lista de pendências"
          grupos={TIPOS.map(id => ({ id, rotulo: ROTULO_DO_TIPO[id] }))} grupoDe={p => p.tipo}
          avisoFora={null}
          linha={p => <ItemVn codigo={viagemDe(p).titulo} selo={<SeloVn tom={tomDoPrazo(p)}>{p.prazo}</SeloVn>} sub={p.o_que} />}
          aviso={erro ? <div className="acn-empty">Não foi possível ler: veja o aviso no alto.</div> : carregando && !lista.length ? <div className="acn-empty">Lendo…</div> : nada}
          detalhe={p => (
            <div className="acn-cap-ficha acn-fin-corpo" data-pendencia={p.chave}>
              <TituloVn selos={<SeloVn tom={tomDoPrazo(p)}>{p.prazo}</SeloVn>} sub={ROTULO_DO_TIPO[p.tipo]}>{viagemDe(p).titulo}</TituloVn>
              <CartaoVn><strong className="acn-fpd-total">{p.o_que}</strong><p className="acn-ajuda">{COMO_FAZER[p.tipo]}</p></CartaoVn>
              <AcoesVn><Botao variante="primario" icone={mdiOpenInNew} disabled={carregando} onClick={() => setAberta(viagemDe(p))}>Abrir a viagem</Botao></AcoesVn>
              <CartaoVn titulo="A viagem"><div data-teste="pendencia-resumo">{resumo(p).map(l => <LinhaVn key={l.rotulo} nome={l.rotulo}>{l.texto}</LinhaVn>)}</div></CartaoVn>
            </div>
          )}
          semEscolha={<div className="acn-pcp-inicio"><p>Escolha uma pendência para ver a viagem e abrir para resolver.</p></div>} />
      ) : (<>
        {nada}
        {TIPOS.map(tipo => {
          const itens = lista.filter(p => p.tipo === tipo);
          if (!itens.length) return null;
          return (
            <BlocoVn key={tipo} titulo={`${ROTULO_DO_TIPO[tipo]} (${itens.length})`}>
              <div className="acn-fin-pend">
              <p className="acn-ajuda">{COMO_FAZER[tipo]}</p>
              <table className="acn-tabela">
                <thead><tr><th>Viagem</th><th>O que fazer</th><th>Prazo</th><th /></tr></thead>
                <tbody>{itens.map(p => (
                  <tr key={p.chave} className="acn-vg-linha-tab" onClick={() => setAberta(viagemDe(p))}>
                    <td>
                      <strong>{viagemDe(p).titulo}</strong>
                      {/* 05/11/2026: o Financeiro vê a viagem aqui mesmo (quando sai, destino, equipe, carro, valores, ligações); preencher continua na janela, só a parte dele */}
                      <dl className="acn-fin-pend-resumo" data-teste="pendencia-resumo">
                        {resumo(p).map(l => <div key={l.rotulo}><dt>{l.rotulo}</dt><dd>{l.texto}</dd></div>)}
                      </dl>
                    </td>
                    <td>{p.o_que}</td>
                    <td><Selo familia={p.urgente ? 'erro' : tipo === 'comprovante' ? 'atencao' : 'neutro'} ponto={false}>{p.prazo}</Selo></td>
                    <td className="dir"><Botao pequeno variante="secundario" icone={mdiOpenInNew} aria-label={`Abrir ${viagemDe(p).titulo}`} onClick={(e) => { e.stopPropagation(); setAberta(viagemDe(p)); }}>Abrir</Botao></td>
                  </tr>
                ))}</tbody>
              </table>
              </div>
            </BlocoVn>
          );
        })}
      </>)}

      {/* 05/11/2026: aberta por aqui, a viagem edita só a parte do Financeiro; o que é de outro setor fica só para leitura */}
      {aberta && <EditorDeViagem key={aberta.id} inicial={aberta} currentUser={currentUser} comoSetor="financeiro" aoFechar={fechar} aoSalvar={fechar} />}
    </AbaFis>
  );
}
