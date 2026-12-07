-- 07/12/2026 (pedido do usuário): anexar fotos e vídeos a um compromisso do Calendário.
-- Só uma coluna nova e vazia: a lista dos anexos [{nome, arquivo: 'privado:agenda/...', tipo, tamanho}]. Os arquivos moram no bucket privado (pasta agenda/).
-- calendario_eventos_base_1 já devolve a linha inteira (to_jsonb), então nenhuma função, política ou gatilho muda.
-- Aplicado em produção pela migração `agenda_compromissos_anexos`; nenhum compromisso existente foi mexido.
set local lock_timeout = '3s';
alter table public.agenda_compromissos add column if not exists anexos jsonb;
alter table public.agenda_compromissos drop constraint if exists agenda_compromissos_anexos_lista;
alter table public.agenda_compromissos add constraint agenda_compromissos_anexos_lista check (anexos is null or jsonb_typeof(anexos) = 'array');
