# SPDX-License-Identifier: MPL-2.0
"""Paired word bootstrap for Rawi versus Rawi-plus-phonetic-classifier SHAMS VER."""
import json
from pathlib import Path
import numpy as np
def edit(a,b):
 p=list(range(len(b)+1))
 for x in a:
  q=[p[0]+1]
  for j,y in enumerate(b,1):q.append(min(q[-1]+1,p[j]+1,p[j-1]+(x!=y)))
  p=q
 return p[-1]
def main():
 for split in ('dev','holdout'):
  sample_file = 'build/neural-after-rawi-dev-samples.jsonl' if split == 'dev' else 'build/neural-after-rawi-samples.jsonl'
  rows=[json.loads(x) for x in open(sample_file,encoding='utf8')]
  raw=np.asarray([edit(r['rawi'],r['reference']) for r in rows],dtype=np.int32)
  neu=np.asarray([edit(r['neural'],r['reference']) for r in rows],dtype=np.int32)
  den=np.asarray([len(r['reference']) for r in rows],dtype=np.int32)
  wins=int(np.sum(neu<raw));losses=int(np.sum(neu>raw));ties=int(np.sum(neu==raw))
  rng=np.random.default_rng(42); n=len(rows); reps=20000
  samples=rng.integers(0,n,size=(reps,n))
  raw_rate=raw[samples].sum(1)/den[samples].sum(1)
  neu_rate=neu[samples].sum(1)/den[samples].sum(1)
  improvement=(raw_rate-neu_rate)*100
  report={'split':split,'words':n,'reference_vowels':int(den.sum()),'rawi_VER':float(raw.sum()/den.sum()*100),'neural_VER':float(neu.sum()/den.sum()*100),'improvement_pp':float((raw.sum()-neu.sum())/den.sum()*100),'paired_word_outcomes':{'neural_better':wins,'rawi_better':losses,'tie':ties},'bootstrap_95_ci_pp':[float(x) for x in np.quantile(improvement,[.025,.975])],'bootstrap_probability_improvement_gt_zero':float(np.mean(improvement>0)),'replicates':reps}
  Path(f'build/neural-after-rawi-{split}-bootstrap.json').write_text(json.dumps(report,indent=2),encoding='utf8')
  print(json.dumps(report,indent=2))
if __name__=='__main__':main()
