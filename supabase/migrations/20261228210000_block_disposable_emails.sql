-- Rechaza cuentas nuevas con correos temporales, y las variantes de un mismo
-- buzon (pa.to+2@gmail.com es pato@gmail.com). Solo mira altas nuevas y
-- cambios de correo: nadie que ya tenga cuenta queda afuera.
--
-- Para bloquear otro dominio basta agregarlo a blocked_email_domains; tambien
-- cubre sus subdominios.

begin;

create table if not exists public.blocked_email_domains (
  domain text primary key check (domain = lower(domain)),
  created_at timestamptz not null default now()
);
alter table public.blocked_email_domains enable row level security;
revoke all on public.blocked_email_domains from anon, authenticated;
grant select, insert, delete on public.blocked_email_domains to authenticated;
drop policy if exists "admin manage blocked domains" on public.blocked_email_domains;
create policy "admin manage blocked domains" on public.blocked_email_domains
  for all to authenticated
  using (public.is_platform_admin()) with check (public.is_platform_admin());

insert into public.blocked_email_domains (domain) values
  ('10minutemail.com'), ('10minutemail.net'), ('10minutemail.org'), ('1secmail.com'), ('1secmail.net'),
  ('1secmail.org'), ('20minutemail.com'), ('33mail.com'), ('burnermail.io'), ('byom.de'),
  ('crazymailing.com'), ('deadaddress.com'), ('discard.email'), ('discardmail.com'),
  ('discardmail.de'), ('dispostable.com'), ('dropmail.me'), ('emailfake.com'), ('emailnator.com'),
  ('emailondeck.com'), ('emailtemporanea.com'), ('emltmp.com'), ('esiix.com'), ('fakeinbox.com'),
  ('fakemail.net'), ('fakemailgenerator.com'), ('generator.email'), ('getairmail.com'), ('getnada.com'),
  ('grr.la'), ('guerrillamail.biz'), ('guerrillamail.com'), ('guerrillamail.de'), ('guerrillamail.info'),
  ('guerrillamail.net'), ('guerrillamail.org'), ('guerrillamailblock.com'), ('inboxbear.com'), ('inboxkitten.com'),
  ('incognitomail.org'), ('internxt.email'), ('jetable.org'), ('luxusmail.org'), ('mail-temp.com'),
  ('mail.tm'), ('mailcatch.com'), ('maildrop.cc'), ('mailexpire.com'), ('mailforspam.com'),
  ('mailinator.com'), ('mailinator.net'), ('mailinator2.com'), ('mailnesia.com'), ('mailnull.com'),
  ('mailpoof.com'), ('mailsac.com'), ('mailto.plus'), ('mintemail.com'), ('minuteinbox.com'),
  ('moakt.cc'), ('moakt.com'), ('moakt.ws'), ('mohmal.com'), ('mohmal.in'),
  ('mt2015.com'), ('murkstar.com'), ('mytemp.email'), ('mytrashmail.com'), ('nada.email'),
  ('pokemail.net'), ('sharklasers.com'), ('smailpro.com'), ('spam4.me'), ('spamgourmet.com'),
  ('spamex.com'), ('spambog.com'), ('temp-mail.io'), ('temp-mail.org'), ('tempail.com'),
  ('tempinbox.com'), ('tempmail.com'), ('tempmail.dev'), ('tempmail.net'), ('tempmail.plus'),
  ('tempmailaddress.com'), ('tempmailo.com'), ('tempr.email'), ('throwawaymail.com'), ('tmail.ws'),
  ('tmpmail.net'), ('tmpmail.org'), ('trash-mail.com'), ('trashmail.com'), ('trashmail.de'),
  ('trashmail.me'), ('trashmail.net'), ('trbvm.com'), ('wegwerfmail.de'), ('wegwerfmail.net'),
  ('yopmail.com'), ('yopmail.fr'), ('yopmail.net')
on conflict do nothing;

-- Un mismo buzon escrito de distintas formas da siempre el mismo texto. Los
-- puntos solo se ignoran en Gmail; lo que va tras "+", en todos.
create or replace function public.email_inbox(address text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p.domain in ('gmail.com', 'googlemail.com') then replace(p.name, '.', '') || '@gmail.com'
    else p.name || '@' || p.domain
  end
  from (
    select split_part(split_part(lower(trim(address)), '@', 1), '+', 1) as name,
           split_part(lower(trim(address)), '@', 2) as domain
  ) p
$$;

-- Devuelve 'temporal', 'repetido' o null si el correo sirve. Un correo que ya
-- tiene cuenta tal cual devuelve null: de ese caso avisa el registro.
create or replace function public.signup_email_problem(address text)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  clean text := lower(trim(address));
begin
  if clean is null or position('@' in clean) = 0 then return null; end if;
  if exists (select 1 from auth.users u where lower(u.email) = clean) then return null; end if;

  if exists (
    select 1 from public.blocked_email_domains b
    where split_part(clean, '@', 2) = b.domain
       or right(split_part(clean, '@', 2), length(b.domain) + 1) = '.' || b.domain
  ) then return 'temporal'; end if;

  if exists (
    select 1 from auth.users u where public.email_inbox(u.email) = public.email_inbox(clean)
  ) then return 'repetido'; end if;

  return null;
end;
$$;
revoke all on function public.signup_email_problem(text) from public;
grant execute on function public.signup_email_problem(text) to anon, authenticated;

create or replace function public.guard_signup_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  problem text;
begin
  if new.email is null then return new; end if;
  if tg_op = 'UPDATE' and new.email is not distinct from old.email then return new; end if;
  -- Quien entra con Google ya paso el control de Google.
  if coalesce(new.raw_app_meta_data ->> 'provider', 'email') <> 'email' then return new; end if;

  problem := public.signup_email_problem(new.email);
  if problem is not null then
    raise exception 'Correo no permitido: %', problem using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function public.guard_signup_email() from public, anon, authenticated;
grant execute on function public.guard_signup_email() to supabase_auth_admin;

drop trigger if exists guard_signup_email on auth.users;
create trigger guard_signup_email
  before insert or update of email on auth.users
  for each row execute function public.guard_signup_email();

commit;
