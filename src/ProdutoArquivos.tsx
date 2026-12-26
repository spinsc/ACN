// ─────────────────────────────────────────────────────────────────────────────
// ProdutoArquivos — arquivos de projeto da estrutura de um produto (desenho,
// esquema elétrico, DXF, PDF...). Ficam com o produto e aparecem em quem usa a
// estrutura: cadastro, visualização da estrutura e itens das demandas.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useCallback } from 'react';
import { bancoGeral as supabase } from './banco';
import { enviarArquivoPrivado } from './ArquivoPrivado';   // 26/11/2026 (plano do bucket privado, B2)
import { LinkDeArquivo, GrupoDeArquivos, BotaoBaixarArquivo } from './ArquivoPrivadoTela';   // 26/11/2026 (plano do bucket privado, B2)
import { nomeSeguroDeArquivo } from './FormatosArquivo';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { confirmar } from './Feedback';
import { Botao } from './Interface';
import Icone from './Icone';
import { mdiPaperclip, mdiClose, mdiPencilRulerOutline, mdiLoading } from '@mdi/js';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Database } from './banco/tipos.geral';

type ArquivoDoProduto = Database['public']['Tables']['cadastro_produtos_anexos']['Row'];
async function lerArquivos(produtoId: string): Promise<{ lista: ArquivoDoProduto[]; erro: string }> {
  if (!produtoId) return { lista: [], erro: '' };
  const { data, error } = await supabase.from('cadastro_produtos_anexos').select('*')
    .eq('produto_id', produtoId).order('criado_em', { ascending: false });
  return { lista: data || [], erro: error ? error.message || 'sem resposta' : '' };
}

export function ProdutoArquivos({ produtoId, currentUser, somenteLeitura = false, compacto = false }: {
  produtoId: string; currentUser?: UsuarioLogado; somenteLeitura?: boolean; compacto?: boolean;
}) {
  const [lista, setLista] = useState<ArquivoDoProduto[]>([]);
  const [erro, setErro] = useState('');   // leitura recusada não pode parecer "nenhum arquivo"
  const [enviando, setEnviando] = useState(false);
  const carregar = useCallback(async () => { const r = await lerArquivos(produtoId); setErro(r.erro); if (!r.erro) setLista(r.lista); }, [produtoId]);
  useEffect(() => { carregar(); }, [carregar]);

  const enviar = async (files: FileList) => {
    setEnviando(true);
    const falhas: string[] = [];
    for (const f of Array.from(files)) {
      const path = `produtos/${produtoId}/projeto/${Date.now()}_${nomeSeguroDeArquivo(f.name)}`;
      // bucket privado (plano do bucket privado, B2, 26/11/2026): o banco guarda "privado:<caminho>"
      const { valor: valorPriv, erro: error } = await enviarArquivoPrivado(path, f, f.type || undefined);
      if (error || !valorPriv) { falhas.push(`${f.name}: ${explicarErroDeEnvio(error, f)}`); continue; }
      const { error: e2 } = await supabase.from('cadastro_produtos_anexos').insert([{
        produto_id: produtoId, nome: f.name, url: valorPriv, criado_por: currentUser?.nome || null,
      }]);
      if (e2) falhas.push(`${f.name}: o arquivo subiu, mas não foi registrado no produto (${e2.message})`);
    }
    setEnviando(false);
    if (falhas.length) alert('Não foi possível enviar:\n\n' + falhas.join('\n'));
    carregar();
  };
  const remover = async (a: ArquivoDoProduto) => {
    if (!await confirmar(`Remover o arquivo "${a.nome}" do produto?`)) return;
    const { error } = await supabase.from('cadastro_produtos_anexos').delete().eq('id', a.id);
    if (error) alert('Não foi possível remover o arquivo: ' + error.message);
    carregar();
  };

  if (somenteLeitura && !lista.length && !erro) return null;
  // 12e50 (09/10/2026): só aparência — a cor roxa dos arquivos de projeto mora no design.css (--acn-par-cor), com tom mais claro no tema escuro
  return (
    <div className={'acn-par' + (compacto ? ' compacto' : '')}>
      {!compacto && (
        <div className="acn-par-tit">
          <Icone path={mdiPencilRulerOutline} size={13} />Arquivos de projeto ({lista.length})
        </div>
      )}
      {erro && <div className="acn-ajuda acn-txt-erro">Não foi possível ler os arquivos de projeto ({erro}).</div>}
      {!somenteLeitura && (
        <label className={'acn-par-anexar' + (enviando ? ' ocupado' : '')}>
          <input type="file" multiple hidden disabled={enviando}
            onChange={async e => { if (e.target.files?.length) await enviar(e.target.files); e.target.value = ''; }} />
          {enviando ? <><Icone path={mdiLoading} size={13} />Enviando...</> : <><Icone path={mdiPaperclip} size={13} />Anexar desenho, esquema, PDF...</>}
        </label>
      )}
      <GrupoDeArquivos zip="Arquivos do produto">
      <div className="acn-par-lista">
        {lista.map(a => (
          <div key={a.id} className="acn-par-item">
            {/* o endereço guardado é "privado:<caminho>" (B2, 26/11/2026): só o LinkDeArquivo sabe abri-lo */}
            <LinkDeArquivo valor={a.url} semBaixar className="acn-par-nome"><Icone path={mdiPencilRulerOutline} size={12} /> {a.nome}</LinkDeArquivo>
            <BotaoBaixarArquivo valor={a.url} nome={a.nome} />
            {!compacto && a.criado_por && <span className="acn-par-quem">{a.criado_por}</span>}
            {!somenteLeitura && (
              <Botao variante="discreto" pequeno icone={mdiClose} className="acn-par-x" aria-label={`Remover ${a.nome}`} onClick={() => remover(a)} />
            )}
          </div>
        ))}
      </div>
      </GrupoDeArquivos>
    </div>
  );
}
