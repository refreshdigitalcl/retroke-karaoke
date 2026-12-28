import { Loading, money, shortDate } from './adminShared.jsx'

const STATUS = {
  approved: ['Aprobado', 'pro'],
  pending: ['Pendiente', 'prueba'],
  in_process: ['En revisión', 'prueba'],
  authorized: ['Autorizado', 'prueba'],
  rejected: ['Rechazado', 'vencida'],
  cancelled: ['Cancelado', ''],
  refunded: ['Devuelto', 'vencida'],
  charged_back: ['Contracargo', 'vencida']
}

export default function AdminPayments({ data }) {
  if (!data) return <Loading />
  if (data.payments.length === 0) {
    return <p className="rkp-soft">Todavía no hay pagos. Aparecen aquí apenas Mercado Pago avisa a Retroke.</p>
  }
  return (
    <>
      <div className="rkp-table-wrap" tabIndex={0} role="region" aria-label="Pagos">
        <table className="rkp-table">
          <thead><tr><th>Fecha</th><th>Cuenta</th><th>Estado</th><th className="num">Monto</th><th>N.º en Mercado Pago</th></tr></thead>
          <tbody>
            {data.payments.map((p) => {
              const [label, kind] = STATUS[p.status] || [p.status, '']
              const ws = p.subscriptions && p.subscriptions.workspaces
              return (
                <tr key={p.id}>
                  <td>{shortDate(p.created_at)}</td>
                  <td>{ws ? ws.name : 'Cuenta eliminada'}</td>
                  <td><span className={'rkp-state ' + kind}>{label}</span></td>
                  <td className="num">{money(p.amount)}</td>
                  <td>{p.provider_ref}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {data.payments.length === 200 && <p className="rkp-soft">Se muestran los 200 pagos más recientes.</p>}
    </>
  )
}
