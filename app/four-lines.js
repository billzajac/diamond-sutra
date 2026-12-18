// A section whose Chinese takes a name away and gives it back (即非 X，是名 X) links to the Four lines page.
// tests/four-lines.test.js checks that the page lists every such section.
// The conditional 即非菩薩 ("is not a bodhisattva", Sections 3 and 17) is not the pattern.
export const FOUR_LINES = /即非(?!菩薩)|則非(?!菩薩)|即是非|是名|故名/
