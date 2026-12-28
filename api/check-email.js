import { Resolver } from 'node:dns/promises'
import { classifyMailServers } from '../src/lib/mailServers.js'

// Revisa a que servidores llega el correo de un dominio. Recibe solo el
// dominio, nunca el correo completo. Ante cualquier duda deja pasar.
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Método no permitido' })
    return
  }
  var domain = String((req.body && req.body.domain) || '').trim().toLowerCase()
  if (domain.length > 253 || !/^([a-z0-9-]+\.)+[a-z0-9-]{2,}$/.test(domain)) {
    res.status(200).json({ problem: null })
    return
  }
  try {
    var records = await new Resolver({ timeout: 2000, tries: 1 }).resolveMx(domain)
    res.status(200).json({ problem: classifyMailServers(records.map(function (r) { return r.exchange })) })
  } catch (err) {
    var noMail = err && (err.code === 'ENOTFOUND' || err.code === 'ENODATA')
    res.status(200).json({ problem: noMail ? 'inexistente' : null })
  }
}
