// SPDX-License-Identifier: MPL-2.0
'use strict';
const fs = require('node:fs');
const { analyzePalestinianWord, normalizePalestinianForm } = require('./palestinian-morphology.cjs');
const pairs = JSON.parse(fs.readFileSync('../levanti/shams-urban-dev-alignment.json', 'utf8')).pairs;
const rows = fs.readFileSync('build/shams-morphology.jsonl', 'utf8').trim().split(/\r?\n/u).filter(Boolean).map(JSON.parse).filter(r => r.part === 'dev');
const forms = new Map();
for (const row of rows) for (const form of row.forms) {
  const key = normalizePalestinianForm(form.word);
  if (!forms.has(key)) forms.set(key, []);
  forms.get(key).push(form);
}
const POS_MAP = {
  preposition: new Set(['preposition']), pronoun: new Set(['pronoun']),
  noun: new Set(['noun', 'participle']), adjective: new Set(['adjective', 'participle']),
  verb: new Set(['verb']), adverb: new Set(['adverb']),
  conjunction: new Set(['conjunction']), complementizer: new Set(['conjunction', 'particle'])
};
const report = {
  scope: 'SHAMS urban Palestinian development subset. Curated lexical entries are project hypotheses; MSA analyses are not gold. Repeated word spellings are consolidated across available analyzer records.',
  pairs: pairs.length, matched: 0, lexical: 0, highConfidenceOverrides: 0,
  patternBearingTokens: 0, patternCandidates: 0, patternCompatible: 0, patternRejected: 0, patternUnresolved: 0,
  posConflicts: 0, rootConflicts: 0, byPattern: {},
  examples: { compatible: [], rejected: [], unresolved: [], posConflicts: [], rootConflicts: [] }
};
for (const pair of pairs) {
  const variants = forms.get(normalizePalestinianForm(pair.ar));
  if (!variants?.length) continue;
  const statuses = [...new Set(variants.map(x => x.status))];
  const analyses = [...new Map(variants.flatMap(x => x.analyses || []).map(a => [JSON.stringify(a), a])).values()];
  const form = { status: statuses.length === 1 ? statuses[0] : 'ambiguous', analyses, lemmas: [...new Set(variants.flatMap(x => x.lemmas || []))] };
  report.matched++;
  const dialect = analyzePalestinianWord(pair.ar);
  const lex = dialect.candidates[0] || {};
  const msa = form.analyses || [];
  const patterns = [...new Set(msa.map(a => a.pattern).filter(Boolean))];
  const roots = [...new Set(msa.map(a => a.root).filter(Boolean))];
  const msaPos = [...new Set(msa.map(a => a.grammar?.pos).filter(Boolean))];
  const evidence = [...new Set(msa.flatMap(a => a.evidence || []))];
  const highLex = dialect.status === 'lexical' && lex.confidence === 'high';
  const allowed = POS_MAP[lex.pos];
  const posConflict = highLex && allowed && msaPos.length && msaPos.every(pos => !allowed.has(pos));
  const knownRoot = lex.features?.root || lex.morphology?.features?.root;
  const rootConflict = highLex && knownRoot && roots.length && !roots.some(root => normalizePalestinianForm(root) === normalizePalestinianForm(knownRoot));
  const lexicalTemplate = lex.features?.template || null;
  const closedClass = ['preposition','pronoun','adverb','conjunction','complementizer','particle'].includes(lex.pos);
  const compatiblePatterns = patterns.filter(pattern => highLex && lexicalTemplate === pattern);
  const rejectedPatterns = patterns.filter(pattern => highLex && lexicalTemplate !== pattern && (Boolean(lexicalTemplate) || posConflict || closedClass));
  const unresolvedPatterns = patterns.filter(pattern => !compatiblePatterns.includes(pattern) && !rejectedPatterns.includes(pattern));
  if (dialect.status === 'lexical') report.lexical++;
  if (highLex) report.highConfidenceOverrides++;
  if (patterns.length) report.patternBearingTokens++;
  report.patternCandidates += patterns.length;
  report.patternCompatible += compatiblePatterns.length;
  report.patternRejected += rejectedPatterns.length;
  report.patternUnresolved += unresolvedPatterns.length;
  if (compatiblePatterns.length && report.examples.compatible.length < 60) report.examples.compatible.push({ word: pair.ar, pattern: compatiblePatterns, lexicalTemplate, dialectPos: lex.pos });
  if (rejectedPatterns.length && report.examples.rejected.length < 60) report.examples.rejected.push({ word: pair.ar, pattern: rejectedPatterns, lexicalTemplate, msaPos, dialectPos: lex.pos, evidence });
  if (unresolvedPatterns.length && report.examples.unresolved.length < 60) report.examples.unresolved.push({ word: pair.ar, pattern: unresolvedPatterns, msaPos, dialectPos: highLex ? lex.pos : 'unreviewed' });
  if (posConflict) {
    report.posConflicts++;
    if (report.examples.posConflicts.length < 60) report.examples.posConflicts.push({ word: pair.ar, msaPos, dialectPos: lex.pos, patterns });
  }
  if (rootConflict) {
    report.rootConflicts++;
    if (report.examples.rootConflicts.length < 60) report.examples.rootConflicts.push({ word: pair.ar, knownRoot, msaRoots: roots, patterns });
  }
  for (const pattern of patterns) {
    const group = report.byPattern[pattern] ||= { tokens: 0, uniqueWords: new Set(), curatedLexical: 0, compatible: 0, rejected: 0, unresolved: 0, posConflict: 0, rootConflict: 0, evidence: {} };
    group.tokens++;
    group.uniqueWords.add(normalizePalestinianForm(pair.ar));
    if (dialect.status === 'lexical') group.curatedLexical++;
    if (compatiblePatterns.includes(pattern)) group.compatible++;
    if (rejectedPatterns.includes(pattern)) group.rejected++;
    if (unresolvedPatterns.includes(pattern)) group.unresolved++;
    if (posConflict) group.posConflict++;
    if (rootConflict) group.rootConflict++;
    for (const item of evidence) group.evidence[item] = (group.evidence[item] || 0) + 1;
  }
}
for (const group of Object.values(report.byPattern)) group.uniqueWords = group.uniqueWords.size;
report.byPattern = Object.fromEntries(Object.entries(report.byPattern).sort((a, b) => b[1].tokens - a[1].tokens));
report.lexiconCoveragePercent = +(100 * report.lexical / Math.max(1, report.matched)).toFixed(2);
report.patternRejectedPercent = +(100 * report.patternRejected / Math.max(1, report.patternCandidates)).toFixed(2);
report.patternCompatiblePercent = +(100 * report.patternCompatible / Math.max(1, report.patternCandidates)).toFixed(2);
report.patternUnresolvedPercent = +(100 * report.patternUnresolved / Math.max(1, report.patternCandidates)).toFixed(2);
report.rootConflictUniqueWords = new Set(report.examples.rootConflicts.map(x => normalizePalestinianForm(x.word))).size;
fs.writeFileSync('build/shams-morphology-pattern-audit.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify({ ...report, examples: undefined }, null, 2));
