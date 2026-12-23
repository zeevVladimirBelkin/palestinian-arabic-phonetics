// SPDX-License-Identifier: MPL-2.0
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { analyzePalestinianWord } = require('../scripts/palestinian-morphology.cjs');

test('recognizes high-frequency Palestinian closed-class forms', () => {
    assert.equal(analyzePalestinianWord('مِش').candidates[0].pos, 'particle');
    assert.equal(analyzePalestinianWord('هَلَّأ').candidates[0].gloss, 'now');
    assert.equal(analyzePalestinianWord('بِدِّي').candidates[0].pos, 'verb');
});

test('high-confidence lexical entry overrides a spurious pattern parse', () => {
    const result = analyzePalestinianWord('كَثِير');
    assert.equal(result.status, 'lexical');
    assert.equal(result.candidates[0].precedence, 'overrides-pattern-only');
    assert.deepEqual(result.candidates[0].segmentation, ['كثير']);
});

test('does not force an unverified root or POS onto unknown dialect forms', () => {
    const result = analyzePalestinianWord('بِحَاولُوا');
    assert.equal(result.status, 'candidate');
    assert.equal(result.candidates[0].confidence, 'low');
    assert.equal(result.candidates[0].pos, 'unknown');
    assert.deepEqual(result.candidates[0].segmentation, ['ب', 'حاول', 'وا']);
});

test('preserves person prefix and feminine ending as a low-confidence candidate', () => {
    const result = analyzePalestinianWord('بِتِعمَلِي');
    assert.equal(result.status, 'candidate');
    assert.equal(result.candidates[0].confidence, 'low');
    assert.deepEqual(result.candidates[0].segmentation, ['ب', 'ت', 'عمل', 'ي']);
});

test('does not strip ambiguous one-letter prepositions', () => {
    const result = analyzePalestinianWord('كَثِير');
    assert.deepEqual(result.candidates[0].segmentation, ['كثير']);
});

test('uses dialect lexical categories instead of spurious MSA pattern POS', () => {
    assert.equal(analyzePalestinianWord('كِيف').candidates[0].pos, 'adverb');
    assert.equal(analyzePalestinianWord('هَاي').candidates[0].pos, 'pronoun');
    assert.equal(analyzePalestinianWord('كثِير').candidates[0].pos, 'adverb');
});

test('retains explicit lemma and person features for possessive forms', () => {
    const result = analyzePalestinianWord('عَلِيهَا');
    assert.equal(result.candidates[0].lemma, 'على');
    assert.equal(result.candidates[0].features.possessor.person, 3);
    assert.equal(result.candidates[0].features.possessor.gender, 'feminine');
    assert.equal(result.candidates[0].features.morphemes[1].type, 'possessive-pronoun');
});

test('curated participles use reviewed roots rather than MSA pattern guesses', () => {
    assert.equal(analyzePalestinianWord('مَوجُود').candidates[0].features.root, 'وجد');
    assert.equal(analyzePalestinianWord('مَطلُوب').candidates[0].features.root, 'طلب');
    assert.equal(analyzePalestinianWord('مَزْبُوط').candidates[0].features.root, 'زبط');
});

