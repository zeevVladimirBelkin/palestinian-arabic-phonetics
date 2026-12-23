# SPDX-License-Identifier: MPL-2.0
"""Upgrade label semantics without overwriting schema 1 or inventing dialect labels."""
import json,collections,runpy
from pathlib import Path
B=Path('build')
def upgrade(r):
 r['schema']=2
 s=r['source']
 r['dialect_target']='generalPalestinian'
 r['dialect_verified']=False
 for x in r['graphemes']:
  v=x['phonetic_vowel']
  x['vowel_presence']=True if v else False if s=='maknuune' else None
  x['vowel_quality_supervised']=bool(v) or s=='maknuune'
  x['vowel_length_supervised']=x['vowel_length'] is not None
  x['realization_supervised']=x['realization'] is not None
  if x['realization']=='vowel' and x['letter']=='\u0622':x['realization']='consonant_vowel'
  x['label_provenance']='synthetic_orthographic_projection' if s=='levanti' else 'automatic_caphi_alignment'
 return r
def main():
 c=collections.Counter()
 target=B/'training-unified-v2.jsonl'; tmp=target.with_suffix('.tmp')
 with (B/'training-unified.jsonl').open(encoding='utf8') as f,tmp.open('w',encoding='utf8') as out:
  for line in f:
   r=upgrade(json.loads(line)); s=r['source']; c[s,'rows']+=1
   for x in r['graphemes']:
    c[s,'presence',str(x['vowel_presence'])]+=1
    for k in ('vowel_quality_supervised','vowel_length_supervised','realization_supervised'):
     c[s,k,str(x[k])]+=1
   out.write(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n')
 tmp.replace(target)
 report={'counts':[(k,v) for k,v in sorted(c.items())],'schema':2,'note':'Levanti missing marks are unknown, not negative phonetic labels; no geographic filtering'}
 (B/'training-v2-summary.json').write_text(json.dumps(report,indent=2),encoding='utf8')
 print(json.dumps(report,indent=2))
if __name__=='__main__':main()
