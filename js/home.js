/* Shared interactions for the development review; no production CMS/network writes. */
(function () {
    'use strict';
    document.documentElement.classList.add('review-js');
    // The hero height is fixed at load (set in <head>) and only recalculated when the
    // width changes (rotation). Phone address bars that collapse while scrolling change
    // only the height, so the cover image no longer resizes/jumps.
    let heroWidth = window.innerWidth;
    window.addEventListener('resize', () => {
        if (window.innerWidth === heroWidth) return;
        heroWidth = window.innerWidth;
        document.documentElement.style.setProperty('--hero-h', window.innerHeight + 'px');
    });
    const copy = JSON.parse(document.getElementById('review-copy').textContent);
    registerPageTranslations('home', copy);
    initLanguage();
    const nav = document.getElementById('navbar');
    const home = document.body.classList.contains('review-home');
    const top = document.getElementById('back-to-top');
    function syncScroll() {
        nav.classList.toggle('scrolled', !home || window.scrollY > 50);
        top.classList.toggle('visible', window.scrollY > 500);
    }
    window.addEventListener('scroll', syncScroll, { passive: true });
    syncScroll();
    top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    const toggle = document.getElementById('menu-toggle');
    const menu = document.getElementById('mobile-menu');
    const overlay = document.getElementById('mobile-overlay');
    const close = document.getElementById('sidebar-close');
    const surroundings = [nav, document.querySelector('main'), document.querySelector('footer'), top];
    let hideTimer = 0;
    function closeMenu(restoreFocus = true) {
        menu.classList.remove('open');
        overlay.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
        surroundings.forEach(node => { node.inert = false; });
        if (restoreFocus) toggle.focus();
        // Hide only after the slide-out finishes (immediately if motion is reduced).
        clearTimeout(hideTimer);
        const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 340;
        hideTimer = setTimeout(() => { menu.hidden = true; overlay.hidden = true; }, delay);
    }
    toggle.addEventListener('click', () => {
        clearTimeout(hideTimer);
        menu.hidden = false;
        overlay.hidden = false;
        void menu.offsetWidth; // let the closed position render before sliding in
        menu.classList.add('open');
        overlay.classList.add('open');
        toggle.setAttribute('aria-expanded', 'true');
        document.body.style.overflow = 'hidden';
        surroundings.forEach(node => { node.inert = true; });
        close.focus();
    });
    close.addEventListener('click', () => closeMenu());
    overlay.addEventListener('click', () => closeMenu());
    menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => closeMenu(false)));
    document.addEventListener('keydown', event => {
        if (!menu.classList.contains('open')) return;
        if (event.key === 'Escape') closeMenu();
        if (event.key === 'Tab') {
            const items = [...menu.querySelectorAll('a,button')];
            const first = items[0], last = items[items.length - 1];
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        }
    });
    window.addEventListener('resize', () => { if (window.innerWidth >= 1100 && menu.classList.contains('open')) closeMenu(false); });
    function syncLanguage() {
        document.querySelectorAll('.lang-btn').forEach(button => {
            button.setAttribute('aria-pressed', String(button.dataset.lang === currentLang));
        });
    }
    document.querySelectorAll('.lang-btn').forEach(button => button.addEventListener('click', () => {
        setLanguage(button.dataset.lang);
        syncLanguage();
    }));
    syncLanguage();
    const dialog = document.getElementById('lightbox');
    if (dialog) {
        const image = document.getElementById('lightbox-img');
        const caption = document.getElementById('lightbox-caption');
        document.querySelectorAll('[data-photo]').forEach(button => button.addEventListener('click', () => {
            image.src = button.dataset.photo;
            image.alt = button.dataset.caption;
            caption.textContent = button.dataset.caption;
            dialog.showModal();
        }));
        document.getElementById('lightbox-close').addEventListener('click', () => dialog.close());
        dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
        dialog.addEventListener('close', () => { image.removeAttribute('src'); });
    }

    const say = key => (copy[key] && (copy[key][currentLang] || copy[key].pt)) || '';

    // Videos open inside the page; the YouTube player loads only after a click.
    const videoDialog = document.getElementById('video-dialog');
    if (videoDialog) {
        const frame = videoDialog.querySelector('.review-video-frame');
        document.querySelectorAll('[data-video]').forEach(card => card.addEventListener('click', event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey) return;
            event.preventDefault();
            const iframe = document.createElement('iframe');
            iframe.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(card.dataset.video) + '?autoplay=1&rel=0';
            iframe.title = card.dataset.title || 'Vídeo';
            iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
            iframe.allowFullscreen = true;
            frame.replaceChildren(iframe);
            videoDialog.showModal();
        }));
        document.getElementById('video-close').addEventListener('click', () => videoDialog.close());
        videoDialog.addEventListener('click', event => { if (event.target === videoDialog) videoDialog.close(); });
        videoDialog.addEventListener('close', () => frame.replaceChildren());
    }

    // Carousels: arrows scroll one card; arrows hide at the ends.
    document.querySelectorAll('[data-carousel]').forEach(carousel => {
        const track = carousel.querySelector('.review-carousel-track');
        const buttons = carousel.querySelectorAll('.review-carousel-btn');
        const sync = () => {
            const max = track.scrollWidth - track.clientWidth - 2;
            buttons[0].disabled = track.scrollLeft <= 2;
            buttons[1].disabled = track.scrollLeft >= max;
        };
        buttons.forEach(button => button.addEventListener('click', () => {
            const item = track.querySelector('.review-carousel-item');
            const step = item ? item.getBoundingClientRect().width + 20 : track.clientWidth;
            track.scrollBy({ left: step * Number(button.dataset.dir), behavior: 'smooth' });
        }));
        track.addEventListener('scroll', sync, { passive: true });
        window.addEventListener('resize', sync);
        sync();
    });

    // Agenda: a show stays visible through its date and disappears the next day,
    // even if the page has not been rebuilt yet.
    const showsList = document.getElementById('shows-list');
    if (showsList) {
        const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
        showsList.querySelectorAll('[data-show-date]').forEach(card => { if (card.dataset.showDate < today) card.remove(); });
        const empty = document.getElementById('shows-empty');
        if (empty) empty.hidden = showsList.children.length > 0;
    }

    // Contact form: booking fields appear only for show bookings.
    const form = document.getElementById('contact-form');
    if (form) {
        const subject = document.getElementById('f-subject');
        const eventFields = document.getElementById('event-fields');
        const mailSubject = document.getElementById('f-mail-subject');
        const status = document.getElementById('form-status');
        const button = form.querySelector('button[type="submit"]');
        const label = button.querySelector('span');
        const syncSubject = () => {
            const booking = subject.value === 'contratacao';
            eventFields.hidden = !booking;
            eventFields.disabled = !booking;
            mailSubject.value = '[Site] ' + subject.options[subject.selectedIndex].text;
        };
        subject.addEventListener('change', syncSubject);
        syncSubject();
        const showStatus = (key, kind) => {
            status.textContent = say(key);
            status.className = 'review-form-status ' + kind;
            status.hidden = false;
        };
        form.addEventListener('submit', async event => {
            event.preventDefault();
            const required = [...form.querySelectorAll('[required]')];
            required.forEach(input => input.classList.add('touched'));
            const invalid = required.find(input => !input.checkValidity());
            if (invalid) { invalid.focus(); invalid.reportValidity(); return; }
            button.disabled = true;
            label.textContent = say('sending');
            const data = new FormData(form);
            try {
                const response = await fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
                if (!response.ok) throw new Error('send failed');
                form.reset();
                required.forEach(input => input.classList.remove('touched'));
                syncSubject();
                showStatus('sent', 'ok');
            } catch {
                // Fallback: open the visitor's email app with the message filled in.
                const lines = [...data.entries()].filter(([key, value]) => !key.startsWith('_') && value).map(([key, value]) => key + ': ' + value);
                const to = document.querySelector('.review-info-row[href^="mailto:"]');
                showStatus('send_error', 'error');
                if (to) window.location.href = to.getAttribute('href') + '?subject=' + encodeURIComponent(mailSubject.value) + '&body=' + encodeURIComponent(lines.join('\n'));
            } finally {
                button.disabled = false;
                label.textContent = say('send');
            }
        });
    }
})();
