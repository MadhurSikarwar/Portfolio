import { STORAGE_KEYS } from '../config.js';
import { preloadImage } from '../utils/images.js';

/*
 * The surprise: one button carries the frontier across the sea to Tsushima, a
 * tribute to Ghost of Tsushima (css/themes/ghost.css), and back.
 * <html data-theme="ghost"> drives every style; js/boot.js sets it before first
 * paint, from ?theme=ghost or the saved choice.
 *
 * The change is a cut, not a curtain call. Going to Tsushima, ink smoke rolls
 * over the view, a line is read, and one katana stroke splits the smoke apart
 * on the island behind it. Coming home, warm dust rolls in and drifts off. It
 * lets clicks through, and any click or Escape skips to the end.
 *
 * Words change too. Any element with data-ghost="..." shows that text on the
 * island; its own text is remembered and put back on the way home. Code that
 * builds text on the fly uses t('frontier words', 'island words').
 */

/** Fired on document after the theme changes: event.detail.theme is 'rdr' or 'ghost'. */
export const THEME_EVENT = 'themechange';

export const currentTheme = () => (document.documentElement.dataset.theme === 'ghost' ? 'ghost' : 'rdr');

/** Pick the words for the current theme. */
export const t = (rdr, ghost) => (currentTheme() === 'ghost' ? ghost : rdr);

const LINES = { ghost: 'Honour died on the beach', rdr: 'Back to the frontier' };
// keep these in step with the .realm-shift animations in css/components/motion.css
const COVER_MS = 480; // the weather closes in
const HOLD_MS = 360; // the line is read
const CLEAR_MS = 750; // it drifts away (or is cut apart)
const SKIP_MS = 160;
const READY_CAP_MS = 1400; // never wait longer than this for the new photograph

/**
 * @param {HTMLButtonElement} button
 */
export function initTheme(button) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let skipCurrent = null;

    const render = () => {
        const ghost = currentTheme() === 'ghost';
        button.setAttribute('aria-pressed', String(ghost));
        button.setAttribute('aria-label', ghost ? 'Return to the frontier theme' : 'Surprise: switch to the Ghost of Tsushima theme');
        button.title = ghost ? 'Back to the frontier' : 'Surprise';
    };

    const apply = (theme) => {
        if (theme === 'ghost') document.documentElement.dataset.theme = 'ghost';
        else delete document.documentElement.dataset.theme;
        swapCopy(theme);
        save(theme);
        render();
        document.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: { theme } }));
    };

    const change = (next) => {
        if (reduced.matches) return apply(next);

        const veil = showVeil(LINES[next], next);
        const timers = [];
        const later = (fn, ms) => timers.push(window.setTimeout(fn, ms));
        let applied = false;
        let done = false;

        const reveal = () => {
            if (applied) return;
            applied = true;
            apply(next);
        };
        const finish = (fadeMs) => {
            if (done) return;
            done = true;
            timers.forEach(clearTimeout);
            document.removeEventListener('keydown', onKey, true);
            document.removeEventListener('pointerdown', skip, true);
            skipCurrent = null;
            reveal();
            window.setTimeout(() => veil.remove(), fadeMs);
        };
        const skip = () => {
            veil.classList.add('is-skipped');
            finish(SKIP_MS);
        };
        const onKey = (event) => event.key === 'Escape' && skip();

        skipCurrent = skip;
        // After this click has finished, so it doesn't skip its own change.
        later(() => {
            document.addEventListener('keydown', onKey, true);
            document.addEventListener('pointerdown', skip, true);
        }, 0);

        const covered = new Promise((resolve) => later(resolve, COVER_MS));
        Promise.all([covered, ready(next)]).then(() => {
            if (done) return;
            reveal();
            later(() => {
                veil.classList.add('is-clearing');
                finish(CLEAR_MS);
            }, HOLD_MS);
        });
    };

    button.addEventListener('click', () => {
        skipCurrent?.(); // a second press never queues behind the first
        change(currentTheme() === 'ghost' ? 'rdr' : 'ghost');
    });

    // Opened already on the island (saved choice or ?theme=ghost): set the words now.
    if (currentTheme() === 'ghost') swapCopy('ghost');
    render();
}

/** Swap every [data-ghost] element's first text to the theme's words. */
function swapCopy(theme) {
    for (const node of document.querySelectorAll('[data-ghost]')) {
        const text = [...node.childNodes].find((n) => n.nodeType === Node.TEXT_NODE && n.data.trim());
        if (!text) continue;
        if (node.dataset.rdr === undefined) node.dataset.rdr = text.data.trim();
        const words = theme === 'ghost' ? node.dataset.ghost : node.dataset.rdr;
        // keep the surrounding whitespace, so inline icons stay spaced
        text.data = text.data.replace(text.data.trim(), words);
    }
}

/**
 * The passing weather, built on demand. On the way to Tsushima the smoke comes
 * in two halves, cut along one diagonal; the stroke is drawn as the halves part
 * (css/components/motion.css).
 */
function showVeil(line, theme) {
    const veil = document.createElement('div');
    veil.className = `realm-shift realm-shift--to-${theme}`;
    veil.setAttribute('aria-hidden', 'true');
    const halves = theme === 'ghost' ? ['realm-shift__bank realm-shift__bank--a', 'realm-shift__bank realm-shift__bank--b'] : ['realm-shift__bank'];
    for (const name of halves) {
        const bank = document.createElement('div');
        bank.className = name;
        veil.append(bank);
    }
    if (theme === 'ghost') {
        const cut = document.createElement('div');
        cut.className = 'realm-shift__cut';
        veil.append(cut);
    }
    const text = document.createElement('p');
    text.className = 'realm-shift__line';
    text.textContent = line;
    veil.append(text);
    document.body.append(veil);
    return veil;
}

/** Fetch what the new theme shows first, so it is all there when the air clears. */
function ready(theme) {
    const time = document.documentElement.classList.contains('day') ? 'day' : 'night';
    const jobs = [preloadImage(window.heroScene(theme, time), READY_CAP_MS)];
    if (document.fonts) {
        const faces =
            theme === 'ghost'
                ? ['800 1em "Shippori Mincho"', '400 1em "Shippori Mincho"', '400 1em "Yuji Syuku"']
                : ['700 1em Oswald', '400 1em "Libre Caslon Text"'];
        const fonts = Promise.allSettled(faces.map((face) => document.fonts.load(face)));
        jobs.push(Promise.race([fonts, new Promise((resolve) => setTimeout(resolve, READY_CAP_MS))]));
    }
    return Promise.all(jobs);
}

function save(theme) {
    try {
        localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
        /* not fatal: the switch still works for this visit */
    }
}
