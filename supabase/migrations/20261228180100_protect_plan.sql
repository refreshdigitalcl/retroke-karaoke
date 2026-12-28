-- Pro solo se activa con un pago aprobado (webhook-mercadopago.js), un
-- administrador, o la prueba unica de 24 horas (start_pro_trial, mas abajo).
--
-- APLICAR JUSTO ANTES de publicar la version de la app que usa
-- start_pro_trial. La version anterior activa la prueba escribiendo directo
-- en las tablas, y ese camino deja de funcionar aqui.

-- 1. Cuentas: el dueño edita nombre, logo y ajustes, pero no su plan.
create or replace function public.guard_workspace_plan()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user not in ('anon', 'authenticated') or public.is_platform_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    -- Se corrige en vez de rechazar, para no romper un registro en curso.
    new.plan := 'FREE';
    new.status := 'ACTIVE';
    new.expires_at := null;
  elsif (new.plan, new.type, new.status, new.expires_at)
        is distinct from (old.plan, old.type, old.status, old.expires_at) then
    raise exception 'No autorizado para cambiar el plan de la cuenta' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_workspace_plan on public.workspaces;
create trigger guard_workspace_plan
  before insert or update on public.workspaces
  for each row execute function public.guard_workspace_plan();

-- 2. Suscripciones: el cliente solo crea la fila inicial, sin datos de pago.
drop policy if exists "members update own subscription" on public.subscriptions;

create or replace function public.guard_subscription_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user not in ('anon', 'authenticated') or public.is_platform_admin() then
    return new;
  end if;

  if new.status is distinct from 'pending' then
    new.status := 'active';
  end if;
  new.provider := null;
  new.provider_ref := null;
  new.renews_at := null;
  new.expires_at := null;
  new.trial_used := false;
  -- Referencia con la que Mercado Pago ubica el pago: siempre la genera la base.
  new.external_reference := gen_random_uuid();
  return new;
end;
$$;

drop trigger if exists guard_subscription_insert on public.subscriptions;
create trigger guard_subscription_insert
  before insert on public.subscriptions
  for each row execute function public.guard_subscription_insert();

-- 3. Prueba de 24 horas, una sola vez por persona (no por cuenta creada).
create or replace function public.start_pro_trial(ws_id uuid)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  ws public.workspaces%rowtype;
  sub_id uuid;
  pro_plan_id uuid;
  trial_end timestamptz := now() + interval '24 hours';
begin
  if uid is null then
    raise exception 'Inicia sesión para activar la prueba' using errcode = '42501';
  end if;

  -- Dos clics (o dos cuentas) a la vez no pueden activar dos pruebas.
  perform pg_advisory_xact_lock(hashtextextended('start_pro_trial:' || uid::text, 0));

  select * into ws from public.workspaces w where w.id = ws_id and w.owner_id = uid for update;
  if not found then
    raise exception 'No encontramos esa cuenta' using errcode = '42501';
  end if;
  if ws.status <> 'ACTIVE' then
    raise exception 'Esta cuenta está suspendida' using errcode = 'P0001';
  end if;
  if upper(ws.plan) <> 'FREE' then
    raise exception 'Tu cuenta ya tiene Pro' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from public.subscriptions s
    join public.workspaces w on w.id = s.workspace_id
    where w.owner_id = uid and s.trial_used
  ) then
    raise exception 'Ya usaste tu prueba gratis' using errcode = 'P0001';
  end if;

  select p.id into pro_plan_id from public.plans p
  where p.workspace_type = ws.type and p.code = 'PRO' limit 1;

  select s.id into sub_id from public.subscriptions s
  where s.workspace_id = ws_id order by s.created_at desc limit 1;
  if sub_id is null then
    raise exception 'Tu cuenta no tiene una suscripción asociada' using errcode = 'P0001';
  end if;

  update public.subscriptions
  set plan_id = coalesce(pro_plan_id, plan_id), status = 'trial',
      expires_at = trial_end, trial_used = true, updated_at = now()
  where id = sub_id;

  update public.workspaces set plan = 'PRO' where id = ws_id;
  return trial_end;
end;
$$;

revoke all on function public.start_pro_trial(uuid) from public, anon;
grant execute on function public.start_pro_trial(uuid) to authenticated;
