# SPDX-License-Identifier: MPL-2.0
"""Local CC BY-SA training preparation; no SHAMS input."""
import json,runpy,hashlib,collections
from pathlib import Path
m=runpy.run_path('scripts/align-maknuune.py')
l=runpy.run_path('scripts/analyze.py')
B=Path('build')
def split(letters):
 return 'test' if int(hashlib.sha256(letters.encode()).hexdigest(),16)%5==0 else 'train'
def lev(t):
 return [dict(letter=b,orthographic_mark=a,phonetic_vowel=h if h in ('a','e','i','o','u') else None,vowel_length=None,realization=None,shadda=sh,phonetic_mark=h) for b,a,h,sh,_ in t['alignment']]
def mak(t):
 gs=m['graphemes'](t['form'])
 out=[dict(letter=g[0],orthographic_mark=l['vowel'](g,l['AR_V']),phonetic_vowel=None,vowel_length=None,realization=None,shadda='\u0651' in g,phonetic_mark=None) for g in gs]
 seen=[]
 for i,n,phones,kind in t['alignment']:
  seen.extend(range(i,i+n))
  vs=[p.rstrip('.') for p in phones if p.rstrip('.') in ('a','e','i','o','u','aa','ee','ii','oo','uu')]
  assert len(vs)<=1
  out[i]['realization']='silent' if not phones else 'vowel' if kind in ('madda','initial-vowel') else 'consonant'
  out[i]['phonetic_mark']='none' if not vs else vs[0][0]
  if vs:
   out[i]['phonetic_vowel']=vs[0][0];out[i]['vowel_length']='long' if len(vs[0])==2 else 'short'
  for j in range(i+1,i+n):
   out[j]['realization']='silent' if kind in ('final-short-o','medial-short-o') else 'vowel_component'
   out[j]['phonetic_mark']='none'
 assert seen==list(range(len(gs)))
 return out
def main():
 c=collections.Counter()
 with (B/'training-unified.jsonl').open('w',encoding='utf8') as f:
  def emit(source,form,g,origin,tier,morph):
   letters=''.join(x['letter'] for x in g)
   part=split(letters)
   x=dict(schema=1,source=source,form=form,letters=letters,split=part,tier=tier,morphology=morph,origin=origin,graphemes=g)
   f.write(json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n')
   c[source,part,'words']+=1
   for a in g:
    c[source,part,'graphemes']+=1
    for k in ('phonetic_vowel','vowel_length','realization'):
     if a[k] is not None:c[source,part,k,a[k]]+=1
  for line in (B/'aligned.jsonl').open(encoding='utf8'):
   r=json.loads(line)
   for j,t in enumerate(r['tokens']):
    emit('levanti',t['ar'],lev(t),dict(csv_row=r['csv_row'],aligned_token_index=j),'synthetic',None)
  for line in (B/'maknuune-unified.jsonl').open(encoding='utf8'):
   t=json.loads(line)
   if t['tier']!='strict':c['maknuune','excluded_inferred']+=1;continue
   emit('maknuune',t['form'],mak(t),t['origins'],'strict_unreviewed',None)
 report={'counts':[{'key':k,'count':v} for k,v in sorted(c.items())],'split':'SHA256 of exact unpointed spelling modulo 5; shared across sources','license':'CC BY-SA 4.0','review':'Maknuune strict automatic alignments only; not human validated'}
 (B/'training-unified-summary.json').write_text(json.dumps(report,indent=2),encoding='utf8')
 print(json.dumps(report,indent=2))
if __name__=='__main__':main()
