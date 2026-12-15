import { test } from 'node:test'
import assert from 'node:assert/strict'
import pack, { SYNC } from '../worker/pack.js'
import { fakeD1 } from './core/helpers/fake-d1.js'
import { openLimits } from './core/helpers/limits.js'

const ORIGIN = 'https://diamond.windupworkshop.com'
const env = (over = {}) => ({
  SYNC_DB: fakeD1(new URL('../worker/sync-schema.sql', import.meta.url)),
  RP_ID: 'diamond.windupworkshop.com',
  ORIGIN,
  ASSETS: { fetch: async () => new Response('asset') },
  ...openLimits(),
  ...over,
})

test('another origin gets 403', async () => {
  const res = await pack.fetch(new Request('https://diamond-sutra.example.workers.dev/api/session'), env())
  assert.equal(res.status, 403)
})

test('a signed-out session check answers no account and sets no cookie', async () => {
  const res = await pack.fetch(new Request(ORIGIN + '/api/session'), env())
  assert.equal(res.status, 200)
  assert.deepEqual(await res.json(), { account: null })
  assert.equal(res.headers.get('set-cookie'), null)
})

test('a sign-up from this origin gets passkey options for this site', async () => {
  const res = await pack.fetch(
    new Request(ORIGIN + '/api/auth/register/options', { method: 'POST', headers: { origin: ORIGIN, 'content-type': 'application/json' }, body: '{}' }),
    env(),
  )
  assert.equal(res.status, 200)
  const { options } = await res.json()
  assert.equal(options.rp.id, 'diamond.windupworkshop.com')
  assert.equal(options.rp.name, 'The Diamond Sutra')
})

test('a write from another site is refused, and a missing rate limit fails closed', async () => {
  const post = (headers) => new Request(ORIGIN + '/api/auth/register/options', { method: 'POST', headers, body: '{}' })
  assert.equal((await pack.fetch(post({ origin: 'https://evil.example' }), env())).status, 403)
  const res = await pack.fetch(post({ origin: ORIGIN }), env({ SIGNUP_LIMIT: undefined, AUTH_LIMIT: undefined }))
  assert.equal(res.status, 503)
})

test('other paths go to the static files, and an unknown API path is JSON 404', async () => {
  assert.equal(await (await pack.fetch(new Request(ORIGIN + '/'), env())).text(), 'asset')
  const res = await pack.fetch(new Request(ORIGIN + '/api/nothing'), env())
  assert.equal(res.status, 404)
  assert.equal(SYNC.cookie, '__Host-diamond_s')
})

test('with no ORIGIN set, every request gets 403', async () => {
  const res = await pack.fetch(new Request(ORIGIN + '/api/session'), env({ ORIGIN: undefined }))
  assert.equal(res.status, 403)
})
