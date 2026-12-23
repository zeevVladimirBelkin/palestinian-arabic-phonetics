# SPDX-License-Identifier: MPL-2.0
"""Weighted context baseline for vowel quality conditional on a known vowel."""
import json,collections,math
from pathlib import Path
B=Path('build'); sources=('levanti','maknuune'); weights=(None,.75,.5,.25)
counts={s:collections.defaultdict(collections.Counter) for s in sources}
tests={s:collections.Counter() for s in sources}
def features(g,i):
 x=g[i]; return (x['letter'],g[i-1]['letter'] if i else '#',g[i+1]['letter'] if i+1<len(g) else '#',x['orthographic_mark'])
for line in (B/'training-unified-v2.jsonl').open(encoding='utf8'):
 r=json.loads(line); s=r['source']; g=r['graphemes']
 for i,x in enumerate(g):
  v=x['phonetic_vowel']
  if not v:continue
  k=features(g,i)
  if r['split']=='train':
   for f in (k,(k[0],k[3]),(k[3],),()):counts[s][f][v]+=1
  else:tests[s][k,v]+=1
tot={s:sum(counts[s][()].values()) for s in sources}
def predict(k,w):
 for f in (k,(k[0],k[3]),(k[3],),()):
  a,b=(counts[s].get(f,{}) for s in sources)
  if not a and not b:continue
  return max('aeiou',key=lambda v:a.get(v,0)*w/tot[sources[0]]+b.get(v,0)*(1-w)/tot[sources[1]])
report=[]
for w in weights:
 w=tot[sources[0]]/sum(tot.values()) if w is None else w
 row={'levanti_weight':w,'metrics':{}}
 for s in sources:
  c=collections.Counter()
  for (k,v),n in tests[s].items():c[v,predict(k,w)]+=n
  total=sum(c.values()); f1={}
  for v in 'aeiou':
   tp=c[v,v]; den=sum(n for (a,b),n in c.items() if a==v)+sum(n for (a,b),n in c.items() if b==v)
   f1[v]=2*tp/den if den else None
  row['metrics'][s]={'n':total,'accuracy':sum(n for (a,b),n in c.items() if a==b)/total,'f1':f1,'macro_f1':sum(f1.values())/5}
 report.append(row)
(B/'weighted-vowel-baseline.json').write_text(json.dumps({'results':report,'scope':'Known vowel positions only, pointed input, exact spelling split; no SHAMS or morphology; source weights normalized by training vowel counts'},indent=2),encoding='utf8')
print(json.dumps(report))
