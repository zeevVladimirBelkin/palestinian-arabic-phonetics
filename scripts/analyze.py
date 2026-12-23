# SPDX-License-Identifier: MPL-2.0
"""Extract Levanti pseudo-labels; strict grapheme alignment, no SHAMS input."""
import argparse
import csv
import hashlib
import json
import re
import unicodedata as ud
from collections import Counter, defaultdict
from pathlib import Path

REVISION = "ae684866be5ba6bdc23bc0bb99f755cae42b9680"
SHA256 = "b1945feaa70d3e02cce67e8ac6b3d4b1197e950f323896c93efcf7c235dfd950"
# Arabic letters to Hebrew orthographic graphemes (not phonetic equivalence).
MAP = dict(zip("ابتجحخدذرزسشصضطظعغفقكلمنهوي", 
               ["א","ב","ת","ג'","ח","ח'","ד","ד'","ר","ז","ס","ש","צ","צ'","ט","ט'","ע","ע'","פ","ק","כ","ל","מ","נ","ה","ו","י"]))
MAP.update({c:"א" for c in "أإآءؤئٱ"})
MAP.update({"ى":"א","ة":"ה","ث":"ת'"})
FINAL = str.maketrans("ךםןףץ","כמנפצ")
AR_V = {"َ":"a","ِ":"i","ُ":"u","ْ":"0","ً":"an","ٍ":"in","ٌ":"un"}
HE_V = {"ַ":"a","ִ":"i","ֻ":"u","ֵ":"e","ֹ":"o","ְ":"0"}
MARK = lambda c: ud.category(c).startswith("M")

def words(text, script):
    text = ud.normalize("NFC", text).replace("’","'").replace("׳","'").replace("ـ","")
    pattern = {"ar":r"[\u0621-\u063a\u0641-\u064a\u064b-\u065f\u0670\u0671]+",
               "he":r"[\u05d0-\u05ea\u05b0-\u05bd\u05bf-\u05c2\u05c4\u05c5\u0651']+",
               "lat":r"[A-Za-z']+"}[script]
    return [w for w in re.findall(pattern,text) if any(c.isalpha() for c in w)]

def graphemes(word):
    result=[]
    for c in word:
        if MARK(c) or c=="'":
            if not result: return []
            result[-1]+=c
        else: result.append(c)
    return result

def base(g): return "".join(c for c in g if not MARK(c))
def vowel(g, mapping):
    found=[mapping[c] for c in g if c in mapping]
    return found[0] if len(found)==1 else "_" if not found else "?"

def align(ar, he):
    a,h=graphemes(ar),graphemes(he.translate(FINAL))
    if not a or len(a)!=len(h): return None
    out=[]
    for x,y in zip(a,h):
        b=base(x); t=base(y)
        if MAP.get(b)!=t: return None
        av,hv=vowel(x,AR_V),vowel(y,HE_V)
        if "?" in (av,hv): return None
        out.append((b,av,hv,"ّ" in x,"ّ" in y))
    return out

def agreement(lat,he):
    # Exact non-a vowel count and ordering audit. Latin a encodes both alef/ayin
    # and vowel, hence not comparable. Uppercase O encodes o, case elsewhere
    # often denotes gemination; no independent phonetic reference is implied.
    l=[c.lower() for c in lat if c.lower() in "eiou"]
    h=[HE_V[c] for c in he if c in HE_V and HE_V[c] in "eiou"]
    return l==h

def dump(path,obj):
    path.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+"\n",encoding="utf8")

def run(source,root):
    with source.open("rb") as f: sha=hashlib.file_digest(f,"sha256").hexdigest()
    if sha != SHA256: raise ValueError(f"Unexpected source SHA-256: {sha}")
    counts=Counter(); contexts=defaultdict(Counter); examples=defaultdict(Counter)
    signatures=defaultdict(Counter); transitions=Counter()
    build=root/"build"; build.mkdir(exist_ok=True)
    data=root/"data"; data.mkdir(exist_ok=True)
    with source.open(encoding="utf-8-sig",newline="") as f, (build/"aligned.jsonl").open("w",encoding="utf8") as out:
        for row_id,r in enumerate(csv.DictReader(f),1):
            if r["dialect"]!="Palestinian": continue
            counts["palestinian"]+=1
            if not all(r[k] for k in ("diacritized","english_translit_EXP","hebrew_taatik_EXP")): continue
            counts["annotated"]+=1
            counts["synthetic" if r["synthesized"]=="True" else "human"]+=1
            a,h,l=(words(r[k],s) for k,s in (("diacritized","ar"),("hebrew_taatik_EXP","he"),("english_translit_EXP","lat")))
            counts["arabic_tokens"]+=len(a)
            if len(a)!=len(h) or len(a)!=len(l):
                counts["rejected_sentence_token_count"]+=1; continue
            counts["token_count_matched_sentences"]+=1
            pairs=[]
            for aw,hw,lw in zip(a,h,l):
                counts["paired_tokens"]+=1
                if not agreement(lw,hw):
                    counts["rejected_vowel_disagreement"]+=1; continue
                columns=align(aw,hw)
                if columns is None:
                    counts["rejected_graphemes"]+=1; continue
                counts["aligned_tokens"]+=1
                pairs.append({"ar":aw,"he":hw,"lat":lw,"alignment":columns})
                letters="".join(c[0] for c in columns)
                signature="".join(c[1] if c[1] in "aiu" else "-" for c in columns)
                target="".join(c[2] if c[2] in "aeiou" else "-" for c in columns)
                signatures[(letters,signature)][target]+=1
                for i,(b,av,hv,ag,hg) in enumerate(columns):
                    p=columns[i-1][0] if i else "#"
                    n=columns[i+1][0] if i+1<len(columns) else "#"
                    loc="final" if n=="#" else "initial" if p=="#" else "medial"
                    transitions[(av,hv)]+=1
                    # Keep explicit short-point contexts separate from potential matres.
                    if av not in ("a","i","u"): continue
                    mater=n in "اويى"
                    key=(av,loc,b,p,n,"mater" if mater else "no-mater","gem" if ag else "plain")
                    contexts[key][hv]+=1
                    if hv!=av: examples[(av,hv)][aw]+=1
            if pairs: out.write(json.dumps({"csv_row":row_id,"tokens":pairs},ensure_ascii=False)+"\n")
    result={"source":{"revision":REVISION,"sha256":sha,"license":"CC-BY-SA-4.0"},"counts":dict(counts),"transitions":[[a,b,n] for (a,b),n in transitions.most_common()],"top_changed_forms":{a+">"+b:c.most_common(20) for (a,b),c in examples.items()}}
    dump(data/"alignment-summary.json",result)
    dump(data/"context-counts.json",[{"context":k,"counts":dict(v)} for k,v in sorted(contexts.items())])
    dump(build/"word-signatures.json",[{"letters":k[0],"source":k[1],"targets":dict(v)} for k,v in sorted(signatures.items())])
    print(json.dumps(result["counts"],ensure_ascii=False)); print(result["transitions"][:25])

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--csv",type=Path,default=Path("../levanti/dataset/levanti_v1.csv"))
    p.add_argument("--root",type=Path,default=Path(__file__).resolve().parents[1])
    args=p.parse_args()
    run(args.csv,args.root)
