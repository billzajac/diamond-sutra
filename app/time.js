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
