# Vega Architecture Explorer v0.1.0

Static document-to-device association explorer built with genuine Vega 5.33.0 (not Vega-Lite). All sample data is fictional.

## Run locally

Open `index.html` in a browser, or run `python3 -m http.server 8000` from this directory and visit http://localhost:8000. An internet connection is required to fetch the pinned Vega runtime from jsDelivr. The spec and data are embedded in the HTML for portability.

## Explore

- Filter by document name or ID, device name or ID, and one of six device categories.
- KPIs count distinct document IDs, distinct device IDs and matching association records.
- The distribution chart counts association records, not distinct devices.
- Export matching records as CSV (including all five AssociationRelation fields and both names).
- Expand the Cypher equivalent to inspect query parameters.

The Vega pipeline is contained in `dashboard.vg.json` and embedded unchanged in `index.html`. When changing the spec, keep the embedded JSON synchronized. The relationship dataset drives the lookup joins; IDs must be unique within each object dataset. Relations in this demo are directed Document → Device. This is a fixed one-hop join, not a recursive graph query engine.

## Test

```sh
npm install --no-save vega@5.33.0
node test.cjs
```

Tests run against genuine Vega, check all six device types, combined and case-insensitive filters, ID searches, empty results, reset, SVG rendering, KPI values, and CSV content. The UI logic is exercised through a minimal DOM stub; this is not a full browser interaction test.

## GitHub Pages

Create a public repository called `vega-architecture-explorer`. Upload the contents of this folder to the root of its default branch, including `index.html`, `dashboard.vg.json`, `test.cjs`, `README.md` and `.nojekyll`. In Settings → Pages, select Deploy from a branch, choose main (or the actual default branch) and /(root), and save. Wait for deployment, then open the Pages URL shown in the settings. Do not add private enterprise datasets to a public repository or website.

No backend, database, API token, OpenSearch credentials or build step is needed. This version is aimed at small demo datasets; no dynamic multi-hop traversal or production index connection is included. The Vega SVG table has a horizontal scroll container on small screens.
