// Serviços de terceiros: a barra de filtros que vale no Quadro e na Lista (fatia T2 do PLANO_SERVICOS_TERCEIROS.md, 22/11/2026): os contadores de pendência (sem prestador, sem data,
// atrasados e choque de data), a busca, o tipo, o prestador, quem pediu, o setor de quem pediu, o período do dia do serviço e o "ver" (ativos, cancelados ou todos).
// As regras (quem passa em cada filtro e como se conta cada pendência) estão em TerceirosFluxo.ts.
// T5 (23/11/2026): o contador "A pagar" só aparece para quem vê valores (`verValor`): dizer quantos serviços têm valor a pagar é dizer que há valor.
import React, { useMemo, useState } from 'react';
import { mdiFilterVariant, mdiFilterVariantRemove } from '@mdi/js';
import { Botao, Chips } from './Interface';
import { BarraVn, BuscaVn } from './VisualNovo';
import { CONTADORES_DE_TERCEIROS, FILTROS_VAZIOS, filtrosMexidos } from './TerceirosFluxo';
import type { Livre } from './LivreTipos';
import type { ServicoDeTerceiro } from './TerceirosFluxo';
import type { TipoDeServico } from './TerceirosModelo';
import type { PrestadorDeTerceiros } from './TerceirosModelo';
import type { FiltrosDeTerceiros } from './TerceirosFluxo';

export function BarraDeFiltros({ filtros, mudar, contagens, tipos, prestadores, servicos, verValor = false, visao, nota }: { /** Quadro, Agenda, Lista ou Tabela, à direita */ visao?: React.ReactNode; /** o que ficou de fora da leitura (os mais antigos) */ nota?: React.ReactNode; filtros: FiltrosDeTerceiros; mudar: (parte: Partial<FiltrosDeTerceiros>) => void; contagens: Livre; tipos: TipoDeServico[]; prestadores: PrestadorDeTerceiros[]; servicos: ServicoDeTerceiro[]; verValor?: unknown }) {
  // quem pediu e de que setor saem dos próprios serviços lidos (a tela só oferece o que existe)
  const pessoas = useMemo(() => {
    const m = new Map<string, string>();
    for (const s of servicos) if (s.solicitante_id && !m.has(s.solicitante_id)) m.set(s.solicitante_id, s.solicitante_nome || 'Sem nome');
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'));
  }, [servicos]);
  const setores = useMemo(() => [...new Set(servicos.map((s) => s.solicitante_perfil).filter(Boolean) as string[])].sort((a, b) => String(a).localeCompare(String(b), 'pt-BR')), [servicos]);
  const mexidos = filtrosMexidos(filtros);

  const [abertos, setAbertos] = useState(false);
  // os quatro que ficam atrás de "Mais filtros": a contagem dos ligados aparece no botão, para nenhum filtro valer escondido
  const ligados = [filtros.quem, filtros.setor, filtros.de || filtros.ate, filtros.ver !== FILTROS_VAZIOS.ver].filter(Boolean).length;

  return (
    <div className="acn-terc-barra">
      <BarraVn direita={visao}>
        <BuscaVn valor={filtros.busca} onChange={v => mudar({ busca: v })} dica="Número, descrição, OP, prestador, quem pediu…" aria-label="Buscar serviço" />
        <select className="acn-input" value={filtros.tipo_id} onChange={e => mudar({ tipo_id: e.target.value })} aria-label="Filtrar por tipo de serviço">
          <option value="">Todos os tipos</option>
          {tipos.map(t => <option key={t.id} value={t.id}>{t.ativo ? t.nome : `${t.nome} (inativo)`}</option>)}
        </select>
        <select className="acn-input" value={filtros.prestador_id} onChange={e => mudar({ prestador_id: e.target.value })} aria-label="Filtrar por prestador">
          <option value="">Todos os prestadores</option>
          {prestadores.map(p => <option key={p.id} value={p.id}>{p.ativo ? p.nome : `${p.nome} (inativo)`}</option>)}
        </select>
        <Botao icone={mdiFilterVariant} aria-expanded={abertos} onClick={() => setAbertos(a => !a)}>{abertos ? 'Menos filtros' : 'Mais filtros'}{ligados > 0 ? ` (${ligados})` : ''}</Botao>
        {mexidos > 0 && <Botao variante="discreto" icone={mdiFilterVariantRemove} onClick={() => mudar({ ...FILTROS_VAZIOS })}>Limpar filtros ({mexidos})</Botao>}
        <div className="acn-tcv-linha-de-baixo">
          <Chips rotulo="Pendências" ativo={filtros.contador} onChange={id => mudar({ contador: (filtros.contador === id ? '' : id) as FiltrosDeTerceiros['contador'] })}
            itens={[{ id: '', rotulo: 'Tudo' }, ...CONTADORES_DE_TERCEIROS.filter(c => !c.soValores || verValor).map(c => ({ id: c.id, rotulo: c.rotulo, contagem: contagens[c.id], titulo: c.ajuda }))]} />
          {nota}
        </div>
      </BarraVn>
      {abertos && (
        <div className="acn-adp-mais">
          <select className="acn-input" value={filtros.quem} onChange={e => mudar({ quem: e.target.value })} aria-label="Filtrar por quem pediu">
            <option value="">Quem pediu: todos</option>
            <option value="meus">Só os que eu pedi</option>
            {pessoas.map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
          </select>
          <select className="acn-input" value={filtros.setor} onChange={e => mudar({ setor: e.target.value })} aria-label="Filtrar pelo setor de quem pediu">
            <option value="">Setor: todos</option>
            {setores.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <span className="acn-terc-periodo" title="O dia do serviço: o dia feito, o agendado ou, se ainda não foi marcado, o desejado">
            <span>Dia do serviço, de</span>
            <input className="acn-input acn-terc-data" type="date" value={filtros.de} max={filtros.ate || undefined} onChange={e => mudar({ de: e.target.value })} aria-label="Dia do serviço, a partir de" />
            <span aria-hidden="true">a</span>
            <input className="acn-input acn-terc-data" type="date" value={filtros.ate} min={filtros.de || undefined} onChange={e => mudar({ ate: e.target.value })} aria-label="Dia do serviço, até" />
          </span>
          <Chips rotulo="Ver" ativo={filtros.ver} onChange={ver => mudar({ ver: ver as FiltrosDeTerceiros['ver'] })} itens={[{ id: 'ativos', rotulo: 'Ativos' }, { id: 'cancelados', rotulo: 'Cancelados' }, { id: 'todos', rotulo: 'Todos' }]} />
        </div>
      )}
    </div>
  );
}
