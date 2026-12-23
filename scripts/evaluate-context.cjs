// SPDX-License-Identifier: MPL-2.0
// Exploratory external test, no SHAMS records written to this repository.
const fs=require('node:fs'),path=require('node:path');
const base=path.resolve(__dirname,'../../levanti'),ext=path.resolve(__dirname,'../../../web_extension');
const {loadModule}=require(path.join(ext,'test/module-loader.cjs'));
const old=fs.readFileSync(path.join(base,'benchmark-romanization-normalized.cjs'),'utf8');
const {normalize,neutral,ed,tokens,chars}=new Function(old.slice(old.indexOf('function normalize'),old.indexOf('(async()=>'))+';return {normalize,neutral,ed,tokens,chars}')();
const split=JSON.parse(fs.readFileSync(path.join(base,'shams-urban-split.json'),'utf8'));
const rows=fs.readFileSync(path.join(base,'shams-urban-eval.jsonl'),'utf8').trim().split(/\r?\n/).map(JSON.parse);
const data=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../data/context-counts.json'),'utf8'));
const family=process.argv[2]||'all';
if(!['all','i','u','u-before-final-h'].includes(family))throw Error('Unknown family');
const candidates=new Map();
for(const {context:k,counts:c} of data){
  const target={i:'e',u:'o'}[k[0]],total=Object.values(c).reduce((a,b)=>a+b,0);
  const selected=family==='all'||family===k[0]||family==='u-before-final-h'&&k[0]==='u'&&k[4]==='ه';
  if(selected&&target&&k[5]==='no-mater'&&total>=30&&(c[target]||0)/total>=.9)candidates.set(JSON.stringify(k),target);
}
const av={'َ':'a','ِ':'i','ُ':'u'};
function project(word,hyp){
  const a=word.normalize('NFC').replace(/ـ/g,'').match(/[\u0621-\u063a\u0641-\u064a\u0671][\u064b-\u065f\u0670]*/gu)||[];
  if(a.join('')!==word.normalize('NFC').replace(/ـ/g,''))return hyp;
  const marks=a.map(g=>[...g].filter(c=>av[c]).map(c=>av[c]));
  if(marks.some(m=>m.length>1)||/[ًٌٍ]/u.test(word))return hyp;
  const indices=marks.flatMap((m,i)=>m.length?[i]:[]);
  const vowels=[...hyp.matchAll(/[aeiouāēīōūə]/gu)];
  if(indices.length!==vowels.length)return hyp;
  const compatible={a:'aāeē',i:'iīeē',u:'uūoō'};
  if(indices.some((i,j)=>!compatible[marks[i][0]].includes(vowels[j][0])))return hyp;
  const output=[...hyp];
  for(let j=0;j<indices.length;j++){
    let i=indices[j],v=marks[i][0],p=a[i-1]?.[0]||'#',n=a[i+1]?.[0]||'#';
    if(vowels[j][0]!==v||v==='a')continue;
    const key=[v,n==='#'?'final':p==='#'?'initial':'medial',a[i][0],p,n,'اويى'.includes(n)?'mater':'no-mater',a[i].includes('ّ')?'gem':'plain'];
    if(family==='u-before-final-h'&&i!==a.length-2)continue;
    const t=candidates.get(JSON.stringify(key));
    if(t)output[vowels[j].index]=t;
  }
  return output.join('');
}
function score(pairs){let sc=0,sw=0,nc=0,nw=0,cc=0,cw=0,nnc=0,nnw=0;for(const [h,r] of pairs){sc+=ed(chars(h),chars(r));sw+=ed(tokens(h),tokens(r));nc+=chars(r).length;nw+=tokens(r).length;const a=neutral(h),b=neutral(r);cc+=ed(chars(a),chars(b));cw+=ed(tokens(a),tokens(b));nnc+=chars(b).length;nnw+=tokens(b).length;}return {CER:100*sc/nc,WER:100*sw/nw,neutralCER:100*cc/nnc,neutralWER:100*cw/nnw}}
(async()=>{
 const {namespace:latin}=await loadModule(path.join(ext,'src/lex/lat/latin.js'),{console:{log(){},warn(){},error(){}},TextEncoder,TextDecoder,URL,URLSearchParams,setTimeout,clearTimeout});
 const opts={arabicReadingProfile:'urbanPalestinian',smartLatin:true,suppressComments:true,replaceShadda:true,omitSilentArticleLetters:true,restoreArabicSourceHarakat:false,arabicTashkeelMode:'statistical'};
 const result={family,candidateCount:candidates.size,threshold:.9,minCount:30,method:'Pointed only; strict word/point-vowel count and compatible vowel sequence; retrospective aggregate SHAMS evaluation; no training on SHAMS',parts:{}};
 for(const part of (family==='all'?['dev','holdout']:['dev'])){
  let before=[],after=[],changed=0,eligible=0;
  for(const r of rows.filter(r=>split[part].includes(r.seg_id))){
   const src=r.vocalized_transcript.match(/[\p{Script=Arabic}\p{M}]+/gu)||[];
   const h=normalize(latin.transliterateForTarget(r.vocalized_transcript,'','latin',opts),true),ref=normalize(r.translit,false);
   let hs=tokens(h);
   if(src.length===hs.length){eligible++;hs=hs.map((w,i)=>{const t=project(src[i],w);if(t!==w)changed++;return t;});}
   before.push([h,ref]);after.push([hs.join(' '),ref]);
  }
  result.parts[part]={eligible,changed,before:score(before),after:score(after)};
 }
 console.log(JSON.stringify(result,null,2));
 fs.writeFileSync(path.resolve(__dirname,`../build/shams-context-evaluation${family==='all'?'':'-'+family}.json`),JSON.stringify(result,null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
