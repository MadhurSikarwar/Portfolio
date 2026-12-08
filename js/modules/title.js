/*
 * The arrival on a first visit (markup in index.html, style in
 * css/components/title.css): the name over the place for a moment, then the
 * poster swings in. It never asks anything and never blocks the page: a key,
 * a tap or a scroll clears it at once, and it clears itself soon anyway.
 * Sound waits for the speaker button in the header.
 */

const HOLD_MS = 1500; // the name alone over the place
const LEAVE_MS = 900; // the glass clearing (title.css)

/** @param {HTMLElement | null} card */
export function initTitle(card) {
    const root = document.documentElement;
    if (!card) return;
    if (!root.classList.contains('first-visit')) {
        card.remove();
        return;
    }
    window.titleReady = true; // tells the boot script's safety timer the card is handled

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const events = ['keydown', 'pointerdown', 'wheel', 'touchmove'];
    let done = false;

    const leave = () => {
        if (done) return;
        done = true;
        events.forEach((type) => removeEventListener(type, leave));
        try {
            localStorage.setItem('entered', '1');
        } catch {
            /* storage blocked: the arrival simply plays again next time */
        }
        card.classList.add('is-leaving');
        root.classList.add('is-entering'); // the poster swings into view as the glass clears
        const end = () => {
            card.remove();
            root.classList.remove('first-visit');
            setTimeout(() => root.classList.remove('is-entering'), 1400);
        };
        still ? end() : setTimeout(end, LEAVE_MS);
    };

    events.forEach((type) => addEventListener(type, leave, { passive: true }));
    setTimeout(leave, still ? 0 : HOLD_MS);
}
