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
INSERT_BEFORE = (
    re.compile(rb'</head\s*>', re.IGNORECASE),
    re.compile(rb'</body\s*>', re.IGNORECASE),
    re.compile(rb'</html\s*>', re.IGNORECASE),
)


def decorate(original, *, nvda_layman_entry=False):
    if NAVIGATION in original or NVDA_LAYMAN_ENTRY in original:
        raise ValueError('Archive navigation is already present')
    navigation = (NVDA_LAYMAN_ENTRY if nvda_layman_entry else b'') + NAVIGATION
    for pattern in INSERT_BEFORE:
        tag = pattern.search(original)
        if tag:
            return original[:tag.start()] + navigation + original[tag.start():]
    return original + navigation


def restore(deployed):
    """Require the exact navigation insertion at the renderer's chosen position."""
    if deployed.count(NAVIGATION) != 1:
        raise ValueError('Expected one shared archive navigation script')
    layman_entry = NVDA_LAYMAN_ENTRY in deployed
    navigation = (NVDA_LAYMAN_ENTRY if layman_entry else b'') + NAVIGATION
    original = deployed.replace(navigation, b'', 1)
    if decorate(original, nvda_layman_entry=layman_entry) != deployed:
        raise ValueError('Shared archive navigation script is out of position')
    return original
