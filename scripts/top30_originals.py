"""Validate the append-only archive of complete Top 30 earnings HTML articles.

The initial import retains the exact supplied source catalogue and HTML
bytes. These checks cover identity, dates, file integrity and public boundaries;
they do not claim a fresh review of historical financial statements or forecasts.
The archive is independent of the Hub UI and the authored V3 research feed.
"""
import argparse
from datetime import datetime
import json
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit

from original_reports import OriginalHTML, PRIVATE_PATTERN, NETWORK_SCRIPT
from public_data_projection import private_url
from research_feed import ROOT, SGT, digest, read, require, safe_text, unique


PREFIX = 'top30-earnings-quality/'
MANIFEST = PREFIX + 'archive.json'
FIELDS = {'id', 'date', 'time', 'title', 'path', 'sha256', 'bytes', 'visuals', 'sources'}
MAX_HTML_BYTES = 5_000_000


def empty():
    return {'schema': 1, 'timezone': 'Asia/Singapore', 'articles': []}


def validate_metadata(article):
    require(isinstance(article, dict) and set(article) == FIELDS,
            'Unexpected Top 30 article metadata')
    require(isinstance(article['id'], str) and
            re.fullmatch(r'\d{4}-\d{2}-\d{2}_\d{4}', article['id']),
            'Top 30 article requires a dated minute identity')
    require(isinstance(article['date'], str) and
            re.fullmatch(r'\d{4}-\d{2}-\d{2}', article['date']) and
            isinstance(article['time'], str) and re.fullmatch(r'\d{2}:\d{2}', article['time']),
            'Top 30 date and time must use ISO date and HH:MM')
    cutoff = datetime.fromisoformat(article['date'] + 'T' + article['time'] + ':00+08:00')
    require(cutoff <= datetime.now(SGT), 'Top 30 article time is in the future')
    require(article['id'] == article['date'] + '_' + article['time'].replace(':', ''),
            'Top 30 identity differs from its date and time')
    require(article['path'] == 'articles/' + article['id'] + '.html',
            'Top 30 article path must be canonical and local')
    safe_text(article['title'])
    require(isinstance(article['sha256'], str) and
            re.fullmatch(r'[a-f0-9]{64}', article['sha256']), 'Invalid Top 30 SHA-256')
    for field in ('bytes', 'visuals', 'sources'):
        require(type(article[field]) is int, 'Top 30 counts must be integers')
    require(0 < article['bytes'] <= MAX_HTML_BYTES and
            article['visuals'] >= 0 and article['sources'] > 0,
            'Invalid Top 30 file size, visual count or source count')
    return PREFIX + article['path']


def validate_manifest(manifest):
    require(isinstance(manifest, dict) and set(manifest) == {'schema', 'timezone', 'articles'} and
            type(manifest['schema']) is int and manifest['schema'] == 1 and
            manifest['timezone'] == 'Asia/Singapore' and isinstance(manifest['articles'], list),
            'Invalid Top 30 archive schema')
    ids, hashes = set(), set()
    for article in manifest['articles']:
        validate_metadata(article)
        require(article['id'] not in ids and article['sha256'] not in hashes,
                'Duplicate Top 30 article identity or bytes')
        ids.add(article['id'])
        hashes.add(article['sha256'])
    require(manifest['articles'] == sorted(manifest['articles'], key=lambda a: a['id'], reverse=True),
            'Top 30 archive must be ordered newest first')
    return manifest


def public_paths(manifest):
    """Return exact site-relative payload paths; an absent archive has none."""
    validate_manifest(manifest)
    if not manifest['articles']:
        return []
    return [MANIFEST] + [PREFIX + a['path'] for a in manifest['articles']]


def inspect_html(data, article):
    require(isinstance(data, bytes) and 0 < len(data) <= MAX_HTML_BYTES,
            'Top 30 HTML must be a nonempty complete document below 5 MB')
    text = data.decode('utf-8')
    require(not PRIVATE_PATTERN.search(text), 'Private origin or private input in Top 30 HTML')
    require(re.search(r'<!doctype\s+html\s*>', text, re.I) and
            re.search(r'</html\s*>', text, re.I) and re.search(r'</(?:body|main)\s*>', text, re.I),
            'Incomplete Top 30 HTML envelope')
    doc = OriginalHTML(text)
    require(doc.title and article['title'] in doc.title and article['title'] in doc.visible,
            'Top 30 catalogue title does not match its document')
    require(any(tag == 'h1' for tag, _ in doc.nodes) and
            any(tag in {'h2', 'h3'} for tag, _ in doc.nodes),
            'Top 30 article is missing its heading or substantive sections')
    require(any(tag == 'meta' and attrs.get('name', '').lower() == 'viewport'
                for tag, attrs in doc.nodes), 'Top 30 HTML lacks its mobile viewport')
    require(article['date'] in doc.visible and article['time'] in doc.visible and
            re.search(r'\bSGT\b|Singapore|UTC\+0?8', doc.visible),
            'Top 30 archive timestamp is not supported by its visible article')
    sources = set()
    for tag, key, url in doc.links:
        parsed = urlsplit(url)
        if parsed.scheme or parsed.netloc:
            host = (parsed.hostname or '').lower().rstrip('.')
            require(tag == 'a' and key == 'href' and parsed.scheme == 'https' and host and
                    not parsed.username and not parsed.password and not private_url(url) and
                    host not in {'localhost', '127.0.0.1', '::1'} and not host.endswith('.local'),
                    'Top 30 HTML contains a private link or active remote asset')
            sources.add(url)
        else:
            require(tag == 'a' and key == 'href' and not parsed.path and not parsed.query and
                    parsed.fragment and unquote(parsed.fragment) in doc.ids,
                    'Top 30 HTML depends on an unmanifested local asset or broken anchor')
    require(len(sources) == article['sources'], 'Top 30 source count differs from its HTML links')
    for css in doc.styles + [attrs.get('style', '') for _, attrs in doc.nodes]:
        require(not re.search(r'url\s*\(|@import\b|expression\s*\(', css, re.I),
                'Top 30 CSS must not fetch unmanifested assets or execute code')
    for script in doc.scripts:
        if script['type'] == 'application/json':
            json.loads(script['text'], object_pairs_hook=unique)
        else:
            require(not NETWORK_SCRIPT.search(script['text']),
                    'Top 30 script needs a separate network or execution review')
    require(all(not NETWORK_SCRIPT.search(event) for event in doc.events),
            'Top 30 event handler needs a separate network or execution review')
    contracts = re.findall(r'<script\b[^>]*\bid=[\"\x27]mih-research-contract[\"\x27][^>]*>'
                           r'([\s\S]*?)</script\s*>', text, re.I)
    if contracts:
        require(len(contracts) == 1, 'Duplicate Top 30 research contract')
        contract = json.loads(contracts[0], object_pairs_hook=unique)
        require(isinstance(contract, dict) and isinstance(contract.get('visuals'), list) and
                len(contract['visuals']) == article['visuals'],
                'Top 30 visual count differs from its existing research contract')
    return {'source_links': len(sources), 'visuals': article['visuals'],
            'executable_scripts': sum(s['type'] != 'application/json' for s in doc.scripts)}


def validate_site(site):
    site = Path(site)
    folder = site / PREFIX
    if not folder.exists():
        require(not folder.is_symlink(), 'Top 30 archive cannot be a symlink')
        return empty()
    require(folder.is_dir() and not folder.is_symlink(), 'Top 30 archive must be a real directory')
    require({p.name for p in folder.iterdir()} == {'archive.json', 'articles'},
            'Top 30 archive contains an unregistered top-level path')
    path = site / MANIFEST
    require(path.is_file() and not path.is_symlink(), 'Top 30 manifest is missing or a symlink')
    manifest = validate_manifest(read(path))
    require(manifest['articles'], 'A stored Top 30 archive must contain its articles')
    article_folder = folder / 'articles'
    require(article_folder.is_dir() and not article_folder.is_symlink(),
            'Top 30 article folder must be a real directory')
    expected = {a['id'] + '.html' for a in manifest['articles']}
    require({p.name for p in article_folder.iterdir()} == expected,
            'Top 30 archive contains missing or unregistered articles')
    for article in manifest['articles']:
        path = folder / article['path']
        require(path.is_file() and not path.is_symlink(), 'Top 30 article is missing or a symlink')
        data = path.read_bytes()
        require(len(data) == article['bytes'] and digest(data) == article['sha256'],
                'Top 30 article bytes differ from its accepted catalogue')
        inspect_html(data, article)
    return manifest


def preserve_manifest(previous, candidate):
    """Keep each accepted identity, timestamp, metadata field and digest intact."""
    validate_manifest(previous)
    validate_manifest(candidate)
    current = {article['id']: article for article in candidate['articles']}
    require(all(current.get(article['id']) == article for article in previous['articles']),
            'Published Top 30 article removed or changed; add a new dated edition')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--site', type=Path, default=ROOT / 'site')
    args = parser.parse_args()
    result = validate_site(args.site)
    print(json.dumps({'articles': len(result['articles']), 'paths': public_paths(result)}, indent=2))
