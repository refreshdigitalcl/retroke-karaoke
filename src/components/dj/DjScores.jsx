import { useState } from 'react'
import { buildScoreRows } from '../../lib/scoreTable'

const DETAILS = [
  { key: 'pitch', label: 'Afinación' },
  { key: 'rhythm', label: 'Ritmo' },
  { key: 'stability', label: 'Estabilidad' },
  { key: 'energy', label: 'Energía' }
]

const decimal = (n) => n.toLocaleString('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const scoreColor = (n) => (n >= 80 ? '#7ED957' : n >= 55 ? '#F4D03F' : '#FF7A70')

// Puntajes de la noche: una linea por presentacion y alto maximo con
// desplazamiento propio, para que el panel no crezca con cada cancion. En
// celular el detalle se abre al tocar la fila. showVocal es false en
// locales, donde Retroke no mide la voz y solo existen los votos.
export default function DjScores({ vocalResults, ratings, showVocal }) {
  const [openId, setOpenId] = useState(null)
  const rows = buildScoreRows(showVocal ? vocalResults : [], ratings)
  const scored = rows.filter((r) => r.score != null)
  const votes = ratings.length
  const audience = votes ? ratings.reduce((sum, r) => sum + r.score, 0) / votes : null

  return (
    <section className="djp" aria-labelledby="djp-title">
      <div className="djp-head">
        <h2 id="djp-title">Puntajes de la noche</h2>
        {rows.length > 0 && (
          <dl className="djp-summary">
            <div><dt>{rows.length === 1 ? 'Canción' : 'Canciones'}</dt><dd>{rows.length}</dd></div>
            {scored.length > 0 && <div><dt>Mejor puntaje</dt><dd>{scored[0].score}</dd></div>}
            {votes > 0 && <div><dt>Público</dt><dd>{decimal(audience)}</dd></div>}
          </dl>
        )}
      </div>

      {rows.length === 0 ? (
        <p className="djp-empty">Cuando termine la primera canción, su puntaje aparece aquí.</p>
      ) : (
        <div className={'djp-scroll' + (showVocal ? '' : ' is-votes')} style={{ '--rows': rows.length }} tabIndex={0} role="region" aria-label="Lista de puntajes">
          <div className="djp-cols" aria-hidden="true">
            <span className="djp-col-who">Cantante</span>
            {showVocal && DETAILS.map((d) => <span key={d.key} className="djp-col-detail">{d.label}</span>)}
            <span>Público</span>
            {showVocal && <span>Puntaje</span>}
          </div>
          <ol className="djp-list">
            {rows.map((r) => {
              const open = openId === r.id
              return (
                <li key={r.id} className={'djp-row' + (open ? ' is-open' : '')}>
                  <span className="djp-photo">{r.photo ? <img src={r.photo} alt="" /> : r.avatar}</span>
                  <div className="djp-who">
                    <p className="djp-name" title={r.name}>{r.name}</p>
                    <p className="djp-song" title={r.song}>{r.song}</p>
                  </div>
                  {showVocal && (
                    <dl className="djp-stats">
                      {DETAILS.map((d) => (
                        <div key={d.key}><dt>{d.label}</dt><dd>{r[d.key] == null ? '-' : r[d.key]}</dd></div>
                      ))}
                    </dl>
                  )}
                  <p className="djp-public">
                    <span className="djp-sr">Público: </span>
                    {r.audience != null && decimal(r.audience)}
                    <small>{r.votes === 0 ? 'Sin votos' : r.votes === 1 ? '1 voto' : r.votes + ' votos'}</small>
                  </p>
                  {showVocal && (
                    <p className="djp-score" style={{ color: r.score == null ? 'rgba(255,255,255,0.72)' : scoreColor(r.score) }}>
                      <span className="djp-sr">Puntaje: </span>
                      {r.score == null ? <small>Sin medir</small> : r.score}
                    </p>
                  )}
                  {r.score != null && (
                    <button type="button" className="djp-toggle" aria-expanded={open} aria-label={'Detalle de ' + r.name} onClick={() => setOpenId(open ? null : r.id)} />
                  )}
                </li>
              )
            })}
          </ol>
        </div>
      )}

      <style>{`
        .djp { container-type: inline-size; flex: 1; display: flex; flex-direction: column; padding: 20px; border-radius: 24px; border: 1px solid rgba(139,92,246,0.45); background: radial-gradient(circle at 100% 0, rgba(139,92,246,0.22), transparent 50%), #0b0714; color: #fff; font-variant-numeric: tabular-nums; }
        .djp dl, .djp dd, .djp ol, .djp p { margin: 0; padding: 0; }
        .djp-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 24px; }
        .djp h2 { margin: 0; color: #F4D03F; font-size: 22px; font-weight: 700; line-height: 1.2; text-shadow: 0 0 22px rgba(244,208,63,0.4); }
        .djp dt { color: rgba(255,255,255,0.72); font-size: 13px; line-height: 1.3; }
        .djp-summary { display: flex; flex-wrap: wrap; gap: 8px 24px; }
        .djp-summary dd { font-size: 24px; font-weight: 700; line-height: 1.2; }
        .djp-empty { margin-top: 8px !important; color: rgba(255,255,255,0.72); font-size: 15px; }
        /* El alto corta una fila a la mitad a proposito: se nota que hay mas. */
        .djp-scroll { --cols: 36px minmax(0, 1fr) 58px 38px 70px 50px 60px 56px; max-height: 350px; margin: 12px -20px 0; padding: 0 20px; overflow-y: auto; overscroll-behavior: auto; scrollbar-width: thin; scrollbar-color: rgba(139,92,246,0.7) transparent; }
        .djp-scroll.is-votes { --cols: 36px minmax(0, 1fr) 72px; }
        .djp-scroll:focus-visible { outline: 2px solid #F4D03F; border-radius: 12px; }
        .djp-cols, .djp-row { display: grid; grid-template-columns: var(--cols); align-items: center; column-gap: 10px; }
        .djp-cols { position: sticky; top: 0; z-index: 1; margin: 0 -20px; padding: 8px 20px; background: #100a1e; color: rgba(255,255,255,0.72); font-size: 12px; text-align: center; }
        .djp-col-who { grid-column: 1 / 3; text-align: left; }
        .djp-list { list-style: none; }
        .djp-row { position: relative; min-height: 56px; padding: 7px 0; border-top: 1px solid rgba(255,255,255,0.1); text-align: center; }
        .djp-photo { width: 36px; height: 36px; border-radius: 50%; overflow: hidden; display: grid; place-items: center; font-size: 18px; background: #7C4DEB; }
        .djp-photo img { width: 100%; height: 100%; object-fit: cover; }
        .djp-who { min-width: 0; text-align: left; }
        .djp-name, .djp-song { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; line-height: 1.35; }
        .djp-name { font-size: 16px; font-weight: 700; }
        .djp-song { color: rgba(255,255,255,0.72); font-size: 13px; }
        .djp .djp-stats { display: contents; }
        .djp-stats dt, .djp-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
        .djp-stats dd { font-size: 16px; font-weight: 500; }
        .djp-public { font-size: 16px; font-weight: 600; line-height: 1.2; }
        .djp small { display: block; color: rgba(255,255,255,0.72); font-size: 12px; font-weight: 400; line-height: 1.3; }
        .djp-score { font-size: 25px; font-weight: 700; line-height: 1; }
        .djp-toggle { display: none; }
        /* Junto a la cola: usa el alto que ella deje libre, sin estirar el panel. */
        @media (min-width: 1024px) {
          .djp-scroll { flex: 1 1 0; min-height: min(350px, calc(36px + var(--rows) * 56px)); max-height: none; }
        }
        @container (max-width: 559px) {
          .djp-scroll { --cols: 36px minmax(0, 1fr) 58px 48px 12px; }
          .djp-col-detail { display: none; }
          .djp-toggle { display: block; position: absolute; inset: 0 0 auto; height: 56px; border-radius: 10px; }
          .djp-toggle:focus-visible { outline: 2px solid #F4D03F; outline-offset: -2px; }
          .djp-toggle::after { content: ''; position: absolute; right: 2px; top: 22px; width: 8px; height: 8px; border: solid rgba(255,255,255,0.72); border-width: 0 2px 2px 0; transform: rotate(45deg); }
          .is-open .djp-toggle::after { top: 26px; transform: rotate(225deg); }
          .djp .djp-stats { display: none; }
          .djp .is-open .djp-stats { order: 1; grid-column: 1 / -1; display: grid; grid-template-columns: repeat(4, auto); justify-content: space-between; gap: 8px; padding: 8px 4px 6px; }
          .is-open .djp-stats dt { position: static; width: auto; height: auto; clip-path: none; font-size: 13px; }
        }
      `}</style>
    </section>
  )
}
