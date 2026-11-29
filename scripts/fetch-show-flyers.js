/* Downloads the flyer of each show that has an Instagram post link (content/shows.json →
   instagram_url) into images/shows/<code>.jpg, so the Agenda shows it as a 4:5 card.
   Uses Instagram's public post-image address; no login or token involved.
   Usage: node scripts/fetch-show-flyers.js [--force] */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'images', 'shows');

function instagramCode(value) {
    const match = String(value || '').trim().match(/^https:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(?:p|reel|reels)\/([\w-]{5,40})\/?(?:[?#].*)?$/);
    return match ? match[1] : null;
}
function flyerPath(code) {
    return path.join(DIR, code + '.jpg');
}
async function download(code) {
    const response = await fetch(`https://www.instagram.com/p/${code}/media/?size=l`, { redirect: 'follow' });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const bytes = Buffer.from(await response.arrayBuffer());
    const jpeg = bytes[0] === 0xFF && bytes[1] === 0xD8;
    if (!jpeg || bytes.length < 5000 || bytes.length > 8 * 1024 * 1024) throw new Error('resposta não é uma imagem JPEG válida');
    fs.mkdirSync(DIR, { recursive: true });
    fs.writeFileSync(flyerPath(code), bytes);
    return bytes.length;
}
async function fetchShowFlyers({ force = false, log = console.log } = {}) {
    const { shows = [] } = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'shows.json'), 'utf8'));
    let changed = 0;
    for (const show of shows) {
        if (!show.instagram_url) continue;
        const code = instagramCode(show.instagram_url);
        if (!code) { log(`Flyer ignorado (${show.venue || show.date}): link do Instagram inválido.`); continue; }
        if (!force && fs.existsSync(flyerPath(code))) continue;
        try {
            const size = await download(code);
            changed++;
            log(`Flyer salvo: images/shows/${code}.jpg (${Math.round(size / 1024)} KB) — ${show.venue || show.date}`);
        } catch (error) {
            log(`Não foi possível baixar o flyer de ${show.venue || show.date}: ${error.message}`);
        }
    }
    return changed;
}
if (require.main === module) fetchShowFlyers({ force: process.argv.includes('--force') }).catch(error => { console.error(error.message); process.exitCode = 1; });
module.exports = { fetchShowFlyers, instagramCode, flyerPath, download };
