// Os seriais dentro da janela do frete e da retirada (16/12/2026): a própria peça lê quando a janela abre (as listas e o quadro não carregam serial nenhum).
import React, { useCallback, useEffect, useState } from 'react';
import { Botao, Faixa } from './Interface';
import { SeriaisDaOp } from './SeriaisDaOp';
import { lerSeriaisDaCarga, type AlvoDosSeriais } from './SeriaisDaOpDados';
import { rotuloDosSeriais, type SeriaisDoFrete } from './SeriaisDaOpRegras';

export function SeriaisDaCarga({ opl_id, frete_id, remessa_id, conferir = false }: AlvoDosSeriais & { conferir?: boolean }) {
  const [lido, setLido] = useState<{ seriais: SeriaisDoFrete | null; erro: string | null }>({ seriais: null, erro: null });
  const [vez, setVez] = useState(0);
  const tentarDeNovo = useCallback(() => setVez(v => v + 1), []);

  useEffect(() => {
    let vale = true;
    setLido({ seriais: null, erro: null });
    lerSeriaisDaCarga({ opl_id, frete_id, remessa_id }).then(r => { if (vale) setLido(r); });
    return () => { vale = false; };
  }, [opl_id, frete_id, remessa_id, vez]);

  if (lido.erro) {
    return (
      <Faixa tom="erro" acao={<Botao pequeno onClick={tentarDeNovo}>Tentar de novo</Botao>}>
        Não foi possível ler os seriais ({lido.erro}). Isso não quer dizer que não haja serial: abra a OP para conferir.
      </Faixa>
    );
  }
  if (!lido.seriais) return null;
  // "confira o que sai" só quando a lista é exatamente a da carga
  const rotulo = rotuloDosSeriais(lido.seriais) + (conferir && !lido.seriais.remessaSemSerial ? ' (confira o que sai)' : '');
  return <SeriaisDaOp texto={lido.seriais.texto} rotulo={rotulo} />;
}
