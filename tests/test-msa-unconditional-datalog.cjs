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
const { pathToFileURL } = require('node:url');

async function main() {
    const root = path.resolve(__dirname, '../../..');
    const extension = path.join(root, 'web_extension');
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
        predicate, args: args.map(value => typeof value === 'number' ? number(value) : atom(value))
    });
    const facts = [
        // Article: all morphology alternatives agree on a separate lam.
        fact('article_analysis_id', 10, 0), fact('article_analysis_id', 10, 1),
        fact('analysis_article_split', 10, 0, 2), fact('analysis_article_split', 10, 1, 2),
        fact('sun_letter', 10, 2), fact('no_shadda', 10, 2), fact('no_sukun', 10, 2),
        // One analysis lacks the article split.
        fact('article_analysis_id', 11, 0), fact('article_analysis_id', 11, 1),
        fact('analysis_article_split', 11, 0, 2),
        fact('sun_letter', 11, 2), fact('no_shadda', 11, 2), fact('no_sukun', 11, 2),
        // The onset is not solar.
        fact('article_analysis_id', 12, 0), fact('analysis_article_split', 12, 0, 2),
        fact('no_shadda', 12, 2), fact('no_sukun', 12, 2),
        // Written sukun blocks article shadda.
        fact('article_analysis_id', 13, 0), fact('analysis_article_split', 13, 0, 2),
        fact('sun_letter', 13, 2), fact('no_shadda', 13, 2),
        // Bound prefix: all analyses agree on the same position and /i/.
        fact('prefix_analysis_id', 20, 0), fact('prefix_analysis_id', 20, 1),
        fact('analysis_bound_preposition', 20, 0, 0, 'i'),
        fact('analysis_bound_preposition', 20, 1, 0, 'i'),
        fact('no_vowel', 20, 0), fact('no_tanwin', 20, 0), fact('no_shadda', 20, 0),
        fact('no_dead_mother', 20, 0), fact('no_silent_letter', 20, 0),
        // One analysis lacks the prefix.
        fact('prefix_analysis_id', 21, 0), fact('prefix_analysis_id', 21, 1),
        fact('analysis_bound_preposition', 21, 0, 0, 'i'),
        fact('no_vowel', 21, 0), fact('no_tanwin', 21, 0), fact('no_shadda', 21, 0),
        fact('no_dead_mother', 21, 0), fact('no_silent_letter', 21, 0),
        // Analyses disagree on vowel quality.
        fact('prefix_analysis_id', 22, 0), fact('prefix_analysis_id', 22, 1),
        fact('analysis_bound_preposition', 22, 0, 0, 'i'),
        fact('analysis_bound_preposition', 22, 1, 0, 'a'),
        fact('no_vowel', 22, 0), fact('no_tanwin', 22, 0), fact('no_shadda', 22, 0),
        fact('no_dead_mother', 22, 0), fact('no_silent_letter', 22, 0),
        // Each remaining case omits one required character-state fact.
        fact('prefix_analysis_id', 23, 0), fact('analysis_bound_preposition', 23, 0, 0, 'i'),
        fact('no_tanwin', 23, 0), fact('no_shadda', 23, 0), fact('no_dead_mother', 23, 0), fact('no_silent_letter', 23, 0),
        fact('prefix_analysis_id', 24, 0), fact('analysis_bound_preposition', 24, 0, 0, 'i'),
        fact('no_vowel', 24, 0), fact('no_shadda', 24, 0), fact('no_dead_mother', 24, 0), fact('no_silent_letter', 24, 0),
        fact('prefix_analysis_id', 25, 0), fact('analysis_bound_preposition', 25, 0, 0, 'i'),
        fact('no_vowel', 25, 0), fact('no_tanwin', 25, 0), fact('no_dead_mother', 25, 0), fact('no_silent_letter', 25, 0),
        fact('prefix_analysis_id', 26, 0), fact('analysis_bound_preposition', 26, 0, 0, 'i'),
        fact('no_vowel', 26, 0), fact('no_tanwin', 26, 0), fact('no_shadda', 26, 0), fact('no_silent_letter', 26, 0),
        fact('prefix_analysis_id', 27, 0), fact('analysis_bound_preposition', 27, 0, 0, 'i'),
        fact('no_vowel', 27, 0), fact('no_tanwin', 27, 0), fact('no_shadda', 27, 0), fact('no_dead_mother', 27, 0)
    ];
    engine.applyChanges({ insert: facts });
    const articles = engine.query('recover_article_shadda(Word, Stem)')
        .map(row => [row.bindings.Word.value, row.bindings.Stem.value]);
    const prepositions = engine.query('recover_bound_preposition_vowel(Word, Position, Vowel)')
        .map(row => [row.bindings.Word.value, row.bindings.Position.value, row.bindings.Vowel.value]);
    assert.deepEqual(articles, [[10, 2]]);
    assert.deepEqual(prepositions, [[20, 0, 'i']]);
    console.log(JSON.stringify({
        clauses: ir.clauses.length,
        articleShaddaActions: articles,
        boundPrepositionVowelActions: prepositions,
        morphologyConsensusCases: 4,
        characterGuardCases: 5,
        status: 'passed'
    }));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
