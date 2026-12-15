import { test } from 'node:test'
import assert from 'node:assert/strict'
import { drawTicket } from '../app/draw.js'

const writes = (...values) => {
  let i = 0
  return (a) => {
    a[0] = values[i++ % values.length]
    return a
  }
}

test('each random value maps to one section, 1 to 32', () => {
  for (let k = 0; k < 32; k++) assert.equal(drawTicket(writes(k)), k + 1)
  assert.equal(drawTicket(writes(2 ** 32 - 1)), 32)
  assert.equal(drawTicket(writes(32)), 1)
})

test('every section has the same chance', () => {
  let i = 0
  const counting = (a) => {
    a[0] = i++
    return a
  }
  const seen = new Array(33).fill(0)
  for (let k = 0; k < 3200; k++) seen[drawTicket(counting)]++
  assert.deepEqual(seen.slice(1), new Array(32).fill(100))
})
