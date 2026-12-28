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
  return <p className="ad-soft" role="status">Cargando...</p>
}

export const ADMIN_CSS = `
.ad-page { min-height: 100vh; background: var(--bg-page); color: var(--text-primary); --ad-soft: #5f5e5a; --ad-action: #6d3fe0; --ad-danger: #b3126a; }
.dark .ad-page { --ad-soft: #a9a9a9; --ad-action: #7446e0; --ad-danger: #ff70bd; }
.ad-wrap { max-width: 1040px; margin: 0 auto; padding: 28px 24px 80px; }
.ad-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.ad-title { font-size: 22px; font-weight: 700; }
.ad-head-actions { display: flex; align-items: center; gap: 10px; }
.ad-tabs { display: flex; gap: 4px; margin: 24px 0 32px; border-bottom: 1px solid var(--border); overflow-x: auto; }
.ad-tabs button { min-height: 44px; padding: 0 16px; font-weight: 500; color: var(--ad-soft); border-bottom: 3px solid transparent; white-space: nowrap; }
.ad-tabs button[aria-current] { color: var(--text-primary); border-color: var(--accent-magenta); font-weight: 600; }
.ad-label, .ad-soft { color: var(--ad-soft); font-size: 14px; line-height: 1.5; }
.ad-income-value { font-size: clamp(40px, 8vw, 60px); font-weight: 700; line-height: 1.15; letter-spacing: -0.03em; font-variant-numeric: tabular-nums; }
.ad-figures { display: flex; flex-wrap: wrap; gap: 20px 48px; margin: 32px 0; padding: 20px 0; border-block: 1px solid var(--border); }
.ad-figures dt { color: var(--ad-soft); font-size: 14px; }
.ad-figures dd { margin: 0; font-size: 26px; font-weight: 600; font-variant-numeric: tabular-nums; }
.ad-block { margin-top: 32px; }
.ad-h2 { font-size: 18px; font-weight: 600; margin-bottom: 8px; }
.ad-simple li { display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; padding: 12px 0; border-bottom: 1px solid var(--border); font-size: 15px; }
.ad-link { font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
.ad-notice { padding: 14px 16px; border-radius: 10px; background: var(--bg-card); border: 1px solid var(--accent-magenta); font-size: 15px; line-height: 1.5; margin: 16px 0; }
.ad-notice.ok { border-color: var(--accent-green); }
.ad-bar { display: flex; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
.ad-bar .ad-input { flex: 1 1 240px; }
.ad-input { min-height: 44px; width: 100%; padding: 0 14px; border-radius: 10px; border: 1px solid var(--text-muted); background: var(--bg-card); color: var(--text-primary); font-size: 15px; }
.dark .ad-input { color-scheme: dark; }
.ad-btn { min-height: 44px; padding: 0 18px; border-radius: 10px; border: 1px solid var(--text-muted); font-weight: 600; font-size: 15px; white-space: nowrap; }
.ad-btn:hover:not(:disabled) { background: var(--bg-card-alt); }
.ad-btn.main { background: var(--ad-action); border-color: var(--ad-action); color: #fff; }
.ad-btn.main:hover:not(:disabled) { filter: brightness(1.1); }
.ad-btn.danger { color: var(--ad-danger); border-color: var(--ad-danger); }
.ad-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.ad-page :is(button, input, summary):focus-visible { outline: 3px solid var(--accent-purple); outline-offset: 2px; }
.ad-list { border: 1px solid var(--border); border-radius: 14px; background: var(--bg-card); overflow: hidden; }
.ad-row + .ad-row { border-top: 1px solid var(--border); }
.ad-row-main { width: 100%; display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1.2fr) minmax(0, 1fr) 20px; gap: 16px; align-items: center; padding: 14px 18px; text-align: left; }
.ad-row-main:hover { background: var(--bg-card-alt); }
.ad-row-name { font-weight: 600; overflow-wrap: anywhere; }
.ad-row-mail { color: var(--ad-soft); font-size: 14px; overflow-wrap: anywhere; }
.ad-state { display: flex; align-items: center; gap: 8px; font-size: 15px; }
.ad-state::before { content: ''; flex: none; width: 9px; height: 9px; border-radius: 50%; background: var(--text-muted); }
.ad-state.pro::before { background: var(--accent-green); }
.ad-state.prueba::before { background: var(--accent-purple); }
.ad-state.vencida::before, .ad-state.suspendida::before { background: var(--accent-magenta); }
.ad-chev { transition: transform 160ms; color: var(--ad-soft); }
[aria-expanded=true] .ad-chev { transform: rotate(90deg); }
.ad-detail { padding: 4px 18px 22px; display: grid; gap: 22px; }
.ad-actions { display: flex; gap: 10px; flex-wrap: wrap; }
.ad-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; align-items: end; }
.ad-form label { display: grid; gap: 6px; font-size: 14px; font-weight: 500; }
.ad-form > .ad-btn { justify-self: start; }
.ad-hint { grid-column: 1 / -1; }
.ad-new { padding: 20px; margin-bottom: 20px; border: 1px solid var(--border); border-radius: 14px; background: var(--bg-card); }
.ad-check { display: flex !important; align-items: center; gap: 10px !important; min-height: 44px; }
.ad-check input { width: 20px; height: 20px; accent-color: var(--ad-action); }
.ad-table-wrap { overflow-x: auto; border: 1px solid var(--border); border-radius: 14px; background: var(--bg-card); }
.ad-table { width: 100%; border-collapse: collapse; font-size: 15px; }
.ad-table th { text-align: left; font-size: 14px; font-weight: 500; color: var(--ad-soft); }
.ad-table th, .ad-table td { padding: 13px 18px; white-space: nowrap; }
.ad-table tbody tr { border-top: 1px solid var(--border); }
.ad-table .num { text-align: right; font-variant-numeric: tabular-nums; }
.ad-price { max-width: 440px; }
.ad-gate { min-height: 100vh; display: grid; place-items: center; padding: 24px; }
.ad-gate > div { width: 100%; max-width: 400px; display: grid; gap: 14px; }
@media (max-width: 640px) {
  .ad-wrap { padding: 20px 16px 64px; }
  .ad-tabs { gap: 0; }
  .ad-tabs button { padding: 0 11px; }
  .ad-row-main { grid-template-columns: minmax(0, 1fr) 20px; gap: 6px 12px; }
  .ad-row-main > :nth-child(2), .ad-row-main > :nth-child(3) { grid-column: 1; }
  .ad-chev { grid-column: 2; grid-row: 1; }
  .ad-actions .ad-btn { flex: 1 1 100%; }
}
@media (prefers-reduced-motion: reduce) { .ad-chev { transition: none; } }
`
