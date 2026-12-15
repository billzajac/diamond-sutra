// The Wrangler entry: the core Worker (worker/index.js) with Diamond's values. Static files are served first
// (with the headers of app/_headers); only other requests reach this code.
import { makeWorker } from './index.js'
import { journalStore } from '../app/identity.js'

// Passkey sync: the name a passkey sheet shows, the account and passkey label, the session cookie.
export const SYNC = { rpName: 'The Diamond Sutra', accountLabel: 'Diamond journal', cookie: '__Host-diamond_s' }

// No analytics: no event name is allowed, and there is no ANALYTICS_DB binding.
const worker = makeWorker({ events: [], journal: journalStore, ...SYNC })

export default {
  fetch(request, env) {
    // Only the site's own origin: a request to any other host name for this Worker gets nothing.
    if (new URL(request.url).origin !== env.ORIGIN) return new Response(null, { status: 403 })
    return worker.fetch(request, env)
  },
}
