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
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { TextDecoder, TextEncoder } = require('node:util');
const { pathToFileURL } = require('node:url');
const { loadModule } = require('../../../web_extension/test/module-loader.cjs');

async function main() {
    const root = path.resolve(__dirname, '../../..');
    const extension = path.join(root, 'web_extension');
    const context = vm.createContext({ console, TextDecoder, TextEncoder, URL, URLSearchParams, setTimeout, clearTimeout });
    const loaded = await loadModule(path.join(extension, 'src/lex/recovery.js'), context);
    const parser = loaded.modules.get(path.join(extension, 'src/lex/parsed-word.js')).namespace;
    const morphology = loaded.modules.get(path.join(extension, 'src/lex/arabic-morphology.js')).namespace;
    const recovery = loaded.namespace;
    const { compileToIR, emitJavaScriptModule } = await import(
        pathToFileURL(path.join(extension, 'tools/aynayn-datalog/dist/compiler.js')).href);
    const source = fs.readFileSync(path.join(__dirname, '../prototype/msa-unconditional.pl'), 'utf8');
    const ir = compileToIR(source);
    const runtime = pathToFileURL(path.join(extension, 'tools/aynayn-datalog/dist/runtime.js')).href;
    const generated = emitJavaScriptModule(ir, { runtimeModule: runtime });
    const program = await import('data:text/javascript;base64,' + Buffer.from(generated).toString('base64'));
    const engine = program.createEngine();
    const atom = value => ({ kind: 'string', value: String(value) });
    const number = value => ({ kind: 'number', value });
    const fact = (predicate, ...args) => ({
        predicate,
        args: args.map(value => typeof value === 'number' ? number(value) : atom(value))
    });
    const samples = [
        'بالكتاب', 'كالكتاب', 'وبالكتاب', 'فكالكتاب', 'أبالكتاب', 'أوبالكتاب',
        'بكتاب', 'ككتاب', 'بالعربي', 'بالكتابِ', 'للشمس', 'وَللكتابِ',
        'كتاب', 'كبير', 'باب', 'بالوعة', 'بالغون', 'باسم', 'بكم', 'بها',
        'بَالعربي', 'بُالكتاب', 'بْالكتاب', 'بّالكتاب', 'كِالكتاب', 'كُالكتاب',
        'الليمون', 'اللَيمون', 'وبالليمون', 'اَللَّيْمُونُ', 'اللْيمون',
        'ليمون', 'لليمون', 'الذي', 'الشمس', 'الدركي', 'الشْمس', 'القمر', 'التقى'
    ];
    const parsed = [];
    const facts = [];
    for (const [wordId, text] of samples.entries()) {
        const word = parser.parseWord(text);
        const analysis = morphology.analyzeArabicWord(word);
        parsed.push({ text, word, analysis });
        const articleAnalysisCount = analysis.analyses.length || analysis.articleCandidates.length;
        for (let analysisId = 0; analysisId < articleAnalysisCount; analysisId++) {
            facts.push(fact('article_analysis_id', wordId, analysisId));
            if (analysis.article?.sharedLam === false) {
                facts.push(fact('analysis_article_split', wordId, analysisId, analysis.article.stemIndex));
            }
        }
        if (analysis.article?.sharedLam === false && analysis.article.sunLetter) {
            facts.push(fact('sun_letter', wordId, analysis.article.stemIndex));
        }
        for (const [analysisId, candidate] of analysis.analyses.entries()) {
            facts.push(fact('prefix_analysis_id', wordId, analysisId));
            for (const segment of candidate.prefixSegments || []) {
                if (segment.kind !== 'preposition' || !segment.confirmed ||
                    !['ب', 'ك', 'ل'].includes(segment.letter)) continue;
                facts.push(fact('analysis_bound_preposition', wordId, analysisId,
                    segment.index, segment.vowel === 'kasrah' ? 'i' : 'a'));
            }
        }
        for (const [position, character] of [...word].entries()) {
            const a = character.attributes;
            if (!a.shadda) facts.push(fact('no_shadda', wordId, position));
            if (!a.sukoon) facts.push(fact('no_sukun', wordId, position));
            if (!a.vowels) facts.push(fact('no_vowel', wordId, position));
            if (!a.tanwin) facts.push(fact('no_tanwin', wordId, position));
            if (!a.a_dead_mother) facts.push(fact('no_dead_mother', wordId, position));
            if (!a.silent_letter) facts.push(fact('no_silent_letter', wordId, position));
        }
    }
    engine.applyChanges({ insert: facts });
    const key = (word, position) => word + ':' + position;
    const datalogArticle = new Set(engine.query('recover_article_shadda(Word, Stem)')
        .map(row => key(row.bindings.Word.value, row.bindings.Stem.value)));
    const datalogPrefix = new Map(engine.query('recover_bound_preposition_vowel(Word, Position, Vowel)')
        .map(row => [key(row.bindings.Word.value, row.bindings.Position.value), row.bindings.Vowel.value]));
    const jsArticle = new Set(), jsPrefix = new Map();
    for (const [wordId, { word }] of parsed.entries()) {
        recovery.recoverArticleShadda(word);
        recovery.recoverBoundPrepositionVowels(word);
        for (const [position, character] of [...word].entries()) {
            const marks = character.attributes.modifiers.filter(mark => mark.source === 'unconditional');
            if (marks.some(mark => mark.character === 'ّ')) jsArticle.add(key(wordId, position));
            const vowel = marks.find(mark => mark.attributes?.kasrah || mark.attributes?.fatha);
            if (vowel) jsPrefix.set(key(wordId, position), vowel.attributes.kasrah ? 'i' : 'a');
        }
    }
    assert.deepEqual([...datalogArticle].sort(), [...jsArticle].sort(),
        'Datalog article-shadda actions must match current JS recovery');
    assert.deepEqual([...datalogPrefix].sort(), [...jsPrefix].sort(),
        'Datalog bound-prefix actions must match current JS recovery');
    console.log(JSON.stringify({
        words: samples.length,
        morphologyAnalyses: facts.filter(f => f.predicate === 'prefix_analysis_id').length,
        articleShaddaActions: datalogArticle.size,
        boundPrepositionVowelActions: datalogPrefix.size,
        jsDatalogParity: 'passed'
    }));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
