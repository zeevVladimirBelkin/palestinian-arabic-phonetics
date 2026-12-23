# SPDX-License-Identifier: MPL-2.0
"""Upgrade labels while masking deterministic article and ta marbuta decisions."""
import json, collections
from pathlib import Path
B=Path('build')
def article_indices(letters):
 for i in range(min(3,len(letters)-2)):
  if letters[i:i+2]=='\u0627\u0644' and all(c in '\u0648\u0641\u0628\u0643' for c in letters[:i]):
   return {i,i+1}
 return set()
def upgrade(r):
 r['schema']=2
 source=r['source']
 r['dialect_target']='generalPalestinian'
 r['dialect_verified']=False
 article=article_indices(''.join(x['letter'] for x in r['graphemes']))
 for i,x in enumerate(r['graphemes']):
  v=x['phonetic_vowel']
  x['vowel_presence']=True if v else False if source=='maknuune' else None
  x['vowel_quality_supervised']=bool(v) or source=='maknuune'
  x['vowel_length_supervised']=x['vowel_length'] is not None
  deterministic=(i in article or x['letter']=='\u0629')
  x['realization_supervised']=x['realization'] is not None and not deterministic
  if deterministic:
   x['vowel_quality_supervised']=False
   x['vowel_length_supervised']=False
  if x['realization']=='vowel' and x['letter']=='\u0622':
   x['realization']='consonant_vowel'
  x['label_provenance']='synthetic_orthographic_projection' if source=='levanti' else 'automatic_caphi_alignment'
 return r
def main():
 c=collections.Counter()
 target=B/'training-unified-v2.jsonl'; tmp=target.with_suffix('.tmp')
 with (B/'training-unified.jsonl').open(encoding='utf8') as f,tmp.open('w',encoding='utf8') as out:
  for line in f:
   r=upgrade(json.loads(line)); source=r['source']; c[source,'rows']+=1
   for x in r['graphemes']:
    c[source,'presence',str(x['vowel_presence'])]+=1
    for k in ('vowel_quality_supervised','vowel_length_supervised','realization_supervised'):
     c[source,k,str(x[k])]+=1
   out.write(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n')
 tmp.replace(target)
 report={'counts':[(k,v) for k,v in sorted(c.items())],'schema':2,'deterministic_policy':'article and ta marbuta realization and local vowel/length targets masked; handled by rules'}
 (B/'training-v2-summary.json').write_text(json.dumps(report,indent=2),encoding='utf8')
 print(json.dumps(report,indent=2))
if __name__=='__main__': main()
