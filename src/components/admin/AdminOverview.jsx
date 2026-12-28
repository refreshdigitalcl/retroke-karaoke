import { summarize } from '../../lib/adminAccounts.js'
import { Loading, money, shortDate } from './adminShared.jsx'

export default function AdminOverview({ data, onOpen }) {
  if (!data) return <Loading />
  const s = summarize(data.workspaces, data.monthPayments)
  const month = new Date().toLocaleDateString('es-CL', { month: 'long' })

  return (
    <>
      <section className="ad-income">
        <p className="ad-label">Ingresos de {month}</p>
        <p className="ad-income-value">{money(s.income)}</p>
        <p className="ad-soft">{s.sales === 0 ? 'Todavía no hay ventas este mes.' : s.sales + (s.sales === 1 ? ' venta aprobada' : ' ventas aprobadas')}</p>
      </section>

      <dl className="ad-figures">
        <div><dt>Cuentas Pro</dt><dd>{s.pro}</dd></div>
        <div><dt>Pruebas activas</dt><dd>{s.trials}</dd></div>
        <div><dt>Cuentas en total</dt><dd>{data.workspaces.length}</dd></div>
        <div><dt>Salas abiertas</dt><dd>{data.openSessions}</dd></div>
      </dl>

      {data.webhookErrors > 0 && (
        <p className="ad-notice" role="status">
          Mercado Pago envió {data.webhookErrors === 1 ? 'un aviso que falló' : data.webhookErrors + ' avisos que fallaron'} en los últimos 30 días. Compara la sección Pagos con tu cuenta de Mercado Pago.
        </p>
      )}

      <section className="ad-block">
        <h2 className="ad-h2">Vencen en los próximos 7 días</h2>
        {s.expiring.length === 0 ? (
          <p className="ad-soft">Ninguna cuenta Pro está por vencer.</p>
        ) : (
          <ul className="ad-simple">
            {s.expiring.map(({ ws, state }) => (
              <li key={ws.id}>
                <button type="button" className="ad-link" onClick={() => onOpen(ws)}>{ws.name}</button>
                <span>{state.days <= 1 ? 'Vence en menos de un día' : 'Quedan ' + state.days + ' días'} ({shortDate(state.expiresAt)})</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
