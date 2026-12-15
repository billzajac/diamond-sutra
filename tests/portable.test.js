import { test } from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { link } from '../scripts/portable.mjs'

// A linked script from a map of files, run in a fresh context; returns what the entry put on globalThis.out.
const files = (map) => (path) => {
  if (!(path in map)) throw Error('no file ' + path)
  return map[path]
}
async function run(map, entry = 'main.js') {
  const context = vm.createContext({})
  await vm.runInContext('(async()=>{\n' + link(entry, files(map)) + '\n})()', context)
  return JSON.parse(JSON.stringify(context.out))
}

test('imports bind to exports, also with "as", across folders', async () => {
  const out = await run({
    'main.js': "import { a, b as c } from './lib/x.js'\nimport { d } from './y.js'\nglobalThis.out = [a(), c, d]\n",
    'lib/x.js': "import { d } from '../y.js'\nexport function a() { return 'a' + d }\nexport const b = 'b'\n",
    'y.js': "export const d = 'd'\n",
  })
  assert.deepEqual(out, ['ad', 'b', 'd'])
})

test('each module runs once, and two modules may share a top-level name', async () => {
  const out = await run({
    'main.js': "import { one } from './a.js'\nimport { two } from './b.js'\nconst name = 'main'\nglobalThis.out = [one, two, name, globalThis.runs]\n",
    'a.js': "import { shared } from './c.js'\nconst name = 'a'\nexport const one = name + shared\n",
    'b.js': "import { shared } from './c.js'\nconst name = 'b'\nexport const two = name + shared\n",
    'c.js': "globalThis.runs = (globalThis.runs || 0) + 1\nexport const shared = '!'\n",
  })
  assert.deepEqual(out, ['a!', 'b!', 'main', 1])
})

test('a multi-line import and the entry keeps its top-level await', async () => {
  const out = await run({
    'main.js': "import {\n  a,\n  b,\n} from './x.js'\nconst v = await Promise.resolve(a + b)\nglobalThis.out = v\n",
    'x.js': "export const a = 1\nexport const b = 2\n",
  })
  assert.equal(out, 3)
})

test('an import cycle fails the build', () => {
  assert.throws(
    () => link('main.js', files({ 'main.js': "import { a } from './a.js'\n", 'a.js': "import { b } from './b.js'\nexport const a = 1\n", 'b.js': "import { a } from './a.js'\nexport const b = 2\n" })),
    /cycle/,
  )
})

test('top-level await outside the entry fails the build', () => {
  assert.throws(
    () => link('main.js', files({ 'main.js': "import { a } from './a.js'\n", 'a.js': 'export const a = await 1\n' })),
    /a\.js/,
  )
})

test('a name that is imported but not exported fails the build', () => {
  assert.throws(() => link('main.js', files({ 'main.js': "import { nope } from './a.js'\n", 'a.js': 'export const a = 1\n' })), /nope/)
})

test('modules run in strict mode, and export let fails the build', async () => {
  assert.equal(await run({ 'main.js': 'globalThis.out = (function () { return this })() === undefined\n' }), true)
  assert.throws(() => link('main.js', files({ 'main.js': 'export let a = 1\n' })), /export let/)
})

test('other import or export forms fail the build', () => {
  assert.throws(() => link('main.js', files({ 'main.js': "import x from './a.js'\n", 'a.js': '' })), /import/)
  assert.throws(() => link('main.js', files({ 'main.js': 'export default 1\n' })), /export/)
})

test('text that would end the inline script fails the build', () => {
  assert.throws(() => link('main.js', files({ 'main.js': "const s = '</script>'\n" })), /script/)
  assert.throws(() => link('main.js', files({ 'main.js': "const s = '<!--'\n" })), /<!--/)
})
