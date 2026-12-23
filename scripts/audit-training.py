# SPDX-License-Identifier: MPL-2.0
import json,collections,hashlib,unicodedata as u
from pathlib import Path
B=Path('build'); C=collections.Counter(); forms=collections.defaultdict(collections.Counter); parts={}; sig=collections.defaultdict(lambda:collections.defaultdict(collections.Counter)); errors=collections.Counter(); ids=set()
for line in (B/'training-unified.jsonl').open(encoding='utf8'):
 r=json.loads(line); s=r['source']; w=r['letters']; g=r['graphemes']; p=r['split']; C[s,'rows']+=1
 forms[s][w]+=1
 if w in parts and parts[w]!=p:errors['split_overlap']+=1
 parts[w]=p
 if p!=('test' if int(hashlib.sha256(w.encode()).hexdigest(),16)%5==0 else 'train'):errors['hash_split']+=1
 if w!=''.join(x['letter'] for x in g) or w!=''.join(c for c in u.normalize('NFC',r['form']) if not u.category(c).startswith('M')):errors['letters']+=1
 if s=='levanti':
  k=(r['origin']['csv_row'],r['origin']['aligned_token_index'])
  if k in ids:errors['duplicate_origin']+=1
  ids.add(k)
 for x in g:
  C[s,'graphemes']+=1
  v=x['phonetic_vowel']; n=x['vowel_length']; a=x['orthographic_mark']; z=x['realization']
  if v not in (None,'a','e','i','o','u') or n not in (None,'short','long') or a not in ('_','0','a','i','u','an','in','un'):errors['enum']+=1
  if n and not v:errors['length_without_vowel']+=1
  if z=='silent' and v:errors['silent_with_vowel']+=1
  if s=='levanti' and (n or z):errors['levanti_invented_label']+=1
  if s=='maknuune' and v and not n:errors['mak_missing_length']+=1
  if v:C[s,'vowel',v]+=1
  if v is None:C[s,'null_vowel']+=1
  if a=='_':C[s,'unmarked']+=1
  if x['phonetic_mark'] in ('_','0','none'):C[s,'no_written_phonetic_mark']+=1
 key=(w,tuple(x['orthographic_mark'] for x in g),tuple(x['shadda'] for x in g))
 signature=tuple(x['phonetic_vowel'] or '-' for x in g)
 sig[key][s][signature]+=1
overlap=set(forms['levanti'])&set(forms['maknuune'])
cross=agree=disjoint=0; compared=diff=0
for k,d in sig.items():
 if len(d)!=2:continue
 cross+=1
 a,b=d['levanti'],d['maknuune']
 if set(a)&set(b):agree+=1
 else:disjoint+=1
 x=a.most_common(1)[0][0];y=b.most_common(1)[0][0]
 for v,z in zip(x,y):
  if v!='-' and z!='-':compared+=1;diff+=v!=z
report=dict(errors=errors,counts=[(k,v) for k,v in sorted(C.items())],types={s:len(v) for s,v in forms.items()},top10_tokens={s:sum(n for _,n in v.most_common(10)) for s,v in forms.items()},overlap_types=len(overlap),shared_pointed_signatures=cross,shared_with_common_target=agree,shared_disjoint_targets=disjoint,dominant_vowel_pairs=compared,dominant_vowel_disagreements=diff)
(B/'training-quality.json').write_text(json.dumps(report,indent=2),encoding='utf8')
print(json.dumps(report,indent=2))
