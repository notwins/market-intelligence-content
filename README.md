# Independent Market Intelligence content
Public content site: https://notwins.github.io/market-intelligence-content/
Existing Hub UI: https://notwins.github.io/market-intelligence-hub/

This repository has its own GitHub Pages build, artifact and deployment. Its workflow never checks out or deploys the UI repository. UI rollback cannot replace this site's artifact.

## Publish a complete report
Prepare a private complete V3 report and metadata. Run:
`python scripts/prepare_research_bundle.py --channel earnings --report-dir <private-public-files> --metadata <private-metadata.json> --output <new-private-bundle>`
Channels: earnings, credit, policy, or standalone with --slug. Optional matching --brief. Review completeness, facts, privacy, rights and accessibility, then bind the private review receipt to the canonical record hash.
Run submit_research.py against THIS repository on latest main. Add only site/research/<dated-id>/* and site/data/research-records/<dated-id>.json. The immutable full report is never replaced by an extract. Same edition retries are no-ops; corrections use an explicit revision.
Run research_feed.py, the tests, and content_release.py with a NEW staging path outside the repository before a guarded non-force write. Wait for content.yml and verify the report, feed, link and runtime search in the Hub.

## Daily dashboards and the Daily Desk

For daily public earnings, bond and credit, and central-bank and policy reports, use the complete reviewed HTML dashboard as the full-report artifact under its existing channel. The home card can summarize the edition. The full report retains the headline metrics, charts, dated supporting tables, analysis, exact Singapore cutoff, public sources and coverage limits. Keep matching Markdown for fallback. Missing figures stay visibly unavailable. The publisher retains the last accepted edition if a candidate is incomplete or fails review.

The Daily Desk modal reads `site/data/daily-desk.json`. Start with a private input file with the four topic reports (`news`, `bonds`, `earnings` and `economy`) and an ISO Singapore cutoff for the edition. Add a `dashboard` object to every new or revised topic:

| Field | Contents |
| --- | --- |
| `metrics` | Array of `{label, value, as_of, source_url}` cards. Keep display units with the supplied value. |
| `charts` | Array of `{title, units, as_of, source_url, points, note}`. Each point has a `label` and a finite numeric `value`. The points are the dated, inspectable supporting values. Use `note` to explain the measure, basis or coverage. |
| `no_visuals_reason` | Required visible explanation if the `charts` array is empty. Use empty metric and chart arrays when no verified numerical observations are available. |

Supply only values supported by the reviewed source for the report. Each visual links to a public HTTPS URL already present in that topic's `sources`. The `as_of` field records the date or timestamp of the underlying observations. Use `YYYY-MM-DD` for a known date without an exact time, or an ISO timestamp with timezone when the time is known. The observation cannot be later than the edition cutoff. Keep estimates and analyst interpretation labelled.

Run `python3 scripts/project_daily_desk.py <private-completed-editions.json>` to project the accepted topic reports. The release and staging checks apply the same contract to direct feed edits and manual builds. The two-edition feed retains the preceding published edition. The two legacy prose editions can replay when their canonical record hashes match the published entries. The full reports and their dated public destinations follow the existing immutable publication rules above.

After release, verify the live Daily Desk modal and the complete HTML report on desktop and a narrow mobile viewport. Check that the metric cards, eligible charts, dated supporting values, coverage and source links are visible and readable. Confirm that the published date and cutoff match the accepted edition before recording success.

## Reuters
Use import_hourly_news.py with reviewed public-only input outside the repository. The frozen baseline preserves existing public history and version identities. Existing hourly archives and all older full reports remain at their ORIGINAL Hub URLs; no old research files are moved here. Do not rearchive baseline editions. New editions require hashed source identity and no private conversation URL.

## Original prepared HTML archive

The user-authorized original-document lane preserves already prepared HTML exactly,
including historical daily, weekly and compilation editions. It is distinct from
authoring a new V3 report: it does not reformat the article, add colour enrichment,
inject navigation, or claim that historical facts were researched again.

Use `scripts/original_reports.py --private-input <reviewed-private-input.json>`.
Each private input document contains its exact source file, the public record and
a hash-bound review of source identity, completeness, public boundaries, rights,
source links, self-contained assets and executable controls. Keep source-file IDs,
locations, reviewer identity and review notes outside Git. The public record stores
only the review hash and verification time alongside the original's date, title,
exact byte count, SHA-256 and destination. Unknown cutoffs remain null; known times
retain their supplied precision.

Owned paths are `site/original-reports/<original-id>/index.html` and
`site/data/original-reports.json`. The importer and release gate reject private
links, remote active assets, unmanifested dependencies, unsafe executable behavior,
invalid dates, changed bytes and unregistered files. The release checks verify these
files byte for byte, including after serving. Original archive records and files
are append-only; another prepared correction uses a new explicit revision.

The Hub archive prefers an original for the matching channel, date and edition
type. Daily and weekly editions on the same date remain separate. Earlier V3 URLs
and records continue to resolve unchanged. Search prefers the original daily
article where both versions exist. This is a controlled change to the displayed
archive destination, not a rewrite of immutable historical research files.

Run the normal complete content release suite before publication. Additionally
check the actual article popup, its controls, direct link and narrow mobile layout.
Do not describe a prompt update, repository commit, or successful build as a live
publication until the deployed manifest and exact HTML bytes have been verified.

The same independent-content ownership applies to the existing Top 30 earnings
quality articles: their original catalogue and exact HTML are stored under
`site/top30-earnings-quality/`. `scripts/top30_originals.py` validates their original
dated minute identities, titles, source counts, hashes, public boundaries and full
file inventory. The release retains all existing articles, skips navigation
injection, and verifies the catalogue and served HTML byte for byte. The Hub owns
only the calendar/list interface and reads these fixed content-site destinations.

## Owned paths and rollback
Research: site/research/<dated-id>/* plus site/data/research-records/<dated-id>.json.
News: site/data/hourly-news.json plus new site/data/hourly-archive/*.json.
Daily Desk: site/data/daily-desk.json, projected from completed reviewed editions.
Build code, pinned public standards and fallback card renderer are content-infrastructure changes, separate from ordinary publication commits.
Correct failed code by restoring explicit code paths on current main. Never roll content back to an earlier whole-site snapshot. A failed build leaves the last successful Pages artifact live. Append-only guards reject deletion or alteration of published research and prior news versions.
UI changes use the Hub repository and its deployment only. A UI release must retain the content-source reader contract; it must never overwrite, rebuild or roll back this content site.

## Baseline
Cutover source: Hub commit 3ed568866a968ef0c6d08f4387381f9fc4c46c68.
Only already-public news metadata and publication identities are retained as a validation baseline. Private material, credentials and review receipts are excluded.
At publication, full-page HTML receives the shared Hub navigation script. Each
direct URL, original source file and publication receipt stays the same. The
deployed HTML validator removes the one exact script tag to verify the original
digest, and non-HTML assets are verified byte for byte.

The content site is compatible with feed schema 1. Its pinned validators and renderer were taken from the reviewed Hub cutover; adopting future schema changes requires explicit compatibility tests. No runtime build dependency on the UI main branch exists.


## Exact pre-publication and live checks
Use a clean candidate based on current main. Run `python scripts/research_feed.py`,
`python -m unittest discover -s scripts -p 'test_*.py'`, then
`python scripts/content_release.py --output <new-private-staging-directory> --before <base-sha> --head <candidate-sha>`.
Publish only the accepted owned source paths, never generated feed/search files.
Wait for content.yml and check its live data readback, then verify the Hub browser
card/search and the full-report URL. No Hub commit or Hub deployment is needed.

The private review receipt contains exactly `record_sha256`, `approved_at_sgt`,
`complete`, `public_safe`, `rights_cleared`, and `reviewer`. The hash covers the
canonical prepared record. Set the three attestations to true only after actually
reviewing the full report, its public boundaries and rights. Never publish the
receipt or its reviewer identity. `submit_research.py` stores only its hash and
verification timestamp with the public record.

New content writes can use existing authorized Git authentication. If a connected
GitHub app cannot write this repository, do not add credentials or broaden its
permissions; use the already authorized Git path. Non-force push rejects a race;
refetch, reaccept and revalidate against the new head before retrying.
