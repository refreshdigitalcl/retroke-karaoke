-- Los perfiles (direccion, telefono, quien es administrador) dejan de ser
-- publicos. Cada persona lee solo el suyo; el administrador los sigue viendo
-- todos por la politica "admin manage profiles".
--
-- Se puede aplicar en cualquier momento: la app solo consulta el perfil
-- propio, y las politicas de bars y bar_members tambien miran solo esa fila.

begin;

drop policy if exists "users read own profile" on public.profiles;
create policy "users read own profile" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

drop policy if exists "public read" on public.profiles;

commit;
