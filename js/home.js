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

    // Agenda posters: month name in the visitor's language (built in Portuguese).
    const syncMonths = () => document.querySelectorAll('[data-month]').forEach(el => {
        const date = new Date(el.dataset.month + 'T12:00:00');
        const locale = ({ pt: 'pt-BR', en: 'en-US', es: 'es-ES' })[currentLang] || 'pt-BR';
        el.textContent = date.toLocaleDateString(locale, { month: 'short' }).replace('.', '').toUpperCase() + ' ' + date.getFullYear();
    });
    syncMonths();
    document.querySelectorAll('.lang-btn').forEach(b => b.addEventListener('click', () => setTimeout(syncMonths, 0)));

    // Agenda: a show stays visible through its date and disappears the next day,
    // even if the page has not been rebuilt yet.
    const showsList = document.getElementById('shows-list');
    if (showsList) {
        const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
        showsList.querySelectorAll('[data-show-date]').forEach(card => { if (card.dataset.showDate < today) card.remove(); });
        const empty = document.getElementById('shows-empty');
        if (empty) empty.hidden = showsList.children.length > 0;
    }

    // Custom select in the site's glass style. The native <select> stays in the form (hidden)
    // and keeps the value; without JavaScript the native control is used as is.
    function enhanceSelect(select) {
        const label = document.querySelector('label[for="' + select.id + '"]');
        const wrap = document.createElement('div');
        wrap.className = 'review-select-ui';
        const button = document.createElement('button');
        button.type = 'button';
        button.id = select.id + '-btn';
        button.className = 'form-input review-select-btn';
        button.setAttribute('aria-haspopup', 'listbox');
        button.setAttribute('aria-expanded', 'false');
        const list = document.createElement('ul');
        list.className = 'review-listbox';
        list.id = select.id + '-list';
        list.setAttribute('role', 'listbox');
        list.tabIndex = -1;
        list.hidden = true;
        if (label) { label.id = label.id || select.id + '-label'; label.setAttribute('for', button.id); list.setAttribute('aria-labelledby', label.id); }
        select.classList.add('review-native-hidden');
        select.tabIndex = -1;
        select.setAttribute('aria-hidden', 'true');
        select.parentNode.insertBefore(wrap, select);
        wrap.append(select, button, list);
        let active = 0;
        const options = () => [...select.options];
        const refresh = () => {
            const option = select.options[select.selectedIndex];
            const empty = !option || !option.value;
            button.textContent = empty ? say('select_placeholder') : option.text;
            button.classList.toggle('is-placeholder', empty);
        };
        const render = () => {
            list.replaceChildren(...options().map((option, i) => {
                const item = document.createElement('li');
                item.setAttribute('role', 'option');
                item.id = select.id + '-opt-' + i;
                item.textContent = option.value ? option.text : say('select_placeholder');
                item.className = 'review-option' + (option.value ? '' : ' is-placeholder') + (i === active ? ' is-active' : '');
                item.setAttribute('aria-selected', String(i === select.selectedIndex));
                item.addEventListener('mousedown', event => event.preventDefault());
                item.addEventListener('click', () => choose(i));
                return item;
            }));
            list.setAttribute('aria-activedescendant', select.id + '-opt-' + active);
        };
        const open = () => { active = Math.max(0, select.selectedIndex); render(); list.hidden = false; button.setAttribute('aria-expanded', 'true'); wrap.classList.add('is-open'); };
        const close = () => { list.hidden = true; button.setAttribute('aria-expanded', 'false'); wrap.classList.remove('is-open'); };
        const choose = i => { select.selectedIndex = i; select.dispatchEvent(new Event('change', { bubbles: true })); refresh(); close(); button.focus(); };
        button.addEventListener('click', () => (list.hidden ? open() : close()));
        button.addEventListener('keydown', event => {
            const count = select.options.length;
            if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
                event.preventDefault();
                if (list.hidden) { open(); return; }
                active = (active + (event.key === 'ArrowDown' ? 1 : -1) + count) % count;
                render();
            } else if ((event.key === 'Enter' || event.key === ' ') && !list.hidden) { event.preventDefault(); choose(active); }
            else if (event.key === 'Escape' && !list.hidden) { event.preventDefault(); close(); }
            else if (event.key === 'Tab') close();
        });
        document.addEventListener('click', event => { if (!event.composedPath().includes(wrap)) close(); });
        select.addEventListener('change', refresh);
        new MutationObserver(refresh).observe(select, { subtree: true, characterData: true, childList: true });
        refresh();
    }

    // Calendar in the site's glass style. Month navigation uses pills with month names
    // (no arrows anywhere on the site). Past days are disabled: events are in the future.
    function enhanceDate(input) {
        const label = document.querySelector('label[for="' + input.id + '"]');
        const locale = () => ({ pt: 'pt-BR', en: 'en-US', es: 'es-ES' })[currentLang] || 'pt-BR';
        const iso = date => date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const wrap = document.createElement('div');
        wrap.className = 'review-date-ui';
        const button = document.createElement('button');
        button.type = 'button';
        button.id = input.id + '-btn';
        button.className = 'form-input review-date-btn';
        button.setAttribute('aria-haspopup', 'dialog');
        button.setAttribute('aria-expanded', 'false');
        const panel = document.createElement('div');
        panel.className = 'review-calendar';
        panel.setAttribute('role', 'dialog');
        panel.hidden = true;
        if (label) { label.setAttribute('for', button.id); panel.setAttribute('aria-label', label.textContent.trim()); }
        input.type = 'hidden';
        input.parentNode.insertBefore(wrap, input);
        wrap.append(input, button, panel);
        let view = new Date(today.getFullYear(), today.getMonth(), 1);
        let focusDay = new Date(today);
        const selected = () => input.value ? new Date(input.value + 'T00:00:00') : null;
        const refresh = () => {
            const value = selected();
            button.textContent = value ? value.toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) : say('date_placeholder');
            button.classList.toggle('is-placeholder', !value);
            button.setAttribute('aria-label', (label ? label.textContent.trim() + ': ' : '') + (value ? value.toLocaleDateString(locale(), { dateStyle: 'long' }) : say('date_choose')));
        };
        const monthName = (date, style) => date.toLocaleDateString(locale(), { month: style });
        const render = () => {
            const first = new Date(view.getFullYear(), view.getMonth(), 1);
            const prev = new Date(view.getFullYear(), view.getMonth() - 1, 1);
            const next = new Date(view.getFullYear(), view.getMonth() + 1, 1);
            const canPrev = prev >= new Date(today.getFullYear(), today.getMonth(), 1);
            const value = selected();
            const weekdays = [...Array(7)].map((_, i) => new Date(2023, 0, 1 + i).toLocaleDateString(locale(), { weekday: 'narrow' }));
            const cells = [];
            for (let i = 0; i < first.getDay(); i++) cells.push('<span class="review-day is-empty"></span>');
            const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
            for (let d = 1; d <= days; d++) {
                const date = new Date(view.getFullYear(), view.getMonth(), d);
                const past = date < today;
                const classes = ['review-day'];
                if (+date === +today) classes.push('is-today');
                if (value && +date === +value) classes.push('is-selected');
                cells.push(`<button type="button" class="${classes.join(' ')}" data-date="${iso(date)}"${past ? ' disabled' : ''} tabindex="${+date === +focusDay ? 0 : -1}" aria-label="${date.toLocaleDateString(locale(), { dateStyle: 'full' })}"${value && +date === +value ? ' aria-pressed="true"' : ''}>${d}</button>`);
            }
            panel.innerHTML = `<div class="review-cal-head"><button type="button" class="review-cal-nav" data-nav="-1"${canPrev ? '' : ' disabled'}>${monthName(prev, 'short').replace('.', '')}</button><strong>${monthName(first, 'long')} ${first.getFullYear()}</strong><button type="button" class="review-cal-nav" data-nav="1">${monthName(next, 'short').replace('.', '')}</button></div><div class="review-cal-week">${weekdays.map(w => `<span>${w}</span>`).join('')}</div><div class="review-cal-grid">${cells.join('')}</div><div class="review-cal-foot"><button type="button" class="review-cal-link" data-action="clear">${say('date_clear')}</button><button type="button" class="review-cal-link" data-action="today">${say('date_today')}</button></div>`;
        };
        const focusCurrent = () => { const el = panel.querySelector('.review-day[tabindex="0"]'); if (el) el.focus(); };
        const open = () => { const value = selected(); focusDay = value || new Date(today); view = new Date(focusDay.getFullYear(), focusDay.getMonth(), 1); render(); panel.hidden = false; button.setAttribute('aria-expanded', 'true'); wrap.classList.add('is-open'); focusCurrent(); };
        const close = (restore = true) => { panel.hidden = true; button.setAttribute('aria-expanded', 'false'); wrap.classList.remove('is-open'); if (restore) button.focus(); };
        const pick = value => { input.value = value; input.dispatchEvent(new Event('change', { bubbles: true })); refresh(); close(); };
        button.addEventListener('click', () => (panel.hidden ? open() : close()));
        panel.addEventListener('click', event => {
            const target = event.target.closest('button');
            if (!target || target.disabled) return;
            if (target.dataset.nav) { view = new Date(view.getFullYear(), view.getMonth() + Number(target.dataset.nav), 1); focusDay = new Date(view); if (focusDay < today) focusDay = new Date(today); render(); panel.querySelector('[data-nav="' + target.dataset.nav + '"]').focus(); }
            else if (target.dataset.date) pick(target.dataset.date);
            else if (target.dataset.action === 'clear') pick('');
            else if (target.dataset.action === 'today') pick(iso(today));
        });
        panel.addEventListener('keydown', event => {
            const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
            if (event.key === 'Escape') { event.preventDefault(); close(); return; }
            if (!(event.key in moves) || !event.target.dataset.date) return;
            event.preventDefault();
            const nextDay = new Date(focusDay.getFullYear(), focusDay.getMonth(), focusDay.getDate() + moves[event.key]);
            if (nextDay < today) return;
            focusDay = nextDay;
            if (nextDay.getMonth() !== view.getMonth() || nextDay.getFullYear() !== view.getFullYear()) view = new Date(nextDay.getFullYear(), nextDay.getMonth(), 1);
            render();
            focusCurrent();
        });
        // composedPath: the clicked month pill is replaced while re-rendering, so contains() would
        // wrongly treat it as an outside click and close the calendar.
        document.addEventListener('click', event => { if (!panel.hidden && !event.composedPath().includes(wrap)) close(false); });
        document.querySelectorAll('.lang-btn').forEach(b => b.addEventListener('click', () => setTimeout(() => { refresh(); if (!panel.hidden) render(); }, 0)));
        input.addEventListener('change', refresh);
        refresh();
    }

    // Contact form: booking fields appear only for show bookings.
    const form = document.getElementById('contact-form');
    if (form) {
        ['f-subject', 'f-tickets'].forEach(id => { const el = document.getElementById(id); if (el) enhanceSelect(el); });
        const dateInput = document.getElementById('f-date');
        if (dateInput) enhanceDate(dateInput);
        // Hidden inputs keep their value on reset, so the calendar is cleared explicitly.
        form.addEventListener('reset', () => setTimeout(() => {
            if (dateInput) { dateInput.value = ''; dateInput.dispatchEvent(new Event('change')); }
            form.querySelectorAll('select').forEach(s => s.dispatchEvent(new Event('change')));
        }, 0));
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
