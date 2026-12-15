// One self-contained copy for reading without a web server.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const file = (name) => readFileSync('app/' + name)
const read = (name) => file(name).toString()
const uri = (name, mime) => 'data:' + mime + ';base64,' + file(name).toString('base64')
const css = read('book.css').replace(
  /url\((fonts\/[^)]+)\)/g,
  (_, name) => 'url(' + uri(name, 'font/woff2') + ')',
)
const book = {}
for (const name of [
  'sections',
  'history',
  'practice',
  'glossary',
  'timeline',
  'map',
  'routes',
  'art',
]) {
  if (existsSync('app/data/' + name + '.json'))
    book[name === 'sections' ? 'p' : name] = JSON.parse(read('data/' + name + '.json'))
}
// The offline copy carries no images: figures show their caption and their source link.
book.offline = true
// Every module goes into one script: imports go (multi-line ones too), exports become plain declarations, so every
// top-level name must be unique across modules.
const script = ['store', 'markup', 'sheet', 'landscape', 'plates', 'draw', 'map', 'time', 'reader']
  .map((name) =>
    read(name + '.js')
      .replace(/^import [^;]*?from '[^']+'\n?/gms, '')
      .replace(/^export (async function|function|const|let) /gm, '$1 '),
  )
  .join('\n')
export const portable = () =>
  read('index.html')
    .replaceAll('/icon.svg', uri('icon.svg', 'image/svg+xml'))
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
      '<!-- ' + read('fonts/ebgaramond-OFL.txt').replaceAll('--', '—') + ' --></html>',
    )
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  writeFileSync('The Diamond Sutra.html', portable())
