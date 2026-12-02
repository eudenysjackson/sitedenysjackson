/* Tool installation stays outside the checkout; no application npm dependencies.
   Instala só o Playwright Core usado por scripts/test-home-browser.js. */
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { TOOLS } = require('./development-tools');
const npm = process.platform === 'win32' ? process.execPath : 'npm';
const npmPrefix = process.platform === 'win32'
    ? [process.env.npm_execpath || path.join(path.dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js')] : [];
if (Number(process.versions.node.split('.')[0]) < 22) throw new Error('Use Node 22 ou superior.');
fs.mkdirSync(TOOLS, { recursive: true });
function version(name) {
    try { return JSON.parse(fs.readFileSync(path.join(TOOLS, 'node_modules', name, 'package.json'), 'utf8')).version; }
    catch { return ''; }
}
if (version('playwright-core') !== '1.57.0') {
    execFileSync(npm, [...npmPrefix, 'install', '--prefix', TOOLS, '--save-exact', '--no-audit', '--no-fund', 'playwright-core@1.57.0'], { cwd: TOOLS, stdio: 'inherit' });
}
console.log('Ferramentas prontas fora do checkout: Playwright Core 1.57.0.');
