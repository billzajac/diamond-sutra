// One self-contained copy for reading without a web server.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { posix } from 'node:path'
import { pathToFileURL } from 'node:url'
import vm from 'node:vm'
const file = (name) => readFileSync('app/' + name)
const read = (name) => file(name).toString()
const uri = (name, mime) => 'data:' + mime + ';base64,' + file(name).toString('base64')

const IMPORT = /^import\s*\{([^}]*)\}\s*from\s*'([^']+)';?[ \t]*\n?/gm
const EXPORT = /^export (async function|function|const|let) ([A-Za-z_$][\w$]*)/gm

/**
 * The modules from `entry` (a path under app/), joined into one script. Each module runs once, in its own function
 * scope, after the modules it imports; its imports are bound to their exports. Only `import { a, b as c } from './x.js'`
 * and `export function|async function|const|let name` are allowed. Only the entry may use top-level await (the script
 * runs inside an async function). An import cycle, a missing export, or text that would end the inline script fails.
 * @param {string} entry  @param {(path: string) => string} readFile
 */
export function link(entry, readFile) {
  const modules = new Map() // path → { id, imports: [{ from, names: [[name, local]] }], exports: [], body }
  const order = []
  const visiting = []
  const visit = (path) => {
    if (modules.has(path)) return
    if (visiting.includes(path)) throw Error('import cycle: ' + [...visiting, path].join(' → '))
    visiting.push(path)
    const source = readFile(path)
    const imports = []
    let body = source.replace(IMPORT, (_, names, spec) => {
      const from = posix.normalize(posix.join(posix.dirname(path), spec))
      imports.push({
        from,
        names: names
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean)
          .map((x) => {
            const [name, local = name] = x.split(/\s+as\s+/)
            return [name, local]
          }),
      })
      return ''
    })
    const exports = []
    body = body.replace(EXPORT, (_, kind, name) => {
      // An import is a copy of the value at link time, not a live binding: a changing export would be wrong.
      if (kind === 'let') throw Error(`${path}: export let ${name} is not supported (imports are copies)`)
      exports.push(name)
      return kind + ' ' + name
    })
    const other = body.match(/^(import|export)\b.*$/m)
    if (other) throw Error(`${path}: unsupported ${other[1]}: ${other[0]}`)
    for (const i of imports) visit(i.from)
    for (const i of imports)
      for (const [name] of i.names)
        if (!modules.get(i.from).exports.includes(name)) throw Error(`${path} imports ${name}, which ${i.from} does not export`)
    visiting.pop()
    const id = '$m' + modules.size
    modules.set(path, { id, imports, exports, body })
    order.push(path)
  }
  visit(entry)
  const parts = order.map((path) => {
    const m = modules.get(path)
    const bind = m.imports
      .map((i) => 'const { ' + i.names.map(([n, l]) => (n === l ? n : n + ': ' + l)).join(', ') + ' } = ' + modules.get(i.from).id + ';\n')
      .join('')
    const fn = (path === entry ? 'async ' : '') + '() => {\n\'use strict\';\n' + bind + m.body + '\nreturn { ' + m.exports.join(', ') + ' };\n}'
    try {
      new vm.Script('(' + fn + ')')
    } catch (error) {
      throw Error(`${path}: ${error.message}${path === entry ? '' : ' (only the entry may use top-level await)'}`)
    }
    return 'const ' + m.id + ' = ' + (path === entry ? 'await ' : '') + '(' + fn + ')(); // ' + path
  })
  const script = parts.join('\n')
  if (/<\/script/i.test(script)) throw Error('the linked script holds </script, which would end it')
  if (script.includes('<!--')) throw Error('the linked script holds <!--, which would change how it is read')
  return script
}

export const portable = () => {
  const css = (read('css/column.css') + read('book.css')).replace(
    /url\((fonts\/[^)]+)\)/g,
    (_, name) => 'url(' + uri(name, 'font/woff2') + ')',
  )
  const book = {}
  for (const name of ['sections', 'history', 'practice', 'glossary', 'timeline', 'map', 'routes', 'art', 'lexicon', 'readings', 'sanskrit', 'four-lines']) {
    if (existsSync('app/data/' + name + '.json'))
      book[name === 'sections' ? 'p' : name] = JSON.parse(read('data/' + name + '.json'))
  }
  // The offline copy carries no images: figures show their caption and their source link.
  book.offline = true
  const script = link('reader.js', read)
  return read('index.html')
    .replaceAll('/icon.svg', uri('icon.svg', 'image/svg+xml'))
    .replace('<link rel="stylesheet" href="/css/column.css">\n', '')
    .replace('<link rel="stylesheet" href="/book.css">', () => '<style>' + css + '</style>')
    .replace('<script src="/reader.js" type="module"></script>', '')
    .replace(
      '</body>',
      () =>
        '<script>globalThis.diamondBook=' +
        JSON.stringify(book).replaceAll('<', '\\u003c') +
        ';\n(async()=>{\n' +
        script +
        '\n})();</script></body>',
    )
    .replace(
      '</html>',
      () =>
        '<!-- ' +
        (read('fonts/ebgaramond-OFL.txt') +
          '\n\n' +
          readFileSync('sources/vajracchedika-gretil.LICENSE.txt', 'utf8')
        ).replaceAll('--', '—') +
        ' --></html>',
    )
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  writeFileSync('The Diamond Sutra.html', portable())
