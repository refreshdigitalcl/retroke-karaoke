// Funciones que faltan en navegadores de televisores viejos (Chrome 64 a 86).
// Vite traduce la sintaxis, pero no agrega funciones. Debe importarse primero.
/* eslint-disable no-extend-native */
if (typeof globalThis === 'undefined') window.globalThis = window

function add(target, name, value) {
  if (!target[name]) Object.defineProperty(target, name, { value, writable: true, configurable: true })
}

add(window, 'queueMicrotask', (fn) => { Promise.resolve().then(fn) })
add(window, 'structuredClone', (value) => (value === undefined ? value : JSON.parse(JSON.stringify(value))))
add(Object, 'fromEntries', (entries) => {
  const out = {}
  for (const [key, value] of entries) out[key] = value
  return out
})
add(Promise, 'allSettled', (items) => Promise.all(Array.from(items, (item) => Promise.resolve(item).then(
  (value) => ({ status: 'fulfilled', value }),
  (reason) => ({ status: 'rejected', reason })
))))
add(Array.prototype, 'flat', function (depth = 1) {
  return this.reduce((out, item) => out.concat(Array.isArray(item) && depth > 1 ? item.flat(depth - 1) : item), [])
})
add(Array.prototype, 'flatMap', function (fn, self) { return this.map(fn, self).flat() })
function at(index) {
  const i = Math.trunc(index) || 0
  return this[i < 0 ? this.length + i : i]
}
add(Array.prototype, 'at', at)
add(String.prototype, 'at', at)
add(String.prototype, 'replaceAll', function (search, value) {
  return search instanceof RegExp ? this.replace(search, value) : this.split(search).join(value)
})
