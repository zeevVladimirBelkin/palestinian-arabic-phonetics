# SPDX-License-Identifier: MPL-2.0
import unittest
from scripts.analyze import align, agreement, words

class Alignment(unittest.TestCase):
    def test_short_vowel(self):
        x=align("مِلِح","מִלֵח")
        self.assertEqual(x[1][:3],("ل","i","e"))

    def test_conflicting_skeleton(self):
        self.assertIsNone(align("مِلِح","מִלֵך"))

    def test_vowel_audit(self):
        self.assertTrue(agreement("mileh","מִלֵח"))
        self.assertFalse(agreement("milih","מִלֵח"))

    def test_word_boundary(self):
        self.assertEqual(words("مِلِح، زِيت.","ar"),["مِلِح","زِيت"])

if __name__=="__main__":
    unittest.main()
