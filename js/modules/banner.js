/*
 * Mission-style banner: a gold title on a dark brush band across the top of
 * the screen, announced to screen readers, gone after a few seconds.
 */

const SHOW_MS = 4200;

/** @param {HTMLElement} banner  Element with [data-banner="title"] and [data-banner="text"] children. */
export function createBanner(banner) {
    const title = banner.querySelector('[data-banner="title"]');
    const text = banner.querySelector('[data-banner="text"]');
    let timer = 0;

    return function show(heading, detail) {
        title.textContent = heading;
        text.textContent = detail;
        banner.classList.remove('is-visible');
        void banner.offsetWidth; // restart the animation if it's already showing
        banner.classList.add('is-visible');
        clearTimeout(timer);
        timer = window.setTimeout(() => banner.classList.remove('is-visible'), SHOW_MS);
    };
}
