# SPDX-License-Identifier: MPL-2.0
import json,runpy
from pathlib import Path
import numpy as np,onnxruntime as ort
A=runpy.run_path('scripts/evaluate-shams-aligned.py')
article=runpy.run_path('scripts/upgrade-training-schema.py')['article_indices']
B=Path('build'); meta=json.loads((B/'neural-tensors-meta.json').read_text(encoding='utf8'))
sess=ort.InferenceSession(str(B/'general-palestinian-phonetics.onnx'),providers=['CPUExecutionProvider'])
classes='aeiou'
def ed(a,b):
 p=list(range(len(b)+1))
 for i,x in enumerate(a,1):
  q=[i]
  for j,y in enumerate(b,1):q.append(min(q[-1]+1,p[j]+1,p[j-1]+(x!=y)))
  p=q
 return p[-1]
rows=[]; total_ref=total_edit=matched=correct=exact=0
for line in open(B/'shams-morphology.jsonl',encoding='utf8'):
 r=json.loads(line)
 if r['part']!='holdout':continue
 words=[f['word'] for f in r['forms']]; refs=r['translit'].split()
 for i,j,n,al in A['pairs'](words,refs):
  w=words[i]; g=A['gs'](w); det=article(''.join(z[0] for z in g))
  ref=[v for k,span,v,l,real in al if v is not None and k not in det and g[k][0]!='\u0629']
  if not ref:continue
  x=np.array([[meta['vocab'].get(z[0],1),meta['marks'][next((A['M'][c] for c in z[1:] if c in A['M']),'_')],int('\u0651' in z)] for z in g],dtype=np.int64)[None,:,:]
  pred=sess.run(['vowel_quality'],{'features':x})[0][0].argmax(-1)
  hyp=[classes[c-1] for k,c in enumerate(pred) if c and k not in det and g[k][0]!='\u0629']
  total_ref+=len(ref);total_edit+=ed(hyp,ref)
  if len(hyp)==len(ref):
   matched+=len(ref);correct+=sum(a==b for a,b in zip(hyp,ref))
   exact+=hyp==ref
  rows.append((w,ref,hyp))
report={'words':len(rows),'reference_vowels':total_ref,'VER':100*total_edit/total_ref,'equal_length_words':exact,'equal_length_positions':matched,'equal_length_accuracy':100*correct/matched}
(B/'neural-vowel-holdout.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
print(json.dumps(report,ensure_ascii=False,indent=2))
