# SPDX-License-Identifier: MPL-2.0
"""Compare conflicting word vowel sequences with SHAMS dev, not training labels."""
import json,collections,unicodedata as u,re
from pathlib import Path
B=Path('build'); D=collections.defaultdict(lambda:collections.defaultdict(collections.Counter))
def bare(w):return ''.join(c for c in u.normalize('NFC',w) if not u.category(c).startswith('M'))
def key(w):return u.normalize('NFC',w)
def seq(g):return ''.join(x['phonetic_vowel'] or '' for x in g)
def latin(w):return ''.join(c for c in w.lower().translate(str.maketrans('\u0101\u0113\u012b\u014d\u016b','aeiou')) if c in 'aeiou')
for line in (B/'training-unified.jsonl').open(encoding='utf8'):
 r=json.loads(line); D[key(r['form'])][r['source']][seq(r['graphemes'])]+=1
C=collections.Counter(); examples=[]
for line in (B/'shams-morphology.jsonl').open(encoding='utf8'):
 r=json.loads(line)
 if r['part']!='dev':continue
 ls=r['translit'].split()
 if len(ls)!=len(r['forms']):C['skipped_segments']+=1;continue
 C['paired_segments']+=1
 for f,l in zip(r['forms'],ls):
  C['paired_tokens']+=1
  d=D.get(key(f['word']),{})
  if len(d)!=2:continue
  a,b=(d[s].most_common(1)[0][0] for s in ('levanti','maknuune'))
  if a==b:continue
  ref=latin(l)
  label='levanti' if ref==a else 'maknuune' if ref==b else 'neither'
  C[label]+=1
  examples.append(dict(word=f['word'],reference=l,levanti=a,maknuune=b,result=label))
(B/'shams-conflict-audit.json').write_text(json.dumps(dict(counts=C,examples=examples,limit='Exact NFC pointed form and vowel sequence only; token pairing by equal counts, no grapheme alignment; dev only'),ensure_ascii=True,indent=2),encoding='utf8')
print(json.dumps(C))
