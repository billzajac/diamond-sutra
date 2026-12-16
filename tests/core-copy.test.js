// The core is a byte copy of book-of-changes at one commit (docs/CORE.md). This test compares each copied file with
// that commit, and skips when book-of-changes is not next to this repository.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const CORE_COMMIT = '7e80fefcd834abcb6ccaa836e26676a9a154cad7'
export const CORE_FILES = [
  ...['journal', 'sync', 'sync-ui', 'drafts', 'ui', 'trail', 'track', 'column', 'audio'].map((f) => `app/js/core/${f}.js`),
  'app/css/column.css',
  'tests/core/column.test.js',
  ...['index', 'sync', 'analytics', 'body'].map((f) => `worker/${f}.js`),
  'worker/sync-schema.sql',
  ...['sync', 'sync-fuzz', 'sync-worker', 'sync-ui', 'journal-sync', 'drafts', 'ui'].map((f) => `tests/core/${f}.test.js`),
  ...['journal', 'fake-browser', 'fake-d1', 'limits', 'stream'].map((f) => `tests/core/helpers/${f}.js`),
]

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const boc = resolve(root, '../book-of-changes')

test('each core file is the book-of-changes file at the pinned commit', (t) => {
  if (!existsSync(resolve(boc, '.git'))) return t.skip('book-of-changes is not next to this repository')
  for (const path of CORE_FILES) {
    const original = execFileSync('git', ['-C', boc, 'show', `${CORE_COMMIT}:${path}`])
    assert.ok(existsSync(resolve(root, path)), `${path} is missing`)
    assert.ok(readFileSync(resolve(root, path)).equals(original), `${path} differs from book-of-changes ${CORE_COMMIT.slice(0, 7)}`)
  }
})
