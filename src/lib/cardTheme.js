// Estilo de la tarjeta "Momento Retroke". Lo comparten la version en pantalla
// (components/ShareResultCard.jsx) y la imagen que se descarga o comparte
// (api/momento-card.js), para que nunca se vean distintas. Son los mismos
// colores del panel Karaoke DJ. Sin imports: tambien corre en el servidor.
export const CARD = {
  bg: '#0b0714',
  yellow: '#F4D03F',
  green: '#7ED957',
  pink: '#E91E8C',
  violet: '#8B5CF6',
  border: '#5B3AA8',
  soft: 'rgba(255,255,255,0.72)',
  panel: 'rgba(255,255,255,0.07)',
  fade: 'linear-gradient(180deg, rgba(11,7,20,0) 0%, rgba(11,7,20,0.6) 45%, #0b0714 100%)',
  scrim: 'linear-gradient(180deg, rgba(11,7,20,0.6) 0%, rgba(11,7,20,0.1) 30%, rgba(11,7,20,0.1) 100%)',
  glowPink: 'radial-gradient(circle at 0% 100%, rgba(233,30,140,0.34), rgba(233,30,140,0) 60%)',
  glowViolet: 'radial-gradient(circle at 100% 100%, rgba(139,92,246,0.42), rgba(139,92,246,0) 60%)',
  hero: 'linear-gradient(135deg, #5a1446 0%, #1a0d2b 55%, #35206b 100%)'
}

// Zona segura de una historia de Instagram (1080x1920): arriba tapa con el
// perfil y los botones, abajo con la barra de respuesta. Textos y
// puntajes van siempre dentro; fuera solo hay fondo y adorno.
export const CARD_SAFE = { top: 250, bottom: 320, side: 72 }
// La caratula ocupa todo el alto que dejan los textos, asi nunca queda un hueco
// si faltan reacciones o puntaje de voz. La foto se dibuja siempre de este alto,
// anclada arriba, y lo que sobra queda recortado.
export const CARD_ART = 1080
export const CARD_URL = 'www.retroke.cl'

// Cuantos emojis distintos entran en la cajita de reacciones.
export const CARD_REACTIONS = 4

// Ecualizador que adorna la franja de abajo, la que Instagram puede tapar.
// Altos en pixeles de la imagen final; barra de 24 y separacion de 12.
export const CARD_BARS = Array.from({ length: 30 }, (_, i) =>
  Math.round(70 + 85 * Math.abs(Math.sin(i * 0.9)) + 85 * Math.abs(Math.sin(i * 0.37 + 1)))
)

// Verde desde 80, como en el panel. Bajo eso siempre amarillo: el rojo le sirve
// a quien maneja la noche, pero nadie comparte una tarjeta que lo reta.
export function cardScoreColor(score) {
  return score >= 80 ? CARD.green : CARD.yellow
}

// Tamaño del texto en pixeles de la imagen final (1080 de ancho) para que un
// nombre o un titulo largo entre en su linea.
export function cardNameSize(name) {
  const n = (name || '').length
  return n <= 11 ? 84 : n <= 17 ? 62 : 46
}
export function cardSongSize(song) {
  const n = (song || '').length
  return n <= 26 ? 56 : n <= 38 ? 44 : 36
}

export function reactionsLabel(total) {
  return total + (total === 1 ? ' reacción' : ' reacciones')
}
