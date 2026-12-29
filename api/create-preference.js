import { MercadoPagoConfig, Preference } from 'mercadopago'
import { createClient } from '@supabase/supabase-js'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Metodo no permitido' })
    return
  }

  var accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN
  var supabaseUrl = process.env.SUPABASE_URL || 'https://koaayhnqgcyemnzkzffq.supabase.co'
  var serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  var siteUrl = process.env.SITE_URL || 'https://retroke-karaoke.vercel.app'

  if (!accessToken || !serviceKey) {
    res.status(500).json({ error: 'El servidor todavia no tiene configuradas las credenciales de Mercado Pago.' })
    return
  }

  var subscriptionId = req.body && req.body.subscription_id
  var payerEmail = req.body && req.body.email
  // Un invitado no puede leer la suscripcion de la sala: manda la sala y aca se
  // busca. Pagar solo le agrega dias a esa sala, asi que no hace falta cuenta.
  var workspaceId = req.body && req.body.workspace_id
  if (!subscriptionId && !workspaceId) {
    res.status(400).json({ error: 'Falta la sala o la suscripcion' })
    return
  }

  var supabaseAdmin = createClient(supabaseUrl, serviceKey)

  // OJO: ya NO se confia en subscriptions.plan_id para saber que plan
  // cobrar. check-expirations.js (cron diario que corta suscripciones
  // vencidas) reescribe plan_id al plan FREE apenas vence -- si esta
  // funcion siguiera leyendo sub.plan directo, cualquiera que intentara
  // renovar una suscripcion ya vencida se encontraria con "Este plan no
  // requiere pago" (porque a esa altura plan_id ya apunta a FREE, precio
  // 0) y el pago jamas se generaria. En vez de eso, siempre se resuelve
  // el plan PRO vigente para el tipo de workspace de esa suscripcion --
  // es el unico plan pago que existe hoy, y es correcto tanto para
  // "subir a PRO" (suscripcion activa en FREE) como para "renovar" (
  // suscripcion expired/trial_expired): en ambos casos el destino es PRO.
  var subResult = await supabaseAdmin
    .from('subscriptions')
    .select('id, external_reference, workspace_id, workspaces(type, plan)')
    .eq(subscriptionId ? 'id' : 'workspace_id', subscriptionId || workspaceId)
    .single()

  if (subResult.error || !subResult.data) {
    res.status(404).json({ error: 'No encontramos esa suscripcion' })
    return
  }

  var sub = subResult.data
  var workspaceType = sub.workspaces ? sub.workspaces.type : null

  if (!workspaceType) {
    res.status(400).json({ error: 'No pudimos determinar el tipo de workspace de esa suscripcion' })
    return
  }

  // Evita que dos invitados paguen la misma sala: el segundo ya no lo necesita.
  if (!subscriptionId && sub.workspaces.plan === 'PRO') {
    res.status(409).json({ error: 'Esta sala ya tiene Pro. Vuelve e intenta anotarte de nuevo.' })
    return
  }

  // Retroke se vende como un solo servicio personal: el precio es siempre el
  // del plan HOME PRO, tambien para cuentas antiguas de tipo DJ o Bar. Cada
  // pago da 30 dias y no se cobra solo de nuevo.
  var planResult = await supabaseAdmin
    .from('plans')
    .select('id, name, price_monthly')
    .eq('workspace_type', 'HOME')
    .eq('code', 'PRO')
    .maybeSingle()

  var plan = planResult.data

  if (!plan || Number(plan.price_monthly) <= 0) {
    res.status(400).json({ error: 'Este plan no requiere pago' })
    return
  }

  try {
    var client = new MercadoPagoConfig({ accessToken: accessToken })
    var preference = new Preference(client)

    var result = await preference.create({
      body: {
        items: [
          {
            title: 'Retroke Pro - 30 días',
            quantity: 1,
            unit_price: Number(plan.price_monthly),
            currency_id: 'CLP'
          }
        ],
        // El dueño vuelve a su panel; el invitado, a anotarse en la sala.
        back_urls: subscriptionId
          ? {
              success: siteUrl + '/bienvenido?sub=' + sub.id,
              failure: siteUrl + '/dj?ws=' + sub.workspace_id,
              pending: siteUrl + '/bienvenido?sub=' + sub.id + '&pending=1'
            }
          : {
              success: siteUrl + '/registro?ws=' + sub.workspace_id + '&pago=ok',
              failure: siteUrl + '/registro?ws=' + sub.workspace_id,
              pending: siteUrl + '/registro?ws=' + sub.workspace_id + '&pago=pendiente'
            },
        auto_return: 'approved',
        notification_url: siteUrl + '/api/webhook-mercadopago',
        external_reference: sub.external_reference
      }
    })

    res.status(200).json({ init_point: result.init_point })
  } catch (err) {
    res.status(500).json({ error: 'No se pudo crear la preferencia de pago', detail: err.message })
  }
}
