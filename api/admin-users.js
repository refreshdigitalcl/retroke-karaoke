import { createClient } from '@supabase/supabase-js'

var SUPABASE_URL = 'https://koaayhnqgcyemnzkzffq.supabase.co'
var SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_KsGg-AC8k4Jexmzvg9SYJw_W6eqo2i4'

// Endpoint exclusivo para el panel admin: ver los correos de los dueños y
// eliminar una cuenta. Requiere que
// quien llama sea un administrador global de la plataforma (se verifica
// con su propia sesion antes de usar la llave de servicio).
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Metodo no permitido' })
    return
  }

  var serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!serviceKey) {
    res.status(500).json({ error: 'Falta SUPABASE_SERVICE_ROLE_KEY' })
    return
  }

  var authHeader = req.headers.authorization || ''
  var token = authHeader.replace('Bearer ', '')
  if (!token) {
    res.status(401).json({ error: 'Falta autenticacion' })
    return
  }

  var supabaseAsCaller = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    global: { headers: { Authorization: 'Bearer ' + token } }
  })

  var adminCheck = await supabaseAsCaller.rpc('is_platform_admin')
  if (adminCheck.error || !adminCheck.data) {
    res.status(403).json({ error: 'No autorizado' })
    return
  }

  var callerResult = await supabaseAsCaller.auth.getUser(token)
  var callerId = callerResult.data && callerResult.data.user ? callerResult.data.user.id : null
  if (!callerId) {
    res.status(401).json({ error: 'Sesion no valida' })
    return
  }

  var supabaseAdmin = createClient(SUPABASE_URL, serviceKey)
  var body = req.body || {}

  try {
    if (body.action === 'list_emails') {
      var ids = Array.isArray(body.user_ids) ? body.user_ids.slice(0, 500) : []
      var emails = {}
      for (var i = 0; i < ids.length; i += 20) {
        await Promise.all(ids.slice(i, i + 20).map(async function (id) {
          var found = await supabaseAdmin.auth.admin.getUserById(id)
          if (found.data && found.data.user) emails[id] = found.data.user.email
        }))
      }
      res.status(200).json({ emails: emails })
      return
    }

    if (body.action === 'delete_workspace') {
      var result = await deleteWorkspace(supabaseAdmin, callerId, body.workspace_id, body.confirm_name)
      res.status(result.code).json(result.body)
      return
    }
  } catch (err) {
    res.status(500).json({ error: (err && err.message) || 'Error desconocido' })
    return
  }

  res.status(400).json({ error: 'Accion desconocida' })
}

function check(result) {
  if (result.error) throw result.error
  return result.data || []
}

// Borra una cuenta y sus salas. El usuario dueño se borra solo si no es
// administrador y no participa en ninguna otra cuenta.
async function deleteWorkspace(db, callerId, workspaceId, confirmName) {
  if (!workspaceId) return { code: 400, body: { error: 'Falta la cuenta' } }

  var ws = check(await db.from('workspaces').select('id, name, owner_id').eq('id', workspaceId))[0]
  if (!ws) return { code: 404, body: { error: 'Esa cuenta ya no existe' } }
  if (String(confirmName || '').trim() !== ws.name.trim()) {
    return { code: 400, body: { error: 'El nombre no coincide' } }
  }

  var subIds = check(await db.from('subscriptions').select('id').eq('workspace_id', ws.id)).map(function (s) { return s.id })
  if (subIds.length > 0) {
    var paid = check(await db.from('payment_transactions').select('id').in('subscription_id', subIds)
      .in('status', ['approved', 'refunded', 'charged_back']).limit(1))
    if (paid.length > 0) {
      return { code: 409, body: { error: 'Esta cuenta tiene pagos registrados. Suspéndela para no perder ese historial.' } }
    }
    check(await db.from('payment_transactions').delete().in('subscription_id', subIds))
    check(await db.from('billing_events').delete().in('subscription_id', subIds))
  }
  check(await db.from('licenses').delete().eq('workspace_id', ws.id))
  // Suscripcion, miembros, salas y presentaciones se borran en cascada.
  check(await db.from('workspaces').delete().eq('id', ws.id))

  var owner = ws.owner_id
  if (!owner) return { code: 200, body: { ok: true, user_deleted: false } }

  var keep = owner === callerId ||
    check(await db.from('profiles').select('id').eq('id', owner).eq('is_global_admin', true)).length > 0 ||
    check(await db.from('workspaces').select('id').eq('owner_id', owner).limit(1)).length > 0 ||
    check(await db.from('workspace_members').select('id').eq('user_id', owner).limit(1)).length > 0 ||
    check(await db.from('bar_members').select('id').eq('user_id', owner).limit(1)).length > 0
  if (keep) return { code: 200, body: { ok: true, user_deleted: false } }

  var removed = await db.auth.admin.deleteUser(owner)
  if (removed.error) {
    return { code: 200, body: { ok: true, user_deleted: false, warning: 'La cuenta se eliminó, pero no el usuario: ' + removed.error.message } }
  }
  await db.from('profiles').delete().eq('id', owner)
  return { code: 200, body: { ok: true, user_deleted: true } }
}
