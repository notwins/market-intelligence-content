"""Project the two most recent completed editions into the public Daily Desk feed."""
import argparse
import hashlib
import json
import math
import os
import re
from datetime import date, datetime, timedelta
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.parse import urlsplit

from public_data_projection import private_url

TOPICS = ('news', 'bonds', 'earnings', 'economy')
FEED = Path(__file__).resolve().parents[1] / 'site/data/daily-desk.json'
DATE = re.compile(r'\d{4}-\d{2}-\d{2}')
TIMESTAMP = re.compile(r'\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})')
# Canonical row hashes from the published feed at adbd710540f667ed25bc6c78eebb4e062294361e.
# They let a full build distinguish the two legacy prose editions from a new edit.
LEGACY_EDITION_HASHES = frozenset({
    '686af751adb830ab1021044bbf35329366b6dba39598c383a7f55fb510a9d77b',  # 8 Dec 2026
    'c19b78a260d999b8bab37a94b23502da0c63559a89fb2130d9ba11b4d0900fe2',  # 7 Dec 2026
})


def prose(value):
    if not isinstance(value, str) or not value.strip() or private_url(value):
        raise ValueError('Missing or private reader text')
    return value.strip()


def public_source(value):
    url = prose(value)
    dest = urlsplit(url)
    if (not url.startswith('https://') or not dest.hostname or dest.username is not None
            or dest.password is not None or re.search(r'[\s\\]', url)):
        raise ValueError('Expected a public HTTPS source')
    return url


def observation_date(value, cutoff):
    if not isinstance(value, str):
        raise ValueError('Dashboard as_of must be an ISO date or timezone-qualified timestamp')
    if DATE.fullmatch(value):
        is_future = date.fromisoformat(value) > cutoff.date()
    elif TIMESTAMP.fullmatch(value) and not value.endswith('-00:00'):
        is_future = datetime.fromisoformat(value) > cutoff
    else:
        raise ValueError('Dashboard as_of must be an ISO date or timezone-qualified timestamp')
    if is_future:
        raise ValueError('Dashboard observation exceeds the edition cutoff')
    return value


def finite_number(value):
    try:
        return type(value) in (int, float) and math.isfinite(value)
    except OverflowError:
        return False


def visual_context(value, source_urls, cutoff):
    source_url = public_source(value.get('source_url'))
    if source_url not in source_urls:
        raise ValueError('Dashboard source must appear in the report source register')
    return {'as_of': observation_date(value.get('as_of'), cutoff), 'source_url': source_url}


def dashboard(value, sources, cutoff):
    if not isinstance(value, dict):
        raise ValueError('Every new or changed Daily Desk report requires a dashboard')
    if not isinstance(value.get('metrics'), list) or not isinstance(value.get('charts'), list):
        raise ValueError('Dashboard metrics and charts must be lists')
    source_urls = {source['url'] for source in sources}
    metrics, charts = [], []
    for item in value['metrics']:
        if not isinstance(item, dict):
            raise ValueError('Expected dashboard metric data')
        display = item.get('value')
        if isinstance(display, str):
            display = prose(display)
        elif not finite_number(display):
            raise ValueError('Dashboard metric value must be display text or a finite number')
        metrics.append({'label': prose(item.get('label')), 'value': display,
                        **visual_context(item, source_urls, cutoff)})
    for item in value['charts']:
        if not isinstance(item, dict) or not isinstance(item.get('points'), list) or not item['points']:
            raise ValueError('Dashboard charts require supporting points')
        points = []
        for point in item['points']:
            if not isinstance(point, dict) or not finite_number(point.get('value')):
                raise ValueError('Dashboard chart points require finite numeric values')
            points.append({'label': prose(point.get('label')), 'value': point['value']})
        charts.append({'title': prose(item.get('title')), 'units': prose(item.get('units')),
                       **visual_context(item, source_urls, cutoff), 'points': points,
                       'note': prose(item.get('note'))})
    result = {'metrics': metrics, 'charts': charts}
    if not charts:
        reason = value.get('no_visuals_reason')
        if not isinstance(reason, str) or not reason.strip():
            raise ValueError('Dashboard requires a no_visuals_reason when no chart is supported')
        result['no_visuals_reason'] = prose(reason)
    return result


def report(value, cutoff):
    result = {key: prose(value[key]) for key in ('summary', 'coverage')}
    for key in ('happened', 'key_points', 'watch'):
        if not isinstance(value[key], list):
            raise ValueError('Expected a list of points')
        result[key] = [prose(point) for point in value[key]]
    if not isinstance(value['sources'], list):
        raise ValueError('Expected source links')
    sources = []
    for source in value['sources']:
        sources.append({'title': prose(source['title']), 'url': public_source(source['url'])})
    if not sources and any(result[k] for k in ('happened', 'key_points', 'watch')):
        raise ValueError('Reported developments require sources')
    result['sources'] = sources
    result['dashboard'] = dashboard(value.get('dashboard'), sources, cutoff)
    return result


def project(source, previous):
    if (type(source['schema_version']) is not int or source['schema_version'] != 1
            or not isinstance(source['editions'], list) or not source['editions']):
        raise ValueError('Expected Daily Desk editions')
    rows = sorted(source['editions'], key=lambda e: e['date'], reverse=True)
    if len({r['date'] for r in rows}) != len(rows):
        raise ValueError('Duplicate edition date')
    by_date = {e['date']: e for e in previous['editions']}
    if by_date and rows[0]['date'] < max(by_date):
        raise ValueError('Input predates the published edition')
    for row in rows[:2]:
        if not DATE.fullmatch(row['date']):
            raise ValueError('Daily Desk edition date must use YYYY-MM-DD')
        day = date.fromisoformat(row['date'])
        if not TIMESTAMP.fullmatch(row['cutoff']) or not row['cutoff'].endswith('+08:00'):
            raise ValueError('Cutoff must be a Singapore ISO timestamp')
        cutoff = datetime.fromisoformat(row['cutoff'])
        if day != cutoff.date() or cutoff.utcoffset() != timedelta(hours=8):
            raise ValueError('Cutoff must fall on the edition date in Singapore')
        old = by_date.get(row['date'])
        if row == old:
            continue
        if old and datetime.fromisoformat(old['cutoff']) > cutoff:
            raise ValueError('Cutoff would move backwards')
        by_date[row['date']] = {'date': day.isoformat(), 'cutoff': row['cutoff'],
                                'reports': {key: report(row['reports'][key], cutoff) for key in TOPICS}}
    return {'schema_version': 1, 'editions': [by_date[day] for day in sorted(by_date, reverse=True)[:2]]}


def validate_published_feed(feed):
    if not isinstance(feed['editions'], list) or len(feed['editions']) != 2:
        raise ValueError('Published Daily Desk feed must contain the latest and preceding editions')
    legacy = []
    for row in feed['editions']:
        canonical = json.dumps(row, ensure_ascii=False, sort_keys=True, separators=(',', ':'), allow_nan=False)
        if hashlib.sha256(canonical.encode('utf-8')).hexdigest() in LEGACY_EDITION_HASHES:
            legacy.append(row)
    if project(feed, {'editions': legacy}) != feed:
        raise ValueError('Published Daily Desk feed must match the validated projection')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input', type=Path)
    args = parser.parse_args()
    previous = json.loads(FEED.read_bytes()) if FEED.exists() else {'editions': []}
    result = project(json.loads(args.input.read_bytes()), previous)
    if result != previous:
        with NamedTemporaryFile(dir=FEED.parent, delete=False) as tmp:
            tmp.write((json.dumps(result, ensure_ascii=False, indent=2) + '\n').encode())
        os.replace(tmp.name, FEED)
    print('Public dashboard editions:', ', '.join(e['date'] for e in result['editions']))


if __name__ == '__main__':
    main()
