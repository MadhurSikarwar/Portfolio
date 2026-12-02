/**
 * Header navigation: the mobile menu toggle, and marking the link for the
 * section currently on screen (it gets the red brush stroke, see header.css).
 *
 * @param {HTMLButtonElement} button
 * @param {HTMLElement} links
 */
export function initNav(button, links) {
    const setOpen = (open) => {
        links.classList.toggle('is-open', open);
        button.setAttribute('aria-expanded', String(open));
    };

    button.addEventListener('click', () => setOpen(!links.classList.contains('is-open')));

    links.addEventListener('click', (event) => {
        if (event.target.closest('a')) setOpen(false);
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') setOpen(false);
    });

    trackCurrentSection(links);
}

function trackCurrentSection(links) {
    const anchors = [...links.querySelectorAll('a[href^="#"]')];
    const byId = new Map(anchors.map((a) => [a.getAttribute('href').slice(1), a]));
    const sections = [...byId.keys()].map((id) => document.getElementById(id)).filter(Boolean);

    const mark = (id) => {
        for (const [key, anchor] of byId) {
            if (key === id) anchor.setAttribute('aria-current', 'location');
            else anchor.removeAttribute('aria-current');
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
