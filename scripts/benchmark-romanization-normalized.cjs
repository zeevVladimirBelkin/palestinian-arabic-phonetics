const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../../web_extension');
const dataDir=path.resolve(__dirname,'../../levanti');
const resultsDir=path.resolve(__dirname,'../results');
fs.mkdirSync(resultsDir,{recursive:true});
const {loadModule}=require(path.join(root,'test/module-loader.cjs'));
function normalize(s, prediction) {
 s=s.toLowerCase().normalize('NFC').replace(/[-‐‑–—]/gu,'');
 // Keep resolved /t/ and unresolved ẗ distinct: Smart Latin without comments
 // is the phonetic benchmark, and uncertainty must not be silently scored as Ø.
 if(prediction) s=s.replace(/ẖ/gu,"ḫ").replace(/ž/gu,"j");
 if(prediction) s=s.replace(/[áíú]/gu,m=>({á:'an',í:'in',ú:'un'})[m]);
 // A macron on a consonant denotes gemination, not vowel length.
 s=s.normalize('NFD').replace(/([^aeiou\s\p{M}])([\p{M}]*?)\u0304/gu,(_,c,m)=>c+m+c+m).normalize('NFC');
 // Remove stress accents, preserve phonemic long vowels and consonant qualities.
 s=s.normalize('NFD').replace(/[\u0301\u0300]/gu,'').normalize('NFC');
 return s.replace(/[^\p{L}\p{M}ʾʿ\s]/gu,' ').replace(/\s+/gu,' ').trim();
}
function ed(a,b){let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const n=[i];for(let j=1;j<=b.length;j++)n[j]=Math.min(n[j-1]+1,p[j]+1,p[j-1]+(a[i-1]!==b[j-1]));p=n;}return p[b.length];}
function neutral(s){return s.replace(/eh(?=\s|$)/gu,"e").replace(/ah(?=\s|$)/gu,"a").split(" ").map(w=>w.replace(/^(āl|al|el|il)/u,"il").replace(/^il(?=(.)\1)/u,"i")).join(" ").replace(/ǧ/gu,"j").replace(/č/gu,"k").replace(/ə/gu,"i");}const tokens=s=>s?s.split(' '):[];
const chars=s=>[...s.replace(/\s/gu,'')];
const vowels=s=>chars(s).filter(c=>'aeiouāēīōūəɛɪʊ'.includes(c));
(async()=>{
 const sandbox={console,TextEncoder,TextDecoder,URL,URLSearchParams,setTimeout,clearTimeout};
 const {namespace:latin}=await loadModule(path.join(root,'src/lex/lat/latin.js'),sandbox);
 const rows=fs.readFileSync(path.join(dataDir,'shams-urban-eval.jsonl'),'utf8').trim().split(/\r?\n/gu).map(JSON.parse);
 const settings=[['MSA','msa',false],['Urban /dʒ/','urbanPalestinian',false],['Urban /ʒ/','urbanPalestinian',true]];
 const modes=[['SHAMS gold Arabic pointing','vocalized_transcript',false],['Unvocalized + MSA statistical','transcription',true]];
 const report={rows:rows.length,method:'casefold, punctuation and hyphen normalization; expand gemination; preserve vowel length / consonant distinctions and unresolved ẗ; score known silent ta marbuta as Ø and known pronounced ta marbuta as t; tanwin -> Vn; CER excludes spaces; WER uses normalized whitespace; vowel error on vowel sequence',results:[]};
 for(const [input,field,restore] of modes)for(const [profile,arabicReadingProfile,urbanPalestinianJimAsZh] of settings){
  let ce=0,we=0,ve=0,nc=0,nw=0,nv=0,exact=0;let nce=0,nwe=0,nnc=0,nnw=0;const t=Date.now();
  const opts={arabicReadingProfile,urbanPalestinianJimAsZh,smartLatin:true,suppressComments:true,replaceShadda:true,omitSilentArticleLetters:true,restoreArabicSourceHarakat:restore,arabicTashkeelMode:'statistical'};
  for(const r of rows){
   const ref=normalize(r.translit,false);
   const hyp=normalize(latin.transliterateForTarget(r[field],'','latin',opts),true);
   let a=chars(ref),b=chars(hyp);ce+=ed(a,b);nc+=a.length;
   a=tokens(ref);b=tokens(hyp);we+=ed(a,b);nw+=a.length;
   a=vowels(ref);b=vowels(hyp);ve+=ed(a,b);nv+=a.length;
   if(ref===hyp)exact++;const nr=neutral(ref),nh=neutral(hyp);nce+=ed(chars(nr),chars(nh));nnc+=chars(nr).length;nwe+=ed(tokens(nr),tokens(nh));nnw+=tokens(nr).length;
  }
  const result={input,profile,CER:100*ce/nc,WER:100*we/nw,VER:100*ve/nv,neutralCER:100*nce/nnc,neutralWER:100*nwe/nnw,exact,referenceChars:nc,referenceWords:nw,referenceVowels:nv,ms:Date.now()-t};
  report.results.push(result);console.log(JSON.stringify(result));
 }
 fs.writeFileSync(path.join(resultsDir,'shams-urban-romanization-normalized-results.json'),JSON.stringify(report,null,2)+'\n','utf8');
})().catch(e=>{console.error(e);process.exitCode=1;});
