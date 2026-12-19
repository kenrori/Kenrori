# Kenrori – coding agent instructions

- For architecture and cross-module changes, first consult `.github/graphify/output/GRAPH_REPORT.md` and `SOURCE_COMMIT.txt`, if available. Treat the graph as an index, not source of truth. If the graph is absent/stale, search current source directly.
- When a terminal with Graphify is available, use scoped queries: `graphify query "relevant symbol" --graph .github/graphify/output/graph.json`. Without a terminal, read the relevant report/graph entries then open the source. Verify inferred links and dynamic JS calls against code.
- Preserve existing behavior, mobile layouts, and GitHub Pages/Supabase architecture unless explicitly instructed otherwise. Run relevant tests in `tests/`; existing CI checks source and browsers.
- Never index user data, story text, secrets, live databases or credentials. Do not commit raw Graphify caches or publish unvalidated output. See `.github/graphify/README.md`.
