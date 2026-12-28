import { buildScoreRows } from '../../lib/scoreTable'

const DETAILS = [
  { key: 'pitch', label: 'Afinación' },
  { key: 'rhythm', label: 'Ritmo' },
  { key: 'stability', label: 'Estabilidad' },
  { key: 'energy', label: 'Energía' }
]

const decimal = (n) => n.toLocaleString('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const scoreColor = (n) => (n >= 80 ? '#7ED957' : n >= 55 ? '#F4D03F' : '#FF7A70')

// Puntajes de la noche: una fila por presentacion. showVocal es false en
// locales, donde Retroke no mide la voz y solo existen los votos.
export default function DjScores({ vocalResults, ratings, showVocal }) {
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
        <ol className="djp-list">
          {rows.map((r) => (
            <li key={r.id} className="djp-row">
              <span className="djp-photo">{r.photo ? <img src={r.photo} alt="" /> : r.avatar}</span>
              <div className="djp-who">
                <p className="djp-name">{r.name}</p>
                <p className="djp-song">{r.song}</p>
              </div>
              {showVocal && (
                <p className="djp-score" style={{ color: r.score == null ? 'rgba(255,255,255,0.6)' : scoreColor(r.score) }}>
                  {r.score == null ? <span className="djp-none">Sin medir</span> : <>{r.score}<small>de 100</small></>}
                </p>
              )}
              <dl className="djp-stats">
                {r.score != null && DETAILS.map((d) => (
                  <div key={d.key}><dt>{d.label}</dt><dd>{r[d.key] == null ? 'Sin dato' : r[d.key]}</dd></div>
                ))}
                <div className="djp-public">
                  <dt>Público{r.votes > 0 && ` (${r.votes} ${r.votes === 1 ? 'voto' : 'votos'})`}</dt>
                  <dd>{r.audience == null ? <span className="djp-none">Sin votos</span> : <>{decimal(r.audience)}<small>de 10</small></>}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ol>
      )}

      <style>{`
        .djp { container-type: inline-size; flex: 1; padding: 20px; border-radius: 24px; border: 1px solid rgba(139,92,246,0.45); background: radial-gradient(circle at 100% 0, rgba(139,92,246,0.22), transparent 50%), #0b0714; color: #fff; font-variant-numeric: tabular-nums; }
        .djp dl, .djp dd, .djp ol, .djp p { margin: 0; padding: 0; }
        .djp-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 24px; }
        .djp h2 { margin: 0; color: #F4D03F; font-size: 22px; font-weight: 700; line-height: 1.2; text-shadow: 0 0 22px rgba(244,208,63,0.4); }
        .djp dt { color: rgba(255,255,255,0.72); font-size: 13px; line-height: 1.3; }
        .djp-summary { display: flex; flex-wrap: wrap; gap: 8px 24px; }
        .djp-summary dd { font-size: 24px; font-weight: 700; line-height: 1.2; }
        .djp-empty { margin-top: 8px !important; color: rgba(255,255,255,0.72); font-size: 15px; }
        .djp-list { list-style: none; display: grid; gap: 10px; margin-top: 16px !important; }
        .djp-row { display: grid; grid-template-columns: 48px minmax(0, 1fr) auto; align-items: center; gap: 12px 14px; padding: 14px 16px; border-radius: 18px; background: rgba(255,255,255,0.06); }
        .djp-photo { width: 48px; height: 48px; border-radius: 50%; overflow: hidden; display: grid; place-items: center; font-size: 24px; background: #7C4DEB; }
        .djp-photo img { width: 100%; height: 100%; object-fit: cover; }
        .djp-name { font-size: 18px; font-weight: 700; line-height: 1.25; overflow-wrap: anywhere; }
        .djp-song { color: rgba(255,255,255,0.72); font-size: 14px; line-height: 1.35; overflow-wrap: anywhere; }
        .djp-score { text-align: right; font-size: 38px; font-weight: 700; line-height: 1; white-space: nowrap; }
        .djp small { margin-left: 5px; color: rgba(255,255,255,0.72); font-size: 13px; font-weight: 400; }
        .djp .djp-none { color: rgba(255,255,255,0.72); font-size: 15px; font-weight: 500; }
        .djp-stats { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)) minmax(0, 1.5fr); gap: 10px; }
        .djp-stats dd { font-size: 21px; font-weight: 600; line-height: 1.3; }
        @container (max-width: 520px) {
          .djp-row { gap: 12px 10px; padding: 14px 12px; }
          .djp-name { font-size: 17px; }
          .djp-score small { display: block; margin: 4px 0 0; }
          .djp-stats { grid-template-columns: 1fr 1fr; }
          .djp-public { grid-column: 1 / -1; }
        }
      `}</style>
    </section>
  )
}
