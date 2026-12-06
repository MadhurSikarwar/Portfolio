import { setSound } from './ambient.js';
import { askForTilt } from '../utils/pointer.js';

/*
 * The title card on a first visit (markup in index.html, style in
 * css/components/title.css). Two ways in: with sound, or quietly. Any key,
 * a scroll or a click on the glass goes in quietly, so it never stands in
 * anyone's way. The choice is remembered and the card not shown again.
 *
 * The click in is also the one moment the browser allows the page to start
 * sound and, on iPhones, to ask for the tilt the hero's depth follows.
 */

const LEAVE_MS = 900; // the glass clearing (title.css)

/** @param {HTMLElement | null} card */
export function initTitle(card) {
    const root = document.documentElement;
    if (!card) return;
    if (!root.classList.contains('first-visit')) {
        card.remove();
        return;
    }
    window.titleReady = true; // tells the boot script's safety timer the card can be dismissed

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let done = false;

    const enter = (withSound) => {
        if (done) return;
        done = true;
        if (withSound) setSound(true);
        askForTilt();
        try {
            localStorage.setItem('entered', '1');
        } catch {
            /* storage blocked: the card simply shows again next time */
        }
        removeEventListener('keydown', onKey, true);
        removeEventListener('wheel', onScroll);
        removeEventListener('touchmove', onScroll);
        card.classList.add('is-leaving');
        root.classList.add('is-entering'); // the poster swings into view as the glass clears
        const end = () => {
            card.remove();
            root.classList.remove('first-visit');
            setTimeout(() => root.classList.remove('is-entering'), 1400);
        };
        still ? end() : setTimeout(end, LEAVE_MS);
    };

    const onKey = (event) => {
        // modifiers, shortcuts and function keys (refresh, dev tools) keep their usual jobs
        if (['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(event.key) || /^F\d+$/.test(event.key)) return;
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        // Enter or Space on a focused choice is that choice (its click handler)
        if ((event.key === 'Enter' || event.key === ' ') && event.target instanceof Element && event.target.closest('[data-enter]')) return;
        event.preventDefault();
        enter(false);
    };
    const onScroll = () => enter(false);

    card.addEventListener('click', (event) => {
        const choice = event.target instanceof Element ? event.target.closest('[data-enter]') : null;
        enter(choice?.dataset.enter === 'sound');
    });
    addEventListener('keydown', onKey, true);
    addEventListener('wheel', onScroll, { passive: true });
    addEventListener('touchmove', onScroll, { passive: true });

    // The line fills while the world loads behind the glass.
    requestAnimationFrame(() => card.classList.add('is-loading'));
    const ready = () => card.classList.add('is-ready');
    if (document.readyState === 'complete') ready();
    else addEventListener('load', ready, { once: true });
    setTimeout(ready, 4000);

    card.querySelector('[data-enter="sound"]')?.focus({ preventScroll: true });
}
