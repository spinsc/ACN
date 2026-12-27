-- Desfaz a R1 do roteiro de montagem. A tabela roteiro_etapas FICA (não se apaga dado do usuário): perde a gravação e a leitura pela tela.
-- Depois: npm run tipos-banco e publicar a tela anterior.
drop function if exists public.roteiro_gravar(jsonb);
drop function if exists public.roteiro_anotar(jsonb, text, uuid, uuid, uuid, text);
drop function if exists public.roteiro_materiais(jsonb);
drop function if exists public.roteiro_ator();
drop policy if exists etapa17_le on public.roteiro_etapas;
drop policy if exists "acn-privado roteiros envio" on storage.objects;
