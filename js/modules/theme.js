import { STORAGE_KEYS } from '../config.js';

/*
 * The surprise: one button turns the whole frontier into a winter kingdom
 * (css/themes/got.css) and back. <html data-theme="got"> drives every style;
 * js/boot.js sets it before first paint, from ?theme=got or the saved choice.
 *
 * Words change too. Any element with data-got="..." shows that text in the
 * kingdom; its own text is remembered and put back on the way home. Code that
 * builds text on the fly uses t('frontier words', 'kingdom words').
 */

/** Fired on document after the theme changes: event.detail.theme is 'rdr' or 'got'. */
export const THEME_EVENT = 'themechange';

export const currentTheme = () => (document.documentElement.dataset.theme === 'got' ? 'got' : 'rdr');

/** Pick the words for the current theme. */
export const t = (rdr, got) => (currentTheme() === 'got' ? got : rdr);

const LINES = { got: 'Winter is coming', rdr: 'Back to the frontier' };
const FADE_IN_MS = 900; // the screen goes dark (matches .realm-shift in got.css)
const HOLD_MS = 1100; // the line is read
const READY_CAP_MS = 2500; // never wait longer than this for fonts and the photo

/**
 * @param {HTMLButtonElement} button
 */
export function initTheme(button) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let busy = false;

    const render = () => {
        const got = currentTheme() === 'got';
        button.setAttribute('aria-pressed', String(got));
        button.setAttribute('aria-label', got ? 'Return to the frontier theme' : 'Surprise: switch to the winter kingdom theme');
        button.title = got ? 'Back to the frontier' : 'Surprise';
    };

    const apply = (theme) => {
        if (theme === 'got') document.documentElement.dataset.theme = 'got';
        else delete document.documentElement.dataset.theme;
        swapCopy(theme);
        save(theme);
        render();
        document.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: { theme } }));
    };

    button.addEventListener('click', async () => {
        if (busy) return;
        const next = currentTheme() === 'got' ? 'rdr' : 'got';
        if (reduced) return apply(next);

        busy = true;
        const ready = preload(next);
        const curtain = showCurtain(LINES[next], next);
        await Promise.all([wait(FADE_IN_MS), Promise.race([ready, wait(READY_CAP_MS)])]);
        apply(next);
        curtain.classList.add('is-line');
        await wait(HOLD_MS);
        curtain.classList.add('is-out');
        // Only the curtain's own fade-out ends it (the line's animation bubbles up too).
        curtain.addEventListener('animationend', (event) => {
            if (event.target === curtain && event.animationName === 'realm-out') curtain.remove();
        });
        window.setTimeout(() => curtain.remove(), 2000); // in case animations are throttled
        busy = false;
    });

    // Opened already in the kingdom (saved choice or ?theme=got): set the words now.
    if (currentTheme() === 'got') swapCopy('got');
    render();
}

/** Swap every [data-got] element's first text to the theme's words. */
function swapCopy(theme) {
    for (const node of document.querySelectorAll('[data-got]')) {
        const text = [...node.childNodes].find((n) => n.nodeType === Node.TEXT_NODE && n.data.trim());
        if (!text) continue;
        if (node.dataset.rdr === undefined) node.dataset.rdr = text.data.trim();
        const words = theme === 'got' ? node.dataset.got : node.dataset.rdr;
        // keep the surrounding whitespace, so inline icons stay spaced
        text.data = text.data.replace(text.data.trim(), words);
    }
}

/** The full-screen cutscene, built on demand. */
function showCurtain(line, theme) {
    const curtain = document.createElement('div');
    curtain.className = `realm-shift realm-shift--to-${theme}`;
    curtain.setAttribute('aria-hidden', 'true');
    const text = document.createElement('p');
    text.className = 'realm-shift__line';
    text.textContent = line;
    curtain.append(text);
    document.body.append(curtain);
    return curtain;
}

/** Fetch what the new theme shows first, so it appears all at once behind the curtain. */
function preload(theme) {
    const jobs = [];
    if (theme === 'got' && document.fonts) {
        jobs.push(document.fonts.load('700 1em Cinzel'), document.fonts.load('400 1em "EB Garamond"'));
    }
    if (theme === 'got') {
        // The same choice the hero rules in got.css make (keep the two in step).
        const scene = document.documentElement.classList.contains('day') ? 'doune-day' : 'kirkjufell-night';
        const size = matchMedia('(max-width: 760px) and (orientation: portrait)').matches
            ? 'portrait'
            : matchMedia('(min-width: 761px) and (min-resolution: 1.5dppx), (min-width: 1921px)').matches
              ? '2880'
              : '1920';
        // the hero photo, and the sigil the title card shows
        for (const src of [`assets/img/got/${scene}-${size}.webp`, 'assets/img/got/sigil.svg']) {
            jobs.push(new Promise((resolve) => Object.assign(new Image(), { onload: resolve, onerror: resolve, src })));
        }
    }
    return Promise.allSettled(jobs);
}

function save(theme) {
    try {
        localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
        /* not fatal: the switch still works for this visit */
    }
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
