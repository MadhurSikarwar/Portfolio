/**
 * Header navigation (markup in index.html, style in header.css): the drawer
 * behind the menu button, the sound and daylight switches that move into it on
 * phones, and marking the link for the section currently on screen (it gets
 * the red brush stroke).
 *
 * @param {HTMLButtonElement} button
 * @param {HTMLElement} drawer
 */
export function initNav(button, drawer) {
    const nav = button.closest('nav');
    const setOpen = (open) => {
        drawer.classList.toggle('is-open', open);
        button.setAttribute('aria-expanded', String(open));
    };

    button.addEventListener('click', () => setOpen(!drawer.classList.contains('is-open')));

    drawer.addEventListener('click', (event) => {
        if (event.target.closest('a')) setOpen(false);
    });

    document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || !drawer.classList.contains('is-open')) return;
        setOpen(false);
        button.focus(); // don't leave focus on a link that has just vanished
    });

    // A tap elsewhere, or tabbing past the drawer, puts it away.
    const away = (event) => {
        if (!drawer.contains(event.target) && !button.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('focusin', away);

    placeSettings(button, nav.querySelector('#nav-settings'));
    trackCurrentSection(nav);
}

/**
 * On phones the bar keeps only the name, the theme switch and the menu; sound and
 * daylight go into the drawer. The same two buttons move, so their state never splits.
 * Keep the width in step with header.css.
 */
function placeSettings(menuButton, settings) {
    const switches = ['#sound-toggle', '#time-toggle'].map((id) => document.querySelector(id)).filter(Boolean);
    if (!settings || !switches.length) return;
    const narrow = matchMedia('(max-width: 759px)');
    const place = () => {
        if (narrow.matches) settings.append(...switches);
        else menuButton.before(...switches);
        settings.hidden = !narrow.matches;
        // Three bars on a phone open every section; elsewhere the visible word "More" opens the rest.
        menuButton.setAttribute('aria-label', narrow.matches ? 'Menu' : 'More sections');
    };
    place();
    narrow.addEventListener('change', place);
}

function trackCurrentSection(nav) {
    const byId = new Map();
    for (const anchor of nav.querySelectorAll('a[href^="#"]:not(.nav__brand)')) {
        const id = anchor.getAttribute('href').slice(1);
        byId.set(id, [...(byId.get(id) ?? []), anchor]);
    }
    const sections = [...byId.keys()].map((id) => document.getElementById(id)).filter(Boolean);

    const mark = (id) => {
        for (const [key, anchors] of byId) {
            for (const anchor of anchors) {
                if (key === id) anchor.setAttribute('aria-current', 'location');
                else anchor.removeAttribute('aria-current');
            }
        }
    };

    // A section counts as current when it crosses a line ~40% down the viewport.
    const observer = new IntersectionObserver(
        (entries) => {
            for (const entry of entries) {
                if (entry.isIntersecting) mark(entry.target.id);
            }
        },
        { rootMargin: '-40% 0px -55% 0px' },
    );
    sections.forEach((section) => observer.observe(section));

    // Above the first section (the hero) nothing is current.
    new IntersectionObserver(([entry]) => entry.isIntersecting && mark(null), {
        rootMargin: '-40% 0px -55% 0px',
    }).observe(document.getElementById('top'));
}
