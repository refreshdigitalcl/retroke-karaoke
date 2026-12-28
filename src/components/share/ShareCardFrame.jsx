import { forwardRef } from 'react'
import { CARD_SAFE } from '../../lib/cardTheme'

// Fase 14 de Retroke World ("Viralidad"), ver
// retroke-world-diagnostico-tecnico.md seccion 7 y punto 39 del prompt
// maestro. Frame 9:16 reusable para las tarjetas compartibles NUEVAS
// (ranking, logro, desafio) -- mismos colores y tipografia que el panel DJ y las mismas
// reglas de html2canvas que ya resolvio ShareResultCard.jsx (texto en
// color solido, nunca degradado; imagenes precargadas antes de capturar
// via waitForImages en lib/shareCard.js; useCORS activado ahi mismo).
//
// A proposito NO se toco ShareResultCard.jsx para extraer esto: es codigo
// ya probado en produccion con lecciones de html2canvas dificiles de volver
// a aprender si algo sale mal ahi. En vez de arriesgar una regresion en el
// flujo de compartir resultado (que ya funciona), este frame es la base
// nueva y separada (namespace de clases "wcard-*", sin colision con
// "share-card*") para las tres tarjetas nuevas de esta fase.

export const WCARD_LOGO_SRC = '/landing/retroke-logo-oficial-neon.png'

// Medidas relativas al ancho de la tarjeta: se ve igual en cualquier celular y
// el contenido cabe siempre en la zona que Instagram no tapa (CARD_SAFE).
export const u = (n) => 'calc(' + n + ' * 100cqw / 460)'

export const ShareCardFrame = forwardRef(function ShareCardFrame(props, ref) {
  return (
    <div ref={ref} className="wcard-frame">
      <style>{`
        .wcard-frame {
          width: 100%; max-width: 440px; aspect-ratio: 9 / 16; border-radius: 28px; position: relative; container-type: inline-size; overflow: hidden;
          background: radial-gradient(circle at 0% 0%, rgba(233,30,140,0.4), rgba(233,30,140,0) 55%), radial-gradient(circle at 100% 100%, rgba(139,92,246,0.45), rgba(139,92,246,0) 55%), #0b0714;
          border: 2px solid #5B3AA8; box-sizing: border-box; display: flex; align-items: center; justify-content: center; padding: 0;
        }
        .wcard { position: absolute; z-index: 1; box-sizing: border-box; left: 0; right: 0; top: ${CARD_SAFE.top / 19.2}%; bottom: ${CARD_SAFE.bottom / 19.2}%; padding: 0 ${u(30)}; justify-content: center; font-family: 'Poppins', system-ui, sans-serif; color: #fff; display: flex; flex-direction: column; align-items: center; gap: ${u(12)}; }
        .wcard-logo { height: ${u(38)}; width: auto; flex-shrink: 0; }
        .wcard-avatar-wrap { width: ${u(104)}; height: ${u(104)}; margin-top: ${u(10)}; border-radius: 9999px; overflow: hidden; display: flex; align-items: center; justify-content: center; flex-shrink: 0; background: #E91E8C; }
        .wcard-avatar { font-size: ${u(54)}; line-height: 1; }
        .wcard-avatar-photo { width: ${u(104)}; height: ${u(104)}; object-fit: cover; display: block; }
        .wcard-name { max-width: 100%; font-size: ${u(26)}; font-weight: 700; text-align: center; line-height: 1.2; overflow-wrap: anywhere; }
        .wcard-vs { font-size: ${u(14)}; color: rgba(255,255,255,0.72); text-align: center; }
        .wcard-level { font-size: ${u(13)}; font-weight: 600; padding: ${u(4)} ${u(14)}; border-radius: ${u(10)}; border: 1px solid rgba(244,208,63,0.6); color: #F4D03F; background: rgba(11,7,20,0.65); }
        .wcard-box { width: 100%; margin: ${u(8)} 0; display: flex; flex-direction: column; align-items: center; padding: ${u(20)} ${u(16)}; border-radius: ${u(20)}; background: rgba(255,255,255,0.07); box-sizing: border-box; gap: ${u(6)}; }
        .wcard-box-label { font-size: ${u(15)}; color: rgba(255,255,255,0.72); }
        .wcard-box-value { font-size: ${u(50)}; font-weight: 700; line-height: 1.15; color: #F4D03F; text-align: center; }
        .wcard-box-sub { font-size: ${u(14)}; line-height: 1.45; color: rgba(255,255,255,0.72); text-align: center; }
        .wcard-badge-done { font-size: ${u(14)}; font-weight: 600; color: #7ED957; }
        .wcard-footer { font-size: ${u(15)}; font-weight: 700; text-align: center; }
        .wcard-footer-sub { margin-top: ${u(2)}; font-size: ${u(13)}; font-weight: 600; color: #F4D03F; }
      `}</style>
      <div className="wcard">{props.children}</div>
    </div>
  )
})
