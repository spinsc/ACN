// SAC › Cadastros no visual novo (etapa 23 do PLANO_VISUAL_NOVO.md, 27/12/2026): tipos de equipamento, categorias e tipos de serviço. São listas curtas de duas a quatro colunas,
// então cada uma é uma tabela só, com o campo de adicionar em cima. A leitura e a gravação continuam no SacTab.tsx.
import React from 'react';
import { mdiCarOutline, mdiPencilOutline, mdiPlus } from '@mdi/js';
import Icone from './Icone';
import { Botao, Chips, Faixa, Selo } from './Interface';
import { BarraVn, CartaoVn } from './VisualNovo';
import type { CategoriaSac, EquipamentoSac, TipoServicoSac } from './SacTipos';

export type AbaDoCadastro = 'equipamentos' | 'categorias' | 'tipos_servico';
export type ContextoDosCadastros = {
  aba: AbaDoCadastro; setAba: (a: AbaDoCadastro) => void; erro: string; tentarDeNovo: () => void;
  equipamentos: EquipamentoSac[]; novoEquip: string; setNovoEquip: (v: string) => void; salvarEquip: () => void; alternarEquip: (e: EquipamentoSac) => void;
  categorias: CategoriaSac[]; novaCat: { nome: string; tem_despesas: boolean }; setNovaCat: React.Dispatch<React.SetStateAction<{ nome: string; tem_despesas: boolean }>>; salvarCat: () => void; alternarCat: (c: CategoriaSac) => void;
  editCat: CategoriaSac | null; setEditCat: React.Dispatch<React.SetStateAction<CategoriaSac | null>>; salvarEdicao: () => void;
  tipos: TipoServicoSac[]; novoTipo: string; setNovoTipo: (v: string) => void; salvarTipo: () => void; alternarTipo: (t: TipoServicoSac) => void; ehTipoDoSistema: (t: TipoServicoSac) => boolean;
};

export const BarraDosCadastros = ({ ctx }: { ctx: ContextoDosCadastros }) => (
  <div className="acn-pcp-topo">
    <BarraVn>
      <Chips ativo={ctx.aba} onChange={id => ctx.setAba(id as AbaDoCadastro)} rotulo="Cadastro" itens={[
        { id: 'equipamentos', rotulo: 'Equipamentos' }, { id: 'categorias', rotulo: 'Categorias (Tipo Projeto)' }, { id: 'tipos_servico', rotulo: 'Tipos de Serviço' },
      ]} />
    </BarraVn>
  </div>
);

const Situacao = ({ ativo, a = 'o' }: { ativo: boolean | null; a?: string }) => <Selo familia={ativo ? 'ok' : 'neutro'} ponto={false}>{ativo ? 'Ativ' : 'Inativ'}{a}</Selo>;
const Alternar = ({ ativo, onClick }: { ativo: boolean | null; onClick: () => void }) => <Botao pequeno variante="secundario" onClick={onClick}>{ativo ? 'Desativar' : 'Ativar'}</Botao>;
const aoEnter = (f: () => void) => (e: React.KeyboardEvent) => { if (e.key === 'Enter') f(); };
/** Uma lista curta: o campo de adicionar, a tabela e a frase de quando não há nada. */
function Quadro({ titulo, adicionar, colunas, vazio, children }: { titulo: string; adicionar: React.ReactNode; colunas: string[]; vazio: string; children: React.ReactNode[] }) {
  return (
    <CartaoVn titulo={titulo} className="acn-sacv-cad">
      <div className="acn-sacv-adicionar" data-acn-nao-suja="">{adicionar}</div>
      <div className="acn-rolagem">
        <table className="acn-tabela">
          <thead><tr>{colunas.map(c => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>{children.length ? children : <tr><td colSpan={colunas.length}><div className="acn-empty">{vazio}</div></td></tr>}</tbody>
        </table>
      </div>
    </CartaoVn>
  );
}

export function CadastrosDoSac({ ctx, agenda }: { ctx: ContextoDosCadastros; agenda: React.ReactNode }) {
  const { editCat, setEditCat } = ctx;
  return (
    <div className="acn-sacv-pagina">
      {agenda}
      {ctx.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={ctx.tentarDeNovo}>Tentar de novo</Botao>}>Não foi possível ler os cadastros ({ctx.erro}). Isso não quer dizer que não haja nada cadastrado.</Faixa>}
      {ctx.aba === 'equipamentos' && (
        <Quadro titulo="Tipos de Equipamento" colunas={['Nome', 'Status', 'Ação']} vazio={ctx.erro ? 'Não lido.' : 'Nenhum equipamento cadastrado.'} adicionar={<>
          <input className="acn-input" aria-label="Nome do equipamento" placeholder="Nome do equipamento..." value={ctx.novoEquip} onChange={e => ctx.setNovoEquip(e.target.value)} onKeyDown={aoEnter(ctx.salvarEquip)} />
          <Botao variante="primario" icone={mdiPlus} onClick={ctx.salvarEquip}>Adicionar</Botao>
        </>}>
          {ctx.equipamentos.map(e => (
            <tr key={e.id} className={e.ativo ? '' : 'acn-linha-inativa'}><td className="acn-forte">{e.nome}</td><td><Situacao ativo={e.ativo} /></td><td><Alternar ativo={e.ativo} onClick={() => ctx.alternarEquip(e)} /></td></tr>
          ))}
        </Quadro>
      )}
      {ctx.aba === 'categorias' && (
        <Quadro titulo="Categorias (Tipos de Projeto)" colunas={['Nome', 'Despesas de Campo', 'Status', 'Ações']} vazio={ctx.erro ? 'Não lida.' : 'Nenhuma categoria.'} adicionar={<>
          <input className="acn-input" aria-label="Nome da Categoria" placeholder="Ex: Serviço de Emergência..." value={ctx.novaCat.nome} onChange={e => ctx.setNovaCat(f => ({ ...f, nome: e.target.value }))} />
          <label className="acn-sacv-check"><input type="checkbox" checked={ctx.novaCat.tem_despesas} onChange={e => ctx.setNovaCat(f => ({ ...f, tem_despesas: e.target.checked }))} /><span>Exibe despesas de campo (Serviço Externo)</span></label>
          <Botao variante="primario" icone={mdiPlus} onClick={ctx.salvarCat}>Adicionar</Botao>
        </>}>
          {ctx.categorias.map(c => {
            const editando = editCat?.id === c.id;
            return (
              <tr key={c.id} className={c.ativo || editando ? '' : 'acn-linha-inativa'}>
                <td className={editando ? '' : 'acn-forte'}>{editando ? <input className="acn-input" aria-label="Novo nome da categoria" value={editCat.nome} onChange={e => setEditCat(f => ({ ...f!, nome: e.target.value }))} /> : c.nome}</td>
                <td>{editando
                  ? <label className="acn-sacv-check"><input type="checkbox" checked={!!editCat.tem_despesas} onChange={e => setEditCat(f => ({ ...f!, tem_despesas: e.target.checked }))} /><span>Sim</span></label>
                  : c.tem_despesas ? <Selo familia="info" ponto={false}><Icone path={mdiCarOutline} size={13} /> SIM</Selo> : <span className="acn-fraco">—</span>}</td>
                <td><Situacao ativo={c.ativo} a="a" /></td>
                <td><div className="acn-acoes-linha">
                  {editando ? <><Botao pequeno variante="primario" onClick={ctx.salvarEdicao}>Salvar</Botao><Botao pequeno onClick={() => setEditCat(null)}>Cancelar</Botao></>
                    : <Botao pequeno icone={mdiPencilOutline} onClick={() => setEditCat({ ...c })}>Editar</Botao>}
                  <Alternar ativo={c.ativo} onClick={() => ctx.alternarCat(c)} />
                </div></td>
              </tr>
            );
          })}
        </Quadro>
      )}
      {ctx.aba === 'tipos_servico' && (
        <Quadro titulo="Tipos de Serviço" colunas={['Nome', 'Status', 'Ação']} vazio={ctx.erro ? 'Não lido.' : 'Nenhum tipo de serviço cadastrado. Avise a TI.'} adicionar={<>
          <input className="acn-input" aria-label="Nome do tipo de serviço" placeholder="Nome do tipo de serviço..." value={ctx.novoTipo} onChange={e => ctx.setNovoTipo(e.target.value)} onKeyDown={aoEnter(ctx.salvarTipo)} />
          <Botao variante="primario" icone={mdiPlus} onClick={ctx.salvarTipo}>Adicionar</Botao>
        </>}>
          {ctx.tipos.map(t => (
            <tr key={t.id} className={t.ativo ? '' : 'acn-linha-inativa'}><td className="acn-forte">{t.nome}</td><td><Situacao ativo={t.ativo} /></td>
              <td>{t.ativo && ctx.ehTipoDoSistema(t)
                ? <Selo familia="info" ponto={false} title="O sistema reconhece a OS de garantia por este nome: não pode ser desativado">Tipo do sistema</Selo>
                : <Alternar ativo={t.ativo} onClick={() => ctx.alternarTipo(t)} />}</td></tr>
          ))}
        </Quadro>
      )}
    </div>
  );
}
