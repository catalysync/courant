#!/usr/bin/env python3
"""Make a `wrangler d1 export` dump importable into an empty D1.

`wrangler d1 export` writes each table's rows right after its CREATE TABLE, so a row that references a table
created later (account -> user) fails with "no such table: main.user", and D1 runs a large file in several
batches, so `PRAGMA defer_foreign_keys` does not cover the whole import. This loads the dump into an in-memory
SQLite (no FK checks) and re-emits it as: all CREATE TABLEs, then rows table by table in foreign-key order
(parents first), then indexes/triggers/views.

  python3 -I scripts/deploy/d1_reorder.py in.sql out.sql
"""
import sqlite3, sys

src, dst = sys.argv[1], sys.argv[2]
db = sqlite3.connect(":memory:")
db.executescript(open(src, encoding="utf-8").read())
names = [r[0] for r in db.execute("select name from sqlite_master where type='table' and name not like 'sqlite_%' order by rowid")]
deps = {t: {r[2] for r in db.execute(f'pragma foreign_key_list("{t}")') if r[2] != t} for t in names}
order, seen = [], set()
def visit(t, stack=()):
    if t in seen or t not in deps: return
    if t in stack: return  # cycle: keep going, defer_foreign_keys covers it within a batch
    for p in sorted(deps[t]): visit(p, stack + (t,))
    seen.add(t); order.append(t)
for t in names: visit(t)

def q(v):
    if v is None: return "NULL"
    if isinstance(v, (int, float)): return repr(v)
    if isinstance(v, bytes): return "X'" + v.hex() + "'"
    return "'" + str(v).replace("'", "''") + "'"

out = ["PRAGMA defer_foreign_keys = true;"]
out += [r[0] + ";" for r in db.execute("select sql from sqlite_master where type='table' and name not like 'sqlite_%' order by rowid")]
n = 0
for t in order:
    cols = [r[1] for r in db.execute(f'pragma table_info("{t}")')]
    collist = ",".join(f'"{c}"' for c in cols)
    for row in db.execute(f'select * from "{t}" order by rowid'):
        out.append(f'INSERT INTO "{t}" ({collist}) VALUES({",".join(q(v) for v in row)});'); n += 1
for name, val in db.execute("select name, seq from sqlite_sequence") if db.execute("select 1 from sqlite_master where name='sqlite_sequence'").fetchone() else []:
    out.append(f"INSERT INTO sqlite_sequence (name, seq) VALUES({q(name)}, {val});")
out += [r[0] + ";" for r in db.execute("select sql from sqlite_master where type in ('index','trigger','view') and sql is not null order by rowid")]
open(dst, "w", encoding="utf-8").write("\n".join(out) + "\n")
print(f"d1_reorder: {len(names)} tables, {n} rows, order starts {order[:6]}", file=sys.stderr)
