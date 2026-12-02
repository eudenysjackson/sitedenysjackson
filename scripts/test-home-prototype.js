const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { renderReviewPages, loadReviewData, upcomingShows, todayInRio, ROUTES, BOOKING_ROUTE } = require('./build-home-prototype');
const data = loadReviewData();
for (const lang of ['pt','en','es']) {
    const all = renderReviewPages(data, lang);
    // Booking kit: separate page, sent by link only.
    const booking = all[BOOKING_ROUTE];
    assert(booking, 'Booking kit page exists');
    assert(booking.includes('name="robots" content="noindex, nofollow"'), 'Booking kit is not indexed');
    assert.equal((booking.match(/class="glass review-doc"/g) || []).length, 5, 'Five documents to download');
    assert(booking.includes('review-doc-wide') && booking.includes('drive.google.com/drive/folders/'), 'Press photos folder');
    assert(booking.includes('href="https://wa.me/'), 'WhatsApp contact');
    for (const [name, html] of Object.entries(all)) assert(!html.includes('href="' + BOOKING_ROUTE + '"'), name + ' never links to the booking kit');
    const pages = Object.fromEntries(Object.entries(all).filter(([name]) => name !== BOOKING_ROUTE));
    assert.equal(Object.keys(pages).length, 6);
    assert(!('imprensa-contratacao.html' in pages), 'Press/booking page withheld until its access model is decided');
    const titles = new Set();
    const descriptions = new Set();
    for (const [name, html] of Object.entries(pages)) {
        assert.equal((html.match(/<h1\b/g) || []).length, 1, name + ' has one H1');
        assert(html.includes('name="robots" content="noindex, nofollow"'));
        assert(!html.includes('2026-11-14'), 'Unconfirmed date must not be advertised');
        titles.add(html.match(/<title>(.*?)<\/title>/)[1]);
        descriptions.add(html.match(/name="description" content="(.*?)"/)[1]);
        for (const [route] of ROUTES) assert(html.includes('href="' + route + '"'), name + ' links to ' + route);
        for (const [,key] of [...html.matchAll(/data-i18n="home\.([a-z_0-9]+)"/g)]) {
            const localized = JSON.parse(html.match(/id="review-copy" type="application\/json">(.*?)<\/script>/s)[1]);
            assert.equal(typeof localized[key][lang], 'string', name + '/' + key);
        }
    }
    assert.equal(titles.size, 6, 'Each page has its own title');
    assert.equal(descriptions.size, 6, 'Each page has its own description');
    for (const [name, html] of Object.entries(pages)) {
        assert(!html.includes('review-link'), name + ' uses buttons, not underlined action links');
        assert(!html.includes('drive.google.com'), name + ' does not expose professional materials');
    }
    const home = pages['index.html'];
    assert(!/2–8|464|90 min|data-home-material|Rider técnico|dublagem interpretativa/.test(home), 'Home excludes production specifications');
    assert(!home.includes('Nossa Missão'), 'Full biography is on its own page');
    assert(!home.includes('gallery-item'), 'Full gallery is on the show page');
    assert(pages['denys-jackson.html'].includes('glass-strong p-6 md:p-10 mb-6'), 'Reuse original biography panel');
    assert(pages['denys-jackson.html'].includes('grid md:grid-cols-5 gap-8 items-start md:items-stretch'), 'Preserve original photo/text proportions');
    assert.equal((pages['denys-jackson.html'].match(/class="glass p-6"/g) || []).length, 3, 'Preserve original mission/objective/community cards');
    const about = pages['denys-jackson.html'];
    assert.equal((about.match(/class="glass review-course"/g) || []).length, data.home.training.length, 'Every course listed');
    assert.equal(data.home.training.reduce((s, c) => s + c.hours, 0), 464, 'Course hours add up to the 464h in the release');
    assert(!/CPF|\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/.test(about), 'No personal document numbers on the About page');
    const show = pages['na-ponta-dos-pes.html'];
    assert.equal((show.match(/class="review-marquee-photo"[^>]*aria-label=/g) || []).length, data.gallery.photos.length, 'Every gallery photo moves in the strip');
    assert((show.match(/class="review-marquee-photo"[^>]*aria-hidden="true"/g) || []).length >= data.gallery.photos.length, 'Loop copies are hidden from assistive tech');
    // Strips never leave an empty gap: each set (half the track) is wider than a 3840px screen.
    for (const m of show.matchAll(/<div class="review-marquee([^"]*)"><div class="review-marquee-track" style="--marquee-n:(\d+)">/g)) assert(Number(m[2]) * (m[1].includes('videos') ? 380 : 280) >= 3840, 'Strip set wider than any screen');
    {
        const few = JSON.parse(JSON.stringify(data));
        few.gallery.photos = few.gallery.photos.slice(0, 1); few.media.instagram_photos = []; few.media.videos = few.media.videos.slice(0, 1); few.media.instagram = [];
        const tiny = renderReviewPages(few, 'pt', new Date('2026-06-01T12:00:00Z'), { production: true })['na-ponta-dos-pes.html'];
        const counts = [...tiny.matchAll(/--marquee-n:(\d+)/g)].map(m => Number(m[1]));
        assert(counts.length === 3 && counts.every(n => n > 0), 'With one photo and one video every strip is still full: ' + counts);
    }
    const videoLinks = [...show.matchAll(/<a class="review-video" href="([^"]+)" target="_blank" rel="noopener">/g)].map(m => m[1]);
    assert(videoLinks.length >= 15, 'Stage videos move in a strip with previews');
    assert(videoLinks.every(href => /^https:\/\/www\.(youtube\.com\/watch\?v=|instagram\.com\/p\/)/.test(href)), 'Videos open where they were published');
    assert(videoLinks.some(href => href.includes('instagram.com')) && videoLinks.some(href => href.includes('youtube.com')));
    assert(!show.includes('id="video-dialog"'), 'Show page links out instead of playing inside');
    assert.equal((show.match(/class="review-marquee review-marquee-reverse"/g) || []).length, 1, 'Second photo row moves the other way');
    assert.equal((show.match(/review-show-card/g) || []).length, 4, 'Four show cards');
    const media = pages['na-midia.html'];
    assert.equal((media.match(/class="review-media-card"/g) || []).length, 3, 'TV reports shown as video previews');
    assert.equal((media.match(/class="glass review-press-card"/g) || []).length, 6, 'Press coverage as cards with headline');
    assert.equal((media.match(/class="review-press-summary"/g) || []).length, 6, 'Every article has a summary');
    assert(media.includes('../images/media/globo.png'), 'Trimmed TV logos are used');
    assert(media.includes('Teatro Raul Cortez, em Caxias, recebe tributo a Michael Jackson'));
    assert(!media.includes('id="video-dialog"') && !media.includes('data-video='), 'TV reports open on YouTube');
    assert.equal((media.match(/<a class="review-video" href="https:\/\/www\.youtube\.com\/watch\?v=/g) || []).length, 3);
    const contact = pages['contato.html'];
    assert(contact.includes('id="contact-form" action="https://formspree.io/f/xwvwgzjp" method="POST"'), 'Original form service restored');
    for (const name of ['name', 'email', 'whatsapp', 'subject', 'cidade_evento', 'local_evento', 'data_evento', 'venda_ingressos', 'message', '_gotcha']) assert(contact.includes(`name="${name}"`), 'Form field ' + name);
    assert.equal((contact.match(/class="social-link"/g) || []).length, Object.keys(data.site.social).length);
}
// Production build: final addresses, full SEO on public pages, booking kit hidden from search.
{
    const { PROD_URLS, SITE_URL } = require('./build-home-prototype');
    const prod = renderReviewPages(data, 'pt', new Date('2026-11-29T12:00:00Z'), { production: true });
    const titles = new Set();
    for (const [route, html] of Object.entries(prod)) {
        assert(!/(src|href)="\.\.\//.test(html), route + ' uses root-absolute paths');
        assert(!/href="[a-z0-9-]+\.html"/.test(html), route + ' links to clean URLs');
        assert.equal(html.match(/<title>(.*?)<\/title>/)[1], data.home.seo[route].title.replace(/&/g, '&amp;'));
        titles.add(html.match(/<title>(.*?)<\/title>/)[1]);
        if (route === BOOKING_ROUTE) {
            assert(html.includes('content="noindex, nofollow"') && !html.includes('rel="canonical"'), 'Booking kit stays out of search');
        } else {
            assert(html.includes('content="index, follow'), route + ' is indexable');
            assert(html.includes(`<link rel="canonical" href="${SITE_URL}${PROD_URLS[route]}">`), route + ' canonical');
            assert(html.includes('property="og:image" content="https://denysjackson.com.br/images/'), route + ' share preview');
            assert(data.home.seo[route].description.length <= 160, route + ' description length');
        }
    }
    assert.equal(titles.size, Object.keys(prod).length, 'Unique titles');
    // GA4 only with an ID, only on public pages, never on the review copy.
    assert(Object.values(prod).every(html => !html.includes('consent.js')), 'No Analytics without an ID');
    const withGa = renderReviewPages(data, 'pt', new Date('2026-11-29T12:00:00Z'), { production: true, analyticsId: 'G-TEST123' });
    for (const [route, html] of Object.entries(withGa)) assert.equal(html.includes('<script src="/js/consent.js" data-ga="G-TEST123" defer></script>'), route !== BOOKING_ROUTE, route + ' Analytics tag');
    assert(Object.values(renderReviewPages(data, 'pt', new Date(), { analyticsId: 'G-TEST123' })).every(html => !html.includes('consent.js')), 'Review copy has no Analytics');
    const homeLd = JSON.parse(prod['index.html'].match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
    assert.deepEqual(homeLd['@graph'].map(g => g['@type']), ['WebSite', 'Person']);
    assert(prod['index.html'].includes("'#agenda':'/agenda/'"), 'Old one-page anchors redirect to the new pages');
    const withEvent = renderReviewPages({ ...data, shows: { shows: [{ date: '2026-12-20', time: '20h', venue: 'Teatro A', city: 'Rio de Janeiro', status: 'confirmado', ticket_url: 'https://example.com/a' }] } }, 'pt', new Date('2026-11-29T12:00:00Z'), { production: true })['agenda.html'];
    const ev = JSON.parse(withEvent.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])['@graph'][0];
    assert.equal(ev['@type'], 'TheaterEvent'); assert.equal(ev.startDate, '2026-12-20T20:00:00-03:00'); assert.equal(ev.location.name, 'Teatro A');
}
// Agenda: a show is listed through its own day (Rio time) and disappears the next day.
const sample = [
    { date: '2026-12-20', venue: 'Teatro A', city: 'Rio de Janeiro', status: 'confirmado', ticket_url: 'https://example.com/a' },
    { date: '2026-11-14', venue: 'Teatro B', city: 'Rio de Janeiro', status: 'confirmado' },
    { date: '2026-12-01', venue: 'Teatro C', city: 'Rio de Janeiro', status: 'cancelado' }
];
assert.equal(todayInRio(new Date('2026-12-21T02:30:00Z')), '2026-12-20', 'Evening in Rio still counts as the same day');
assert.deepEqual(upcomingShows(sample, new Date('2026-11-29T12:00:00Z')).map(s => s.venue), ['Teatro A'], 'Past and cancelled shows are hidden even when marked confirmed');
assert.deepEqual(upcomingShows(sample, new Date('2026-12-21T12:00:00Z')), []);
const withShow = renderReviewPages({ ...data, shows: { shows: sample } }, 'pt', new Date('2026-11-29T12:00:00Z'))['agenda.html'];
assert(withShow.includes('data-show-date="2026-12-20"') && withShow.includes('Teatro A'), 'Upcoming show is listed');
assert(withShow.includes('class="review-flyer"') && withShow.includes('class="review-poster"'), 'Show without flyer gets a generated 4:5 poster');
assert(withShow.includes('href="https://example.com/a"') && withShow.includes('btn-primary w-full'), 'Ticket button under the card');
// Instagram flyer link → 4:5 card linking to the post (image downloaded by fetch-show-flyers.js).
const { instagramCode } = require('./fetch-show-flyers');
assert.equal(instagramCode('https://www.instagram.com/p/DbT_9qdj8Se/'), 'DbT_9qdj8Se');
assert.equal(instagramCode('https://instagram.com/reel/DcrbZThlsST/?igsh=abc'), 'DcrbZThlsST');
assert.equal(instagramCode('https://evil.example/p/DbT_9qdj8Se/'), null);
assert.equal(instagramCode('javascript:alert(1)'), null);
const igShow = [{ date: '2026-12-20', venue: 'Teatro A', city: 'Rio', status: 'confirmado', instagram_url: 'https://www.instagram.com/p/ZZZtest123/' }];
const igAgenda = renderReviewPages({ ...data, shows: { shows: igShow } }, 'pt', new Date('2026-11-29T12:00:00Z'))['agenda.html'];
assert(igAgenda.includes('href="https://www.instagram.com/p/ZZZtest123/"'), 'Card links to the Instagram post');
assert(igAgenda.includes('review-btn-disabled') && igAgenda.includes('Comprar ingresso'), 'Without a ticket link the button still reads "Comprar ingresso", disabled');
assert(!/review-show-action"><a[^>]+instagram/.test(igAgenda), 'The action button never switches to Instagram');
assert.throws(() => renderReviewPages({ ...data, shows: { shows: [{ ...igShow[0], instagram_url: 'https://evil.example/x' }] } }, 'pt', new Date('2026-11-29T12:00:00Z')), /Instagram post link/);
assert(!withShow.includes('Teatro B') && !withShow.includes('Teatro C'));
assert(/id="shows-empty"[^>]*hidden/.test(withShow), 'Empty state hidden when a show exists');
const noShow = renderReviewPages({ ...data, shows: { shows: sample } }, 'pt', new Date('2026-12-21T12:00:00Z'))['agenda.html'];
assert(noShow.includes('Novas datas em breve') && !/id="shows-empty"[^>]*hidden/.test(noShow), 'Shows "Novas datas em breve" when nothing is scheduled');
const edited = structuredClone(data);
edited.home.copy.artist_body.pt = '<img src=x onerror=alert(1)> & CMS </script>';
const pages = renderReviewPages(edited);
assert(pages['index.html'].includes('&lt;img src=x onerror=alert(1)&gt;'));
assert(!pages['index.html'].includes('<img src=x'));
JSON.parse(pages['index.html'].match(/id="review-copy" type="application\/json">(.*?)<\/script>/s)[1]);
assert.throws(() => renderReviewPages({ ...data, site: { ...data.site, hero_image: '/images/../private.jpg' } }), /image path/);
assert.throws(() => renderReviewPages({ ...data, home: { ...data.home, materials: { ...data.home.materials, rider: 'javascript:alert(1)' } } }), /material URL/);
const context = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/i18n.js'), 'utf8'), context);
context.registerPageTranslations('home', edited.home.copy);
assert.equal(vm.runInContext("translations.pt['home.artist_body']", context), '&lt;img src=x onerror=alert(1)&gt; &amp; CMS &lt;/script&gt;');
console.log('OK: six pages, original components, video previews, photos in motion, contact form, self-expiring agenda, CMS text escaping and PT/EN/ES.');
