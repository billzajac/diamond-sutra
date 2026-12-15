import { test } from 'node:test'
import assert from 'node:assert/strict'
import { yearText } from '../app/time.js'

test('yearText writes years the way a reader says them', () => {
  assert.equal(yearText(-480, -400, true), 'c. 480–400 BCE')
  assert.equal(yearText(402), '402')
  assert.equal(yearText(-5), '5 BCE')
  assert.equal(yearText(-5, 30), '5 BCE–30 CE')
  assert.equal(yearText(1900, 1908), '1900–1908')
  assert.equal(yearText(868, 868, true), 'c. 868')
})
