/* Traz para o site o conteúdo PUBLICADO na área "Site" do sistema Gestão Denys Jackson.
   Lê só os nós públicos do banco (site/status, site/publicado e site/arquivosPublicos): nenhum token
   ou senha é usado. Tudo é validado antes de gravar em content/*.json e images/uploads/.
   Uso: node scripts/sync-gestao.js [--force]
   Saída: "changed=true|false" em $GITHUB_OUTPUT (quando existir), para o workflow decidir o deploy. */
const fs = require('node:fs');
const path = require('node:path');
const { fetchShowFlyers, download: downloadInstagram } = require('./fetch-show-flyers');

const ROOT = path.resolve(__dirname, '..');
const DB = process.env.GESTAO_DB || 'https://bud-gestao-default-rtdb.firebaseio.com'; // GESTAO_DB: só para testes locais
const CONTENT = path.join(ROOT, 'content');
const VERSION_FILE = path.join(CONTENT, 'gestao-versao.json');
const STATUS = ['confirmado', 'esgotado', 'cancelado'];
const PRESS_TYPES = ['newspaper', 'government', 'website', 'radio'];
const SOCIAL = ['instagram', 'facebook', 'youtube', 'tiktok', 'threads', 'sandwiche'];
const MATERIALS = ['release', 'media_kit', 'synopsis', 'credits', 'rider', 'photos'];

const readJson = name => JSON.parse(fs.readFileSync(path.join(CONTENT, name + '.json'), 'utf8'));
const writeJson = (name, value) => fs.writeFileSync(path.join(CONTENT, name + '.json'), JSON.stringify(value, null, 2) + '\n');

function fail(message) { throw new Error(message); }
function text(value, max = 600, field = 'texto') {
    if (value == null) return '';
    if (typeof value !== 'string' && typeof value !== 'number') fail(`Campo inválido: ${field}`);
    const out = String(value).replace(/\r\n/g, '\n').trim();
    if (out.length > max) fail(`Texto longo demais em ${field} (máx. ${max})`);
    return out;
}
function https(value, field, host) {
    const raw = text(value, 500, field);
    if (!raw) return '';
    let url;
    try { url = new URL(raw); } catch { fail(`Endereço inválido em ${field}`); }
    if (url.protocol !== 'https:') fail(`Use https:// em ${field}`);
    if (host && url.hostname !== host) fail(`${field} precisa ser um link de ${host}`);
    return url.href;
}
function lang(value, max, field) {
    if (typeof value === 'string') return { pt: text(value, max, field), en: '', es: '' };
    const v = value || {};
    return { pt: text(v.pt, max, field), en: text(v.en, max, field), es: text(v.es, max, field) };
}
function list(value, field, max = 200) {
    if (value == null) return [];
    // O Realtime Database devolve listas como objetos quando há buracos; normaliza.
    const arr = Array.isArray(value) ? value : typeof value === 'object' ? Object.keys(value).sort((a, b) => a - b).map(k => value[k]) : fail(`Lista inválida: ${field}`);
    const out = arr.filter(item => item != null);
    if (out.length > max) fail(`Itens demais em ${field}`);
    return out;
}
function hash(value) {
    let h = 5381;
    for (const c of String(value)) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
    return h.toString(36);
}

async function getJson(node) {
    const response = await fetch(`${DB}/${node}.json`);
    if (!response.ok) fail(`Banco respondeu ${response.status} em ${node}`);
    return response.json();
}

// Imagens: "/images/..." já existente no site, ou "gestao:<id>" enviada pelo sistema.
async function image(value, field) {
    const raw = text(value, 300, field);
    if (!raw) return '';
    if (raw.startsWith('/images/')) {
        if (raw.includes('..') || !/^\/images\/[\w .()\/-]+\.(?:jpe?g|png|webp)$/i.test(raw)) fail(`Imagem inválida em ${field}`);
        if (!fs.existsSync(path.join(ROOT, raw.slice(1)))) fail(`Imagem não encontrada no site: ${raw}`);
        return raw;
    }
    const id = (raw.match(/^gestao:([A-Za-z0-9_-]{6,40})$/) || [])[1];
    if (!id) fail(`Imagem inválida em ${field}`);
    for (const ext of ['jpg', 'png']) {
        const rel = `/images/uploads/gestao-${id}.${ext}`;
        if (fs.existsSync(path.join(ROOT, rel.slice(1)))) return rel;
    }
    const file = await getJson(`site/arquivosPublicos/${id}`);
    if (!file || typeof file.dados !== 'string') fail(`Arquivo da imagem não publicado: ${id}`);
    const match = file.dados.match(/^data:image\/(jpeg|png);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) fail(`Formato de imagem não aceito: ${id}`);
    const bytes = Buffer.from(match[2], 'base64');
    const jpeg = bytes[0] === 0xFF && bytes[1] === 0xD8;
    const png = bytes.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]));
    if ((match[1] === 'jpeg' && !jpeg) || (match[1] === 'png' && !png) || bytes.length > 3 * 1024 * 1024) fail(`Imagem corrompida ou grande demais: ${id}`);
    const rel = `/images/uploads/gestao-${id}.${jpeg ? 'jpg' : 'png'}`;
    fs.mkdirSync(path.join(ROOT, 'images', 'uploads'), { recursive: true });
    fs.writeFileSync(path.join(ROOT, rel.slice(1)), bytes);
    console.log(`Imagem salva: ${rel} (${Math.round(bytes.length / 1024)} KB)`);
    return rel;
}

async function apply(pub) {
    if (!pub || typeof pub !== 'object') fail('Conteúdo publicado vazio');
    const home = readJson('home'), site = readJson('site'), about = readJson('about'), gallery = readJson('gallery');

    // Textos: só chaves que já existem no site (as novas de Instagram/imprensa são criadas abaixo).
    const textos = pub.textos || {};
    for (const key of Object.keys(textos)) {
        if (!home.copy[key]) continue;
        const v = lang(textos[key], 2000, 'texto ' + key);
        if (!v.pt) fail(`Texto em português vazio: ${key}`);
        home.copy[key] = { pt: v.pt, en: v.en || v.pt, es: v.es || v.pt };
    }

    // Contato e redes
    const contato = pub.contato || {};
    if (contato.email != null) {
        const email = text(contato.email, 120, 'e-mail');
        if (!/^[^\s<>"'@]+@[^\s<>"'@]+\.[^\s<>"'@]+$/.test(email)) fail('E-mail de contato inválido');
        site.email = email;
    }
    if (contato.phone != null) {
        const phone = text(contato.phone, 40, 'telefone');
        if (!/^[\d\s()+-]{8,}$/.test(phone)) fail('Telefone inválido');
        site.phone = phone;
    }
    if (contato.social) for (const k of SOCIAL) if (contato.social[k] != null) site.social[k] = https(contato.social[k], 'rede ' + k);

    // Fotos principais
    const fotos = pub.fotos || {};
    if (fotos.hero) site.hero_image = await image(fotos.hero, 'foto de capa');
    if (fotos.hero_mobile) site.hero_image_mobile = await image(fotos.hero_mobile, 'foto de capa (celular)');
    if (fotos.sobre) about.main_photo = await image(fotos.sobre, 'foto da página Sobre');

    // Missão e objetivo (página Sobre)
    for (const key of ['mission', 'objective']) {
        if (!pub.sobre || !pub.sobre[key]) continue;
        const v = lang(pub.sobre[key], 2000, key);
        if (!v.pt) fail(`Texto em português vazio: ${key}`);
        about[key + '_pt'] = v.pt; about[key + '_en'] = v.en || v.pt; about[key + '_es'] = v.es || v.pt;
    }

    // Agenda
    const shows = [];
    for (const [i, s] of list(pub.shows, 'agenda', 100).entries()) {
        const date = text(s.date, 10, 'data do show');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail(`Data inválida no show ${i + 1}`);
        const status = STATUS.includes(s.status) ? s.status : 'confirmado';
        const ig = https(s.instagram_url, 'post do Instagram do show', null);
        shows.push({
            date, time: text(s.time, 20, 'horário'), venue: text(s.venue, 120, 'local'), city: text(s.city, 80, 'cidade'),
            ticket_url: https(s.ticket_url, 'link de ingresso'), ...(ig ? { instagram_url: ig } : {}),
            banner: await image(s.banner, 'flyer do show'), hide_info: false, status
        });
        if (!shows[shows.length - 1].venue) fail(`Show ${i + 1} sem local`);
    }

    // Galeria
    const photos = [];
    for (const p of list(pub.galeria, 'galeria', 200)) {
        const pos = /^\d+(?:\.\d+)?% \d+(?:\.\d+)?%$/.test(p.position || '') ? p.position : '50% 50%';
        photos.push({ image: await image(p.image, 'foto da galeria'), caption: text(p.caption, 120, 'legenda'), position: pos, position_mobile: pos, scale: 100 });
    }
    gallery.photos = photos;

    // Vídeos, Instagram e imprensa
    const media = { videos: [], instagram: [], instagram_photos: [], press: [], booking_videos: [] };
    for (const v of list(pub.videos, 'vídeos')) {
        const id = String(v.id || '').match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/)?.[1] || (/^[\w-]{11}$/.test(v.id || '') ? v.id : null);
        if (!id) fail('Link de vídeo do YouTube inválido');
        media.videos.push({ id, title: text(v.title, 120, 'título do vídeo') });
        if (v.contratante) media.booking_videos.push(id);
    }
    for (const p of list(pub.instagram, 'Instagram')) {
        const code = String(p.code || '').match(/instagram\.com\/(?:[\w.]+\/)?(?:p|reel|reels)\/([\w-]{5,40})/)?.[1] || (/^[\w-]{5,40}$/.test(p.code || '') ? p.code : null);
        if (!code) fail('Link de post do Instagram inválido');
        const t = lang(p.titulo, 120, 'título do post');
        if (!t.pt) fail('Post do Instagram sem título');
        let title = t.pt;
        const translated = (t.en && t.en !== t.pt) || (t.es && t.es !== t.pt);
        if (/^ig_[a-z_]+$/.test(p.chave || '') || translated) {
            let key = /^ig_[a-z_]+$/.test(p.chave || '') ? p.chave : 'ig_g_' + (code.toLowerCase().replace(/[^a-z]/g, '') || 'post');
            home.copy[key] = { pt: t.pt, en: t.en || t.pt, es: t.es || t.pt };
            title = key;
        }
        media.instagram.push({ code, title, photo: Math.max(0, Math.min(999, Number(p.photo) || 0)) });
    }
    for (const c of list(pub.instagramFotos, 'fotos do Instagram')) {
        const code = String(c || '').match(/instagram\.com\/(?:[\w.]+\/)?(?:p|reel|reels)\/([\w-]{5,40})/)?.[1] || (/^[\w-]{5,40}$/.test(c || '') ? c : null);
        if (!code) fail('Link de foto do Instagram inválido');
        media.instagram_photos.push(code);
    }
    for (const p of list(pub.imprensa, 'imprensa')) {
        const url = https(p.url, 'link da matéria');
        if (!url) fail('Matéria sem link');
        const resumo = lang(p.resumo, 600, 'resumo da matéria');
        if (!resumo.pt) fail('Matéria sem resumo em português');
        const key = /^press_[a-z0-9_]+$/.test(p.chave || '') ? p.chave : 'press_g' + hash(url);
        home.copy[key] = { pt: resumo.pt, en: resumo.en || resumo.pt, es: resumo.es || resumo.pt };
        media.press.push({
            outlet: text(p.outlet, 80, 'veículo'), type: PRESS_TYPES.includes(p.type) ? p.type : 'website', url,
            headline: text(p.headline, 200, 'título da matéria'), summary: key, date: text(p.date, 10, 'data da matéria')
        });
    }

    // Sem fotos próprias, o site mostra só as fotos do Instagram; sem nenhuma das duas, não publica.
    if (!photos.length && !media.instagram_photos.length) fail('Deixe pelo menos uma foto na galeria ou uma foto do Instagram');

    // Materiais para contratantes (só links do Google Drive)
    if (pub.materiais) for (const k of MATERIALS) if (pub.materiais[k]) home.materials[k] = https(pub.materiais[k], 'material ' + k, 'drive.google.com');

    writeJson('home', home); writeJson('site', site); writeJson('about', about); writeJson('gallery', gallery);
    writeJson('shows', { shows }); writeJson('media', media);

    // Capas do Instagram e flyers: tenta baixar; se o Instagram recusar, o site usa uma foto da galeria / cartaz.
    for (const code of [...media.instagram.map(p => p.code), ...media.instagram_photos]) {
        const file = path.join(ROOT, 'images', 'instagram', code + '.jpg');
        if (fs.existsSync(file)) continue;
        try {
            const tmp = await downloadInstagram(code);
            fs.mkdirSync(path.dirname(file), { recursive: true });
            fs.renameSync(path.join(ROOT, 'images', 'shows', code + '.jpg'), file);
            console.log(`Capa do Instagram salva: ${code} (${Math.round(tmp / 1024)} KB)`);
        } catch (error) { console.log(`Capa do Instagram não baixada (${code}): ${error.message}`); }
    }
    await fetchShowFlyers({ log: m => console.log('[agenda] ' + m) });
}

async function main() {
    const force = process.argv.includes('--force');
    const status = await getJson('site/status');
    const local = fs.existsSync(VERSION_FILE) ? JSON.parse(fs.readFileSync(VERSION_FILE, 'utf8')) : {};
    let changed = false;
    if (!status || !status.versao) console.log('Nada publicado ainda no sistema de gestão.');
    else if (!force && status.versao === local.versao) console.log('Site já está na versão publicada: ' + status.versao);
    else {
        const pub = await getJson('site/publicado');
        if (!pub || pub.versao !== status.versao) fail('Versão publicada incompleta; tente de novo em instantes.');
        await apply(pub);
        fs.writeFileSync(VERSION_FILE, JSON.stringify({ versao: status.versao, publicadoEm: status.publicadoEm || null }, null, 2) + '\n');
        console.log('Conteúdo atualizado para a versão ' + status.versao);
        changed = true;
    }
    if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\n`);
}
if (require.main === module) main().catch(error => { console.error('Sincronização interrompida: ' + error.message); process.exitCode = 1; });
module.exports = { apply };
