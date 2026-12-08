// Peças de tela para arquivo do bucket privado (Etapa 17, onda 5b e fatias do plano do bucket privado, 26/11/2026). A regra e o endereço assinado estão em ArquivoPrivado.ts.
// 08/12/2026: todo link de arquivo ganha o botão Baixar, e a lista dentro de `GrupoDeArquivos` ganha o "Baixar todos".
import React, { createContext, useCallback, useContext, useEffect, useId, useState } from 'react';
import { mdiDownload, mdiFolderDownloadOutline, mdiLoading } from '@mdi/js';
import { Botao } from './Interface';
import { useUrlDoArquivo, abrirArquivo } from './ArquivoPrivado';
import { baixarArquivo, baixarVarios, type ArquivoParaBaixar } from './ArquivoBaixar';
import { nomeParaBaixar } from './ArquivoBaixarRegras';

/** <img> de um arquivo guardado no banco (privado ou comum). Enquanto o endereço assinado não chega, mostra "…"; se não dá para abrir, "imagem indisponível". */
export function ImagemPrivada({ valor, alt, className, ...resto }: { valor: string | null | undefined; alt?: string; className?: string; [k: string]: unknown }) {
  const url = useUrlDoArquivo(valor);
  if (url === undefined) return <span className="acn-fraco" aria-busy="true">…</span>;
  if (!url) return <span className="acn-fraco">imagem indisponível</span>;
  return <img src={url} alt={alt || ''} className={className} {...resto} />;
}

type Registrar = (id: string, item: ArquivoParaBaixar | null) => void;
const GrupoContexto = createContext<Registrar | null>(null);

/**
 * Envolve uma lista de arquivos: com dois ou mais na tela, mostra "Baixar todos" (um ZIP com o nome `zip`). A lista não precisa informar nada:
 * cada botão Baixar de dentro se apresenta sozinho, então o filtro da tela vale (baixa o que está aparecendo).
 */
export function GrupoDeArquivos({ zip, children }: { zip?: string | null; children: React.ReactNode }) {
  const [itens, setItens] = useState<Map<string, ArquivoParaBaixar>>(() => new Map());
  const [feitos, setFeitos] = useState<number | null>(null);
  const registrar = useCallback<Registrar>((id, item) => setItens(antes => {
    const depois = new Map(antes);
    if (item) depois.set(id, item); else depois.delete(id);
    return depois;
  }), []);
  const unicos = [...new Map([...itens.values()].map(i => [i.valor, i])).values()];
  const baixar = async () => {
    if (feitos !== null) return;
    setFeitos(0);
    try { await baixarVarios(unicos, zip || 'arquivos', setFeitos); } finally { setFeitos(null); }
  };
  return (
    <GrupoContexto.Provider value={registrar}>
      {unicos.length > 1 && (
        <div className="acn-arq-todos">
          <Botao pequeno icone={feitos === null ? mdiFolderDownloadOutline : mdiLoading} disabled={feitos !== null} onClick={baixar} data-teste="baixar-todos">
            {feitos === null ? `Baixar todos (${unicos.length})` : `Baixando ${feitos} de ${unicos.length}…`}
          </Botao>
        </div>
      )}
      {children}
    </GrupoContexto.Provider>
  );
}

/** O botão Baixar de um arquivo. Com `texto` vira botão escrito; sem, é só o ícone. */
export function BotaoBaixarArquivo({ valor, nome, texto, className }: { valor: string | null | undefined; nome?: string | null; texto?: string; className?: string }) {
  const registrar = useContext(GrupoContexto);
  const id = useId();
  const [baixando, setBaixando] = useState(false);
  useEffect(() => {
    if (!registrar || !valor) return;
    registrar(id, { valor, nome });
    return () => registrar(id, null);
  }, [registrar, id, valor, nome]);
  if (!valor) return null;
  const rotulo = `Baixar ${nomeParaBaixar(nome, valor)}`;
  const baixar = async (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();   // o botão pode estar dentro de um cartão ou linha clicável
    if (baixando) return;
    setBaixando(true);
    try { await baixarArquivo(valor, nome); } finally { setBaixando(false); }
  };
  return (
    <Botao pequeno variante={texto ? 'secundario' : 'discreto'} icone={baixando ? mdiLoading : mdiDownload} className={'acn-arq-baixar' + (className ? ' ' + className : '')}
      disabled={baixando} onClick={baixar} title={rotulo} aria-label={rotulo} data-teste="baixar-arquivo">
      {texto}
    </Botao>
  );
}

type PropsDoLink = {
  valor: string | null | undefined; children: React.ReactNode;
  /** o nome com que o arquivo é baixado */ nome?: string | null;
  /** sem o botão Baixar ao lado (quando a tela põe o botão em outro lugar) */ semBaixar?: boolean;
  /** miniatura: o Baixar fica no canto da imagem */ foto?: boolean;
  /** o link ocupa o resto da linha */ cheio?: boolean;
  [k: string]: unknown;
};

/** Link que abre um arquivo (privado ou comum) em aba nova, pedindo o endereço assinado na hora do clique, com o Baixar ao lado. Aceita className, style, title, aria-label e o resto dos atributos de <a>. */
export function LinkDeArquivo({ valor, children, nome, semBaixar, foto, cheio, ...resto }: PropsDoLink) {
  if (!valor) return null;
  const link = (
    <a href="#" {...resto} onClick={(e) => { e.preventDefault(); abrirArquivo(valor); }}>
      {children}
    </a>
  );
  if (semBaixar) return link;
  return (
    <span className={'acn-arq' + (foto ? ' acn-arq-foto' : '') + (cheio ? ' acn-arq-cheio' : '')}>
      {link}
      <BotaoBaixarArquivo valor={valor} nome={nome} />
    </span>
  );
}
