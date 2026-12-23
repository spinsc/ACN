// A tela do sinal da estrutura (3.1): o gancho que lê quando a lista (ou a venda, o carro, a `versao`) muda, e as linhas vermelhas e âmbar na OP.
import { useEffect, useState } from 'react';
import { intervaloVisivel } from './IntervaloVisivel';
import { lerSinaisDaEstrutura } from './SinaisDaEstruturaDados';
import { lerFoto } from './BomDefasada';
import { assinaturaDaEstrutura, textosDoSinal, resumoDoLote, type OpDoSinal, type Sinal } from './SinaisDaEstrutura';

export function useSinaisDaEstrutura(ops: readonly OpDoSinal[], versao = 0): { sinais: Map<string, Sinal>; erro: string } {
  const [estado, setEstado] = useState<{ sinais: Map<string, Sinal>; erro: string }>({ sinais: new Map(), erro: '' });
  // a resposta pode ter sido dada em outro computador: relê de 10 em 10 minutos (a mesma validade da base), só com a aba à vista
  const [rodada, setRodada] = useState(0);
  useEffect(() => { const t = intervaloVisivel(() => setRodada((r) => r + 1), 10 * 60 * 1000); return () => clearInterval(t); }, []);
  const chave = ops.map((o) => `${o.id}|${o.veiculo_id || ''}|${o.itens_vendidos === undefined ? '' : assinaturaDaEstrutura(o)}|${lerFoto(o.bom_estrutura)?.em || ''}|${Array.isArray(o.bom_itens) ? o.bom_itens.length : 0}`).join(';');
  useEffect(() => {
    let vivo = true;
    lerSinaisDaEstrutura(ops).then((r) => { if (vivo) setEstado(r); });
    return () => { vivo = false; };
  }, [chave, versao, rodada]);
  return estado;
}

export function SeloDaEstrutura({ sinal }: { sinal?: Sinal | null }) {
  const textos = textosDoSinal(sinal);
  if (!textos.length) return null;
  return (
    <div className="acn-pcp-estrutura" data-teste="estrutura">
      {textos.map((t) => <span key={t.texto} className={t.grave ? 'acn-txt-erro' : 'acn-txt-atencao'} title={t.detalhe}>{t.texto}</span>)}
    </div>
  );
}

export function SeloDaEstruturaDoLote({ sinais }: { sinais: (Sinal | undefined)[] }) {
  const r = resumoDoLote(sinais);
  if (!r.unidades) return null;
  return (
    <div className="acn-pcp-estrutura" data-teste="estrutura-lote">
      <span className={r.grave ? 'acn-txt-erro' : 'acn-txt-atencao'}>{r.unidades === 1 ? '1 unidade com ponto na estrutura' : `${r.unidades} unidades com ponto na estrutura`} (abra o lote)</span>
    </div>
  );
}
