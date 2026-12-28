// Junta en una fila por presentacion lo que midio Retroke (vocal_results) y lo
// que voto el publico (ratings). Si falta una de las dos fuentes queda null: no
// se inventa un dato. Ordena por puntaje Retroke y, sin el, por votos.
export function buildScoreRows(vocalResults, ratings) {
  const rows = {}

  // vocalResults viene del mas nuevo al mas viejo: vale el primero de cada cantante.
  for (const r of vocalResults || []) {
    const id = String(r.queue_entry_id)
    if (rows[id]) continue
    const entry = r.queue_entries || {}
    rows[id] = {
      id,
      name: entry.name || 'Cantante',
      song: entry.song || '',
      photo: entry.photo || '',
      avatar: entry.avatar || '🎤',
      score: r.final_score,
      pitch: r.pitch_score,
      rhythm: r.rhythm_score,
      stability: r.stability_score,
      energy: r.energy_score,
      votes: 0,
      audience: null
    }
  }

  const totals = {}
  for (const r of ratings || []) {
    const id = String(r.singerId)
    if (!rows[id]) {
      rows[id] = {
        id, name: r.name || 'Cantante', song: r.song || '', photo: '', avatar: '🎤',
        score: null, pitch: null, rhythm: null, stability: null, energy: null, votes: 0, audience: null
      }
    }
    totals[id] = (totals[id] || 0) + r.score
    rows[id].votes += 1
    rows[id].audience = totals[id] / rows[id].votes
  }

  const rank = (v) => (v == null ? -1 : v)
  return Object.values(rows).sort((a, b) => rank(b.score) - rank(a.score) || rank(b.audience) - rank(a.audience))
}
