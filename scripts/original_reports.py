"""Publish reviewed, self-contained original HTML without rewriting its bytes.

This is an explicit original-document contract, separate from the V3 report
authoring contract. It preserves the historical author's design and statements;
it does not attest that dated market facts were researched again at publication.
Private source locators and review notes never enter the public manifest.
"""
import argparse
from datetime import datetime
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import shutil
from urllib.parse import urlsplit, unquote

from public_data_projection import private_url
from research_feed import ROOT, SGT, canonical, digest, read, require, safe_text

MANIFEST = 'data/original-reports.json'
PREFIX = 'original-reports/'
KINDS = {'daily', 'weekly', 'compilation'}
ID = re.compile(r'original-us-earnings-(daily|weekly|compilation)-(\d{4}-\d{2}-\d{2})(?:-r([2-9]|[1-9]\d+))?')
CORE = {'id', 'channel', 'edition_type', 'date', 'cutoff_sgt', 'title',
        'full_report_url', 'full_report_sha256', 'bytes'}
PUBLIC = CORE | {'review_sha256', 'verified_at_sgt'}
CHECKS = {'source_identity', 'complete_document', 'public_boundaries',
          'rights_boundary', 'source_links', 'self_contained', 'scripts_reviewed'}
PRIVATE_PATTERN = re.compile(
    r'chatgpt\.com/(?:c|g|space|library)(?:/|\?)|chat\.openai\.com/|'
    r'file://|[A-Z]:\\Users\\|(?:/workspace/|/mnt/data/)|'
    r'sediment://|file-service|\b(?:client name|account ending|api[_ -]?key)\b', re.I)
NETWORK_SCRIPT = re.compile(
    r'\b(?:fetch\s*\(|XMLHttpRequest\b|WebSocket\b|EventSource\b|sendBeacon\s*\(|'
    r'eval\s*\(|import\s*\(|importScripts\s*\(|document\.cookie\b|'
    r'(?:top|parent)\.location\b|window\.open\s*\()', re.I)


def empty():
    return {'schema': 1, 'timezone': 'Asia/Singapore', 'records': []}


def iso_sgt(value):
    require(isinstance(value, str) and re.fullmatch(
        r'\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?\+08:00', value),
        'Original report requires a Singapore timestamp or a null unknown cutoff')
    return datetime.fromisoformat(value)


class OriginalHTML(HTMLParser):
    def __init__(self, text):
        super().__init__(convert_charrefs=True)
        self.nodes, self.links, self.ids, self.title_parts = [], [], set(), []
        self.visible_parts, self.scripts, self.styles, self.events = [], [], [], []
        self.hidden, self.in_title, self.current_script, self.current_style = 0, False, None, None
        self.in_svg, self.title_done = 0, False
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        self.nodes.append((tag, attrs))
        if attrs.get('id'):
            require(attrs['id'] not in self.ids, 'Duplicate original HTML element ID')
            self.ids.add(attrs['id'])
        if tag == 'svg':
            self.in_svg += 1
        if tag == 'title' and not self.in_svg and not self.title_done:
            self.in_title = True
        require(tag not in {'base', 'form', 'iframe', 'object', 'embed'},
                'Original archive accepts self-contained reports without active embedded documents')
        require('srcset' not in attrs, 'Original archive does not fetch remote image variants')
        require(not (tag == 'meta' and attrs.get('http-equiv', '').lower() == 'refresh'),
                'Original report cannot redirect')
        for key in ('href', 'src', 'poster', 'action'):
            if key in attrs:
                self.links.append((tag, key, attrs[key]))
        for key, value in attrs.items():
            if key.lower().startswith('on'):
                self.events.append(value or '')
        if tag == 'script':
            self.hidden += 1
            self.current_script = {'type': attrs.get('type', ''), 'text': ''}
        if tag == 'style':
            self.hidden += 1
            self.current_style = ''

    def handle_endtag(self, tag):
        if tag == 'title' and self.in_title:
            self.in_title = False
            self.title_done = True
        if tag == 'svg':
            self.in_svg = max(0, self.in_svg - 1)
        if tag == 'script':
            if self.current_script is not None:
                self.scripts.append(self.current_script)
            self.current_script = None
            self.hidden = max(0, self.hidden - 1)
        if tag == 'style':
            if self.current_style is not None:
                self.styles.append(self.current_style)
            self.current_style = None
            self.hidden = max(0, self.hidden - 1)

    def handle_data(self, text):
        if self.in_title:
            self.title_parts.append(text)
        if self.current_script is not None:
            self.current_script['text'] += text
        elif self.current_style is not None:
            self.current_style += text
        elif not self.hidden:
            self.visible_parts.append(text)

    @property
    def title(self):
        return ' '.join(''.join(self.title_parts).split())

    @property
    def visible(self):
        return ' '.join(' '.join(self.visible_parts).split())


def inspect_html(data, record):
    require(isinstance(data, bytes) and 0 < len(data) <= 5_000_000,
            'Original HTML must be a nonempty document below 5 MB')
    text = data.decode('utf-8')
    require(not PRIVATE_PATTERN.search(text), 'Private origin or private input in original HTML')
    # HTML permits omitted head/body tags. Keep valid authored compact documents
    # intact while requiring their complete outer document and content ending.
    require(re.search(r'<!doctype\s+html\s*>', text, re.I) and
            re.search(r'</html\s*>', text, re.I) and re.search(r'</(?:main|body)\s*>', text, re.I),
            'Incomplete original HTML envelope')
    doc = OriginalHTML(text)
    require(doc.title == record['title'], 'Manifest title must match the original HTML title')
    require(any(tag == 'h1' for tag, _ in doc.nodes) and
            any(tag in {'h2', 'h3'} for tag, _ in doc.nodes),
            'Original report must contain its heading and substantive sections')
    require(any(tag == 'meta' and a.get('name', '').lower() == 'viewport'
                for tag, a in doc.nodes), 'Original HTML needs its existing mobile viewport')
    report_date = datetime.fromisoformat(record['date'])
    date_labels = (record['date'], report_date.strftime('%-d %B %Y'),
                   report_date.strftime('%-d %b %Y'))
    require(any(label in doc.visible for label in date_labels),
            'Original edition date is not present in its document')
    cutoff = record['cutoff_sgt']
    if cutoff is not None:
        dt = iso_sgt(cutoff)
        clock = cutoff.split('T')[1].removesuffix('+08:00')
        require(cutoff in doc.visible or
                (clock in doc.visible and re.search(r'\bSGT\b|Singapore|UTC\+0?8', doc.visible)),
                'Manifest cutoff must be supported by the original visible document')
        require(dt.date().isoformat() == record['date'], 'Original cutoff differs from edition date')
    external_links = []
    for tag, key, url in doc.links:
        parsed = urlsplit(url)
        if parsed.scheme or parsed.netloc:
            require(tag == 'a' and key == 'href' and parsed.scheme == 'https' and
                    parsed.hostname and not parsed.username and not parsed.password and not private_url(url),
                    'Original HTML contains a remote active asset or unsafe link')
            external_links.append(url)
        else:
            require(tag == 'a' and key == 'href' and not parsed.path and not parsed.query and parsed.fragment,
                    'Original HTML depends on an unmanifested local asset')
            require(unquote(parsed.fragment) in doc.ids, 'Original HTML contains a broken local anchor')
    require(external_links, 'Original report has no public source links')
    for css in doc.styles + [a.get('style', '') for _, a in doc.nodes]:
        require(not re.search(r'url\s*\(|@import\b|expression\s*\(', css, re.I),
                'Original CSS must not fetch unmanifested assets or execute code')
    executable = [s['text'] for s in doc.scripts if s['type'] != 'application/json'] + doc.events
    require(all(not NETWORK_SCRIPT.search(script) for script in executable),
            'Original script needs a separate review for network, execution, or parent navigation')
    return {'title': doc.title, 'source_links': len(external_links),
            'source_hosts': sorted({urlsplit(u).hostname for u in external_links}),
            'visuals': sum(t in {'svg', 'table', 'canvas'} for t, _ in doc.nodes),
            'executable_scripts': len(executable), 'text': doc.visible}


def validate_metadata(record):
    require(isinstance(record, dict) and set(record) == PUBLIC, 'Unexpected original-record fields')
    match = ID.fullmatch(record['id'])
    require(match and record['channel'] == 'earnings' and record['edition_type'] in KINDS,
            'Unsupported original report identity')
    require(match.group(1) == record['edition_type'] and match.group(2) == record['date'],
            'Original report ID, kind and date differ')
    require(datetime.fromisoformat(record['date']).date() <= datetime.now(SGT).date(),
            'Original report date is in the future')
    safe_text(record['title'])
    require(record['cutoff_sgt'] is None or iso_sgt(record['cutoff_sgt']) <= datetime.now(SGT),
            'Original report cutoff is in the future')
    verified = iso_sgt(record['verified_at_sgt'])
    require(verified <= datetime.now(SGT) and verified.date().isoformat() >= record['date'],
            'Original report verification time is invalid')
    require(record['cutoff_sgt'] is None or verified >= iso_sgt(record['cutoff_sgt']),
            'Original report verification precedes its cutoff')
    require(all(isinstance(record[k], str) and re.fullmatch('[a-f0-9]{64}', record[k])
                for k in ('full_report_sha256', 'review_sha256')), 'Original report digest is invalid')
    relative = PREFIX + record['id'] + '/index.html'
    require(record['full_report_url'] == relative, 'Noncanonical original report destination')
    require(isinstance(record['bytes'], int) and not isinstance(record['bytes'], bool) and
            0 < record['bytes'] <= 5_000_000, 'Original report size is invalid')
    return relative


def validate_record(record, site):
    relative = validate_metadata(record)
    path = Path(site) / relative
    require(path.is_file() and not path.is_symlink() and not path.parent.is_symlink(),
            'Original report file is missing or a symlink')
    require({p.name for p in path.parent.iterdir()} == {'index.html'},
            'Original report has unmanifested files')
    data = path.read_bytes()
    require(isinstance(record['bytes'], int) and not isinstance(record['bytes'], bool) and
            len(data) == record['bytes'] and digest(data) == record['full_report_sha256'],
            'Original report bytes differ from the accepted manifest')
    return inspect_html(data, record)


def validate_site(site):
    site = Path(site)
    path = site / MANIFEST
    if not path.exists():
        require(not (site / PREFIX).exists(), 'Original report folder lacks its manifest')
        return empty()
    require(not path.is_symlink(), 'Original manifest cannot be a symlink')
    manifest = read(path)
    require(isinstance(manifest, dict) and set(manifest) == {'schema', 'timezone', 'records'} and
            manifest['schema'] == 1 and manifest['timezone'] == 'Asia/Singapore' and
            isinstance(manifest['records'], list), 'Invalid original-report manifest')
    ids, hashes = set(), set()
    for record in manifest['records']:
        validate_record(record, site)
        require(record['id'] not in ids and record['full_report_sha256'] not in hashes,
                'Duplicate original identity or bytes')
        ids.add(record['id'])
        hashes.add(record['full_report_sha256'])
    folder = site / PREFIX
    require((not ids and not folder.exists()) or
            (folder.is_dir() and not folder.is_symlink() and {p.name for p in folder.iterdir()} == ids),
            'Original archive contains an unregistered destination')
    require(manifest['records'] == sorted(manifest['records'], key=lambda r: (r['date'], r['id']), reverse=True),
            'Original reports must be ordered newest first')
    return manifest


def preserve_manifest(previous, candidate):
    current = {r['id']: r for r in candidate['records']}
    require(all(current.get(r['id']) == r for r in previous['records']),
            'Published original record removed or changed; add a reviewed revision')


def review_record(core, review):
    require(isinstance(review, dict) and set(review) ==
            {'record_sha256', 'reviewer', 'approved_at_sgt', 'checks', 'notes'},
            'Explicit private original-document review required')
    require(review['record_sha256'] == digest(canonical(core)),
            'Original-document review does not bind the exact manifest and bytes')
    require(isinstance(review['reviewer'], str) and review['reviewer'].strip() and
            isinstance(review['notes'], str) and review['notes'].strip(),
            'Original-document review requires an accountable owner and actual review notes')
    require(isinstance(review['checks'], dict) and set(review['checks']) == CHECKS and
            all(value is True for value in review['checks'].values()),
            'Original-document publication checks have not all been completed')
    approved = iso_sgt(review['approved_at_sgt'])
    require(approved <= datetime.now(SGT) and approved.date().isoformat() >= core['date'],
            'Original-document review time is invalid')
    return {**core, 'review_sha256': digest(canonical(review)),
            'verified_at_sgt': review['approved_at_sgt']}


def accept(site, private_input):
    """Accept exact original files after an explicit private, hash-bound review."""
    site = Path(site)
    previous = validate_site(site)
    request = read(private_input)
    require(isinstance(request, dict) and set(request) == {'documents'} and
            isinstance(request['documents'], list), 'Private original input must list documents')
    existing = {r['id']: r for r in previous['records']}
    additions, sources = [], []
    for entry in request['documents']:
        require(set(entry) == {'source_file', 'record', 'review'}, 'Invalid private original input')
        core = entry['record']
        require(isinstance(core, dict) and set(core) == CORE, 'Invalid original public metadata')
        source = Path(entry['source_file']).resolve()
        require(source.is_file() and not source.is_relative_to(site.resolve()),
                'Original source must be a private complete file')
        data = source.read_bytes()
        require(digest(data) == core['full_report_sha256'] and len(data) == core['bytes'],
                'Original source changed after review')
        inspect_html(data, core)
        record = review_record(core, entry['review'])
        validate_metadata(record)
        if record['id'] in existing:
            require(existing[record['id']] == record, 'Existing original differs; use an explicit revision')
            continue
        require(not (site / record['full_report_url']).parent.exists(), 'Original destination already exists')
        additions.append(record)
        sources.append((source, site / record['full_report_url']))
        existing[record['id']] = record
    candidate = {**empty(), 'records': sorted(existing.values(), key=lambda r: (r['date'], r['id']), reverse=True)}
    preserve_manifest(previous, candidate)
    require(len({r['full_report_sha256'] for r in candidate['records']}) == len(candidate['records']),
            'Duplicate original bytes under different identities')
    for source, destination in sources:
        destination.parent.mkdir(parents=True)
        shutil.copyfile(source, destination)
    (site / MANIFEST).write_bytes(canonical(candidate))
    validate_site(site)
    return {'accepted': len(additions), 'total': len(candidate['records']),
            'paths': [MANIFEST] + [r['full_report_url'] for r in additions]}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--site', type=Path, default=ROOT / 'site')
    parser.add_argument('--private-input', type=Path)
    args = parser.parse_args()
    result = accept(args.site, args.private_input) if args.private_input else validate_site(args.site)
    print(json.dumps(result, ensure_ascii=False, indent=2))
