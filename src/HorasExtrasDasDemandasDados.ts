// Lê o que tem relógio: as demandas gerais, as etapas delas e os itens do pedido de desenvolvimento (a conta está em HorasExtrasDasDemandas.ts). Só leitura.
// Leitura recusada LANÇA o erro: quem mostra diz "não foi possível ler", nunca "ninguém fez hora extra".
import { bancoDemandas, bancoDesenvolvimento } from './banco';
import { lerPaginado } from './LerPaginado';
import type { Trecho } from './HorarioDemanda';
import { horaExtraPorPessoa, SEM_NOME, type HoraExtraDaPessoa, type TrabalhoComRelogio } from './HorasExtrasDasDemandas';

type EtapaLida = { num?: number; responsavel_nome?: string | null; data_inicio?: string | null; data_fim?: string | null; trechos?: Trecho[] | null };
type DemandaLida = { id: string; titulo: string; setor: string; responsavel_nome: string | null; data_inicio: string | null; data_fim: string | null; trechos: Trecho[] | null; etapas: EtapaLida[] | null };
type ItemLido = { id: string; descricao: string; criado_por_nome: string | null; data_inicio: string | null; data_fim: string | null; trechos: Trecho[] | null };

async function lerTrabalhosComRelogio(): Promise<TrabalhoComRelogio[]> {
  // o tempo sem lista de trechos é o de antes da regra: conta só hora útil, então não precisa vir
  const [demandas, itens] = await Promise.all([
    lerPaginado<DemandaLida>(() => bancoDemandas.from('demandas_avulsas').select('id,titulo,setor,responsavel_nome,data_inicio,data_fim,trechos,etapas').or('trechos.not.is.null,etapas.neq.[]').order('id')),
    lerPaginado<ItemLido>(() => bancoDesenvolvimento.from('engenharia_desenvolvimento_itens').select('id,descricao,criado_por_nome,data_inicio,data_fim,trechos').not('trechos', 'is', null).order('id')),
  ]);
  return [
    ...demandas.filter(d => Array.isArray(d.trechos)).map(d => ({ id: d.id, titulo: d.titulo, onde: `Demanda · ${d.setor}`, responsavel: d.responsavel_nome, data_inicio: d.data_inicio, data_fim: d.data_fim, trechos: d.trechos })),
    ...demandas.flatMap(d => (Array.isArray(d.etapas) ? d.etapas : []).filter(e => Array.isArray(e?.trechos)).map((e, i) => ({
      id: `${d.id}#${i}`, titulo: `${d.titulo} (etapa ${e.num || i + 1})`, onde: `Demanda · ${d.setor}`, responsavel: e.responsavel_nome || null,
      data_inicio: e.data_inicio, data_fim: e.data_fim, trechos: e.trechos,
    }))),
    // o item do desenvolvimento não tem responsável próprio: sem o nome no trecho, a pessoa sai como "não diz quem trabalhou"
    ...itens.map(x => ({ id: x.id, titulo: x.descricao, onde: 'Desenvolvimento', responsavel: null, data_inicio: x.data_inicio, data_fim: x.data_fim, trechos: x.trechos })),
  ];
}

// O nome de hoje de cada nome escrito nos trechos. Quem sabe é o banco (as duas funções do plano de pessoas por ID, que conhecem o nome antigo); quem ele não acha fica como está escrito.
async function lerNomesAtuais(nomes: string[]): Promise<Map<string, string>> {
  const mapa = new Map<string, string>();
  await Promise.all(nomes.map(async nome => {
    const achada = await bancoDemandas.rpc('pessoa_id_por_texto', { p: nome });
    if (achada.error) throw achada.error;
    if (typeof achada.data !== 'string') return;
    const atual = await bancoDemandas.rpc('pessoa_nome', { p_id: achada.data });
    if (atual.error) throw atual.error;
    if (typeof atual.data === 'string' && atual.data) mapa.set(nome, atual.data);
  }));
  return mapa;
}

/** A hora extra de cada pessoa no período, já com o nome de hoje. Lança o erro da leitura. */
export async function lerHoraExtraPorPessoa(de: string, ate: string, agora: Date): Promise<HoraExtraDaPessoa[]> {
  const trabalhos = await lerTrabalhosComRelogio();
  const escritos = horaExtraPorPessoa(trabalhos, de, ate, agora).map(p => p.nome).filter(n => n !== SEM_NOME);   // só os nomes do período, para não perguntar por todos
  return horaExtraPorPessoa(trabalhos, de, ate, agora, await lerNomesAtuais(escritos));
}
