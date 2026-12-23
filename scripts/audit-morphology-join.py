# SPDX-License-Identifier: MPL-2.0
"""Conservative morphology sidecar and split audit; no SHAMS training data."""
import json,collections,unicodedata as u
from pathlib import Path
B=Path('build')
def norm(w):return u.normalize('NFC',w)
def bare(w):return ''.join(c for c in norm(w) if not u.category(c).startswith('M'))
def main():
 a=json.loads((B/'shams-conflict-audit.json').read_text(encoding='utf8'))
 groups=collections.defaultdict(collections.Counter)
 for x in a['examples']:groups[x['word']][x['result']]+=1
 # One visibly mismatched token (waqit/baddo) must not count as phonetic evidence.
 valid=[x for x in a['examples'] if not (bare(x['word'])=='\u0648\u0642\u062a' and x['reference']=='baddo')]
 ei=[x for x in valid if x['levanti'].replace('e','i')==x['maknuune'] and x['levanti']!=x['maknuune']]
 report={'raw':dict(collections.Counter(x['result'] for x in a['examples'])),'after_known_mispair':dict(collections.Counter(x['result'] for x in valid)),'ei_only':dict(collections.Counter(x['result'] for x in ei)),'distinct_forms':len(groups),'per_form':dict(groups),'excluded_known_mispair':1}
 (B/'conflict-review-summary.json').write_text(json.dumps(report,ensure_ascii=True,indent=2),encoding='utf8')
 print(json.dumps({k:v for k,v in report.items() if k!='per_form'}),flush=True)
 # Exact pointed-form lookup, not positional join: morphology is a candidate, not gold.
 morph={}; inconsistent=set()
 for line in (B/'morphology-full.jsonl').open(encoding='utf8'):
  for f in json.loads(line)['forms']:
   w=norm(f['word']); value={k:f.get(k) for k in ('status','lemmas','analyses')}
   if w in morph and morph[w]!=value:inconsistent.add(w)
   else:morph[w]=value
 for w in inconsistent:morph.pop(w,None)
 c=collections.Counter(); families=collections.defaultdict(set); types=collections.defaultdict(set)
 for line in (B/'training-unified-v2.jsonl').open(encoding='utf8'):
  r=json.loads(line); w=norm(r['form']); s=r['source']; p=r['split']; types[s].add(w)
  m=morph.get(w); c[s,'rows']+=1
  if not m:continue
  c[s,'matched']+=1;c[s,m['status']]+=1
  aa=m['analyses'] or []
  if len(aa)==1:
   root=aa[0].get('root')
   if root:families['root',bare(root)].add(p)
  for lemma in m['lemmas'] or []:
   if isinstance(lemma,str) and lemma:families['lemma',bare(lemma)].add(p)
 out=B/'morphology-sidecar.jsonl'
 with out.open('w',encoding='utf8') as f:
  for w in sorted(set.union(*types.values()) & morph.keys()):
   f.write(json.dumps({'form':w,'provenance':'MSA analyzer candidate; not dialect gold','morphology':morph[w]},ensure_ascii=False)+'\n')
 result={'counts':[(k,v) for k,v in sorted(c.items())],'inconsistent_forms':len(inconsistent),'families':{k:{'total':sum(t==k for t,w in families),'cross_split':sum(t==k and len(v)>1 for (t,w),v in families.items())} for k in ('root','lemma')},'limits':'Exact pointed form join; MSA candidates only; lemma strings only; no family split applied'}
 (B/'morphology-join-audit.json').write_text(json.dumps(result,indent=2),encoding='utf8')
 print(json.dumps(result),flush=True)
if __name__=='__main__':main()
