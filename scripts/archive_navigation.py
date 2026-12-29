"""Add the shared Hub navigation to a served HTML document without rewriting its body."""
import re

NAVIGATION = b'<script defer data-mih-archive-navigation src="/market-intelligence-hub/archive-navigation.js"></script>'
NVDA_TECHNICAL_EDITION = 'standalone-nvda-earnings-quality-risk-2026-11-30'
NVDA_LAYMAN_EDITION = NVDA_TECHNICAL_EDITION + '-r2'
NVDA_LAYMAN_ENTRY = (
    '<script data-mih-layman-entry>(()=>{'
    'const query=new URLSearchParams(location.search);'
    'const back=query.get("mih-section-return");'
    'if(location.hash||query.has("archive-navigation")||query.get("view")==="technical"||'
    '(back&&back!=="/market-intelligence-hub/nvda-history.html"))return;'
    f'const next=new URL("../{NVDA_LAYMAN_EDITION}/index.html",location.href);'
    'next.search=location.search;location.replace(next.href);'
    '})();</script>'
).encode('ascii')
USD_STORIES_EDITION = 'standalone-why-hold-usd-2026-12-03'
USD_ILLUSTRATED_EDITION = USD_STORIES_EDITION + '-r2'
USD_ILLUSTRATED_ENTRY = (
    '<script data-mih-illustrated-edition>(()=>{'
    'if(new URLSearchParams(location.search).get("view")==="original")return;'
    f'const next=new URL("../{USD_ILLUSTRATED_EDITION}/index.html",location.href);'
    'next.search=location.search;next.hash=location.hash;location.replace(next.href);'
    '})();</script>'
    f'<noscript><meta http-equiv="refresh" content="0;url=../{USD_ILLUSTRATED_EDITION}/index.html"></noscript>'
).encode('ascii')
NVDA_ACCUMULATOR_EDITION = 'standalone-nvda-accumulator-in-plain-english-2026-12-03'
NVDA_ACCUMULATOR_V2 = NVDA_ACCUMULATOR_EDITION + '-r2'
NVDA_ACCUMULATOR_V3 = NVDA_ACCUMULATOR_EDITION + '-r3'
NVDA_SN_PRICING_EDITION = 'standalone-nvda-sn-pricing-2026-12-29'
NVDA_SN_PRICING_V2 = NVDA_SN_PRICING_EDITION + '-r2'
NVDA_ACCUMULATOR_ENTRIES = {
    edition: (
        '<script data-mih-accumulator-edition>(()=>{'
        'if(new URLSearchParams(location.search).get("view")==="original")return;'
        f'const next=new URL("../{edition}/index.html",location.href);'
        'next.search=location.search;next.hash=location.hash;location.replace(next.href);'
        '})();</script>'
    ).encode('ascii')
    for edition in (NVDA_ACCUMULATOR_V2, NVDA_ACCUMULATOR_V3, NVDA_SN_PRICING_V2)
}
EDITION_ENTRIES = (*NVDA_ACCUMULATOR_ENTRIES.values(), USD_ILLUSTRATED_ENTRY, NVDA_LAYMAN_ENTRY)
INSERT_BEFORE = (
    re.compile(rb'</head\s*>', re.IGNORECASE),
    re.compile(rb'</body\s*>', re.IGNORECASE),
    re.compile(rb'</html\s*>', re.IGNORECASE),
)


def nvda_accumulator_routes(record_ids):
    routes = {}
    if NVDA_ACCUMULATOR_V3 in record_ids:
        routes[NVDA_ACCUMULATOR_EDITION] = NVDA_ACCUMULATOR_V3
        routes[NVDA_ACCUMULATOR_V2] = NVDA_ACCUMULATOR_V3
    elif NVDA_ACCUMULATOR_V2 in record_ids:
        routes[NVDA_ACCUMULATOR_EDITION] = NVDA_ACCUMULATOR_V2
    if NVDA_SN_PRICING_V2 in record_ids:
        routes[NVDA_SN_PRICING_EDITION] = NVDA_SN_PRICING_V2
    return routes


def decorate(original, *, nvda_layman_entry=False, usd_illustrated_entry=False, nvda_accumulator_target=None):
    if any(tag in original for tag in (NAVIGATION, *EDITION_ENTRIES)):
        raise ValueError('Archive navigation is already present')
    entries = (
        NVDA_ACCUMULATOR_ENTRIES[nvda_accumulator_target] if nvda_accumulator_target else b'',
        USD_ILLUSTRATED_ENTRY if usd_illustrated_entry else b'',
        NVDA_LAYMAN_ENTRY if nvda_layman_entry else b'',
    )
    entry = next(filter(None, entries), b'')
    navigation = entry + NAVIGATION
    for pattern in INSERT_BEFORE:
        tag = pattern.search(original)
        if tag:
            return original[:tag.start()] + navigation + original[tag.start():]
    return original + navigation


def restore(deployed):
    """Require the exact navigation insertion at the renderer's chosen position."""
    if deployed.count(NAVIGATION) != 1:
        raise ValueError('Expected one shared archive navigation script')
    entry = next((entry for entry in EDITION_ENTRIES if entry in deployed), b'')
    accumulator_target = next((edition for edition, script in NVDA_ACCUMULATOR_ENTRIES.items()
                               if script == entry), None)
    navigation = entry + NAVIGATION
    original = deployed.replace(navigation, b'', 1)
    if decorate(original, nvda_layman_entry=entry == NVDA_LAYMAN_ENTRY,
                usd_illustrated_entry=entry == USD_ILLUSTRATED_ENTRY,
                nvda_accumulator_target=accumulator_target) != deployed:
        raise ValueError('Shared archive navigation script is out of position')
    return original
