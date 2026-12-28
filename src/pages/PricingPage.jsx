import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import RetrokeNavbar from '../components/RetrokeNavbar'

// Un solo servicio, una sola compra. El precio se lee del plan HOME PRO, el
// mismo que cobra api/create-preference.js (la columna se sigue llamando
// price_monthly, pero se paga una vez).

var PRO_FEATURES = [
  'Invitados ilimitados: escanean el QR y cantan',
  'Karaoke DJ: controlas toda la noche desde un solo panel',
  'Puntaje vocal Retroke Score',
  'Stickers y frases del público',
  'Tu logo en la pantalla',
  'Toda la música de espera Retroke Songs',
  'Datos curiosos de cada artista',
  'Vista previa de los videos',
  'Estadísticas de la noche'
]

var FREE_FEATURES = [
  'Hasta 10 participantes por sesión',
  'Pantalla para TV, cola y votación',
  'Tarjetas para compartir en Instagram',
  '24 horas de Pro para probar'
]

var GUEST_STEPS = [
  { title: 'Escanean', desc: 'Entran con el QR desde su celular, sin instalar nada ni pagar.' },
  { title: 'Cantan', desc: 'Eligen su canción y su video, y se suman a la cola.' },
  { title: 'Comparten', desc: 'Ven su resultado, siguen su progreso y publican su tarjeta en Instagram.' }
]

export default function PricingPage() {
  // undefined = cargando, null = no se pudo leer
  var [price, setPrice] = useState(undefined)

  useEffect(function () {
    supabase
      .from('plans')
      .select('price_monthly')
      .eq('workspace_type', 'HOME')
      .eq('code', 'PRO')
      .maybeSingle()
      .then(function (result) {
        setPrice(result.data ? Number(result.data.price_monthly) : null)
      })
  }, [])

  return (
    <div className="pr-page">
      <RetrokeNavbar active="precios" />

      <main className="pr-main">
        <section className="pr-hero">
          <div>
            <h1 className="pr-title">Un pago. Todo Retroke.</h1>
            <p className="pr-lead">
              Tú compras y controlas el karaoke. Tus invitados solo escanean, cantan y guardan sus resultados.
            </p>
            <h2 className="pr-sub">Lo que hacen tus invitados</h2>
            <dl className="pr-steps">
              {GUEST_STEPS.map(function (s) {
                return (
                  <div key={s.title}>
                    <dt>{s.title}</dt>
                    <dd>{s.desc}</dd>
                  </div>
                )
              })}
            </dl>
          </div>

          <div className="pr-card">
            <h2 className="pr-card-name">Retroke Pro</h2>
            <p className="pr-price">
              {price === undefined && <span className="pr-price-wait">Cargando precio...</span>}
              {price === null && <span className="pr-price-wait">Verás el precio antes de pagar</span>}
              {price > 0 && '$' + price.toLocaleString('es-CL')}
            </p>
            <p className="pr-once">Pago único en pesos chilenos. Sin mensualidades.</p>
            <ul className="pr-list">
              {PRO_FEATURES.map(function (f) { return <li key={f}>{f}</li> })}
            </ul>
            <a href="/comenzar" className="pr-buy">Comprar Retroke Pro</a>
            <p className="pr-note">Pagas con Mercado Pago.</p>
          </div>
        </section>

        <section className="pr-free">
          <div>
            <h2 className="pr-sub">¿Prefieres probar antes?</h2>
            <ul className="pr-free-list">
              {FREE_FEATURES.map(function (f) { return <li key={f}>{f}</li> })}
            </ul>
          </div>
          <a href="/comenzar?plan=gratis" className="pr-try">Crear cuenta gratis</a>
        </section>
      </main>

      <style>{`
        .pr-page { min-height: 100vh; background: #05030a; color: #f5f2fa; font-family: 'Space Grotesk', 'Poppins', sans-serif; }
        .pr-main { max-width: 1080px; margin: 0 auto; padding: 132px 24px 72px; }
        .pr-hero { display: grid; grid-template-columns: 1.1fr 1fr; gap: 64px; align-items: start; }
        .pr-title { font-size: clamp(38px, 6vw, 64px); font-weight: 700; line-height: 1.02; letter-spacing: -0.03em; text-wrap: balance; }
        .pr-lead { margin-top: 20px; font-size: 18px; line-height: 1.55; color: #c9c3d6; max-width: 46ch; }
        .pr-sub { font-size: 18px; font-weight: 700; }
        .pr-hero .pr-sub { margin-top: 48px; }
        .pr-steps { margin-top: 8px; }
        .pr-steps > div { display: grid; grid-template-columns: 110px 1fr; gap: 16px; padding: 16px 0; border-bottom: 1px solid rgba(255,255,255,0.12); }
        .pr-steps dt { font-weight: 700; color: #F4D03F; }
        .pr-steps dd { margin: 0; color: #c9c3d6; line-height: 1.5; font-size: 15px; }
        .pr-card { background: #120c1d; border: 1px solid rgba(233,30,140,0.55); border-radius: 20px; padding: 32px; }
        .pr-card-name { font-size: 20px; font-weight: 700; }
        .pr-price { margin-top: 12px; font-size: 52px; font-weight: 700; letter-spacing: -0.03em; line-height: 1.1; min-height: 58px; font-variant-numeric: tabular-nums; }
        .pr-price-wait { font-size: 18px; font-weight: 500; letter-spacing: 0; color: #c9c3d6; }
        .pr-once { margin-top: 4px; font-size: 14px; color: #c9c3d6; }
        .pr-list { list-style: none; margin: 24px 0 28px; padding: 0; display: grid; gap: 11px; }
        .pr-list li, .pr-free-list li { position: relative; padding-left: 24px; font-size: 15px; line-height: 1.45; }
        .pr-list li::before, .pr-free-list li::before { content: '✓'; position: absolute; left: 0; color: #7ED957; font-weight: 700; }
        .pr-buy, .pr-try { display: flex; align-items: center; justify-content: center; min-height: 52px; padding: 0 24px; border-radius: 12px; font-weight: 700; font-size: 16px; text-align: center; }
        .pr-buy { background: #D11A7D; color: #fff; }
        .pr-buy:hover { background: #E91E8C; }
        .pr-try { border: 1px solid rgba(255,255,255,0.4); color: #fff; }
        .pr-try:hover { border-color: #fff; }
        .pr-buy:focus-visible, .pr-try:focus-visible { outline: 3px solid #F4D03F; outline-offset: 3px; }
        .pr-note { margin-top: 12px; font-size: 13px; color: #a9a2b8; text-align: center; }
        .pr-free { margin-top: 72px; padding-top: 32px; border-top: 1px solid rgba(255,255,255,0.12); display: flex; align-items: center; justify-content: space-between; gap: 32px; }
        .pr-free-list { list-style: none; margin: 16px 0 0; padding: 0; display: grid; grid-template-columns: repeat(2, auto); gap: 10px 32px; color: #c9c3d6; }
        @media (max-width: 860px) {
          .pr-main { padding: 104px 20px 56px; }
          .pr-hero { grid-template-columns: 1fr; gap: 40px; }
          .pr-card { padding: 24px; }
          .pr-free { flex-direction: column; align-items: stretch; }
          .pr-free-list { grid-template-columns: 1fr; }
          .pr-steps > div { grid-template-columns: 92px 1fr; }
        }
      `}</style>
    </div>
  )
}
