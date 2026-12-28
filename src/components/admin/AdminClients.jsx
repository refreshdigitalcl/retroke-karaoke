import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { accountState, addDays, createAccount, endOfLocalDay, setFree, setPro, toDateInput, updateWorkspace } from '../../lib/adminAccounts.js'
import { errorText, Loading, shortDate } from './adminShared.jsx'

function plain(text) {
  return String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

function pendingEmail(ws) {
  return (ws.settings && ws.settings.pending_owner_email) || ''
}

function NewAccount({ plans, onDone, onCancel }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [pro, setPro] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const clean = { name: name.trim(), email: email.trim().toLowerCase(), pro }
    createAccount(supabase, plans, clean)
      .then(() => onDone('Cuenta creada. Pídele a ' + clean.email + ' que entre en retroke.cl/dj con ese correo: Retroke no le avisa solo.'))
      .catch((err) => { setError(errorText(err)); setBusy(false) })
  }

  return (
    <form className="rkp-new rkp-form" onSubmit={submit}>
      <label>Nombre del karaoke
        <input className="rkp-input" value={name} onChange={(e) => setName(e.target.value)} required pattern=".*\S.*" autoFocus />
      </label>
      <label>Correo del cliente
        <input className="rkp-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </label>
      <label className="rkp-check">
        <input type="checkbox" checked={pro} onChange={(e) => setPro(e.target.checked)} />
        Regalarle 30 días de Pro
      </label>
      <div className="rkp-actions">
        <button className="rkp-btn main" disabled={busy}>{busy ? 'Creando...' : 'Crear cuenta'}</button>
        <button type="button" className="rkp-btn" onClick={onCancel}>Cancelar</button>
      </div>
      {error && <p className="rkp-notice rkp-hint" role="alert">{error}</p>}
    </form>
  )
}

function Detail({ ws, state, plans, isOwn, callApi, onDone }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [asking, setAsking] = useState('')
  const [date, setDate] = useState(toDateInput(state.expiresAt))
  const [name, setName] = useState(ws.name)
  const [email, setEmail] = useState(pendingEmail(ws))
  const [typed, setTyped] = useState('')
  const suspended = ws.status !== 'ACTIVE'
  const forever = state.isPro && !state.expiresAt

  function run(action, message) {
    setBusy(true)
    setError('')
    return Promise.resolve()
      .then(action)
      .then((result) => onDone((result && result.warning) || message))
      .catch((err) => { setError(errorText(err)); setBusy(false) })
  }

  function saveDate(e) {
    e.preventDefault()
    run(() => setPro(supabase, plans, ws, date ? endOfLocalDay(date) : null),
      date ? ws.name + ' tiene Pro hasta la fecha elegida.' : ws.name + ' tiene Pro sin vencimiento.')
  }

  function saveData(e) {
    e.preventDefault()
    const patch = { name: name.trim() }
    if (!ws.owner_id) patch.settings = { ...(ws.settings || {}), pending_owner_email: email.trim().toLowerCase() }
    run(() => updateWorkspace(supabase, ws, patch), 'Datos guardados.')
  }

  function remove(e) {
    e.preventDefault()
    run(() => callApi({ action: 'delete_workspace', workspace_id: ws.id, confirm_name: typed }), ws.name + ' fue eliminada.')
  }

  return (
    <div className="rkp-detail">
      <p className="rkp-soft">
        Creada el {shortDate(ws.created_at)}.
        {isOwn && ' Esta es tu propia cuenta.'}
        {!ws.owner_id && ' El dueño todavía no ha entrado.'}
      </p>

      <div className="rkp-actions">
        <button type="button" className="rkp-btn main" disabled={busy}
          onClick={() => forever ? setAsking('limit') : run(() => addDays(supabase, plans, ws), ws.name + ' recibió 30 días de Pro.')}>
          {state.kind === 'pro' && !forever ? 'Sumar 30 días' : forever ? 'Limitar a 30 días' : 'Dar 30 días de Pro'}
        </button>
        {state.isPro && <button type="button" className="rkp-btn" disabled={busy} onClick={() => setAsking('free')}>Pasar a gratis</button>}
        <button type="button" className="rkp-btn" disabled={busy}
          onClick={() => suspended ? run(() => updateWorkspace(supabase, ws, { status: 'ACTIVE' }), ws.name + ' está activa otra vez.') : setAsking('suspend')}>
          {suspended ? 'Reactivar' : 'Suspender'}
        </button>
        <button type="button" className="rkp-btn danger" disabled={busy} onClick={() => setAsking('delete')}>Eliminar</button>
      </div>

      {asking === 'limit' && (
        <Confirm text="Hoy tiene Pro sin vencimiento. Pasará a gratis cuando se cumplan los 30 días." yes="Limitar a 30 días" busy={busy} onNo={() => setAsking('')}
          onYes={() => run(() => addDays(supabase, plans, ws), ws.name + ' tiene Pro por 30 días.')} />
      )}
      {asking === 'free' && (
        <Confirm text="Pierde las funciones Pro de inmediato. No se devuelve dinero ni se borra nada." yes="Pasar a gratis" busy={busy} onNo={() => setAsking('')}
          onYes={() => run(() => setFree(supabase, plans, ws), ws.name + ' pasó a gratis.')} />
      )}
      {asking === 'suspend' && (
        <Confirm text="No podrá abrir salas nuevas. Si tiene una abierta, seguirá funcionando hasta que la cierre." yes="Suspender" busy={busy} onNo={() => setAsking('')}
          onYes={() => run(() => updateWorkspace(supabase, ws, { status: 'SUSPENDED' }), ws.name + ' quedó suspendida.')} />
      )}
      {asking === 'delete' && (
        <form className="rkp-form" onSubmit={remove}>
          <p className="rkp-hint">
            Se borran sus salas, canciones y resultados. No se puede deshacer.
            {isOwn ? ' Tu usuario de administrador se conserva.' : ' También se borra el usuario del dueño, salvo que tenga otra cuenta.'}
          </p>
          <label>Escribe “{ws.name}” para confirmar
            <input className="rkp-input" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoFocus />
          </label>
          <div className="rkp-actions">
            <button className="rkp-btn danger" disabled={busy || typed.trim() !== ws.name.trim()}>{busy ? 'Eliminando...' : 'Eliminar para siempre'}</button>
            <button type="button" className="rkp-btn" onClick={() => setAsking('')}>Cancelar</button>
          </div>
        </form>
      )}

      {error && <p className="rkp-notice" role="alert">{error}</p>}

      <form className="rkp-form" onSubmit={saveDate}>
        <label>Pro vence el
          <input className="rkp-input" type="date" value={date} min={toDateInput(new Date())} onChange={(e) => setDate(e.target.value)} />
        </label>
        <button className="rkp-btn" disabled={busy}>{date ? 'Guardar fecha' : 'Dejar sin vencimiento'}</button>
        <p className="rkp-soft rkp-hint">Guardar aquí activa Pro. Con la fecha vacía, no vence nunca.</p>
      </form>

      <form className="rkp-form" onSubmit={saveData}>
        <label>Nombre
          <input className="rkp-input" value={name} onChange={(e) => setName(e.target.value)} required pattern=".*\S.*" />
        </label>
        {!ws.owner_id && (
          <label>Correo del dueño
            <input className="rkp-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
        )}
        <button className="rkp-btn" disabled={busy}>Guardar datos</button>
      </form>
    </div>
  )
}

function Confirm({ text, yes, busy, onYes, onNo }) {
  return (
    <div className="rkp-form">
      <p className="rkp-hint">{text}</p>
      <div className="rkp-actions">
        <button type="button" className="rkp-btn danger" disabled={busy} onClick={onYes}>{yes}</button>
        <button type="button" className="rkp-btn" disabled={busy} onClick={onNo}>Cancelar</button>
      </div>
    </div>
  )
}

export default function AdminClients({ data, emails, openId, setOpenId, ownId, callApi, reload }) {
  const [search, setSearch] = useState('')
  const [creating, setCreating] = useState(false)
  const [message, setMessage] = useState('')
  if (!data) return <Loading />

  const mailOf = (ws) => ws.owner_id
    ? (emails === null ? 'Cargando correo...' : emails[ws.owner_id] || 'Correo no disponible')
    : pendingEmail(ws) || 'Sin dueño'
  const needle = plain(search.trim())
  const rows = data.workspaces.filter((ws) => !needle || plain(ws.name + ' ' + mailOf(ws)).includes(needle))

  function done(text) {
    return reload().then(() => {
      setMessage(text)
      setCreating(false)
    })
  }

  return (
    <>
      <div className="rkp-bar">
        <input className="rkp-input" type="search" aria-label="Buscar cuenta" placeholder="Buscar por nombre o correo" value={search} onChange={(e) => setSearch(e.target.value)} />
        {!creating && <button type="button" className="rkp-btn main" onClick={() => { setCreating(true); setMessage('') }}>Crear cuenta</button>}
      </div>
      {creating && <NewAccount plans={data.plans} onDone={done} onCancel={() => setCreating(false)} />}
      <div role="status">{message && <p className="rkp-notice ok">{message}</p>}</div>

      {rows.length === 0 ? (
        <p className="rkp-soft">{needle ? 'Ninguna cuenta coincide con “' + search.trim() + '”.' : 'Todavía no hay cuentas.'}</p>
      ) : (
        <div className="rkp-list">
          {rows.map((ws) => {
            const state = accountState(ws)
            const open = openId === ws.id
            return (
              <div className="rkp-row" key={ws.id}>
                <button type="button" className="rkp-row-main" aria-expanded={open} onClick={() => { setOpenId(open ? null : ws.id); setMessage('') }}>
                  <span>
                    <span className="rkp-row-name">{ws.name}</span><br />
                    <span className="rkp-row-mail">{mailOf(ws)}</span>
                  </span>
                  <span className={'rkp-state ' + state.kind}>{state.label}</span>
                  <span className="rkp-soft">
                    {state.expiresAt ? 'Vence el ' + shortDate(state.expiresAt) : state.isPro ? 'Sin vencimiento' : ''}
                  </span>
                  <span className="rkp-chev" aria-hidden="true">›</span>
                </button>
                {open && (
                  <Detail key={JSON.stringify([ws.plan, ws.status, ws.name, ws.settings, ws.subscriptions])} ws={ws} state={state} plans={data.plans}
                    isOwn={ws.owner_id === ownId} callApi={callApi} onDone={done} />
                )}
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}
