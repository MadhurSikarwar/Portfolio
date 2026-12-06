/*
 * The world behind the page. Every section wrapper marked data-scene="name" has
 * a real place behind it (css/components/world.css and the theme files pick the
 * photographs). The places are not pasted on as bands: they sit on one fixed
 * layer behind the whole page and crossfade as each section reaches the middle
 * of the screen, so scrolling feels like travelling through one country rather
 * than past a row of pictures.
 *
 * Only the scene in view and its neighbours are downloaded. The one in view
 * drifts slowly against the scroll, which gives the photograph depth.
 */

/** @param {HTMLElement} world */
export function initWorld(world) {
    const stages = [...document.querySelectorAll('[data-scene]')];
    if (!stages.length) return;

    const scenes = stages.map((stage) => {
        const scene = document.createElement('div');
        scene.className = `world__scene world__scene--${stage.dataset.scene}`;
        world.append(scene);
        return scene;
    });

    let active = -1;
    const load = (i) => scenes[i]?.classList.add('is-loaded');
    const show = (i) => {
        if (i === active) return;
        scenes[active]?.classList.remove('is-active');
        scenes[i].classList.add('is-active');
        active = i;
        load(i);
        load(i + 1);
        load(i - 1);
    };

    // The first place waits behind the hero, which fades into it at its foot.
    scenes[0].classList.add('is-active');
    active = 0;
    const early = () => load(0);
    if (document.readyState === 'complete') early();
    else window.addEventListener('load', early, { once: true });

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
    frame();
}
