// PCP 2.4 (17/12/2026): o quadro "Colar lista" da janela Configurar OP — colar "código;quantidade", conferir com o cadastro e jogar na BOM. Regras em ColarListaDaBom.ts.
import { useState } from 'react';
import { Botao } from './Interface';
import Icone from './Icone';
import { mdiClipboardListOutline, mdiClose } from '@mdi/js';
import { lerItensDaCarga } from './CargaDeSaldoDados';
import { explicarErroDoBanco } from './ErroDoBanco';
import { lerColado, conferirColado, avisarOQueJaEsta, paraABom, resumoDoColado, type LinhaDaBomColada, type ListaConferida } from './ColarListaDaBom';

type Modo = 'somar' | 'substituir';

/** `onJogar` devolve false quando a pessoa desiste na pergunta: o quadro continua aberto com o que foi colado. */
export function ColarListaDaBom({ bomAtual, onJogar }: { bomAtual: { item_id?: unknown; quantidade?: unknown }[]; onJogar: (linhas: LinhaDaBomColada[], modo: Modo) => Promise<boolean> }) {
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState('');
  const [lendo, setLendo] = useState(false);
  const [erro, setErro] = useState('');
  const [conferida, setConferida] = useState<ListaConferida | null>(null);
  const fechar = () => { setAberto(false); setTexto(''); setErro(''); setConferida(null); };

  const conferir = async () => {
    setErro(''); setConferida(null);
    const lida = lerColado(texto);
    if (lida.erro) { setErro(lida.erro); return; }
    setLendo(true);
    const { itens, erro: falha } = await lerItensDaCarga(lida.linhas.map((l) => l.codigo));
    setLendo(false);
    if (falha) { setErro(`Não foi possível ler o cadastro (${explicarErroDoBanco({ message: falha })}): nada foi conferido. Tente de novo.`); return; }
    setConferida(conferirColado(lida.linhas, itens));
  };

  const jogar = async (modo: Modo) => {
    if (!conferida?.prontas.length) return;
    if (await onJogar(paraABom(conferida.prontas), modo)) fechar();
  };

  if (!aberto) {
    return (
      <Botao pequeno className="acn-opit-copiar-abrir" icone={mdiClipboardListOutline} onClick={() => setAberto(true)} data-teste="colar-lista">
        Colar lista (código e quantidade)
      </Botao>
    );
  }
  const vista = conferida ? avisarOQueJaEsta(conferida, bomAtual) : null;
  return (
    <div className="acn-quadro acn-opit-quadro acn-colar" data-teste="colar-quadro">
      <div className="acn-opit-cab entre">
        <div className="acn-opit-tit"><Icone path={mdiClipboardListOutline} size={15} />Colar lista de material</div>
        <Botao variante="discreto" pequeno icone={mdiClose} title="Fechar" aria-label="Fechar" onClick={fechar} />
      </div>
      <div className="acn-ajuda">
        Copie da planilha as colunas do código e da quantidade (ou digite <b>código;quantidade</b>, uma por linha). Linha sem quantidade fica de fora.
      </div>
      <textarea className="acn-input acn-colar-texto" rows={5} value={texto} aria-label="Lista colada" placeholder={'1177;2\n305;8'} autoFocus
        onChange={(e) => { setTexto(e.target.value); setConferida(null); setErro(''); }} />
      <div className="acn-opit-botoes">
        <Botao pequeno variante={vista ? 'secundario' : 'primario'} onClick={conferir} disabled={lendo || !texto.trim()} data-teste="colar-conferir">
          {lendo ? 'Conferindo…' : 'Conferir com o cadastro'}
        </Botao>
      </div>
      {erro && <div className="acn-colar-erro acn-txt-erro" role="alert" data-teste="colar-erro">{erro}</div>}
      {vista && (
        <div data-teste="colar-resultado">
          <div className="acn-colar-resumo">{resumoDoColado(vista)}</div>
          {vista.problemas.length > 0 && (
            <ul className="acn-colar-problemas acn-txt-erro" role="alert" data-teste="colar-problemas">
              {vista.problemas.map((p) => <li key={p.linha}>Linha {p.linha}{p.codigo ? ` (código ${p.codigo}${p.nome ? `, ${p.nome}` : ''})` : ''}: {p.motivo}</li>)}
            </ul>
          )}
          {vista.prontas.length > 0 && (
            <>
              <ul className="acn-colar-prontas" data-teste="colar-prontas">
                {vista.prontas.map((p) => (
                  <li key={p.item_id}>
                    <b>{String(p.quantidade).replace('.', ',')} {p.unidade}</b> <span className="acn-opit-cod">{p.codigo}</span> {p.nome}
                    {p.avisos.map((a) => <span key={a} className="acn-colar-aviso"> — {a}</span>)}
                  </li>
                ))}
              </ul>
              <div className="acn-opit-botoes">
                <Botao variante="primario" pequeno data-acn-altera onClick={() => jogar('somar')} data-teste="colar-somar">Somar à lista atual</Botao>
                <Botao pequeno data-acn-altera onClick={() => jogar('substituir')} data-teste="colar-substituir">Substituir a lista</Botao>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
