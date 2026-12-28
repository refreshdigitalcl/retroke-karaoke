import { describe, it, expect } from 'vitest'
import { buildScoreRows } from '../scoreTable'

const vocal = (id, score, name) => ({ queue_entry_id: id, final_score: score, pitch_score: 70, queue_entries: { name, song: 'Flaca' } })

describe('buildScoreRows', () => {
  it('une puntaje y votos de la misma presentacion, aunque el id venga como texto', () => {
    const rows = buildScoreRows([vocal(7, 82, 'Camila')], [{ singerId: '7', name: 'Camila', score: 9 }, { singerId: '7', name: 'Camila', score: 6 }])
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ score: 82, votes: 2, audience: 7.5 })
  })

  it('usa el resultado mas nuevo si hay dos de la misma presentacion', () => {
    expect(buildScoreRows([vocal(7, 82, 'Camila'), vocal(7, 40, 'Camila')], [])[0].score).toBe(82)
  })

  it('deja vacio lo que no se midio y ordena de mayor a menor', () => {
    const rows = buildScoreRows([vocal(1, 50, 'A'), vocal(2, 90, 'B')], [{ singerId: '3', name: 'C', song: 'X', score: 10 }])
    expect(rows.map((r) => r.name)).toEqual(['B', 'A', 'C'])
    expect(rows[2].score).toBeNull()
    expect(rows[0].audience).toBeNull()
  })

  it('no falla sin datos', () => {
    expect(buildScoreRows(null, undefined)).toEqual([])
  })
})
