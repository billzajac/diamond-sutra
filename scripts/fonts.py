#!/usr/bin/env python3
"""Subset EB Garamond to every character the reader can show (dev only).

Run: ~/code/marcus/.venv/bin/python -I scripts/fonts.py
(any Python with fonttools and brotli works: pip install fonttools brotli)

Fetches the pinned font files (the same google/fonts commit as ../library/sources/pins.json, sha256 checked) into
sources/raw/fonts/ (git-ignored), reads the text of app/ (pages, scripts, data; Han goes to the system font), and
writes app/fonts/ebgaramond.woff2 (weights 400-600). The reader sets no italics (they read poorly on a phone).
Run it again after new text
adds a letter; it prints any character the font lacks.
"""
import hashlib
import io
import os
import re
import sys
import urllib.request

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'sources', 'raw', 'fonts')
APP = os.path.join(ROOT, 'app')
GF = 'https://raw.githubusercontent.com/google/fonts/1179807583d55291a13604e30b6affd988d08bb4/ofl/ebgaramond/'
FACES = [
    ('EBGaramond%5Bwght%5D.ttf', 'ef9512f92f6d579e5dc75af59a5a4b1b8b47d2eda89e00b954d44520e5369027', (400, 600), 'ebgaramond.woff2'),
]
BASE = [(0x20, 0x7E), (0xA0, 0xFF), (0x2000, 0x206F)]  # Latin-1 and general punctuation always ride along
HAN = re.compile(r'[⺀-鿿豈-﫿\U00020000-\U0003ffff　-〿＀-￯]')


def fetch(name, sha):
    os.makedirs(RAW, exist_ok=True)
    path = os.path.join(RAW, name.replace('%5B', '[').replace('%5D', ']'))
    if not os.path.exists(path):
        urllib.request.urlretrieve(GF + name, path)
    with open(path, 'rb') as f:
        got = hashlib.sha256(f.read()).hexdigest()
    if got != sha:
        sys.exit(f'{path}: sha256 {got}, want {sha}')
    return path


def text():
    chars = set()
    for folder, _, files in os.walk(APP):
        if os.path.relpath(folder, APP).split(os.sep)[0] in ('fonts', 'search'):
            continue
        for name in files:
            if name.endswith(('.html', '.js', '.json', '.css')):
                with open(os.path.join(folder, name), encoding='utf-8') as f:
                    chars.update(f.read())
    return {c for c in chars if c.isprintable() and not HAN.match(c)}


chars = text() | {chr(c) for lo, hi in BASE for c in range(lo, hi + 1)}
for name, sha, wght, out in FACES:
    font = instancer.instantiateVariableFont(TTFont(fetch(name, sha)), {'wght': wght})
    # Saved and read again: the instancer's gvar can lack a glyph that has no variation, and the subsetter
    # then stops (fontTools 4.65).
    buf = io.BytesIO()
    font.save(buf)
    buf.seek(0)
    font = TTFont(buf)
    cmap = font.getBestCmap()
    missing = sorted(c for c in chars if ord(c) not in cmap and ord(c) > 0x7E and not 0x2000 <= ord(c) <= 0x206F and not 0xA0 <= ord(c) <= 0xFF)
    opts = subset.Options()
    opts.flavor = 'woff2'
    opts.layout_features = ['*']
    opts.name_IDs = ['*']
    opts.notdef_outline = True
    sub = subset.Subsetter(opts)
    sub.populate(unicodes=[ord(c) for c in chars if ord(c) in cmap])  # only what the font has
    sub.subset(font)
    font.flavor = 'woff2'
    font.save(os.path.join(APP, 'fonts', out))
    print(out, os.path.getsize(os.path.join(APP, 'fonts', out)), 'bytes; not in the font:', ''.join(missing) or 'none')
