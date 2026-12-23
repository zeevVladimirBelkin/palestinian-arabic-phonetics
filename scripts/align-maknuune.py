# SPDX-License-Identifier: MPL-2.0
"""Conservative exact grapheme-to-CAPHI alignment; no learned substitutions."""
import csv, json, re, unicodedata as u
from collections import Counter, defaultdict
from pathlib import Path
from functools import lru_cache
MAP=dict(zip("ابتثجحخدذرزسشصضطظعغفقكلمنهوي",["2","b","t","th","J","7","kh","d","dh","r","z","s","sh","s.","D.","t.","Z.","3","gh","f","Q","K","l","m","n","h","w","y"]))
for c in "أإؤئء": MAP[c]="2"
ALT={"ق":{"q","g","k","2","Q"},"ك":{"k","K","tsh"},"ج":{"J","j","dj","g"},"ث":{"th","t","s","T","S"},"ذ":{"dh","d","z","D","Z"},"ض":{"D.","d.","dh."},"ظ":{"Z.","z.","dh.","D."}}
V={"َ":("a",),"ِ":("i","e"),"ُ":("u","o"),"ْ":("",)}
LONG={"a":"aa","i":"ii","e":"ee","u":"uu","o":"oo"}
COVER=set("Q J K T S D Z D. Z.".split())
def graphemes(s):
    out=[]
    for c in u.normalize("NFC",s):
        if u.category(c).startswith("M"):
            if not out:return []
            out[-1]+=c
        else:out.append(c)
    return out
def compatible(expected, actual):
    return expected==actual or (("||" in actual or "II" in actual) and expected in actual.replace("II","||").split("||")) or (expected in ("a","aa") and actual==expected+".")

def align(word, phones, relaxed=False):
    gs=graphemes(word); p=tuple(phones)
    if not gs:return []
    bare=''.join(g[0] for g in gs)
    article={i for i in range(min(3,len(gs)-2)) if bare[i:i+2]=='\u0627\u0644' and all(c in '\u0648\u0641\u0628\u0643' for c in bare[:i])}
    sun=set('\u062a\u062b\u062f\u0630\u0631\u0632\u0633\u0634\u0635\u0636\u0637\u0638\u0644\u0646')
    @lru_cache(None)
    def walk(i,j):
        if i==len(gs):return [()] if j==len(p) else []
        g=gs[i]; b=g[0]; marks=[V[c] for c in g[1:] if c in V]
        if len(marks)>1 or any(c not in V and c!="ّ" for c in g[1:]):return []
        opts=[]
        if i in article:
            for v in ('a','i','e'): opts.append((1,(v,),'initial-vowel'))
            if i>0: opts.append((1,(),'article-alif-silent'))
        if i-1 in article and i+1<len(gs) and bare[i+1] in sun:
            # Require a doubled following consonant in the reference.
            if j+1<len(p) and p[j]==p[j+1] and any(compatible(c,p[j]) for c in ALT.get(bare[i+1],{MAP.get(bare[i+1],'')})):
                opts.append((1,(),'article-lam-silent'))
        if i==0 and b in '\u0627\u0623\u0625' and marks:
            for v in marks[0]:
                if v: opts.append((1,(v,),'initial-vowel'))
        if b=="آ":opts.append((1,("2","aa"),"madda"))
        if b=="\u0647" and i==len(gs)-1 and not marks and i>0 and "\u064f" in gs[i-1]:opts.append((1,(),"suffix-h-silent"))
        if b=="\u0629" and i==len(gs)-1 and not marks:opts.append((1,(),"feminine-silent"))
        if b in MAP:
            cs=ALT.get(b,{MAP[b]})
            if b=="ا":cs=set()
            for c in sorted(cs):
                prefix=(c,c) if "ّ" in g else (c,)
                if i-2 in article and b in sun and j+1<len(p) and compatible(c,p[j]) and compatible(c,p[j+1]):
                    prefix=(c,c)
                for v in marks[0] if marks else (("", "a", "i", "u", "e", "o") if relaxed else ("",)):
                    opts.append((1,prefix+((v,) if v else ()),"explicit" if marks else ("inferred-vowel" if v else "bare")))
                    if v and i+1<len(gs) and gs[i+1] in ("ا","ى","ي","و"):
                        mater=gs[i+1][0]
                        if v=="a" and mater in "\u064a\u0648":
                            opts.append((2,prefix+("ee" if mater=="\u064a" else "oo",),"monophthong"))
                        if v in "uo" and mater=="\u0648":
                            opts.append((2,prefix+("o",),"final-short-o" if i+2==len(gs) else "medial-short-o"))
                        if (v=="a" and mater in "اى") or (v in "ie" and mater=="ي") or (v in "uo" and mater=="و"):
                            opts.append((2,prefix+(LONG[v],),"long"))
        # Orthographic feminine ending: preceding vowel already supplies e/a.
        result=[]
        for n,seq,kind in opts:
            if len(p[j:j+len(seq)])!=len(seq) or any(not compatible(x,y) for x,y in zip(seq,p[j:j+len(seq)])):continue
            for tail in walk(i+n,j+len(seq)):
                result.append(((i,n,p[j:j+len(seq)],kind),)+tail)
                if len(set(result))>=2:return list(dict.fromkeys(result))
        return list(dict.fromkeys(result))
    return walk(0,0)
def main():
    root=Path(__file__).resolve().parents[1]; src=root/"data/maknuune-v1.0.1/maknuune-v1.0.1.tsv"
    counts=Counter(); vowels=Counter(); bypos=defaultdict(Counter); transitions=Counter(); examples=defaultdict(list)
    out=root/"build/maknuune-aligned.jsonl"
    with src.open(encoding="utf-8-sig",newline="") as f,out.open("w",encoding="utf8") as o:
        for r in csv.DictReader(f,delimiter="\t"):
            w=r["FORM"]; p=r["CAPHI++"].split(); counts["rows"]+=1
            if not re.fullmatch(r"[\u0621-\u063a\u0641-\u0652\u0670]+",w) or "PHRASE" in r["ANALYSIS"] or "#" in p:counts["excluded_nonword"]+=1;continue
            counts["single"]+=1
            ambiguous=any(t in COVER or "||" in t or "II" in t for t in p)
            counts["regional_ambiguous"]+=ambiguous
            pos=r["ANALYSIS"].split(":")[0]; bypos[pos]["eligible"]+=1
            a=align(w,p)
            tier="strict"
            if not a:
                a=align(w,p,True);tier="inferred"
            status="unique" if len(a)==1 else "multiple" if a else "unmatched"
            counts[status]+=1;bypos[pos][status]+=1
            if status!="unique":continue
            counts["unique_regional_ambiguous" if ambiguous else "unique_no_cover"]+=1
            counts[tier+"_unique"]+=1
            gs=graphemes(w)
            for i,n,seq,kind in a[0]:
                for v in seq:
                    if v in ("e","o","ee","oo"):
                        vowels[v]+=1
                        mark=next((c for c in gs[i][1:] if c in V),"")
                        transitions[(mark,v,kind)]+=1
                        if len(examples[v])<8:examples[v].append([w,p,gs[i:i+n]])
            o.write(json.dumps({"id":r["ID"],"form":w,"lemma":r["LEMMA"],"pos":pos,"phones":p,"regional_ambiguous":ambiguous,"tier":tier,"alignment":a[0]},ensure_ascii=False)+"\n")
    report={"counts":dict(counts),"vowels":dict(vowels),"transitions":[[list(k),v] for k,v in transitions.most_common()],"by_pos":dict(bypos),"examples":dict(examples)}
    (root/"build/maknuune-alignment-summary.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf8")
    print(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=="__main__":main()

