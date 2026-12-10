import copy
from datetime import datetime
from pathlib import Path
import tempfile
import unittest

import original_reports as O
from research_feed import canonical, digest, SGT


HTML = b'''<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Historical earnings research</title><style>body{color:#222}</style></head>
<body><main><h1>Historical earnings research</h1><p>2020-01-02 08:01 SGT</p>
<h2 id="results">Results and risks</h2><p>A dated original report.</p>
<svg viewBox="0 0 10 10"><title>Chart title</title><path d="M0 0L10 10"/></svg>
<a href="#results">Results</a><a href="https://www.reuters.com/">Reuters source</a>
<button onclick="document.documentElement.dataset.theme='dark'">Theme</button>
</main></body></html>'''


def fixture(root, kind='daily', html=HTML):
    private = root / ('source-' + kind + '.html')
    private.write_bytes(html)
    rid = 'original-us-earnings-' + kind + '-2020-01-02'
    core = dict(id=rid, channel='earnings', edition_type=kind, date='2020-01-02',
                cutoff_sgt='2020-01-02T08:01+08:00', title='Historical earnings research',
                full_report_url='original-reports/' + rid + '/index.html',
                full_report_sha256=digest(html), bytes=len(html))
    review = dict(record_sha256=digest(canonical(core)), reviewer='Synthetic unit-test reviewer',
                  approved_at_sgt=datetime.now(SGT).isoformat(timespec='seconds'),
                  checks={k: True for k in O.CHECKS}, notes='Synthetic fixture only, not a real review.')
    return {'source_file': str(private), 'record': core, 'review': review}


class OriginalReportTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.site = self.root / 'site'
        (self.site / 'data').mkdir(parents=True)

    def tearDown(self):
        self.tmp.cleanup()

    def accept(self, entries):
        p = self.root / 'private-input.json'
        p.write_bytes(canonical({'documents': entries}))
        return O.accept(self.site, p)

    def test_exact_bytes_non_v3_and_same_date_types(self):
        daily = fixture(self.root)
        weekly = fixture(self.root, 'weekly', HTML.replace(b'A dated original', b'A dated weekly original'))
        result = self.accept([daily, weekly])
        self.assertEqual(result['accepted'], 2)
        manifest = O.validate_site(self.site)
        self.assertEqual(len(manifest['records']), 2)
        for source in (daily, weekly):
            path = self.site / source['record']['full_report_url']
            self.assertEqual(path.read_bytes(), Path(source['source_file']).read_bytes())
        self.assertEqual(self.accept([daily, weekly])['accepted'], 0)

    def test_compact_html_and_svg_title_do_not_rewrite_the_original(self):
        compact = HTML.replace(b'<head>', b'').replace(b'</head>', b'').replace(b'<body>', b'').replace(b'</body>', b'')
        entry = fixture(self.root, html=compact)
        self.accept([entry])
        self.assertEqual(O.OriginalHTML(compact.decode()).title, 'Historical earnings research')

    def test_modified_source_or_incomplete_review_is_rejected_before_copy(self):
        entry = fixture(self.root)
        Path(entry['source_file']).write_bytes(HTML + b'Changed')
        with self.assertRaisesRegex(ValueError, 'changed after review'):
            self.accept([entry])
        entry = fixture(self.root)
        entry['review']['checks']['public_boundaries'] = False
        with self.assertRaisesRegex(ValueError, 'not all been completed'):
            self.accept([entry])
        self.assertFalse((self.site / O.PREFIX).exists())

    def test_private_links_active_assets_and_script_network_rejected(self):
        cases = [HTML.replace(b'https://www.reuters.com/', b'https://chatgpt.com/c/private'),
                 HTML.replace(b'</main>', b'<script src="https://example.com/code.js"></script></main>'),
                 HTML.replace(b'</main>', b'<img src="missing.png"></main>'),
                 HTML.replace(b'</main>', b'<script>fetch("https://example.com")</script></main>'),
                 HTML.replace(b'body{color:#222}', b'body{background:url(https://example.com/x.png)}')]
        for content in cases:
            with self.subTest(content=content[-100:]):
                entry = fixture(self.root, html=content)
                with self.assertRaises(ValueError):
                    self.accept([entry])
        self.assertFalse((self.site / O.PREFIX).exists())

    def test_hash_destination_and_registration_are_enforced(self):
        entry = fixture(self.root)
        self.accept([entry])
        path = self.site / entry['record']['full_report_url']
        path.write_bytes(HTML.replace(b'A dated original', b'An altered original'))
        with self.assertRaisesRegex(ValueError, 'bytes differ'):
            O.validate_site(self.site)
        path.write_bytes(HTML)
        (path.parent / 'private.json').write_text('{}')
        with self.assertRaisesRegex(ValueError, 'unmanifested'):
            O.validate_site(self.site)

    def test_history_and_public_metadata_cannot_be_silently_replaced(self):
        self.accept([fixture(self.root)])
        old = O.validate_site(self.site)
        for mutate in ('remove', 'hash'):
            candidate = copy.deepcopy(old)
            if mutate == 'remove':
                candidate['records'] = []
            else:
                candidate['records'][0]['full_report_sha256'] = '0' * 64
            with self.assertRaisesRegex(ValueError, 'removed or changed'):
                O.preserve_manifest(old, candidate)
        record = copy.deepcopy(old['records'][0])
        record['full_report_url'] = '../outside.html'
        with self.assertRaisesRegex(ValueError, 'Noncanonical'):
            O.validate_metadata(record)


if __name__ == '__main__':
    unittest.main()
