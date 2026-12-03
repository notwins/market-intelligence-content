import unittest

from archive_navigation import (
    NAVIGATION, NVDA_ACCUMULATOR_ENTRY, NVDA_LAYMAN_ENTRY, USD_ILLUSTRATED_ENTRY, decorate, restore,
)


class ArchiveNavigationTests(unittest.TestCase):
    def test_original_bytes_and_anchors_survive(self):
        for original in (
            b'\xef\xbb\xbf<!doctype html>\r\n<head><title>Archive</title></HEAD>\r\n<body id="archive"></body>',
            b'<!doctype html><html><title>Notes</title><main id="references"></main></html>',
            b'<!doctype html><main id="chapter">Legacy notes</main>',
        ):
            with self.subTest(original=original):
                result = decorate(original)
                self.assertEqual(result.count(NAVIGATION), 1)
                self.assertEqual(restore(result), original)

    def test_missing_duplicate_or_moved_script_fails(self):
        original = b'<head></head><body></body>'
        for altered in (original, decorate(original) + NAVIGATION, original + NAVIGATION):
            with self.subTest(altered=altered):
                with self.assertRaises(ValueError):
                    restore(altered)
        with self.assertRaises(ValueError):
            decorate(decorate(original))

    def test_nvda_layman_entry_restores_the_exact_original(self):
        original = b'<head><title>Technical report</title></head><main id="sources">Sources</main>'
        published = decorate(original, nvda_layman_entry=True)
        self.assertNotIn(NVDA_LAYMAN_ENTRY, decorate(original))
        self.assertIn(NVDA_LAYMAN_ENTRY + NAVIGATION, published)
        self.assertEqual(restore(published), original)
        with self.assertRaises(ValueError):
            restore(published.replace(NVDA_LAYMAN_ENTRY, b'', 1) + NVDA_LAYMAN_ENTRY)

    def test_illustrated_blog_entry_preserves_archive_and_navigation(self):
        original = b'<head></head><h1>Why hold USD?</h1>'
        published = decorate(original, usd_illustrated_entry=True)
        self.assertIn(USD_ILLUSTRATED_ENTRY + NAVIGATION, published)
        self.assertEqual(restore(published), original)
        self.assertNotIn(USD_ILLUSTRATED_ENTRY, decorate(original))
        with self.assertRaises(ValueError):
            restore(published.replace(USD_ILLUSTRATED_ENTRY, b'', 1) + USD_ILLUSTRATED_ENTRY)

    def test_accumulator_v2_entry_restores_the_exact_original(self):
        original = b'<head><title>NVDA accumulator</title></head><main id="paths">Scenarios</main>'
        published = decorate(original, nvda_accumulator_entry=True)
        self.assertIn(NVDA_ACCUMULATOR_ENTRY + NAVIGATION, published)
        self.assertEqual(restore(published), original)
        self.assertNotIn(NVDA_ACCUMULATOR_ENTRY, decorate(original))
        with self.assertRaises(ValueError):
            restore(published.replace(NVDA_ACCUMULATOR_ENTRY, b'', 1) + NVDA_ACCUMULATOR_ENTRY)
