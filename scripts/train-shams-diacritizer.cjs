// SPDX-License-Identifier: MPL-2.0
'use strict';
const fs = require('node:fs');
const { analyzePalestinianWord, normalizePalestinianForm } = require('./palestinian-morphology.cjs');
const rows = fs.readFileSync('build/shams-morphology.jsonl', 'utf8').trim().split(/\r?\n/u).filter(Boolean).map(JSON.parse).filter(r => r.part === 'dev');
const MARKS = new Set(Array.from('\u064B\u064C\u064D\u064E\u064F\u0650\u0651\u0652\u0670'));
const VOWEL = new Map([['\u064B','tanwin-fath'],['\u064C','tanwin-damm'],['\u064D','tanwin-kasr'],['\u064E','fatha'],['\u064F','damma'],['\u0650','kasra'],['\u0652','sukun'],['\u0670','dagger-alif']]);
const strip = s => Array.from(s.normalize('NFC')).filter(c=>!MARKS.has(c)&&c!=='\u0640').join('');
const samples=[];
function bucket(n){return n<=3?'short':n<=6?'medium':'long';}
for(const row of rows)for(const form of row.forms){
  const chars=Array.from(form.word.normalize('NFC'));const graphemes=[];
  for(const c of chars){if(MARKS.has(c)){if(graphemes.length)graphemes[graphemes.length-1].marks.push(c);}else if(c!=='\u0640'&&/\p{Script=Arabic}/u.test(c))graphemes.push({letter:c,marks:[]});}
  const bare=graphemes.map(g=>g.letter).join('');
  if(!bare)continue;
  const lexical=analyzePalestinianWord(bare).candidates?.[0]||{};
  const f=lexical.features||{};
  const suffixSurface=f.morphemes?.filter(m=>m.type==='possessive-pronoun').map(m=>m.surface)||[];
  const suffixChars=new Set(suffixSurface.flatMap(s=>Array.from(s)));
  for(let i=0;i<graphemes.length;i++){
    const g=graphemes[i],marks=g.marks;
    const vowel=marks.map(m=>VOWEL.get(m)).find(Boolean)||'none';
    const shadda=marks.includes('\u0651')?'yes':'no';
    const features={
      letter:g.letter,left:graphemes[i-1]?.letter||'#',right:graphemes[i+1]?.letter||'#',
      left2:graphemes[i-2]?.letter||'##',right2:graphemes[i+2]?.letter||'##',
      position:i===0?'initial':i===graphemes.length-1?'final':'medial',
      wordLength:bucket(graphemes.length),lexPos:lexical.pos||'unknown',
      root:f.root||'unknown',derivation:f.derivation||'none',
      morphemeSlot:suffixChars.has(g.letter)&&i>=graphemes.length-2?'possessive-suffix':f.inflectsForGender&&i===graphemes.length-1?'feminine-ending':'stem',
      person:f.possessor?.person||f.person||'none',number:f.possessor?.number||f.number||'none',
      gender:f.possessor?.gender||f.gender||'none',modality:f.modality||'none'
    };
    samples.push({word:normalizePalestinianForm(bare),letter:g.letter,vowel,shadda,features});
  }
}
function hash(s){let h=2166136261;for(const c of s){h^=c.codePointAt(0);h=Math.imul(h,16777619);}return h>>>0;}
for(const x of samples)x.split=hash(x.word)%5===0?'test':'train';
const train=samples.filter(x=>x.split==='train'),test=samples.filter(x=>x.split==='test');
function trainNB(data,label,fields){
  const classes=new Map(),vocab=Object.fromEntries(fields.map(f=>[f,new Set()]));
  for(const x of data){if(!classes.has(x[label]))classes.set(x[label],{n:0,features:Object.fromEntries(fields.map(f=>[f,new Map()]))});const c=classes.get(x[label]);c.n++;for(const f of fields){const v=String(x.features[f]);vocab[f].add(v);const m=c.features[f];m.set(v,(m.get(v)||0)+1);}}
  return {classes:Object.fromEntries([...classes].map(([k,v])=>[k,{n:v.n,features:Object.fromEntries(fields.map(f=>[f,Object.fromEntries(v.features[f])]))}])),vocab:Object.fromEntries(fields.map(f=>[f,[...vocab[f]]])),fields,total:data.length};
}
function predict(model,features){
  let best=null,bestScore=-Infinity;
  for(const [label,c] of Object.entries(model.classes)){let score=Math.log((c.n+1)/(model.total+Object.keys(model.classes).length));for(const f of model.fields){const value=String(features[f]);score+=Math.log(((c.features[f][value]||0)+1)/(c.n+model.vocab[f].length+1));}if(score>bestScore){bestScore=score;best=label;}}
  return best;
}
function metrics(model,data,label){
  let correct=0,baseline=0;const counts=new Map(),tp=new Map(),fp=new Map(),fn=new Map();
  const global=new Map(),byLetter=new Map();
  for(const x of train){const y=x[label];global.set(y,(global.get(y)||0)+1);if(!byLetter.has(x.letter))byLetter.set(x.letter,new Map());const m=byLetter.get(x.letter);m.set(y,(m.get(y)||0)+1);}
  for(const x of data){const y=x[label],p=predict(model,x.features);if(p===y)correct++;const b=[...(byLetter.get(x.letter)||global)].sort((a,b)=>b[1]-a[1])[0]?.[0]||'none';if(b===y)baseline++;counts.set(y,(counts.get(y)||0)+1);if(p===y)tp.set(y,(tp.get(y)||0)+1);else{fp.set(p,(fp.get(p)||0)+1);fn.set(y,(fn.get(y)||0)+1);}}
  const labels=[...counts.keys()];const macro=labels.reduce((s,k)=>{const a=tp.get(k)||0,pr=a/Math.max(1,a+(fp.get(k)||0)),re=a/Math.max(1,a+(fn.get(k)||0));return s+(pr+re?2*pr*re/(pr+re):0);},0)/Math.max(1,labels.length);
  const positive=label==='shadda'?['yes']:labels.filter(x=>x!=='none');let t=0,f=0,n=0;for(const k of positive){t+=tp.get(k)||0;f+=fp.get(k)||0;n+=fn.get(k)||0;}const precision=t/Math.max(1,t+f),recall=t/Math.max(1,t+n);
  return {n:data.length,accuracy:+(correct/Math.max(1,data.length)).toFixed(4),perLetterMajorityBaseline:+(baseline/Math.max(1,data.length)).toFixed(4),macroF1:+macro.toFixed(4),positivePrecision:+precision.toFixed(4),positiveRecall:+recall.toFixed(4),positiveF1:+(2*precision*recall/Math.max(0.0001,precision+recall)).toFixed(4),classCounts:Object.fromEntries(counts)};
}
const contextFields=['letter','left','right','left2','right2','position','wordLength'];
const morphFields=['letter','lexPos','root','derivation','morphemeSlot','person','number','gender','modality'];
const fullFields=[...new Set([...contextFields,...morphFields])];
const results={};
for(const label of ['vowel','shadda']){
  // Tanwin is not a productive target for ordinary Palestinian dialect speech.
  // Exclude those rare SHAMS positions from vowel training/evaluation, while
  // retaining them for the independent shadda task.
  const labelTrain=label==='vowel'?train.filter(x=>!x.vowel.startsWith('tanwin-')):train;
  const labelTest=label==='vowel'?test.filter(x=>!x.vowel.startsWith('tanwin-')):test;
  const base=trainNB(labelTrain,label,['letter']);
  const context=trainNB(labelTrain,label,contextFields);
  const morph=trainNB(labelTrain,label,morphFields);
  const full=trainNB(labelTrain,label,fullFields);
  results[label]={baseline:metrics(base,labelTest,label),phoneticContext:metrics(context,labelTest,label),morphologyOnly:metrics(morph,labelTest,label),contextAndMorphology:metrics(full,labelTest,label),excludedTanwin:label==='vowel'?train.length+test.length-labelTrain.length-labelTest.length:0};
  if(label==='vowel'){results.vowelModel=context;results.vowelFullModel=full;}
  if(label==='shadda'){results.shaddaModel=context;results.shaddaFullModel=full;}
}
const report={
  scope:'Direct character-level prediction of SHAMS transcript diacritics from unvocalized Arabic spelling. Split by normalized word type (80/20); labels are corpus transcriptions, not independently verified acoustic ground truth. Models are experimental and not integrated.',
  tokens:rows.reduce((s,r)=>s+r.forms.length,0),letterSamples:samples.length,trainSamples:train.length,testSamples:test.length,
  vowelTrainingSamples:train.filter(x=>!x.vowel.startsWith('tanwin-')).length,
  vowelTestSamples:test.filter(x=>!x.vowel.startsWith('tanwin-')).length,
  uniqueWordsTrain:new Set(train.map(x=>x.word)).size,uniqueWordsTest:new Set(test.map(x=>x.word)).size,
  observedVowelMarksAll:Object.fromEntries([...new Set(samples.map(x=>x.vowel))].map(k=>[k,samples.filter(x=>x.vowel===k).length])),
  vowelTrainingClassesAll:Object.fromEntries([...new Set(samples.filter(x=>!x.vowel.startsWith('tanwin-')).map(x=>x.vowel))].map(k=>[k,samples.filter(x=>x.vowel===k).length])),
  excludedTanwinPositions:samples.filter(x=>x.vowel.startsWith('tanwin-')).length,shaddaClassesAll:Object.fromEntries([...new Set(samples.map(x=>x.shadda))].map(k=>[k,samples.filter(x=>x.shadda===k).length])),vowelMarkClassesTest:results.vowel.baseline.classCounts,shaddaClassesTest:results.shadda.baseline.classCounts,
  evaluation:{vowel:results.vowel,shadda:results.shadda}
};
fs.writeFileSync('build/shams-direct-diacritizer-evaluation.json',JSON.stringify(report,null,2));
fs.writeFileSync('build/shams-direct-diacritizer-model.json',JSON.stringify({
  description:'Experimental Naive Bayes character-level model trained on SHAMS development transcription marks. The context-only model is selected because morphology features did not improve held-out word-type accuracy.',
  split:'80/20 by normalized Arabic word type; SHAMS dev only. Tanwin-marked positions are excluded from vowel prediction, not treated as Palestinian output classes.',
  allTrainingSamples:train.length,allTestSamples:test.length,
  vowelTrainingSamples:train.filter(x=>!x.vowel.startsWith('tanwin-')).length,
  vowelTestSamples:test.filter(x=>!x.vowel.startsWith('tanwin-')).length,
  excludedTanwinPositions:samples.filter(x=>x.vowel.startsWith('tanwin-')).length,
  vowelMarkModel:results.vowelModel,shaddaModel:results.shaddaModel,
  morphologyAblation:{vowelMarkModel:results.vowelFullModel,shaddaModel:results.shaddaFullModel}
},null,2));
console.log(JSON.stringify({...report,evaluation:{vowel:Object.fromEntries(Object.entries(results.vowel).filter(([k])=>k!=='vowelModel')),shadda:Object.fromEntries(Object.entries(results.shadda).filter(([k])=>k!=='shaddaModel'))}},null,2));

