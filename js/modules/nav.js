/**
 * Header navigation (markup in index.html, style in header.css): the sound and
 * daylight switches, which move into the chapter select on phones, and marking
 * the link for the section currently on screen (it gets the red brush stroke),
 * in the bar and in the chapter select alike. The chapter select itself opens
 * from js/modules/chapters.js.
 *
 * @param {HTMLButtonElement} menuButton
 * @param {HTMLDialogElement} chapters
 */
export function initNav(menuButton, chapters) {
    placeSettings(menuButton, chapters.querySelector('#nav-settings'));
    trackCurrentSection([...document.querySelectorAll('.nav__key a, #nav-links a')]);
}

/**
 * On phones the bar keeps only the name, the theme switch and the menu; sound and
 * daylight go to the foot of the chapter select. The same two buttons move, so their
 * state never splits. Keep the width in step with header.css.
 */
function placeSettings(menuButton, settings) {
    const switches = ['#sound-toggle', '#time-toggle'].map((id) => document.querySelector(id)).filter(Boolean);
    if (!settings || !switches.length) return;
    const narrow = matchMedia('(max-width: 759px)');
    const place = () => {
        if (narrow.matches) settings.append(...switches);
        else menuButton.before(...switches);
        settings.hidden = !narrow.matches;
    };
    place();
    narrow.addEventListener('change', place);
}

function trackCurrentSection(anchors) {
    const byId = new Map();
    for (const anchor of anchors) {
        const id = anchor.getAttribute('href').slice(1);
        byId.set(id, [...(byId.get(id) ?? []), anchor]);
    }
    const sections = [...byId.keys()].map((id) => document.getElementById(id)).filter(Boolean);

    const mark = (id) => {
        for (const [key, links] of byId) {
            for (const anchor of links) {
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
