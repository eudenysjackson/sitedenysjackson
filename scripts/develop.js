/* Ambiente local: gera o site e a revisão e serve a pasta do projeto em http://localhost:8080.
   Ctrl+C encerra. Nunca publica nem envia nada. O conteúdo é editado no sistema de gestão. */
const path = require('node:path');
const { spawn } = require('node:child_process');
const { ROOT, assertDevelopment } = require('./development-tools');
assertDevelopment();
require('./build-static').build();
require('./build-home-prototype').buildHomePrototype(path.join(ROOT, 'prototipo'));
const child = spawn(process.execPath, [path.join(ROOT, 'scripts/serve-static.js')], { cwd: ROOT, env: { ...process.env, DJ_SITE_PORT: '8080' }, stdio: 'inherit' });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill());
child.on('exit', code => { process.exitCode = code || 0; });
console.log('Revisão: http://localhost:8080/prototipo/index.html · site gerado: pasta _site');
