// SPDX-License-Identifier: MPL-2.0
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { analyzePalestinianWord } = require('./palestinian-morphology.cjs');
const input = process.argv[2] || path.resolve(__dirname, '../build/shams-morphology.jsonl');
const rows = fs.readFileSync(input, 'utf8').trim().split(/\r?\n/u).filter(Boolean).map(JSON.parse);
const report = {};
for (const part of ['dev', 'holdout']) {
    const counts = { tokens: 0, lexical: 0, candidate: 0, unknown: 0 };
    const cross = {};
    const rescued = new Map();
    for (const row of rows.filter(item => item.part === part)) for (const form of row.forms) {
        const result = analyzePalestinianWord(form.word);
        counts.tokens++;
        counts[result.status] = (counts[result.status] || 0) + 1;
        const key = `${form.status}->${result.status}`;
        cross[key] = (cross[key] || 0) + 1;
        if (form.status === 'unknown' && result.status === 'lexical') rescued.set(form.word, (rescued.get(form.word) || 0) + 1);
    }
    report[part] = {
        ...counts,
        recognizedOrCandidate: counts.lexical + counts.candidate,
        coveragePercent: +(100 * (counts.lexical + counts.candidate) / counts.tokens).toFixed(2),
        statusCrossTab: cross,
        frequentLexicalRecoveries: [...rescued].sort((a,b) => b[1]-a[1]).slice(0, 30)
    };
}
fs.writeFileSync('build/palestinian-layer-evaluation.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
