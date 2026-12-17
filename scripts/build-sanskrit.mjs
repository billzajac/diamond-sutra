// Build app/data/sanskrit.json from sources/vajracchedika-gretil.txt: the Sanskrit of P. L. Vaidya's edition
// (1961) as GRETIL gives it (CC BY-NC-SA 4.0), in the edition's 32 sections.
// Changes from the GRETIL text: the page marks "(vajr, vaidya n)" and a stray "@" are removed, and each
// sentence (it ends at a daṇḍa, "|") starts a new line. The words are the edition's.
import { readFileSync, writeFileSync } from 'node:fs'

const raw = readFileSync('sources/vajracchedika-gretil.txt', 'utf8')
const at = raw.indexOf('\n# Text\n')
if (at < 0) throw Error('no "# Text" heading in the GRETIL file')
const body = raw.slice(at + 8)
// The title and the homage come before section 1, and the colophon after section 32.
const lines = body.split('\n').map((l) => l.trim()).filter(Boolean)
const start = lines.findIndex((l) => l.startsWith('evaṃ mayā śrutam'))
const head = lines.slice(0, start)
const sections = []
let open = []
for (const line of lines.slice(start)) {
  open.push(line)
  // A section ends with "|| n ||". A verse inside a section ends with its own number ("|| 1 ||"), so only the
  // next section's number counts.
  const end = line.match(/\|\|\s*(\d+)\s*\|\|\s*$/)
  if (end && Number(end[1]) === sections.length + 1) {
    sections.push(open.join('\n'))
    open = []
  }
}
// After section 32, the closing line (the colophon).
if (sections.length !== 32 || open.length !== 1) throw Error(`expected 32 sections and a colophon, got ${sections.length}`)

const clean = (s) =>
  s
    .replace(/\(vajr, vaidya \d+\)\s*/g, '')
    .replace(/@/g, '')
    .replace(/\s*\|\|\s*\d+\s*\|\|\s*$/, ' ||') // the section's own number: the reader shows it
    .replace(/[ \t]+/g, ' ')
    // A new line after each single daṇḍa (a verse's "||" keeps its line).
    .replace(/ \| (?!\|)/g, ' |\n')
    .trim()

const out = {
  source: {
    title: 'Vajracchedikā Prajñāpāramitā, ed. P. L. Vaidya, Mahāyāna-sūtra-saṃgrahaḥ 1 (Darbhanga 1961)',
    entry: 'Digital Sanskrit Buddhist Canon Input Project, via GRETIL (SUB Göttingen)',
    url: 'https://gretil.sub.uni-goettingen.de/gretil/corpustei/transformations/html/sa_vajracchedikA-prajJApAramitA.htm',
    license: 'CC BY-NC-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
    changes: 'Split into its 32 sections; section numbers and page marks removed; a new line after each daṇḍa.',
  },
  title: head.map(clean).join('\n'),
  end: clean(open[0]),
  sections: sections.map(clean),
}
writeFileSync('app/data/sanskrit.json', JSON.stringify(out, null, 2) + '\n')
console.log('Sanskrit: 32 sections, ' + out.sections.join(' ').split(/\s+/).length + ' words.')
