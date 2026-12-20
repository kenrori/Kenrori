const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('Codex và Claude cùng trỏ tới quy trình đóng góp', () => {
  for (const file of ['AGENTS.md', 'CLAUDE.md'])
    assert.match(read(file), /\]\(CONTRIBUTING\.md\)/, file);
});

test('Liên kết tệp trong hướng dẫn phát triển còn tồn tại', () => {
  for (const file of ['AGENTS.md','CLAUDE.md','CONTRIBUTING.md','ARCHITECTURE.md',
    'DESIGN_SYSTEM.md','ROADMAP.md','TASKS.md','CHANGELOG.md','.github/pull_request_template.md']) {
    const body = read(file);
    assert.ok(body.trim(), file);
    for (const [, target] of body.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^(?:[a-z]+:|#)/i.test(target)) continue;
      const local = target.split(/[?#]/)[0];
      const dest = path.resolve(root, path.dirname(file), local);
      assert.ok(dest.startsWith(root + path.sep) && fs.existsSync(dest), file + ' → ' + target);
    }
  }
});
