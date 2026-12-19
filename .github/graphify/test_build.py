import json
import tempfile
import unittest
from pathlib import Path
from build import allowed, validate

class PolicyTests(unittest.TestCase):
    def test_source_allowlist(self):
        for path in ("js/app.js", "js/sangtac.js", "sw.js", "supabase/functions/discord-notify/index.ts"):
            self.assertTrue(allowed(path), path)
        for path in ("novels/a.js", "data.json", "js/.env.js", "js/config.js", "js/secret.ts", "js/vendor/a.js", "js/x.min.js", "js/../data.js", "supabase/config.toml", "sql/schema.sql", "images/a.js"):
            self.assertFalse(allowed(path), path)

    def test_validate_and_block(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "graph.json").write_text(json.dumps({"nodes": [{"id": "a"}], "links": [{"source": "a", "target": "a"}]}))
            (root / "GRAPH_REPORT.md").write_text("# Report")
            (root / "graph.html").write_text("<html>graph</html>")
            validate(root, root / "safe", "1" * 40)
            self.assertTrue((root / "safe" / "SOURCE_COMMIT.txt").exists())
            (root / "GRAPH_REPORT.md").write_text("gh" + "p_" + "A" * 40)
            with self.assertRaisesRegex(RuntimeError, "publication blocked"):
                validate(root, root / "unsafe", "1" * 40)
            self.assertFalse((root / "unsafe").exists())
            (root / "GRAPH_REPORT.md").write_text("# Report")
            (root / "graph.json").write_text("{}")
            with self.assertRaisesRegex(RuntimeError, "no nodes"):
                validate(root, root / "empty", "1" * 40)

if __name__ == "__main__":
    unittest.main()
