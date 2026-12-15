# Playful reader R2 (drawers and glossary) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tap-to-open drawers for people, places, ideas, beings, stories and Chinese characters: a `[[shown|id]]` markup in the book's text, one bottom sheet, a glossary of about 60 entries, and "Words in this section" chips under the Chinese.

**Architecture:** `app/markup.js` parses markup into parts and plain text (pure; also used by `scripts/build-library.mjs`). `app/sheet.js` is a generic bottom sheet with an in-memory stack and one history entry. `reader.js` renders drawer buttons, builds the glossary view and the backlink index at load, and adds the chips. Content (`app/data/glossary.json`, markup in `sections.json` and `history.json`) is drafted by agents, merged by hand and fact-checked.

**Tech Stack:** Plain ES modules, node:test + jsdom, Brave via playwright-core for checks.

**Spec:** `docs/superpowers/specs/2026-12-15-playful-reader-design.md` §4 and §6.

## Global Constraints

- No `innerHTML`; CSP same-origin; every top-level name unique across modules (`tests/modules.test.js`).
- Plain text of every marked field equals its text before markup: search, the download and embeddings do not change.
- The Chinese (`zh`) is never marked up; it stays exactly the witness.
- Density: at most 6 drawer links in a section's `en`, first appearance only. Notes and history may have more.
- Glossary entry: `{ title, kind, zh?, sa?, pi?, dates?, place?, body ≤ 90 words, more? ≤ 250 words, sources ≥ 1 }`;
  `kind` ∈ person, place, idea, word, character, deity, story, text, event.
- Sheet history: one entry `{ ...history.state, sheet: true }`; Back closes the whole sheet; a link that leaves
  the page goes back first; a reload with `sheet: true` opens no sheet and drops the flag.
- 44 px targets; focus returns to the opener on close; `Escape` closes; reduced motion: no slide.

## Review Focus

1. **Back with a sheet open, then Back again:** the first Back closes the sheet only (same scroll place), the second leaves the page. Test in Task 3.
2. **A drawer link to a section from inside the sheet:** the sheet closes and the section opens; Back returns to the page under it, with no sheet. Test in Task 3.
3. **Reload with a sheet open:** the page shows with no sheet and `history.state.sheet` gone. Test in Task 3.
4. **Markup typo in data (`[[text|nope]]`, `[[x]]`, `[[`):** the reader shows the plain words, never a broken button. A content test fails for unknown ids. Tests in Tasks 1 and 4.
5. **Offline copy:** drawers open without `fetch`. Test in Task 5.

---

### Task 1: Markup parser and plain text everywhere

**Files:** Create `app/markup.js`, `tests/markup.test.js`. Modify `app/reader.js` (`text()`), `scripts/build-library.mjs`, `scripts/portable.mjs` (module list: `store, markup, sheet, landscape, plates, draw, reader`).

**Interfaces — Produces:**
- `parseMarkup(s: string): Array<string | { text: string, id: string }>`. `[[a|b]]` with `a` and `b` non-empty and no `[`, `]`, `|` inside → `{ text: a, id: b }`; anything else stays as literal text.
- `plainText(s: string): string` → the joined text parts.

- [ ] Tests: `parseMarkup('a [[Huineng|huineng]] b')` deep-equals `['a ', { text: 'Huineng', id: 'huineng' }, ' b']`; `'[[x]]'`, `'[[|y]]'`, `'[[a|b'` stay literal; `plainText` of every `en`, `note`, `question` in sections and every history/practice `body` contains no `[[`.
- [ ] Implement. `text()` in reader renders `{text,id}` parts as `<button class="term" data-term=id>` (with `han()` inside); `editor()`, the journal download, draw previews and build-library use `plainText`.
- [ ] `npm test` passes; commit.

### Task 2: The question leaves the label

**Files:** Modify `app/reader.js` (`editor()`), `tests/reader.test.js`.
- [ ] Test: on `#/p/3` the textarea has `aria-labelledby` pointing to an element whose text is the question; no `<label>` wraps the textarea.
- [ ] Implement with a stable id `question-N`; keep `#/p/N/question` focusing the same textarea.
- [ ] Commit.

### Task 3: The sheet

**Files:** Create `app/sheet.js`; modify `app/book.css`, `app/reader.js`; test `tests/reader.test.js`.

**Interfaces — Produces:** `openSheet(view: () => { kind: string, title: string, nodes: Node[] }, opener?: Element)`, `pushSheet(view)`, `closeSheet()`, `sheetOpen(): boolean`. One `<div id="sheet-root">` appended to `body` (outside `main`): scrim, `<section role="dialog" aria-modal="true" aria-labelledby>`, grab handle, header (back "←" shown at depth > 1, kind label, `h2` title, close "×"), body.

- [ ] Tests (jsdom): tapping `button.term[data-term=huineng]` on `#/history/…` opens a dialog with `h2` "Huineng" and `history.state.sheet === true`, location hash unchanged; tapping a term inside the sheet pushes (back button visible) and "←" returns; `history.back()` closes the whole sheet and focus returns to the opener; a link in the sheet to `#/p/1` leaves no `sheet` state on the entry under it; a fresh render with `history.state.sheet === true` shows no dialog and clears the flag; `Escape` closes.
- [ ] Implement: pull down on the grab or the body at scroll top closes (touch events, passive where possible); `body` gets `overflow: hidden` while open; `store()` ignores scroll while open; reduced motion: no transform transition.
- [ ] Commit.

### Task 4: Glossary data, drawer view, backlinks, integrity

**Files:** Create `app/data/glossary.json` (from the two drafts, merged and edited), `tests/glossary.test.js`; modify loader in `app/reader.js`, `scripts/portable.mjs`.

**Interfaces — Produces:** `books.glossary` (object), `appearsIn(id): Array<{ href, label }>` built once from every marked field.

- [ ] Tests: every id linked anywhere (sections, history, practice, glossary bodies) exists; every entry has a known `kind`, `title`, a body ≤ 90 words, `more` ≤ 250, ≥ 1 https source; `place` only on places, with lat/lon in range; ids match `^[a-z0-9-]+$`; a section's `en` has ≤ 6 links and no id twice.
- [ ] Drawer view: kind label, title, script forms line (`zh` with `lang="zh-Hant"`, `sa`, `pi`), dates, body (markup → nested drawer buttons), "More" `<details>`, sources (↗), "Appears in" links.
- [ ] Commit.

### Task 5: Chips, markup in the book, offline, Library

**Files:** `app/reader.js` (chips), `app/data/sections.json`, `app/data/history.json`, `scripts/build-library.mjs`, `tests/reader.test.js`, `tests/library.test.js`.

- [ ] Chips: under the Chinese in `reading()`, "Words in this section": entries of kind `character` or `word` whose `zh` occurs in `s.zh`; longer `zh` first; a character inside a matched longer word still shows. Test on Section 32: chips include 夢幻泡影, 露, 電.
- [ ] Markup: add links to sections (≤ 6 in `en`, first use) and history bodies. Test: plain text of each field equals the text on `origin/main` (read from `git show` in the test? No: store a hash list in the test of `plainText` per field, generated before markup).
- [ ] Offline test: the portable copy opens a drawer with `fetch` deleted.
- [ ] `npm run library`; the Library test passes; vectors unchanged.
- [ ] Commit.

### Task 6: Verify and ship

- [ ] Brave at 320/390/1280, light and dark: open, push, back, close, pull to close; axe on a page with an open sheet; reduced motion; the offline file.
- [ ] Fact-check agent on glossary entries and new links; code review (code-reviewer, panel, ui-ux-expert); fix; merge; `npm run deploy`; then Library redeploy if its data changed.
