# SPDX-License-Identifier: MPL-2.0
import json,unicodedata as u,runpy
from pathlib import Path
from collections import Counter
import numpy as np,onnxruntime as ort
A=runpy.run_path('scripts/evaluate-shams-aligned.py')
article=runpy.run_path('scripts/upgrade-training-schema.py')['article_indices']
meta=json.loads(Path('build/neural-tensors-meta.json').read_text(encoding='utf8'))
v=json.loads(Path(r'C:\Users\zeev\AynAyn\web_extension\src\lex\tashkeel\rawi\vendor\rawi\vocab.json').read_text(encoding='utf8'))
rawi=ort.InferenceSession(r'C:\Users\zeev\AynAyn\web_extension\src\lex\tashkeel\rawi\vendor\rawi\rawi_ensemble.int8.onnx',providers=['CPUExecutionProvider'])
neural=ort.InferenceSession('build/general-palestinian-phonetics.onnx',providers=['CPUExecutionProvider'])
inv={i:k for k,i in v['diac_to_idx'].items()}
M=A['M']; qlabels={i:k for k,i in meta['quality'].items()}
def bare(w):return ''.join(c for c in u.normalize('NFD',w) if u.category(c)!='Mn')
def ed(a,b):
 p=list(range(len(b)+1))
 for i,x in enumerate(a,1):
  z=[i]
  for j,y in enumerate(b,1):z.append(min(z[-1]+1,p[j]+1,p[j-1]+(x!=y)))
  p=z
 return p[-1]
def rawi_words(words):
 bs=[bare(w) for w in words]; seq=' '.join(bs)
 ids=[v['char_to_idx'].get(c,v['char_to_idx']['<UNK>']) for c in seq]
 out=rawi.run(['gated_cls'],{'input':np.asarray(ids,dtype=np.int64)[None,:]})[0][0]
 cursor=0; results=[]
 for word in bs:
  chars=[]
  for ch in word:
   label=inv.get(int(out[cursor]),'')
   mark=''.join(c for c in label if ('\u064b'<=c<='\u0652') or c=='\u0670')
   chars.append(ch+mark);cursor+=1
  results.append(''.join(chars));cursor+=1
 return results
tot={'rawi':0,'neural':0,'n':0,'ref':0,'rawi_equal':0,'neural_equal':0,'aligned':0,'rawi_correct':0,'neural_correct':0}
rows=[]; errors=Counter()
for line in open('build/shams-morphology.jsonl',encoding='utf8'):
 r=json.loads(line)
 if r['part']!='holdout':continue
 words=[f['word'] for f in r['forms']]; refs=r['translit'].split()
 candidates=rawi_words(words)
 for i,j,nn,al in A['pairs'](words,refs):
  word=words[i]; cand=candidates[i]; g=A['gs'](word); cg=A['gs'](cand)
  if len(g)!=len(cg):errors['grapheme_mismatch']+=1;continue
  det=article(''.join(z[0] for z in g))
  ref=[v for k,span,v,l,real in al if v is not None and k not in det and g[k][0]!='\u0629']
  if not ref:continue
  rawiv=[]; features=[]
  for k,z in enumerate(cg):
   mark=next((M[c] for c in z[1:] if c in M),None)
   if mark and mark[0] in 'aeiou':rawiv.append(mark[0])
   letter=z[0]
   features.append([meta['vocab'].get(letter,1),meta['marks'].get(mark or '_',meta['marks']['_']),int('\u0651' in z)])
  x=np.asarray(features,dtype=np.int64)[None,:,:]
  q=neural.run(['vowel_quality'],{'features':x})[0][0].argmax(-1)
  nv=[qlabels[int(c)] for k,c in enumerate(q) if c!=0 and k not in det and g[k][0]!='\u0629']
  # Rawi baseline is scored on same supervised positions; skip article/ta marbuta.
  rv=[z for k,z in enumerate(cg) if k not in det and g[k][0]!='\u0629']
  rawi_seq=[]
  for z in rv:
   mark=next((M[c] for c in z[1:] if c in M),None)
   if mark and mark[0] in 'aeiou':rawi_seq.append(mark[0])
  # Raw marks are not phonemic e/o; score only standard vowels.
  tot['rawi']+=ed(rawi_seq,ref);tot['neural']+=ed(nv,ref);tot['ref']+=len(ref);tot['n']+=1
  if len(rawi_seq)==len(ref):tot['rawi_equal']+=1;tot['aligned']+=len(ref);tot['rawi_correct']+=sum(a==b for a,b in zip(rawi_seq,ref))
  if len(nv)==len(ref):tot['neural_equal']+=1;tot['aligned']+=len(ref);tot['neural_correct']+=sum(a==b for a,b in zip(nv,ref))
  rows.append({'word':word,'candidate':cand,'reference':ref,'rawi':rawi_seq,'neural':nv})
report={'split':'SHAMS holdout','input':'Rawi INT8 predicted harakat on unvocalized words; then neural phonetic classifier','words':tot['n'],'reference_vowels':tot['ref'],'rawi_VER':100*tot['rawi']/tot['ref'],'neural_postprocess_VER':100*tot['neural']/tot['ref'],'rawi_exact_length_words':tot['rawi_equal'],'neural_exact_length_words':tot['neural_equal'],'alignment_errors':dict(errors)}
Path('build/neural-after-rawi-holdout.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
Path('build/neural-after-rawi-samples.jsonl').write_text(''.join(json.dumps(x,ensure_ascii=False)+'\n' for x in rows),encoding='utf8')
print(json.dumps(report,ensure_ascii=False,indent=2))
