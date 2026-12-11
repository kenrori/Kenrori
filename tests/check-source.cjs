const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const scripts = ['sw.js', ...fs.readdirSync(path.join(root, 'js')).filter(f => f.endsWith('.js')).map(f => 'js/' + f)];
let failed = false;
for (const file of scripts) {
  const result = spawnSync(process.execPath, ['--check', path.join(root, file)], {stdio: 'inherit'});
  if (result.status !== 0) failed = true;
}
for (const file of ['data.json', 'glossary.json', 'manifest.webmanifest']) {
  try { JSON.parse(fs.readFileSync(path.join(root, file), 'utf8')); console.log('JSON OK:', file); }
  catch (error) { console.error(file, error.message); failed = true; }
}
if (failed) process.exitCode = 1;
else console.log('Source checks passed:', scripts.length, 'scripts');
