# SPDX-License-Identifier: MPL-2.0
"""External dev-only vowel-sequence proxy using the family baseline."""
import runpy,json,collections,unicodedata as u
from pathlib import Path
d=runpy.run_path('scripts/evaluate-family-vowels.py')
B=Path('build'); morph=d['morph']; predict=d['predict']
marks={'\u064e':'a','\u0650':'i','\u064f':'u'}
def graphemes(w):
 g=[]
 for c in u.normalize('NFC',w):
  if u.category(c).startswith('M'):
   if g and c in marks:g[-1]['orthographic_mark']=marks[c]
  else:g.append({'letter':c,'orthographic_mark':'_'})
 return g
def vowels(w):return ''.join(c for c in w.lower().translate(str.maketrans('\u0101\u0113\u012b\u014d\u016b','aeiou')) if c in 'aeiou')
rows=[]; skipped=collections.Counter()
for line in (B/'shams-morphology.jsonl').open(encoding='utf8'):
 r=json.loads(line)
 if r['part']!='dev':continue
 ls=r['translit'].split()
 if len(ls)!=len(r['forms']):skipped['segment_count']+=1;continue
 for f,l in zip(r['forms'],ls):
  w=u.normalize('NFC',f['word']);g=graphemes(w); ref=vowels(l)
  # Only compare words whose explicit short-vowel positions match reference count.
  ix=[i for i,x in enumerate(g) if x['orthographic_mark'] in 'aiu']
  if not ix or len(ix)!=len(ref):skipped['vowel_count']+=1;continue
  p,t=morph.get(w,('?','?'))
  ks=[(g[i]['letter'],g[i-1]['letter'] if i else '#',g[i+1]['letter'] if i+1<len(g) else '#',g[i]['orthographic_mark'],p,t) for i in ix]
  rows.append((ks,ref))
out=[]
for m in (False,True):
 for w in (1,.98,.75,.5,.25,0):
  c=collections.Counter(); exact=0
  for ks,ref in rows:
   pred=''.join(predict(k,w,m) for k in ks);exact+=pred==ref
   c.update(zip(ref,pred))
  n=sum(c.values()); f1={}
  for v in 'aeiou':
   den=sum(z for (a,b),z in c.items() if a==v)+sum(z for (a,b),z in c.items() if b==v)
   f1[v]=2*c[v,v]/den if den else None
  out.append(dict(morphology=m,levanti_weight=w,accuracy=sum(z for (a,b),z in c.items() if a==b)/n,word_accuracy=exact/len(rows),f1=f1,macro_f1=sum(v for v in f1.values() if v is not None)/sum(v is not None for v in f1.values())))
report=dict(words=len(rows),skipped=skipped,results=out,scope='SHAMS dev only; equal token and explicit vowel counts; positional proxy, not validated phoneme alignment; no training on SHAMS')
(B/'shams-family-baseline.json').write_text(json.dumps(report,indent=2),encoding='utf8')
print(json.dumps(report))
