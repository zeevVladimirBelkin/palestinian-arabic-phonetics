// SPDX-License-Identifier: MPL-2.0
'use strict';
const fs = require('node:fs');
const { analyzePalestinianWord, normalizePalestinianForm } = require('./palestinian-morphology.cjs');
const pairs = JSON.parse(fs.readFileSync('../levanti/shams-urban-dev-alignment.json', 'utf8')).pairs;
const V = new Set(Array.from('aeiouāēīōūə'));
const isVowel = c => V.has(c);
function align(source, target) {
  const a = Array.from(source.normalize('NFC').toLowerCase());
  const b = Array.from(target.normalize('NFC').toLowerCase());
  const d = Array.from({ length: a.length + 1 }, () => new Float64Array(b.length + 1));
  const back = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1));
  for (let i=1;i<=a.length;i++){d[i][0]=i;back[i][0]='del';}
  for (let j=1;j<=b.length;j++){d[0][j]=j;back[0][j]='ins';}
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
    const sub = a[i-1]===b[j-1]?0:(isVowel(a[i-1])&&isVowel(b[j-1])?0.85:1.6);
    const options=[[d[i-1][j-1]+sub,'sub'],[d[i-1][j]+1,'del'],[d[i][j-1]+1,'ins']].sort((x,y)=>x[0]-y[0]);
    d[i][j]=options[0][0];back[i][j]=options[0][1];
  }
  const out=[];let i=a.length,j=b.length;
  while(i||j){const op=back[i][j];if(op==='sub'){out.push([i-1,j-1]);i--;j--;}else if(op==='del'){out.push([i-1,-1]);i--;}else{out.push([-1,j-1]);j--;}}
  return out.reverse();
}
function bucket(value) { return value < 0.25 ? 'initial-quarter' : value > 0.75 ? 'final-quarter' : 'middle-half'; }
function makeFeatures(pair, sourceChars, index, vowelIndex, vowelCount, lex) {
  const consonants = sourceChars.map((c,j)=>!isVowel(c)&&c!=='ʾ'&&c!=="'"?{c,j}:null).filter(Boolean);
  const left = [...consonants].reverse().find(x=>x.j<index)?.c || '#';
  const right = consonants.find(x=>x.j>index)?.c || '#';
  const m = lex.candidates?.[0] || {};
  const f = m.features || {};
  const fraction = sourceChars.length <= 1 ? 0 : index/(sourceChars.length-1);
  return {
    sourceVowel: sourceChars[index], leftConsonant: left, rightConsonant: right,
    vowelOrdinal: vowelIndex===0?'first':vowelIndex===vowelCount-1?'last':'middle',
    vowelPosition: bucket(fraction),
    wordLength: String(Array.from(pair.ar).filter(c=>/\p{L}/u.test(c)).length),
    lexPos: lex.status==='lexical' ? m.pos : 'unknown',
    root: f.root || 'unknown', derivation: f.derivation || 'none',
    suffixType: f.possessor?'possessive':f.inflectsForGender?'gender-inflected':'stem',
    person: f.possessor?.person || f.person || 'none',
    number: f.possessor?.number || f.number || 'none',
    gender: f.possessor?.gender || f.gender || 'none',
    modality: f.modality || 'none'
  };
}
const examples=[];
for(const pair of pairs){
  const source=Array.from(pair.hyp.normalize('NFC').toLowerCase());
  const target=Array.from(pair.ref.normalize('NFC').toLowerCase());
  const aligned=align(pair.hyp,pair.ref);
  const vowelSlots=aligned.filter(([i,j])=>i>=0&&j>=0&&isVowel(source[i])&&isVowel(target[j]));
  const lex=analyzePalestinianWord(pair.ar);
  let ordinal=0;
  const sourceVowelIndices=source.map((c,i)=>isVowel(c)?i:-1).filter(i=>i>=0);
  const ordinalByIndex=new Map(sourceVowelIndices.map((i,k)=>[i,k]));
  for(const [i,j] of vowelSlots){
    const features=makeFeatures(pair,source,i,ordinalByIndex.get(i),sourceVowelIndices.length,lex);
    examples.push({word:normalizePalestinianForm(pair.ar),source:source[i],target:target[j],features});
  }
}
function hash(s){let h=2166136261;for(const c of s){h^=c.codePointAt(0);h=Math.imul(h,16777619);}return h>>>0;}
for(const x of examples)x.split=hash(x.word)%5===0?'test':'train';
const train=examples.filter(x=>x.split==='train'),test=examples.filter(x=>x.split==='test');
function trainNB(data, fields) {
  const classes=new Map();const vocab=Object.fromEntries(fields.map(f=>[f,new Set()]));
  for(const x of data){if(!classes.has(x.target))classes.set(x.target,{n:0,features:Object.fromEntries(fields.map(f=>[f,new Map()]))});const c=classes.get(x.target);c.n++;for(const f of fields){const v=String(x.features[f]);vocab[f].add(v);const m=c.features[f];m.set(v,(m.get(v)||0)+1);}}
  return {classes:Object.fromEntries([...classes].map(([k,v])=>[k,{n:v.n,features:Object.fromEntries(fields.map(f=>[f,Object.fromEntries(v.features[f])]))}])),vocab:Object.fromEntries(fields.map(f=>[f,[...vocab[f]]])),fields,total:data.length};
}
function predict(model, features) {
  let best=null,bestScore=-Infinity;
  for(const [label,c] of Object.entries(model.classes)){
    let score=Math.log((c.n+1)/(model.total+Object.keys(model.classes).length));
    for(const f of model.fields){const value=String(features[f]);const counts=c.features[f];score+=Math.log(((counts[value]||0)+1)/(c.n+model.vocab[f].length+1));}
    if(score>bestScore){bestScore=score;best=label;}
  }
  return best;
}
function metrics(model,data){let correct=0,baseline=0,changed=0,changedCorrect=0;const confusion={};for(const x of data){const p=predict(model,x.features);if(p===x.target)correct++;if(x.source===x.target)baseline++;if(p!==x.source){changed++;if(p===x.target)changedCorrect++;}const k=x.target+'>'+p;confusion[k]=(confusion[k]||0)+1;}return {n:data.length,accuracy:+(correct/Math.max(1,data.length)).toFixed(4),baselineAccuracy:+(baseline/Math.max(1,data.length)).toFixed(4),changedPredictions:changed,changedPredictionPrecision:changed?+(changedCorrect/changed).toFixed(4):null,confusion:Object.entries(confusion).sort((a,b)=>b[1]-a[1]).slice(0,30)};}
const baseFields=['sourceVowel'];
const contextFields=['sourceVowel','leftConsonant','rightConsonant','vowelOrdinal','vowelPosition','wordLength'];
const morphologyFields=['sourceVowel','lexPos','root','derivation','suffixType','person','number','gender','modality'];
const richFields=[...contextFields,...morphologyFields.filter(x=>x!=='sourceVowel')];
const baseModel=trainNB(train,baseFields),contextModel=trainNB(train,contextFields),morphologyModel=trainNB(train,morphologyFields),richModel=trainNB(train,richFields);
const result={
  scope:'Exploratory character-level vowel correction against SHAMS human Latin transcription. Input is current AynAyn transliteration; outputs are Latin vowel symbols, not Arabic diacritics. Split is by normalized Arabic word type, not by utterance/speaker.',
  alignedVowelSlots:examples.length,trainSlots:train.length,testSlots:test.length,
  uniqueWordsTrain:new Set(train.map(x=>x.word)).size,uniqueWordsTest:new Set(test.map(x=>x.word)).size,
  unchangedBaselineAccuracy:+(test.filter(x=>x.source===x.target).length/Math.max(1,test.length)).toFixed(4),
  sourceVowelOnly:metrics(baseModel,test),
  phoneticContextOnly:metrics(contextModel,test),
  morphologyOnly:metrics(morphologyModel,test),
  contextAndMorphology:metrics(richModel,test),
  model:richModel
};
fs.writeFileSync('build/shams-vowel-model-evaluation.json',JSON.stringify(result,null,2));
console.log(JSON.stringify({...result,model:undefined},null,2));
