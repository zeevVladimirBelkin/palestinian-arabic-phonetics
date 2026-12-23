import runpy, unittest
from pathlib import Path
m=runpy.run_path(str(Path(__file__).resolve().parents[1]/'scripts/align-maknuune.py'))
class AlignmentTests(unittest.TestCase):
 def test_monophthongs(self):
  for w,p in [('\u0628\u064e\u0639\u0652\u062f\u064e\u064a\u0646','b a 3 d ee n'),('\u064a\u064e\u0648\u062e\u0650\u0630','y oo kh i D')]:
   self.assertEqual(len(m['align'](w,p.split())),1)
 def test_final_o(self):
  self.assertEqual(len(m['align']('\u0628\u0650\u062f\u0651\u064f\u0648','b i d d o'.split())),1)
 def test_missing_vs_sukun(self):
  self.assertFalse(m['align']('\u0628\u062a',['b','a','t']))
  self.assertTrue(m['align']('\u0628\u062a',['b','a','t'],True))
  self.assertFalse(m['align']('\u0628\u0652\u062a',['b','a','t'],True))
 def test_alternative(self):
  self.assertTrue(m['compatible']('q','q||k'))
  self.assertFalse(m['compatible']('b','q||k'))
 def test_emphatic(self):
  self.assertTrue(m['compatible']('aa','aa.'))

