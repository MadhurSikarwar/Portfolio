const MAX_DEG = 2.5; // paper pinned to a wall barely moves

/**
 * Paper that leans toward the pointer: elements marked `data-tilt` get
 * --rx / --ry (rotation) and --gx / --gy (where the light catches it) as the
 * mouse moves over them. CSS decides what to do with them (motion.css).
 * Mouse and trackpad only, and off for reduced motion.
 */
export function initTilt() {
    const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!canHover || reduced) return;

    let frame = 0;
    let pending = null;

    const apply = () => {
        frame = 0;
        const { target, x, y } = pending;
        const r = target.getBoundingClientRect();
        const px = Math.min(1, Math.max(0, (x - r.left) / r.width));
        const py = Math.min(1, Math.max(0, (y - r.top) / r.height));
        target.style.setProperty('--ry', `${((px - 0.5) * 2 * MAX_DEG).toFixed(2)}deg`);
        target.style.setProperty('--rx', `${((0.5 - py) * 2 * MAX_DEG).toFixed(2)}deg`);
        target.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
        target.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
        target.classList.add('is-tilting');
    };

    document.addEventListener('pointermove', (event) => {
        const target = event.target.closest('[data-tilt]');
        if (!target) return;
        pending = { target, x: event.clientX, y: event.clientY };
        if (!frame) frame = requestAnimationFrame(apply);
    });

    document.addEventListener('pointerout', (event) => {
        const target = event.target.closest('[data-tilt]');
        if (!target || target.contains(event.relatedTarget)) return;
        if (frame && pending?.target === target) {
            cancelAnimationFrame(frame);
            frame = 0;
        }
        target.classList.remove('is-tilting');
        for (const prop of ['--rx', '--ry', '--gx', '--gy']) target.style.removeProperty(prop);
    });
}
