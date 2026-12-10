import copy
import json
from pathlib import Path
import tempfile
import unittest

import top30_originals as T
from research_feed import canonical, digest


def article_fixture(site, ident='2026-12-04_1354', extra=''):
    day, clock = ident.split('_')
    minute = clock[:2] + ':' + clock[2:]
    title = 'Historical earnings evidence'
    html = ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            '<title>' + title + ' | Market Intel</title></head><body>'
            '<h1>' + title + '</h1><p>' + day + ' ' + minute + ' SGT</p>'
            '<h2>Cash collection</h2><p>Historical observations retain their original date.</p>'
            '<a href="https://example.org/issuer-results">Issuer source</a>' + extra +
            '</body></html>').encode()
    article = {'id': ident, 'date': day, 'time': minute, 'title': title,
               'path': 'articles/' + ident + '.html', 'sha256': digest(html),
               'bytes': len(html), 'visuals': 0, 'sources': 1}
    path = Path(site) / T.PREFIX / article['path']
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(html)
    return article


def save(site, articles):
    manifest = {**T.empty(), 'articles': sorted(articles, key=lambda a: a['id'], reverse=True)}
    path = Path(site) / T.MANIFEST
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(canonical(manifest))
    return manifest


class Top30OriginalTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.site = Path(self.temp.name) / 'site'
        self.site.mkdir()

    def tearDown(self):
        self.temp.cleanup()

    def test_absent_archive_and_exact_public_payload(self):
        self.assertEqual(T.validate_site(self.site), T.empty())
        self.assertEqual(T.public_paths(T.empty()), [])
        article = article_fixture(self.site)
        manifest = save(self.site, [article])
        source = (self.site / T.PREFIX / article['path']).read_bytes()
        self.assertEqual(T.validate_site(self.site), manifest)
        self.assertEqual(T.public_paths(manifest), [T.MANIFEST, T.PREFIX + article['path']])
        self.assertEqual((self.site / T.PREFIX / article['path']).read_bytes(), source)

    def test_hash_mismatch_and_unregistered_private_file_rejected(self):
        article = article_fixture(self.site)
        save(self.site, [article])
        path = self.site / T.PREFIX / article['path']
        original = path.read_bytes()
        path.write_bytes(original + b' changed')
        with self.assertRaisesRegex(ValueError, 'bytes differ'):
            T.validate_site(self.site)
        path.write_bytes(original)
        (self.site / T.PREFIX / 'review-receipt.json').write_text('{}')
        with self.assertRaisesRegex(ValueError, 'unregistered'):
            T.validate_site(self.site)

    def test_timestamp_path_and_metadata_boundaries(self):
        article = article_fixture(self.site)
        for change in ({'path': '../private.html'}, {'time': '25:00'}, {'date': '2026-02-30'},
                       {'bytes': True}, {'sources': 0}, {'reviewer': 'private'},
                       {'title': 'https://chatgpt.com/c/private'}):
            with self.subTest(change=change), self.assertRaises(ValueError):
                T.validate_metadata({**article, **change})
        future = {**article, 'id': '9999-12-04_1354', 'date': '9999-12-04',
                  'path': 'articles/9999-12-04_1354.html'}
        with self.assertRaisesRegex(ValueError, 'future'):
            T.validate_metadata(future)

    def test_remote_active_asset_and_private_origin_rejected_after_rehash(self):
        for extra in ('<script src="https://example.org/active.js"></script>',
                      '<a href="https://chatgpt.com/c/private">Private origin</a>',
                      '<style>@import "https://example.org/style.css";</style>',
                      '<script>fetch("https://example.org/collect")</script>',
                      '<iframe src="https://example.org/embedded"></iframe>'):
            with self.subTest(extra=extra), tempfile.TemporaryDirectory() as tmp:
                site = Path(tmp) / 'site'
                article = article_fixture(site, extra=extra)
                save(site, [article])
                with self.assertRaises(ValueError):
                    T.validate_site(site)

    def test_manifest_cannot_change_or_remove_published_article(self):
        first = article_fixture(self.site)
        previous = save(self.site, [first])
        second = article_fixture(self.site, '2026-12-04_1427')
        current = save(self.site, [first, second])
        T.preserve_manifest(previous, current)
        T.preserve_manifest(T.empty(), previous)
        removed = {**T.empty(), 'articles': [second]}
        with self.assertRaisesRegex(ValueError, 'removed or changed'):
            T.preserve_manifest(previous, removed)
        changed = copy.deepcopy(current)
        changed['articles'][1]['title'] += ' amended'
        with self.assertRaisesRegex(ValueError, 'removed or changed'):
            T.preserve_manifest(previous, changed)

    def test_duplicate_json_identity_sort_and_symlink_rejected(self):
        first = article_fixture(self.site)
        second = article_fixture(self.site, '2026-12-04_1427')
        manifest = save(self.site, [first, second])
        for bad in ({**manifest, 'articles': [first, first]},
                    {**manifest, 'articles': list(reversed(manifest['articles']))}):
            with self.assertRaises(ValueError):
                T.validate_manifest(bad)
        path = self.site / T.PREFIX / first['path']
        outside = Path(self.temp.name) / 'outside.html'
        outside.write_bytes(path.read_bytes())
        path.unlink()
        path.symlink_to(outside)
        with self.assertRaisesRegex(ValueError, 'symlink'):
            T.validate_site(self.site)
        (self.site / T.MANIFEST).write_text('{"schema":1,"schema":1}')
        with self.assertRaisesRegex(ValueError, 'Duplicate JSON key'):
            T.validate_site(self.site)

    def test_source_and_contract_counts_are_not_silently_changed(self):
        extra = '<script type="application/json" id="mih-research-contract">{"visuals":[]}</script>'
        article = article_fixture(self.site, extra=extra)
        save(self.site, [article])
        T.validate_site(self.site)
        for change in ({'sources': 2}, {'visuals': 1}):
            save(self.site, [{**article, **change}])
            with self.subTest(change=change), self.assertRaisesRegex(ValueError, 'count differs'):
                T.validate_site(self.site)


if __name__ == '__main__':
    unittest.main()
