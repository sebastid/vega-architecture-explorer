# Vega Architecture Explorer v0.2.0

[Live dashboard](https://sebastid.github.io/vega-architecture-explorer/)

Static document-to-device association explorer built with genuine Vega 5.33.0 (not Vega-Lite). All sample data is fictional.

## Explore

- Filter by document name/ID, terminal device name/ID and terminal device category.
- Choose a maximum depth of 1 (direct), 2, or 3 directed relationships. All matching paths of length 1 through the selected maximum are returned.
- Click a document node to set the document filter; click a device node to set the terminal device ID and clear the device-type filter. Other filters are retained.
- Inspect the layered relationship graph, path results and distribution by terminal device type.
- KPIs count distinct documents, distinct terminal devices and matching paths. Multiple different paths to the same terminal device count separately. The graph deduplicates edges at each hop; the same device may appear in multiple layers.
- Export matching paths as CSV. The from/to columns identify the document and terminal device, not a new stored direct edge. For multi-hop rows, the complete path IDs, path names and hop count describe the underlying relationships.
- Expand the conceptual Cypher query to inspect parameters.

## Vega traversal design

The five-property AssociationRelation schema is unchanged: `from_obj_id`, `to_obj_id`, `from_obj_type`, `to_obj_type`, `rel_info_filter`. The sample has 6 documents, 7 devices, 15 document-to-device and 8 device-to-device relations. Relationship direction is preserved.

The Vega pipeline builds an adjacency dataset by aggregating outgoing device relationships, then uses `lookup` and `flatten` to expand them in two additional stages. Explicit cycle checks prevent revisiting a device in the same path. A union of the three hop datasets drives the filtered result, graph nodes and edges, KPI and distribution aggregates. All traversal, filtering and graph marks are implemented using the genuine Vega v5 specification. No external graph library is needed. This fixed-depth example is not an unbounded or general Cypher interpreter.

The same `dashboard.vg.json` is embedded in `index.html`; keep them synchronized when editing. This is a fixed-layout graph for the fictional fixture; for production data, generate the graph-node catalog from your object inventory and choose scalable graph layouts and server-side filtering. IDs must be unique within each object type.

## Run locally

Open `index.html` in a browser, or run `python3 -m http.server 8000` in the repository root and visit http://localhost:8000. An internet connection is required to load the pinned Vega runtime from jsDelivr.

## Test

```sh
npm install --no-save vega@5.33.0
node test.cjs
```

Tests compare Vega against an independent directed graph traversal for all six device categories and all three depth settings. Also checks case-insensitive and ID filtering, empty results, reset, graph edge/node membership, SVG rendering, KPI and CSV results.

## Deployment

GitHub Pages publishes the root of `main`. No backend, database, credentials or build step required. The dashboard shows fictional data only; do not publish private enterprise data to this public repository. On smaller screens, the Vega graph and table scroll horizontally.
