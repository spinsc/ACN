-- Desfaz comercial_avisos_de_venda.sql. As Menções já criadas ficam (são avisos comuns; quem quiser as resolve).
drop trigger if exists oples_avisar_venda on public.oples;
drop function if exists public.oples_avisar_venda();
drop function if exists public.op_venda_chave(text, text);
