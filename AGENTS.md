# Independent content publication
This repository owns new public research and Reuters news. Do not edit or deploy the Hub UI repository to publish content.
Read README.md. Use prepare_research_bundle.py and submit_research.py for complete reports. Private inputs and review receipts stay outside the repository. Never publish a summary as a full report.
Use import_hourly_news.py for reviewed Reuters metadata, preserving baseline history, IDs, times and connected versions. Publish only the changed feed and new archives.
Use latest main and non-force compare-and-swap updates. Wait for this repository's Pages deployment and verify live bytes before claiming success.
Do not change source automation schedules, credentials or older report destinations. The frozen baseline is public provenance, not permission to reissue old articles.

## Daily Market Intel dashboard publication

- For an explicit request to publish original prepared HTML unchanged, use the
  separate `original_reports.py` contract described in README. Preserve exact
  article bytes under `site/original-reports/` with a reviewed manifest. Keep
  private source locators and review notes outside Git. Do not silently convert an
  old original into a new V3 attestation or relax existing V3/history checks.
- The on-site archive may prefer the reviewed original for the same edition;
  existing immutable research files and URLs remain available. Check exact served
  bytes, source identity, date and the original article in its desktop/mobile
  reader before reporting publication.

- For recurring public earnings, bond and credit, and central-bank and policy editions, release the complete reviewed HTML dashboard through the existing full-report flow. Preserve its key-figure cards, substantive charts and dated tables, supporting values, source links, and coverage. Keep the Markdown edition for fallback and the home card as a preview.
- Prepare every new or revised Daily Desk topic with dated and sourced metrics and charts using `scripts/project_daily_desk.py`. Explain unavailable chart data in the visible dashboard. Use the exact Singapore cutoff and label each observation or estimate. Preserve the prior accepted edition when a candidate is incomplete or validation fails.
- Review facts, privacy and rights before release. Check the public dashboard and its full-report destination after deployment, including the mobile layout, chart and table values, and source links. See the Daily Desk section of `README.md`.

