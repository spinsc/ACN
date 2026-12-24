// Lê o que tem relógio: as demandas gerais, as etapas delas e os itens do pedido de desenvolvimento (a conta está em HorasExtrasDasDemandas.ts). Só leitura.
// Leitura recusada LANÇA o erro: quem mostra diz "não foi possível ler", nunca "ninguém fez hora extra".
import { bancoDemandas, bancoDesenvolvimento } from './banco';
import { lerPaginado } from './LerPaginado';
import type { Trecho } from './HorarioDemanda';
import type { TrabalhoComRelogio } from './HorasExtrasDasDemandas';

type EtapaLida = { num?: number; responsavel_nome?: string | null; data_inicio?: string | null; data_fim?: string | null; trechos?: Trecho[] | null };
type DemandaLida = { id: string; titulo: string; setor: string; responsavel_nome: string | null; data_inicio: string | null; data_fim: string | null; trechos: Trecho[] | null; etapas: EtapaLida[] | null };
type ItemLido = { id: string; descricao: string; criado_por_nome: string | null; data_inicio: string | null; data_fim: string | null; trechos: Trecho[] | null };

export async function lerTrabalhosComRelogio(): Promise<TrabalhoComRelogio[]> {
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
