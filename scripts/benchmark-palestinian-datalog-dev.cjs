const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '../../../web_extension');
const dataDir = path.resolve(__dirname, '../../levanti');
const resultsDir = path.resolve(__dirname, '../results');
fs.mkdirSync(resultsDir, { recursive: true });
const { loadModule } = require(path.join(root, 'test/module-loader.cjs'));
const helperSource = fs.readFileSync(path.join(__dirname, 'benchmark-romanization-normalized.cjs'), 'utf8');
const helpers = new Function(helperSource.slice(helperSource.indexOf('function normalize'), helperSource.indexOf('(async()=>')) +
    ';return {normalize,neutral,ed,tokens,chars,vowels};')();
const { normalize, neutral, ed, tokens, chars, vowels } = helpers;
const split = JSON.parse(fs.readFileSync(path.join(dataDir, 'shams-urban-split.json'), 'utf8'));
const rows = fs.readFileSync(path.join(dataDir, 'shams-urban-eval.jsonl'), 'utf8')
    .trim().split(/\r?\n/u).map(JSON.parse).filter(row => split.dev.includes(row.seg_id));
const levanti = JSON.parse(fs.readFileSync(path.join(dataDir, 'shams-urban-levanti-raw-predictions.json'), 'utf8'));
const baselinePath = path.join(root, 'src/lex/urban-palestinian-reading.baseline.js');
const resolverPath = path.join(root, 'src/lex/urban-palestinian-reading.js');
const latinPath = path.join(root, 'src/lex/lat/latin.js');
const baselineSource = execFileSync('git', ['show', 'experimental/palestinian-phonetics:src/lex/urban-palestinian-reading.js'],
    { cwd: root, encoding: 'utf8' });
fs.writeFileSync(baselinePath, baselineSource, 'utf8');
const sandbox = () => ({ console: { log() {}, warn() {}, error() {} },
    TextEncoder, TextDecoder, URL, URLSearchParams, setTimeout, clearTimeout });
function score(pairs) {
    let ce = 0, we = 0, ve = 0, nc = 0, nw = 0, nv = 0, exact = 0;
    let neutralCe = 0, neutralWe = 0, neutralNc = 0, neutralNw = 0;
    for (const [hypothesis, reference] of pairs) {
        let a = chars(reference), b = chars(hypothesis);
        ce += ed(a, b); nc += a.length;
        a = tokens(reference); b = tokens(hypothesis);
        we += ed(a, b); nw += a.length;
        a = vowels(reference); b = vowels(hypothesis);
        ve += ed(a, b); nv += a.length;
        if (reference === hypothesis) exact++;
        const nr = neutral(reference), nh = neutral(hypothesis);
        neutralCe += ed(chars(nr), chars(nh)); neutralNc += chars(nr).length;
        neutralWe += ed(tokens(nr), tokens(nh)); neutralNw += tokens(nr).length;
    }
    return {
        CER: 100 * ce / Math.max(nc, 1), WER: 100 * we / Math.max(nw, 1),
        VER: 100 * ve / Math.max(nv, 1),
        neutralCER: 100 * neutralCe / Math.max(neutralNc, 1),
        neutralWER: 100 * neutralWe / Math.max(neutralNw, 1),
        exact, referenceChars: nc, referenceWords: nw, referenceVowels: nv
    };
}
(async () => {
    const baselineResolver = await loadModule(baselinePath, sandbox());
    const datalogResolver = await loadModule(resolverPath, sandbox());
    const baselineLatin = await loadModule(latinPath, sandbox(), { [resolverPath]: baselineResolver.namespace });
    const datalogLatin = await loadModule(latinPath, sandbox(), { [resolverPath]: datalogResolver.namespace });
    const report = {
        dataset: 'SHAMS Palestinian/Urban speaker-unverified dev diagnostic',
        grouping: split.grouping,
        rows: rows.length,
        reference: 'SHAMS human transliteration, normalized as in benchmark-romanization-normalized.cjs',
        results: []
    };
    report.behavioralParity = [];
    for (const [field, restore] of [['vocalized_transcript', false], ['transcription', true]]) {
        const hypotheses = {};
        for (const [name, module] of [['legacy-js', baselineLatin.namespace], ['datalog-deterministic', datalogLatin.namespace]]) {
            const options = {
                arabicReadingProfile: 'urbanPalestinian', smartLatin: true,
                suppressComments: true, replaceShadda: true, omitSilentArticleLetters: true,
                restoreArabicSourceHarakat: restore, arabicTashkeelMode: 'statistical'
            };
            const start = Date.now();
            hypotheses[name] = rows.map(row => module.transliterateForTarget(row[field], '', 'latin', options));
            const pairs = rows.map((row, index) => [normalize(hypotheses[name][index], true), normalize(row.translit, false)]);
            report.results.push({
                system: name, input: field, restoreArabicSourceHarakat: restore,
                elapsedMs: Date.now() - start, ...score(pairs)
            });
        }
        const legacy = hypotheses['legacy-js'];
        const datalog = hypotheses['datalog-deterministic'];
        const rawMismatchIds = [], normalizedMismatchIds = [];
        for (let i = 0; i < rows.length; i++) {
            if (legacy[i] !== datalog[i]) rawMismatchIds.push(rows[i].seg_id);
            if (normalize(legacy[i], true) !== normalize(datalog[i], true)) normalizedMismatchIds.push(rows[i].seg_id);
        }
        report.behavioralParity.push({
            input: field, rawOutputMismatches: rawMismatchIds.length,
            normalizedOutputMismatches: normalizedMismatchIds.length,
            firstRawMismatchIds: rawMismatchIds.slice(0, 10),
            firstNormalizedMismatchIds: normalizedMismatchIds.slice(0, 10)
        });
    }
    for (const variant of ['fp32', 'int8']) {
        const predictions = new Map(levanti.results[variant].map(row => [row.seg_id, row.arabic]));
        const options = {
            arabicReadingProfile: 'msa', smartLatin: true, suppressComments: true,
            replaceShadda: true, omitSilentArticleLetters: true,
            restoreArabicSourceHarakat: false, arabicTashkeelMode: 'statistical'
        };
        const start = Date.now();
        const pairs = rows.filter(row => predictions.has(row.seg_id)).map(row => [
            normalize(datalogLatin.namespace.transliterateForTarget(predictions.get(row.seg_id), '', 'latin', options), true),
            normalize(row.translit, false)
        ]);
        report.results.push({
            system: 'Levanti-' + variant.toUpperCase() + '-then-MSA-transliteration',
            input: 'Levanti predicted Arabic', elapsedMs: Date.now() - start, ...score(pairs)
        });
    }
    fs.writeFileSync(path.join(resultsDir, 'shams-urban-datalog-dev-diagnostic.json'),
        JSON.stringify(report, null, 2) + '\n', 'utf8');
    console.log(JSON.stringify(report, null, 2));
})().catch(error => { console.error(error); process.exitCode = 1; })
    .finally(() => { try { fs.unlinkSync(baselinePath); } catch {} });
