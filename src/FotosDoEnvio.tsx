// Fotos da mercadoria enviada (pedido do Almoxarifado, 07/12/2026): o campo da embalagem e do complemento, o envio e o quadro "Fotos do envio" da OP.
// As fotos são anexos da própria OP (`opl_anexos`, tipo `foto_envio`), no bucket privado: aparecem na OP para Comercial, Logística e Fiscal.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { mdiCameraOutline, mdiClose } from '@mdi/js';
import { bancoOp as supabase } from './banco';
import { enviarArquivoPrivado } from './ArquivoPrivado';
import { ImagemPrivada, LinkDeArquivo, GrupoDeArquivos } from './ArquivoPrivadoTela';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { nomeSeguroDeArquivo } from './FormatosArquivo';
import { confirmarRemocao } from './Feedback';
import { Botao, Faixa } from './Interface';
import { ehAdminOuGerente } from './utils/permissoes';
import { MAXIMO_DE_FOTOS, TIPO_FOTO_ENVIO, conferirFotos, nomeDaFoto } from './FotosDoEnvioRegras';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';
import type { Livre } from './LivreTipos';

/**
 * Sobe as fotos e as registra na OP, uma de cada vez; uma falha não impede as outras. Devolve a frase com o que NÃO entrou, ou vazio.
 * Quem chama já gravou o envio: foto que falha nunca desfaz nem trava a embalagem.
 */
export async function enviarFotosDoEnvio(opl: { id: string; opl: string }, fotos: File[], { setor, usuario, rotulo }: { setor: string; usuario?: UsuarioLogado | null; rotulo?: string }): Promise<string> {
  const falhas: string[] = [];
  const pasta = String(opl.opl || opl.id).replace(/[^a-zA-Z0-9-]/g, '_');
  for (const f of fotos) {
    const caminho = `opl-anexos/${pasta}/${Date.now()}_${Math.random().toString(36).slice(2, 6)}_${nomeSeguroDeArquivo(f.name)}`;
    const { valor, erro } = await enviarArquivoPrivado(caminho, f, f.type || undefined);
    if (!valor) { falhas.push(`${f.name}: ${explicarErroDeEnvio(erro, f)}`); continue; }
    const { error } = await supabase.from('opl_anexos').insert([{
      opl_id: opl.id, opl_numero: opl.opl, setor, tipo: TIPO_FOTO_ENVIO, nome: nomeDaFoto(f.name, rotulo), url: valor, criado_por: usuario?.nome || usuario?.email || null,
    }]);
    if (error) falhas.push(`${f.name}: a foto subiu, mas não foi registrada na OP (${error.message})`);
  }
  return falhas.length ? `Não foi possível anexar ${falhas.length} foto(s) à OP ${opl.opl}:\n${falhas.join('\n')}\n\nAbra a OP e inclua em "Fotos do envio".` : '';
}

function Miniatura({ arquivo }: { arquivo: File }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const u = URL.createObjectURL(arquivo);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [arquivo]);
  return <img src={url || undefined} alt={arquivo.name} />;
}

/** O campo das janelas de embalagem e de complemento: as fotos escolhidas só sobem quando o envio é registrado. */
export function CampoFotosDoEnvio({ fotos, onChange, desativado, semTitulo }: { fotos: File[]; onChange: (lista: File[]) => void; desativado?: boolean; semTitulo?: boolean }) {
  const campo = useRef<HTMLInputElement>(null);
  const [recusas, setRecusas] = useState<string[]>([]);
  const escolher = (e: React.ChangeEvent<HTMLInputElement>) => {
    const r = conferirFotos(fotos.length, Array.from(e.target.files || []));
    e.target.value = '';
    setRecusas(r.recusas);
    if (r.aceitas.length) onChange([...fotos, ...r.aceitas]);
  };
  return (
    <div className="acn-fenv" data-teste="fotos-do-envio">
      {/* 4.1 (15/12/2026): na janela de embalar o título é o do passo "Fotos", então o campo vem sem o dele */}
      {!semTitulo && <div className="acn-quadro-titulo">Fotos da mercadoria (opcional)</div>}
      <input ref={campo} type="file" accept="image/*" multiple hidden onChange={escolher} aria-label="Fotos da mercadoria enviada" />
      <Botao pequeno icone={mdiCameraOutline} disabled={desativado || fotos.length >= MAXIMO_DE_FOTOS} onClick={() => campo.current?.click()}>Anexar fotos</Botao>
      <div className="acn-ajuda">Até {MAXIMO_DE_FOTOS} fotos. Quem fotografa pelo celular também pode incluir depois, abrindo a OP.</div>
      {recusas.length > 0 && <Faixa tom="erro">{recusas.map(r => <div key={r}>{r}</div>)}</Faixa>}
      {fotos.length > 0 && (
        <div className="acn-fenv-grade">
          {fotos.map((f, i) => (
            <figure key={i + f.name} className="acn-fenv-item">
              <div className="acn-fenv-mini"><Miniatura arquivo={f} /></div>
              <figcaption>{f.name}</figcaption>
              <Botao pequeno variante="perigo-sec" icone={mdiClose} className="acn-fenv-x" disabled={desativado} onClick={() => onChange(fotos.filter(x => x !== f))} aria-label={'Tirar ' + f.name} title={'Tirar ' + f.name} />
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * O quadro "Fotos do envio" da janela da OP: mostra as fotos e deixa incluir mais (é por aqui que quem fotografou no celular anexa depois).
 * Tirar uma foto: quem a pôs, Admin e gerentes. Leitura recusada nunca vale como "sem fotos".
 */
export function FotosDoEnvioDaOp({ opl, usuario }: { opl: Opl; usuario?: UsuarioLogado | null }) {
  const [fotos, setFotos] = useState<Livre[]>([]);
  const [erro, setErro] = useState('');
  const [lendo, setLendo] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [recusas, setRecusas] = useState<string[]>([]);
  const campo = useRef<HTMLInputElement>(null);

  const ler = useCallback(async () => {
    const { data, error } = await supabase.from('opl_anexos').select('*').eq('opl_id', opl.id).eq('tipo', TIPO_FOTO_ENVIO).order('criado_em', { ascending: true });
    setErro(error ? error.message : '');
    if (!error) setFotos(data || []);
    setLendo(false);
  }, [opl.id]);
  useEffect(() => { ler(); }, [ler]);

  const incluir = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const r = conferirFotos(0, Array.from(e.target.files || []));
    e.target.value = '';
    setRecusas(r.recusas);
    if (!r.aceitas.length) return;
    setEnviando(true);
    const falha = await enviarFotosDoEnvio({ id: opl.id, opl: opl.opl }, r.aceitas, { setor: usuario?.perfil || 'OP', usuario });
    await ler();
    setEnviando(false);
    if (falha) alert(falha);
  };

  const tirar = async (f: Livre) => {
    if (!await confirmarRemocao('esta foto do envio')) return;
    const { data, error } = await supabase.from('opl_anexos').delete().eq('id', f.id).select('id');
    if (error || !data?.length) alert('Não foi possível tirar a foto: ' + (error?.message || 'ela não foi encontrada') + '.');
    await ler();
  };

  return (
    <div className="acn-fenv" data-teste="fotos-do-envio-op">
      {erro && <div className="acn-opl-aviso erro">Não foi possível ler as fotos do envio ({erro}). Isso não quer dizer que não existam.</div>}
      {!erro && !lendo && fotos.length === 0 && <div className="acn-ajuda">Nenhuma foto do envio.</div>}
      {fotos.length > 0 && (
        <GrupoDeArquivos zip="Fotos do envio">
        <div className="acn-fenv-grade">
          {fotos.map(f => (
            <figure key={f.id} className="acn-fenv-item">
              <LinkDeArquivo nome={f.nome} foto valor={f.url} className="acn-fenv-mini" title={'Abrir ' + f.nome}><ImagemPrivada valor={f.url} alt={f.nome} /></LinkDeArquivo>
              <figcaption>{f.nome}<br />{[f.criado_por, f.criado_em ? new Date(f.criado_em).toLocaleDateString('pt-BR') : ''].filter(Boolean).join(' · ')}</figcaption>
              {(ehAdminOuGerente(usuario) || (!!usuario?.nome && f.criado_por === usuario.nome)) && (
                <Botao pequeno variante="perigo-sec" icone={mdiClose} className="acn-fenv-x" onClick={() => tirar(f)} aria-label={'Tirar ' + f.nome} title="Tirar esta foto" />
              )}
            </figure>
          ))}
        </div>
        </GrupoDeArquivos>
      )}
      <input ref={campo} type="file" accept="image/*" multiple hidden onChange={incluir} aria-label="Incluir fotos do envio" />
      <Botao pequeno icone={mdiCameraOutline} disabled={enviando} onClick={() => campo.current?.click()}>{enviando ? 'Enviando fotos...' : 'Incluir fotos'}</Botao>
      {recusas.length > 0 && <Faixa tom="erro">{recusas.map(r => <div key={r}>{r}</div>)}</Faixa>}
    </div>
  );
}
