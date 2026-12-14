// A lista de licitações e o que depende dela (termômetro de markup, análises pendentes), lidos UMA vez e partilhados por todas as abas de Licitações.
// L0b (30/11/2026, PLANO_LICITACOES_CONTRATOS.md): saiu do LicitacoesTab.tsx, sem mudar o que faz, para a casca de Licitações ter a lista num lugar só
// (Processos, Relatório, Últimas visualizadas e, na L2, "A cadastrar" leem a mesma lista; os filtros da aba Processos NÃO moram aqui).
import { useState, useEffect, useCallback } from 'react';
import { bancoGeral as supabase } from './banco';
import { useMarkupDaTela } from './MarkupTermometro';
import { COLUNAS_LISTA_LICITACOES } from './LicitacoesComum';
import type { Livre } from './LivreTipos';
import type { Licitacao } from './DominioTipos';

export function useLicitacoes() {
  const [licitacoes, setLicitacoes] = useState<Licitacao[]>([]);
  const [loading, setLoading] = useState(true);
  const [erroLista, setErroLista] = useState('');   // 7.61: leitura que falha não pode parecer "nenhuma licitação"
  const [analisesPendentesPorLicit, setAnalisesPendentesPorLicit] = useState<Record<string, string[]>>({});
  // { pct ponderado pelo custo, min, max } por licitação — ver MarkupTermometro.
  // 12e74 (09/11/2026): o gancho do termômetro mantém a última leitura boa quando uma falha e diz o erro (faixa vermelha)
  const { markup: markupPorLicit, erro: erroMarkup, recarregar: recarregarMarkup } = useMarkupDaTela('licitacao');

  const recarregar = useCallback(async () => {
    setLoading(true);
    // A lista NÃO traz areas_livres: é o texto rico das Áreas Livres, com imagens
    // coladas dentro (mais de 8 MB somando todas; um registro tem 2 MB). Com
    // select('*') a lista estourava o tempo limite do banco e não carregava.
    // O card busca areas_livres ao abrir (LicitacaoModal). Coluna nova na tabela
    // precisa entrar aqui também.
    const { data, error } = await supabase.from('licitacoes')
      .select(COLUNAS_LISTA_LICITACOES)
      .order('criado_em', { ascending: false });
    if (error) { setErroLista(error.message); setLoading(false); return; }   // mantém a lista que já estava na tela
    setErroLista('');
    setLicitacoes((data as unknown as Licitacao[]) || []);
    // Termômetro de markup — busca em lote (1x por tela), não bloqueia o load principal
    recarregarMarkup();
    setLoading(false);
  }, []);

  useEffect(() => { recarregar(); }, [recarregar]);

  // L0b (30/11/2026): depois de gravar na janela (marcador, EPP, temperatura, status, formulário) só ESTA linha é relida, com as colunas da lista (sem `areas_livres`, que pesa até 2 MB), e
  // mesclada na lista. Antes cada clique recarregava as 224 licitações (a lista piscava "Carregando…"), o termômetro de markup de todas as formações e um `select('*')`.
  // Leitura recusada deixa a linha como está: a gravação já valeu e a lista se acerta na próxima abertura. Devolve a linha mesclada (ou null) para a tela atualizar a licitação aberta.
  const atualizarUma = useCallback(async (id: string): Promise<Livre | null> => {
    const { data: lida, error } = await supabase.from('licitacoes').select(COLUNAS_LISTA_LICITACOES).eq('id', id).maybeSingle();
    if (error || !lida) return null;
    const data: Livre = lida;   // a lista de colunas é um texto montado em pedaços: o tipo do banco não a decifra
    setLicitacoes(lista => lista.map(l => l.id === data.id ? { ...l, ...data } : l));
    return data;
  }, []);

  // Filtro "por Análise" — mapeia licitação → setores com solicitação de
  // análise pendente (analise_solicitacoes/analise_setores, mesma estrutura
  // usada em AnaliseWidget.tsx). Busca em lote, refeita sempre que a lista
  // de licitações mudar.
  // L0b (30/11/2026): antes o efeito rodava a CADA mudança da lista (qualquer marcador, EPP ou temperatura) e pedia `.in('origem_id', <224 ids>)`, um endereço de ~8,3 mil
  // caracteres, perto do limite que o `MarkupTermometro` já registra (~8 mil): se o servidor recusasse, o filtro "Análise" ficava vazio sem avisar.
  // Agora a conta depende só do CONJUNTO de ids (muda quando entra ou sai licitação), pede só as análises em andamento (16 hoje) e confere os ids aqui;
  // leitura recusada deixa o mapa que já estava na tela, nunca o zera.
  const idsDasLicitacoes = licitacoes.map(l => l.id).join(',');
  useEffect(() => {
    if (!idsDasLicitacoes) { setAnalisesPendentesPorLicit({}); return; }
    const ids = new Set(idsDasLicitacoes.split(','));
    let vivo = true;
    supabase.from('analise_solicitacoes')
      .select('origem_id, analise_setores(setor, status)')
      .eq('origem', 'licitacao').eq('status', 'em_andamento')
      .then(({ data, error }) => {
        if (!vivo || error) return;
        const mapa: Record<string, string[]> = {};
        (data || []).filter((sol: Livre) => ids.has(sol.origem_id)).forEach((sol: Livre) => {
          const pendentes = (sol.analise_setores || []).filter((s: Livre) => s.status === 'pendente').map((s: Livre) => s.setor);
          if (pendentes.length) mapa[sol.origem_id] = [...(mapa[sol.origem_id] || []), ...pendentes];
        });
        setAnalisesPendentesPorLicit(mapa);
      });
    return () => { vivo = false; };
  }, [idsDasLicitacoes]);

  return { licitacoes, loading, erroLista, recarregar, atualizarUma, analisesPendentesPorLicit, markupPorLicit, erroMarkup, recarregarMarkup };
}
