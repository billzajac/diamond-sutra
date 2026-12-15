import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

// The offline copy joins every module into one scope, so a missing import passes the jsdom tests and only breaks
// the site. Each module must import every name it uses from another module, and no two modules may share a name.
const modules = readdirSync('app').filter((f) => f.endsWith('.js'))
const source = Object.fromEntries(modules.map((f) => [f, readFileSync('app/' + f, 'utf8')]))
const exported = (f) =>
  [...source[f].matchAll(/^export (?:async function|function|const|let) ([A-Za-z_$][\w$]*)/gm)].map(
    (m) => m[1],
  )
const topLevel = (f) => [
  ...[...source[f].matchAll(/^(?:export )?(?:async function|function) ([A-Za-z_$][\w$]*)/gm)].map(
    (m) => m[1],
  ),
  // `let a, b = 1, c` declares a, b and c. Nested commas (in calls or objects) are left out.
  ...[...source[f].matchAll(/^(?:export )?(?:const|let) ([^\n]*)/gm)].flatMap((m) =>
    m[1]
      .replace(/\/\/.*$/, '')
      .replace(/\([^)]*\)|\[[^\]]*\]|\{[^}]*\}|'[^']*'/g, '')
      .split(',')
      .map((part) => part.trim().match(/^([A-Za-z_$][\w$]*)/)?.[1])
      .filter(Boolean),
  ),
]

test('every module imports what it uses from the others', () => {
  for (const f of modules) {
    const imported = new Set(
      [...source[f].matchAll(/^import \{([^}]*)\} from/gms)].flatMap((m) =>
        m[1]
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean),
      ),
    )
    const body = source[f].replace(/^import [^;]*?from '[^']+'\n?/gms, '')
    for (const other of modules.filter((g) => g !== f))
      for (const name of exported(other))
        if (
          new RegExp('\\b' + name.replace('$', '\\$') + '\\b').test(body) &&
          !topLevel(f).includes(name)
        )
          assert.ok(imported.has(name), `${f} uses ${name} from ${other} without importing it`)
  }
})

test('no two modules share a top-level name', () => {
  const seen = new Map()
  for (const f of modules)
    for (const name of topLevel(f)) {
      assert.ok(!seen.has(name), `${name} is in both ${seen.get(name)} and ${f}`)
      seen.set(name, f)
    }
})
