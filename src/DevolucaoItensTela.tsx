// PCP 3.5 (23/12/2026): o campo "Quais itens?" da janela de devolver a OP. Opcional, nunca trava a devolução: a pessoa marca os itens da lista da OP que estavam errados e, para o item que
// FALTAVA (que por isso não está na lista), procura no cadastro. As regras (a lista, a chave, o que vai ao banco) estão em DevolucaoItens.ts.
import React, { useMemo, useState } from 'react';
import { SelectMultiplo, Botao } from './Interface';
import { BuscaCadastro, type SugestaoDoCadastro } from './DemandaItens';
import { chaveDoItemDaDevolucao, itensDaListaDaOp, MAXIMO_DE_ITENS_NA_DEVOLUCAO, rotuloDoItem, type ItemDaDevolucao } from './DevolucaoItens';

export function ItensDaDevolucao({ bom, itens, onChange }: { bom: unknown; itens: ItemDaDevolucao[]; onChange: (v: ItemDaDevolucao[]) => void }) {
  const lista = useMemo(() => itensDaListaDaOp(bom), [bom]);
  const chavesDaLista = useMemo(() => new Set(lista.map((i) => i.chave)), [lista]);
  const [busca, setBusca] = useState('');
  const daLista = itens.filter((i) => chavesDaLista.has(i.chave));
  const doCadastro = itens.filter((i) => !chavesDaLista.has(i.chave));

  const escolherDaLista = (chaves: string[]) => {
    const marcados = lista.filter((i) => chaves.includes(i.chave));
    onChange([...marcados, ...doCadastro].slice(0, MAXIMO_DE_ITENS_NA_DEVOLUCAO));
  };
  const acrescentarDoCadastro = (s: SugestaoDoCadastro) => {
    const novo: ItemDaDevolucao = { chave: chaveDoItemDaDevolucao(s.tipo === 'item' ? s.id : null, s.nome), item_id: s.tipo === 'item' ? s.id : null, nome: s.nome, codigo: s.codigo || null };
    setBusca('');
    if (itens.some((i) => i.chave === novo.chave)) return;
    onChange([...itens, novo].slice(0, MAXIMO_DE_ITENS_NA_DEVOLUCAO));
  };
  const tirar = (chave: string) => onChange(itens.filter((i) => i.chave !== chave));

  return (
    <div className="acn-dvo-itens" data-teste="dvo-itens">
      <label className="acn-label">Quais itens? <span className="acn-fraco">(opcional)</span></label>
      <div className="acn-ajuda">Ajuda o PCP a corrigir a estrutura do veículo. Marque os itens da lista que estavam errados; o que FALTAVA na lista procure no cadastro.</div>
      {lista.length > 0 && (
        <SelectMultiplo rotulo="Itens da lista da OP" placeholder="Itens da lista desta OP…" opcoes={lista.map((i) => ({ valor: i.chave, rotulo: rotuloDoItem(i) }))} valores={daLista.map((i) => i.chave)} onChange={escolherDaLista} />
      )}
      <BuscaCadastro valor={busca} onTexto={setBusca} onEscolher={acrescentarDoCadastro} placeholder="Item que faltava (procure no cadastro)…" />
      {doCadastro.length > 0 && (
        <div className="acn-selos" data-teste="dvo-itens-do-cadastro">
          {doCadastro.map((i) => (
            <span key={i.chave} className="acn-selmulti-tag">{rotuloDoItem(i)} <Botao variante="discreto" pequeno aria-label={`Tirar ${i.nome}`} onClick={() => tirar(i.chave)}>×</Botao></span>
          ))}
        </div>
      )}
    </div>
  );
}
