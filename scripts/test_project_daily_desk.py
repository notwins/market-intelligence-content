import copy
import hashlib
import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from content_release import preserve
from project_daily_desk import FEED, TOPICS, project, validate_published_feed


SOURCE = 'https://example.com/public-report'


def edition(day='2026-12-09', dashboard=True):
    reports = {
        topic: {
            'summary': 'The Treasury curve steepened.',
            'coverage': 'Reviewed public observations only.',
            'happened': ['Treasury yields moved.'],
            'key_points': ['Prospective borrowing remains conditional.'],
            'watch': ['Monitor the next policy announcement.'],
            'sources': [{'title': 'Public report', 'url': SOURCE}],
        }
        for topic in TOPICS
    }
    if dashboard:
        for item in reports.values():
            item['dashboard'] = {
                'metrics': [{'label': '10-year yield', 'value': '5.01%',
                             'as_of': day, 'source_url': SOURCE}],
                'charts': [{'title': 'Treasury curve', 'units': '%',
                            'as_of': day + 'T00:00:00Z', 'source_url': SOURCE,
                            'points': [{'label': '2Y', 'value': 4.79},
                                       {'label': '10Y', 'value': 5.01}],
                            'note': 'Reported Treasury yields by maturity.'}],
            }
    return {'date': day, 'cutoff': day + 'T08:00:00+08:00', 'reports': reports}


def feed(*editions):
    return {'schema_version': 1, 'editions': list(editions)}


class DailyDeskProjectionTests(unittest.TestCase):
    def setUp(self):
        self.legacy = feed(edition('2026-12-08', dashboard=False),
                           edition('2026-12-07', dashboard=False))

    def test_current_feed_can_replay_and_stage(self):
        current = json.loads(FEED.read_bytes())
        self.assertEqual(project(current, current), current)
        validate_published_feed(current)

    def test_static_build_accepts_only_exact_legacy_prose_rows(self):
        hashes = {
            hashlib.sha256(json.dumps(row, ensure_ascii=False, sort_keys=True,
                                      separators=(',', ':')).encode('utf-8')).hexdigest()
            for row in self.legacy['editions']
        }
        with patch('project_daily_desk.LEGACY_EDITION_HASHES', hashes):
            validate_published_feed(project(feed(edition()), self.legacy))
            candidate = copy.deepcopy(self.legacy)
            candidate['editions'][0]['reports']['news']['summary'] += ' A new prose-only edit.'
            with self.assertRaisesRegex(ValueError, 'requires a dashboard'):
                validate_published_feed(candidate)

    def test_static_build_requires_the_preceding_edition(self):
        with self.assertRaisesRegex(ValueError, 'latest and preceding'):
            validate_published_feed(feed(edition()))

    def test_new_dashboards_retain_values_and_prior_report(self):
        current = edition()
        self.assertEqual(project(feed(current), self.legacy), feed(current, self.legacy['editions'][0]))
        self.assertEqual(project(self.legacy, self.legacy), self.legacy)

    def test_new_and_revised_topics_need_dashboard(self):
        for candidate in (edition(dashboard=False), copy.deepcopy(self.legacy['editions'][0])):
            candidate['reports']['economy']['summary'] = 'A reviewed revision.'
            with self.assertRaisesRegex(ValueError, 'requires a dashboard'):
                project(feed(candidate), self.legacy)

    def test_metrics_only_and_empty_dashboards_need_explanation(self):
        candidate = edition()
        visual = candidate['reports']['economy']['dashboard']
        visual['charts'] = []
        with self.assertRaisesRegex(ValueError, 'no_visuals_reason'):
            project(feed(candidate), self.legacy)
        visual['no_visuals_reason'] = 'Only a single independently verified observation.'
        self.assertEqual(project(feed(candidate), self.legacy)['editions'][0], candidate)
        visual['metrics'] = []
        self.assertEqual(project(feed(candidate), self.legacy)['editions'][0], candidate)

    def test_chart_values_must_be_finite_numbers(self):
        for invalid in ('5.01', float('nan'), float('inf'), True):
            with self.subTest(invalid=invalid):
                candidate = edition()
                candidate['reports']['economy']['dashboard']['charts'][0]['points'][0]['value'] = invalid
                with self.assertRaisesRegex(ValueError, 'finite numeric'):
                    project(feed(candidate), self.legacy)

    def test_chart_note_must_explain_the_basis(self):
        candidate = edition()
        candidate['reports']['bonds']['dashboard']['charts'][0]['note'] = ' '
        with self.assertRaisesRegex(ValueError, 'reader text'):
            project(feed(candidate), self.legacy)

    def test_as_of_requires_known_date_or_timezone_and_cannot_be_future(self):
        for value in ('2026-12-09T07:59:00', '2026-12-10', '2026-12-09T00:00:01Z', '9 December'):
            with self.subTest(value=value):
                candidate = edition()
                visual = candidate['reports']['economy']['dashboard']
                visual['metrics'][0]['as_of'] = value
                with self.assertRaisesRegex(ValueError, 'ISO date|exceeds the edition cutoff'):
                    project(feed(candidate), self.legacy)

    def test_visual_sources_must_be_public_and_in_the_topic_register(self):
        for url in ('http://example.com/public-report', 'https://example.com/other',
                    'https://user@example.com/public-report', 'https://chatgpt.com/c/private'):
            with self.subTest(url=url):
                candidate = edition()
                candidate['reports']['economy']['dashboard']['metrics'][0]['source_url'] = url
                with self.assertRaisesRegex(ValueError, 'public HTTPS|source register|private reader text'):
                    project(feed(candidate), self.legacy)

    def test_direct_feed_edits_receive_the_same_release_check(self):
        with tempfile.TemporaryDirectory() as folder:
            repo = Path(folder)
            path = repo / 'site/data/daily-desk.json'
            path.parent.mkdir(parents=True)

            def git(*args):
                return subprocess.check_output(['git', '-C', folder, *args], text=True).strip()

            def commit(payload):
                path.write_text(json.dumps(payload), encoding='utf-8')
                git('add', '.')
                git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.com', 'commit', '-m', 'Daily Desk fixture')
                return git('rev-parse', 'HEAD')

            git('init', '-b', 'main')
            base = commit(self.legacy)
            invalid = commit(feed(edition(dashboard=False), self.legacy['editions'][0]))
            with self.assertRaisesRegex(ValueError, 'requires a dashboard'):
                preserve(repo, base, invalid)
            dropped_prior = commit(feed(edition()))
            with self.assertRaisesRegex(ValueError, 'retain the prior edition'):
                preserve(repo, base, dropped_prior)
            valid = commit(feed(edition(), self.legacy['editions'][0]))
            preserve(repo, base, valid)


if __name__ == '__main__':
    unittest.main()
