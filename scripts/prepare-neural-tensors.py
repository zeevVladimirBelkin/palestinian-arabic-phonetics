# SPDX-License-Identifier: MPL-2.0
"""Pack schema 2 into flat arrays with masked targets and family splits."""
import json, hashlib, unicodedata as u
from pathlib import Path
from array import array
import numpy as np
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
    for line in (B/'morphology-sidecar.jsonl').open(encoding='utf8'):
        r=json.loads(line); m=r['morphology']; aa=m['analyses'] or []; a=aa[0] if len(aa)==1 else {}
        k='w:'+bare(r['form']); find(k)
        if a.get('root'): union(k,'r:'+bare(a['root']))
        for l in m['lemmas'] or []:
            if isinstance(l,str) and l: union(k,'l:'+bare(l))
    vocab={'<pad>':0,'<unk>':1}
    marks={}; quality={'none':0,**{v:i+1 for i,v in enumerate('aeiou')}}
    length={'short':0,'long':1}
    realization={v:i for i,v in enumerate(['consonant','silent','vowel','vowel_component','consonant_vowel'])}
    fields={k:array('i') for k in ('letter','mark','shadda','quality','length','realization')}
    offsets=array('q',[0]); source=array('b'); split=array('b')
    for line in (B/'training-unified-v2.jsonl').open(encoding='utf8'):
        r=json.loads(line); g=r['graphemes']
        assert r['schema']==2 and g
        source.append(('levanti','maknuune').index(r['source']))
        split.append(int(int(hashlib.sha256(find('w:'+bare(r['form'])).encode()).hexdigest(),16)%5==0))
        for x in g:
            fields['letter'].append(vocab.setdefault(x['letter'],len(vocab)))
            fields['mark'].append(marks.setdefault(x['orthographic_mark'],len(marks)))
            fields['shadda'].append(int(x['shadda']))
            fields['quality'].append(quality[x['phonetic_vowel'] or 'none'] if x['vowel_quality_supervised'] else -100)
            fields['length'].append(length[x['vowel_length']] if x['vowel_length_supervised'] else -100)
            fields['realization'].append(realization[x['realization']] if x['realization_supervised'] else -100)
        offsets.append(len(fields['letter']))
    data={k:np.asarray(v,dtype=np.int32) for k,v in fields.items()}
    data.update(offsets=np.asarray(offsets),source=np.asarray(source),split=np.asarray(split))
    assert all(len(data[k])==offsets[-1] for k in fields)
    assert len(source)==len(split)==len(offsets)-1
    meta=dict(vocab=vocab,marks=marks,quality=quality,length=length,realization=realization,ignore=-100,scope='word-level; MSA candidate family split; no SHAMS')
    report=dict(words=len(source),graphemes=offsets[-1],max_word_length=int(np.diff(data['offsets']).max()),counts={str(s):{str(p):int(((data['source']==s)&(data['split']==p)).sum()) for p in (0,1)} for s in (0,1)},supervised={k:int((data[k]!=-100).sum()) for k in ('quality','length','realization')})
    np.savez(B/'neural-tensors.npz',**data)
    (B/'neural-tensors-meta.json').write_text(json.dumps(meta,indent=2),encoding='utf8')
    (B/'neural-tensors-summary.json').write_text(json.dumps(report,indent=2),encoding='utf8')
    print(json.dumps(report,indent=2))
if __name__=='__main__': main()
