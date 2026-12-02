const path = require('node:path');
const { execFileSync } = require('node:child_process');
const ROOT = path.resolve(__dirname, '..');
// Ferramentas de teste (Playwright) ficam fora do checkout.
const TOOLS = process.env.DJ_DEV_TOOLS_DIR || path.join(path.dirname(ROOT), 'shared', 'dj-development-tools');
function assertDevelopment(root = ROOT) {
    const branch = execFileSync('git', ['branch', '--show-current'], { cwd: root, encoding: 'utf8' }).trim();
    if (branch !== 'development/novo-site') throw new Error('Use a branch development/novo-site antes de iniciar o desenvolvimento.');
}
module.exports = { ROOT, TOOLS, assertDevelopment };
