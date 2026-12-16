// Janela "Retiradas por setor" do painel do estoque (sobra do Almoxarifado 5.7, 16/12/2026): o que saiu no balcão, somado por centro de custo, OP ou "sem destino".
// Só leitura; só quantidades, nunca valor em reais.
import { useEffect, useMemo, useState } from 'react';
import { bancoAlmoxarifado as supabase } from './banco';
import { Botao, BotaoFechar, Chips, Faixa, hojeISO } from './Interface';
import { lerPaginado } from './LerPaginado';
import { baixarPlanilha } from './ExportarPlanilha';
import {
  OPCOES_DE_PERIODO, agruparPorDestino, diaDoLancamento, folhasDasRetiradas, limitesDoPeriodo, periodoDe,
  type Destino, type MovimentoDeRetirada, type OpcaoDePeriodo, type Periodo,
} from './RetiradasPorSetor';
import './cargadesaldo.css';

const EM_BLOCOS = 100;
const numero = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

type Leitura = { chave: string; movs: MovimentoDeRetirada[]; unidades: Map<string, string> };

async function lerRetiradas(periodo: Periodo): Promise<{ movs: MovimentoDeRetirada[]; unidades: Map<string, string>; erro: string }> {
  const vazio = { movs: [], unidades: new Map<string, string>() };
  const { desde, antes } = limitesDoPeriodo(periodo);
  let movs: MovimentoDeRetirada[];
  try {
    movs = await lerPaginado<MovimentoDeRetirada>(() => {
      let c = supabase.from('estoque_movimentos')
        .select('id,item_id,item_codigo,item_nome,quantidade,criado_em,retirado_por_nome,criado_por_nome,vinculo_tipo,vinculo_id,vinculo_descricao,observacoes')
        .eq('motivo', 'retirada').eq('tipo', 'saida');
      if (desde) c = c.gte('criado_em', desde);
      if (antes) c = c.lt('criado_em', antes);
      return c.order('criado_em').order('id');
    });
  } catch (e: unknown) { return { ...vazio, erro: (e as { message?: string }).message || String(e) }; }
  const ids = [...new Set(movs.map((m) => m.item_id))];
  const unidades = new Map<string, string>();
  for (let i = 0; i < ids.length; i += EM_BLOCOS) {
    const { data, error } = await supabase.from('cadastro_itens').select('id,unidade').in('id', ids.slice(i, i + EM_BLOCOS));
    if (error) return { ...vazio, erro: error.message };
    (data || []).forEach((it) => { if (it.unidade) unidades.set(it.id, it.unidade); });
  }
  return { movs, unidades, erro: '' };
}

export function ModalRetiradasPorSetor({ onClose }: { onClose: () => void }) {
  const [opcao, setOpcao] = useState<OpcaoDePeriodo>('este_mes');
  const [de, setDe] = useState('');
  const [ate, setAte] = useState('');
  const [lido, setLido] = useState<Leitura | null>(null);
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);
  const [abertos, setAbertos] = useState<string[]>([]);
  const [baixando, setBaixando] = useState(false);

  const periodo = periodoDe(opcao, hojeISO(), de, ate);
  const chave = `${periodo.de}|${periodo.ate}|${periodo.erro}`;

  useEffect(() => {
    if (periodo.erro) { setErro(''); return undefined; }
    let vivo = true;   // a resposta de um período que já não é o escolhido é jogada fora
    setErro('');
    lerRetiradas(periodo).then((r) => {
      if (!vivo) return;
      if (r.erro) setErro('Não foi possível ler as retiradas: ' + r.erro);
      else setLido({ chave, movs: r.movs, unidades: r.unidades });
    });
    return () => { vivo = false; };
  }, [chave, tentativa]);

  // só vale o que é do período que está na tela: durante a leitura (ou depois de uma falha) nada de número do período anterior
  const atual = !periodo.erro && !erro && lido?.chave === chave ? lido : null;
  const destinos = useMemo(() => (atual ? agruparPorDestino(atual.movs, atual.unidades) : []), [atual]);
  const semDestino = destinos.find((d) => d.tipo === 'sem')?.lancamentos || 0;

  const baixar = async () => {
    if (!atual) return;
    setBaixando(true);
    try {
      await baixarPlanilha(`Retiradas_por_setor_${periodo.de || 'tudo'}_${periodo.ate || hojeISO()}`, folhasDasRetiradas(destinos, atual.movs, atual.unidades));
    } catch (e: unknown) {
      setErro('Não foi possível gerar a planilha: ' + ((e as { message?: string }).message || String(e)));
    }
    setBaixando(false);
  };

  const alternar = (c: string) => setAbertos((a) => (a.includes(c) ? a.filter((x) => x !== c) : [...a, c]));

  return (
    <div className="modal-overlay acn-est-sobre">
      <div className="modal-box acn-modal-cadastro acn-carga-jan" role="dialog" aria-label="Retiradas por setor">
        <div className="acn-modal-cab">
          <span className="modal-title">Retiradas por setor</span>
          <BotaoFechar onClick={onClose} />
        </div>
        <div className="acn-modal-corpo">
          <p className="acn-carga-texto">
            O que saiu no balcão, somado por centro de custo (o setor de quem retirou) e por item. Aqui são só quantidades, sem valor em reais.
          </p>
          <div className="acn-ret-filtro" data-acn-nao-suja>
            <Chips rotulo="Período" ativo={opcao} onChange={(id) => setOpcao(id as OpcaoDePeriodo)} itens={OPCOES_DE_PERIODO} />
            {opcao === 'datas' && (
              <div className="acn-ret-datas">
                <label>De <input type="date" className="acn-input" value={de} onChange={(e) => setDe(e.target.value)} /></label>
                <label>Até <input type="date" className="acn-input" value={ate} onChange={(e) => setAte(e.target.value)} /></label>
              </div>
            )}
          </div>
          {periodo.erro && <p className="acn-carga-texto">{periodo.erro}</p>}
          {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={() => setTentativa((t) => t + 1)}>Tentar de novo</Botao>}>{erro}</Faixa>}
          {!periodo.erro && !erro && !atual && <p className="acn-carga-texto">Lendo…</p>}
          {atual && (
            <>
              <div className="acn-carga-resumo" aria-live="polite">
                <span><b>{atual.movs.length}</b> {atual.movs.length === 1 ? 'lançamento' : 'lançamentos'}</span>
                <span><b>{destinos.filter((d) => d.tipo !== 'sem').length}</b> {destinos.filter((d) => d.tipo !== 'sem').length === 1 ? 'destino' : 'destinos'}</span>
                {semDestino > 0 && <span className="acn-carga-ruim"><b>{semDestino}</b> sem destino informado</span>}
              </div>
              {semDestino > 0 && <p className="acn-carga-texto">O destino passou a ser obrigatório em 14/12/2026; o que é anterior aparece como "sem destino informado".</p>}
              {!destinos.length && <p className="acn-carga-texto">Nenhuma retirada registrada neste período.</p>}
              {destinos.map((d) => <BlocoDoDestino key={d.chave} destino={d} aberto={abertos.includes(d.chave)} aoAlternar={() => alternar(d.chave)} />)}
            </>
          )}
        </div>
        <div className="acn-modal-rodape acn-carga-rodape">
          <Botao disabled={!atual || !atual.movs.length || baixando} onClick={baixar}>{baixando ? 'Gerando…' : 'Baixar planilha'}</Botao>
          <Botao onClick={onClose}>Fechar</Botao>
        </div>
      </div>
    </div>
  );
}

function BlocoDoDestino({ destino: d, aberto, aoAlternar }: { destino: Destino; aberto: boolean; aoAlternar: () => void }) {
  return (
    <section className={'acn-ret-destino' + (d.tipo === 'sem' ? ' sem' : '')}>
      <button type="button" className="acn-ret-cab" aria-expanded={aberto} onClick={aoAlternar} data-acn-nao-suja>
        <span className="acn-ret-seta" aria-hidden="true">{aberto ? '▾' : '▸'}</span>
        <span className="acn-ret-rotulo">{d.rotulo}</span>
        <span className="acn-ret-conta">
          {d.itens.length} {d.itens.length === 1 ? 'item' : 'itens'} · {d.lancamentos} {d.lancamentos === 1 ? 'lançamento' : 'lançamentos'} · última em {diaDoLancamento(d.ultima)}
        </span>
      </button>
      {aberto && (
        <>
          {d.pessoas.length > 0 && <p className="acn-ret-pessoas">Quem retirou: {d.pessoas.join(', ')}</p>}
          <div className="acn-rolagem">
            <table className="acn-tabela">
              <thead><tr><th>Item</th><th>Quantidade</th><th>Lançamentos</th>{d.tipo === 'op' && <th>OP</th>}</tr></thead>
              <tbody>
                {d.itens.map((i) => (
                  <tr key={i.itemId}>
                    <td><b>{i.codigo}</b> {i.nome}</td>
                    <td>{numero(i.quantidade)} {i.unidade}</td>
                    <td>{i.lancamentos}</td>
                    {d.tipo === 'op' && <td>{i.para.join(', ') || '—'}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
