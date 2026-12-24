// O quadro "Entrada no estoque" da janela de receber (PLANO_ALMOXARIFADO 5.13): qual item do cadastro cada linha alimenta e quanto vale cada unidade comprada.
import { useState } from 'react';
import { BuscaCadastro } from './DemandaItens';
import { Botao, Faixa } from './Interface';
import { vaiEntrar, type Escolha, type ItemDeEstoque, type LinhaResolvida } from './RecebimentoEstoque';

const br = (n: number) => String(Math.round(n * 1000) / 1000).replace('.', ',');

export function EntradaNoEstoque({ linhas, itens, erro, desligado, onEscolher }: {
  linhas: LinhaResolvida[]; itens: Map<string, ItemDeEstoque>; erro: string; desligado?: boolean;
  onEscolher: (indice: number, escolha: Escolha) => void;
}) {
  const [buscas, setBuscas] = useState<Record<number, string>>({});
  const [aviso, setAviso] = useState('');
  if (!linhas.length) return null;
  return (
    <div className="form-group" data-teste="entrada-no-estoque">
      <label className="acn-label">Entrada no estoque</label>
      {erro && <Faixa tom="erro">Não foi possível ler o que já entrou no estoque por este pedido ({erro}). Feche a janela e tente de novo: sem essa leitura o recebimento não é salvo.</Faixa>}
      {linhas.some((l) => l.jaEntrou > 0) && <Faixa tom="erro">Este pedido já pôs material no estoque. No recebimento completo, informe em "Chegou" o total desta entrega, contando o que já tinha chegado: o sistema soma só a diferença.</Faixa>}
      {aviso && <Faixa tom="erro">{aviso}</Faixa>}
      {linhas.map((l) => {
        const item = l.itemId ? itens.get(l.itemId) : undefined;
        return (
          <div key={l.indice} className="acn-rec-est">
            <div className="acn-forte">{l.nome} · chegou {br(l.totalCompra)}</div>
            {l.fora ? (
              <div className="acn-ajuda">Não é item de estoque: nada entra no saldo.</div>
            ) : l.itemId ? (
              <>
                <div className="acn-ajuda">Item do estoque: <strong>{item?.nome || 'lendo…'}</strong>{item && !item.controla ? ' · sem controle de estoque, nada entra no saldo' : ''}</div>
                {item?.controla && (
                  <label className="acn-rec-est-conta">
                    cada 1 comprado vale
                    <input className="acn-input" inputMode="decimal" value={l.fatorTexto} disabled={desligado} aria-label={`Unidades de estoque em cada unidade comprada de ${l.nome}`}
                      onChange={(e) => onEscolher(l.indice, { fator: e.target.value })} />
                    {item.unidade} → entram <strong>{br(vaiEntrar(l))} {item.unidade}</strong>
                    {l.jaEntrou > 0 && <span className="acn-ajuda">(já tinham entrado {br(l.jaEntrou)})</span>}
                    {item.embalagem > 1 && l.fator !== item.embalagem && <Botao pequeno disabled={desligado} onClick={() => onEscolher(l.indice, { fator: String(item.embalagem) })}>Embalagem de {item.embalagem}</Botao>}
                  </label>
                )}
              </>
            ) : (
              <BuscaCadastro valor={buscas[l.indice] || ''} placeholder="Qual item do cadastro é este?" onTexto={(v) => setBuscas((b) => ({ ...b, [l.indice]: v }))}
                onEscolher={(s) => {
                  if (s.tipo !== 'item') { setAviso('Escolha um item do cadastro (um produto ou kit não tem saldo próprio).'); return; }
                  setAviso(''); onEscolher(l.indice, { itemId: s.id, fora: false });
                }} />
            )}
            <div className="acn-rec-est-acoes">
              {l.jaEntrou > 0 && <span className="acn-ajuda">O item não se troca depois de entrar: se estiver errado, acerte pela contagem do estoque.</span>}
              {!l.fora && !l.jaEntrou && <Botao pequeno disabled={desligado} onClick={() => onEscolher(l.indice, { fora: true })}>Não é de estoque</Botao>}
              {!l.jaEntrou && (l.fora || l.itemId) && <Botao pequeno disabled={desligado} onClick={() => { setBuscas((b) => ({ ...b, [l.indice]: '' })); onEscolher(l.indice, { itemId: null, fora: false }); }}>Trocar o item</Botao>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
