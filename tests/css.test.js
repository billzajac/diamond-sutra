import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// A brace lost in a merge puts every later rule inside the block before it, and nothing else fails.
test('book.css closes every block it opens', () => {
  const css = readFileSync('app/book.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/"[^"]*"/g, '')
  let depth = 0
  for (const [i, line] of css.split('\n').entries()) {
    depth += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length
    assert.ok(depth >= 0, 'a } with no { near line ' + (i + 1))
  }
  assert.equal(depth, 0, 'every { has its }')
})
