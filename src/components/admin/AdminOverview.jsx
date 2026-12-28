import { summarize } from '../../lib/adminAccounts.js'
import { Loading, money, shortDate } from './adminShared.jsx'

export default function AdminOverview({ data, onOpen }) {
  if (!data) return <Loading />
  const s = summarize(data.workspaces, data.monthPayments)
  const month = new Date().toLocaleDateString('es-CL', { month: 'long' })

  return (
    <>
      <section className="rkp-income">
        <p className="rkp-label">Ingresos de {month}</p>
        <p className="rkp-income-value">{money(s.income)}</p>
        <p className="rkp-soft">{s.sales === 0 ? 'Todavía no hay ventas este mes.' : s.sales + (s.sales === 1 ? ' venta aprobada' : ' ventas aprobadas')}</p>
      </section>

      <dl className="rkp-figures">
        <div><dt>Cuentas Pro</dt><dd>{s.pro}</dd></div>
        <div><dt>Pruebas activas</dt><dd>{s.trials}</dd></div>
        <div><dt>Cuentas en total</dt><dd>{data.workspaces.length}</dd></div>
        <div><dt>Salas abiertas</dt><dd>{data.openSessions}</dd></div>
      </dl>

      {data.webhookErrors > 0 && (
        <p className="rkp-notice" role="status">
          Mercado Pago envió {data.webhookErrors === 1 ? 'un aviso que falló' : data.webhookErrors + ' avisos que fallaron'} en los últimos 30 días. Compara la sección Pagos con tu cuenta de Mercado Pago.
        </p>
      )}

      <section className="rkp-block">
        <h2 className="rkp-h2">Vencen en los próximos 7 días</h2>
        {s.expiring.length === 0 ? (
          <p className="rkp-soft">Ninguna cuenta Pro está por vencer.</p>
        ) : (
          <ul className="rkp-simple">
            {s.expiring.map(({ ws, state }) => (
              <li key={ws.id}>
                <button type="button" className="rkp-link" onClick={() => onOpen(ws)}>{ws.name}</button>
                <span>{state.days <= 1 ? 'Vence en menos de un día' : 'Quedan ' + state.days + ' días'} ({shortDate(state.expiresAt)})</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
