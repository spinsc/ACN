// Peças da Adaptação no visual novo (etapa 5, 25/12/2026): a moldura da tela, a linha de avisos da lista e a escolha de quem executa (a mesma ao iniciar e ao trocar o responsável).
import React from 'react';
import { mdiAccount, mdiAccountMultipleOutline, mdiAlertCircleOutline, mdiTagOutline } from '@mdi/js';
import { TelaVn } from './VisualNovo';
import { Botao, Chips, Faixa } from './Interface';
import { ColaboradorSelect } from './ColaboradorSelect';
import { DEPTOS } from './RhDepartamentos';
import Icone from './Icone';
import type { EquipeProducao } from './ProducaoTipos';

export const MODOS_EXECUCAO = [
  { id: 'individual', rotulo: 'Individual', icone: mdiAccount },
  { id: 'dupla',      rotulo: 'Dupla',      icone: mdiAccountMultipleOutline },
  { id: 'equipe',     rotulo: 'Equipe',     icone: mdiTagOutline },
];

/** Na Adaptação é a tela inteira; no Telecom (que ainda tem o visual antigo em volta) é um quadro com altura própria, dentro da aba Instalação. */
export function MolduraDaProducao({ doTelecom, abas, barra, rola, children }: { doTelecom: boolean; abas: React.ReactNode; barra: React.ReactNode; rola: boolean; children: React.ReactNode }) {
  if (!doTelecom) return <TelaVn className="acn-pcp acn-adp" rola={rola} abas={abas} barra={barra}>{children}</TelaVn>;
  return <div className={'acn-vn acn-pcp acn-adp acn-adp-dentro' + (rola ? ' acn-vn-rola' : '')}>{barra}<div className="acn-vn-conteudo">{children}</div></div>;
}

type Aviso = { texto: string; tom?: 'ruim' | 'atencao' };
export function AvisosDaLinha({ avisos }: { avisos: (Aviso | false)[] }) {
  const ha = avisos.filter((a): a is Aviso => !!a);
  return ha.length ? <span className="acn-pcp-avisos">{ha.map(a => <em key={a.texto} data-tom={a.tom}>{a.tom && <Icone path={mdiAlertCircleOutline} size={13} />} {a.texto}</em>)}</span> : null;
}

export type EquipeEscolhida = Pick<EquipeProducao, 'id' | 'nome' | 'head_line_nome'> & { head_line_id?: string | null };

export function QuemExecuta({ modo, onModo, nome1, onNome1, nome2, onNome2, equipe, onEquipe, colaboradores, equipes, erroEquipes, relerEquipes, focar, aoEnter, rotulos }: {
  modo: string; onModo: (m: string) => void;
  nome1: string; onNome1: (nome: string, id: string | null) => void;
  nome2: string; onNome2: (nome: string, id: string | null) => void;
  equipe: EquipeEscolhida | null; onEquipe: (e: EquipeEscolhida) => void;
  colaboradores: { id: string; nome: string }[]; equipes: EquipeProducao[]; erroEquipes: string; relerEquipes: () => void;
  focar?: boolean;
  /** Enter no campo do técnico individual */
  aoEnter?: () => void;
  /** como a tela chama cada técnico */
  rotulos?: { um: string; dupla1: string; dupla2: string };
}) {
  const r = rotulos || { um: 'Técnico responsável', dupla1: 'Técnico 1', dupla2: 'Técnico 2' };
  const tecnico = (rotulo: string, dica: string, valor: string, mudar: (nome: string, id: string | null) => void, foco = false, enter?: () => void) => (
    <div>
      <label className="acn-label">{rotulo}</label>
      <ColaboradorSelect departamentos={DEPTOS.producao} value={valor} onChange={nome => mudar(nome, colaboradores.find(c => c.nome === nome)?.id || null)} placeholder={dica} className="acn-input" autoFocus={foco} onKeyDown={enter && (e => e.key === 'Enter' && enter())} />
    </div>
  );
  return (
    <>
      <div>
        <label className="acn-label">Modo de execução</label>
        <Chips rotulo="Modo de execução" ativo={modo} onChange={onModo} itens={MODOS_EXECUCAO} />
      </div>
      {modo === 'individual' && tecnico(r.um, 'Selecione o técnico', nome1, onNome1, focar, aoEnter)}
      {modo === 'dupla' && <>{tecnico(r.dupla1, 'Selecione o 1º técnico', nome1, onNome1)}{tecnico(r.dupla2, 'Selecione o 2º técnico', nome2, onNome2)}</>}
      {modo === 'equipe' && (
        <div>
          <label className="acn-label">Selecione a equipe (pelo Head Line)</label>
          {erroEquipes && <Faixa tom="erro" acao={<Botao pequeno onClick={relerEquipes}>Tentar de novo</Botao>}>Não foi possível ler as equipes ({erroEquipes}). Isso não quer dizer que não haja equipe cadastrada.</Faixa>}
          {!equipes.length ? !erroEquipes && <div className="acn-txt-erro">Nenhuma equipe cadastrada. Vá em Equipes para criar.</div> : (
            <div className="acn-adp-equipes" role="group" aria-label="Equipes">
              {equipes.map(eq => (
                <button key={eq.id} type="button" aria-pressed={equipe?.id === eq.id} onClick={() => onEquipe(eq)}>
                  <strong>{eq.nome}</strong>
                  <span>Head: {eq.head_line_nome}{(eq.membros || []).length > 0 ? ` · +${eq.membros.length} membros` : ''}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
