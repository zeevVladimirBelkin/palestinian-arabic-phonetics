/*
SPDX-License-Identifier: CPAL-1.0

The contents of this file are subject to the Common Public Attribution
License Version 1.0 (the “License”); you may not use this file except in
compliance with the License. You may obtain a copy of the License at
https://opensource.org/license/CPAL-1.0. The License is based on the Mozilla
Public License Version 1.1 but Sections 14 and 15 have been added to cover
use of software over a computer network and provide for limited attribution
for the Original Developer.
In addition, Exhibit A has been modified to be consistent with Exhibit B.

Software distributed under the License is distributed on an “AS IS” basis,
WITHOUT WARRANTY OF ANY KIND, either express or implied. See the License for
the specific language governing rights and limitations under the License.

The Original Code is AynAyn Lookup.
The Initial Developer of the Original Code is Zeev Belkin. All portions of
the code written by Zeev Belkin are Copyright (c) 2009, 2010, 2011, 2026
Zeev Belkin. All Rights Reserved.
*/
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { fileURLToPath } = require('node:url');
const root = path.resolve(__dirname, '../../../web_extension');
const dataDir = path.resolve(__dirname, '../../levanti');
const resultsDir = path.resolve(__dirname, '../results');
const lex = p => path.join(root, 'src/lex', p);
const { loadModule } = require(path.join(root, 'test/module-loader.cjs'));
const branch = 'experimental/palestinian-phonetics';
const part = process.argv[2];
assert.ok(['dev','holdout'].includes(part), 'Specify dev or holdout');
const python = process.env.BENCHMARK_PYTHON || path.resolve(__dirname, '../.venv/Scripts/python.exe');
const modelDir = lex('tashkeel/inference/vendor/rawi');
const model = path.join(modelDir, 'rawi_ensemble.int8.onnx');
const vocab = path.join(modelDir, 'vocab.json');
const sha = p => createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const corpus = path.join(dataDir, 'shams-urban-eval.jsonl');
const splitPath = path.join(dataDir, 'shams-urban-split.json');
const split = JSON.parse(fs.readFileSync(splitPath, 'utf8'));
const rows = fs.readFileSync(corpus, 'utf8').trim().split(/\r?\n/u).map(JSON.parse)
    .filter(row => split[part].includes(row.seg_id));
assert.equal(rows.length, split[part].length);
const normalizer = fs.readFileSync(path.join(__dirname, 'benchmark-romanization-normalized.cjs'), 'utf8');
const helpers = normalizer.slice(normalizer.indexOf('function normalize'), normalizer.indexOf('(async()=>'));
const devScript = fs.readFileSync(path.join(__dirname, 'benchmark-palestinian-datalog-dev.cjs'), 'utf8');
const scorer = devScript.slice(devScript.indexOf('function score'), devScript.indexOf('(async () =>'));
const { normalize, score } = new Function(helpers + scorer + ';return {normalize,score};')();
const options = {
    arabicReadingProfile: 'urbanPalestinian', smartLatin: true,
    suppressComments: true, replaceShadda: true, omitSilentArticleLetters: true
};
const sandbox = () => ({
    console, TextEncoder, TextDecoder, URL, URLSearchParams, setTimeout, clearTimeout,
    fetch: async url => ({ ok: true, text: () => fs.promises.readFile(fileURLToPath(url), 'utf8') })
});
const baselinePath = lex('urban-palestinian-reading.rawi-benchmark-baseline.js');
const resolverPath = lex('urban-palestinian-reading.js');
const latinPath = lex('lat/latin.js');
const syntaxPath = lex('syntax/arabic.js');
const baselineSource = execFileSync('git', ['show', branch + ':src/lex/urban-palestinian-reading.js'],
    { cwd: root, encoding: 'utf8' });
const modelHashes = { model: sha(model), vocab: sha(vocab) };
assert.equal(modelHashes.model, '429333d9825ca70d2482885547a61a41fdcd6f67d7b96bb09e852fdcf3bd266c');
assert.equal(modelHashes.vocab, '5a8972bc1c5985092973d543d8b04f4c9317b2d11625c242420baf69bb4bf037');

// Same passage segmentation, input encoding, 1024-character batches, and gated
// class decoding as inference/worker.js. Only the ONNX backend differs (CPU).
const inference = [
'import json, sys, time, unicodedata as u',
'import numpy as np, onnxruntime as ort',
'from pathlib import Path',
'v=json.loads(Path(sys.argv[2]).read_text(encoding="utf8"))',
'chars=v["char_to_idx"]',
'marks={i: list(dict.fromkeys(c for c in label if "\\u064b"<=c<="\\u0652" or c=="\\u0670")) if i else [] for label,i in v["diac_to_idx"].items()}',
'rows=json.loads(sys.stdin.buffer.read().decode("utf8"))',
'opts=ort.SessionOptions()',
'opts.intra_op_num_threads=1',
'opts.inter_op_num_threads=1',
't=time.perf_counter()',
'sess=ort.InferenceSession(sys.argv[1],sess_options=opts,providers=["CPUExecutionProvider"])',
'init=time.perf_counter()-t',
'def batch(words):',
' if len(words[0])>1024: return [None]',
' encoded=[chars.get("".join(c for c in u.normalize("NFD",ch) if u.category(c)!="Mn"),chars["<UNK>"]) for ch in " ".join(words)]',
' out=sess.run(["gated_cls"],{"input":np.asarray(encoded,dtype=np.int64)[None,:]})[0].reshape(-1)',
' assert len(out)==len(encoded)',
' result=[]; offset=0',
' for word in words:',
'  result.append([marks.get(int(c),[]) for c in out[offset:offset+len(word)]])',
'  offset+=len(word)+1',
' return result',
'def passage(words):',
' result=[]; start=0; length=0',
' for i,word in enumerate(words):',
'  if length and length+1+len(word)>1024:',
'   result.extend(batch(words[start:i])); start=i; length=0',
'  length+=(1 if length else 0)+len(word)',
' if length: result.extend(batch(words[start:]))',
' return result',
't=time.perf_counter()',
'predictions=[[passage(p) for p in row] for row in rows]',
'print(json.dumps({"predictions":predictions,"initializationMs":init*1000,"inferenceMs":(time.perf_counter()-t)*1000,"onnxruntime":ort.__version__},ensure_ascii=True))'
].join('\n');

let provenanceCounts = null;
function collect(characters) {
    if (!provenanceCounts) return;
    for (const character of characters) {
        for (const modifier of character.attributes.modifiers) {
            const m = modifier.character;
            if (!/^[\u064b-\u0652\u0670]$/u.test(m)) continue;
            if (m === '\u0652' && !/^[وي]$/u.test(String(character))) continue;
            const source = modifier.source || 'original';
            provenanceCounts[source] = (provenanceCounts[source] || 0) + 1;
        }
    }
}
async function run() {
    const currentResolver = await loadModule(resolverPath, sandbox());
    const oldResolver = await loadModule(baselinePath, sandbox());
    const current = currentResolver.namespace.resolveUrbanPalestinianReading;
    const datalog = await loadModule(latinPath, sandbox(), {
        [resolverPath]: {
            ...currentResolver.namespace,
            resolveUrbanPalestinianReading(characters, ...args) {
                collect(characters);
                return current(characters, ...args);
            }
        }
    });
    const legacy = await loadModule(latinPath, sandbox(), { [resolverPath]: oldResolver.namespace });
    // Load the same local inflection table as the extension, not an empty chart.
    for (const m of [datalog, legacy]) await m.modules.get(syntaxPath).namespace.prepareArabicSyntax();
    const { recoverSourceParts } = datalog.modules.get(lex('alifAlef.js')).namespace;
    const { arabicPassages } = datalog.modules.get(lex('tashkeel/model.js')).namespace;
    const { filterRawiReadings } = datalog.modules.get(lex('tashkeel/inference/filter.js')).namespace;
    const first = rows.map(row => recoverSourceParts(row.transcription,
        { ...options, restoreArabicSourceHarakat: false }));
    const passages = first.map(parts => [...arabicPassages(parts)]);
    const payload = passages.map(ps => ps.map(p => p.map(({word}) => word.bare)));
    const output = JSON.parse(execFileSync(python, ['-c', inference, model, vocab], {
        input: JSON.stringify(payload), encoding:'utf8', maxBuffer: 32 * 1024 * 1024
    }));
    const { predictions, ...timing } = output;
    assert.equal(predictions.length, rows.length);
    for (let i = 0; i < rows.length; i++) {
        assert.equal(predictions[i].length, passages[i].length);
        for (let j = 0; j < passages[i].length; j++) {
            assert.equal(predictions[i][j].length, passages[i][j].length);
            for (let k = 0; k < passages[i][j].length; k++)
                assert.equal(predictions[i][j][k].length, passages[i][j][k].word.bare.length);
        }
    }
    const report = {
        dataset: 'SHAMS Palestinian/Urban; speaker independence not established',
        split: part, rows: rows.length, grouping: split.grouping,
        code: execFileSync('git', ['rev-parse','HEAD'], {cwd:root,encoding:'utf8'}).trim(),
        legacy: execFileSync('git', ['rev-parse',branch], {cwd:root,encoding:'utf8'}).trim(),
        inputs: {corpusSHA256:sha(corpus), splitSHA256:sha(splitPath), ...modelHashes},
        sourceSHA256: Object.fromEntries(['tashkeel/inference/filter.js','palestinian/urban-palestinian.pl',
            'urban-palestinian-reading.js','lat/smart-latin.js'].map(p=>[p,sha(lex(p))])),
        inference: { backend:'ONNX Runtime CPU, one thread; same worker encoding/decoding',
            passages:payload.reduce((n,p)=>n+p.length,0), ...timing },
        dictionary: 'UniMorph table loaded in all renderers; no optional prosody or dictionary agreement',
        metric: 'same normalize/score functions as prior dev benchmark, Smart Latin without comments',
        results: []
    };
    console.log(JSON.stringify(report.inference));
    function record(system, mode, field, module, readings, profile) {
        provenanceCounts = system === 'datalog-deterministic' ? {} : null;
        const start = Date.now();
        const pairs = rows.map((row, i) => {
            const opts = { ...options, arabicReadingProfile: profile, restoreArabicSourceHarakat: field === 'transcription',
                arabicTashkeelMode: mode === 'gold' ? 'statistical' : mode,
                ...(readings ? {tashkeelReadings:readings[i]} : {}) };
            const prediction = module.transliterateForTarget(row[field], '', 'latin', opts);
            return [normalize(prediction,true),normalize(row.translit,false)];
        });
        const r = {system,mode,input:field,elapsedMs:Date.now()-start,...score(pairs)};
        if (provenanceCounts) r.provenanceNonOptionalMarks = provenanceCounts;
        provenanceCounts = null;
        report.results.push(r);
        console.log(JSON.stringify(r));
    }
    for (const mode of ['balanced','coverage','statistical','gold']) {
        const field = mode === 'gold' ? 'vocalized_transcript' : 'transcription';
        let readings;
        if (mode === 'balanced' || mode === 'coverage') {
            const t = Date.now();
            readings = rows.map((_,i)=>filterRawiReadings(passages[i],first[i],predictions[i],mode==='balanced'));
            report[mode+'FilterMs'] = Date.now()-t;
            const expected = mode==='balanced'?'rawi_confirmed':'rawi_unfiltered';
            let accepted = 0;
            for (const map of readings) for (const word of map.provenance.values())
                for (const marks of word.values()) for (const detail of marks.values())
                    if (detail.source === expected) accepted++;
            assert.ok(accepted > 0, 'No Rawi marks accepted: ' + mode);
            report[mode+'AcceptedRawiMarks'] = accepted;
            console.log(mode+' accepted model-dependent marks: '+accepted);
        }
        for (const [system,module,profile] of [
            ['MSA-only-control',datalog.namespace,'msa'],
            ['legacy-js',legacy.namespace,'urbanPalestinian'],
            ['datalog-deterministic',datalog.namespace,'urbanPalestinian']
        ]) record(system,mode,field,module,readings,profile);
        // Save aggregate progress without redistributing corpus text or predictions.
        fs.mkdirSync(resultsDir,{recursive:true});
        fs.writeFileSync(path.join(resultsDir,'shams-urban-rawi-'+part+'.json'),JSON.stringify(report,null,2)+'\n');
    }
    const levanti = JSON.parse(fs.readFileSync(path.join(dataDir,'shams-urban-levanti-raw-predictions.json'),'utf8'));
    for (const variant of ['fp32','int8']) {
        const cache = new Map(levanti.results[variant].map(row=>[row.seg_id,row.arabic]));
        const t = Date.now();
        const pairs = rows.map(row=>{
            assert.ok(cache.has(row.seg_id));
            return [normalize(datalog.namespace.transliterateForTarget(cache.get(row.seg_id),'','latin',
                {...options,arabicReadingProfile:'msa',restoreArabicSourceHarakat:false}),true),normalize(row.translit,false)];
        });
        const result={system:'Levanti-'+variant.toUpperCase()+'-then-MSA-transliteration',
            mode:'cached',input:'Levanti predicted Arabic',elapsedMs:Date.now()-t,...score(pairs)};
        report.results.push(result);console.log(JSON.stringify(result));
    }
    fs.writeFileSync(path.join(resultsDir,'shams-urban-rawi-'+part+'.json'),JSON.stringify(report,null,2)+'\n');
}
let ownsBaseline = false;
(async()=>{
    fs.writeFileSync(baselinePath,baselineSource,{encoding:'utf8',flag:'wx'});
    ownsBaseline = true;
    await run();
})().catch(e=>{console.error(e);process.exitCode=1;})
    .finally(()=>{if(ownsBaseline)fs.unlinkSync(baselinePath);});
