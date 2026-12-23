// SPDX-License-Identifier: MPL-2.0
'use strict';
const fs = require('node:fs');
const { analyzePalestinianWord, normalizePalestinianForm } = require('./palestinian-morphology.cjs');
const rows = fs.readFileSync('build/shams-morphology.jsonl', 'utf8').trim().split(/\r?\n/u).filter(Boolean).map(JSON.parse).filter(r => r.part === 'dev');
const VOWELS = new Set(Array.from('aeiouāēīōūə'));
const LONG = new Set(Array.from('āēīōū'));
const clean = value => String(value).normalize('NFC').toLowerCase().replace(/^[\p{P}\s]+|[\p{P}\s]+$/gu, '');
const records = [];
const syntaxCoverage = { alignedSegments: 0, tokens: 0, nodesWithRole: 0, dependencyRoleTokens: 0 };
function flatten(node, role, out) {
  if (!node || typeof node !== 'object') return;
  if (Number.isInteger(node.start) && Number.isInteger(node.end)) out.push({ start: node.start, end: node.end, role: role || 'root', pos: node.partOfSpeech || 'unknown', features: node.features || {} });
  for (const dep of node.dependents || []) flatten(dep.node, dep.role, out);
}
for (const row of rows) {
  const latin = row.translit.trim().split(/\s+/u).map(clean);
  if (latin.length !== row.forms.length) continue;
  syntaxCoverage.alignedSegments++;
  const nodes = [];
  for (const tree of row.trees || []) {
    for (const root of tree.trees || []) flatten(root, 'root', nodes);
    for (const fragment of tree.fragments || []) for (const root of fragment.trees || []) flatten(root, 'fragment-root', nodes);
  }
  for (let i = 0; i < row.forms.length; i++) {
    const form = row.forms[i];
    const word = form.word.normalize('NFC');
    const dialect = analyzePalestinianWord(word);
    const lex = dialect.candidates[0] || {};
    const morph = lex.morphology || { lemma: lex.lemma || '', pos: lex.pos || 'unknown', features: lex.features || {}, provenance: lex.provenance || 'none' };
    const matchedNodes = nodes.filter(n => n.start === form.start && n.end === form.end);
    const roles = [...new Set(matchedNodes.map(n => n.role))];
    const syntaxRole = roles.length === 1 ? roles[0] : roles.length ? 'ambiguous' : 'unparsed';
    if (roles.length) syntaxCoverage.nodesWithRole++;
    if (roles.length && !['root','fragment-root','ambiguous'].includes(syntaxRole)) syntaxCoverage.dependencyRoleTokens++;
    syntaxCoverage.tokens++;
    const chars = Array.from(latin[i]);
    const vowelPositions = [];
    for (let j = 0; j < chars.length; j++) if (VOWELS.has(chars[j])) vowelPositions.push(j);
    const consonants = chars.map((c, j) => VOWELS.has(c) || c === 'ʾ' || c === "'" ? null : { c, j }).filter(Boolean);
    for (let vi = 0; vi < vowelPositions.length; vi++) {
      const j = vowelPositions[vi];
      const left = [...consonants].reverse().find(x => x.j < j)?.c || '#';
      const right = consonants.find(x => x.j > j)?.c || '#';
      const features = morph.features || {};
      const possessor = features.possessor;
      const suffixType = possessor && vi === vowelPositions.length - 1 ? 'possessive-suffix' : features.inflectsForGender && vi === vowelPositions.length - 1 ? 'feminine-ending' : 'stem';
      records.push({
        word, latin: latin[i], vowel: chars[j], isLong: LONG.has(chars[j]),
        left, right, vowelOrdinal: vi === 0 ? 'first' : vi === vowelPositions.length - 1 ? 'last' : 'middle',
        wordPosition: j === 0 ? 'initial' : j === chars.length - 1 ? 'final' : 'medial',
        wordLength: Array.from(word).filter(c => /\p{L}/u.test(c)).length,
        vowelCount: vowelPositions.length, lexPos: morph.pos || 'unknown',
        root: features.root || 'unknown', derivation: features.derivation || 'none',
        suffixType, person: possessor?.person || features.person || 'none',
        number: possessor?.number || features.number || 'none',
        gender: possessor?.gender || features.gender || 'none',
        syntaxRole, syntaxDependencyRole: ['root','fragment-root','ambiguous'].includes(syntaxRole) ? 'unknown' : syntaxRole, syntaxPos: matchedNodes.length === 1 ? matchedNodes[0].pos : 'unknown',
        analyzerStatus: form.status
      });
    }
  }
}
function entropy(values) {
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) || 0) + 1);
  return -[...counts.values()].reduce((sum, n) => { const p = n / values.length; return sum + p * Math.log2(p); }, 0);
}
function association(field) {
  const groups = new Map();
  for (const row of records) {
    const key = row[field];
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row.vowel);
  }
  const base = entropy(records.map(r => r.vowel));
  const conditional = [...groups.values()].reduce((sum, values) => sum + values.length / records.length * entropy(values), 0);
  const detail = [...groups].filter(([, values]) => values.length >= 12).map(([key, values]) => {
    const c = new Map(); for (const v of values) c.set(v, (c.get(v) || 0) + 1);
    return { key, n: values.length, topVowels: [...c].sort((a,b) => b[1]-a[1]).slice(0,6), longVowelShare: +([...c].filter(([v]) => LONG.has(v)).reduce((s,[,n]) => s+n,0) / values.length).toFixed(3) };
  }).sort((a,b) => b.n-a.n);
  return { categories: groups.size, conditionalEntropyReductionBits: +(base - conditional).toFixed(3), groups: detail };
}
const fields = ['left','right','vowelOrdinal','wordPosition','wordLength','vowelCount','lexPos','root','derivation','suffixType','person','number','gender','syntaxRole','syntaxDependencyRole','syntaxPos','analyzerStatus'];
const report = {
  scope: 'SHAMS dev only. Word references are aligned by token index only for segments with equal Arabic and Latin token counts. Root/grammar features come only from the curated dialect lexicon; MSA parser outputs are kept as a diagnostic status, not treated as gold.',
  segments: syntaxCoverage.alignedSegments, tokens: syntaxCoverage.tokens, vowelObservations: records.length,
  syntaxNodesWithRole: syntaxCoverage.nodesWithRole, syntaxDependencyRoleTokens: syntaxCoverage.dependencyRoleTokens, syntaxDependencyRoleCoveragePercent: +(100*syntaxCoverage.dependencyRoleTokens/Math.max(1,syntaxCoverage.tokens)).toFixed(2), syntaxRoleCoveragePercent: +(100*syntaxCoverage.nodesWithRole/Math.max(1,syntaxCoverage.tokens)).toFixed(2),
  baselineVowelEntropyBits: +entropy(records.map(r => r.vowel)).toFixed(3),
  associations: Object.fromEntries(fields.map(field => [field, association(field)]))
};
fs.writeFileSync('build/shams-phonetic-feature-associations.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify({ segments: report.segments, tokens: report.tokens, vowelObservations: report.vowelObservations, syntaxNodesWithRole: report.syntaxNodesWithRole, syntaxDependencyRoleTokens: report.syntaxDependencyRoleTokens, syntaxDependencyRoleCoveragePercent: report.syntaxDependencyRoleCoveragePercent, syntaxRoleCoveragePercent: report.syntaxRoleCoveragePercent, baselineVowelEntropyBits: report.baselineVowelEntropyBits, associations: Object.fromEntries(fields.map(f => [f, { gain: report.associations[f].conditionalEntropyReductionBits, top: report.associations[f].groups.slice(0,5) }])) }, null, 2));

