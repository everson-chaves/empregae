-- =============================================================================
-- E10 — Go-live do piloto
--   T10.1 Conformidade legal e LGPD (versão do termo aceito + canal de exclusão)
--   T10.3 Observabilidade (log de erro centralizado + função de saúde)
-- =============================================================================
-- Nada aqui faz chamada de rede: o alerta e o monitor de disponibilidade
-- (T10.3) rodam FORA do banco, no workflow .github/workflows/monitor.yml,
-- que chama public.saude() de tempos em tempos.


-- =============================================================================
-- 1. T10.1 — Qual versão dos termos a pessoa aceitou
-- =============================================================================
-- A T01.6 guardou QUANDO houve consentimento. Agora que os textos existem
-- (/termos e /privacidade), guarda-se também QUAL versão foi aceita: quando
-- o texto mudar, dá para saber quem aceitou a versão antiga e pedir aceite
-- de novo, em vez de presumir que todo mundo concordou com o texto novo.

alter table public.profiles
  add column termos_versao text;

comment on column public.profiles.termos_versao is
  'T10.1: versão dos Termos de Uso / Política de Privacidade aceita no '
  'onboarding (ex.: 2026-11-30). NULL em contas anteriores à T10.1.';

-- Mesmo tratamento de consentimento_lgpd_em: só o próprio usuário precisa
-- ler; ninguém mais (a coluna nasce sem grant de select, ver T00.4 seção 3).
grant select (termos_versao) on public.profiles to authenticated;


-- =============================================================================
-- 2. T10.1 — Canal de exclusão de dados
-- =============================================================================
-- A pessoa pede pelo app; o admin executa. Não é exclusão instantânea por
-- dois motivos:
--   * a LGPD dá prazo de resposta, e uma contratação em andamento precisa
--     ser encerrada antes (a outra parte também tem direitos sobre ela);
--   * apagar a conta apaga em cascata conversas, contratações e avaliações
--     ligadas a ela — é irreversível, e quem aperta o botão final é humano.
--
-- A tabela não guarda dado pessoal além do vínculo com o perfil. Quando a
-- conta é apagada, profile_id vira NULL (on delete set null) e sobra só o
-- registro de que um pedido existiu e quando foi atendido — é a prova de
-- cumprimento, sem reter o dado que foi pedido para apagar.

create table public.solicitacoes_exclusao (
  id           uuid primary key default gen_random_uuid(),
  profile_id   uuid references public.profiles (id) on delete set null,
  motivo       text check (motivo is null or length(motivo) <= 1000),
  status       text not null default 'pendente'
                 check (status in ('pendente', 'executada', 'cancelada')),
  created_at   timestamptz not null default now(),
  atendida_em  timestamptz,

  constraint atendimento_coerente_com_status
    check ((status = 'pendente') = (atendida_em is null))
);

comment on table public.solicitacoes_exclusao is
  'T10.1: pedidos de exclusão de conta (LGPD art. 18, VI). O usuário cria; '
  'o admin executa via admin_executar_exclusao(). Após a execução, '
  'profile_id fica NULL e resta só o registro de atendimento.';

-- No máximo um pedido em aberto por pessoa.
create unique index solicitacao_exclusao_aberta_unica
  on public.solicitacoes_exclusao (profile_id)
  where status = 'pendente';

alter table public.solicitacoes_exclusao enable row level security;

create policy "usuario pede a exclusao da propria conta"
  on public.solicitacoes_exclusao for insert to authenticated
  with check (profile_id = auth.uid() and status = 'pendente');

create policy "usuario ve os proprios pedidos"
  on public.solicitacoes_exclusao for select to authenticated
  using (profile_id = auth.uid() or public.eh_admin());

-- Desistir é do próprio usuário; executar NÃO passa por update direto
-- (é a função abaixo, que apaga a conta na mesma transação).
create policy "usuario cancela o proprio pedido pendente"
  on public.solicitacoes_exclusao for update to authenticated
  using (profile_id = auth.uid() and status = 'pendente')
  with check (profile_id = auth.uid() and status = 'cancelada');

create index solicitacoes_exclusao_status_idx
  on public.solicitacoes_exclusao (status, created_at);


-- Fila do admin, já com o nome resolvido (mesmo padrão das outras filas da E09).
create or replace function public.admin_solicitacoes_exclusao()
returns table (
  id uuid,
  profile_id uuid,
  nome text,
  motivo text,
  status text,
  created_at timestamptz,
  atendida_em timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.eh_admin() then
    raise exception 'Apenas administradores veem pedidos de exclusão.'
      using errcode = '42501';
  end if;

  return query
  select s.id, s.profile_id, p.nome, s.motivo, s.status, s.created_at, s.atendida_em
  from public.solicitacoes_exclusao s
  left join public.profiles p on p.id = s.profile_id
  order by (s.status = 'pendente') desc, s.created_at asc;
end;
$$;

grant execute on function public.admin_solicitacoes_exclusao() to authenticated;
revoke execute on function public.admin_solicitacoes_exclusao() from anon;


-- Executa o pedido: apaga a conta em auth.users e tudo que cascateia dela.
--
-- O único bloqueio de cascata do schema é reviews.booking_id (on delete
-- restrict, T00.2: avaliação não some sozinha). Uma avaliação só existe
-- presa a uma contratação, e a contratação vai embora junto com a conversa
-- da pessoa excluída — então as avaliações dessas contratações saem antes,
-- explicitamente. Pagamentos (payments, restrict) não são apagados: se
-- existirem, a função recusa e o admin trata à parte (obrigação fiscal).
create or replace function public.admin_executar_exclusao(p_solicitacao_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile uuid;
begin
  if not public.eh_admin() then
    raise exception 'Apenas administradores executam exclusões.'
      using errcode = '42501';
  end if;

  select s.profile_id into v_profile
  from public.solicitacoes_exclusao s
  where s.id = p_solicitacao_id and s.status = 'pendente'
  for update;

  if v_profile is null then
    raise exception 'Pedido não encontrado ou já atendido.';
  end if;

  if v_profile = auth.uid() then
    raise exception 'Um administrador não executa a exclusão da própria conta.';
  end if;

  if exists (select 1 from public.payments where profile_id = v_profile) then
    raise exception 'Esta conta tem pagamentos registrados; trate a retenção fiscal antes de excluir.';
  end if;

  -- Avaliações de contratações que vão sumir junto com as conversas.
  delete from public.reviews r
  using public.bookings b, public.conversations c
  left join public.worker_profiles w on w.id = c.worker_profile_id
  where r.booking_id = b.id
    and b.conversation_id = c.id
    and (c.client_id = v_profile or w.profile_id = v_profile);

  update public.solicitacoes_exclusao
     set status = 'executada', atendida_em = now()
   where id = p_solicitacao_id;

  -- Cascata: profiles → worker_profiles, conversas, mensagens, contratações,
  -- notificações, assinaturas de push. profile_id do pedido vira NULL.
  delete from auth.users where id = v_profile;
end;
$$;

comment on function public.admin_executar_exclusao is
  'T10.1: executa um pedido de exclusão (LGPD). Irreversível. Só admin.';

grant execute on function public.admin_executar_exclusao(uuid) to authenticated;
revoke execute on function public.admin_executar_exclusao(uuid) from anon;


-- =============================================================================
-- 3. T10.3 — Log de erro centralizado
-- =============================================================================
-- O frontend reporta erro inesperado (exceção não tratada, promessa
-- rejeitada, erro de render, erro do Supabase que caiu na mensagem genérica).
-- Escrita só pela função registrar_erro(), que corta tamanho e limita
-- volume; leitura só do admin. Nada de dado pessoal no texto: o cliente
-- manda mensagem, rota e stack — o usuário é identificado só pelo id.

create table public.erros_app (
  id          bigint generated always as identity primary key,
  origem      text not null check (origem in ('render', 'janela', 'promessa', 'supabase', 'manual')),
  mensagem    text not null,
  rota        text,
  detalhe     text,
  versao_app  text,
  user_agent  text,
  usuario_id  uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now()
);

comment on table public.erros_app is
  'T10.3: erros do frontend. Escrita só via registrar_erro(); leitura só '
  'admin. Limpeza automática de registros com mais de 90 dias.';

alter table public.erros_app enable row level security;

-- Sem policy de insert: o caminho é a função, que sanitiza.
create policy "admin le os erros"
  on public.erros_app for select to authenticated
  using (public.eh_admin());

create index erros_app_created_at_idx on public.erros_app (created_at desc);

create or replace function public.registrar_erro(
  p_origem text,
  p_mensagem text,
  p_rota text default null,
  p_detalhe text default null,
  p_versao_app text default null,
  p_user_agent text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_origem not in ('render', 'janela', 'promessa', 'supabase', 'manual') then
    return;
  end if;

  -- Freio contra enxurrada (um loop de render, ou alguém martelando a
  -- anon key): acima de 300 erros no último minuto, descarta calado.
  if (select count(*) from public.erros_app
       where created_at > now() - interval '1 minute') >= 300 then
    return;
  end if;

  insert into public.erros_app (origem, mensagem, rota, detalhe, versao_app, user_agent, usuario_id)
  values (
    p_origem,
    left(coalesce(nullif(btrim(p_mensagem), ''), '(sem mensagem)'), 500),
    left(p_rota, 300),
    left(p_detalhe, 4000),
    left(p_versao_app, 50),
    left(p_user_agent, 300),
    auth.uid()
  );
end;
$$;

comment on function public.registrar_erro is
  'T10.3: grava um erro do frontend em erros_app, com tamanho cortado e '
  'limite de volume. Aberta a anon (erro antes do login também conta).';

grant execute on function public.registrar_erro(text, text, text, text, text, text) to anon, authenticated;


create or replace function public.admin_erros_recentes(p_limite integer default 100)
returns table (
  id bigint,
  origem text,
  mensagem text,
  rota text,
  detalhe text,
  versao_app text,
  user_agent text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.eh_admin() then
    raise exception 'Apenas administradores veem o log de erros.'
      using errcode = '42501';
  end if;

  return query
  select e.id, e.origem, e.mensagem, e.rota, e.detalhe, e.versao_app, e.user_agent, e.created_at
  from public.erros_app e
  order by e.created_at desc
  limit least(greatest(coalesce(p_limite, 100), 1), 500);
end;
$$;

grant execute on function public.admin_erros_recentes(integer) to authenticated;
revoke execute on function public.admin_erros_recentes(integer) from anon;


-- =============================================================================
-- 4. T10.3 — Saúde, para o monitor de disponibilidade
-- =============================================================================
-- O monitor externo (GitHub Actions, a cada 30 min) chama isto com a anon
-- key. Responder já prova que API e banco estão de pé; os contadores dizem
-- se há algo errado mesmo com o sistema "no ar". Só números agregados —
-- nada que identifique pessoa. Bônus: a chamada periódica conta como
-- atividade e impede o Supabase Free de pausar o projeto por inatividade
-- (risco da seção 8 do plano) enquanto o Pro não é contratado.

create or replace function public.saude()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'ok', true,
    'agora', now(),
    'erros_ultima_hora', (select count(*) from public.erros_app
                           where created_at > now() - interval '1 hour'),
    'notificacoes_presas', (select count(*) from public.notification_events
                             where processado_em is null
                               and created_at < now() - interval '30 minutes')
  );
$$;

comment on function public.saude is
  'T10.3: health check para o monitor externo. Só contadores agregados.';

grant execute on function public.saude() to anon, authenticated;


-- Retenção do log: 90 dias bastam para investigar; guardar mais é acumular
-- user agent e rota sem necessidade (LGPD, minimização).
select cron.schedule(
  'limpar-erros-app',
  '17 4 * * *',
  $$delete from public.erros_app where created_at < now() - interval '90 days'$$
);
