// A section whose Chinese takes a name away and gives it back (即非 X，是名 X) links to the Four lines page.
// tests/four-lines.test.js checks that the page lists every such section.
// The conditional 即非菩薩 ("is not a bodhisattva", Sections 3 and 17) is not the pattern, and neither is 以是名字
// ("by this name", Section 13). 是故說 (Section 28) and 無故 (Section 19) give the reason for a name.
// No lookbehind: Safari before 16.4 rejects it, and this module loads with every page.
export const FOUR_LINES = /即非(?!菩薩)|則非(?!菩薩)|即是非|(?:^|[^以])是名|故名|是故說|無故/
