-- =============================================================================
-- T10.4 — Auditoria de RLS ponta a ponta
-- =============================================================================
-- Roda contra o banco recém-resetado (migrations + seed), no CI e na mão:
--
--   docker exec -i supabase_db_empregae psql -U postgres -v ON_ERROR_STOP=1 \
--     < supabase/tests/rls_ponta_a_ponta.sql
--
-- Cada bloco assume o papel de uma pessoa do seed (anon, cliente, profissional,
-- intruso, admin) exatamente como o PostgREST faz — `set local role` +
-- `request.jwt.claims` — e prova que ela vê o que deve e NÃO vê o que não
-- deve. Qualquer violação levanta exceção e o psql sai com erro.
--
-- Pessoas do seed usadas aqui (supabase/seed.sql):
--   ...001  profissional da conversa a...001 (com contratação concluída e avaliada)
--   ...021  cliente da conversa a...001
--   ...006  profissional de OUTRA conversa (intruso na a...001)
--   ...024  cliente sem relação com a a...001 (intruso)
--   ...025  admin
--
-- Tudo roda dentro de uma transação que termina em ROLLBACK: o banco sai
-- exatamente como entrou, e o script pode rodar quantas vezes quiser.
-- =============================================================================

\pset tuples_only on
\pset format unaligned

begin;

create temporary table _ids as select
  '00000000-0000-4000-8000-000000000001'::uuid as profissional,
  '00000000-0000-4000-8000-000000000021'::uuid as cliente,
  '00000000-0000-4000-8000-000000000006'::uuid as outro_profissional,
  '00000000-0000-4000-8000-000000000024'::uuid as intruso,
  '00000000-0000-4000-8000-000000000025'::uuid as admin,
  '00000000-0000-4000-a000-000000000001'::uuid as conversa;
grant select on _ids to anon, authenticated;

-- Troca de identidade igual à do PostgREST.
create function pg_temp.como(p_papel text, p_sub uuid default null) returns void
language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    case when p_sub is null then json_build_object('role', p_papel)::text
         else json_build_object('role', p_papel, 'sub', p_sub)::text end, true);
  execute format('set local role %I', p_papel);
end $$;

create function pg_temp.esperar(p_condicao boolean, p_regra text) returns void
language plpgsql as $$
begin
  if p_condicao is distinct from true then
    raise exception 'RLS VIOLADA: %', p_regra;
  end if;
  raise notice 'ok — %', p_regra;
end $$;

-- Executa SQL que DEVE ser recusado (exceção). Se passar, é violação.
create function pg_temp.recusado(p_sql text, p_regra text) returns void
language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    raise notice 'ok — % (recusado: %)', p_regra, sqlerrm;
    return;
  end;
  raise exception 'RLS VIOLADA: % — o comando passou: %', p_regra, p_sql;
end $$;

grant execute on all functions in schema pg_temp to anon, authenticated;


-- -----------------------------------------------------------------------------
-- 1. Visitante sem login (anon key — a que vai no bundle)
-- -----------------------------------------------------------------------------
select pg_temp.como('anon');

select pg_temp.esperar((select count(*) from public.worker_profiles where ativo) >= 20,
  'anon enxerga os anúncios ativos (busca pública)');
-- Leituras que o perfil público faz sem login. Faltavam aqui e por isso o
-- erro de grant do projeto hospedado (migration 20261130150000) passou batido.
select pg_temp.esperar((select count(*) from public.categories) >= 50,
  'anon lê as categorias (perfil público e filtro da busca)');
select pg_temp.esperar((select count(*) from public.worker_categories) > 0,
  'anon lê as categorias de cada profissional');
select pg_temp.esperar((select count(*) from public.profiles where nome is not null) > 0,
  'anon lê nome e foto dos perfis (colunas públicas)');
select pg_temp.recusado('select telefone from public.profiles limit 1',
  'anon não lê telefone de ninguém');
select pg_temp.recusado('select location from public.worker_profiles limit 1',
  'anon não lê a coordenada exata do anúncio');
select pg_temp.esperar((select count(*) from public.messages) = 0,
  'anon não lê mensagem nenhuma');
select pg_temp.esperar((select count(*) from public.conversations) = 0,
  'anon não lê conversa nenhuma');
select pg_temp.esperar((select count(*) from public.solicitacoes_exclusao) = 0,
  'anon não lê pedidos de exclusão');
select pg_temp.esperar((select count(*) from public.erros_app) = 0,
  'anon não lê o log de erros');
select pg_temp.recusado('select public.admin_solicitacoes_exclusao()',
  'anon não chama a fila de exclusão');
select pg_temp.esperar((public.saude() ->> 'ok')::boolean,
  'anon consegue chamar saude() (monitor externo)');
select public.registrar_erro('manual', 'teste do script de RLS', '/rls', null, 'teste', 'psql');

reset role;
select pg_temp.esperar((select count(*) from public.erros_app where mensagem = 'teste do script de RLS') = 1,
  'registrar_erro grava pelo anon (erro antes do login também conta)');
select pg_temp.esperar((select usuario_id is null from public.erros_app where mensagem = 'teste do script de RLS'),
  'erro do anon fica sem usuário');


-- -----------------------------------------------------------------------------
-- 2. Cliente e profissional da mesma conversa
-- -----------------------------------------------------------------------------
select pg_temp.como('authenticated', (select cliente from _ids));

select pg_temp.esperar((select count(*) from public.messages m
                         where m.conversation_id = (select conversa from _ids)) > 0,
  'cliente lê as mensagens da própria conversa');
select pg_temp.esperar((select count(*) from public.bookings b
                         where b.conversation_id = (select conversa from _ids)) > 0,
  'cliente lê a contratação da própria conversa');
select pg_temp.recusado('select telefone from public.profiles limit 1',
  'nem logado se lê a coluna telefone direto (só por meu_telefone/telefone_do_par)');

select pg_temp.como('authenticated', (select profissional from _ids));
select pg_temp.esperar((select count(*) from public.messages m
                         where m.conversation_id = (select conversa from _ids)) > 0,
  'profissional lê as mensagens da própria conversa');


-- -----------------------------------------------------------------------------
-- 3. Intrusos (logados, mas fora da conversa)
-- -----------------------------------------------------------------------------
select pg_temp.como('authenticated', (select intruso from _ids));

select pg_temp.esperar((select count(*) from public.messages m
                         where m.conversation_id = (select conversa from _ids)) = 0,
  'cliente de fora não lê mensagens alheias');
select pg_temp.esperar((select count(*) from public.bookings b
                         where b.conversation_id = (select conversa from _ids)) = 0,
  'cliente de fora não lê contratação alheia');
select pg_temp.recusado(format(
  'insert into public.messages (conversation_id, sender_id, body) values (%L, %L, %L)',
  (select conversa from _ids), (select intruso from _ids), 'invasão'),
  'cliente de fora não escreve em conversa alheia');
select pg_temp.recusado(format(
  'insert into public.solicitacoes_exclusao (profile_id) values (%L)', (select cliente from _ids)),
  'ninguém pede a exclusão da conta de OUTRA pessoa');
select pg_temp.recusado('select public.admin_erros_recentes(10)',
  'usuário comum não lê o log de erros');
select pg_temp.recusado(
  'select public.admin_executar_exclusao(''00000000-0000-0000-0000-000000000000'')',
  'usuário comum não executa exclusão');
select pg_temp.esperar((select public.eh_admin()) = false,
  'usuário comum não é admin');

-- Abrir conversa NOVA do jeito que o app faz (INSERT sem RETURNING e
-- depois SELECT). Com RETURNING a policy de leitura não enxerga a linha
-- recém-criada e recusa — bug achado no teste em produção (chat.ts).
insert into public.conversations (client_id, worker_profile_id, briefing)
values ((select intruso from _ids), '00000000-0000-4000-9000-000000000001', '{}');
select pg_temp.esperar((select count(*) from public.conversations
                         where client_id = (select intruso from _ids)
                           and worker_profile_id = '00000000-0000-4000-9000-000000000001') = 1,
  'cliente abre conversa nova e a lê de volta');

select pg_temp.como('authenticated', (select outro_profissional from _ids));
select pg_temp.esperar((select count(*) from public.messages m
                         where m.conversation_id = (select conversa from _ids)) = 0,
  'profissional de fora não lê mensagens alheias');


-- -----------------------------------------------------------------------------
-- 4. Canal de exclusão (T10.1), de ponta a ponta
-- -----------------------------------------------------------------------------
select pg_temp.como('authenticated', (select cliente from _ids));

insert into public.solicitacoes_exclusao (profile_id, motivo)
values ((select cliente from _ids), 'teste automatizado');
select pg_temp.esperar((select count(*) from public.solicitacoes_exclusao) = 1,
  'cliente vê o próprio pedido de exclusão');
select pg_temp.recusado(format(
  'insert into public.solicitacoes_exclusao (profile_id) values (%L)', (select cliente from _ids)),
  'só um pedido pendente por pessoa');
select pg_temp.recusado(
  'update public.solicitacoes_exclusao set status = ''executada'', atendida_em = now()',
  'usuário não marca o próprio pedido como executado');

select pg_temp.como('authenticated', (select intruso from _ids));
select pg_temp.esperar((select count(*) from public.solicitacoes_exclusao) = 0,
  'outro usuário não vê o pedido de exclusão alheio');

select pg_temp.como('authenticated', (select admin from _ids));
select pg_temp.esperar((select count(*) from public.admin_solicitacoes_exclusao() where status = 'pendente') = 1,
  'admin vê o pedido na fila');
select pg_temp.esperar((select count(*) from public.admin_erros_recentes(10)) >= 1,
  'admin lê o log de erros');
-- Chamar de verdade cada RPC do painel: em plpgsql o tipo de retorno só é
-- conferido na execução (bug das métricas, achado em produção).
select pg_temp.esperar((select profissionais_na_praca from public.admin_metricas_piloto()) >= 20,
  'admin carrega as métricas do piloto');
select pg_temp.esperar((select count(*) >= 0 from public.admin_fila_verificacao()),
  'admin carrega a fila de verificação');
select pg_temp.esperar((select count(*) >= 0 from public.admin_denuncias_profissionais()),
  'admin carrega as denúncias de profissionais');
select pg_temp.esperar((select count(*) >= 0 from public.admin_avaliacoes_denunciadas()),
  'admin carrega as avaliações denunciadas');
select public.admin_executar_exclusao(
  (select id from public.admin_solicitacoes_exclusao() where status = 'pendente' limit 1));

reset role;
select pg_temp.esperar(not exists (select 1 from auth.users where id = (select cliente from _ids)),
  'exclusão apagou o usuário em auth.users');
select pg_temp.esperar(not exists (select 1 from public.profiles where id = (select cliente from _ids)),
  'exclusão apagou o profile');
select pg_temp.esperar(not exists (select 1 from public.conversations where id = (select conversa from _ids)),
  'exclusão levou a conversa (e a avaliação presa à contratação) junto');
select pg_temp.esperar((select status = 'executada' and profile_id is null and atendida_em is not null
                        from public.solicitacoes_exclusao where motivo = 'teste automatizado'),
  'sobra só o registro de atendimento, sem vínculo com a pessoa');
select pg_temp.esperar(exists (select 1 from public.profiles where id = (select profissional from _ids)),
  'a outra parte da conversa continua com a conta intacta');

rollback;

\echo 'Auditoria de RLS ponta a ponta: todas as regras conferidas.'
