import csv,runpy,collections,json,re
from pathlib import Path
m=runpy.run_path('scripts/align-maknuune.py'); c=collections.Counter(); ex=collections.defaultdict(list); out=[]
for idx,r in enumerate(csv.DictReader(open('data/maknuune-v1.0.1/maknuune-v1.0.1.tsv',encoding='utf8'),delimiter='\t')):
 p=r['CAPHI++'].split()
 if 'o' not in p:continue
 ws=r['FORM'].split(); ps=[x.split() for x in r['CAPHI++'].split('#')]
 if len(ws)!=len(ps):c['boundary_mismatch']+=p.count('o');continue
 for j,(w,q) in enumerate(zip(ws,ps)):
  if 'o' not in q:continue
  n=q.count('o');c['paired']+=n
  a=m['align'](w,q);tier='strict'
  if not a:a=m['align'](w,q,True);tier='inferred'
  k=tier if len(a)==1 else 'multiple' if a else 'unmatched';c[k]+=n
  if len(a)==1:
   gs=m['graphemes'](w)
   for i,l,seq,kind in a[0]:
    if 'o' in seq:
     key=(kind,''.join(gs[i:i+l])[-1],gs[i][-1]);c['pattern:'+repr(key)]+=seq.count('o')
   out.append(dict(row=idx,id=r['ID'],word_index=j,form=w,phones=q,tier=tier,alignment=a[0]))
  if len(ex[k])<15:ex[k].append((w,q))
Path('build/maknuune-short-o.jsonl').write_text(''.join(json.dumps(x,ensure_ascii=False)+'\n' for x in out),encoding='utf8')
print(c);print(dict(ex))

