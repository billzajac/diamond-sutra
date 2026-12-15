import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseMarkup, plainText } from '../app/markup.js'

test('drawer links parse into parts, and anything else stays literal', () => {
  assert.deepEqual(parseMarkup('a [[Huineng|huineng]] b'), [
    'a ',
    { text: 'Huineng', id: 'huineng' },
    ' b',
  ])
  assert.deepEqual(parseMarkup('[[金|jin]][[剛|gang]]'), [
    { text: '金', id: 'jin' },
    { text: '剛', id: 'gang' },
  ])
  for (const literal of [
    '[[x]]',
    '[[|y]]',
    '[[a|]]',
    '[[a|b',
    'a]]',
    '[[a|b|c]]',
    '[[a [b]|c]]',
    '',
  ])
    assert.equal(plainText(literal), literal, literal)
  assert.equal(plainText('the [[raft|raft]] and the [[shore|nope]]'), 'the raft and the shore')
})

test('no marked field leaves markup in its plain text', () => {
  const read = (name) => JSON.parse(readFileSync('app/data/' + name + '.json', 'utf8'))
  const fields = [
    ...read('sections').flatMap((s) => [s.en, s.note, s.question]),
    ...read('history').map((h) => h.body),
    ...read('practice').flatMap((p) => [p.body || '', ...(p.steps || []), p.note || '']),
  ]
  for (const field of fields) assert.ok(!plainText(field).includes('[['), field.slice(0, 60))
})
