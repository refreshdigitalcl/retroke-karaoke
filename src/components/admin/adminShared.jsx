export function money(value) {
  return '$' + Number(value || 0).toLocaleString('es-CL')
}

export function shortDate(iso) {
  return iso ? new Date(iso).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' }) : ''
}

export function errorText(err) {
  return 'No se pudo completar: ' + ((err && err.message) || 'error desconocido')
}

export function Loading() {
  return <p className="rkp-soft" role="status">Cargando...</p>
}

// Prefijo "rkp-" a proposito: los bloqueadores de anuncios ocultan clases "ad-".
export const ADMIN_CSS = `
.rkp-page { min-height: 100vh; background: var(--bg-page); color: var(--text-primary); --rkp-soft: #5f5e5a; --rkp-action: #6d3fe0; --rkp-danger: #b3126a; }
.dark .rkp-page { --rkp-soft: #a9a9a9; --rkp-action: #7446e0; --rkp-danger: #ff70bd; }
.rkp-wrap { max-width: 1040px; margin: 0 auto; padding: 28px 24px 80px; }
.rkp-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.rkp-title { font-size: 22px; font-weight: 700; }
.rkp-head-actions { display: flex; align-items: center; gap: 10px; }
.rkp-tabs { display: flex; gap: 4px; margin: 24px 0 32px; border-bottom: 1px solid var(--border); overflow-x: auto; }
.rkp-tabs button { min-height: 44px; padding: 0 16px; font-weight: 500; color: var(--rkp-soft); border-bottom: 3px solid transparent; white-space: nowrap; }
.rkp-tabs button[aria-current] { color: var(--text-primary); border-color: var(--accent-magenta); font-weight: 600; }
.rkp-label, .rkp-soft { color: var(--rkp-soft); font-size: 14px; line-height: 1.5; }
.rkp-income-value { font-size: clamp(40px, 8vw, 60px); font-weight: 700; line-height: 1.15; letter-spacing: -0.03em; font-variant-numeric: tabular-nums; }
.rkp-figures { display: flex; flex-wrap: wrap; gap: 20px 48px; margin: 32px 0; padding: 20px 0; border-block: 1px solid var(--border); }
.rkp-figures dt { color: var(--rkp-soft); font-size: 14px; }
.rkp-figures dd { margin: 0; font-size: 26px; font-weight: 600; font-variant-numeric: tabular-nums; }
.rkp-block { margin-top: 32px; }
.rkp-h2 { font-size: 18px; font-weight: 600; margin-bottom: 8px; }
.rkp-simple li { display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; padding: 12px 0; border-bottom: 1px solid var(--border); font-size: 15px; }
.rkp-link { font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
.rkp-notice { padding: 14px 16px; border-radius: 10px; background: var(--bg-card); border: 1px solid var(--accent-magenta); font-size: 15px; line-height: 1.5; margin: 16px 0; }
.rkp-notice.ok { border-color: var(--accent-green); }
.rkp-bar { display: flex; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
.rkp-bar .rkp-input { flex: 1 1 240px; }
.rkp-input { min-height: 44px; width: 100%; padding: 0 14px; border-radius: 10px; border: 1px solid var(--text-muted); background: var(--bg-card); color: var(--text-primary); font-size: 15px; }
.dark .rkp-input { color-scheme: dark; }
.rkp-btn { min-height: 44px; padding: 0 18px; border-radius: 10px; border: 1px solid var(--text-muted); font-weight: 600; font-size: 15px; white-space: nowrap; }
.rkp-btn:hover:not(:disabled) { background: var(--bg-card-alt); }
.rkp-btn.main { background: var(--rkp-action); border-color: var(--rkp-action); color: #fff; }
.rkp-btn.main:hover:not(:disabled) { filter: brightness(1.1); }
.rkp-btn.danger { color: var(--rkp-danger); border-color: var(--rkp-danger); }
.rkp-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.rkp-page :is(button, input, summary):focus-visible { outline: 3px solid var(--accent-purple); outline-offset: 2px; }
.rkp-list { border: 1px solid var(--border); border-radius: 14px; background: var(--bg-card); overflow: hidden; }
.rkp-row + .rkp-row { border-top: 1px solid var(--border); }
.rkp-row-main { width: 100%; display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1.2fr) minmax(0, 1fr) 20px; gap: 16px; align-items: center; padding: 14px 18px; text-align: left; }
.rkp-row-main:hover { background: var(--bg-card-alt); }
.rkp-row-name { font-weight: 600; overflow-wrap: anywhere; }
.rkp-row-mail { color: var(--rkp-soft); font-size: 14px; overflow-wrap: anywhere; }
.rkp-state { display: flex; align-items: center; gap: 8px; font-size: 15px; }
.rkp-state::before { content: ''; flex: none; width: 9px; height: 9px; border-radius: 50%; background: var(--text-muted); }
.rkp-state.pro::before { background: var(--accent-green); }
.rkp-state.prueba::before { background: var(--accent-purple); }
.rkp-state.vencida::before, .rkp-state.suspendida::before { background: var(--accent-magenta); }
.rkp-chev { transition: transform 160ms; color: var(--rkp-soft); }
[aria-expanded=true] .rkp-chev { transform: rotate(90deg); }
.rkp-detail { padding: 4px 18px 22px; display: grid; gap: 22px; }
.rkp-actions { display: flex; gap: 10px; flex-wrap: wrap; }
.rkp-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; align-items: end; }
.rkp-form label { display: grid; gap: 6px; font-size: 14px; font-weight: 500; }
.rkp-form > .rkp-btn { justify-self: start; }
.rkp-hint { grid-column: 1 / -1; }
.rkp-new { padding: 20px; margin-bottom: 20px; border: 1px solid var(--border); border-radius: 14px; background: var(--bg-card); }
.rkp-check { display: flex !important; align-items: center; gap: 10px !important; min-height: 44px; }
.rkp-check input { width: 20px; height: 20px; accent-color: var(--rkp-action); }
.rkp-table-wrap { overflow-x: auto; border: 1px solid var(--border); border-radius: 14px; background: var(--bg-card); }
.rkp-table { width: 100%; border-collapse: collapse; font-size: 15px; }
.rkp-table th { text-align: left; font-size: 14px; font-weight: 500; color: var(--rkp-soft); }
.rkp-table th, .rkp-table td { padding: 13px 18px; white-space: nowrap; }
.rkp-table tbody tr { border-top: 1px solid var(--border); }
.rkp-table .num { text-align: right; font-variant-numeric: tabular-nums; }
.rkp-price { max-width: 440px; }
.rkp-gate { min-height: 100vh; display: grid; place-items: center; padding: 24px; }
.rkp-gate > div { width: 100%; max-width: 400px; display: grid; gap: 14px; }
@media (max-width: 640px) {
  .rkp-wrap { padding: 20px 16px 64px; }
  .rkp-tabs { gap: 0; }
  .rkp-tabs button { padding: 0 11px; }
  .rkp-row-main { grid-template-columns: minmax(0, 1fr) 20px; gap: 6px 12px; }
  .rkp-row-main > :nth-child(2), .rkp-row-main > :nth-child(3) { grid-column: 1; }
  .rkp-chev { grid-column: 2; grid-row: 1; }
  .rkp-actions .rkp-btn { flex: 1 1 100%; }
}
@media (prefers-reduced-motion: reduce) { .rkp-chev { transition: none; } }
`
