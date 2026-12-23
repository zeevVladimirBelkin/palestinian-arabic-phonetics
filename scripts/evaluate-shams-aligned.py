# SPDX-License-Identifier: MPL-2.0
"""Conservative SHAMS alignment: unique exact consonant anchors, vowel labels independent of marks."""
import json, unicodedata as u, runpy
from functools import lru_cache
from pathlib import Path
from collections import Counter
import torch
import numpy as np
B=Path('build')
A=runpy.run_path('scripts/align-maknuune.py')
gs=A['graphemes']
C=dict(zip('\u0628\u062a\u062b\u062c\u062d\u062e\u062f\u0630\u0631\u0632\u0633\u0634\u0635\u0636\u0637\u0638\u0639\u063a\u0641\u0642\u0643\u0644\u0645\u0646\u0647\u0648\u064a','b t \u1e6f \u01e7 \u1e25 \u1e2b d \u1e0f r z s \u0161 \u1e63 \u1e0d \u1e6d \u1e93 \u02bf \u0121 f q k l m n h w y'.split()))
for c in '\u0623\u0625\u0624\u0626\u0621': C[c]='\u02be'
V='aeiou\u0101\u0113\u012b\u014d\u016b'
Q=dict(zip(V,'aeiouaeiou'))
M=dict(zip('\u064e\u0650\u064f\u0652\u064b\u064d\u064c',('a','i','u','0','an','in','un')))
def phones(s): return ''.join(c for c in u.normalize('NFC',s.lower()) if c in V or c in set(C.values()) or c in 'jg')
def align(word,ref):
    g=gs(word); p=phones(ref)
    bare=''.join(z[0] for z in g)
    article=set()
    for start in range(min(3,len(g)-2)):
        if all(c in '\u0648\u0641\u0628\u0643' for c in bare[:start]) and bare[start:start+2]=='\u0627\u0644':
            article.add(start)
    sun=set('\u062a\u062b\u062f\u0630\u0631\u0632\u0633\u0634\u0635\u0636\u0637\u0638\u0644\u0646')
    @lru_cache(None)
    def walk(i,j):
        if i==len(g): return [()] if j==len(p) else []
        b=g[i][0]; opts=[]
        cs=[C[b]] if b in C else []
        if b=='\u062c': cs+=['j','g']
        if b=='\u0642': cs+=['\u02be','g']
        if b=='\u062b': cs+=['t','s']
        if b=='\u0630': cs+=['d','z']
        if b=='\u0638': cs+=['\u1e0d','z']
        if b=='\u0629': cs=['','h','t']
        if b in '\u0627\u0622\u0623\u0625': cs+=['','\u02be']
        if b=='\u0647' and i==len(g)-1: cs+=['']
        if i in article and i>0: opts.append((1,j,None,None,1))
        if i-1 in article and i+1<len(g) and bare[i+1] in sun:
            opts.append((1,j,None,None,1))
        for c in set(cs):
            prefix=c* (2 if '\u0651' in g[i] else 1)
            if i-2 in article and bare[i] in sun and j>=1 and p[j-1] in V and c and p.startswith(c+c,j):
                prefix=c+c
            if not p.startswith(prefix,j): continue
            k=j+len(prefix)
            if prefix or b=='\u0629' or (b=='\u0647' and i==len(g)-1):
                opts.append((1,k,None,None,0 if prefix else 1))
            if k<len(p) and p[k] in V:
                v=p[k]; long= int(V.index(v)>=5)
                if not long: opts.append((1,k+1,Q[v],0,0 if prefix else 2))
                if long and i+1<len(g) and g[i+1][0] in '\u0627\u0649\u0648\u064a' and len(g[i+1])==1:
                    opts.append((2,k+1,Q[v],1,0 if prefix else 2))
                if long and b=='\u0622': opts.append((1,k+1,Q[v],1,4))
                if not long and v=='o' and i+1<len(g) and g[i+1]=='\u0648': opts.append((2,k+1,'o',0,0 if prefix else 2))
        out=set()
        for n,k,v,l,real in opts:
            for tail in walk(i+n,k):
                out.add(((i,n,v,l,real),)+tail)
                if len(out)>1:return list(out)
        return list(out)
    return walk(0,0)
def pairs(words,refs):
    # Unique maximum coverage monotonic matching, with up to two Latin tokens per Arabic word.
    @lru_cache(None)
    def walk(i,j):
        if i==len(words) or j==len(refs):return (0,())
        candidates=[walk(i+1,j),walk(i,j+1)]
        for n in (1,2):
            if j+n>len(refs):continue
            a=align(words[i],''.join(refs[j:j+n]))
            if len(a)==1:
                score,tail=walk(i+1,j+n)
                candidates.append((score+len(gs(words[i])),((i,j,n,a[0]),)+tail))
        best=max(x[0] for x in candidates)
        paths=[set(x[1]) for x in candidates if x[0]==best]
        return best,tuple(sorted(set.intersection(*paths)))
    return walk(0,0)[1]
def main():
    meta=json.loads((B/'neural-tensors-meta.json').read_text())
    Model=runpy.run_path('scripts/train-neural-pilot.py')['Model']
    article_indices=runpy.run_path('scripts/upgrade-training-schema.py')['article_indices']
    rows=[]; counts=Counter()
    for line in (B/'shams-morphology.jsonl').open(encoding='utf8'):
        r=json.loads(line)
        if r['part']!='dev':continue
        words=[f['word'] for f in r['forms']]; refs=r['translit'].split()
        counts['words']+=len(words)
        for i,j,n,a in pairs(words,refs):
            g=gs(words[i]); counts['aligned']+=1
            x=[[meta['vocab'].get(z[0],1),meta['marks'][next((M[c] for c in z[1:] if c in M),'_')],int('\u0651' in z)] for z in g]
            deterministic=article_indices(''.join(z[0] for z in g))
            targets=[]
            for k,span,v,l,real in a:
                if k in deterministic or g[k][0]=='\u0629': continue
                targets.append((k,meta['quality'][v or 'none'],l,None if g[k][0]=='\u0629' else real))
                if span==2 and k+1 not in deterministic and g[k+1][0]!='\u0629':
                    targets.append((k+1,0,None,3 if l==1 else 1))
            if targets: rows.append((x,targets))
    print(dict(counts), 'vowel positions',sum(len(t) for _,t in rows),flush=True)
    report={}
    for path in sorted(B.glob('neural-checkpoint-0.5-*.pt')):
        model=Model(len(meta['vocab']),len(meta['marks'])).cuda().eval()
        model.load_state_dict(torch.load(path,weights_only=True))
        c=np.zeros((6,6),dtype=int); lc=np.zeros((2,2),dtype=int); rc=np.zeros((5,5),dtype=int)
        with torch.no_grad():
            for x,t in rows:
                q,l,r= model(torch.tensor([x],device='cuda'))
                for k,v,length,real in t:
                    c[v,int(q[0,k].argmax())]+=1
                    if length is not None: lc[length,int(l[0,k].argmax())]+=1
                    if real is not None: rc[real,int(r[0,k].argmax())]+=1
        den=c.sum(0)+c.sum(1); f=np.divide(2*c.diagonal(),den,out=np.zeros(6),where=den>0)
        report[path.stem]={'accuracy':float(c.trace()/c.sum()),'macro_f1':float(f[1:].mean()),'f1':f.tolist(),'confusion':c.tolist(),'length_accuracy':float(lc.trace()/lc.sum()),'length_confusion':lc.tolist(),'realization_accuracy':float(rc.trace()/rc.sum()),'realization_confusion':rc.tolist(),'silent_f1':float(2*rc[1,1]/max(1,rc[1,:].sum()+rc[:,1].sum()))}
        print(path.stem,report[path.stem],flush=True)
    (B/'shams-aligned-checkpoints-v2.json').write_text(json.dumps({'coverage':dict(counts),'models':report},indent=2))
if __name__=='__main__':main()
