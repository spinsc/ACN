// ─────────────────────────────────────────────────────────────────────────────
// ANEXOS DA TAREFA DE ENGENHARIA
//
// Pedido do usuário em 24/09/2026. O que circula numa tarefa de engenharia é
// desenho, foto de referência e documento do que foi feito — hoje isso ia por
// fora do sistema e se perdia.
//
// Segue o caminho que o resto do sistema já usa: arquivo no bucket `acn-media`
// e a linha em `engenharia_tarefas_anexos` guardando nome, url e quem subiu.
//
// Duas regras combinadas no mesmo dia:
//   • apagar é de quem anexou e do gestor da Engenharia, e mais ninguém —
//     quem subiu sabe se errou o arquivo, os outros não;
//   • tarefa concluída continua aceitando anexo, porque o desenho e a foto do
//     resultado costumam aparecer depois que ela fecha, e obrigar a reabrir só
//     para anexar sujaria a contagem de horas.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { bancoGeral as supabase } from './banco';
import { enviarArquivoPrivado } from './ArquivoPrivado';   // 26/11/2026 (plano do bucket privado, B2)
import { LinkDeArquivo, ImagemPrivada, GrupoDeArquivos } from './ArquivoPrivadoTela';   // 26/11/2026 (plano do bucket privado, B2)
import { registrarFalhaDeEnvio, motivoDoUltimoEnvio } from './ErroDeArquivo';
import { contentTypeUpload } from './FormatosArquivo';
import { confirmar } from './Feedback';
import { ehGestorEngenharia } from './HorasExtras';
import { Botao, Faixa } from './Interface';
import { JanelaVn } from './VisualNovoJanela';
import Icone from './Icone';
import './horastarefas.css';
import { mdiPlus, mdiFileDocumentOutline } from '@mdi/js';
import type { Livre } from './LivreTipos';

const fmtDT = (v: string) =>
  v ? new Date(v).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';

const fmtTam = (n: unknown) => {
  const b = Number(n) || 0;
  if (!b) return '';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)} KB`;
  return `${(b / 1024 / 1024).toFixed(1)} MB`;
};

/** Nome de arquivo que o storage aceita sem reclamar de acento e espaço. */
function nomeSeguro(nome: string): string {
  const ponto = nome.lastIndexOf('.');
  const ext = ponto >= 0 ? nome.slice(ponto).toLowerCase() : '';
  const base = ponto >= 0 ? nome.slice(0, ponto) : nome;
  return base.normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9_\-]/g, '_').replace(/_+/g, '_').slice(0, 80) + ext;
}

async function subirArquivo(file: File, tarefaId: string): Promise<string | null> {
  const caminho = `engenharia-tarefas/${tarefaId}/${Date.now()}_${nomeSeguro(file.name)}`;
  // Office e planilha sobem como octet-stream — ver FormatosArquivo.ts
  // bucket privado (plano do bucket privado, B2, 26/11/2026): o banco guarda "privado:<caminho>"
  const { valor, erro: error } = await enviarArquivoPrivado(caminho, file, contentTypeUpload(file));
  if (error || !valor) { console.error('Upload do anexo falhou:', error?.message); registrarFalhaDeEnvio(error, file); return null; }
  return valor;
}

/** Quem pode tirar o arquivo: quem subiu, ou o gestor da Engenharia. */
export const podeApagarAnexo = (anexo: Livre, u: Livre) =>
  ehGestorEngenharia(u) ||
  (!!anexo?.criado_por && String(anexo.criado_por).toLowerCase() === String(u?.email || '').toLowerCase());

/** Quantos anexos cada tarefa tem, numa consulta só — para o selo na lista. */
export async function contarAnexosDasTarefas(ids: string[]) {
  const mapa = new Map<string, number>();
  const limpos = (ids || []).filter(Boolean);
  if (!limpos.length) return mapa;
  const { data } = await supabase.from('engenharia_tarefas_anexos')
    .select('tarefa_id').in('tarefa_id', limpos);
  (data || []).forEach((a) => mapa.set(a.tarefa_id, (mapa.get(a.tarefa_id) || 0) + 1));
  return mapa;
}

export function ModalAnexosTarefa({ tarefa, currentUser, onClose, onMudou }: Livre) {
  const [anexos, setAnexos] = useState<Livre[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroLer, setErroLer] = useState('');   // leitura recusada não vale como "nenhum arquivo"
  const [subindo, setSubindo] = useState(0);      // quantos faltam subir
  const [arrastando, setArrastando] = useState(false);
  const refArquivo = useRef<HTMLInputElement>(null);

  const recarregar = useCallback(async () => {
    setCarregando(true);
    const { data, error } = await supabase.from('engenharia_tarefas_anexos')
      .select('*').eq('tarefa_id', tarefa.id).order('criado_em', { ascending: false });
    setErroLer(error ? error.message : '');
    if (!error) setAnexos(data || []);
    setCarregando(false);
  }, [tarefa.id]);

  useEffect(() => { recarregar(); }, [recarregar]);

  const enviar = async (lista: FileList | File[]) => {
    const arquivos = Array.from(lista || []);
    if (!arquivos.length) return;
    setSubindo(arquivos.length);
    const falhas: string[] = [];
    for (const f of arquivos) {
      const url = await subirArquivo(f, tarefa.id);
      if (!url) { falhas.push(`${f.name}: ${motivoDoUltimoEnvio()}`); setSubindo(n => n - 1); continue; }
      const { error } = await supabase.from('engenharia_tarefas_anexos').insert([{
        tarefa_id: tarefa.id,
        nome: f.name,
        url,
        tipo: f.type || null,
        tamanho: f.size || null,
        criado_por: currentUser?.email || null,
        criado_por_nome: currentUser?.nome || null,
      }]);
      if (error) falhas.push(`${f.name}: o arquivo subiu, mas não foi registrado na tarefa (${error.message})`);
      setSubindo(n => n - 1);
    }
    if (refArquivo.current) refArquivo.current.value = '';
    if (falhas.length) alert('Não foi possível anexar:\n' + falhas.join('\n'));
    await recarregar();
    onMudou?.();
  };

  const apagar = async (a: Livre) => {
    if (!podeApagarAnexo(a, currentUser)) {
      alert(`Só quem anexou (${a.criado_por_nome || a.criado_por || '—'}) ou o gestor da Engenharia pode remover este arquivo.`);
      return;
    }
    if (!await confirmar(`Remover "${a.nome}" desta tarefa?\n\nO arquivo sai da lista e ninguém mais acessa por aqui.`)) return;
    const { error } = await supabase.from('engenharia_tarefas_anexos').delete().eq('id', a.id);
    if (error) { alert('Não foi possível remover: ' + error.message); return; }
    await recarregar();
    onMudou?.();
  };

  const ehImagem = (a: Livre) => String(a.tipo || '').startsWith('image/');

  // 12e50 (09/10/2026): a janela passou para o molde das janelas do guia; a zona de soltar arquivo ganhou papel de botão e
  // teclado (Enter/Espaço), que antes só existiam para quem usa o mouse. O que a janela grava, pergunta e devolve não mudou.
  return (
    // enquanto um arquivo sobe a janela não fecha (sem o X, o clique fora também não)
    <JanelaVn tamanho="media" className="acn-tan-jan" classeFundo="acn-tan-ov" nome="Anexos da tarefa" titulo="Anexos" sub={tarefa.titulo} onFechar={subindo ? undefined : onClose}
      rodape={<Botao disabled={!!subindo} onClick={onClose}>Fechar</Botao>}>
        <p className="acn-ajuda">Desenho, foto de referência, documento do que foi feito. Remover é de quem anexou ou do gestor da Engenharia.</p>
        <div className="acn-tan-topo">
          <div
            className={'acn-tan-zona' + (arrastando ? ' arrastando' : '') + (subindo ? ' ocupado' : '')}
            role="button" tabIndex={0}
            onDragOver={e => { e.preventDefault(); setArrastando(true); }}
            onDragLeave={() => setArrastando(false)}
            onDrop={e => { e.preventDefault(); setArrastando(false); enviar(e.dataTransfer.files); }}
            onClick={() => !subindo && refArquivo.current?.click()}
            onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); !subindo && refArquivo.current?.click(); } }}>
            <div className="acn-tan-zona-tit">
              {subindo ? `Enviando... (${subindo} restante${subindo > 1 ? 's' : ''})` : <><Icone path={mdiPlus} size={14} />Anexar arquivo</>}
            </div>
            <div className="acn-ajuda">
              Clique para escolher, ou arraste os arquivos aqui. Dá para mandar vários de uma vez.
            </div>
            <input ref={refArquivo} type="file" multiple hidden
              onChange={e => e.target.files && enviar(e.target.files)} />
          </div>
        </div>

        <GrupoDeArquivos zip="Arquivos da tarefa">
        <div className="acn-tan-lista">
          {carregando ? (
            <div className="acn-empty">Carregando...</div>
          ) : erroLer ? (
            <Faixa tom="erro" acao={<Botao pequeno onClick={recarregar}>Tentar de novo</Botao>}>Não foi possível ler os arquivos ({erroLer}). Isso não quer dizer que não haja nenhum.</Faixa>
          ) : !anexos.length ? (
            <div className="acn-empty">Nenhum arquivo anexado ainda.</div>
          ) : anexos.map(a => (
            <div key={a.id} className="acn-tan-item">
              {ehImagem(a) ? (
                <ImagemPrivada valor={a.url} alt="" className="acn-tan-img" />
              ) : (
                <span className="acn-tan-icone"><Icone path={mdiFileDocumentOutline} size={20} /></span>
              )}
              <div className="acn-tan-info">
                <LinkDeArquivo nome={a.nome} valor={a.url} className="acn-tan-nome">
                  {a.nome}
                </LinkDeArquivo>
                <div className="acn-ajuda">
                  {a.criado_por_nome || a.criado_por || '—'} · {fmtDT(a.criado_em)}
                  {fmtTam(a.tamanho) ? ` · ${fmtTam(a.tamanho)}` : ''}
                </div>
              </div>
              {podeApagarAnexo(a, currentUser) && (
                <Botao variante="perigo-sec" pequeno onClick={() => apagar(a)} title="Remover este arquivo">
                  Remover
                </Botao>
              )}
            </div>
          ))}
        </div>
        </GrupoDeArquivos>
    </JanelaVn>
  );
}
