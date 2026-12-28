import { supabase } from './supabase'

export const EMAIL_PROBLEMS = {
  temporal: 'No aceptamos correos temporales. Usa tu correo de siempre, porque ahí te llega el acceso.',
  repetido: 'Ya tienes una cuenta con ese mismo correo, escrito de otra forma. Entra con ella en Karaoke DJ.',
  inexistente: 'Ese correo no puede recibir mensajes. Revisa que esté bien escrito.'
}

function checkMailServers(domain) {
  return fetch('/api/check-email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ domain: domain })
  })
    .then((res) => res.json())
    .then((data) => data.problem)
}

// Mensaje para mostrar si el correo no sirve para crear una cuenta, o '' si
// sirve. Si una revision falla o demora, se deja pasar: la base igual rechaza
// los dominios de su lista.
export async function signupEmailProblem(email) {
  const clean = email.trim().toLowerCase()
  const skip = () => null
  const slow = new Promise((resolve) => setTimeout(resolve, 4000, null))
  const checks = [
    Promise.resolve(supabase.rpc('signup_email_problem', { address: clean })).then((r) => r.data).catch(skip),
    checkMailServers(clean.split('@')[1] || '').catch(skip)
  ]
  const found = await Promise.all(checks.map((c) => Promise.race([c, slow])))
  return EMAIL_PROBLEMS[found[0] || found[1]] || ''
}
