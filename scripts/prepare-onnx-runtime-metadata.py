# SPDX-License-Identifier: MPL-2.0
"""Export the selected checkpoint's vocabulary and label schema for the browser adapter."""
import json
from pathlib import Path

BUILD = Path('build')


def main():
    metadata = json.loads((BUILD / 'neural-tensors-meta.json').read_text(encoding='utf8'))
    runtime = {
        'schemaVersion': 1,
        'vocab': metadata['vocab'],
        'marks': metadata['marks'],
        'qualityLabels': [key for key, _ in sorted(metadata['quality'].items(), key=lambda item: item[1])],
        'lengthLabels': [key for key, _ in sorted(metadata['length'].items(), key=lambda item: item[1])],
        'realizationLabels': [key for key, _ in sorted(metadata['realization'].items(), key=lambda item: item[1])],
        'markCodePoints': {
            '064E': 'a', '064F': 'u', '0650': 'i', '0652': '0',
            '064B': 'an', '064D': 'in', '064C': 'un',
        },
        'shaddaCodePoint': '0651',
        'input': {
            'name': 'features',
            'dtype': 'int64',
            'shape': ['batch', 'sequence', 3],
            'channels': ['letter_id', 'orthographic_mark_id', 'shadda_flag'],
        },
        'outputs': ['vowel_quality', 'vowel_length', 'grapheme_realization'],
        'scope': 'Conditional word-level phonetic classification; no Arabic text is modified.',
    }
    destination = BUILD / 'runtime-metadata.json'
    destination.write_text(json.dumps(runtime, ensure_ascii=False, indent=2), encoding='utf8')
    print(json.dumps({'metadata': str(destination), 'schemaVersion': runtime['schemaVersion']}, indent=2))


if __name__ == '__main__':
    main()
