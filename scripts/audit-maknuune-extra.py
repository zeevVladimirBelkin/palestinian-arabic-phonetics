# SPDX-License-Identifier: MPL-2.0
import csv,json,runpy,collections,unicodedata as u
from pathlib import Path
m=runpy.run_path('scripts/align-maknuune.py')
def bare(w):return ''.join(c for c in u.normalize('NFC',w) if not u.category(c).startswith('M'))
rows=list(csv.DictReader(open('data/maknuune-v1.0.1/maknuune-v1.0.1.tsv',encoding='utf8'),delimiter='\t'))
lex={bare(r['FORM']) for r in rows if ' ' not in r['FORM'] and r['ANALYSIS'].split(':')[0] in ('NOUN','VERB','ADJ','PREP')}
counts=collections.Counter(); out=[]
for idx,r in enumerate(rows):
 ws=r['FORM'].split(); ps=[x.split() for x in r['CAPHI++'].split('#')]
 if len(ws)!=len(ps):
  counts['boundary_mismatch']+=1
  phones=sum(ps,[])
  a=m['align'](''.join(ws),phones)
  if len(a)==1:
   counts['boundary_exact_candidate']+=1
   out.append(dict(row=idx,kind='boundary_exact_candidate',form=r['FORM'],phones=phones,alignment=a[0],review='pending'))
  continue
 for j,(w,p) in enumerate(zip(ws,ps)):
  gs=m['graphemes'](w)
  if len(gs)<3 or gs[-1]!='\u0647' or '\u064f' in gs[-2] or not p or p[-1]!='o':continue
  counts['unmarked_h_candidates']+=1
  if bare(w)[:-1] not in lex:continue
  counts['known_stem']+=1
  a=m['align'](''.join(gs[:-1]),p,True)
  if len(a)!=1:continue
  counts['unique_suffix_candidate']+=1
  out.append(dict(row=idx,word_index=j,kind='suffix_candidate',form=w,phones=p,alignment=list(a[0])+[(len(gs)-1,1,[],'suffix-h-candidate')],review='pending'))
Path('build/maknuune-extra-candidates.jsonl').write_text(''.join(json.dumps(x,ensure_ascii=False)+'\n' for x in out),encoding='utf8')
print(json.dumps(counts,indent=2))
