# SPDX-License-Identifier: MPL-2.0
"""Family-disjoint conditional vowel baselines with optional MSA candidate features."""
import json,collections,hashlib,unicodedata as u
from pathlib import Path
B=Path('build'); sources=('levanti','maknuune')
def bare(w):return ''.join(c for c in u.normalize('NFC',w) if not u.category(c).startswith('M'))
parent={}
def find(x):
 parent.setdefault(x,x)
 while parent[x]!=x:
  parent[x]=parent[parent[x]];x=parent[x]
 return x
def union(a,b):
 a,b=find(a),find(b)
 if a!=b:parent[max(a,b)]=min(a,b)
morph={}
for line in (B/'morphology-sidecar.jsonl').open(encoding='utf8'):
 r=json.loads(line); w=r['form']; m=r['morphology']; aa=m['analyses'] or []; a=aa[0] if len(aa)==1 else {}
 morph[w]=(a.get('grammar',{}).get('pos') or '?',a.get('pattern') or '?')
 k='w:'+bare(w);find(k)
 if a.get('root'):union(k,'r:'+bare(a['root']))
 for l in m['lemmas'] or []:
  if isinstance(l,str) and l:union(k,'l:'+bare(l))
def split(w):return 'test' if int(hashlib.sha256(find('w:'+bare(w)).encode()).hexdigest(),16)%5==0 else 'train'
counts={s:collections.defaultdict(collections.Counter) for s in sources}; tests={s:collections.Counter() for s in sources}; sizes=collections.Counter()
def levels(k,with_morph):
 a,b,c,d,p,t=k
 return ([(a,b,c,d,p,t),(a,d,p,t)] if with_morph and p!='?' else [])+[(a,b,c,d),(a,d),(d,),()]
for line in (B/'training-unified-v2.jsonl').open(encoding='utf8'):
 r=json.loads(line); s=r['source']; g=r['graphemes']; w=r['form']; part=split(w);sizes[s,part]+=1
 p,t=morph.get(w,('?','?'))
 for i,x in enumerate(g):
  v=x['phonetic_vowel']
  if not v:continue
  k=(x['letter'],g[i-1]['letter'] if i else '#',g[i+1]['letter'] if i+1<len(g) else '#',x['orthographic_mark'],p,t)
  if part=='train':
   for f in levels(k,True):counts[s][f][v]+=1
  else:tests[s][k,v]+=1
tot={s:sum(counts[s][()].values()) for s in sources}
def predict(k,w,m):
 for f in levels(k,m):
  a,b=(counts[s].get(f,{}) for s in sources)
  score={v:a.get(v,0)*w/tot[sources[0]]+b.get(v,0)*(1-w)/tot[sources[1]] for v in 'aeiou'}
  if max(score.values())>0:return max(score,key=score.get)
 raise ValueError('no training labels')
report=[]
for m in (False,True):
 for w in (1,tot[sources[0]]/sum(tot.values()),.75,.5,.25,0):
  row={'morphology':m,'levanti_weight':w,'metrics':{}}
  for s in sources:
   c=collections.Counter()
   for (k,v),n in tests[s].items():c[v,predict(k,w,m)]+=n
   n=sum(c.values()); f1={}
   for v in 'aeiou':
    den=sum(z for (a,b),z in c.items() if a==v)+sum(z for (a,b),z in c.items() if b==v)
    f1[v]=2*c[v,v]/den if den else 0
   row['metrics'][s]={'n':n,'accuracy':sum(z for (a,b),z in c.items() if a==b)/n,'f1':f1,'macro_f1':sum(f1.values())/5}
  report.append(row)
out={'sizes':[(k,v) for k,v in sorted(sizes.items())],'results':report,'scope':'Connected components of exact bare forms, unique MSA roots and candidate lemma strings; no SHAMS; known vowels only'}
(B/'family-weighted-baseline.json').write_text(json.dumps(out,indent=2),encoding='utf8')
print(json.dumps(out))
