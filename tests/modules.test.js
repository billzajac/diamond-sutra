import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

// Each of Diamond's own modules (app/*.js; the core in app/js/core is checked against book-of-changes) must import
// every name it uses from another of them. The offline copy links real module scopes, so a missing import also
// fails there; this test names the file and the name.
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
    // Code only: no imports, comments, strings or property names (.name, name:), and no function parameters.
    const body = source[f]
      .replace(/^import [^;]*?from '[^']+'\n?/gms, '')
      .replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')
      .replace(/'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g, "''")
    const params = new Set(
      [...body.matchAll(/function\s*[\w$]*\s*\(([^)]*)\)|\(([^()]*)\)\s*=>|([A-Za-z_$][\w$]*)\s*=>/g)].flatMap(
        (m) => (m[1] ?? m[2] ?? m[3]).match(/[A-Za-z_$][\w$]*/g) || [],
      ),
    )
    for (const other of modules.filter((g) => g !== f))
      for (const name of exported(other))
        if (
          new RegExp('(?<![.\\w$])' + name.replace('$', '\\$') + '\\b(?!\\s*:(?!:))').test(body) &&
          !topLevel(f).includes(name) &&
          !params.has(name)
        )
          assert.ok(imported.has(name), `${f} uses ${name} from ${other} without importing it`)
  }
})
