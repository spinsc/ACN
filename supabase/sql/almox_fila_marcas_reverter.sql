-- Desfaz almox_fila_marcas.sql. A tela volta sozinha a ler a fila inteira (ela já faz isso quando a função não responde).
drop function if exists public.almox_fila_marcas(text[]);
