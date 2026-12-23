# SPDX-License-Identifier: MPL-2.0
import runpy
import unittest

schema = runpy.run_path('scripts/upgrade-training-schema.py')
aligner = runpy.run_path('scripts/align-maknuune.py')


class ArticlePolicyTests(unittest.TestCase):
    def test_article_initial(self):
        self.assertEqual(schema['article_indices']('\u0627\u0644\u0634\u0645\u0633'), {0, 1})

    def test_article_after_prefix(self):
        self.assertEqual(schema['article_indices']('\u0648\u0627\u0644\u0634\u0645\u0633'), {1, 2})

    def test_non_article(self):
        self.assertEqual(schema['article_indices']('\u0628\u0627\u0628'), set())

    def test_article_labels_are_rule_owned(self):
        record = {
            'source': 'maknuune',
            'graphemes': [
                {'letter': '\u0627', 'phonetic_vowel': 'a', 'vowel_length': 'short', 'realization': 'vowel'},
                {'letter': '\u0644', 'phonetic_vowel': None, 'vowel_length': None, 'realization': 'consonant'},
                {'letter': '\u0634', 'phonetic_vowel': 'a', 'vowel_length': 'short', 'realization': 'consonant'},
            ],
        }
        graphemes = schema['upgrade'](record)['graphemes']
        self.assertFalse(graphemes[0]['realization_supervised'])
        self.assertFalse(graphemes[1]['realization_supervised'])
        self.assertFalse(graphemes[0]['vowel_quality_supervised'])
        self.assertTrue(graphemes[2]['vowel_quality_supervised'])

    def test_prefix_article_is_detected(self):
        self.assertEqual(schema['article_indices']('\u0628\u0627\u0644\u0643\u062a\u0627\u0628'), {1, 2})

    def test_ta_marbuta_policy(self):
        record = {
            'source': 'maknuune',
            'graphemes': [
                {'letter': '\u0643', 'phonetic_vowel': 'a', 'vowel_length': 'short', 'realization': 'consonant'},
                {'letter': '\u0629', 'phonetic_vowel': None, 'vowel_length': None, 'realization': 'silent'},
            ],
        }
        graphemes = schema['upgrade'](record)['graphemes']
        self.assertTrue(graphemes[0]['vowel_quality_supervised'])
        self.assertFalse(graphemes[1]['realization_supervised'])


class ArticleAlignmentTests(unittest.TestCase):
    def test_solar_article_assimilation(self):
        paths = aligner['align']('\u0628\u0650\u0627\u0644\u0631\u064e\u0651\u0627\u0633', 'b i r r aa s'.split())
        self.assertEqual(len(paths), 1)
        kinds = [item[3] for item in paths[0]]
        self.assertIn('article-alif-silent', kinds)
        self.assertIn('article-lam-silent', kinds)

    def test_moon_article_keeps_lam(self):
        paths = aligner['align']('\u0628\u0650\u0627\u0644\u0652\u0643\u064e\u0644\u064e\u0627\u0645', 'b i l k a l aa m'.split())
        self.assertEqual(len(paths), 1)
        self.assertIn('explicit', [item[3] for item in paths[0]])


if __name__ == '__main__':
    unittest.main()
