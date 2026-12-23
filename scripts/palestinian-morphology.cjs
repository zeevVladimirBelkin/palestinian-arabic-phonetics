// SPDX-License-Identifier: MPL-2.0
'use strict';

const MARKS = /[\u064B-\u065F\u0670\u0640]/gu;
const norm = value => String(value ?? '').normalize('NFC').replace(MARKS, '').replace(/[أإآٱ]/gu, 'ا').replace(/ى/gu, 'ي');

// Closed-class and high-frequency Palestinian forms. These are lexical
// hypotheses, not a complete dialect dictionary. Keep provenance explicit.
const LEXICON = new Map();
function add(forms, pos, gloss, confidence = 'high', details = {}) {
    for (const form of forms.split(/\s+/u)) {
        LEXICON.set(norm(form), {
            pos, gloss, confidence, source: 'curated-palestinian-lexicon',
            lemma: details.lemma || norm(form),
            features: details.features || {},
            provenance: details.provenance || 'curated-dialect-entry'
        });
    }
}
add('مش', 'particle', 'negation / copular negation');
add('هلأ هلا هلق', 'adverb', 'now');
add('بدي بدّي', 'verb', 'want; need (1sg)', 'high');
add('بدك بدّك', 'verb', 'want; need (2sg)', 'high');
add('بدها بدّها', 'verb', 'want; need (3sg feminine)', 'high');
add('بدنا بدّنا', 'verb', 'want; need (1pl)', 'high');
add('بدهم بدّهم', 'verb', 'want; need (3pl)', 'high');
add('عندو عنده', 'preposition', 'at his place / he has');
add('عندها', 'preposition', 'at her place / she has');
add('عندهم', 'preposition', 'at their place / they have');
add('عنا', 'preposition', 'at our place / we have');
add('عندي', 'preposition', 'at my place / I have');
add('عندك', 'preposition', 'at your place / you have');
add('منيح منيحة منيح', 'adjective', 'good / well');
add('كتير كثير', 'adverb', 'very / much', 'high');
add('إيش ايش شو', 'pronoun', 'what');
add('ليش', 'adverb', 'why');
add('وين', 'adverb', 'where');
add('هيك', 'adverb', 'like this / so');
add('لسا لسه', 'adverb', 'still / yet');
add('هيني هينا', 'particle', 'here I am / here we are');
// Frequent function words and colloquial discourse forms observed in SHAMS dev.
add('في فِي', 'preposition', 'in / at');
add('من مِن', 'preposition', 'from');
add('على عَلَى', 'preposition', 'on / about');
add('عن عَن', 'preposition', 'about / from');
add('مع مَع', 'preposition', 'with');
add('ما مَا', 'particle', 'what / negation (context-dependent)', 'medium');
add('أو او', 'conjunction', 'or');
add('هذا هاذا', 'pronoun', 'this (masculine demonstrative)');
add('أنا انا', 'pronoun', 'I');
add('إحنا احنا', 'pronoun', 'we');
add('إنو انو إنّه انه', 'conjunction', 'that (complementizer)');
add('اللي', 'pronoun', 'relative pronoun / that which');
add('إشي اشي', 'noun', 'thing');
add('بس', 'particle', 'but / only / just (context-dependent)', 'medium');
add('يعني', 'verb', 'means / I mean (context-dependent)', 'medium');
add('جدا', 'adverb', 'very');
add('كمان', 'adverb', 'also / again');
add('كان', 'verb', 'was');
add('مثلا', 'adverb', 'for example');
add('فيه', 'particle', 'there is / in it (context-dependent)', 'medium');
add('طبعا', 'adverb', 'of course');

// Reviewed frequent Palestinian forms: lexical facts, not MSA-derived roots.
// SHAMS is attestation evidence only; its raw alignments stay local.
add('في فِي', 'preposition', 'in / at', 'high', { lemma: 'في', features: { cliticHost: true } });
add('على عَلَى', 'preposition', 'on / about', 'high', { lemma: 'على', features: { cliticHost: true } });
add('من مِن', 'preposition', 'from', 'high', { lemma: 'من', features: { cliticHost: true } });
add('عن عَن', 'preposition', 'about / from', 'high', { lemma: 'عن', features: { cliticHost: true } });
add('مع مَع', 'preposition', 'with', 'high', { lemma: 'مع', features: { cliticHost: true } });
add('أو او', 'conjunction', 'or', 'high', { lemma: 'أو' });
add('أنا انا', 'pronoun', 'first-person singular', 'high', { lemma: 'أنا', features: { person: 1, number: 'singular' } });
add('إحنا احنا', 'pronoun', 'first-person plural', 'high', { lemma: 'إحنا', features: { person: 1, number: 'plural' } });
add('هذا هاذا', 'pronoun', 'this (masculine demonstrative)', 'high', { lemma: 'هذا', features: { deixis: 'proximal', gender: 'masculine', number: 'singular' } });
add('هاي هاذي', 'pronoun', 'this (feminine demonstrative)', 'high', { lemma: 'هاي', features: { deixis: 'proximal', gender: 'feminine', number: 'singular' } });
add('اللي إللي', 'pronoun', 'relative pronoun', 'high', { lemma: 'اللي', features: { clauseRole: 'relative' } });
add('إنو انو إنه انه', 'complementizer', 'that (complementizer)', 'high', { lemma: 'إنو' });
add('شو', 'pronoun', 'what (interrogative)', 'high', { lemma: 'شو', features: { interrogative: true } });
add('كيف', 'adverb', 'how (interrogative)', 'high', { lemma: 'كيف', features: { interrogative: true } });
add('قديش', 'adverb', 'how much / how many', 'high', { lemma: 'قديش', features: { interrogative: true } });
add('وين', 'adverb', 'where (interrogative)', 'high', { lemma: 'وين', features: { interrogative: true } });
add('عشان', 'preposition', 'because of / for', 'medium', { lemma: 'عشان', features: { contextSensitive: true } });
add('لسا لسه', 'adverb', 'still / yet', 'high', { lemma: 'لسا' });
add('كمان', 'adverb', 'also / again', 'high', { lemma: 'كمان' });
add('إشي اشي', 'noun', 'thing', 'high', { lemma: 'إشي', features: { gender: 'masculine' } });
add('ناس', 'noun', 'people', 'high', { lemma: 'ناس', features: { number: 'plural' } });
add('كتير كثير', 'adverb', 'very / much', 'high', { lemma: 'كتير' });
add('منيح منيحة', 'adjective', 'good / well', 'high', { lemma: 'منيح', features: { inflectsForGender: true } });
add('حلو حلوة', 'adjective', 'good / nice / sweet', 'high', { lemma: 'حلو', features: { inflectsForGender: true } });
add('موجود موجودة موجوده', 'adjective', 'present / available', 'high', { lemma: 'موجود', features: { root: 'وجد', template: 'مَفْعُول', derivation: 'passive-participle', inflectsForGender: true } });
add('مطلوب مطلوبة', 'adjective', 'required / wanted', 'high', { lemma: 'مطلوب', features: { root: 'طلب', template: 'مَفْعُول', derivation: 'passive-participle', inflectsForGender: true } });
add('موضوع', 'noun', 'subject / topic', 'high', { lemma: 'موضوع', features: { root: 'وضع', template: 'مَفْعُول', derivation: 'maṣdar' } });
add('موجود', 'adjective', 'present / available', 'high', { lemma: 'موجود', features: { root: 'وجد', template: 'مَفْعُول', derivation: 'passive-participle' } });
add('مطلوب', 'adjective', 'required / wanted', 'high', { lemma: 'مطلوب', features: { root: 'طلب', template: 'مَفْعُول', derivation: 'passive-participle' } });
add('محدود', 'adjective', 'limited', 'high', { lemma: 'محدود', features: { root: 'حدد', template: 'مَفْعُول', derivation: 'passive-participle' } });
add('معروف', 'adjective', 'known', 'high', { lemma: 'معروف', features: { root: 'عرف', template: 'مَفْعُول', derivation: 'passive-participle' } });
add('محفوظ', 'adjective', 'preserved', 'high', { lemma: 'محفوظ', features: { root: 'حفظ', template: 'مَفْعُول', derivation: 'passive-participle' } });
add('مظبوط', 'adjective', 'correct / proper', 'high', { lemma: 'مظبوط', features: { root: 'ضبط', template: 'مَفْعُول', derivation: 'passive-participle' } });
add('مزبوط', 'adjective', 'correct / proper', 'high', { lemma: 'مزبوط', features: { root: 'زبط', template: 'مَفْعُول', derivation: 'passive-participle' } });
add('كان', 'verb', 'was (3sg masculine perfect)', 'high', { lemma: 'كان', features: { root: 'كون', template: 'فَال', aspect: 'perfect', person: 3, gender: 'masculine', number: 'singular' } });
add('صار', 'verb', 'became (3sg masculine perfect)', 'high', { lemma: 'صار', features: { root: 'صير', template: 'فَال', aspect: 'perfect', person: 3, gender: 'masculine', number: 'singular' } });
add('كثير', 'adverb', 'very / much', 'high', { lemma: 'كثير', features: { root: 'كثر', template: 'فَعِيل' } });
add('كبير', 'adjective', 'big / large', 'high', { lemma: 'كبير', features: { root: 'كبر', template: 'فَعِيل' } });
add('قادر', 'adjective', 'able / capable', 'high', { lemma: 'قادر', features: { root: 'قدر', template: 'فَاعِل', derivation: 'active-participle' } });
add('صاحب', 'noun', 'owner / companion', 'high', { lemma: 'صاحب', features: { root: 'صحب', template: 'فَاعِل', derivation: 'active-participle' } });
add('طالع', 'participle', 'going out / appearing', 'high', { lemma: 'طالع', features: { root: 'طلع', template: 'فَاعِل', derivation: 'active-participle' } });
add('والد', 'noun', 'father / parent', 'high', { lemma: 'والد', features: { root: 'ولد', template: 'فَاعِل', derivation: 'active-participle' } });
add('عارف', 'adjective', 'knowing / aware', 'high', { lemma: 'عارف', features: { root: 'عرف', template: 'فَاعِل', derivation: 'active-participle' } });

add('عنا', 'preposition', 'at our place / we have', 'high', { lemma: 'عند', features: { root: 'عند', possessor: { person: 1, number: 'plural' }, morphemes: [{ lemma: 'عند', surface: 'ع', type: 'preposition' }, { lemma: 'نا', surface: 'نا', type: 'possessive-pronoun' }] }, provenance: 'curated-dialect-inflection' });
add('عندي', 'preposition', 'at my place / I have', 'high', { lemma: 'عند', features: { root: 'عند', possessor: { person: 1, number: 'singular' }, morphemes: [{ lemma: 'عند', surface: 'عند', type: 'preposition' }, { lemma: 'ي', surface: 'ي', type: 'possessive-pronoun' }] }, provenance: 'curated-dialect-inflection' });
add('عندك', 'preposition', 'at your place / you have', 'high', { lemma: 'عند', features: { root: 'عند', possessor: { person: 2, number: 'singular' }, morphemes: [{ lemma: 'عند', surface: 'عند', type: 'preposition' }, { lemma: 'ك', surface: 'ك', type: 'possessive-pronoun' }] }, provenance: 'curated-dialect-inflection' });
add('عندو عنده', 'preposition', 'at his place / he has', 'high', { lemma: 'عند', features: { root: 'عند', possessor: { person: 3, number: 'singular', gender: 'masculine' }, morphemes: [{ lemma: 'عند', surface: 'عند', type: 'preposition' }, { lemma: 'ه', surface: 'و/ه', type: 'possessive-pronoun' }] }, provenance: 'curated-dialect-inflection' });
add('عندها', 'preposition', 'at her place / she has', 'high', { lemma: 'عند', features: { root: 'عند', possessor: { person: 3, number: 'singular', gender: 'feminine' }, morphemes: [{ lemma: 'عند', surface: 'عند', type: 'preposition' }, { lemma: 'ها', surface: 'ها', type: 'possessive-pronoun' }] }, provenance: 'curated-dialect-inflection' });
add('عندهم', 'preposition', 'at their place / they have', 'high', { lemma: 'عند', features: { root: 'عند', possessor: { person: 3, number: 'plural' }, morphemes: [{ lemma: 'عند', surface: 'عند', type: 'preposition' }, { lemma: 'هم', surface: 'هم', type: 'possessive-pronoun' }] }, provenance: 'curated-dialect-inflection' });
add('عليه', 'preposition', 'on him / about it', 'high', { lemma: 'على', features: { root: 'على', possessor: { person: 3, number: 'singular', gender: 'masculine' }, morphemes: [{ lemma: 'على', surface: 'علي', type: 'preposition' }, { lemma: 'ه', surface: 'ه', type: 'possessive-pronoun' }] }, provenance: 'curated-dialect-inflection' });
add('عليها', 'preposition', 'on her / about it', 'high', { lemma: 'على', features: { root: 'على', possessor: { person: 3, number: 'singular', gender: 'feminine' }, morphemes: [{ lemma: 'على', surface: 'علي', type: 'preposition' }, { lemma: 'ها', surface: 'ها', type: 'possessive-pronoun' }] }, provenance: 'curated-dialect-inflection' });
add('عليهم', 'preposition', 'on them / about them', 'high', { lemma: 'على', features: { root: 'على', possessor: { person: 3, number: 'plural' }, morphemes: [{ lemma: 'على', surface: 'علي', type: 'preposition' }, { lemma: 'هم', surface: 'هم', type: 'possessive-pronoun' }] }, provenance: 'curated-dialect-inflection' });
add('فيه', 'preposition', 'in it / there is', 'medium', { lemma: 'في', features: { possessor: { person: 3, number: 'singular', gender: 'masculine' }, contextSensitive: true, morphemes: [{ lemma: 'في', surface: 'في', type: 'preposition' }, { lemma: 'ه', surface: 'ه', type: 'possessive-pronoun' }] }, provenance: 'curated-dialect-inflection' });
add('فيها', 'preposition', 'in her / in it', 'high', { lemma: 'في', features: { possessor: { person: 3, number: 'singular', gender: 'feminine' }, morphemes: [{ lemma: 'في', surface: 'في', type: 'preposition' }, { lemma: 'ها', surface: 'ها', type: 'possessive-pronoun' }] }, provenance: 'curated-dialect-inflection' });
add('بدي بدّي', 'verb', 'want / need (1sg)', 'high', { lemma: 'بدّ', features: { person: 1, number: 'singular', modality: 'desiderative' } });
add('بدك بدّك', 'verb', 'want / need (2sg)', 'high', { lemma: 'بدّ', features: { person: 2, number: 'singular', modality: 'desiderative' } });
add('بدو بدّه', 'verb', 'want / need (3sg masculine)', 'high', { lemma: 'بدّ', features: { person: 3, number: 'singular', gender: 'masculine', modality: 'desiderative' } });
add('بدها بدّها', 'verb', 'want / need (3sg feminine)', 'high', { lemma: 'بدّ', features: { person: 3, number: 'singular', gender: 'feminine', modality: 'desiderative' } });
add('بدنا بدّنا', 'verb', 'want / need (1pl)', 'high', { lemma: 'بدّ', features: { person: 1, number: 'plural', modality: 'desiderative' } });
add('بدهم بدّهم', 'verb', 'want / need (3pl)', 'high', { lemma: 'بدّ', features: { person: 3, number: 'plural', modality: 'desiderative' } });

const SUFFIXES = ['ياتهم', 'ياتها', 'ياتنا', 'هما', 'كما', 'كم', 'كن', 'هم', 'هن', 'ها', 'نا', 'ني', 'ه', 'ك', 'ي'];
const CONJUNCTIONS = ['و', 'ف'];
const PREPOSITIONS = ['ب', 'ك', 'ل'];

function analyzePalestinianWord(input) {
    const original = String(input ?? '').normalize('NFC');
    const bare = norm(original);
    if (!bare || !/[\u0621-\u064A]/u.test(bare)) return { status: 'not-arabic', original, candidates: [] };

    const lexical = LEXICON.get(bare);
    if (lexical) return { status: 'lexical', original, normalized: bare, candidates: [{ ...lexical, precedence: lexical.confidence === 'high' ? 'overrides-pattern-only' : 'contextual-candidate', segmentation: [bare], boundaries: [], morphology: { lemma: lexical.lemma, pos: lexical.pos, features: lexical.features, provenance: lexical.provenance } }] };

    const candidates = [];
    const push = (kind, parts, confidence, detail) => candidates.push({
        pos: 'unknown', kind, confidence, source: 'conservative-clitic-rules',
        segmentation: parts, boundaries: parts.slice(0, -1).map((_, i) => parts.slice(0, i + 1).join('').length), detail
    });

    // Conjunction + a known lexical item is safe enough to segment.
    for (const c of CONJUNCTIONS) {
        if (bare.startsWith(c) && LEXICON.has(bare.slice(c.length))) {
            push('conjunction+lexeme', [c, bare.slice(c.length)], 'high', 'Attached conjunction before curated lexical item');
        }
    }

    // Recognize attached pronouns only when the remaining stem is itself
    // known, or when a conjunction can first be peeled to a known stem.
    for (const suffix of SUFFIXES) {
        if (!bare.endsWith(suffix) || bare.length <= suffix.length + 1) continue;
        const stem = bare.slice(0, -suffix.length);
        if (LEXICON.has(stem)) push('lexeme+pronoun', [stem, suffix], 'high', 'Known lexical stem with bound pronoun');
    }

    // Palestinian imperfect prefix is reported as a possible boundary only;
    // no root or POS is inferred. Require a sufficiently long remainder.
    const inflected = /^(ب)([نتأي]?)(.+?)(وا|ي|ون|ين|نا)$/u.exec(bare);
    if (inflected && inflected[3].length >= 2) {
        push('imperfect-inflection-candidate', [inflected[1], inflected[2], inflected[3], inflected[4]].filter(Boolean), 'low', 'Possible b- imperfect marker, optional person prefix and dialectal inflection; requires lexical/context validation');
    } else {
        const imperfect = /^(ب)([نتأي])(.{2,})$/u.exec(bare);
        if (imperfect) push('imperfect-prefix-candidate', [imperfect[1], imperfect[2], imperfect[3]], 'low', 'Possible b- imperfect marker plus person prefix; requires lexical/context validation');
    }

    // One-letter prepositions are deliberately not stripped in isolation:
    // forms such as كثير demonstrate severe false-positive risk.
    return {
        status: candidates.length ? 'candidate' : 'unknown', original, normalized: bare,
        candidates: candidates.sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a.confidence] - ({ high: 0, medium: 1, low: 2 }[b.confidence])))
    };
}

module.exports = { analyzePalestinianWord, normalizePalestinianForm: norm, getPalestinianLexicon: () => [...LEXICON.entries()].map(([form, entry]) => ({ form, ...entry })) };



