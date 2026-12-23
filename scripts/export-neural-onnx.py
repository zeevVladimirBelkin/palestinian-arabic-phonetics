# SPDX-License-Identifier: MPL-2.0
"""Export selected General Palestinian model to dynamic ONNX and verify parity."""
import json,runpy
from pathlib import Path
import numpy as np
import torch
import onnx, onnxruntime as ort
B=Path('build')
def main():
 meta=json.loads((B/'neural-tensors-meta.json').read_text(encoding='utf8'))
 Model=runpy.run_path('scripts/train-neural-pilot.py')['Model']
 ckpt=B/'neural-checkpoint-0.5-2000.pt'
 model=Model(len(meta['vocab']),len(meta['marks']))
 model.load_state_dict(torch.load(ckpt,map_location='cpu',weights_only=True)); model.eval()
 d=np.load(B/'neural-tensors.npz')
 offsets=d['offsets']; width=int(np.diff(offsets).max())
 ids=np.array([0,1,2,3],dtype=np.int64)
 pos=offsets[ids,None]+np.arange(width); valid=pos<offsets[ids+1,None]; pos=np.where(valid,pos,0)
 fields=[d[k] for k in ('letter','mark','shadda')]
 x=np.stack([np.where(valid,v[pos],0) for v in fields],-1).astype(np.int64)
 sample=torch.from_numpy(x)
 path=B/'general-palestinian-phonetics.onnx'
 torch.onnx.export(model,sample,path,opset_version=17,input_names=['features'],output_names=['vowel_quality','vowel_length','grapheme_realization'],dynamic_axes={'features':{0:'batch',1:'sequence'},'vowel_quality':{0:'batch',1:'sequence'},'vowel_length':{0:'batch',1:'sequence'},'grapheme_realization':{0:'batch',1:'sequence'}},dynamo=False)
 graph=onnx.load(path); onnx.checker.check_model(graph)
 sess=ort.InferenceSession(str(path),providers=['CPUExecutionProvider'])
 actual=sess.run(None,{'features':x})
 with torch.no_grad(): expected=[v.numpy() for v in model(sample)]
 errors=[float(np.max(np.abs(a-b))) for a,b in zip(actual,expected)]
 assert max(errors)<1e-4,errors
 report={'checkpoint':ckpt.name,'onnx':path.name,'bytes':path.stat().st_size,'opset':17,'dynamic_axes':['batch','sequence'],'parity_max_abs_error':errors,'input_shape':list(x.shape),'vocab_size':len(meta['vocab']),'mark_vocab_size':len(meta['marks']),'heads':{'vowel_quality':6,'vowel_length':2,'grapheme_realization':5}}
 (B/'general-palestinian-onnx.json').write_text(json.dumps(report,indent=2),encoding='utf8')
 print(json.dumps(report,indent=2))
if __name__=='__main__':main()
