/* Aviso de cookies e Google Analytics 4.
   O GA4 só é carregado depois que o visitante clica em "Aceitar" (LGPD) e só no domínio oficial;
   em localhost o aviso funciona, mas nada é enviado ao Google. O ID vem de content/analytics.json,
   colocado pelo build no atributo data-ga deste script. */
(function () {
    var script = document.currentScript;
    var id = script && script.getAttribute('data-ga');
    if (!id || !/^G-[A-Z0-9]+$/.test(id)) return;
    var KEY = 'dj_consent_analytics';
    var LIVE = /(^|\.)denysjackson\.com\.br$/.test(location.hostname);
    var TEXT = {
        pt: { body: 'Usamos cookies do Google Analytics para saber quantas pessoas visitam o site e de onde vêm. Você pode aceitar ou recusar.', accept: 'Aceitar', decline: 'Recusar', prefs: 'Preferências de cookies', label: 'Aviso de cookies' },
        en: { body: 'We use Google Analytics cookies to learn how many people visit the site and where they come from. You can accept or decline.', accept: 'Accept', decline: 'Decline', prefs: 'Cookie preferences', label: 'Cookie notice' },
        es: { body: 'Usamos cookies de Google Analytics para saber cuántas personas visitan el sitio y de dónde vienen. Puedes aceptar o rechazar.', accept: 'Aceptar', decline: 'Rechazar', prefs: 'Preferencias de cookies', label: 'Aviso de cookies' }
    };
    function text() {
        var lang = (document.documentElement.lang || 'pt').slice(0, 2);
        return TEXT[lang] || TEXT.pt;
    }
    function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
    function save(value) { try { localStorage.setItem(KEY, value); } catch (e) {} }

    var loaded = false;
    function load() {
        if (loaded) return;
        loaded = true;
        if (!LIVE) { console.info('[consent] GA4 ' + id + ' seria carregado aqui (só no domínio oficial).'); return; }
        window.dataLayer = window.dataLayer || [];
        window.gtag = function () { window.dataLayer.push(arguments); };
        window.gtag('js', new Date());
        window.gtag('config', id);
        var tag = document.createElement('script');
        tag.async = true;
        tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
        document.head.appendChild(tag);
    }
    // Ao recusar depois de aceitar, apaga os cookies _ga deste domínio.
    function clearCookies() {
        document.cookie.split(';').forEach(function (c) {
            var name = c.split('=')[0].trim();
            if (!/^_ga/.test(name)) return;
            ['', '; domain=.denysjackson.com.br', '; domain=' + location.hostname].forEach(function (d) {
                document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
            });
        });
    }

    var banner = null;
    function hide() { if (banner) { banner.remove(); banner = null; } }
    function show() {
        if (banner) return;
        var t = text();
        banner = document.createElement('div');
        banner.className = 'consent-banner glass-strong';
        banner.setAttribute('role', 'region');
        banner.setAttribute('aria-label', t.label);
        var p = document.createElement('p');
        p.textContent = t.body;
        var actions = document.createElement('div');
        actions.className = 'consent-actions';
        var decline = document.createElement('button');
        decline.type = 'button';
        decline.className = 'review-pill';
        decline.textContent = t.decline;
        var accept = document.createElement('button');
        accept.type = 'button';
        accept.className = 'btn-primary consent-accept';
        accept.textContent = t.accept;
        decline.addEventListener('click', function () {
            var was = read();
            save('denied');
            hide();
            if (was === 'granted') { clearCookies(); location.reload(); }
        });
        accept.addEventListener('click', function () { save('granted'); hide(); load(); });
        actions.appendChild(decline);
        actions.appendChild(accept);
        banner.appendChild(p);
        banner.appendChild(actions);
        document.body.appendChild(banner);
    }

    // Roda depois do i18n.js, que define o idioma no DOMContentLoaded.
    function start() {
    // Link no rodapé para mudar a escolha a qualquer momento.
    var footer = document.querySelector('footer .max-w-6xl, footer');
    if (footer) {
        var line = document.createElement('p');
        line.className = 'mt-1';
        var prefs = document.createElement('button');
        prefs.type = 'button';
        prefs.className = 'consent-prefs';
        prefs.textContent = text().prefs;
        prefs.addEventListener('click', show);
        line.appendChild(prefs);
        footer.appendChild(line);
    }

    // Troca de idioma pelos botões do menu: refaz os textos do aviso.
    document.addEventListener('click', function (e) {
        if (!e.target.closest || !e.target.closest('.lang-btn')) return;
        setTimeout(function () {
            if (prefs) prefs.textContent = text().prefs;
            if (banner) { hide(); show(); }
        }, 0);
    });

    var choice = read();
    if (choice === 'granted') load();
    else if (choice !== 'denied') show();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();
