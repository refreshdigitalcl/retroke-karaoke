// Los servicios de correo temporal cambian de dominio cada semana, pero casi
// siempre reciben en los mismos servidores. Mirarlos atrapa dominios que aun no
// estan en la lista blocked_email_domains de la base.
const TEMP_MAIL_HOSTS = [
  'wabblywabble.com', 'wallywatts.com', 'guerrillamail.com', 'mailinator.com', 'yopmail.com',
  'discard.email', 'trashmail.com', 'getnada.com', 'maildrop.cc', 'mailnesia.com',
  '1secmail.com', 'dispostable.com', 'minuteinbox.com', 'tempmail.net', 'catchmail.io'
]

// hosts: servidores MX del dominio. Vacio, o solo ".", significa que ese
// dominio no recibe correo.
export function classifyMailServers(hosts) {
  const clean = hosts.map((h) => String(h).toLowerCase().replace(/\.$/, '')).filter(Boolean)
  if (clean.length === 0) return 'inexistente'
  const temporary = clean.some((h) => TEMP_MAIL_HOSTS.some((t) => h === t || h.endsWith('.' + t)))
  return temporary ? 'temporal' : null
}
