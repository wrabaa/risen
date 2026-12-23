#!/usr/bin/env python3
# 2026-12-06: writes assets/RISEN-Meals/MENU.md (everything in the recipe pack at a glance) from recipes.json + the pictures in the folder.
# Run after every change to the pack (with ./make-lists.sh). The planner's number (#) comes from IMAGE-LIST.md on Siza's Mac:
# it is stored per recipe as "no" in recipes.json.
import json, os, datetime
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))      # run from anywhere: works on the repo
D = 'assets/RISEN-Meals'
CATS = [('seeds', 'Seeds'), ('breakfast', 'Breakfast'), ('lunch', 'Lunch'), ('dinner', 'Dinner'), ('salads', 'Salads & Soups'),
        ('snacks', 'Snacks'), ('desserts', 'Desserts'), ('drinks', 'Drinks')]
TARGET = 28
recs = json.load(open(os.path.join(D, 'recipes.json')))['recipes']
pics = set()
for root, _, files in os.walk(D):
    for f in files:
        b, e = os.path.splitext(f)
        if e.lower() in ('.jpg', '.jpeg', '.png', '.webp'): pics.add(b)
books = []
for r in recs:
    b = (r.get('source') or {}).get('book', '?')
    if b not in books: books.append(b)
L = ['# RISEN Meals — the menu', '',
     f"Built {datetime.date.today():%d %b %Y} by `make-menu.py` from `recipes.json`. Do not edit by hand.", '',
     f"**{len(recs)} recipes · {sum(r['id'] in pics for r in recs)} with a picture · target about {TARGET} per category (~200).**", '',
     '| Category | Recipes | Pictures | Target |', '|---|---|---|---|']
for cid, cname in CATS:
    rs = [r for r in recs if r['category'] == cid]
    L.append(f"| {cname} | {len(rs)} | {sum(r['id'] in pics for r in rs)} | {TARGET} |")
L += ['', '## Books used', ''] + [f"- Book {i}: {b} ({sum((r.get('source') or {}).get('book') == b for r in recs)} recipes)" for i, b in enumerate(books, 1)]
for cid, cname in CATS:
    rs = sorted([r for r in recs if r['category'] == cid], key=lambda r: r.get('no', 999))
    L += ['', f'## {cname} ({len(rs)})', '', '| # | Recipe | kcal | P / C / F g | Book | Picture |', '|---|---|---|---|---|---|']
    for r in rs:
        m = r.get('macros') or {}
        b = books.index((r.get('source') or {}).get('book', '?')) + 1
        L.append(f"| {r.get('no', '')} | {r['name']} | {r.get('kcal') or ''} | {m.get('p', '')} / {m.get('c', '')} / {m.get('f', '')} | {b} | {'✅' if r['id'] in pics else '❌'} |")
open(os.path.join(D, 'MENU.md'), 'w').write('\n'.join(L) + '\n')
print('MENU.md:', len(recs), 'recipes')
