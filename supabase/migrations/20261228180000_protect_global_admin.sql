-- Nadie puede volverse administrador global por su cuenta.
--
-- La politica "users update own profile" deja editar la fila propia completa,
-- incluida is_global_admin. Este trigger protege solo esa columna: nombre,
-- foto, direccion y telefono se siguen editando igual.
--
-- Se puede aplicar en cualquier momento: la app nunca escribe esta columna.

create or replace function public.guard_profile_admin_flag()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Servidor (service_role) y SQL Editor (postgres) no pasan por este control.
  if current_user not in ('anon', 'authenticated') or public.is_platform_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.is_global_admin := false;
  elsif new.is_global_admin is distinct from old.is_global_admin then
    raise exception 'No autorizado para cambiar permisos de administrador' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_profile_admin_flag on public.profiles;
create trigger guard_profile_admin_flag
  before insert or update on public.profiles
  for each row execute function public.guard_profile_admin_flag();
