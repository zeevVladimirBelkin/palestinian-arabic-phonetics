// SPDX-License-Identifier: MPL-2.0
'use strict';
const fs = require('node:fs');
const readline = require('node:readline');
const { createHash } = require('node:crypto');
const input = 'build/aligned.jsonl';
const output = 'build/levanti-hebrew-diacritizer-evaluation.json';
const modelOutput = 'build/levanti-hebrew-diacritizer-model.json';
const samples = [];
const stripMarks = s => Array.from(s.normalize('NFC')).filter(c => !/\p{M}/u.test(c) && c !== 'ـ').join('');
function hash(s) { return createHash('sha1').update(s).digest().readUInt32BE(0); }
function bucket(n) { return n <= 3 ? 'short' : n <= 6 ? 'medium' : 'long'; }
async function main() {
  const rl = readline.createInterface({ input: fs.createReadStream(input, { encoding: 'utf8' }), crlfDelay: Infinity });
  let sentences = 0, tokens = 0;
  for await (const line of rl) {
    const row = JSON.parse(line); sentences++;
    for (const token of row.tokens) {
      const letters = token.alignment.map(x => x[0]);
      const word = letters.join('');
      if (!word) continue;
      tokens++;
      const split = hash(word) % 5 === 0 ? 'test' : 'train';
      for (let i = 0; i < letters.length; i++) {
        const features = {
          letter: letters[i], left: letters[i - 1] || '#', right: letters[i + 1] || '#',
          left2: letters[i - 2] || '##', right2: letters[i + 2] || '##',
          position: i === 0 ? 'initial' : i === letters.length - 1 ? 'final' : 'medial',
          wordLength: bucket(letters.length), arabicMark: token.alignment[i][1], arabicShadda: token.alignment[i][3] ? 'yes' : 'no'
        };
        samples.push({ word, split, features, hebrew: token.alignment[i][2], arabic: token.alignment[i][1], hebrewShadda: token.alignment[i][4] ? 'yes' : 'no', arabicShadda: token.alignment[i][3] ? 'yes' : 'no' });
      }
    }
  }
  function train(data, label, fields) {
    const classes = new Map(), vocab = Object.fromEntries(fields.map(f => [f, new Set()]));
    for (const x of data) {
      if (!classes.has(x[label])) classes.set(x[label], { n: 0, features: Object.fromEntries(fields.map(f => [f, new Map()])) });
      const c = classes.get(x[label]); c.n++;
      for (const f of fields) { const v = String(x.features[f]); vocab[f].add(v); const m = c.features[f]; m.set(v, (m.get(v) || 0) + 1); }
    }
    return { classes: Object.fromEntries([...classes].map(([k, v]) => [k, { n: v.n, features: Object.fromEntries(fields.map(f => [f, Object.fromEntries(v.features[f])])) }])), vocab: Object.fromEntries(fields.map(f => [f, [...vocab[f]]])), fields, total: data.length };
  }
  function predict(model, features) {
    let best = null, bestScore = -Infinity;
    for (const [label, c] of Object.entries(model.classes)) {
      let score = Math.log((c.n + 1) / (model.total + Object.keys(model.classes).length));
      for (const f of model.fields) score += Math.log(((c.features[f][String(features[f])] || 0) + 1) / (c.n + model.vocab[f].length + 1));
      if (score > bestScore) { bestScore = score; best = label; }
    }
    return best;
  }
  function evaluate(trainSet, testSet, target, contextFields) {
    const baseline = train(trainSet, target, ['letter']);
    const context = train(trainSet, target, contextFields);
    const counts = new Map(), tp = new Map(), fp = new Map(), fn = new Map(), confusion = new Map();
    let baseCorrect = 0, contextCorrect = 0;
    for (const x of testSet) {
      const y = x[target], p0 = predict(baseline, x.features), p1 = predict(context, x.features);
      if (p0 === y) baseCorrect++;
      if (p1 === y) tp.set(y, (tp.get(y) || 0) + 1);
      else { fp.set(p1, (fp.get(p1) || 0) + 1); fn.set(y, (fn.get(y) || 0) + 1); }
      if (p1 === y) contextCorrect++;
      counts.set(y, (counts.get(y) || 0) + 1);
      const key = y + '>' + p1; confusion.set(key, (confusion.get(key) || 0) + 1);
    }
    const labels = [...counts.keys()];
    const classMetrics = Object.fromEntries(labels.map(k => {
      const t = tp.get(k) || 0, p = t / Math.max(1, t + (fp.get(k) || 0)), r = t / Math.max(1, t + (fn.get(k) || 0));
      return [k, { support: counts.get(k), precision: +p.toFixed(4), recall: +r.toFixed(4), f1: +(p + r ? 2 * p * r / (p + r) : 0).toFixed(4) }];
    }));
    const macroF1 = labels.reduce((sum, k) => sum + classMetrics[k].f1, 0) / Math.max(1, labels.length);
    const positives = labels.filter(x => x !== '_'); let t = 0, f = 0, n = 0;
    for (const k of positives) { t += tp.get(k) || 0; f += fp.get(k) || 0; n += fn.get(k) || 0; }
    const precision = t / Math.max(1, t + f), recall = t / Math.max(1, t + n);
    return {
      baselineAccuracy: +(baseCorrect / Math.max(1, testSet.length)).toFixed(4),
      contextAccuracy: +(contextCorrect / Math.max(1, testSet.length)).toFixed(4),
      macroF1: +macroF1.toFixed(4), markedPrecision: +precision.toFixed(4),
      markedRecall: +recall.toFixed(4), markedF1: +(2 * precision * recall / Math.max(0.0001, precision + recall)).toFixed(4),
      classes: Object.fromEntries(counts), classMetrics,
      largestConfusions: Object.fromEntries([...confusion].filter(([k]) => k.split('>')[0] !== k.split('>')[1]).sort((a,b)=>b[1]-a[1]).slice(0,20)),
      model: context
    };
  }
  const trainSet = samples.filter(x => x.split === 'train'), testSet = samples.filter(x => x.split === 'test');
  const contextFields = ['letter', 'left', 'right', 'left2', 'right2', 'position', 'wordLength'];
  const hebrew = evaluate(trainSet, testSet, 'hebrew', contextFields);
  const hebrewArabicMarkOnly = evaluate(trainSet, testSet, 'hebrew', ['arabicMark']);
  const hebrewWithArabicMarks = evaluate(trainSet, testSet, 'hebrew', [...contextFields, 'arabicMark']);
  const arabic = evaluate(trainSet, testSet, 'arabic', contextFields);
  const shadda = evaluate(trainSet, testSet, 'hebrewShadda', contextFields);
  const transition = new Map(), vowelCounts = new Map();
  for (const x of samples) { const k = x.arabic + '>' + x.hebrew; transition.set(k, (transition.get(k) || 0) + 1); vowelCounts.set(x.hebrew, (vowelCounts.get(x.hebrew) || 0) + 1); }
  const report = {
    source: 'Levanti Palestinian subset, revision ae684866be5ba6bdc23bc0bb99f755cae42b9680, CC BY-SA 4.0. All 113,780 annotated rows in this subset are marked synthetic by upstream metadata. Hebrew and Latin tiers are generated correlated pseudo-labels, not independent human or acoustic ground truth.',
    method: 'Character-level Naive Bayes. Input is unvocalized Arabic letter context only. Targets are Hebrew niqqud classes (a/e/i/o/u/sheva/no mark) and, separately, Arabic harakat from the same aligned records. Split 80/20 by normalized Arabic word type; no word spelling overlaps across train/test.',
    sentences, tokens, letterSamples: samples.length, trainSamples: trainSet.length, testSamples: testSet.length,
    trainWords: new Set(trainSet.map(x => x.word)).size, testWords: new Set(testSet.map(x => x.word)).size,
    hebrewTarget: { ...hebrew, model: undefined }, hebrewTargetWithArabicMarkOnly: { ...hebrewArabicMarkOnly, model: undefined }, hebrewTargetWithArabicMarkInput: { ...hebrewWithArabicMarks, model: undefined }, arabicTarget: { ...arabic, model: undefined }, shaddaTarget: { ...shadda, model: undefined },
    hebrewMarkCounts: Object.fromEntries(vowelCounts),
    arabicToHebrewTransitions: Object.fromEntries([...transition].sort((a, b) => b[1] - a[1]).slice(0, 30)),
    warning: 'The Arabic target reproduces the generated Arabic diacritics; the Hebrew target reproduces generated Hebrew pointing. Accuracy measures agreement with Levanti pseudo-labels only, not real spoken Palestinian pronunciation.'
  };
  fs.writeFileSync(output, JSON.stringify(report, null, 2));
  fs.writeFileSync(modelOutput, JSON.stringify({ source: report.source, method: report.method, hebrewVowelModel: hebrew.model, hebrewVowelModelWithArabicMarkOnly: hebrewArabicMarkOnly.model, hebrewVowelModelWithArabicMarks: hebrewWithArabicMarks.model, arabicHarakaModel: arabic.model, shaddaModel: shadda.model }, null, 2));
  console.log(JSON.stringify({ sentences, tokens, letterSamples: samples.length, trainSamples: trainSet.length, testSamples: testSet.length, trainWords: report.trainWords, testWords: report.testWords, hebrew: { baseline: hebrew.baselineAccuracy, context: hebrew.contextAccuracy, macroF1: hebrew.macroF1, markedF1: hebrew.markedF1, classes: hebrew.classes, classMetrics: hebrew.classMetrics, largestConfusions: hebrew.largestConfusions }, hebrewMarkOnly: { context: hebrewArabicMarkOnly.contextAccuracy, macroF1: hebrewArabicMarkOnly.macroF1, markedF1: hebrewArabicMarkOnly.markedF1 }, hebrewWithArabicMarks: { context: hebrewWithArabicMarks.contextAccuracy, macroF1: hebrewWithArabicMarks.macroF1, markedF1: hebrewWithArabicMarks.markedF1, classMetrics: hebrewWithArabicMarks.classMetrics }, arabic: { baseline: arabic.baselineAccuracy, context: arabic.contextAccuracy, macroF1: arabic.macroF1, markedF1: arabic.markedF1, classes: arabic.classes }, shadda: { baseline: shadda.baselineAccuracy, context: shadda.contextAccuracy, macroF1: shadda.macroF1, markedF1: shadda.markedF1 }, hebrewMarkCounts: report.hebrewMarkCounts, transitions: report.arabicToHebrewTransitions }, null, 2));
}
main().catch(e => { console.error(e); process.exitCode = 1; });
