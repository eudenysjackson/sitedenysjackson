/* Prévia do rascunho do sistema de gestão: gera _site/previa/ (index.html + previa.js).
   A página abre em uma aba própria a partir da área "Site" do sistema Gestão Denys Jackson, recebe o
   rascunho por postMessage (só de origens do sistema) e monta as páginas no navegador com o MESMO
   código do site: sync-gestao.js (apply) + build-home-prototype.js (renderReviewPages). Nada é gravado:
   o "disco" é uma memória temporária preenchida com o conteúdo atual de /content/*.json.
   Uso: chamado por build-static.js. Não é indexada (noindex + robots.txt). */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const MODULES = ['build-static', 'fetch-show-flyers', 'build-home-prototype', 'sync-gestao'];
const CONTENT = ['home', 'about', 'gallery', 'shows', 'tribute', 'videos', 'site', 'social_proof', 'media'];

function listImages(dir = path.join(ROOT, 'images'), out = []) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) listImages(full, out);
        else out.push('/' + path.relative(ROOT, full).split(path.sep).join('/'));
    }
    return out;
}

// Ambiente mínimo de Node para os scripts do site rodarem no navegador.
const RUNTIME = String.raw`
var VFS = {}; // caminho absoluto ("/content/home.json") → texto
var EXISTE = {};
IMAGENS.forEach(function (p) { EXISTE[p] = true; });
function norm(p) {
  var partes = [];
  String(p).split('/').forEach(function (s) { if (!s || s === '.') return; if (s === '..') partes.pop(); else partes.push(s); });
  return '/' + partes.join('/');
}
var pathShim = {
  sep: '/',
  join: function () { return norm(Array.prototype.join.call(arguments, '/')); },
  resolve: function () { var r = ''; for (var i = 0; i < arguments.length; i++) { var a = String(arguments[i]); r = a.charAt(0) === '/' ? a : r + '/' + a; } return norm(r); },
  dirname: function (p) { var n = norm(p); return n.slice(0, n.lastIndexOf('/')) || '/'; },
  basename: function (p) { var n = norm(p); return n.slice(n.lastIndexOf('/') + 1); },
  extname: function (p) { var b = pathShim.basename(p), i = b.lastIndexOf('.'); return i > 0 ? b.slice(i) : ''; },
  relative: function (a, b) { return norm(b).slice(norm(a).length).replace(/^\//, ''); }
};
var fsShim = {
  existsSync: function (p) { p = norm(p); return Object.prototype.hasOwnProperty.call(VFS, p) || EXISTE[p] === true; },
  readFileSync: function (p) { p = norm(p); if (!Object.prototype.hasOwnProperty.call(VFS, p)) throw new Error('Arquivo indisponível na prévia: ' + p); return VFS[p]; },
  writeFileSync: function (p, v) { VFS[norm(p)] = String(v); },
  appendFileSync: function () {}, mkdirSync: function () {}, rmSync: function () {}, cpSync: function () {},
  renameSync: function (a, b) { VFS[norm(b)] = VFS[norm(a)]; delete VFS[norm(a)]; }
};
function semRede() { return Promise.reject(new Error('sem acesso à rede na prévia')); }
var processShim = { env: {}, argv: [], exitCode: 0 };
var cache = {};
function exigir(nome) {
  if (nome === 'node:fs' || nome === 'fs') return fsShim;
  if (nome === 'node:path' || nome === 'path') return pathShim;
  var chave = nome.replace(/^\.\//, '');
  if (!FONTES[chave]) throw new Error('Módulo indisponível na prévia: ' + nome);
  if (cache[chave]) return cache[chave].exports;
  var mod = { exports: {} };
  cache[chave] = mod;
  FONTES[chave](mod, mod.exports, exigir, '/scripts', processShim, semRede, undefined, { log: function () {}, error: function () {} });
  return mod.exports;
}
exigir.main = null;
`;

const PAGE = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex, nofollow">
<title>Prévia do rascunho — Denys Jackson</title>
<style>
  html, body { margin: 0; height: 100%; font-family: Inter, system-ui, sans-serif; background: #E0E6ED; color: #1F2937; }
  .barra { position: sticky; top: 0; z-index: 2; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 10px 16px; background: #1A1040; color: #fff; }
  .barra strong { font-weight: 800; margin-right: 8px; }
  .aviso { font-size: 13px; opacity: .8; margin-right: auto; }
  .barra button { font: inherit; font-size: 13px; border: 0; border-radius: 999px; padding: 6px 12px; cursor: pointer; background: rgba(255,255,255,.12); color: #fff; }
  .barra button[aria-pressed="true"] { background: #fff; color: #1A1040; font-weight: 700; }
  .grupo { display: flex; flex-wrap: wrap; gap: 6px; }
  .palco { display: flex; justify-content: center; height: calc(100% - 56px); }
  iframe { border: 0; width: 100%; height: 100%; background: #fff; }
  .celular iframe { width: 390px; max-width: 100%; box-shadow: 0 0 0 1px rgba(31,41,55,.15), 0 12px 40px rgba(31,41,55,.25); }
  .mensagem { max-width: 560px; margin: 64px auto; padding: 24px; background: rgba(255,255,255,.8); border-radius: 16px; line-height: 1.5; }
  .mensagem h1 { font-size: 20px; margin: 0 0 8px; }
</style>
</head>
<body>
<div class="barra">
  <strong>Prévia do rascunho</strong><span class="aviso">Só você vê. O site no ar não mudou.</span>
  <div class="grupo" id="paginas"></div>
  <div class="grupo"><button type="button" id="computador" aria-pressed="true">Computador</button><button type="button" id="celular" aria-pressed="false">Celular</button></div>
</div>
<div class="palco" id="palco"><div class="mensagem" id="mensagem"><h1>Carregando a prévia…</h1><p>Abra esta página pelo botão “Ver prévia” na área Site do sistema de gestão.</p></div></div>
<script src="previa.js"></script>
</body>
</html>
`;

const MAIN = String.raw`
var LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
var ORIGENS = ['https://gestao.denysjackson.com.br', 'https://bud-gestao-app.web.app', 'https://bud-gestao-app.firebaseapp.com'];
if (LOCAL) ORIGENS.push('http://localhost:5050', 'http://127.0.0.1:5050');
var NOMES = { 'index.html': 'Início', 'denys-jackson.html': 'Denys Jackson', 'na-ponta-dos-pes.html': 'O show', 'agenda.html': 'Agenda', 'na-midia.html': 'Na mídia', 'contato.html': 'Contato', 'material-contratante-np26.html': 'Material do contratante' };
var paginas = {}, rotas = {}, atual = 'index.html', recebido = false;
var palco = document.getElementById('palco');
var grupo = document.getElementById('paginas');

function mensagem(titulo, texto) {
  palco.textContent = '';
  var box = document.createElement('div'); box.className = 'mensagem';
  var h = document.createElement('h1'); h.textContent = titulo;
  var p = document.createElement('p'); p.textContent = texto;
  box.appendChild(h); box.appendChild(p); palco.appendChild(box);
}
function botoes() {
  grupo.textContent = '';
  Object.keys(paginas).forEach(function (rota) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = NOMES[rota] || rota; b.setAttribute('aria-pressed', rota === atual ? 'true' : 'false');
    b.onclick = function () { mostrar(rota); };
    grupo.appendChild(b);
  });
}
function mostrar(rota) {
  if (!paginas[rota]) return;
  atual = rota; botoes();
  palco.textContent = '';
  var f = document.createElement('iframe');
  f.title = 'Prévia: ' + (NOMES[rota] || rota);
  f.addEventListener('load', function () {
    var doc = f.contentDocument;
    if (!doc) return;
    // Links internos trocam de página dentro da prévia; o formulário não envia nada.
    doc.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a) return;
      var href = a.getAttribute('href') || '';
      if (href.charAt(0) === '#') return;
      var url;
      try { url = new URL(href, location.origin + '/'); } catch (x) { return; }
      if (url.origin !== location.origin) { a.target = '_blank'; a.rel = 'noopener'; return; }
      e.preventDefault();
      var destino = rotas[url.pathname.replace(/index\.html$/, '')];
      if (destino) { mostrar(destino); window.scrollTo(0, 0); }
    }, true);
    // Flyer da agenda ainda não baixado: o Instagram não deixa outros sites exibirem a imagem, então a
    // prévia usa a incorporação oficial do post, recortada para o card 4:5 (ao publicar, o site baixa a imagem).
    var embeds = [];
    Array.prototype.forEach.call(doc.querySelectorAll('a.review-flyer'), function (a) {
      var m = (a.getAttribute('href') || '').match(/^https:\/\/www\.instagram\.com\/p\/([\w-]{5,40})\/$/);
      if (!m || !a.querySelector('.review-poster')) return;
      var emb = doc.createElement('iframe');
      emb.src = 'https://www.instagram.com/p/' + m[1] + '/embed/';
      emb.title = 'Flyer do Instagram';
      emb.setAttribute('scrolling', 'no');
      emb.setAttribute('loading', 'lazy');
      emb.style.cssText = 'position:absolute;left:-1px;top:-56px;width:calc(100% + 2px);height:calc(100% + 400px);border:0;pointer-events:none;transform-origin:50% 56px';
      a.appendChild(emb);
      // Duas cópias escondidas, em larguras fixas, medem a proporção da imagem do post (ver abaixo).
      var sondas = [400, 540].map(function (largura) {
        var p = doc.createElement('iframe');
        p.src = emb.src; p.title = ''; p.setAttribute('aria-hidden', 'true'); p.tabIndex = -1;
        p.style.cssText = 'position:absolute;left:-10000px;top:0;width:' + largura + 'px;height:900px;border:0;visibility:hidden';
        doc.body.appendChild(p);
        return { janela: p, largura: largura, altura: 0 };
      });
      embeds.push({ emb: emb, a: a, sondas: sondas });
    });
    // A incorporação informa a própria altura (mensagem MEASURE). Entre duas larguras, só a imagem muda de
    // altura, então a diferença dá a proporção exata. Com ela, a imagem é ampliada e centralizada para
    // preencher o card 4:5, como o object-fit: cover do site faz com o flyer baixado.
    function ajustar(it) {
      var a1 = it.sondas[0], a2 = it.sondas[1];
      if (!a1.altura || !a2.altura) return;
      var r = (a2.altura - a1.altura) / (a2.largura - a1.largura);
      var w = it.emb.offsetWidth - 2;
      if (!w || !(r > 0.3 && r < 2)) return;
      var img = r * w, box = it.a.clientHeight, s = Math.max(1, box / img), sobra = img * s - box;
      it.emb.style.transform = 'translateY(' + (-sobra / 2) + 'px) scale(' + s + ')';
    }
    doc.defaultView.addEventListener('resize', function () { embeds.forEach(ajustar); });
    doc.defaultView.addEventListener('message', function (e) {
      if (e.origin !== 'https://www.instagram.com') return;
      var d;
      try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (x) { return; }
      if (!d || d.type !== 'MEASURE' || !d.details || !(d.details.height > 0)) return;
      embeds.forEach(function (it) {
        it.sondas.forEach(function (s) { if (s.janela.contentWindow === e.source) { s.altura = d.details.height; ajustar(it); } });
      });
    });
    doc.addEventListener('submit', function (e) { e.preventDefault(); alert('Na prévia o formulário não envia mensagens.'); }, true);
  });
  f.srcdoc = paginas[rota];
  palco.appendChild(f);
}
function modo(celular) {
  document.body.classList.toggle('celular', celular);
  document.getElementById('celular').setAttribute('aria-pressed', celular ? 'true' : 'false');
  document.getElementById('computador').setAttribute('aria-pressed', celular ? 'false' : 'true');
}
document.getElementById('celular').onclick = function () { modo(true); };
document.getElementById('computador').onclick = function () { modo(false); };

function carregarConteudo() {
  return Promise.all(CONTEUDO.map(function (nome) {
    return fetch('/content/' + nome + '.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('não foi possível ler ' + nome + '.json');
      return r.text();
    }).then(function (t) { VFS['/content/' + nome + '.json'] = t; });
  }));
}
function montar(pub, imagens) {
  // Limpa a memória de uma prévia anterior e recomeça do conteúdo no ar.
  Object.keys(VFS).forEach(function (k) { if (k !== '/index.html') delete VFS[k]; });
  var trocas = {};
  Object.keys(imagens || {}).forEach(function (id) {
    var dados = imagens[id];
    if (!/^[A-Za-z0-9_-]{6,40}$/.test(id) || typeof dados !== 'string' || !/^data:image\/(jpeg|png);base64,[A-Za-z0-9+\/=]+$/.test(dados)) return;
    var rel = '/images/uploads/gestao-' + id + '.jpg';
    VFS[rel] = ''; trocas[rel] = dados;
  });
  return carregarConteudo().then(function () {
    return exigir('./sync-gestao').apply(pub);
  }).then(function () {
    var site = exigir('./build-home-prototype');
    var html = site.renderReviewPages(site.loadReviewData(), 'pt', new Date(), { production: true });
    rotas = {};
    Object.keys(site.PROD_URLS).forEach(function (r) { rotas[site.PROD_URLS[r]] = r; rotas['/' + r] = r; });
    paginas = {};
    Object.keys(html).forEach(function (rota) {
      var h = html[rota];
      Object.keys(trocas).forEach(function (rel) { h = h.split(rel).join(trocas[rel]); });
      paginas[rota] = h.replace(/<head>/i, '<head><meta name="robots" content="noindex">');
    });
    mostrar(paginas[atual] ? atual : 'index.html');
  });
}
window.addEventListener('message', function (e) {
  if (ORIGENS.indexOf(e.origin) === -1 || e.source !== window.opener) return;
  var d = e.data || {};
  if (d.tipo !== 'previa-dados' || !d.pub || typeof d.pub !== 'object') return;
  recebido = true;
  mensagem('Montando a prévia…', 'Isso leva só alguns segundos.');
  montar(d.pub, d.imagens).catch(function (erro) {
    mensagem('A prévia não pôde ser montada', 'Motivo: ' + (erro && erro.message ? erro.message : erro) + '. O mesmo problema impediria a publicação; corrija no sistema e clique em “Ver prévia” de novo.');
  });
});
if (window.opener) window.opener.postMessage({ tipo: 'previa-pronta' }, '*');
setTimeout(function () {
  if (!recebido) mensagem('Nada para mostrar', 'Abra esta página pelo botão “Ver prévia” na área Site do sistema de gestão.');
}, 15000);
`;

function buildPreview(output = path.join(ROOT, '_site')) {
    const fontes = MODULES.map(name => {
        const src = fs.readFileSync(path.join(ROOT, 'scripts', name + '.js'), 'utf8');
        return `${JSON.stringify(name)}: function (module, exports, require, __dirname, process, fetch, Buffer, console) {\n${src}\n}`;
    });
    const js = `/* Gerado por scripts/build-preview.js — não editar. */\n(function () {\n`
        + `var IMAGENS = ${JSON.stringify(listImages())};\n`
        + `var CONTEUDO = ${JSON.stringify(CONTENT)};\n`
        + `var FONTES = {\n${fontes.join(',\n')}\n};\n`
        + RUNTIME
        + `VFS['/index.html'] = ${JSON.stringify(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'))};\n`
        + MAIN + '\n})();\n';
    const dir = path.join(output, 'previa');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), PAGE);
    fs.writeFileSync(path.join(dir, 'previa.js'), js);
    return dir;
}
module.exports = { buildPreview };
if (require.main === module) console.log('Prévia gerada em ' + buildPreview());
