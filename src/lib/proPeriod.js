// Cada compra de Retroke Pro dura 30 dias y no se renueva sola. Lo usan el
// webhook de pagos (Node) y los textos de la app.
export const PRO_DAYS = 30

// Si todavia quedan dias pagados, la renovacion se suma al final para no
// perderlos. La prueba de 24 horas no cuenta como tiempo pagado.
export function nextProExpiry(sub, now = new Date()) {
  const current = sub && sub.status === 'active' && sub.expires_at ? new Date(sub.expires_at) : null
  const start = current && current > now ? current : now
  return new Date(start.getTime() + PRO_DAYS * 24 * 60 * 60 * 1000)
}
