# SPDX-License-Identifier: MPL-2.0
import csv, json, runpy, collections, unicodedata as u, hashlib
from pathlib import Path
m=runpy.run_path('scripts/align-maknuune.py')
C=collections.Counter(); unique={}; review=collections.defaultdict(list)
def norm(w):return u.normalize('NFC',w)
def key(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True).encode()).hexdigest()
for idx,r in enumerate(csv.DictReader(open('data/maknuune-v1.0.1/maknuune-v1.0.1.tsv',encoding='utf8'),delimiter='\t')):
 ws=r['FORM'].split(); ps=[x.split() for x in r['CAPHI++'].split('#')]
 C['rows']+=1
 if len(ws)!=len(ps):
  C['boundary_mismatch_rows']+=1;continue
 for j,(w,p) in enumerate(zip(ws,ps)):
  C['paired_words']+=1
  a=m['align'](w,p); tier='strict'
  if not a:a=m['align'](w,p,True);tier='inferred'
  if len(a)!=1:
   C['multiple' if a else 'unmatched']+=1;continue
  C[tier]+=1
  gs=m['graphemes'](w)
  x=dict(form=norm(w),phones=p,alignment=a[0],tier=tier,regional_ambiguous=any(t in m['COVER'] or '||' in t or 'II' in t for t in p))
  k=key(x)
  if k not in unique:unique[k]=dict(x,origins=[])
  unique[k]['origins'].append(dict(row=idx,id=r['ID'],word_index=j,analysis=r['ANALYSIS'],phrase=len(ws)>1,lemma=r['LEMMA']))
  C['o']+=p.count('o')
for k,x in unique.items():
 tags=[x['tier']+('_phrase' if any(o['phrase'] for o in x['origins']) else '_single')]
 if x['regional_ambiguous']:tags.append('regional')
 if any(t[3]=='monophthong' for t in x['alignment']):tags.append('monophthong')
 if any(t[3]=='suffix-h-silent' for t in x['alignment']):tags.append('suffix_h')
 for tag in tags:review[tag].append((k,x))
C['unique']=len(unique)
Path('build/maknuune-unified.jsonl').write_text(''.join(json.dumps(x,ensure_ascii=False)+'\n' for x in unique.values()),encoding='utf8')
sample={k:[dict(x,review_status='pending') for _,x in sorted(v)[:(100 if k in ('regional','monophthong','suffix_h') else 200)]] for k,v in review.items()}
Path('build/maknuune-review.json').write_text(json.dumps(sample,ensure_ascii=False,indent=2),encoding='utf8')
report=dict(counts=C,strata={k:len(v) for k,v in review.items()},sample={k:len(v) for k,v in sample.items()})
Path('build/maknuune-unified-summary.json').write_text(json.dumps(report,indent=2),encoding='utf8')
print(json.dumps(report,indent=2))

