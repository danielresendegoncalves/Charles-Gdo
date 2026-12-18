-- Charles: libera as tabelas para usuários logados.
-- As regras de acesso (RLS) continuam decidindo o que cada um vê.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.clientes, public.notas to authenticated;
grant select, update on public.perfis to authenticated;
grant execute on function public.eh_gestor(), public.eh_ativo() to authenticated;
