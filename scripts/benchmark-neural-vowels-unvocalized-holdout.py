# SPDX-License-Identifier: MPL-2.0
import json,runpy
from pathlib import Path
import numpy as np,onnxruntime as ort
A=runpy.run_path('scripts/evaluate-shams-aligned.py')
article=runpy.run_path('scripts/upgrade-training-schema.py')['article_indices']
meta=json.loads(Path('build/neural-tensors-meta.json').read_text(encoding='utf8'))
sess=ort.InferenceSession('build/general-palestinian-phonetics.onnx',providers=['CPUExecutionProvider'])
vocab=meta['vocab']; marks=meta['marks']; none=0
def ed(a,b):
 p=list(range(len(b)+1))
 for i,x in enumerate(a,1):
  q=[i]
  for j,y in enumerate(b,1):q.append(min(q[-1]+1,p[j]+1,p[j-1]+(x!=y)))
  p=q
 return p[-1]
total_ref=total_edit=correct=aligned=exact=0; n=0
for line in open('build/shams-morphology.jsonl',encoding='utf8'):
 r=json.loads(line)
 if r['part']!='holdout':continue
 words=[f['word'] for f in r['forms']]; refs=r['translit'].split()
 for i,j,nn,al in A['pairs'](words,refs):
  word=words[i]; g=A['gs'](word); det=article(''.join(z[0] for z in g))
  ref=[v for k,span,v,l,real in al if v is not None and k not in det and g[k][0]!='\u0629']
  if not ref:continue
  x=np.asarray([[vocab[z[0]],marks['_'],0] for z in g],dtype=np.int64)[None,:,:]
  q=sess.run(['vowel_quality'],{'features':x})[0][0].argmax(-1)
  hyp=[meta['quality'][next(k for k,v in meta['quality'].items() if v==int(c))] for k,c in enumerate(q) if c!=0 and k not in det and g[k][0]!='\u0629']
  total_ref+=len(ref);total_edit+=ed(hyp,ref)
  if len(hyp)==len(ref):
   aligned+=len(ref);correct+=sum(a==b for a,b in zip(hyp,ref));exact+=hyp==ref
  n+=1
report={'input':'unvocalized Arabic (all orthographic marks removed)','split':'SHAMS holdout','words':n,'reference_vowels':total_ref,'VER':100*total_edit/total_ref,'equal_length_words_exact':exact,'equal_length_positions':aligned,'equal_length_accuracy':100*correct/aligned}
Path('build/neural-vowel-unvocalized-holdout.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
print(json.dumps(report,ensure_ascii=False,indent=2))
