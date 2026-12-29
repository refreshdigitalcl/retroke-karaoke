import { supabase } from './supabase'

// Buscar una sala desde la portada. Las salas activas no se listan: hay que
// saber el nombre Y el PIN, y la consulta solo trae las que tienen ese PIN.
const COLUMNS = 'id, name, screen_mode, current_singer, workspace_id, bars(name, slug), workspaces(name, type)'

// Sin tildes ni mayusculas: "cami" encuentra "Karaoke de la Cámi".
export function plainText(text) {
  return String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
}

function toRoom(r) {
  const isBar = !!r.bars
  return {
    id: r.id,
    name: r.name,
    screenMode: r.screen_mode,
    song: r.current_singer ? r.current_singer.song : null,
    artworkUrl: r.current_singer ? r.current_singer.artworkUrl : null,
    placeName: isBar ? r.bars.name : r.workspaces ? r.workspaces.name : 'Sin nombre',
    kind: isBar ? 'bar' : r.workspaces && r.workspaces.type === 'HOME' ? 'home' : 'dj',
    href: isBar ? '/?bar=' + r.bars.slug : '/?ws=' + r.workspace_id
  }
}

export function matchesName(room, name) {
  const wanted = plainText(name)
  return !!wanted && [room.placeName, room.name].some((n) => plainText(n).includes(wanted))
}

// Devuelve las salas que calzan (casi siempre una). Lanza si falla la conexion.
export async function findRooms(name, pin) {
  if (!plainText(name) || !/^\d{4}$/.test(pin)) return []
  const { data, error } = await supabase
    .from('sessions')
    .select(COLUMNS)
    .eq('status', 'active')
    .eq('pin', pin)
    .order('started_at', { ascending: false })
  if (error) throw error
  return (data || []).map(toRoom).filter((room) => matchesName(room, name))
}
