# SPDX-License-Identifier: MPL-2.0
"""Checkpoint comparison on a family subset of training data and SHAMS dev proxy."""
import argparse,runpy,json,hashlib,unicodedata as u
from pathlib import Path
import numpy as np
import torch
import torch.nn.functional as F
Model=runpy.run_path('scripts/train-neural-pilot.py')['Model']
B=Path('build')
def bare(w): return ''.join(c for c in u.normalize('NFC',w) if not u.category(c).startswith('M'))
parent={}
def find(x):
    parent.setdefault(x,x)
    while parent[x]!=x:
        parent[x]=parent[parent[x]]; x=parent[x]
    return x
def union(a,b):
    a,b=find(a),find(b)
    if a!=b: parent[max(a,b)]=min(a,b)
def main():
    parser=argparse.ArgumentParser(); parser.add_argument('--weight',type=float,required=True); args=parser.parse_args(); assert 0<=args.weight<=1
    tag=f'{args.weight:g}'
    for line in (B/'morphology-sidecar.jsonl').open(encoding='utf8'):
        r=json.loads(line); m=r['morphology']; aa=m['analyses'] or []; a=aa[0] if len(aa)==1 else {}; k='w:'+bare(r['form']); find(k)
        if a.get('root'): union(k,'r:'+bare(a['root']))
        for l in m['lemmas'] or []:
            if isinstance(l,str) and l: union(k,'l:'+bare(l))
    d=np.load(B/'neural-tensors.npz'); meta=json.loads((B/'neural-tensors-meta.json').read_text(encoding='utf8'))
    off=d['offsets']; src=d['source']; split=d['split']; width=int(np.diff(off).max())
    val=np.zeros(len(src),dtype=bool)
    for i,line in enumerate((B/'training-unified-v2.jsonl').open(encoding='utf8')):
        r=json.loads(line); family=find('w:'+bare(r['form']))
        val[i]=split[i]==0 and int(hashlib.sha256(('validation:'+family).encode()).hexdigest(),16)%10==0
    keys=('letter','mark','shadda','quality','length','realization'); arrays=[d[k] for k in keys]
    def batch(ids):
        pos=off[ids,None]+np.arange(width); valid=pos<off[ids+1,None]; pos=np.where(valid,pos,0)
        z=np.stack([np.where(valid,v[pos],0 if i<3 else -100) for i,v in enumerate(arrays)],-1)
        t=torch.from_numpy(z).long().cuda(); return t[:,:,:3],t[:,:,3:]
    pools=[np.flatnonzero((src==s)&(split==0)&~val) for s in (0,1)]
    validation=[np.flatnonzero((src==s)&val) for s in (0,1)]
    print('train/validation',[(len(p),len(v)) for p,v in zip(pools,validation)],flush=True)
    marks=dict(zip('\u064e\u0650\u064f\u0652\u064b\u064d\u064c',('a','i','u','0','an','in','un')))
    rows=[]
    for line in (B/'shams-morphology.jsonl').open(encoding='utf8'):
        r=json.loads(line)
        if r['part']!='dev':continue
        ls=r['translit'].split()
        if len(ls)!=len(r['forms']):continue
        for f,l in zip(r['forms'],ls):
            g=[]
            for c in u.normalize('NFC',f['word']):
                if u.category(c).startswith('M'):
                    if g and c in marks:g[-1][1]=marks[c]
                    if g and c=='\u0651':g[-1][2]=1
                else:g.append([c,'_',0])
            ref=''.join(c for c in l.lower().translate(str.maketrans('\u0101\u0113\u012b\u014d\u016b','aeiou')) if c in 'aeiou')
            ix=[i for i,x in enumerate(g) if x[1] in ('a','i','u')]
            if not ix or len(ix)!=len(ref):continue
            x=[[meta['vocab'].get(c,1),meta['marks'][m],sh] for c,m,sh in g]
            rows.append((x,ix,[meta['quality'][v] for v in ref]))
    def metrics(c):
        den=c.sum(0)+c.sum(1); f=np.divide(2*c.diagonal(),den,out=np.zeros(len(c)),where=den>0)
        return dict(n=int(c.sum()),accuracy=float(c.trace()/c.sum()) if c.sum() else None,f1=f.tolist(),confusion=c.tolist())
    def evaluate(model):
        model.eval(); report={}
        with torch.no_grad():
            for s,ids in enumerate(validation):
                conf=[np.zeros((n,n),dtype=np.int64) for n in (6,2,5)]
                for start in range(0,len(ids),512):
                    x,y=batch(ids[start:start+512])
                    for i,o in enumerate(model(x)):
                        t=y[:,:,i]; valid=t!=-100; n=conf[i].shape[0]
                        conf[i]+=torch.bincount(t[valid]*n+o.argmax(-1)[valid],minlength=n*n).reshape(n,n).cpu().numpy()
                report[str(s)]={k:metrics(c) for k,c in zip(keys[3:],conf)}
            c=np.zeros((6,6),dtype=np.int64); exact=0
            for x,ix,ref in rows:
                pred=model(torch.tensor([x],device='cuda'))[0][0,ix].argmax(-1).tolist()
                exact+=pred==ref
                for a,b in zip(ref,pred):c[a,b]+=1
            report['shams_dev']=metrics(c); report['shams_dev']['word_accuracy']=exact/len(rows); report['shams_dev']['macro_f1']=sum(report['shams_dev']['f1'][1:])/5
        model.train(); return report
    torch.manual_seed(42); rng=np.random.default_rng(42)
    model=Model(len(meta['vocab']),len(meta['marks'])).cuda(); opt=torch.optim.AdamW(model.parameters(),lr=.001)
    report={}
    for step in range(1,5001):
        ids=np.concatenate([rng.choice(p,n) for p,n in zip(pools,(round(256*args.weight),256-round(256*args.weight)))]); x,y=batch(ids); loss=0
        for i,o in enumerate(model(x)):
            t=y[:,:,i]; valid=t!=-100
            if valid.any():loss=loss+F.cross_entropy(o[valid],t[valid])
        opt.zero_grad(); loss.backward(); opt.step()
        if step in (500,1000,2000,5000):
            torch.save(model.state_dict(),B/f'neural-checkpoint-{tag}-{step}.pt')
            report[str(step)]=evaluate(model)
            (B/f'neural-checkpoints-{tag}.json').write_text(json.dumps(report,indent=2),encoding='utf8')
            print(step,report[str(step)]['shams_dev'],flush=True)
if __name__=='__main__':main()
