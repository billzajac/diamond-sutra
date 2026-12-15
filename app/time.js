// Years and eras. The portable copy joins every module into one script, so each top-level name here is unique.

// A year for a reader: negative years are BCE; "c." when scholars give a range.
export function yearText(from, to, approx) {
  const one = (y) => (y < 0 ? -y + ' BCE' : String(y))
  const c = approx ? 'c. ' : ''
  if (to === undefined || to === from) return c + one(from)
  if (from < 0 && to < 0) return c + -from + '–' + -to + ' BCE'
  if (from < 0) return c + one(from) + '–' + to + ' CE'
  return c + from + '–' + to
}

/** The century a year falls in: 1 for 1–100, 0 never, -1 for 100–1 BCE. */
export function centuryOf(year) {
  return year < 0 ? -Math.ceil(-year / 100) : Math.floor((year - 1) / 100) + 1
}
const ordinal = (n) =>
  n + ([11, 12, 13].includes(n % 100) ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th')
export function centuryText(c) {
  return c < 0 ? ordinal(-c) + ' century BCE' : ordinal(c) + ' century'
}
