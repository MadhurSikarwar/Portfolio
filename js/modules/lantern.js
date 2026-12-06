import { pointer } from '../utils/pointer.js';

/*
 * At night the mouse carries a lantern: a warm pool of light over the scenery
 * (the world and the hero photograph), under the fog and the page, so it lights
 * the place and never the words. Paper-lantern warm on Tsushima.
 *
 * Only for a mouse (a finger has nowhere to hold it). The light is one small
 * element moved with `translate`, which the compositor handles without
 * repainting the page; its style is in css/components/world.css.
 */

/** @param {Element} under  the fog canvas: the lantern goes just beneath it */
export function initLantern(under) {
    if (!pointer.fine) return;
    const lantern = document.createElement('div');
    lantern.className = 'lantern';
    lantern.setAttribute('aria-hidden', 'true');
    under.before(lantern);

    let frame = 0;
    const place = () => {
        frame = 0;
        const inside = pointer.x > -1000;
        lantern.classList.toggle('is-lit', inside);
        if (inside) lantern.style.translate = `${pointer.x}px ${pointer.y}px`;
    };
    const queue = () => {
        if (!frame) frame = requestAnimationFrame(place);
    };
    addEventListener('pointermove', queue, { passive: true });
    document.documentElement.addEventListener('pointerleave', queue);
}
