import { STORAGE_KEYS } from '../config.js';

/** Fired on document whenever the time of day changes: event.detail.time is 'day' or 'night'. */
export const TIME_EVENT = 'timeofday';

/** Current time of day, as set on <html> (js/boot.js sets it before first paint). */
export const currentTime = () => (document.documentElement.classList.contains('day') ? 'day' : 'night');

/**
 * Day/night toggle. The first visit follows the visitor's clock (see js/boot.js);
 * pressing the button saves an explicit choice that wins from then on.
 * @param {HTMLButtonElement} button
 */
export function initTimeOfDay(button) {
    const root = document.documentElement;

    const render = (time) => {
        const isDay = time === 'day';
        button.textContent = isDay ? 'Night' : 'Day';
        button.setAttribute('aria-pressed', String(isDay));
        button.setAttribute('aria-label', isDay ? 'Switch to night' : 'Switch to day');
    };

    render(currentTime());

    button.addEventListener('click', () => {
        const next = currentTime() === 'day' ? 'night' : 'day';
        root.classList.toggle('day', next === 'day');
        save(next);
        render(next);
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
