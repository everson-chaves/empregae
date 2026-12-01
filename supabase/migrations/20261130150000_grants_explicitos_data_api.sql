-- =============================================================================
-- E10 / T10.4 — Grants explícitos para a Data API (achado do teste em produção)
-- =============================================================================
-- Sintoma (30/11/2026, primeiro deploy no projeto hospedado): o perfil público
-- não carregava — "permission denied for table categories" (42501) para o
-- papel anon, e o mesmo em worker_categories.
--
-- Causa: no Supabase local (e no CI), tabela nova em `public` nasce com
-- privilégios para anon/authenticated/service_role por padrão
-- (auto_expose_new_tables). Projetos hospedados novos NÃO fazem isso: sem
-- GRANT explícito, a tabela simplesmente não existe para a API. Todas as
-- migrations anteriores contavam com o padrão local — por isso o CI e a
-- auditoria de RLS passavam e a produção quebrava.
--
-- Correção: conceder explicitamente o que o ambiente local já concede, com
-- duas diferenças deliberadas:
--   * sem TRUNCATE/TRIGGER/REFERENCES — TRUNCATE não passa pela RLS e nenhum
--     cliente precisa dele;
--   * SELECT de tabela NÃO é dado em profiles, worker_profiles e verifications:
--     nelas a leitura é por COLUNA (T00.4 — telefone, localização exata e
--     documento nunca saem pela API). Os grants de coluna já existem nas
--     migrations anteriores e continuam valendo.
--
-- A RLS continua sendo quem decide QUAIS LINHAS cada um vê; isto só faz a
-- tabela existir para a API. Idempotente: no ambiente local não muda nada.
-- =============================================================================

grant usage on schema public to anon, authenticated, service_role;

-- Leitura de tabela inteira: todas, menos as três com leitura por coluna.
do $$
declare
  t text;
begin
  for t in
    select c.relname
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind in ('r', 'p', 'v')
      and c.relname not in ('profiles', 'worker_profiles', 'verifications')
  loop
    execute format('grant select on public.%I to anon, authenticated', t);
  end loop;
end;
$$;

-- Escrita: liberada no nível de privilégio, barrada linha a linha pela RLS
-- (tabela sem policy de escrita continua fechada para a API).
grant insert, update, delete on all tables in schema public to anon, authenticated;

-- service_role (Edge Functions): ignora RLS, mas não ignora GRANT.
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;

-- Funções auxiliares chamadas pelas policies e pelo frontend que não tinham
-- grant explícito (as demais RPCs já têm, nas próprias migrations).
grant execute on function public.eh_admin() to authenticated, service_role;
grant execute on function public.participa_da_conversa(uuid) to authenticated, service_role;
grant execute on function public.eh_cliente_da_conversa(uuid) to authenticated, service_role;
grant execute on function public.pode_avaliar(uuid) to authenticated, service_role;
grant execute on function public.meu_telefone() to authenticated, service_role;
grant execute on function public.telefone_do_par(uuid) to authenticated, service_role;

-- Tabelas criadas por migrations futuras nascem expostas como no ambiente
-- local, para o comportamento não voltar a divergir. Quem criar tabela com
-- coluna sensível continua obrigado a revogar o SELECT e conceder por coluna,
-- como a T00.4 fez.
alter default privileges in schema public
  grant select, insert, update, delete on tables to anon, authenticated, service_role;
alter default privileges in schema public
  grant usage, select on sequences to anon, authenticated, service_role;
