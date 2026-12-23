# SPDX-License-Identifier: MPL-2.0
"""Aggregate-only inventory and quality audit for the local Maknuune TSV."""
import argparse, collections, csv, hashlib, json, re, unicodedata
from pathlib import Path

CAPHI_COVER = {'Q','D','J','Z','T','S','Z.','D.','K'}
ARABIC_MARKS = {'fatha':'\u064e','kasra':'\u0650','damma':'\u064f','sukun':'\u0652','shadda':'\u0651','tanwin_fath':'\u064b','tanwin_damm':'\u064c','tanwin_kasr':'\u064d','dagger_alif':'\u0670'}

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--input',default='data/maknuune-v1.0.1/maknuune-v1.0.1.tsv')
    ap.add_argument('--output',default='build/maknuune-analysis.json')
    a=ap.parse_args(); src=Path(a.input)
    digest=hashlib.sha256(src.read_bytes()).hexdigest()
    with src.open(encoding='utf-8-sig',newline='') as f: rows=list(csv.DictReader(f,delimiter='\t'))
    fields=list(rows[0]) if rows else []
    counts=collections.Counter(); distinct=collections.defaultdict(set)
    marks=collections.Counter(); marked_letters=collections.Counter(); caphi=collections.Counter(); caphi_rows=collections.Counter()
    analyses=collections.Counter(); pos=collections.Counter(); sources=collections.Counter(); annotators=collections.Counter()
    form_caps=collections.defaultdict(set); form_analyses=collections.defaultdict(set)
    phrase_rows=0; examples=0; rows_with_marks=0; rows_with_caphi=0; arabic_letters=0; letters_with_vowels=0; caphi_cover_rows=0; phrase_tag_rows=0
    short_vowels=collections.Counter(); long_vowels=collections.Counter()
    for r in rows:
        for k in ['ID','ROOT','LEMMA','LEMMA_SEARCH','FORM','FORM_BW','CAPHI++','ANALYSIS']:
            distinct[k].add(r.get(k,'') or '')
        form=r['FORM']; normalized=unicodedata.normalize('NFC',form)
        if re.search(r'\s',normalized.strip()): phrase_rows+=1
        if 'PHRASE' in r['ANALYSIS']: phrase_tag_rows+=1
        if r['EXAMPLE_USAGE']: examples+=1
        if r['SOURCE']: sources[r['SOURCE']]+=1
        if r['ANNOTATOR']: annotators[r['ANNOTATOR']]+=1
        analysis=r['ANALYSIS']; analyses[analysis]+=1; pos[analysis.split(':',1)[0]]+=1
        caphi_tokens=r['CAPHI++'].split()
        if caphi_tokens:
            rows_with_caphi+=1
            caphi_rows['contains_word_boundary']+=int('#' in caphi_tokens)
            caphi_rows['contains_cover_symbol']+=int(any(t in CAPHI_COVER for t in caphi_tokens))
        for token in caphi_tokens:
            caphi[token]+=1
            if token in {'a','i','u','e','o'}: short_vowels[token]+=1
            if token in {'aa','ii','uu','ee','oo'}: long_vowels[token]+=1
        has_mark=False
        for ch in normalized:
            if ch in ARABIC_MARKS.values():
                name=next(k for k,v in ARABIC_MARKS.items() if v==ch); marks[name]+=1; has_mark=True
        if has_mark: rows_with_marks+=1
        # Count Arabic base letters carrying at least one vowel/zero-width mark.
        chars=list(normalized)
        for i,ch in enumerate(chars):
            if '\u0621' <= ch <= '\u064a':
                arabic_letters+=1
                j=i+1
                bundle=''
                while j < len(chars) and unicodedata.category(chars[j]).startswith('M'):
                    bundle+=chars[j]; j+=1
                if bundle:
                    marked_letters[bundle]+=1
                    if any(c in bundle for c in ['\u064e','\u0650','\u064f','\u0652','\u064b','\u064c','\u064d','\u0670']): letters_with_vowels+=1
        form_caps[normalized].add(r['CAPHI++'])
        form_analyses[normalized].add(analysis)
    duplicate_forms={k:v for k,v in form_caps.items() if len(v)>1}
    duplicate_analysis={k:v for k,v in form_analyses.items() if len(v)>1}
    unique_forms=len(form_caps)
    report={
      'source':{'name':'Maknuune Palestinian Arabic Lexicon','version':'1.0.1','url':'https://sites.google.com/nyu.edu/palestine-lexicon','license':'CC BY-SA 4.0','sha256':digest},
      'inventory':{'rows':len(rows),'unique_ids':len(distinct['ID']),'unique_roots':len(distinct['ROOT']),'unique_lemmas':len(distinct['LEMMA']),'unique_lemma_search_forms':len(distinct['LEMMA_SEARCH']),'unique_forms':unique_forms,'unique_analyses':len(distinct['ANALYSIS']),'rows_with_whitespace_in_form':phrase_rows,'whitespace_form_percent':round(100*phrase_rows/max(1,len(rows)),2),'rows_tagged_as_phrase':phrase_tag_rows,'phrase_tag_percent':round(100*phrase_tag_rows/max(1,len(rows)),2),'rows_with_examples':examples,'rows_with_source_location':sum(sources.values()),'source_location_values':len(sources),'annotators':dict(annotators)},
      'orthography':{'rows_with_any_arabic_diacritic':rows_with_marks,'rows_without_arabic_diacritic':len(rows)-rows_with_marks,'mark_codepoint_counts':dict(marks),'marked_letter_bundles':dict(marked_letters),'arabic_base_letter_observations':arabic_letters,'base_letters_with_vowel_or_sukun_mark':letters_with_vowels,'base_letter_mark_rate':round(letters_with_vowels/max(1,arabic_letters),4)},
      'phonology':{'rows_with_CAPHI':rows_with_caphi,'CAPHI_token_counts':dict(caphi.most_common()),'short_vowel_token_counts':dict(short_vowels),'long_vowel_token_counts':dict(long_vowels),'rows_with_cover_symbols':caphi_rows['contains_cover_symbol'],'cover_symbol_token_counts':{k:v for k,v in caphi.items() if k in CAPHI_COVER}},
      'morphology':{'top_POS_families':dict(pos.most_common()),'top_analyses':dict(analyses.most_common(30))},
      'geography':{'rows_with_source':sum(sources.values()),'source_values':dict(sources.most_common()),'coverage_note':'SOURCE is populated for only a small subset; missing SOURCE does not mean geographically neutral.'},
      'ambiguity':{'forms_with_multiple_CAPHI_transcriptions':len(duplicate_forms),'forms_with_multiple_analyses':len(duplicate_analysis),'duplicate_form_rows':len(rows)-unique_forms},
      'interpretation':{'CAPHI_note':'CAPHI++ is a keyboard-accessible phonological transcription inventory inspired by IPA/ARPABET, not literal IPA. Uppercase cover symbols encode sets of variants across Palestinian subdialects.','limitations':['Lexicon entries are not a balanced speech corpus.','Rows include inflectional forms, phrases and collocations; do not treat rows as independent utterances.','CAPHI++ cover symbols deliberately collapse regional phonetic variants.','Geographic metadata is sparse.','Arabic diacritics are orthographic annotations and do not necessarily encode all surface phonetic detail.','No raw entry text or example sentence is copied into this aggregate report.']}
    }
    out=Path(a.output);out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    print(json.dumps({k:report[k] for k in ['source','inventory','orthography','phonology','ambiguity']},ensure_ascii=False,indent=2))
if __name__=='__main__': main()
