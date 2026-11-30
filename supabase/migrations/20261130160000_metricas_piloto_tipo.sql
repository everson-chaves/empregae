-- =============================================================================
-- E10 / T10.4 — Métricas do piloto: tipo da coluna 7 (achado em produção)
-- =============================================================================
-- Sintoma (30/11/2026, teste no ambiente hospedado): /admin/metricas mostrava
-- "Não foi possível carregar as métricas" — 42804 "Returned type double
-- precision does not match expected type numeric in column 7".
--
-- Causa: percentile_cont() SEMPRE devolve double precision, e a função
-- declara tempo_mediano_resposta_horas como numeric. Em plpgsql o RETURN
-- QUERY confere o tipo em tempo de execução, então a migration aplica sem
-- erro e a função só quebra quando é chamada. Nenhum teste chamava.
--
-- Correção: converter para numeric (arredondado em 1 casa, como as outras
-- porcentagens). Mesma assinatura — os tipos do TypeScript não mudam.
-- =============================================================================

create or replace function public.admin_metricas_piloto()
returns table (
  profissionais_na_praca int,
  densidade_media_5km numeric,
  percentual_buscas_com_5_mais numeric,
  contratacoes_total int,
  contratacoes_concluidas int,
  adesao_verificacao_percentual numeric,
  tempo_mediano_resposta_horas numeric
)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  if not public.eh_admin() then
    raise exception 'Apenas administradores veem as métricas do piloto.';
  end if;

  return query
  with ativos as (
    select w.id, w.location
    from public.worker_profiles w
    where w.ativo and w.location is not null
  ),
  densidade as (
    select a1.id,
           (select count(*) from ativos a2
            where a2.id <> a1.id and ST_DWithin(a1.location, a2.location, 5000)) as vizinhos
    from ativos a1
  ),
  primeiras_mensagens as (
    select distinct on (m.conversation_id)
           m.conversation_id, m.sender_id, m.created_at
    from public.messages m
    order by m.conversation_id, m.created_at asc
  ),
  respostas as (
    select pm.conversation_id,
           pm.created_at as primeira_mensagem_em,
           min(m2.created_at) as primeira_resposta_em
    from primeiras_mensagens pm
    join public.messages m2
      on m2.conversation_id = pm.conversation_id
     and m2.sender_id <> pm.sender_id
     and m2.created_at > pm.created_at
    group by pm.conversation_id, pm.created_at
  )
  select
    (select count(*) from ativos)::int,
    (select avg(vizinhos) from densidade),
    (select round(100.0 * count(*) filter (where numero_resultados >= 5) / nullif(count(*), 0), 1)
       from public.search_logs),
    (select count(*) from public.bookings)::int,
    (select count(*) from public.bookings where status = 'concluido')::int,
    (select round(100.0 * count(*) filter (where verificado_ate is not null and verificado_ate >= current_date)
                  / nullif(count(*) filter (where ativo), 0), 1)
       from public.worker_profiles),
    (select round((percentile_cont(0.5) within group (
       order by extract(epoch from (primeira_resposta_em - primeira_mensagem_em)) / 3600.0
     ))::numeric, 1) from respostas);
end;
$$;
