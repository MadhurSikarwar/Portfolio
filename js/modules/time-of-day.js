import { STORAGE_KEYS } from '../config.js';
import { preloadImage } from '../utils/images.js';

/** Fired on document whenever the time of day changes: event.detail.time is 'day' or 'night'. */
export const TIME_EVENT = 'timeofday';

/** Current time of day, as set on <html> (the boot script in index.html sets it before first paint). */
export const currentTime = () => (document.documentElement.classList.contains('day') ? 'day' : 'night');

const SCENE_CAP_MS = 1200;

/**
 * Day/night toggle. The first visit follows the visitor's clock (see the boot script in index.html);
 * pressing the button saves an explicit choice that wins from then on.
 * The other time's photograph is only fetched when first asked for, and the
 * light changes once it has arrived, so scenery and interface fade together.
 *
 * @param {HTMLButtonElement} button
 */
export function initTimeOfDay(button) {
    const root = document.documentElement;
    let wanted = currentTime();

    const render = (time) => {
        const isDay = time === 'day';
        // The icon (a moon by day, a sun by night) follows aria-pressed in header.css.
        button.setAttribute('aria-pressed', String(isDay));
        button.setAttribute('aria-label', isDay ? 'Switch to night' : 'Switch to day');
        button.title = isDay ? 'Night' : 'Day';
    };

    render(wanted);

    // Start fetching as soon as the pointer or keyboard reaches the button.
    const warm = () => {
        const other = currentTime() === 'day' ? 'night' : 'day';
        preloadImage(window.heroScene(root.dataset.theme === 'ghost' ? 'ghost' : 'rdr', other), SCENE_CAP_MS);
    };
    button.addEventListener('pointerenter', warm, { once: true });
    button.addEventListener('focus', warm, { once: true });

    button.addEventListener('click', async () => {
        wanted = wanted === 'day' ? 'night' : 'day';
        const next = wanted;
        render(next);
        save(next);
        await preloadImage(window.heroScene(root.dataset.theme === 'ghost' ? 'ghost' : 'rdr', next), SCENE_CAP_MS);
        if (next !== wanted) return; // pressed again while loading
        root.classList.add(`has-${next}`);
        root.classList.toggle('day', next === 'day');
        document.dispatchEvent(new CustomEvent(TIME_EVENT, { detail: { time: next } }));
    });
}

function save(value) {
    try {
        localStorage.setItem(STORAGE_KEYS.timeOfDay, value);
    } catch {
        /* not fatal: the toggle still works for this visit */
    }
}
