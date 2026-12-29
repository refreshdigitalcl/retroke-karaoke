import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import RetrokeNavbar from '../components/RetrokeNavbar'

// Un solo servicio: cada compra da 30 dias de Pro. El precio se lee del plan HOME PRO, el
// mismo que cobra api/create-preference.js.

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
      <div className="pr-photo" aria-hidden="true" />
      <RetrokeNavbar active="precios" />

      <main className="pr-main">
        <header className="pr-head">
          <h1>Todo Retroke por 30 días</h1>
          <p>Tú compras y controlas el karaoke. Tus invitados solo escanean y cantan.</p>
        </header>

        <section className="pr-card pr-pro">
          <div className="pr-offer">
            <h2>Retroke Pro</h2>
            <p className="pr-price">
              {price === undefined && <span className="pr-price-wait">Cargando precio...</span>}
              {price === null && <span className="pr-price-wait">Verás el precio antes de pagar</span>}
              {price > 0 && '$' + price.toLocaleString('es-CL')}
            </p>
            <p className="pr-soft">Por 30 días, en pesos chilenos. No se renueva solo.</p>
            <a href="/comenzar" className="pr-buy">Comprar Retroke Pro</a>
            <p className="pr-soft pr-pay">Pagas con Mercado Pago</p>
          </div>
          <ul className="pr-list">
            {PRO_FEATURES.map(function (f) { return <li key={f}>{f}</li> })}
          </ul>
        </section>

        <div className="pr-pair">
          <section className="pr-card pr-guests">
            <h2>Tus invitados no pagan</h2>
            <dl>
              {GUEST_STEPS.map(function (s) {
                return (
                  <div key={s.title}>
                    <dt>{s.title}</dt>
                    <dd>{s.desc}</dd>
                  </div>
                )
              })}
            </dl>
          </section>

          <section className="pr-card pr-free">
            <h2>Prueba gratis primero</h2>
            <ul className="pr-list">
              {FREE_FEATURES.map(function (f) { return <li key={f}>{f}</li> })}
            </ul>
            <a href="/comenzar?plan=gratis" className="pr-try">Crear cuenta gratis</a>
          </section>
        </div>
      </main>

      <style>{`
        /* Mismo estilo de la portada y el panel Karaoke DJ. */
        .pr-page { position: relative; min-height: 100dvh; overflow-x: hidden; background: #05030a; color: #fff; font-family: 'Poppins', system-ui, sans-serif; }
        .pr-page h1, .pr-page h2, .pr-page p, .pr-page ul, .pr-page dl, .pr-page dd { margin: 0; padding: 0; }
        .pr-photo { position: absolute; inset: 0 0 auto; height: clamp(400px, 52vw, 700px); background: url(/landing/bg-planes-crew.jpg) 50% 22% / cover; }
        /* Baja 2px mas que la foto para que no asome una linea en el borde. */
        .pr-photo::after { content: ''; position: absolute; inset: 0 0 -2px; background: linear-gradient(to bottom, rgba(5,3,10,0.1) 30%, rgba(5,3,10,0.78) 68%, #05030a 96%); }
        .pr-main { position: relative; max-width: 1008px; margin: 0 auto; padding: clamp(228px, 27vw, 420px) 24px 72px; }
        .pr-head { text-align: center; }
        .pr-head h1 { font-size: clamp(28px, 4.4vw, 48px); font-weight: 700; line-height: 1.12; text-wrap: balance; text-shadow: 0 1px 16px rgba(5,3,10,0.7); }
        .pr-head p { max-width: 520px; margin: 10px auto 0; font-size: 17px; line-height: 1.5; color: rgba(255,255,255,0.88); text-wrap: balance; text-shadow: 0 1px 12px rgba(5,3,10,0.8); }
        .pr-card { border-radius: 24px; padding: 32px; background: radial-gradient(circle at 0 0, rgba(233,30,140,0.34), transparent 55%), radial-gradient(circle at 100% 100%, rgba(139,92,246,0.4), transparent 55%), rgba(11,7,20,0.94); border: 1px solid rgba(139,92,246,0.45); }
        .pr-card h2 { font-size: 22px; font-weight: 700; line-height: 1.25; }
        .pr-soft { text-wrap: balance; font-size: 15px; line-height: 1.5; color: rgba(255,255,255,0.75); }

        .pr-pro { display: grid; grid-template-columns: 1fr 1fr; align-items: center; gap: 48px; margin-top: 28px; padding: 40px; }
        .pr-offer { text-align: center; }
        .pr-price { min-height: 84px; display: grid; place-items: center; font-size: 72px; font-weight: 700; line-height: 84px; letter-spacing: -0.02em; color: #F4D03F; text-shadow: 0 0 30px rgba(244,208,63,0.35); }
        .pr-price-wait { font-size: 18px; font-weight: 500; line-height: 1.4; letter-spacing: 0; color: rgba(255,255,255,0.85); text-shadow: none; }
        .pr-buy, .pr-try { display: flex; align-items: center; justify-content: center; min-height: 56px; padding: 8px 20px; border-radius: 16px; color: #fff; font-size: 17px; font-weight: 700; text-align: center; transition: transform 0.12s ease, filter 0.12s ease, background 0.12s ease; }
        .pr-buy { margin-top: 20px; min-height: 60px; font-size: 18px; background: linear-gradient(90deg, #D4187E, #7C4DEB); box-shadow: 0 10px 34px -10px rgba(233,30,140,0.8); }
        .pr-buy:hover { filter: brightness(1.1); }
        .pr-try { margin-top: auto; border: 1px solid rgba(255,255,255,0.5); }
        .pr-try:hover { background: rgba(255,255,255,0.1); }
        .pr-buy:active, .pr-try:active { transform: scale(0.98); }
        .pr-buy:focus-visible, .pr-try:focus-visible { outline: 3px solid #F4D03F; outline-offset: 3px; }
        .pr-pay { margin-top: 12px !important; }

        .pr-list { list-style: none; display: grid; gap: 12px; }
        .pr-list li { position: relative; padding-left: 28px; font-size: 16px; line-height: 1.45; }
        .pr-list li::before { content: '✓'; position: absolute; left: 0; color: #7ED957; font-weight: 700; }

        .pr-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 16px; }
        .pr-guests dl { display: grid; gap: 16px; margin-top: 18px; }
        .pr-guests dt { font-size: 17px; font-weight: 700; color: #F4D03F; }
        .pr-guests dd { margin-top: 2px; font-size: 16px; line-height: 1.45; color: rgba(255,255,255,0.85); }
        .pr-free { display: flex; flex-direction: column; }
        .pr-free .pr-list { margin: 18px 0 24px; }

        /* En pantallas muy anchas la foto crece: se sube para que el titulo no
           quede sobre las caras. */
        @media (min-width: 1600px) { .pr-photo { background-position: 50% 38%; } }
        @media (max-width: 767px) {
          .pr-main { padding-left: 20px; padding-right: 20px; padding-bottom: 48px; }
          .pr-head p { font-size: 16px; }
          .pr-card, .pr-pro { padding: 24px 20px; }
          .pr-pro { grid-template-columns: minmax(0, 1fr); gap: 28px; margin-top: 22px; }
          .pr-price { min-height: 72px; font-size: 60px; line-height: 72px; }
          .pr-pair { grid-template-columns: minmax(0, 1fr); }
        }
        @media (prefers-reduced-motion: reduce) { .pr-buy, .pr-try { transition: none; } }
      `}</style>
    </div>
  )
}
