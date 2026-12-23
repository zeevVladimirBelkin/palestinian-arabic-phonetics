# SPDX-License-Identifier: MPL-2.0
import json,unicodedata as u,runpy
from pathlib import Path
import numpy as np,onnxruntime as ort
A=runpy.run_path('scripts/evaluate-shams-aligned.py')
meta=json.loads(Path('build/neural-tensors-meta.json').read_text(encoding='utf8'))
extension=Path('../../web_extension').resolve()
rawi_dir=extension/'src/lex/tashkeel/rawi/vendor/rawi'
rawivocab=json.loads((rawi_dir/'vocab.json').read_text(encoding='utf8'))
rawi=ort.InferenceSession(str(rawi_dir/'rawi_ensemble.int8.onnx'),providers=['CPUExecutionProvider'])
neural=ort.InferenceSession('build/general-palestinian-phonetics.onnx',providers=['CPUExecutionProvider'])
inv={i:k for k,i in rawivocab['diac_to_idx'].items()}; M=A['M']
def bare(w):return ''.join(c for c in u.normalize('NFD',w) if u.category(c)!='Mn')
def rawi_words(words):
 bs=[bare(w) for w in words]; seq=' '.join(bs)
 ids=[rawivocab['char_to_idx'].get(c,rawivocab['char_to_idx']['<UNK>']) for c in seq]
 out=rawi.run(['gated_cls'],{'input':np.asarray(ids,dtype=np.int64)[None,:]})[0][0]
 cursor=0; result=[]
 for word in bs:
  chars=[]
  for ch in word:
   label=inv.get(int(out[cursor]),'')
   mark=''.join(c for c in label if ('\u064b'<=c<='\u0652') or c=='\u0670')
   chars.append(ch+mark);cursor+=1
  result.append(''.join(chars));cursor+=1
 return result
samples=[];oov=set();aligned=0;no_evidence=0
for line in open('build/shams-morphology.jsonl',encoding='utf8'):
 r=json.loads(line)
 if r['part']!='holdout':continue
 words=[f['word'] for f in r['forms']]; refs=r['translit'].split()
 candidates=rawi_words(words)
 for i,j,nn,al in A['pairs'](words,refs):
  word=words[i];candidate=candidates[i];g=A['gs'](candidate)
  if len(g)!=len(A['gs'](word)):continue
  aligned+=1;features=[];evidence=0
  for z in g:
   mark=next((M[c] for c in z[1:] if c in M),None)
   if mark and mark!='0':evidence+=1
   letter=z[0]
   if letter not in meta['vocab']:oov.add(letter)
   features.append([meta['vocab'].get(letter,1),meta['marks'].get(mark or '_',meta['marks']['_']),int('\u0651' in z)])
  if not evidence:no_evidence+=1;continue
  q,l,real=neural.run(None,{'features':np.asarray(features,dtype=np.int64)[None,:,:]})
  ref=[v for k,span,v,length,realization in al if v is not None]
  samples.append({'word':word,'candidate':candidate,'features':features,'expected':{'vowel_quality':q[0].argmax(-1).tolist(),'vowel_length':l[0].argmax(-1).tolist(),'grapheme_realization':real[0].argmax(-1).tolist()},'reference':ref})
samples=samples[:512]
fixture={'model':'general-palestinian-phonetics.onnx','split':'SHAMS holdout','candidateSource':'AynAyn Rawi INT8 worker model, evaluated on unvocalized SHAMS words','alignedWords':aligned,'samplesWithVowelEvidence':len(samples),'noVowelEvidence':no_evidence,'oovLetters':sorted(oov),'maxSequenceLength':max(len(x['features']) for x in samples),'samples':samples}
out=Path('build/wasm-probe/public/assets/rawi-fixture.json')
out.write_text(json.dumps(fixture,ensure_ascii=False),encoding='utf8')
print(json.dumps({k:v for k,v in fixture.items() if k!='samples'},ensure_ascii=False,indent=2))
