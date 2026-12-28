import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import ThemeToggle from '../components/ThemeToggle'
import AdminOverview from '../components/admin/AdminOverview'
import AdminClients from '../components/admin/AdminClients'
import AdminPayments from '../components/admin/AdminPayments'
import AdminPrice from '../components/admin/AdminPrice'
import { ADMIN_CSS, errorText } from '../components/admin/adminShared'

const TABS = [['resumen', 'Resumen'], ['clientes', 'Clientes'], ['pagos', 'Pagos'], ['precio', 'Precio']]

function rows(result) {
  if (result.error) throw result.error
  return result.data
}

async function loadAdminData() {
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString()
  const [workspaces, plans, payments, monthPayments, open, errors] = await Promise.all([
    supabase.from('workspaces')
      .select('id, name, type, plan, status, owner_id, settings, created_at, subscriptions(id, status, expires_at, trial_used, created_at)')
      .order('created_at', { ascending: false }),
    supabase.from('plans').select('id, code, workspace_type, price_monthly'),
    supabase.from('payment_transactions')
      .select('id, status, amount, provider_ref, created_at, subscriptions(workspaces(name))')
      .order('created_at', { ascending: false }).limit(200),
    supabase.from('payment_transactions').select('status, amount').eq('status', 'approved').gte('created_at', monthStart),
    supabase.from('sessions').select('id', { count: 'exact', head: true }).eq('status', 'active'),
    supabase.from('billing_events').select('id', { count: 'exact', head: true }).eq('event_type', 'webhook_error').gte('created_at', monthAgo)
  ])
  rows(open)
  rows(errors)
  return {
    workspaces: rows(workspaces),
    plans: rows(plans),
    payments: rows(payments),
    monthPayments: rows(monthPayments),
    openSessions: open.count || 0,
    webhookErrors: errors.count || 0
  }
}

function LoginGate() {
  const auth = useAuth()
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('idle')

  function submit(e) {
    e.preventDefault()
    setStatus('sending')
    auth.signInWithEmail(email.trim())
      .then((result) => setStatus(result.error ? 'error' : 'sent'))
      .catch(() => setStatus('error'))
  }

  return (
    <div className="rkp-gate">
      <div>
        <h1 className="rkp-title">Administración de Retroke</h1>
        {status === 'sent' ? (
          <p role="status">Te enviamos un link a {email.trim()}. Ábrelo en este mismo navegador.</p>
        ) : (
          <form onSubmit={submit} className="rkp-form">
            <label className="rkp-hint">Tu correo de administrador
              <input className="rkp-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <button className="rkp-btn main rkp-hint" disabled={status === 'sending'}>{status === 'sending' ? 'Enviando...' : 'Enviar link de acceso'}</button>
            {status === 'error' && <p className="rkp-notice rkp-hint" role="alert">No se pudo enviar el link. Espera un minuto e intenta de nuevo.</p>}
          </form>
        )}
      </div>
    </div>
  )
}

function NotAuthorized() {
  const auth = useAuth()
  const email = auth.session.user && auth.session.user.email
  return (
    <div className="rkp-gate">
      <div>
        <h1 className="rkp-title">Esta cuenta no es de administrador</h1>
        <p className="rkp-soft">{email ? 'Entraste como ' + email + '.' : 'Entraste como invitado.'} Para ver este panel, cambia a tu cuenta de administrador.</p>
        <button type="button" className="rkp-btn main" onClick={() => auth.signOut()}>Entrar con otra cuenta</button>
      </div>
    </div>
  )
}

function Panel() {
  const auth = useAuth()
  const token = auth.session.access_token
  const [tab, setTab] = useState('resumen')
  const [data, setData] = useState(null)
  const [emails, setEmails] = useState(null)
  const [error, setError] = useState('')
  const [openId, setOpenId] = useState(null)

  const reload = useCallback(() => loadAdminData()
    .then((next) => { setData(next); setError('') })
    .catch((err) => setError(errorText(err))), [])

  const callApi = useCallback(async (body) => {
    const res = await fetch('/api/admin-users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(body)
    })
    const json = await res.json().catch(() => null)
    if (!res.ok || !json) throw new Error((json && json.error) || 'el servidor no respondió')
    return json
  }, [token])

  useEffect(() => { reload() }, [reload])

  const owners = data ? [...new Set(data.workspaces.map((w) => w.owner_id).filter(Boolean))].sort().join(',') : null
  useEffect(() => {
    if (owners === null) return
    let cancelled = false
    callApi({ action: 'list_emails', user_ids: owners ? owners.split(',') : [] })
      .then((json) => { if (!cancelled) setEmails(json.emails || {}) })
      .catch(() => { if (!cancelled) setEmails({}) })
    return () => { cancelled = true }
  }, [owners, callApi])

  return (
    <div className="rkp-wrap">
      <header className="rkp-head">
        <h1 className="rkp-title">Administración de Retroke</h1>
        <div className="rkp-head-actions">
          <ThemeToggle />
          <button type="button" className="rkp-btn" onClick={() => auth.signOut()}>Salir</button>
        </div>
      </header>

      <nav className="rkp-tabs" aria-label="Secciones">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>{label}</button>
        ))}
      </nav>

      {error && (
        <div className="rkp-notice" role="alert">
          <p>{error}</p>
          <button type="button" className="rkp-link" onClick={reload}>Volver a cargar</button>
        </div>
      )}

      {!(error && !data) && (
        <main>
          {tab === 'resumen' && <AdminOverview data={data} onOpen={(ws) => { setOpenId(ws.id); setTab('clientes') }} />}
          {tab === 'clientes' && (
            <AdminClients data={data} emails={emails} openId={openId} setOpenId={setOpenId}
              ownId={auth.session.user.id} callApi={callApi} reload={reload} />
          )}
          {tab === 'pagos' && <AdminPayments data={data} />}
          {tab === 'precio' && <AdminPrice data={data} reload={reload} />}
        </main>
      )}
    </div>
  )
}

export default function AdminPanel() {
  const auth = useAuth()
  return (
    <div className="rkp-page">
      <style>{ADMIN_CSS}</style>
      {auth.loading ? <div className="rkp-gate"><p role="status">Cargando...</p></div>
        : !auth.session ? <LoginGate />
          : !auth.isGlobalAdmin ? <NotAuthorized />
            : <Panel />}
    </div>
  )
}
