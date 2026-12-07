-- Desfaz agenda_compromissos_anexos.sql. ATENÇÃO: apaga a lista de anexos dos compromissos (os arquivos continuam guardados no bucket privado, sem ligação).
-- Só rodar depois de publicar a versão da tela sem o campo, senão salvar um compromisso passa a dar erro.
alter table public.agenda_compromissos drop constraint if exists agenda_compromissos_anexos_lista;
alter table public.agenda_compromissos drop column if exists anexos;
