import { STORAGE_KEYS } from '../config.js';
import { preloadImage } from '../utils/images.js';

/*
 * The surprise: one button carries the frontier across the sea to Tsushima, a
 * tribute to Ghost of Tsushima (css/themes/ghost.css), and back.
 * <html data-theme="ghost"> drives every style; the boot script in index.html sets it before first
 * paint, from ?theme=ghost or the saved choice.
 *
 * The change is a journey, not a curtain. With View Transitions (most browsers
 * since 2025) the old world is carried away behind a ragged edge, wind going to
 * Tsushima, a dust front coming home, while the new one comes up into the light
 * like a camera settling, and the place's name appears the way the games name
 * an area (css/components/motion.css). Everything the new world shows first is
 * fetched as soon as the pointer or keyboard reaches the button, so the change
 * starts at once. Older browsers get the passing weather instead: ink smoke cut
 * by a katana stroke, or warm dust. Any click or Escape skips it.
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
// The area title shown on arrival: [mark, name, under]
const PLACES = {
    ghost: ['対馬', 'Tsushima', 'The island · 1274'],
    rdr: ['', 'The Heartlands', 'New Hanover · 1899'],
};
const PLACE_MS = 3900; // how long the area title stays (its animation: .5s delay + 3.2s)
const WIPES = { ghost: 'assets/img/fx/wipe-wind.webp', rdr: 'assets/img/fx/wipe-dust.webp' };
// The paper and wood the first screens are made of
const SURFACES = {
    ghost: ['assets/img/textures/paper-washi.webp', 'assets/img/textures/board-cedar.webp'],
    rdr: ['assets/img/textures/paper-aged.webp', 'assets/img/textures/board-planks.webp'],
};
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

    // Start fetching the other world as soon as the button is reached.
    const warm = () => ready(currentTheme() === 'ghost' ? 'rdr' : 'ghost');
    for (const type of ['pointerenter', 'focus', 'touchstart']) button.addEventListener(type, warm, { passive: true });

    let travelling = false;
    const travel = async (next) => {
        if (travelling) return;
        travelling = true;
        button.classList.add('is-pending');
        await ready(next); // usually already done by the warm-up
        button.classList.remove('is-pending');
        const root = document.documentElement;
        root.classList.add('is-travelling', `is-travelling-to-${next}`);
        const journey = document.startViewTransition(() => apply(next));
        journey.ready.then(() => showPlace(next), () => {});
        const skip = (event) => (event.type !== 'keydown' || event.key === 'Escape') && journey.skipTransition();
        document.addEventListener('keydown', skip, true);
        document.addEventListener('pointerdown', skip, true);
        try {
            await journey.finished;
        } catch {
            /* the change itself still happened */
        } finally {
            document.removeEventListener('keydown', skip, true);
            document.removeEventListener('pointerdown', skip, true);
            root.classList.remove('is-travelling', `is-travelling-to-${next}`);
            travelling = false;
        }
    };

    const change = (next) => {
        if (reduced.matches) return apply(next);
        if (typeof document.startViewTransition === 'function') return travel(next);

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
        if (travelling) return;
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

/**
 * The area title, as the games show one on arriving somewhere new: it drifts in
 * low on the left, holds, and fades (css/components/motion.css).
 */
function showPlace(theme) {
    document.querySelector('.place-card')?.remove();
    const [mark, name, under] = PLACES[theme];
    const card = document.createElement('div');
    card.className = `place-card place-card--${theme}`;
    card.setAttribute('aria-hidden', 'true');
    if (mark) {
        const m = document.createElement('span');
        m.className = 'place-card__mark';
        m.textContent = mark;
        card.append(m);
    }
    const n = document.createElement('span');
    n.className = 'place-card__name';
    n.textContent = name;
    const u = document.createElement('span');
    u.className = 'place-card__under';
    u.textContent = under;
    card.append(n, u);
    document.body.append(card);
    window.setTimeout(() => card.remove(), PLACE_MS);
}

/** Fetch what the new theme shows first, so it is all there when the change begins. */
const warmed = new Map();
function ready(theme) {
    const time = document.documentElement.classList.contains('day') ? 'day' : 'night';
    const key = `${theme}-${time}`;
    if (!warmed.has(key)) warmed.set(key, fetchWorld(theme, time));
    return warmed.get(key);
}

function fetchWorld(theme, time) {
    const jobs = [window.heroScene(theme, time), WIPES[theme], ...SURFACES[theme]].map((src) => preloadImage(src, READY_CAP_MS));
    if (document.fonts) {
        // every face the theme sets, so none is still arriving when the new world is drawn
        const faces =
            theme === 'ghost'
                ? ['400 1em "Shippori Mincho"', '600 1em "Shippori Mincho"', '800 1em "Shippori Mincho"', '400 1em "Yuji Syuku"']
                : ['500 1em Oswald', '400 1em "Libre Caslon Text"', 'italic 400 1em "Libre Caslon Text"', '700 1em "Libre Caslon Text"'];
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
