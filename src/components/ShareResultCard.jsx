import { forwardRef } from 'react'
import { CARD, CARD_ART, CARD_BARS, CARD_REACTIONS, CARD_SAFE, CARD_URL, cardNameSize, cardScoreColor, cardSongSize, reactionsLabel } from '../lib/cardTheme'

// Tarjeta "Momento Retroke" en pantalla: lo que se ve al terminar de cantar
// (RegisterForm.jsx) y en la pagina publica /r/:id (SharePerformance.jsx).
// La imagen que se descarga o comparte NO sale de aca: la arma el servidor en
// api/momento-card.js. Si cambia una, tiene que cambiar la otra.
//
// Medidas: todo va en px(n), donde n son pixeles de la imagen final de 1080 de
// ancho. Asi la tarjeta es la misma en cualquier celular y los numeros se
// copian tal cual al servidor.
//
// Lecciones que no hay que perder:
// - El 9:16 se hace con aspect-ratio + min-width. Con padding-top y todo el
//   contenido en absolute, la tarjeta colapsaba a 0 dentro de un flex centrado.
// - La caratula se ancla arriba (50% 0%): las portadas suelen traer texto en el
//   borde superior y centrada quedaba cortado.
// - Nada importante fuera de CARD_SAFE: Instagram tapa esas franjas.
const px = (n) => 'calc(' + n + ' * 100cqw / 1080)'

// iTunes entrega un thumbnail de 60x60; el mismo archivo existe en grande.
function getHiResArtwork(url) {
  if (!url) return url
  return url.replace(/\/\d+x\d+(bb)?\.(jpg|jpeg|png)(\?.*)?$/i, '/1200x1200bb.$2')
}

const ShareResultCard = forwardRef(function ShareResultCard(
  {
    singerName, avatar, photoUrl, song, artistName, artworkUrl, notaFinal, vocalScore, subScores,
    confidence, levelName, rank, followCounts, topReactions, totalReactions
  },
  ref
) {
  const name = singerName || 'Cantante Retroke'
  const songTitle = song || 'Canción'
  const nota = notaFinal !== null && notaFinal !== undefined ? Number(notaFinal).toFixed(1) : '-'
  const hasVocalScore = vocalScore !== null && vocalScore !== undefined
  const reactions = Array.isArray(topReactions) ? topReactions.slice(0, CARD_REACTIONS) : []
  const artwork = getHiResArtwork(artworkUrl)
  const details = subScores
    ? [['Afinación', subScores.pitchScore], ['Ritmo', subScores.rhythmScore], ['Estabilidad', subScores.stabilityScore], ['Energía', subScores.energyScore]]
    : []
  const hasDetails = hasVocalScore && details.length > 0 && details.every((d) => typeof d[1] === 'number')

  return (
    <div ref={ref} className="momento">
      <div className="momento-inner">
        <div className="momento-hero">
          {artwork ? (
            <div className="momento-art" role="img" aria-label={'Carátula de ' + songTitle} data-bg-src={artwork} style={{ backgroundImage: 'url("' + artwork + '")' }} />
          ) : (
            <div className="momento-noart" aria-hidden="true">🎵</div>
          )}
          <div className="momento-scrim" />
          <div className="momento-fade" />
          <div className="momento-who">
            <div className="momento-person">
              <span className="momento-avatar">{photoUrl ? <img src={photoUrl} alt="" /> : (avatar || '🎤')}</span>
              <p className="momento-name" style={{ fontSize: px(cardNameSize(name)) }}>{name}</p>
            </div>
            {(levelName || rank || followCounts) && (
              <div className="momento-tags">
                {levelName && <span className="is-yellow">{levelName}</span>}
                {rank && <span className="is-yellow">#{rank.rank} en Retroke</span>}
                {followCounts && <span>{followCounts.followers} seguidores</span>}
                {followCounts && <span>{followCounts.following} seguidos</span>}
              </div>
            )}
          </div>
        </div>

        <div className="momento-sheet">
          <p className="momento-song" style={{ fontSize: px(cardSongSize(songTitle)) }}>{songTitle}</p>
          {artistName && <p className="momento-artist">{artistName}</p>}

          <div className="momento-box">
            <div className="momento-row">
              <div>
                <p className="momento-label">Nota final</p>
                <p className="momento-big" style={{ color: CARD.yellow }}>{nota}</p>
              </div>
              {hasVocalScore && (
                <div>
                  <p className="momento-label">Retroke Score</p>
                  <p className="momento-big" style={{ color: cardScoreColor(vocalScore) }}>{vocalScore}<small>de 100</small></p>
                </div>
              )}
            </div>
            {hasDetails && (
              <div className="momento-row momento-details">
                {details.map(([label, value]) => (
                  <div key={label}>
                    <p className="momento-label">{label}</p>
                    <p className="momento-value">{value}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {reactions.length > 0 && (
            <div className="momento-box momento-reactions">
              <p className="momento-emojis">{reactions.map((r) => <span key={r.emoji}>{r.emoji}</span>)}</p>
              {totalReactions > 0 && <p>{reactionsLabel(totalReactions)}</p>}
            </div>
          )}
          {confidence === 'baja' && <p className="momento-note">Medición con señal limitada</p>}

          <div className="momento-foot">
            <p className="momento-claim">El karaoke cambió para siempre</p>
            <p className="momento-site">{CARD_URL}</p>
          </div>

          <div className="momento-bars" aria-hidden="true">
            {CARD_BARS.map((h, i) => <i key={i} style={{ height: px(h) }} />)}
          </div>
        </div>
      </div>

      <style>{`
        .momento { container-type: inline-size; position: relative; width: 100%; min-width: 260px; max-width: 400px; aspect-ratio: 9 / 16; color: #fff; font-family: 'Poppins', system-ui, sans-serif; font-variant-numeric: tabular-nums; }
        .momento p { margin: 0; }
        .momento-inner { width: 100%; height: 100%; display: flex; flex-direction: column; overflow: hidden; box-sizing: border-box; border: ${px(5)} solid ${CARD.border}; border-radius: ${px(72)}; background: ${CARD.bg}; animation: momentoIn 0.55s cubic-bezier(0.16, 1, 0.3, 1) both; }
        @keyframes momentoIn { from { opacity: 0; transform: scale(0.98); } }
        @media (prefers-reduced-motion: reduce) { .momento-inner { animation: none; } }

        .momento-hero { position: relative; flex: 1; min-height: 0; overflow: hidden; background: ${CARD.hero}; }
        .momento-art, .momento-scrim, .momento-noart { position: absolute; inset: 0; }
        .momento-art { bottom: auto; height: ${px(CARD_ART)}; background-size: cover; background-position: 50% 0%; }
        .momento-noart { display: grid; place-items: center; font-size: ${px(120)}; }
        .momento-scrim { background: ${CARD.scrim}; }
        .momento-fade { position: absolute; left: 0; right: 0; bottom: -2px; height: 65%; background: ${CARD.fade}; }
        .momento-who { position: absolute; left: ${px(CARD_SAFE.side)}; right: ${px(CARD_SAFE.side)}; bottom: ${px(20)}; }
        .momento-person { display: flex; align-items: center; gap: ${px(28)}; }
        .momento-avatar { width: ${px(132)}; height: ${px(132)}; flex: none; border-radius: 50%; overflow: hidden; display: grid; place-items: center; font-size: ${px(68)}; line-height: 1; background: ${CARD.pink}; }
        .momento-avatar img { width: 100%; height: 100%; object-fit: cover; }
        .momento-name { min-width: 0; font-weight: 700; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .momento-tags { display: flex; flex-wrap: wrap; gap: ${px(14)}; margin-top: ${px(24)}; }
        .momento-tags span { padding: ${px(8)} ${px(24)}; border-radius: ${px(24)}; font-size: ${px(29)}; font-weight: 600; line-height: 1.4; white-space: nowrap; background: rgba(11,7,20,0.65); border: ${px(3)} solid rgba(255,255,255,0.28); }
        .momento-tags .is-yellow { color: ${CARD.yellow}; border-color: rgba(244,208,63,0.6); }

        .momento-sheet { position: relative; flex: none; display: flex; flex-direction: column; padding: ${px(10)} ${px(CARD_SAFE.side)} ${px(CARD_SAFE.bottom)}; background: ${CARD.glowPink}, ${CARD.glowViolet}; }
        .momento-sheet::before { content: ''; position: absolute; left: 0; right: 0; top: -2px; height: 3px; background: ${CARD.bg}; }
        .momento-song { font-weight: 700; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .momento-artist { font-size: ${px(36)}; line-height: 1.4; color: ${CARD.soft}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .momento-box { margin-top: ${px(24)}; padding: ${px(30)} ${px(36)}; border-radius: ${px(48)}; background: ${CARD.panel}; }
        .momento-row { display: flex; }
        .momento-row > div { flex: 1; min-width: 0; }
        .momento-label { font-size: ${px(32)}; line-height: 1.3; color: ${CARD.soft}; white-space: nowrap; }
        .momento-big { font-size: ${px(124)}; font-weight: 700; line-height: 1.15; white-space: nowrap; }
        .momento-big small { margin-left: ${px(14)}; font-size: ${px(34)}; font-weight: 400; color: ${CARD.soft}; }
        .momento-details { margin-top: ${px(18)}; }
        .momento-details .momento-label { font-size: ${px(30)}; }
        .momento-value { font-size: ${px(54)}; font-weight: 600; line-height: 1.25; }
        .momento-reactions { display: flex; align-items: center; justify-content: space-between; margin-top: ${px(18)}; padding: ${px(18)} ${px(36)}; font-size: ${px(34)}; line-height: 1.4; color: ${CARD.soft}; }
        .momento-emojis { display: flex; gap: ${px(4)}; font-size: ${px(60)}; line-height: 1.2; color: #fff; }
        .momento-note { margin-top: ${px(14)} !important; font-size: ${px(28)}; line-height: 1.4; color: ${CARD.soft}; }
        .momento-foot { margin-top: ${px(40)}; text-align: center; }
        .momento-claim { font-size: ${px(36)}; font-weight: 600; line-height: 1.4; }
        .momento-site { font-size: ${px(34)}; font-weight: 600; line-height: 1.3; color: ${CARD.yellow}; }
        .momento-bars { position: absolute; left: 0; right: 0; bottom: 0; display: flex; align-items: flex-end; justify-content: center; gap: ${px(12)}; opacity: 0.75; }
        .momento-bars i { width: ${px(24)}; flex: none; border-radius: ${px(12)} ${px(12)} 0 0; background: linear-gradient(180deg, ${CARD.pink}, ${CARD.violet}); }
      `}</style>
    </div>
  )
})

export default ShareResultCard
