/* Development pages assembled from the original site's components and CMS data.
   Nothing in this module changes the public root, sitemap, Pages or main. */
const fs = require('node:fs');
const path = require('node:path');
const { render, element } = require('./build-static');
const { instagramCode, flyerPath } = require('./fetch-show-flyers');
const ROOT = path.resolve(__dirname, '..');
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const read = name => JSON.parse(fs.readFileSync(path.join(ROOT, 'content', name + '.json'), 'utf8'));
// Approved menu (29/11/2026): Início · Sobre · O show · Agenda · Mídia · Contato.
// The press/booking page is withheld until its access model is decided.
const ROUTES = [
    ['index.html', 'nav_home'], ['denys-jackson.html', 'nav_artist'],
    ['na-ponta-dos-pes.html', 'nav_show'], ['agenda.html', 'nav_agenda'],
    ['na-midia.html', 'nav_media'], ['contato.html', 'nav_contact']
];
const FORM_ACTION = 'https://formspree.io/f/xwvwgzjp';
// Booking kit for contractors: not in the menu, not indexed, sent by the production team by link.
const BOOKING_ROUTE = 'material-contratante-np26.html';
// Stage videos from the "Na Ponta dos Pés" series on Denys's YouTube channel (@DenysJacksonn).
const STAGE_VIDEOS = [
    ['EdJmy1GW2JU', 'Dangerous'], ['sNOG6Jkn9KY', 'Medley Off the Wall'], ['Jbhx3hliuDM', 'Remember the Time'],
    ['rUvqs14QX-g', 'Thriller'], ['qXv_edkh_g4', 'Beat It'], ['j4Dx8fnKdHg', 'The Way You Make Me Feel'],
    ['vZAFp6L-mfQ', 'Medley J5'], ['uNfDsWxDfVc', 'Smooth Criminal'], ['9xXlivpEFoo', 'Human Nature'],
    ['kYhQniqYlq4', "Wanna Be Startin' Somethin'"], ['KyDC9yynAgg', 'In the Closet'],
    ['2cI6ZoNTxPA', "They Don't Care About Us"], ['snguq71uAmo', 'Jam']
];
// Stage/show videos on Denys's Instagram (titles from his own captions). Poster: the post's own
// cover saved at images/instagram/<code>.jpg; until then a gallery photo (index) stands in.
// Title: a song name (same in every language) or a copy key (ig_*) translated per language.
const INSTAGRAM_POSTS = [
    ['DcrbZThlsST', 'Dangerous', 1],
    ['DcejesDRNCH', 'ig_barra', 3],
    ['DcG_7xqp8QZ', 'We Are Here to Change the World', 5],
    ['Dbs_H8dx9sH', 'ig_thriller', 7],
    ['DbMKCjphp2T', 'ig_new_songs', 11],
    ['DbMJ85TRRFh', 'Human Nature', 4],
    ['DbA5Dd0REL_', 'Another Part of Me', 6],
    ['DbdNtfwxP0X', 'ig_mario_lago', 8],
    ['Dbk96wKI-Y2', 'ig_moonwalk', 9],
    ['Da0ceC_xfKV', 'ig_raul_cortez', 2],
    ['DbGCjHQBfZt', 'ig_audience', 0]
];
// Recent stage photos on Denys's Instagram; shown only once their own image is saved locally.
const INSTAGRAM_PHOTOS = ['DdrXomjCdKr', 'DcCM7T3iVY6', 'Db3-QvVCQ9N', 'DbBUtiDFvqC', 'DbZDBefiYUA', 'DbT_9qdj8Se', 'DbJA0PHFkvd', 'DavlwVUCYFr'];
// Press coverage, newest first: outlet, type, link, headline as published, summary, date
// (headlines/dates checked on each page, 29/11/2026; summaries follow each article's own lead).
// Headlines stay as published (Portuguese, marked lang="pt"); summaries are copy keys (press_*).
const PRESS_LINKS = [
    ['O Dia', 'newspaper', 'https://odia.ig.com.br/duque-de-caxias/2026/07/7274553-teatro-raul-cortez-em-caxias-recebe-tributo-a-michael-jackson.html', 'Teatro Raul Cortez, em Caxias, recebe tributo a Michael Jackson', 'press_odia', '07/2026'],
    ['Prefeitura de Duque de Caxias', 'government', 'https://portal.duquedecaxias.rj.gov.br/noticia/tributo-a-michael-jackson-agita-final-de-semana-no-teatro-raul-cortez-confira-a-programacao-7130', 'Tributo a Michael Jackson agita final de semana no Teatro Raul Cortez', 'press_prefeitura', '07/2026'],
    ['Site da Baixada', 'website', 'https://sitedabaixada.com.br/cultura/2026/07/07/em-nova-data-tributo-a-michael-jackson-agita-final-de-semana-no-teatro-raul-cortez-confira-a-programacao', 'Em nova data, tributo a Michael Jackson agita final de semana no Teatro Raul Cortez', 'press_baixada', '07/2026'],
    ['Sou Méier', 'website', 'https://soumeier.com.br/todas-as-noticias/eventos/imperator-anuncia-tributo-a-michael-jackson-repleto-de-sucessos/', 'Imperator anuncia tributo a Michael Jackson repleto de sucessos', 'press_meier_2025', '10/2025'],
    ['Rádio Nacional / EBC', 'radio', 'https://radios.ebc.com.br/tarde-nacional-rio-de-janeiro/2024/12/cover-de-michael-jackson-conquista-publico-no-rio', 'Cover de Michael Jackson conquista o público no Rio', 'press_radio', '12/2024'],
    ['Sou Méier', 'website', 'https://soumeier.com.br/todas-as-noticias/eventos/tributo-a-michael-jackson-chega-ao-imperator-no-meier/', 'Tributo a Michael Jackson chega ao Imperator no Méier', 'press_meier_2024', '10/2024']
];
// Trimmed, lightweight TV logos (images/media) so they sit centred in the badge.
const TV_LOGOS = { Globo: 'globo', Multishow: 'multishow', Record: 'record' };
const ICONS = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',
    chevronLeft: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>',
    chevronRight: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>',
    whatsapp: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.8z"/><path d="M9.2 8.6c.2-.4.5-.4.8-.4h.5c.2 0 .4.1.5.4l.6 1.4c.1.2 0 .5-.1.7l-.5.6c.6 1.1 1.5 2 2.6 2.6l.6-.5c.2-.2.5-.2.7-.1l1.4.6c.3.1.4.3.4.5v.5c0 .3 0 .6-.4.8-.6.4-1.5.5-2.3.2a9 9 0 0 1-4.8-4.8c-.3-.8-.2-1.7.2-2.3z" fill="currentColor" stroke="none"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>',
    facebook: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4a21 21 0 0 0-2.3-.1c-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21z"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3z"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M16.6 3c.3 2.2 1.6 3.6 3.7 3.8v2.9a7 7 0 0 1-3.6-1.1v6.2a5.7 5.7 0 1 1-5.7-5.7l.6.1v3a2.8 2.8 0 1 0 2 2.7V3z"/></svg>',
    threads: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M16.5 11.2c-.4-2.3-2-3.5-4.3-3.5-2.6 0-4.2 1.8-4.2 4.3s1.7 4.3 4.2 4.3c2.2 0 3.6-1.2 3.6-2.8 0-1.4-1.2-2.4-3.4-2.4-1.6 0-2.6.7-2.6 1.6 0 .8.7 1.4 1.9 1.4 2.4 0 4.1-2.2 4.1-5.3C15.8 5.9 13.9 4 11.6 4 7.4 4 5 7.3 5 12c0 4.8 2.6 8 7 8 3.2 0 5.6-1.7 6.4-4.3"/></svg>',
    link: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>'
};
function assetPath(value) {
    if (!/^\/images\/[\w .()\/-]+\.(?:jpe?g|png|webp)$/i.test(value || '') || value.includes('..')) throw new Error('Invalid prototype image path');
    if (!fs.existsSync(path.join(ROOT, value.slice(1)))) throw new Error('Missing prototype image: ' + value);
    return encodeURI(value);
}
// Production URLs (clean, Portuguese) for each page.
const SITE_URL = 'https://denysjackson.com.br';
const PROD_URLS = {
    'index.html': '/', 'denys-jackson.html': '/sobre/', 'na-ponta-dos-pes.html': '/o-show/',
    'agenda.html': '/agenda/', 'na-midia.html': '/midia/', 'contato.html': '/contato/',
    'material-contratante-np26.html': '/material-contratante-np26/'
};
function external(value, host) {
    const url = new URL(value);
    if (url.protocol !== 'https:' || (host && url.hostname !== host)) throw new Error('Invalid professional material URL');
    return esc(url.href);
}
function youtubeId(value) {
    const id = String(value || '').match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/)?.[1] || (/^[\w-]{11}$/.test(value) ? value : null);
    if (!id) throw new Error('Invalid video ID');
    return id;
}
// Shows stay listed through their own date and disappear on the next day (Rio de Janeiro time).
function todayInRio(now = new Date()) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
function upcomingShows(shows, now = new Date()) {
    const today = todayInRio(now);
    return shows.filter(s => /^\d{4}-\d{2}-\d{2}$/.test(s.date || '') && s.date >= today && s.status !== 'cancelado').sort((a, b) => a.date.localeCompare(b.date));
}
function replaceContent(html, id, content) {
    const e = element(html, id);
    return html.slice(0, e.inner) + content + html.slice(e.end);
}
function extract(html, id) {
    const e = element(html, id);
    return html.slice(e.start, e.after);
}
function renderReviewPages(data, lang = 'pt', now = new Date(), { production = false } = {}) {
    if (!['pt', 'en', 'es'].includes(lang)) throw new Error('Unsupported prototype language');
    // Review pages live in /prototipo/ (relative ".."); production pages use root-absolute paths.
    const base = production ? '' : '..';
    const asset = value => base + assetPath(value);
    const { home, site, about, gallery, social_proof } = data;
    if (!/^[^\s<>"'@]+@[^\s<>"'@]+$/.test(site.email || '')) throw new Error('Invalid contact email');
    // Validate every managed material/image, even if a particular page omits it.
    Object.values(home.materials).forEach(value => external(value, 'drive.google.com'));
    const copy = { ...home.copy };
    for (const key of ['mission', 'objective']) copy['about_' + key] = Object.fromEntries(['pt', 'en', 'es'].map(l => [l, about[key + '_' + l] || about[key + '_pt']]));
    const text = key => {
        if (typeof copy[key]?.[lang] !== 'string') throw new Error('Missing home copy: ' + key);
        return esc(copy[key][lang]);
    };
    const span = key => `<span data-i18n="home.${key}">${text(key)}</span>`;
    const paragraph = (key, classes = 'text-slate-600 text-[15px] leading-relaxed') => `<p class="${classes}" data-i18n="home.${key}">${text(key)}</p>`;
    // Original section header: gold label above the large graphite title.
    const header = (label, title, tag = 'h1') => `<div class="text-center review-heading"><span class="section-label" data-i18n="home.${label}">${text(label)}</span><${tag} data-i18n="home.${title}">${text(title)}</${tag}></div>`;
    let digits = String(site.phone || '').replace(/\D/g, '');
    if (!digits.startsWith('55')) digits = '55' + digits;
    const whatsapp = 'https://wa.me/' + digits;
    // "Fale com a produção" opens a WhatsApp chat with the production team.
    const contact = `<a class="btn-primary" href="${whatsapp}" target="_blank" rel="noopener">${span('contact_cta')}</a>`;
    // Card action: soft indigo pill, no arrows anywhere on the site (Denys, 29/11/2026).
    const more = (route, key) => `<a class="review-pill" href="${route}">${span(key)}</a>`;
    const section = (content, classes = 'max-w-6xl') => `<section class="py-3 md:py-4"><div class="${classes} mx-auto px-4">${content}</div></section>`;
    const root = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    // Reuse the original bio/photo grid, three cards, navigation and footer.
    const original = render(root, { ...data, shows: { shows: [] } });
    let artist = extract(original, 'sobre');
    artist = artist.replace(/<span class="section-label"[^>]*>[^<]*<\/span>/, `<span class="section-label" data-i18n="home.label_artist">${text('label_artist')}</span>`);
    artist = artist.replace('<h2 class="section-title">Denys Jackson</h2>', `<h1 class="section-title">Denys Jackson</h1>`);
    // Expanded biography (29/11/2026): only facts from the 2026 release/synopsis, Denys's own
    // biography on the current site and the catalogued press coverage.
    artist = replaceContent(artist, 'about-bio', ['bio_origin', 'bio_career', 'bio_stages', 'bio_media', 'bio_training'].map(key => paragraph(key)).join(''));
    artist = replaceContent(artist, 'about-mission', span('about_mission'));
    artist = replaceContent(artist, 'about-objective', span('about_objective'));
    artist = replaceContent(artist, 'about-community', span('community_body'));
    artist = artist.replace(/src="(\/images\/[^"\n]+)"/g, (_, url) => `src="${base}${url}"`);
    const navMarkup = route => {
        const desktop = ROUTES.map(([url, key]) => `<a href="${url}" class="nav-link${url === route ? ' active' : ''}"${url === route ? ' aria-current="page"' : ''}>${span(key)}</a>`).join('');
        const mobile = ROUTES.map(([url, key]) => `<a href="${url}" class="mobile-nav-link"${url === route ? ' aria-current="page"' : ''}>${span(key)}</a>`).join('');
        const languages = `<div class="flex items-center gap-1 ml-4 text-xs" aria-label="Idioma">${['pt','en','es'].map(l => `<button class="lang-btn${lang === l ? ' active' : ''}" data-lang="${l}" aria-pressed="${lang === l}">${l.toUpperCase()}</button>`).join('<span class="text-slate-400" aria-hidden="true">|</span>')}</div>`;
        let nav = extract(root, 'navbar');
        const from = nav.indexOf('                <!-- Desktop Nav -->');
        const to = nav.indexOf('                <!-- Mobile Menu Button -->');
        nav = nav.slice(0, from) + `<div class="review-desktop-nav items-center review-nav-links">${desktop}${languages}</div>\n` + nav.slice(to);
        nav = nav.replace('href="#home"', 'href="index.html"').replace(/src="images\//g, `src="${base}/images/`);
        nav = nav.replace('id="menu-toggle" class="md:hidden p-2" aria-label="Menu"', 'id="menu-toggle" class="review-menu-toggle p-2" aria-label="Menu" aria-controls="mobile-menu" aria-expanded="false"');
        if (route !== 'index.html') nav = nav.replace('id="navbar"', 'id="navbar" class="scrolled"').replace('class="scrolled" class="', 'class="scrolled ');
        return nav + `<div id="mobile-overlay" hidden></div><aside id="mobile-menu" class="review-mobile-menu" aria-label="Menu" hidden><div class="flex items-center justify-between pb-4 mb-4 border-b border-slate-200"><strong class="text-dj-indigo">MENU</strong><button id="sidebar-close" class="p-2" aria-label="Fechar"><svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="m6 6 12 12M6 18 18 6" stroke-width="2"/></svg></button></div><div class="flex flex-col gap-3">${mobile}</div><div class="mt-6 pt-4 border-t border-slate-200">${languages}</div></aside>`;
    };

    /* ---------- Shared components ---------- */
    // Video card with thumbnail preview; opens inside the page, plain YouTube link without JS.
    // Thumbnails are served from the site itself (images/videos/<id>.jpg) when available.
    const thumbnail = id => fs.existsSync(path.join(ROOT, 'images', 'videos', id + '.jpg')) ? asset('/images/videos/' + id + '.jpg') : `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
    const videoCard = (id, title, badge = '') => `<a class="review-video" href="https://www.youtube.com/watch?v=${id}" data-video="${id}" data-title="${esc(title)}" target="_blank" rel="noopener"><img src="${thumbnail(id)}" alt="" loading="lazy" decoding="async"><span class="review-video-shade" aria-hidden="true"></span>${badge}<span class="review-video-play" aria-hidden="true">${ICONS.play}</span><span class="review-video-title">${esc(title)}</span><span class="sr-only">— ${text('play_video')}</span></a>`;
    const photos = gallery.photos.map(item => item.photo || item).map(p => {
        const thumb = p.image.replace(/\.[^/.]+$/, '-thumb.jpg');
        const position = /^\d+(?:\.\d+)?% \d+(?:\.\d+)?%$/.test(p.position || '') ? p.position : '50% 50%';
        return { full: asset(p.image), image: asset(fs.existsSync(path.join(ROOT, thumb.slice(1))) ? thumb : p.image), caption: p.caption || 'Denys Jackson em cena', position };
    });
    // Stage videos open where they were published (YouTube or Instagram), in a new tab.
    const linkCard = (href, title, poster, platform, hidden, position = '50% 50%') => `<a class="review-video" href="${esc(href)}" target="_blank" rel="noopener"${hidden ? ' tabindex="-1" aria-hidden="true"' : ''}><img src="${poster}" alt="" loading="lazy" decoding="async" style="object-position:${position}"><span class="review-video-shade" aria-hidden="true"></span><span class="review-video-badge">${ICONS[platform]}${platform === 'youtube' ? 'YouTube' : 'Instagram'}</span><span class="review-video-play" aria-hidden="true">${ICONS.play}</span><span class="review-video-title">${/^ig_[a-z_]+$/.test(title) ? span(title) : esc(title)}</span>${hidden ? '' : `<span class="sr-only"> — ${platform === 'youtube' ? 'YouTube' : 'Instagram'}</span>`}</a>`;
    const igPoster = code => fs.existsSync(path.join(ROOT, 'images', 'instagram', code + '.jpg')) ? asset('/images/instagram/' + code + '.jpg') : null;
    const stageVideos = hidden => [
        ...STAGE_VIDEOS.map(([id, title]) => linkCard(`https://www.youtube.com/watch?v=${id}`, title, thumbnail(id), 'youtube', hidden)),
        ...INSTAGRAM_POSTS.map(([code, title, index]) => { const own = igPoster(code); const p = photos[index % photos.length]; return linkCard(`https://www.instagram.com/p/${code}/`, title, own || p.image, 'instagram', hidden, own ? '50% 30%' : p.position); })
    ];
    // Alternate YouTube and Instagram so both platforms are evenly spread along the strip.
    const mix = cards => { const yt = cards.slice(0, STAGE_VIDEOS.length), ig = cards.slice(STAGE_VIDEOS.length), out = []; while (yt.length || ig.length) { if (yt.length) out.push(yt.shift()); if (ig.length) out.push(ig.shift()); } return out; };
    const videoMarquee = () => `<div class="review-marquee review-marquee-videos"><div class="review-marquee-track">${mix(stageVideos(false)).join('')}${mix(stageVideos(true)).join('')}</div></div>`;
    // Photos glide slowly in two rows moving in opposite directions; pause on hover; enlarge on click.
    // Instagram stage photos (link to the post) mixed into the rows once their images are saved.
    const igPhotos = INSTAGRAM_PHOTOS.map(code => ({ code, image: igPoster(code) })).filter(p => p.image);
    const photoTile = (p, n, hidden) => p.code
        ? `<a class="review-marquee-photo review-marquee-ig" href="https://www.instagram.com/p/${p.code}/" target="_blank" rel="noopener"${hidden ? ' tabindex="-1" aria-hidden="true"' : ''}><img src="${p.image}" alt="${hidden ? '' : text('ig_photo_alt')}" loading="lazy" decoding="async"><span class="review-video-badge">${ICONS.instagram}Instagram</span></a>`
        : `<button type="button" class="review-marquee-photo" data-photo="${p.full}" data-caption="${esc(p.caption)}"${hidden ? ' tabindex="-1" aria-hidden="true"' : ` aria-label="${text('photo_open')} ${n}"`}><img src="${p.image}" alt="${hidden ? '' : esc(p.caption)}" loading="lazy" decoding="async" style="object-position:${p.position}"></button>`;
    const photoRow = (list, reverse) => {
        const set = hidden => list.map(([p, n]) => photoTile(p, n, hidden)).join('');
        return `<div class="review-marquee${reverse ? ' review-marquee-reverse' : ''}"><div class="review-marquee-track">${set(false)}${set(true)}</div></div>`;
    };
    const tiles = photos.map((p, i) => [p, i + 1]);
    const half = Math.ceil(tiles.length / 2), igHalf = Math.ceil(igPhotos.length / 2);
    const weave = (own, ig) => { const out = []; own.forEach((t, i) => { out.push(t); if (i % 2 === 1 && ig.length) out.push([ig.shift()]); }); return out.concat(ig.map(p => [p])); };
    const marquee = () => photoRow(weave(tiles.slice(0, half), igPhotos.slice(0, igHalf)), false) + photoRow(weave(tiles.slice(half), igPhotos.slice(igHalf)), true);
    const photoDialog = `<dialog id="lightbox" class="items-center justify-center p-4" aria-label="Fotografia"><button id="lightbox-close" class="absolute top-4 right-4 text-white text-3xl" aria-label="Fechar">×</button><img id="lightbox-img" class="max-w-full max-h-[85vh] object-contain rounded-lg" alt=""><p id="lightbox-caption" class="absolute bottom-6 left-1/2 -translate-x-1/2 text-sm text-center"></p></dialog>`;
    const videoDialog = `<dialog id="video-dialog" class="review-video-dialog" aria-label="Vídeo"><button type="button" id="video-close" class="review-video-close" aria-label="${text('video_close')}">×</button><div class="review-video-frame"></div></dialog>`;

    /* ---------- Pages ---------- */
    const homePage = `<section id="home" class="hero-section"><picture class="review-hero-art"><source media="(max-width:767px)" srcset="${asset(site.hero_image_mobile)}"><img src="${asset(site.hero_image)}" alt="Denys Jackson" fetchpriority="high"></picture><div class="hero-overlay"></div><h1 class="sr-only">Denys Jackson — Na Ponta dos Pés, espetáculo tributo a Michael Jackson</h1></section>` + section(`<div class="text-center"><span class="section-label">Denys Jackson</span><h2 class="section-title">Na Ponta dos Pés</h2><p class="text-slate-500 mt-3">${span('independent')}</p><div class="flex flex-wrap justify-center gap-4 review-intro-actions"><a class="btn-primary" href="contato.html">${span('hire')}</a><a class="review-btn-glass" href="na-ponta-dos-pes.html">${span('discover')}</a></div></div>`) + section(`<div class="grid md:grid-cols-2 gap-6"><article class="glass-strong p-6 md:p-8 review-card"><span class="section-label" data-i18n="home.label_artist">${text('label_artist')}</span><h2 class="text-xl font-bold text-slate-800 mt-2 mb-4">Denys Jackson</h2>${paragraph('artist_body')}<div class="mt-6">${more('denys-jackson.html', 'learn_artist')}</div></article><article class="glass-strong p-6 md:p-8 review-card"><span class="section-label" data-i18n="home.label_show">${text('label_show')}</span><h2 class="text-xl font-bold text-slate-800 mt-2 mb-4">Na Ponta dos Pés</h2>${paragraph('show_body')}<div class="mt-6">${more('na-ponta-dos-pes.html', 'discover')}</div></article></div>`);

    // Duration and format break into two balanced lines on phones ("Aproximadamente / 90 minutos").
    const facts = ['fact_duration', 'fact_rating', 'fact_format', 'fact_venues'].map(key => `<li class="review-fact${['fact_duration', 'fact_format'].includes(key) ? ' review-fact-split' : ''}"><span data-i18n="home.${key}">${text(key)}</span></li>`).join('');
    const showCard = name => `<article class="glass p-6 md:p-8 review-show-card"><span class="section-label" data-i18n="home.card_${name}_label">${text('card_' + name + '_label')}</span><h2 class="text-xl font-bold text-slate-800 mt-2 mb-3" data-i18n="home.card_${name}_title">${text('card_' + name + '_title')}</h2>${paragraph('card_' + name + '_body')}</article>`;
    const showPage = section(header('label_show', 'show_title') + `<div class="glass-strong p-6 md:p-10 review-copy">${paragraph('show_intro')}<ul class="review-facts">${facts}</ul></div><div class="grid md:grid-cols-2 gap-6 mt-6">${['bad', 'dangerous', 'effects', 'classics'].map(showCard).join('')}</div>`)
        + `<section class="py-3 md:py-4"><div class="max-w-6xl mx-auto px-4 text-center review-heading"><h2 class="section-title" data-i18n="home.video_title">${text('video_title')}</h2><p class="text-slate-500 mt-3" data-i18n="home.videos_hint">${text('videos_hint')}</p></div>${videoMarquee()}</section>`
        + `<section class="py-3 md:py-4"><div class="max-w-6xl mx-auto px-4 text-center review-heading"><h2 class="section-title" data-i18n="home.gallery_title">${text('gallery_title')}</h2></div>${marquee()}<div class="text-center mt-10">${contact}</div></section>` + photoDialog;

    // Agenda: every show is a 4:5 card (Instagram post format). Flyer source, in order: the
    // Instagram post's image (saved by fetch-show-flyers.js), an uploaded flyer, or a poster
    // generated in the site's colours.
    const MONTHS = ['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ'];
    const showCards = upcomingShows(data.shows.shows, now).map(s => {
        const [y, m, d] = s.date.split('-').map(Number);
        if (!y || !MONTHS[m - 1] || !d) throw new Error('Invalid show date: ' + s.date);
        const code = s.instagram_url ? instagramCode(s.instagram_url) : null;
        if (s.instagram_url && !code) throw new Error('Invalid Instagram post link: ' + s.instagram_url);
        const post = code ? `https://www.instagram.com/p/${code}/` : '';
        const flyer = code && fs.existsSync(flyerPath(code)) ? asset('/images/shows/' + code + '.jpg') : s.banner ? asset(s.banner) : '';
        const label = `${d} ${MONTHS[m - 1]}${s.time ? ' · ' + s.time : ''} — ${s.venue}, ${s.city}`;
        const art = flyer
            ? `<img src="${flyer}" alt="Flyer: ${esc(label)}" loading="lazy" decoding="async">`
            : `<div class="review-poster" role="img" aria-label="${esc(label)}"><span class="review-poster-brand">Na Ponta dos Pés</span><span class="review-poster-day">${d}</span><span class="review-poster-month" data-month="${s.date}">${MONTHS[m - 1]} ${y}</span><span class="review-poster-venue">${esc(s.venue)}</span><span class="review-poster-city">${esc(s.city)}${s.time ? ' · ' + esc(s.time) : ''}</span></div>`;
        const flyerBox = post ? `<a class="review-flyer" href="${post}" target="_blank" rel="noopener">${art}</a>` : `<div class="review-flyer">${art}</div>`;
        // The action is always "Comprar ingresso" (Denys, 29/11/2026); until the ticket link is
        // filled in the editor it shows disabled. Only a sold-out show replaces it.
        const action = s.status === 'esgotado' ? `<span class="review-sold-out">${span('sold_out')}</span>`
            : s.ticket_url ? `<a href="${external(s.ticket_url)}" target="_blank" rel="noopener" class="btn-primary w-full">${span('buy_ticket')}</a>`
            : `<span class="btn-primary w-full review-btn-disabled" aria-disabled="true">${span('buy_ticket')}</span>`;
        return `<article class="review-show" data-show-date="${s.date}">${flyerBox}${action ? `<div class="review-show-action">${action}</div>` : ''}</article>`;
    });
    const agendaEmpty = `<div id="shows-empty" class="glass-strong p-6 md:p-8 text-center py-12"${showCards.length ? ' hidden' : ''}><span class="review-empty-icon">${ICONS.calendar}</span><p class="text-slate-500 text-lg font-semibold" data-i18n="home.agenda_soon">${text('agenda_soon')}</p><p class="text-slate-400 text-sm mt-2" data-i18n="home.agenda_follow">${text('agenda_follow')}</p><div class="flex flex-wrap gap-3 justify-center mt-6"><a class="btn-primary" href="${whatsapp}" target="_blank" rel="noopener">${span('agenda_city')}</a><a class="review-btn-glass" href="${external(site.social.instagram)}" target="_blank" rel="noopener">${ICONS.instagram}Instagram</a></div></div>`;
    const agendaPage = section(header('label_agenda', 'agenda_heading') + `<div id="shows-list" class="review-shows-grid">${showCards.join('')}</div>${agendaEmpty}`, 'max-w-5xl');

    const tvCards = social_proof.logos.filter(logo => /youtube\.com|youtu\.be/.test(logo.url)).map(logo => {
        const key = logo.name.includes('Globo') ? 'globo_context' : logo.name.includes('Record') ? 'record_context' : 'multishow_context';
        const slug = Object.entries(TV_LOGOS).find(([k]) => logo.name.includes(k))?.[1];
        const logoSrc = slug && fs.existsSync(path.join(ROOT, 'images', 'media', slug + '.png')) ? asset('/images/media/' + slug + '.png') : asset(logo.image);
        const badge = `<span class="review-video-logo"><img src="${logoSrc}" alt="${esc(logo.name)}" loading="lazy"></span>`;
        // TV reports open on YouTube, like the stage videos (Denys, 29/11/2026).
        const id = youtubeId(logo.url);
        const card = `<a class="review-video" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener"><img src="${thumbnail(id)}" alt="" loading="lazy" decoding="async"><span class="review-video-shade" aria-hidden="true"></span>${badge}<span class="review-video-play" aria-hidden="true">${ICONS.play}</span><span class="review-video-title">${esc(logo.name)}</span><span class="sr-only"> — YouTube</span></a>`;
        return `<article class="review-media-card">${card}${paragraph(key, 'text-slate-500 text-sm leading-relaxed mt-3 px-1')}</article>`;
    }).join('');
    const pressCards = PRESS_LINKS.map(([name, type, url, headline, summary, date]) => `<article class="glass review-press-card"><div class="review-press-top"><span class="section-label" data-i18n="home.${type}">${text(type)}</span><span class="review-press-date">${esc(date)}</span></div><strong class="review-press-outlet">${esc(name)}</strong><h3 lang="pt-BR">${esc(headline)}</h3><p class="review-press-summary" data-i18n="home.${summary}">${text(summary)}</p><div class="review-press-action"><a class="review-pill" href="${external(url)}" target="_blank" rel="noopener">${span('read_article')}</a></div></article>`).join('');
    const mediaPage = section(header('label_media', 'media_heading') + `<h2 class="review-subtitle" data-i18n="home.media_tv">${text('media_tv')}</h2><div class="grid md:grid-cols-3 gap-6">${tvCards}</div><h2 class="review-subtitle mt-10" data-i18n="home.media_press">${text('media_press')}</h2><div class="grid md:grid-cols-3 gap-6">${pressCards}</div>`);

    const field = (key, input) => `<div><label class="form-label" for="f-${key}" data-i18n="home.field_${key}">${text('field_' + key)}</label>${input}</div>`;
    const option = (value, key) => `<option value="${value}" data-i18n="home.${key}">${text(key)}</option>`;
    const form = `<form id="contact-form" action="${FORM_ACTION}" method="POST" class="space-y-4" novalidate>
<input type="hidden" name="_subject" id="f-mail-subject" value="[Site] Contato">
<div class="review-hp" aria-hidden="true"><label for="f-gotcha">Não preencha</label><input type="text" id="f-gotcha" name="_gotcha" tabindex="-1" autocomplete="off"></div>
<div class="grid sm:grid-cols-2 gap-4">${field('name', '<input type="text" id="f-name" name="name" required autocomplete="name" class="form-input">')}${field('email', '<input type="email" id="f-email" name="email" required autocomplete="email" class="form-input">')}</div>
<div class="grid sm:grid-cols-2 gap-4">${field('whatsapp', '<input type="tel" id="f-whatsapp" name="whatsapp" autocomplete="tel" class="form-input">')}${field('subject', `<select id="f-subject" name="subject" class="form-input review-select">${option('contratacao', 'subject_hire')}${option('imprensa', 'subject_press')}${option('parceria', 'subject_partner')}${option('outro', 'subject_other')}</select>`)}</div>
<fieldset id="event-fields" class="review-event-fields"><div class="grid sm:grid-cols-2 gap-4">${field('city', '<input type="text" id="f-city" name="cidade_evento" class="form-input">')}${field('venue', '<input type="text" id="f-venue" name="local_evento" class="form-input">')}${field('date', '<input type="date" id="f-date" name="data_evento" class="form-input">')}${field('tickets', `<select id="f-tickets" name="venda_ingressos" class="form-input review-select"><option value=""></option>${option('sim', 'tickets_yes')}${option('nao', 'tickets_no')}${option('a_definir', 'tickets_tbd')}</select>`)}</div></fieldset>
${field('message', '<textarea id="f-message" name="message" required rows="5" class="form-input resize-none"></textarea>')}
<button type="submit" class="btn-primary w-full"><span data-i18n="home.send">${text('send')}</span></button>
<p id="form-status" class="review-form-status" role="status" aria-live="polite" hidden></p>
</form>`;
    const socialIcon = { instagram: 'instagram', facebook: 'facebook', youtube: 'youtube', tiktok: 'tiktok', threads: 'threads' };
    const socialName = key => key === 'youtube' ? 'YouTube' : key === 'tiktok' ? 'TikTok' : key[0].toUpperCase() + key.slice(1);
    const socials = Object.entries(site.social).map(([key, url]) => `<a class="social-link" href="${external(url)}" target="_blank" rel="noopener"><span class="review-icon">${ICONS[socialIcon[key] || 'link']}</span>${esc(socialName(key))}</a>`).join('');
    const info = `<div class="glass p-6"><h2 class="text-lg font-bold text-slate-800 mb-4" data-i18n="home.info_title">${text('info_title')}</h2><div class="space-y-4"><a class="review-info-row" href="mailto:${esc(site.email)}"><span class="review-icon review-icon-gold">${ICONS.mail}</span><span><small data-i18n="home.email_label">${text('email_label')}</small><strong class="review-contact-link">${esc(site.email)}</strong></span></a><a class="review-info-row" href="${whatsapp}" target="_blank" rel="noopener"><span class="review-icon review-icon-gold">${ICONS.whatsapp}</span><span><small>WhatsApp</small><strong>${esc(site.phone)}</strong></span></a></div></div>`;
    const social = `<div class="glass p-6"><h2 class="text-lg font-bold text-slate-800 mb-4" data-i18n="home.social_title">${text('social_title')}</h2><div class="grid grid-cols-2 gap-3">${socials}</div></div>`;
    const contactPage = section(header('label_contact', 'contact_heading') + `<div class="grid md:grid-cols-5 gap-6 md:gap-8"><div class="glass-strong p-6 md:p-8 md:col-span-3"><h2 class="text-xl font-bold text-slate-800 mb-2" data-i18n="home.form_title">${text('form_title')}</h2><p class="text-slate-500 text-sm mb-6" data-i18n="home.form_intro">${text('form_intro')}</p>${form}</div><div class="space-y-6 md:col-span-2">${info}${social}</div></div>`);

    // Formação: courses checked against the certificates (course, institution, hours, year only).
    const training = Array.isArray(home.training) ? home.training : [];
    const totalHours = training.reduce((sum, c) => sum + (Number.isInteger(c.hours) && c.hours > 0 ? c.hours : NaN), 0);
    if (training.length && !Number.isFinite(totalHours)) throw new Error('Invalid training hours');
    const courseCards = training.map(c => `<article class="glass review-course"><span class="review-hours">${c.hours}h</span><h3 data-i18n="home.${c.course}">${text(c.course)}</h3><p class="review-course-type" data-i18n="home.${c.type}">${text(c.type)}</p><p class="review-course-meta">${esc(c.institution)} · ${Number(c.year)}</p></article>`).join('');
    const trainingSection = training.length ? section(`<div class="text-center review-heading"><span class="section-label" data-i18n="home.label_training">${text('label_training')}</span><h2 class="section-title" data-i18n="home.training_title">${text('training_title')}</h2><p class="text-slate-500 mt-3" data-i18n="home.training_intro">${text('training_intro')}</p></div><div class="review-training-grid">${courseCards}</div>`) : '';
    // Booking kit page (sent by link; never linked from the public pages).
    const docTypes = { release: 'pdf', media_kit: 'large_file', synopsis: 'pdf', credits: 'pdf', rider: 'pdf' };
    const docIcon = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>';
    const folderIcon = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';
    const docCards = Object.keys(docTypes).filter(key => home.materials[key]).map(key => `<article class="glass review-doc"><span class="review-doc-icon">${docIcon}</span><h3 data-i18n="home.${key}">${text(key)}</h3><p data-i18n="home.${docTypes[key]}">${text(docTypes[key])}</p><a class="review-pill" href="${external(home.materials[key], 'drive.google.com')}" target="_blank" rel="noopener">${span('download')}</a></article>`).join('');
    const photosCard = home.materials.photos ? `<article class="glass review-doc review-doc-wide"><span class="review-doc-icon">${folderIcon}</span><div><h3 data-i18n="home.booking_photos">${text('booking_photos')}</h3><p data-i18n="home.booking_photos_body">${text('booking_photos_body')}</p></div><a class="review-pill" href="${external(home.materials.photos, 'drive.google.com')}" target="_blank" rel="noopener">${span('open_folder')}</a></article>` : '';
    const bookingVideos = ['EdJmy1GW2JU', 'uNfDsWxDfVc', 'rUvqs14QX-g'].map(id => STAGE_VIDEOS.find(v => v[0] === id)).filter(Boolean).map(([id, title]) => linkCard(`https://www.youtube.com/watch?v=${id}`, title, thumbnail(id), 'youtube', false)).join('');
    const bookingPage = section(header('label_booking', 'booking_title') + `<p class="text-slate-500 text-center max-w-2xl mx-auto mb-8 review-booking-intro" data-i18n="home.booking_intro">${text('booking_intro')}</p><div class="glass-strong p-6 md:p-10 review-copy">${paragraph('show_intro')}<ul class="review-facts">${facts}</ul></div><div class="grid md:grid-cols-2 gap-6 mt-6">${showCard('bad')}<article class="glass p-6 md:p-8 review-show-card"><span class="section-label" data-i18n="home.label_booking">${text('label_booking')}</span><h2 class="text-xl font-bold text-slate-800 mt-2 mb-3" data-i18n="home.booking_formats_title">${text('booking_formats_title')}</h2>${paragraph('booking_formats_body')}</article></div>`)
        + section(`<h2 class="review-subtitle" data-i18n="home.booking_videos">${text('booking_videos')}</h2><div class="grid md:grid-cols-3 gap-6">${bookingVideos}</div>`)
        + section(`<h2 class="review-subtitle" data-i18n="home.booking_docs">${text('booking_docs')}</h2><div class="review-docs-grid">${docCards}${photosCard}</div>`)
        + section(`<div class="glass-strong p-6 md:p-10 text-center"><h2 class="text-2xl font-black text-slate-800" data-i18n="home.booking_contact_title">${text('booking_contact_title')}</h2><p class="text-slate-500 mt-3" data-i18n="home.booking_contact_body">${text('booking_contact_body')}</p><div class="flex flex-wrap gap-3 justify-center mt-6"><a class="btn-primary" href="${whatsapp}" target="_blank" rel="noopener">${span('contact_cta')}</a><a class="review-btn-glass" href="mailto:${esc(site.email)}">${ICONS.mail}${esc(site.email)}</a></div></div>`);

    const bodies = [homePage, artist + trainingSection, showPage, agendaPage, mediaPage, contactPage, bookingPage];
    const descriptions = ['hero_description', 'artist_body', 'show_body', 'agenda_follow', 'globo_context', 'contact_body', 'booking_intro'];
    const pages = {};
    [...ROUTES, [BOOKING_ROUTE, 'label_booking']].forEach(([route, titleKey], i) => {
        const homeRoute = i === 0;
        const nav = navMarkup(route);
        const footer = `<footer class="footer pt-4 pb-4"><div class="max-w-6xl mx-auto px-4 text-center text-xs text-slate-400"><p>© ${now.getFullYear()} <span data-i18n="footer.copyright">Criado por Denys Jackson</span></p><p class="mt-1">CNPJ ${esc(site.cnpj)}</p></div></footer>`;
        // Include only text actually used on this page, excluding technical data from Home.
        const scriptOnly = route === 'contato.html' ? ['sending', 'sent', 'send_error', 'select_placeholder', 'date_placeholder', 'date_today', 'date_clear', 'date_choose'] : [];
        const used = new Set([...(nav + bodies[i] + footer + span('skip') + scriptOnly.map(span).join('')).matchAll(/data-i18n="home\.([a-z_0-9]+)"/g)].map(m => m[1]));
        const localized = JSON.stringify(Object.fromEntries([...used].map(key => [key, copy[key]]))).replace(/</g, () => String.fromCharCode(92) + 'u003c');
        // Head: review pages are never indexed; production pages carry full SEO (except the booking kit).
        const isBooking = route === BOOKING_ROUTE;
        const seo = (home.seo || {})[route];
        const title = production && seo ? esc(seo.title) : homeRoute ? 'Denys Jackson — Na Ponta dos Pés' : text(titleKey) + ' | Denys Jackson';
        const description = production && seo ? esc(seo.description) : text(descriptions[i]).replace(/\n/g, ' ');
        let seoHead = `<meta name="robots" content="noindex, nofollow">`;
        if (production) {
            const url = SITE_URL + PROD_URLS[route];
            const image = SITE_URL + assetPath(site.hero_image);
            seoHead = isBooking ? `<meta name="robots" content="noindex, nofollow">` : `<meta name="robots" content="index, follow, max-image-preview:large"><link rel="canonical" href="${url}"><meta property="og:type" content="website"><meta property="og:site_name" content="Denys Jackson — Na Ponta dos Pés"><meta property="og:locale" content="pt_BR"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${url}"><meta property="og:image" content="${image}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${description}"><meta name="twitter:image" content="${image}">`;
            const graph = structuredData(route, url, image);
            if (graph.length && !isBooking) seoHead += `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`;
        }
        // Old one-page anchors (/#agenda, /#contato...) now open the matching page.
        const legacyAnchors = production && homeRoute ? `<script>(function(h){var m={'#sobre':'/sobre/','#tributo':'/o-show/','#agenda':'/agenda/','#midias':'/midia/','#contato':'/contato/'};if(m[h])location.replace(m[h]);})(location.hash)</script>` : '';
        let html = `<!doctype html>\n<html lang="${lang === 'pt' ? 'pt-BR' : lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${seoHead}<title>${title}</title><meta name="description" content="${description}"><link rel="icon" href="${asset(site.favicon)}">${legacyAnchors}<script>(function(d){d.classList.add('review-js');d.style.setProperty('--hero-h',innerHeight+'px');})(document.documentElement)</script><link rel="preload" href="${base}/css/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="${base}/css/review-utilities.css"><link rel="stylesheet" href="${base}/css/style.css"><link rel="stylesheet" href="${base}/css/home.css"><script src="${base}/js/i18n.js" defer></script><script src="${base}/js/home.js" defer></script></head><body class="font-inter antialiased ${homeRoute ? 'review-home' : 'review-inner'}"><a class="review-skip" href="#conteudo">${span('skip')}</a>${nav}<main id="conteudo">${bodies[i]}</main>${footer}<button id="back-to-top" class="fixed bottom-6 right-6 z-40 w-12 h-12 rounded-full bg-dj-indigo text-white shadow-lg flex items-center justify-center" aria-label="Topo"><svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="m6 12 6-6 6 6M12 6v14" stroke-width="2"/></svg></button><script id="review-copy" type="application/json">${localized}</script></body></html>\n`;
        if (production) html = html.replace(/href="([a-z0-9-]+\.html)"/g, (match, file) => PROD_URLS[file] ? `href="${PROD_URLS[file]}"` : match);
        pages[route] = html;
    });
    return pages;

    // Schema.org data: artist and site on the Home; one event per upcoming confirmed show on the Agenda.
    function structuredData(route, url, image) {
        const person = { '@type': 'Person', '@id': SITE_URL + '/#denys-jackson', name: 'Denys Jackson', url: SITE_URL + '/', image, jobTitle: 'Artista tributo a Michael Jackson e produtor cultural', description: copy.artist_body.pt, address: { '@type': 'PostalAddress', addressLocality: 'Rio de Janeiro', addressRegion: 'RJ', addressCountry: 'BR' }, sameAs: Object.values(site.social) };
        if (route === 'index.html') return [{ '@type': 'WebSite', '@id': SITE_URL + '/#website', name: 'Denys Jackson — Na Ponta dos Pés', url: SITE_URL + '/', inLanguage: 'pt-BR' }, person];
        if (route === 'denys-jackson.html') return [{ ...person, description: copy.bio_origin.pt }];
        if (route === 'agenda.html') return upcomingShows(data.shows.shows, now).filter(s => s.status !== 'cancelado').map(s => {
            const time = String(s.time || '').match(/(\d{1,2})(?:[:h](\d{2}))?/);
            const start = time ? `${s.date}T${time[1].padStart(2, '0')}:${time[2] || '00'}:00-03:00` : s.date;
            const event = { '@type': 'TheaterEvent', name: 'Na Ponta dos Pés — Tributo a Michael Jackson', startDate: start, eventStatus: 'https://schema.org/EventScheduled', eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', location: { '@type': 'Place', name: s.venue, address: { '@type': 'PostalAddress', addressLocality: s.city, addressCountry: 'BR' } }, performer: { '@id': SITE_URL + '/#denys-jackson' }, organizer: { '@type': 'Organization', name: 'Denys Jackson — Na Ponta dos Pés', url: SITE_URL + '/' }, image, url };
            if (s.ticket_url) event.offers = { '@type': 'Offer', url: s.ticket_url, availability: s.status === 'esgotado' ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock' };
            return event;
        }).concat(upcomingShows(data.shows.shows, now).length ? [person] : []);
        return [];
    }
}
// Production site: the new pages at their final addresses, plus sitemap.xml (public pages only).
function buildSite(output = path.join(ROOT, '_site'), now = new Date()) {
    if (path.resolve(output) !== path.join(ROOT, '_site')) throw new Error('Invalid site output');
    const pages = renderReviewPages(loadReviewData(), 'pt', now, { production: true });
    for (const [route, html] of Object.entries(pages)) {
        const dir = path.join(output, PROD_URLS[route]);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'index.html'), html);
    }
    const day = todayInRio(now);
    const urls = Object.entries(PROD_URLS).filter(([route]) => route !== BOOKING_ROUTE).map(([, url]) => `  <url>\n    <loc>${SITE_URL}${url}</loc>\n    <lastmod>${day}</lastmod>\n  </url>`);
    fs.writeFileSync(path.join(output, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
    return Object.keys(pages).length;
}
function loadReviewData() {
    return Object.fromEntries(['home','about','gallery','shows','tribute','videos','site','social_proof'].map(name => [name, read(name)]));
}
function buildHomePrototype(output = path.join(ROOT, '_site', 'prototipo')) {
    const allowed = [path.join(ROOT, '_site', 'prototipo'), path.join(ROOT, 'prototipo')];
    if (!allowed.includes(path.resolve(output))) throw new Error('Invalid prototype output');
    const pages = renderReviewPages(loadReviewData());
    fs.mkdirSync(output, { recursive: true });
    // The withheld press page must not linger from an earlier build.
    fs.rmSync(path.join(output, 'imprensa-contratacao.html'), { force: true });
    for (const [name, html] of Object.entries(pages)) fs.writeFileSync(path.join(output, name), html);
    console.log(`Development review generated: ${Object.keys(pages).length} separate pages using original components.`);
}
if (require.main === module) buildHomePrototype(process.argv.includes('--source') ? path.join(ROOT, 'prototipo') : undefined);
module.exports = { renderReviewPages, buildHomePrototype, buildSite, loadReviewData, upcomingShows, todayInRio, ROUTES, BOOKING_ROUTE, PROD_URLS, SITE_URL };
