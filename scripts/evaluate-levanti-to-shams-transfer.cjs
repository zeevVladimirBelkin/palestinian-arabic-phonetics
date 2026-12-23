// SPDX-License-Identifier: MPL-2.0
'use strict';
const fs = require('node:fs');
const readline = require('node:readline');
const MODEL = JSON.parse(fs.readFileSync('build/levanti-hebrew-diacritizer-model.json', 'utf8'));
const SHAMS_MODEL = JSON.parse(fs.readFileSync('build/shams-direct-diacritizer-model.json', 'utf8'));
const INPUT = 'build/shams-morphology.jsonl';
const OUTPUT = 'build/levanti-to-shams-transfer-evaluation.json';
const MARKS = new Map([
  ['\u064B','tanwin-fath'],['\u064C','tanwin-damm'],['\u064D','tanwin-kasr'],
  ['\u064E','fatha'],['\u064F','damma'],['\u0650','kasra'],
  ['\u0652','sukun'],['\u0670','dagger-alif']
]);
const FIELDS = ['letter','left','right','left2','right2','position','wordLength'];
const bucket = n => n <= 3 ? 'short' : n <= 6 ? 'medium' : 'long';
function features(gs, i) {
  return {
    letter: gs[i].letter, left: gs[i-1]?.letter || '#', right: gs[i+1]?.letter || '#',
    left2: gs[i-2]?.letter || '##', right2: gs[i+2]?.letter || '##',
    position: i === 0 ? 'initial' : i === gs.length-1 ? 'final' : 'medial',
    wordLength: bucket(gs.length)
  };
}
function predict(model, f) {
  let best = null, bestScore = -Infinity;
  for (const [label, c] of Object.entries(model.classes)) {
    let score = Math.log((c.n + 1) / (model.total + Object.keys(model.classes).length));
    for (const field of model.fields) {
      const value = String(f[field]);
      score += Math.log(((c.features[field][value] || 0) + 1) / (c.n + model.vocab[field].length + 1));
    }
    if (score > bestScore) { bestScore = score; best = label; }
  }
  return best;
}
function letterBaseline(model, letter) {
  let best = null, count = -1;
  for (const [label, c] of Object.entries(model.classes)) {
    const n = c.features.letter[letter] || 0;
    if (n > count) { count = n; best = label; }
  }
  return best;
}
const toArabic = x => ({a:'fatha',an:'fatha',i:'kasra',in:'kasra',u:'damma',un:'damma','0':'none',_:'none'})[x] || 'none';
const hebrewToArabic = x => ({a:'fatha',i:'kasra',e:'kasra',u:'damma',o:'damma','0':'none',_:'none'})[x] || 'none';
function metrics(samples, prediction) {
  const labels = [...new Set(samples.map(x => x.target))].sort();
  const matrix = Object.fromEntries(labels.map(y => [y, Object.fromEntries(labels.map(p => [p,0]))]));
  let correct = 0, tp = new Map(), fp = new Map(), fn = new Map(), predicted = {};
  for (const x of samples) {
    const p = prediction(x); predicted[p] = (predicted[p] || 0) + 1;
    if (p === x.target) { correct++; tp.set(p,(tp.get(p)||0)+1); }
    else { fp.set(p,(fp.get(p)||0)+1); fn.set(x.target,(fn.get(x.target)||0)+1); }
    if (matrix[x.target]?.[p] !== undefined) matrix[x.target][p]++;
  }
  const perClass = Object.fromEntries(labels.map(k => {
    const t=tp.get(k)||0, pr=t/Math.max(1,t+(fp.get(k)||0)), re=t/Math.max(1,t+(fn.get(k)||0));
    return [k,{support:samples.filter(x=>x.target===k).length,precision:+pr.toFixed(4),recall:+re.toFixed(4),f1:+(pr+re?2*pr*re/(pr+re):0).toFixed(4)}];
  }));
  const macroF1=labels.reduce((s,k)=>s+perClass[k].f1,0)/labels.length;
  const marked=labels.filter(k=>k!=='none'); let t=0,f=0,n=0;
  for(const k of marked){t+=tp.get(k)||0;f+=fp.get(k)||0;n+=fn.get(k)||0;}
  const precision=t/Math.max(1,t+f),recall=t/Math.max(1,t+n);
  return {n:samples.length,accuracy:+(correct/samples.length).toFixed(4),macroF1:+macroF1.toFixed(4),markedPrecision:+precision.toFixed(4),markedRecall:+recall.toFixed(4),markedF1:+(2*precision*recall/Math.max(.0001,precision+recall)).toFixed(4),predicted,perClass,confusion:matrix};
}
async function main(){
  const rl=readline.createInterface({input:fs.createReadStream(INPUT,{encoding:'utf8'}),crlfDelay:Infinity});
  const samples=[];let rows=0,forms=0,excludedTanwin=0,unknownLetters=new Map(),allLetters=new Map();
  for await(const line of rl){
    if(!line)continue;const row=JSON.parse(line);if(row.part!=='holdout')continue;rows++;
    for(const form of row.forms||[]){
      forms++;const gs=[];
      for(const c of Array.from(form.word.normalize('NFC'))){
        if(MARKS.has(c)){if(gs.length)gs[gs.length-1].marks.push(c);}
        else if(c!=='ـ'&&/\p{Script=Arabic}/u.test(c))gs.push({letter:c,marks:[]});
      }
      for(let i=0;i<gs.length;i++){
        const mark=gs[i].marks.map(m=>MARKS.get(m)).find(Boolean)||'none';
        if(mark.startsWith('tanwin-')){excludedTanwin++;continue;}
        const f=features(gs,i);allLetters.set(f.letter,(allLetters.get(f.letter)||0)+1);
        if(!MODEL.arabicHarakaModel.vocab.letter.includes(f.letter))unknownLetters.set(f.letter,(unknownLetters.get(f.letter)||0)+1);
        samples.push({segment:row.seg_id,features:f,target:mark});
      }
    }
  }
  const arabic=MODEL.arabicHarakaModel,hebrew=MODEL.hebrewVowelModel;
  for(const x of samples){
    x.predictions={
      levantiArabic:toArabic(predict(arabic,x.features)),
      levantiHebrew:hebrewToArabic(predict(hebrew,x.features)),
      shamsDevelopment:predict(SHAMS_MODEL.vowelMarkModel,x.features)
    };
  }
  function clusterBootstrap(iterations=2000){
    const groups=new Map();for(const x of samples){if(!groups.has(x.segment))groups.set(x.segment,[]);groups.get(x.segment).push(x);}
    const ids=[...groups.keys()],labels=['none','fatha','kasra','damma'];
    let seed=0x51A7C0DE;const rand=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296;};
    const distributions={levantiArabic:[],shamsDevelopment:[],accuracyDifference:[]};
    for(let b=0;b<iterations;b++){
      const counts={levantiArabic:{},shamsDevelopment:{}};
      for(const key of Object.keys(counts))for(const y of labels)counts[key][y]={total:0,correct:0,predicted:0};
      for(let j=0;j<ids.length;j++)for(const x of groups.get(ids[Math.floor(rand()*ids.length)])){
        for(const key of Object.keys(counts)){const p=x.predictions[key],c=counts[key];c[x.target].total++;if(p===x.target)c[x.target].correct++;if(c[p])c[p].predicted++;}
      }
      const score=c=>{let n=0,ok=0,macro=0;for(const y of labels){const v=c[y];n+=v.total;ok+=v.correct;const precision=v.correct/Math.max(1,v.predicted),recall=v.correct/Math.max(1,v.total);macro+=precision+recall?2*precision*recall/(precision+recall):0;}return {accuracy:ok/n,macroF1:macro/labels.length};};
      const a=score(counts.levantiArabic),bscore=score(counts.shamsDevelopment);
      distributions.levantiArabic.push(a.accuracy);distributions.shamsDevelopment.push(bscore.accuracy);distributions.accuracyDifference.push(a.accuracy-bscore.accuracy);
    }
    const quantile=(a,q)=>{a.sort((x,y)=>x-y);return +a[Math.floor((a.length-1)*q)].toFixed(4);};
    return Object.fromEntries(Object.entries(distributions).map(([k,a])=>[k,{p2_5:quantile(a,.025),median:quantile(a,.5),p97_5:quantile(a,.975)}]));
  }
  const results={
    levantiArabicHaraka:metrics(samples,x=>toArabic(predict(arabic,x.features))),
    levantiHebrewNiqqudMappedToArabic:metrics(samples,x=>hebrewToArabic(predict(hebrew,x.features))),
    levantiArabicLetterBaseline:metrics(samples,x=>toArabic(letterBaseline(arabic,x.features.letter))),
    levantiHebrewLetterBaseline:metrics(samples,x=>hebrewToArabic(letterBaseline(hebrew,x.features.letter))),
    shamsDevelopmentModel:metrics(samples,x=>predict(SHAMS_MODEL.vowelMarkModel,x.features))
  };
  const report={
    source:'Levanti Palestinian subset (synthetic), trained only on Levanti; SHAMS holdout partition used only for evaluation.',
    method:'Zero-shot cross-corpus transfer. No SHAMS holdout examples used for training, calibration, threshold selection or model fitting. A separately trained SHAMS development-only model is included as an in-domain reference. Features: Arabic letter and +/-2 character context, position, word-length bucket. SHAMS vowel marks are compared after collapsing tanwin positions out of evaluation. Hebrew niqqud mapping to Arabic marks is deliberately lossy: e→kasra, o→damma; sheva→no mark (SHAMS does not annotate sukun).',
    shamsHoldoutRows:rows,shamsHoldoutForms:forms,characterSamples:samples.length,excludedTanwinPositions:excludedTanwin,
    targetClasses:Object.fromEntries([...new Set(samples.map(x=>x.target))].map(k=>[k,samples.filter(x=>x.target===k).length])),
    totalLetters:samples.length,unknownArabicLetters:Object.fromEntries(unknownLetters),unknownLetterRate:+([...unknownLetters.values()].reduce((a,b)=>a+b,0)/Math.max(1,samples.length)).toFixed(4),
    mappingNote:'Levanti sukun/sheva class 0 is collapsed into no mark because SHAMS does not annotate sukun; e maps to kasra and o to damma for the Hebrew-derived path.',
    results,
    clusterBootstrap95CI:clusterBootstrap(),
    caveats:['SHAMS holdout is an external corpus partition, but this research project has previously inspected SHAMS development data; it is not a blind benchmark.','Levanti is synthetic and generated Hebrew/Arabic tiers are correlated pseudo-labels.','Hebrew-to-Arabic mapping collapses dialectal vowel distinctions /e/ and /o/ into kasra and damma.','The SHAMS holdout transcript marks are not independently verified acoustic ground truth.']
  };
  fs.writeFileSync(OUTPUT,JSON.stringify(report,null,2));
  console.log(JSON.stringify({rows,forms,characterSamples:samples.length,excludedTanwin,classes:report.targetClasses,unknownArabicLetters:report.unknownArabicLetters,unknownLetterRate:report.unknownLetterRate,results:Object.fromEntries(Object.entries(results).map(([k,v])=>[k,{n:v.n,accuracy:v.accuracy,macroF1:v.macroF1,markedF1:v.markedF1,perClass:v.perClass,predicted:v.predicted}]))},null,2));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
