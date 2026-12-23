# SPDX-License-Identifier: MPL-2.0
"""Word-level masked multitask CNN pilot; conditional on supplied Arabic marks."""
import argparse,json
from pathlib import Path
import numpy as np
import torch
from torch import nn
import torch.nn.functional as F
B=Path('build')
class Model(nn.Module):
    def __init__(self,nletters,nmarks):
        super().__init__()
        self.letter=nn.Embedding(nletters,64,padding_idx=0)
        self.mark=nn.Embedding(nmarks,16)
        self.proj=nn.Linear(81,128)
        self.blocks=nn.ModuleList(nn.Conv1d(128,128,3,padding=d,dilation=d) for d in (1,2,4,8))
        self.heads=nn.ModuleList(nn.Linear(128,n) for n in (6,2,5))
    def forward(self,x):
        mask=(x[:,:,0]!=0).unsqueeze(1)
        h=self.proj(torch.cat((self.letter(x[:,:,0]),self.mark(x[:,:,1]),x[:,:,2:3].float()),-1)).transpose(1,2)*mask
        for layer in self.blocks: h=(h+F.gelu(layer(h)))*mask
        return tuple(head(h.transpose(1,2)) for head in self.heads)
def main():
    p=argparse.ArgumentParser(); p.add_argument('--steps',type=int,default=500); p.add_argument('--weight',type=float,default=.5); a=p.parse_args()
    torch.manual_seed(42); rng=np.random.default_rng(42)
    d=np.load(B/'neural-tensors.npz'); meta=json.loads((B/'neural-tensors-meta.json').read_text(encoding='utf8'))
    off=d['offsets']; src=d['source']; split=d['split']; width=int(np.diff(off).max())
    keys=('letter','mark','shadda','quality','length','realization')
    arrays=[d[k] for k in keys]
    def batch(ids):
        pos=off[ids,None]+np.arange(width); valid=pos<off[ids+1,None]; pos=np.where(valid,pos,0)
        z=np.stack([np.where(valid,v[pos],0 if i<3 else -100) for i,v in enumerate(arrays)],-1)
        t=torch.from_numpy(z).long().cuda(); return t[:,:,:3],t[:,:,3:]
    pools=[np.flatnonzero((src==s)&(split==0)) for s in (0,1)]
    model=Model(len(meta['vocab']),len(meta['marks'])).cuda()
    opt=torch.optim.AdamW(model.parameters(),lr=.001)
    print('parameters',sum(p.numel() for p in model.parameters()),flush=True)
    for step in range(a.steps):
        n=round(256*a.weight); ids=np.concatenate((rng.choice(pools[0],n),rng.choice(pools[1],256-n)))
        x,y=batch(ids); outputs=model(x); loss=0
        for i,o in enumerate(outputs):
            target=y[:,:,i]; valid=target!=-100
            if valid.any(): loss=loss+F.cross_entropy(o[valid],target[valid])
        opt.zero_grad(); loss.backward(); opt.step()
        if step%100==0 or step==a.steps-1: print('step',step,'loss',float(loss.detach()),flush=True)
    model.eval(); report={}
    with torch.no_grad():
        for s in (0,1):
            ids=np.flatnonzero((src==s)&(split==1)); conf=[np.zeros((n,n),dtype=np.int64) for n in (6,2,5)]
            for start in range(0,len(ids),512):
                x,y=batch(ids[start:start+512])
                for i,o in enumerate(model(x)):
                    t=y[:,:,i]; valid=t!=-100; n=conf[i].shape[0]
                    conf[i]+=torch.bincount(t[valid]*n+o.argmax(-1)[valid],minlength=n*n).reshape(n,n).cpu().numpy()
            report[str(s)]={}
            for k,c in zip(keys[3:],conf):
                den=c.sum(0)+c.sum(1); f=np.divide(2*c.diagonal(),den,out=np.zeros(len(c)),where=den>0)
                report[str(s)][k]=dict(n=int(c.sum()),accuracy=float(c.trace()/c.sum()) if c.sum() else None,f1=f.tolist(),confusion=c.tolist())
    stem=B/('neural-pilot-'+str(a.weight))
    torch.save(model.state_dict(),stem.with_suffix('.pt') if False else Path(str(stem)+'.pt'))
    Path(str(stem)+'.json').write_text(json.dumps(report,indent=2),encoding='utf8')
    print(json.dumps(report),flush=True)
if __name__=='__main__': main()
