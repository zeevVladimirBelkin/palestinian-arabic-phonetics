# SPDX-License-Identifier: MPL-2.0
"""Descriptive dialect audit; no geographic classification from unverified labels."""
import json,csv,collections,runpy
from pathlib import Path
B=Path('build'); C=collections.Counter(); T=collections.defaultdict(collections.Counter); S=collections.defaultdict(lambda:collections.defaultdict(collections.Counter))
for line in (B/'training-unified.jsonl').open(encoding='utf8'):
 r=json.loads(line); s=r['source']; g=r['graphemes']; w=r['letters']
 for i,x in enumerate(g):
  a=x['orthographic_mark']; v=x['phonetic_vowel']
  if a in ('a','i','u') and v:
   C[s,'vowel_transition',a,v]+=1
  if i==len(g)-2 and w.endswith('\u0647') and a=='u':
   C[s,'before_final_h_damma',v or 'unknown']+=1
  if i==len(g)-2 and w.endswith('\u0629') and v:
   C[s,'before_ta_marbuta',v]+=1
  if i+1<len(g) and g[i+1]['letter'] in '\u0648\u064a' and a=='a' and v:
   C[s,'fatha_before_glide',g[i+1]['letter'],v]+=1
 k=(w,tuple(x['orthographic_mark'] for x in g),tuple(x['shadda'] for x in g))
 S[k][s][tuple(x['phonetic_vowel'] or '-' for x in g)]+=1
for k,d in S.items():
 if len(d)!=2:continue
 a,b=(d[s].most_common(1)[0][0] for s in ('levanti','maknuune'))
 for x,y in zip(a,b):
  if x!=y and x!='-' and y!='-':
   C['cross',x,y]+=1;T[x,y][k[0]]+=1
m=runpy.run_path('scripts/align-maknuune.py')
for line in (B/'maknuune-unified.jsonl').open(encoding='utf8'):
 r=json.loads(line)
 if r['tier']!='strict':continue
 gs=m['graphemes'](r['form'])
 for i,n,phones,kind in r['alignment']:
  b=gs[i][0]
  if b in '\u0642\u0643\u062c\u062b\u0630\u0638':
   C['maknuune','consonant_symbol',b,phones[0] if phones else 'silent']+=1
for line in Path('../levanti/shams-urban-eval.jsonl').open(encoding='utf8'):
 r=json.loads(line); C['shams','segments',r['subdialect']]+=1
 for c in r['translit']:
  if c in 'aeiou\u0101\u012b\u016b\u0113\u014d\u02be\u0294\u1e6f\u1e0f\u01e7qkg':C['shams','raw_translit_symbol',c]+=1
report={'counts':[(k,v) for k,v in sorted(C.items())],'conflict_top_forms':[(k,v.most_common(20)) for k,v in sorted(T.items())],'limits':['Levanti consonants are deterministic orthographic mappings, not independent dialect evidence','SHAMS raw symbol counts are not aligned to Arabic letters','Maknuune cover symbols are not resolved dialect labels','vowel comparisons are descriptive, not geographic classification']}
(B/'dialect-audit.json').write_text(json.dumps(report,ensure_ascii=True,indent=2),encoding='utf8')
print(json.dumps(report,ensure_ascii=True))
