// Fotos e vídeos de um compromisso do Calendário (pedido do usuário em 07/12/2026): o campo para escolher, o envio e a exibição.
// Usado nas duas telas que criam compromisso: o Calendário (painel do dia) e a agenda do topo dos setores. Os arquivos vão para o bucket privado.
import React, { useRef, useState } from 'react';
import { enviarArquivoPrivado } from './ArquivoPrivado';
import { ImagemPrivada, LinkDeArquivo, GrupoDeArquivos, BotaoBaixarArquivo } from './ArquivoPrivadoTela';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { nomeSeguroDeArquivo } from './FormatosArquivo';
import { Botao, Faixa } from './Interface';
import { mdiClose, mdiImageOutline, mdiPaperclip, mdiVideoOutline } from '@mdi/js';
import Icone from './Icone';
import { ACEITA_NO_CAMPO, MAXIMO_DE_ANEXOS, conferirEscolha, especieDoAnexo, lerAnexos, tamanhoBR, temMiniatura, type AnexoDaAgenda } from './AgendaAnexosRegras';

// `vn`: desenhos no lugar das figurinhas, para a tela no visual novo. O Calendário ainda não migrou e segue como estava (PLANO_VISUAL_NOVO.md, etapa 25).
const marca = (a: { nome?: string; tipo?: string }, vn?: boolean) => {
  const video = especieDoAnexo(a) === 'video';
  return vn ? <Icone path={video ? mdiVideoOutline : mdiImageOutline} size={15} /> : video ? '🎬' : '🖼️';
};

/**
 * Envia os arquivos escolhidos, um de cada vez, e para no primeiro que falhar. Devolve o que já subiu e o que sobrou, para quem chama guardar os dois:
 * tentando de novo, o que já subiu não é enviado outra vez.
 */
export async function enviarAnexosDaAgenda(novos: File[]): Promise<{ enviados: AnexoDaAgenda[]; sobraram: File[]; erro: string }> {
  const enviados: AnexoDaAgenda[] = [];
  for (let i = 0; i < novos.length; i++) {
    const f = novos[i];
    const caminho = `agenda/${Date.now()}_${Math.random().toString(36).slice(2, 8)}/${nomeSeguroDeArquivo(f.name)}`;
    const { valor, erro } = await enviarArquivoPrivado(caminho, f, f.type || undefined);
    if (!valor) return { enviados, sobraram: novos.slice(i), erro: `Não foi possível enviar "${f.name}": ${explicarErroDeEnvio(erro, f)}` };
    enviados.push({ nome: f.name, arquivo: valor, tipo: f.type, tamanho: f.size });
  }
  return { enviados, sobraram: [], erro: '' };
}

/** O campo do formulário: `anexos` já estão guardados; `novos` sobem na hora de salvar. */
export function CampoDeAnexos({ anexos, novos, onAnexos, onNovos, desativado, vn }: {
  anexos: AnexoDaAgenda[]; novos: File[];
  onAnexos: (lista: AnexoDaAgenda[]) => void; onNovos: (lista: File[]) => void; desativado?: boolean; vn?: boolean;
}) {
  const campo = useRef<HTMLInputElement>(null);
  const [recusas, setRecusas] = useState<string[]>([]);

  const escolher = (e: React.ChangeEvent<HTMLInputElement>) => {
    const escolhidos = Array.from(e.target.files || []);
    e.target.value = '';   // escolher o mesmo arquivo de novo precisa voltar a disparar
    const r = conferirEscolha(anexos.length + novos.length, escolhidos);
    setRecusas(r.recusas);
    if (r.aceitos.length) onNovos([...novos, ...r.aceitos]);
  };

  const linhas = [
    ...anexos.map(a => ({ chave: a.arquivo, guardado: a.arquivo as string | null, nome: a.nome, tipo: a.tipo, tamanho: a.tamanho, tirar: () => onAnexos(anexos.filter(x => x !== a)) })),
    ...novos.map((f, i) => ({ chave: 'novo' + i + f.name, guardado: null as string | null, nome: f.name, tipo: f.type, tamanho: f.size, tirar: () => onNovos(novos.filter(x => x !== f)) })),
  ];

  return (
    <div className="acn-agan-campo">
      <input ref={campo} type="file" accept={ACEITA_NO_CAMPO} multiple hidden onChange={escolher} aria-label="Fotos e vídeos do compromisso" />
      <Botao pequeno icone={vn ? mdiPaperclip : undefined} onClick={() => campo.current?.click()} disabled={desativado || linhas.length >= MAXIMO_DE_ANEXOS}>{vn ? '' : '📎 '}Anexar fotos ou vídeos</Botao>
      <div className="acn-ajuda">Até {MAXIMO_DE_ANEXOS} arquivos, de 50 MB cada.</div>
      {recusas.length > 0 && <Faixa tom="erro">{recusas.map(r => <div key={r}>{r}</div>)}</Faixa>}
      {linhas.length > 0 && (
        <ul className="acn-agan-escolhidos">
          {linhas.map(l => (
            <li key={l.chave}>
              <span className="acn-agan-nome">{marca(l, vn)}{vn ? '' : ' '}{l.nome}</span>
              <span className="acn-ajuda">{l.tamanho ? tamanhoBR(l.tamanho) : ''}</span>
              <BotaoBaixarArquivo valor={l.guardado} nome={l.nome} />
              <Botao pequeno variante="perigo-sec" onClick={l.tirar} disabled={desativado} title={'Tirar ' + l.nome} aria-label={'Tirar ' + l.nome} icone={vn ? mdiClose : undefined}>{vn ? undefined : '✕'}</Botao>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Os anexos de um compromisso já salvo: foto vira miniatura; vídeo (e foto que o navegador não desenha) aparece pelo nome. O clique abre em outra aba. */
export function AnexosDoCompromisso({ valor, vn }: { valor: unknown; vn?: boolean }) {
  const anexos = lerAnexos(valor);
  if (!anexos.length) return null;
  return (
    <GrupoDeArquivos zip="Anexos do compromisso">
    <div className="acn-agan-lista">
      {anexos.map(a => (
        <LinkDeArquivo nome={a.nome} foto={temMiniatura(a)} key={a.arquivo} valor={a.arquivo} className={temMiniatura(a) ? 'acn-agan-mini' : 'acn-agan-ficha'} title={'Abrir ' + a.nome}>
          {temMiniatura(a) ? <ImagemPrivada valor={a.arquivo} alt={a.nome} /> : <>{marca(a, vn)}{vn ? '' : ' '}{a.nome}</>}
        </LinkDeArquivo>
      ))}
    </div>
    </GrupoDeArquivos>
  );
}
