// Janela "Histórico da estrutura" (24/12/2026), aberta pela tela da Estrutura de instalação (Engenharia e Admin). As regras estão em EstruturaHistorico.ts.
// Só leitura. Leitura recusada mostra o erro, nunca "nenhuma mudança". Lê quando abre e no "Ver mais antigas": sem consulta periódica.
import React, { useEffect, useMemo, useState } from 'react';
import { bancoGeral as supabase } from './banco';
import { Botao, BotaoFechar, Chips, Faixa, Selo } from './Interface';
import type { Familia } from './Interface';
import { explicarErroDoBanco } from './ErroDoBanco';
import { agruparMudancas, filtrarMudancas, semVeiculo, type LinhaDoHistorico, type MudancaDaEstrutura } from './EstruturaHistorico';

const POR_VEZ = 300;
const FAMILIA_DA_ACAO: Record<MudancaDaEstrutura['acao'], Familia> = { Criou: 'ok', Mudou: 'info', Apagou: 'atencao' };

export default function EstruturaHistoricoTela({ veiculoId, veiculoNome, onClose }: { veiculoId: string; veiculoNome: string; onClose: () => void }) {
  const [linhas, setLinhas] = useState<LinhaDoHistorico[] | null>(null);
  const [erro, setErro] = useState('');
  const [pagina, setPagina] = useState(0);
  const [haMais, setHaMais] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const [alcance, setAlcance] = useState(veiculoId ? 'veiculo' : 'todos');
  const [busca, setBusca] = useState('');

  useEffect(() => {
    let vivo = true;
    setErro('');
    (async () => {
      const { data, error } = await supabase.from('audit_log').select('id,created_at,user_nome,entity_type,entity_id,change_type,field_name,old_value,new_value,metadata')
        .eq('module', 'estrutura').order('created_at', { ascending: false }).order('id').range(pagina * POR_VEZ, (pagina + 1) * POR_VEZ - 1);
      if (!vivo) return;
      if (error) { setErro(explicarErroDoBanco(error)); return; }
      // lê uma página por vez e soma: um limite crescente parava nas 1.000 linhas que o banco devolve por consulta, e a tela diria "nenhuma mudança" sem ter lido o resto
      const novas = (data || []) as LinhaDoHistorico[];
      setHaMais(novas.length === POR_VEZ);
      setLinhas(antes => { const vistas = new Set((antes || []).map(l => l.id)); return [...(antes || []), ...novas.filter(l => !vistas.has(l.id))]; });
    })();
    return () => { vivo = false; };
  }, [pagina, tentativa]);

  const mudancas = useMemo(() => agruparMudancas(linhas || []), [linhas]);
  const soDoVeiculo = alcance === 'veiculo' && !!veiculoId;
  const mostradas = useMemo(() => filtrarMudancas(mudancas, soDoVeiculo ? veiculoId : null, busca), [mudancas, soDoVeiculo, veiculoId, busca]);
  const deFora = soDoVeiculo ? semVeiculo(mudancas) : 0;

  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-box acn-modal-cadastro acn-cet-hist" role="dialog" aria-label="Histórico da estrutura" data-teste="historico-da-estrutura">
        <div className="acn-modal-cab">
          <span className="modal-title">Histórico da estrutura</span>
          <BotaoFechar onClick={onClose} />
        </div>
        <div className="acn-modal-corpo" data-acn-nao-suja>
          <div className="acn-ajuda">Quem mudou perguntas, respostas, regras e materiais da estrutura, e quando. O registro começou em 22/10/2026.</div>
          <div className="acn-filtros">
            {veiculoId && <Chips rotulo="Mostrar" ativo={alcance} onChange={setAlcance} itens={[{ id: 'veiculo', rotulo: veiculoNome || 'Este veículo' }, { id: 'todos', rotulo: 'Todos os veículos' }]} />}
            <input className="acn-input" type="search" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Procurar por pessoa, item, código, regra…" aria-label="Procurar no histórico" />
          </div>
          {erro && (
            <Faixa tom="erro" acao={<Botao pequeno onClick={() => setTentativa(t => t + 1)}>Tentar de novo</Botao>}>Não foi possível ler o histórico ({erro}). Isto NÃO quer dizer que nada mudou.</Faixa>
          )}
          {!linhas ? (!erro && <div className="acn-empty">Carregando…</div>) : (
            <>
              {!mostradas.length && <div className="acn-empty">Nenhuma mudança {busca ? 'combina com a busca' : soDoVeiculo ? 'registrada para este veículo' : 'registrada'}{haMais ? ' nas mais recentes' : ''}.</div>}
              {mostradas.length > 0 && (
                <div className="acn-rolagem">
                  <table className="acn-tabela">
                    <thead><tr><th>Quando</th><th>Quem</th><th>O quê</th><th>Mudança</th></tr></thead>
                    <tbody>{mostradas.map(m => (
                      <tr key={m.id} data-teste="mudanca-da-estrutura">
                        <td className="acn-cet-hist-q">{new Date(m.quando).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</td>
                        <td>{m.quem}</td>
                        <td><Selo familia={FAMILIA_DA_ACAO[m.acao]} ponto={false}>{m.acao}</Selo><div className="acn-fraco">{m.assunto}</div></td>
                        <td className="acn-texto-longo">
                          {m.frase}
                          {m.campos.map((c, i) => <div key={i} className="acn-fraco">{c.campo}: <span className="acn-hp-antes">{c.antes}</span>{' → '}<strong>{c.depois}</strong></div>)}
                        </td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              )}
              {deFora > 0 && <div className="acn-ajuda">{deFora} mudança(s) não dizem de que veículo são (perguntas e respostas valem em qualquer carro) e só aparecem em "Todos os veículos".</div>}
            </>
          )}
        </div>
        <div className="acn-modal-rodape">
          {haMais && <Botao onClick={() => setPagina(p => p + 1)}>Ver mais antigas</Botao>}
          <Botao onClick={onClose}>Fechar</Botao>
        </div>
      </div>
    </div>
  );
}
