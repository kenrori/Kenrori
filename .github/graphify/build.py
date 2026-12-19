"""Build input and validate public Graphify output. No source code is executed."""
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path, PurePosixPath

OUTPUTS = ("graph.json", "GRAPH_REPORT.md", "graph.html")
SECRET_PATTERNS = (
    r"-----BEGIN [A-Z ]*PRIVATE KEY-----",
    r"(?i)https://(?:canary\.|ptb\.)?(?:discord(?:app)?\.com)/api/webhooks/\d+/[\w-]{20,}",
    r"\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|sk-[A-Za-z0-9_-]{20,}|AIza[A-Za-z0-9_-]{35}|AKIA[A-Z0-9]{16}|sb_secret_[A-Za-z0-9_-]{15,})\b",
    r"\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b",
    r"""(?i)\b(?:api[_-]?key|service[_-]?role[_-]?key|password|secret|access[_-]?token)\s*[:=]\s*["'][^"'\s]{16,}["']""",
)

def allowed(path):
    p = PurePosixPath(path)
    if p.is_absolute() or ".." in p.parts or any(part.startswith(".") for part in p.parts):
        return False
    if any(part.lower() in {"node_modules", "vendor", "dist", "build", "cache", "fixtures", "data", "secrets", "credentials"} for part in p.parts):
        return False
    if re.search(r"(?i)(?:^|[._-])(?:secret|secrets|credential|credentials|config|env|backup|dump|fixture|test|min)(?:[._-]|$)", p.name):
        return False
    return path == "sw.js" or (
        (p.parts[0] == "js" or p.parts[:2] == ("supabase", "functions"))
        and p.suffix in {".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx"}
    )

def stage(root, target):
    paths = subprocess.check_output(
        ["git", "ls-files", "-z", "--", "js", "sw.js", "supabase/functions"],
        cwd=root,
    ).decode("utf-8").split("\0")
    target.mkdir(parents=True, exist_ok=False)
    count = 0
    for path in paths:
        if not path or not allowed(path):
            continue
        src = root / path
        if not src.is_file() or src.is_symlink() or any(parent.is_symlink() for parent in src.parents if parent != root):
            continue
        if src.stat().st_size > 2_000_000:
            continue
        dest = target / path
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, dest)
        count += 1
    if not count:
        raise RuntimeError("No source files selected")
    print(f"Selected {count} tracked source files (code only).")

def validate(source, destination, revision):
    if not re.fullmatch(r"[0-9a-f]{40}", revision):
        raise RuntimeError("Invalid source commit")
    texts = {}
    for name in OUTPUTS:
        file = source / name
        if not file.is_file() or file.is_symlink() or not 0 < file.stat().st_size <= 25_000_000:
            raise RuntimeError(f"Missing or oversized output: {name}")
        data = file.read_text(encoding="utf-8")
        if any(re.search(pattern, data) for pattern in SECRET_PATTERNS):
            raise RuntimeError(f"Potential credential in {name}; publication blocked. Review privately.")
        texts[name] = data
    graph = json.loads(texts["graph.json"])
    if not graph.get("nodes") or not (graph.get("links") or graph.get("edges")):
        raise RuntimeError("Graph has no nodes or edges")
    destination.mkdir(parents=True, exist_ok=False)
    for name in OUTPUTS:
        (destination / name).write_text(texts[name], encoding="utf-8")
    (destination / "SOURCE_COMMIT.txt").write_text(revision + "\n", encoding="utf-8")
    print(f"Validated graph: {len(graph['nodes'])} nodes; public credential-pattern check passed.")

if __name__ == "__main__":
    if sys.argv[1] == "stage":
        stage(Path(sys.argv[2]).resolve(), Path(sys.argv[3]))
    elif sys.argv[1] == "validate":
        validate(Path(sys.argv[2]), Path(sys.argv[3]), sys.argv[4])
    else:
        raise SystemExit("Expected stage or validate")
