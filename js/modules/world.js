import { TIME_EVENT, currentTime } from './time-of-day.js';
import { preloadImage } from '../utils/images.js';

/*
 * The world behind the page. Every section wrapper marked data-scene="name" has
 * a real place behind it (css/components/world.css and the theme files pick the
 * photographs). The places are not pasted on as bands: they sit on one fixed
 * layer behind the whole page and crossfade as each section reaches the middle
 * of the screen, so scrolling feels like travelling through one country rather
 * than past a row of pictures.
 *
 * Only the scene in view and its neighbours are downloaded. The one in view
 * drifts slowly against the scroll, which gives the photograph depth. Every
 * place has a day and a night picture; changing the time fetches the other one
 * and crossfades, so the light changes over the whole country at once.
 */

/** @param {HTMLElement} world */
export function initWorld(world) {
    const stages = [...document.querySelectorAll('[data-scene]')];
    if (!stages.length) return;

    // Each place has a daylight and a night picture (the theme files choose them),
    // so changing the time crossfades the scenery instead of swapping it.
    const make = (stage, time) => {
        const scene = document.createElement('div');
        scene.className = `world__scene world__scene--${stage.dataset.scene} world__scene--${time}`;
        world.append(scene);
        return scene;
    };
    const scenes = stages.map((stage) => ({ day: make(stage, 'day'), night: make(stage, 'night') }));

    let time = currentTime();
    let active = -1;
    const load = (i, when = time) => scenes[i]?.[when].classList.add('is-loaded');
    const mark = () =>
        scenes.forEach((pair, i) => {
            pair.day.classList.toggle('is-active', i === active && time === 'day');
            pair.night.classList.toggle('is-active', i === active && time === 'night');
        });
    const show = (i) => {
        if (i === active) return;
        active = i;
        mark();
        load(i);
        load(i + 1);
        load(i - 1);
    };

    // The first place waits behind the hero, which fades into it at its foot.
    active = 0;
    mark();
    const early = () => load(0);
    if (document.readyState === 'complete') early();
    else window.addEventListener('load', early, { once: true });

    // Day to night (or back): fetch the other picture of the places near, then crossfade.
    let turn = 0;
    document.addEventListener(TIME_EVENT, async (event) => {
        const next = event.detail.time;
        const mine = ++turn;
        [active - 1, active, active + 1].forEach((i) => load(i, next));
        const url = /url\(["']?([^"')]+)/.exec(getComputedStyle(scenes[active][next]).backgroundImage)?.[1];
        if (url) await preloadImage(url, 1200);
        if (mine !== turn) return; // the time was changed again while this one loaded
        time = next;
        // the reader may have scrolled on meanwhile: make sure the place now in view has its picture
        [active - 1, active, active + 1].forEach((i) => load(i));
        mark();
    });

    // A line across the middle of the screen: the section crossing it owns the backdrop.
    // (Measured on scroll rather than with an IntersectionObserver: a zero-height
    // observer root misses the crossing when a link or Page Down jumps a long way.)
    const midline = () => {
        const mid = innerHeight / 2;
        const i = stages.findIndex((stage) => {
            const box = stage.getBoundingClientRect();
            return box.top <= mid && box.bottom > mid;
        });
        if (i !== -1) show(i);
    };

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Drift: the photo moves at a fraction of the scroll speed while its section passes.
    const drift = () => {
        const box = stages[active].getBoundingClientRect();
        const through = (innerHeight / 2 - box.top) / Math.max(box.height, 1); // 0 at the top edge, 1 at the foot
        world.style.setProperty('--drift', `${((0.5 - Math.min(1.2, Math.max(-0.2, through))) * 5).toFixed(2)}vh`);
    };

    let queued = false;
    const frame = () => {
        queued = false;
        midline();
        if (!still) drift();
    };
    const queue = () => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(frame);
    };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue, { passive: true });
    // First measurement on the next frame, not now: measuring while the page is still being
    // built forces an extra layout before the first paint (it cost ~200 ms on a slow phone).
    queue();
}
